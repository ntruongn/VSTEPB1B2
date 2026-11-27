// VSTEP Writing Studio B1-B2 Module (Integrated from VSTEPWritingB1B2)
// 30 Part 1 Letters • 30 Part 2 Essays • B1/B2 Samples & Sentence Translations • B1->B2 Vocab • Sentence Recall • Pattern Trainer

(function () {
    const STORAGE_KEYS = {
        DRAFTS: "vstep_studio_drafts_v1",
        DONE: "vstep_studio_done_v1",
        MODE: "vstep_studio_last_mode_v1"
    };

    const PART1_CATEGORIES = [
        { key: "all", label: "Tất cả (30)" },
        { key: "request", label: "Yêu cầu & Hỏi tin" },
        { key: "invitation", label: "Thư mời & Phản hồi" },
        { key: "thanks_apology", label: "Cảm ơn & Xin lỗi" },
        { key: "advice_suggest", label: "Khuyên nhủ & Gợi ý" },
        { key: "complaint", label: "Thư khiếu nại" },
        { key: "apply_permit", label: "Xin việc & Xin nghỉ" }
    ];

    const PART2_CATEGORIES = [
        { key: "all", label: "Tất cả (30)" },
        { key: "adv", label: "Advantages & Disadvantages" },
        { key: "opinion", label: "Opinion Essays" },
        { key: "discussion", label: "Discussion Essays" },
        { key: "problem", label: "Problem-Solution" }
    ];

    const PATTERN_TYPE_MAP = {
        adv: "advantages-disadvantages",
        opinion: "opinion",
        discussion: "discussion",
        problem: "problem-solution"
    };

    const PATTERN_TABS = [
        { id: "advantages-disadvantages", label: "Advantages & Disadvantages" },
        { id: "opinion", label: "Opinion" },
        { id: "discussion", label: "Discussion" },
        { id: "problem-solution", label: "Problem-Solution" }
    ];

    const studioState = {
        loaded: false,
        loadingPromise: null,
        part1: [],
        part2: [],
        mode: localStorage.getItem(STORAGE_KEYS.MODE) || "p2",
        catFilter: "all",
        searchQuery: "",
        patternType: "advantages-disadvantages",
        activeEssay: null,
        activeTab: "write",
        sampleLevel: "b2",
        timerInterval: null,
        timerSeconds: 40 * 60,
        timerRunning: false,
        practiceSentences: [],
        hiddenIndices: new Set(),
        activePracticeIdx: null,
        hideRatio: 0.5
    };

    function getPortal() {
        return window.VSTEPPortal || {
            escapeHtml: (s) => String(s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c])),
            showToast: (m) => console.log(m),
            getFirstLetterHint: (s) => s,
            diffWords: () => [],
            syncIframeTheme: () => {},
            getTheme: () => document.documentElement.getAttribute("data-theme") || "light",
            addVocabItem: () => false
        };
    }

    function readMap(key) {
        try {
            return JSON.parse(localStorage.getItem(key) || "{}") || {};
        } catch (e) {
            return {};
        }
    }

    function writeMap(key, val) {
        localStorage.setItem(key, JSON.stringify(val));
    }

    function getEssayKey(essay) {
        return `p${essay.part || 2}_${essay.id}`;
    }

    async function ensureDataLoaded() {
        if (studioState.loaded) return;
        if (studioState.loadingPromise) return studioState.loadingPromise;

        studioState.loadingPromise = (async () => {
            const [res1, res2] = await Promise.all([
                fetch("extracted_data/writing_bank/part1.json"),
                fetch("extracted_data/writing_bank/part2.json")
            ]);
            if (!res1.ok || !res2.ok) {
                throw new Error("Không thể tải dữ liệu Kho Viết B1-B2");
            }
            studioState.part1 = await res1.json();
            studioState.part2 = await res2.json();
            studioState.loaded = true;
        })();

        return studioState.loadingPromise;
    }

    function stopTimer() {
        if (studioState.timerInterval) {
            clearInterval(studioState.timerInterval);
            studioState.timerInterval = null;
        }
        studioState.timerRunning = false;
    }

    function resetTimer(minutes) {
        stopTimer();
        studioState.timerSeconds = minutes * 60;
        updateTimerUI();
    }

    function toggleTimer() {
        if (studioState.timerRunning) {
            stopTimer();
        } else {
            studioState.timerRunning = true;
            studioState.timerInterval = setInterval(() => {
                studioState.timerSeconds--;
                updateTimerUI();
                if (studioState.timerSeconds <= 0) {
                    stopTimer();
                    getPortal().showToast("Đã hết thời gian viết! Hãy kiểm tra lại bài làm của bạn.", "warning");
                }
            }, 1000);
        }
        updateTimerUI();
    }

    function updateTimerUI() {
        const display = document.getElementById("ws-timer-display");
        const btn = document.getElementById("ws-timer-btn");
        if (display) {
            const m = String(Math.floor(Math.max(0, studioState.timerSeconds) / 60)).padStart(2, "0");
            const s = String(Math.max(0, studioState.timerSeconds) % 60).padStart(2, "0");
            display.innerHTML = `<i data-lucide="clock" aria-hidden="true" style="width:15px;height:15px;"></i> <span>${m}:${s}</span>`;
            display.className = "ws-timer-pill" + (studioState.timerSeconds < 300 ? " danger" : studioState.timerSeconds < 600 ? " warn" : "");
            lucide.createIcons({ nodes: [display] });
        }
        if (btn) {
            btn.textContent = studioState.timerRunning ? "Tạm dừng" : "Bắt đầu";
        }
    }

    function sanitizeInlineFormatting(text, allowMarks = false) {
        const { escapeHtml } = getPortal();
        let html = escapeHtml(text || "")
            .replace(/&lt;(\/?)(strong|b)&gt;/gi, "<$1$2>");
        if (allowMarks) {
            html = html
                .replace(/&lt;mark class=&quot;(phrase|structure)&quot;&gt;/gi, '<mark class="$1">')
                .replace(/&lt;\/mark&gt;/gi, "</mark>");
        }
        return html;
    }

    function renderModeHeader(activeMode) {
        return `
            <div class="page-header-row">
                <div>
                    <span class="eyebrow-badge">
                        <i data-lucide="sparkles" aria-hidden="true"></i> VSTEP Writing Studio B1–B2
                    </span>
                    <h1 id="ws-heading">Kho Luyện Viết B1–B2 &amp; Mẫu Câu Khung</h1>
                    <p class="page-subtitle">60 đề Thư &amp; Luận có sẵn dàn ý, bảng nâng cấp từ vựng B1 → B2, bài mẫu dịch từng câu và chế độ luyện gợi nhớ câu.</p>
                </div>
                <div class="header-cta-group">
                    <a href="#/practice/writing" class="btn btn-secondary">
                        <i data-lucide="arrow-left" aria-hidden="true"></i> Kho 30 đề thi gốc
                    </a>
                </div>
            </div>

            <div class="ws-mode-switcher" role="tablist" aria-label="Chọn phân hệ luyện viết">
                <button type="button" class="ws-mode-btn ${activeMode === "p1" ? "active" : ""}" data-ws-mode="p1">
                    <i data-lucide="mail" aria-hidden="true"></i> Part 1: Viết Thư (30 đề)
                </button>
                <button type="button" class="ws-mode-btn ${activeMode === "p2" ? "active" : ""}" data-ws-mode="p2">
                    <i data-lucide="file-pen-line" aria-hidden="true"></i> Part 2: Viết Luận (30 đề)
                </button>
                <button type="button" class="ws-mode-btn ${activeMode === "patterns" ? "active" : ""}" data-ws-mode="patterns">
                    <i data-lucide="layers" aria-hidden="true"></i> Sổ tay Mẫu câu khung
                </button>
            </div>
        `;
    }

    function bindModeSwitcher(root) {
        root.querySelectorAll("[data-ws-mode]").forEach(btn => {
            btn.addEventListener("click", () => {
                const m = btn.getAttribute("data-ws-mode");
                studioState.catFilter = "all";
                studioState.searchQuery = "";
                window.location.hash = `#/writing-studio/${m}`;
            });
        });
    }

    function renderHub() {
        const root = document.getElementById("writing-studio-root");
        if (!root) return;
        stopTimer();
        studioState.activeEssay = null;

        const { escapeHtml } = getPortal();

        if (studioState.mode === "patterns") {
            const theme = getPortal().getTheme();
            root.innerHTML = `
                ${renderModeHeader("patterns")}
                <div class="ws-filter-bar">
                    <div class="ws-cat-pills" role="tablist" aria-label="Chọn dạng bài luận">
                        ${PATTERN_TABS.map(t => `
                            <button type="button" class="ws-cat-pill ${studioState.patternType === t.id ? "active" : ""}" data-pattern-type="${t.id}">
                                ${escapeHtml(t.label)}
                            </button>
                        `).join("")}
                    </div>
                </div>
                <div class="ws-trainer-frame-wrap">
                    <iframe id="ws-trainer-iframe" class="ws-trainer-frame" src="static/writing/pattern-trainer.html?type=${encodeURIComponent(studioState.patternType)}" title="Sổ tay mẫu câu khung VSTEP"></iframe>
                </div>
            `;
            bindModeSwitcher(root);
            const iframe = document.getElementById("ws-trainer-iframe");
            if (iframe) {
                iframe.onload = () => getPortal().syncIframeTheme(iframe, theme);
            }
            root.querySelectorAll("[data-pattern-type]").forEach(btn => {
                btn.addEventListener("click", () => {
                    const pType = btn.getAttribute("data-pattern-type");
                    window.location.hash = `#/writing-studio/patterns/${pType}`;
                });
            });
            lucide.createIcons({ nodes: [root] });
            return;
        }

        const list = studioState.mode === "p1" ? studioState.part1 : studioState.part2;
        const cats = studioState.mode === "p1" ? PART1_CATEGORIES : PART2_CATEGORIES;
        const drafts = readMap(STORAGE_KEYS.DRAFTS);
        const doneMap = readMap(STORAGE_KEYS.DONE);

        const doneCount = list.filter(e => Boolean(doneMap[getEssayKey(e)] || drafts[getEssayKey(e)])).length;
        const pct = Math.round((doneCount / Math.max(1, list.length)) * 100);

        const filtered = list.filter(e => {
            if (studioState.catFilter !== "all" && e.type !== studioState.catFilter) return false;
            if (studioState.searchQuery) {
                const hay = `${e.id} ${e.title} ${e.typeLabel} ${e.context}`.toLowerCase();
                if (!hay.includes(studioState.searchQuery)) return false;
            }
            return true;
        });

        root.innerHTML = `
            ${renderModeHeader(studioState.mode)}

            <div class="ws-kpi-strip">
                <div class="kpi-card">
                    <span class="kpi-label">Số lượng bộ đề</span>
                    <strong class="kpi-value">${list.length} đề</strong>
                    <span class="kpi-sub">${studioState.mode === "p1" ? "20 phút • ≥120 từ • Viết Thư/Email" : "40 phút • ≥250 từ • Viết Luận B2"}</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Đã lưu nháp / luyện tập</span>
                    <strong class="kpi-value text-success">${doneCount} / ${list.length}</strong>
                    <span class="kpi-sub">Tiến độ hoàn thành ${pct}%</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Tính năng hỗ trợ</span>
                    <strong class="kpi-value text-primary">B1 &amp; B2</strong>
                    <span class="kpi-sub">${studioState.mode === "p1" ? "Bài mẫu + Dịch từng câu + Gợi nhớ câu" : "Dàn ý + Từ vựng B2 + Bài mẫu + Gợi nhớ câu"}</span>
                </div>
            </div>

            <div class="ws-filter-bar">
                <div class="ws-cat-pills" role="tablist" aria-label="Lọc theo dạng bài">
                    ${cats.map(c => `
                        <button type="button" class="ws-cat-pill ${studioState.catFilter === c.key ? "active" : ""}" data-ws-cat="${c.key}">
                            ${escapeHtml(c.label)}
                        </button>
                    `).join("")}
                </div>
                <div class="search-input-wrap" style="min-width: 240px;">
                    <i data-lucide="search" aria-hidden="true"></i>
                    <input type="search" id="ws-search-input" class="pro-input search" value="${escapeHtml(studioState.searchQuery)}" placeholder="Tìm chủ đề viết...">
                </div>
            </div>

            <div class="exams-list-grid" id="ws-cards-grid">
                ${filtered.length === 0 ? `
                    <div class="empty-grid-state">
                        <i data-lucide="search-x" aria-hidden="true"></i>
                        <h4>Không tìm thấy đề viết phù hợp</h4>
                        <p>Hãy thử chọn dạng bài khác hoặc xóa từ khóa tìm kiếm.</p>
                    </div>
                ` : filtered.map(essay => {
                    const key = getEssayKey(essay);
                    const hasDraft = Boolean(drafts[key]);
                    const isDone = Boolean(doneMap[key] || hasDraft);
                    const partNum = essay.part || 2;
                    return `
                        <article class="exam-list-card ${isDone ? "is-completed" : ""}" tabindex="0" data-open-ws-essay="${partNum}:${essay.id}">
                            <div class="exam-card-top">
                                <div class="skill-icon-box writing">
                                    <i data-lucide="${partNum === 1 ? "mail" : "pen-tool"}" aria-hidden="true"></i>
                                </div>
                                <div class="exam-card-badges">
                                    <span class="attempt-pill ${isDone ? "done" : "todo"}">${isDone ? "Đã lưu bài" : "Chưa làm"}</span>
                                    <span class="badge">#P${partNum}-${String(essay.id).padStart(2, "0")}</span>
                                </div>
                            </div>
                            <div class="exam-card-body">
                                <h4>${String(essay.id).padStart(2, "0")}. ${escapeHtml(essay.title)}</h4>
                                <p class="exam-topic-preview">${escapeHtml(essay.typeLabel)}</p>
                            </div>
                            <div class="exam-card-meta">
                                <span><i data-lucide="clock" aria-hidden="true"></i> ${partNum === 1 ? "20 phút" : "40 phút"}</span>
                                <span><i data-lucide="type" aria-hidden="true"></i> ${partNum === 1 ? "≥120 từ" : "≥250 từ"}</span>
                            </div>
                            <div class="btn-card-cta">
                                <span>Mở bài luyện viết</span>
                                <i data-lucide="arrow-right" aria-hidden="true"></i>
                            </div>
                        </article>
                    `;
                }).join("")}
            </div>
        `;

        bindModeSwitcher(root);

        root.querySelectorAll("[data-ws-cat]").forEach(btn => {
            btn.addEventListener("click", () => {
                studioState.catFilter = btn.getAttribute("data-ws-cat");
                renderHub();
            });
        });

        const searchEl = document.getElementById("ws-search-input");
        searchEl?.addEventListener("input", () => {
            studioState.searchQuery = searchEl.value.toLowerCase().trim();
            renderHub();
            const nextInput = document.getElementById("ws-search-input");
            if (nextInput) {
                nextInput.focus();
                nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
            }
        });

        root.querySelectorAll("[data-open-ws-essay]").forEach(card => {
            const go = () => {
                const [p, id] = card.getAttribute("data-open-ws-essay").split(":");
                window.location.hash = `#/writing-studio/p${p}/${id}`;
            };
            card.addEventListener("click", go);
            card.addEventListener("keydown", e => {
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); }
            });
        });

        lucide.createIcons({ nodes: [root] });
    }

    function openEssayWorkspace(partNum, id) {
        const list = partNum === 1 ? studioState.part1 : studioState.part2;
        const essay = list.find(e => e.id === id);
        if (!essay) {
            window.location.hash = `#/writing-studio/p${partNum}`;
            return;
        }
        studioState.activeEssay = { ...essay, part: partNum };
        studioState.activeTab = "write";
        studioState.sampleLevel = "b2";
        resetTimer(partNum === 1 ? 20 : 40);
        initPracticeData();
        renderEssayWorkspace();
    }

    function renderEssayWorkspace() {
        const root = document.getElementById("writing-studio-root");
        const essay = studioState.activeEssay;
        if (!root || !essay) return;

        const { escapeHtml } = getPortal();
        const isPart2 = essay.part === 2;
        const targetWords = isPart2 ? 250 : 120;
        const drafts = readMap(STORAGE_KEYS.DRAFTS);
        const savedDraft = drafts[getEssayKey(essay)] || "";
        const wordCount = savedDraft.trim() ? savedDraft.trim().split(/\s+/).length : 0;

        root.innerHTML = `
            <div class="ws-essay-topbar">
                <div class="ws-topbar-left">
                    <a href="#/writing-studio/p${essay.part}" class="btn btn-secondary">
                        <i data-lucide="arrow-left" aria-hidden="true"></i> Danh sách đề
                    </a>
                    <span class="writing-type-pill" style="margin-bottom:0;">${escapeHtml(essay.typeLabel)}</span>
                    <span class="badge">#P${essay.part}-${String(essay.id).padStart(2, "0")}</span>
                </div>
                <div class="ws-topbar-right">
                    <div class="ws-timer-pill" id="ws-timer-display">
                        <i data-lucide="clock" aria-hidden="true" style="width:15px;height:15px;"></i>
                        <span>${essay.part === 1 ? "20:00" : "40:00"}</span>
                    </div>
                    <button type="button" class="btn btn-secondary" id="ws-timer-btn">Bắt đầu</button>
                    <button type="button" class="btn btn-ghost" id="ws-timer-reset" title="Đặt lại đồng hồ">Đặt lại</button>
                </div>
            </div>

            <div class="ws-prompt-card">
                <div class="ws-prompt-label">
                    <i data-lucide="clipboard-list" aria-hidden="true" style="width:15px;height:15px;"></i>
                    Đề bài ${String(essay.id).padStart(2, "0")}: ${escapeHtml(essay.title)}
                </div>
                <div class="ws-prompt-context">${escapeHtml(essay.context)}</div>
                <div class="ws-prompt-task">${escapeHtml(essay.task)}</div>
                <div class="ws-hints-row">
                    ${(essay.hints || []).map(h => `<span class="ws-hint-chip">${escapeHtml(h)}</span>`).join("")}
                </div>
            </div>

            <div class="ws-tabs-bar" role="tablist">
                <button type="button" class="ws-tab-btn ${studioState.activeTab === "write" ? "active" : ""}" data-ws-tab="write">
                    <i data-lucide="pen-tool" aria-hidden="true"></i> Viết bài
                </button>
                ${isPart2 ? `
                    <button type="button" class="ws-tab-btn ${studioState.activeTab === "outline" ? "active" : ""}" data-ws-tab="outline">
                        <i data-lucide="list-tree" aria-hidden="true"></i> Dàn ý
                    </button>
                    <button type="button" class="ws-tab-btn ${studioState.activeTab === "vocab" ? "active" : ""}" data-ws-tab="vocab">
                        <i data-lucide="book-a" aria-hidden="true"></i> Từ vựng B2
                    </button>
                ` : ""}
                <button type="button" class="ws-tab-btn ${studioState.activeTab === "sample" ? "active" : ""}" data-ws-tab="sample">
                    <i data-lucide="book-open-check" aria-hidden="true"></i> Bài mẫu B1 &amp; B2
                </button>
                <button type="button" class="ws-tab-btn ${studioState.activeTab === "practice" ? "active" : ""}" data-ws-tab="practice">
                    <i data-lucide="brain" aria-hidden="true"></i> Luyện câu B2
                </button>
                ${isPart2 && PATTERN_TYPE_MAP[essay.type] ? `
                    <button type="button" class="ws-tab-btn" id="ws-open-pattern-btn">
                        <i data-lucide="layers" aria-hidden="true"></i> Mẫu câu khung
                    </button>
                ` : ""}
            </div>

            <div id="ws-tab-body"></div>
        `;

        document.getElementById("ws-timer-btn").onclick = toggleTimer;
        document.getElementById("ws-timer-reset").onclick = () => resetTimer(essay.part === 1 ? 20 : 40);
        updateTimerUI();

        root.querySelectorAll("[data-ws-tab]").forEach(btn => {
            btn.addEventListener("click", () => {
                studioState.activeTab = btn.getAttribute("data-ws-tab");
                root.querySelectorAll("[data-ws-tab]").forEach(b => b.classList.toggle("active", b === btn));
                renderTabContent(wordCount, targetWords);
            });
        });

        document.getElementById("ws-open-pattern-btn")?.addEventListener("click", () => {
            const pType = PATTERN_TYPE_MAP[essay.type] || "advantages-disadvantages";
            window.location.hash = `#/writing-studio/patterns/${pType}`;
        });

        renderTabContent(wordCount, targetWords);
        lucide.createIcons({ nodes: [root] });
    }

    function renderTabContent() {
        const container = document.getElementById("ws-tab-body");
        const essay = studioState.activeEssay;
        if (!container || !essay) return;

        if (studioState.activeTab === "write") renderWriteTab(container, essay);
        else if (studioState.activeTab === "outline") renderOutlineTab(container, essay);
        else if (studioState.activeTab === "vocab") renderVocabTab(container, essay);
        else if (studioState.activeTab === "sample") renderSampleTab(container, essay);
        else if (studioState.activeTab === "practice") renderPracticeTab(container);

        lucide.createIcons({ nodes: [container] });
    }

    function renderWriteTab(container, essay) {
        const { escapeHtml, showToast } = getPortal();
        const drafts = readMap(STORAGE_KEYS.DRAFTS);
        const key = getEssayKey(essay);
        const savedText = drafts[key] || "";
        const targetWords = essay.part === 1 ? 120 : 250;
        const warnWords = essay.part === 1 ? 100 : 200;

        container.innerHTML = `
            <div class="bento-card">
                <div class="ws-word-progress-wrap">
                    <span class="word-count-badge" id="ws-word-badge">0/${targetWords} từ</span>
                    <div class="ws-word-bar-track"><div class="ws-word-bar-fill" id="ws-word-bar"></div></div>
                    <span class="muted-xs" id="ws-save-note">Tự động lưu nháp trên trình duyệt</span>
                </div>
                <textarea class="writing-textarea" id="ws-essay-textarea" style="min-height:320px;" placeholder="Bắt đầu viết bài của bạn tại đây (tối thiểu ${targetWords} từ)...">${escapeHtml(savedText)}</textarea>
                <div class="writing-footer" style="margin-top: var(--space-3);">
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button type="button" class="btn btn-primary" id="ws-save-draft-btn">
                            <i data-lucide="save" aria-hidden="true"></i> Lưu nháp &amp; Đánh dấu đã làm
                        </button>
                        <button type="button" class="btn btn-secondary" id="ws-clear-draft-btn">
                            <i data-lucide="trash-2" aria-hidden="true"></i> Xóa bài viết
                        </button>
                    </div>
                </div>
            </div>
        `;

        const textarea = document.getElementById("ws-essay-textarea");
        const badge = document.getElementById("ws-word-badge");
        const bar = document.getElementById("ws-word-bar");
        const note = document.getElementById("ws-save-note");

        const refreshCount = () => {
            const txt = textarea.value.trim();
            const count = txt ? txt.split(/\s+/).length : 0;
            badge.textContent = `${count}/${targetWords} từ`;
            badge.className = `word-count-badge${count >= targetWords ? " sufficient" : ""}`;
            const pct = Math.min(100, Math.round((count / targetWords) * 100));
            bar.style.width = `${pct}%`;
            bar.className = `ws-word-bar-fill ${count >= targetWords ? "good" : count >= warnWords ? "warn" : ""}`;
        };

        textarea.addEventListener("input", () => {
            refreshCount();
            const nextDrafts = readMap(STORAGE_KEYS.DRAFTS);
            nextDrafts[key] = textarea.value;
            writeMap(STORAGE_KEYS.DRAFTS, nextDrafts);
            note.textContent = "Đã tự động lưu nháp";
        });

        document.getElementById("ws-save-draft-btn").onclick = () => {
            const nextDrafts = readMap(STORAGE_KEYS.DRAFTS);
            nextDrafts[key] = textarea.value;
            writeMap(STORAGE_KEYS.DRAFTS, nextDrafts);
            const doneMap = readMap(STORAGE_KEYS.DONE);
            doneMap[key] = true;
            writeMap(STORAGE_KEYS.DONE, doneMap);
            showToast("Đã lưu bài viết và cập nhật tiến độ!", "success");
        };

        document.getElementById("ws-clear-draft-btn").onclick = () => {
            if (!confirm("Xóa toàn bộ nội dung đang viết?")) return;
            textarea.value = "";
            const nextDrafts = readMap(STORAGE_KEYS.DRAFTS);
            delete nextDrafts[key];
            writeMap(STORAGE_KEYS.DRAFTS, nextDrafts);
            refreshCount();
            showToast("Đã xóa nội dung bài viết.", "info");
        };

        refreshCount();
    }

    function renderOutlineTab(container, essay) {
        const outline = essay.outline;
        if (!outline) {
            container.innerHTML = `<div class="bento-card"><p class="muted-sm">Đề bài này không có dàn ý chi tiết.</p></div>`;
            return;
        }
        container.innerHTML = `
            <div class="ws-outline-grid">
                <div class="ws-outline-block">
                    <h4><i data-lucide="compass" aria-hidden="true"></i> Mở bài (Introduction)</h4>
                    <p>${sanitizeInlineFormatting(outline.intro)}</p>
                </div>
                <div class="ws-outline-block">
                    <h4><i data-lucide="list-checks" aria-hidden="true"></i> Thân bài (Body Paragraphs)</h4>
                    <ul>${(outline.body || []).map(b => `<li>${sanitizeInlineFormatting(b)}</li>`).join("")}</ul>
                </div>
                <div class="ws-outline-block">
                    <h4><i data-lucide="check-circle-2" aria-hidden="true"></i> Kết bài (Conclusion)</h4>
                    <p>${sanitizeInlineFormatting(outline.conc)}</p>
                </div>
            </div>
        `;
    }

    function renderVocabTab(container, essay) {
        const { escapeHtml } = getPortal();
        const vocab = essay.vocab;
        if (!vocab || Object.keys(vocab).length === 0) {
            container.innerHTML = `<div class="bento-card"><p class="muted-sm">Đề bài này không có bảng từ vựng mở rộng.</p></div>`;
            return;
        }

        const sections = Object.entries(vocab).map(([sectionName, pairs]) => {
            const cleanPairs = (pairs || []).filter(([b1, , b2]) => {
                const l1 = (b1 || "").trim();
                const l2 = (b2 || "").trim();
                return !(l1 === "B1" && l2 === "B2");
            });

            return `
                <div class="ws-vocab-card">
                    <h4>${escapeHtml(sectionName)}</h4>
                    ${cleanPairs.map(([b1, b1vi, b2, b2vi]) => `
                        <div class="ws-vocab-row">
                            <div class="ws-vp-b1">
                                <span>${escapeHtml(b1)}</span>
                                ${b1vi ? `<span class="ws-vp-vi">${escapeHtml(b1vi)}</span>` : ""}
                            </div>
                            <span class="ws-vp-arrow">→</span>
                            <div class="ws-vp-b2">
                                <span>${escapeHtml(b2)}</span>
                                ${b2vi ? `<span class="ws-vp-vi">${escapeHtml(b2vi)}</span>` : ""}
                            </div>
                            ${b2 && b2vi ? `
                                <button type="button" class="btn btn-ghost btn-save-ws-vocab" style="min-height:32px;padding:0 8px;font-size:0.75rem;" data-term="${escapeHtml(b2)}" data-meaning="${escapeHtml(b2vi)}" title="Lưu vào Sổ tay Flashcard">
                                    <i data-lucide="bookmark-plus" aria-hidden="true" style="width:14px;height:14px;"></i>
                                </button>
                            ` : `<span></span>`}
                        </div>
                    `).join("")}
                </div>
            `;
        }).join("");

        container.innerHTML = `
            <div class="cloze-instruction" style="margin-bottom: var(--space-4);">
                So sánh cách diễn đạt nâng cấp từ <strong>B1 → B2</strong> và nhấn biểu tượng đánh dấu để lưu cụm từ hay vào <strong>Sổ tay từ vựng (Flashcards)</strong>.
            </div>
            <div class="ws-vocab-sections">${sections}</div>
        `;

        container.querySelectorAll(".btn-save-ws-vocab").forEach(btn => {
            btn.addEventListener("click", () => {
                getPortal().addVocabItem(
                    btn.getAttribute("data-term"),
                    btn.getAttribute("data-meaning"),
                    `Chủ đề Viết: ${essay.title}`
                );
            });
        });
    }

    function wrapSampleSentences(paperEl, translations) {
        let transIdx = 0;
        const sentenceRegex = /[^.!?]+(?:[.!?]+(?=\s|$)|$)/g;

        Array.from(paperEl.querySelectorAll("p")).forEach(p => {
            const map = [];
            const walk = (n) => {
                if (n.nodeType === Node.TEXT_NODE) {
                    const t = n.nodeValue;
                    for (let i = 0; i < t.length; i++) map.push({ node: n, offset: i, char: t[i] });
                } else {
                    for (let i = 0; i < n.childNodes.length; i++) walk(n.childNodes[i]);
                }
            };
            walk(p);

            const plainText = map.map(x => x.char).join("");
            const sentences = [];
            let m;
            sentenceRegex.lastIndex = 0;
            while ((m = sentenceRegex.exec(plainText)) !== null) {
                let s = m.index;
                let e = s + m[0].length;
                while (s < e && /\s/.test(plainText[s])) s++;
                while (e > s && /\s/.test(plainText[e - 1])) e--;
                if (s < e) sentences.push({ start: s, end: e });
            }

            const segments = [];
            sentences.forEach(s => {
                if (transIdx >= translations.length) return;
                const vi = translations[transIdx++];
                let seg = null;
                for (let k = s.start; k < s.end; k++) {
                    const cm = map[k];
                    if (!seg || seg.node !== cm.node) {
                        if (seg) segments.push(seg);
                        seg = { node: cm.node, start: cm.offset, end: cm.offset + 1, vi, sentIdx: transIdx };
                    } else {
                        seg.end = cm.offset + 1;
                    }
                }
                if (seg) segments.push(seg);
            });

            for (let i = segments.length - 1; i >= 0; i--) {
                const seg = segments[i];
                seg.node.splitText(seg.end);
                const mid = seg.node.splitText(seg.start);
                const span = document.createElement("span");
                span.className = `ws-sv ws-s-${seg.sentIdx}`;
                span.setAttribute("data-vi", seg.vi);
                mid.parentNode.insertBefore(span, mid);
                span.appendChild(mid);
            }
        });
    }

    function renderSampleTab(container, essay) {
        const level = studioState.sampleLevel;
        const raw = (level === "b1" ? essay.b1Sample : essay.b2Sample) || "";
        const trans = (level === "b1" ? essay.b1Trans : essay.b2Trans) || [];
        const cleanRaw = raw.replace(/\(\d+\s+words\)\s*$/i, "").trim();
        const paragraphsHtml = cleanRaw.split(/\n\n+/).map(p => `<p>${sanitizeInlineFormatting(p.trim(), true)}</p>`).join("");

        container.innerHTML = `
            <div class="ws-sample-controls">
                <div class="practice-mode-selector">
                    <button type="button" class="mode-select-btn ${level === "b1" ? "active" : ""}" data-sample-lvl="b1">Bài mẫu B1</button>
                    <button type="button" class="mode-select-btn ${level === "b2" ? "active" : ""}" data-sample-lvl="b2">Bài mẫu B2</button>
                </div>
                <span class="muted-xs">Rê chuột hoặc chạm vào bất kỳ câu nào để xem bản dịch tiếng Việt</span>
            </div>
            <div class="ws-sample-paper" id="ws-sample-paper">${paragraphsHtml}</div>
            <div class="ws-translation-bar" id="ws-sample-trans-bar" style="display:none;">
                <small>Bản dịch tiếng Việt</small>
                <div id="ws-sample-trans-text"></div>
            </div>
        `;

        const paper = document.getElementById("ws-sample-paper");
        if (paper && trans.length) {
            wrapSampleSentences(paper, trans);
        }

        const transBar = document.getElementById("ws-sample-trans-bar");
        const transText = document.getElementById("ws-sample-trans-text");
        const tooltip = document.getElementById("sentence-tooltip");

        const showSentenceVi = (svEl) => {
            const vi = svEl.getAttribute("data-vi") || "";
            if (!vi) return;
            if (transBar && transText) {
                transText.textContent = vi;
                transBar.style.display = "block";
            }
            if (tooltip && window.innerWidth > 768) {
                tooltip.textContent = vi;
                tooltip.style.display = "block";
                const rect = svEl.getBoundingClientRect();
                const th = tooltip.offsetHeight;
                const tw = tooltip.offsetWidth;
                let top = rect.top + window.scrollY - th - 8;
                if (rect.top - th - 8 < 0) top = rect.bottom + window.scrollY + 8;
                const left = Math.max(tw / 2 + 12, Math.min(rect.left + rect.width / 2 + window.scrollX, window.innerWidth - tw / 2 - 12));
                tooltip.style.left = `${left}px`;
                tooltip.style.top = `${top}px`;
                tooltip.classList.add("active");
            }
        };

        paper?.addEventListener("mouseover", e => {
            const sv = e.target.closest(".ws-sv");
            if (!sv) return;
            const sCls = Array.from(sv.classList).find(c => c.startsWith("ws-s-"));
            if (sCls) paper.querySelectorAll(`.${sCls}`).forEach(el => el.classList.add("hovered"));
            showSentenceVi(sv);
        });

        paper?.addEventListener("mouseout", e => {
            const sv = e.target.closest(".ws-sv");
            if (!sv) return;
            const sCls = Array.from(sv.classList).find(c => c.startsWith("ws-s-"));
            if (sCls) paper.querySelectorAll(`.${sCls}`).forEach(el => el.classList.remove("hovered"));
            if (tooltip) {
                tooltip.classList.remove("active");
                tooltip.style.display = "none";
            }
        });

        paper?.addEventListener("click", e => {
            const sv = e.target.closest(".ws-sv");
            if (!sv) return;
            paper.querySelectorAll(".ws-sv").forEach(el => el.classList.remove("active-sentence"));
            const sCls = Array.from(sv.classList).find(c => c.startsWith("ws-s-"));
            if (sCls) paper.querySelectorAll(`.${sCls}`).forEach(el => el.classList.add("active-sentence"));
            showSentenceVi(sv);
        });

        container.querySelectorAll("[data-sample-lvl]").forEach(btn => {
            btn.addEventListener("click", () => {
                studioState.sampleLevel = btn.getAttribute("data-sample-lvl");
                if (tooltip) { tooltip.classList.remove("active"); tooltip.style.display = "none"; }
                renderSampleTab(container, essay);
            });
        });
    }

    function initPracticeData() {
        const essay = studioState.activeEssay;
        if (!essay) return;
        const raw = (essay.b2Sample || "").replace(/\(\d+\s+words\)\s*$/i, "").trim();
        const trans = essay.b2Trans || [];
        const paragraphs = raw.split(/\n\n+/);
        const sentenceRegex = /[^.!?]+(?:[.!?]+(?=\s|$)|$)/g;

        const all = [];
        let gIdx = 0;
        paragraphs.forEach((pText, pIdx) => {
            const cleanP = pText.replace(/<\/?[^>]+(>|$)/g, "").trim();
            let m;
            sentenceRegex.lastIndex = 0;
            while ((m = sentenceRegex.exec(cleanP)) !== null) {
                const s = m[0].trim();
                if (s) {
                    all.push({
                        index: gIdx,
                        text: s,
                        translation: trans[gIdx] || "",
                        paragraphIdx: pIdx,
                        userInput: "",
                        checked: false,
                        score: 0,
                        showHint: false,
                        diff: []
                    });
                    gIdx++;
                }
            }
        });

        studioState.practiceSentences = all;
        studioState.hiddenIndices = new Set();
        studioState.activePracticeIdx = null;

        const total = all.length;
        if (total === 0) return;

        if (studioState.hideRatio >= 1.0) {
            for (let i = 0; i < total; i++) studioState.hiddenIndices.add(i);
        } else {
            const count = Math.max(1, Math.round(total * studioState.hideRatio));
            const indices = Array.from({ length: total }, (_, i) => i);
            for (let i = indices.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [indices[i], indices[j]] = [indices[j], indices[i]];
            }
            for (let i = 0; i < count; i++) studioState.hiddenIndices.add(indices[i]);
        }
    }

    function renderPracticeTab(container) {
        const { escapeHtml, getFirstLetterHint, diffWords } = getPortal();
        const sents = studioState.practiceSentences;
        const hidden = studioState.hiddenIndices;

        let hiddenCount = 0;
        let doneCount = 0;
        sents.forEach(s => {
            if (hidden.has(s.index)) {
                hiddenCount++;
                if (s.checked && s.score >= 85) doneCount++;
            }
        });
        const pct = hiddenCount ? Math.round((doneCount / hiddenCount) * 100) : 0;

        // Group sentences by paragraph for the paper
        const paraMap = new Map();
        sents.forEach(s => {
            if (!paraMap.has(s.paragraphIdx)) paraMap.set(s.paragraphIdx, []);
            paraMap.get(s.paragraphIdx).push(s);
        });

        const paperHtml = Array.from(paraMap.values()).map(pSents => {
            const inner = pSents.map(s => {
                if (hidden.has(s.index)) {
                    const cls = `ws-blank-pill ${studioState.activePracticeIdx === s.index ? "active" : ""} ${s.checked && s.score >= 85 ? "correct" : ""}`;
                    const label = s.checked ? `Câu ${s.index + 1} (${s.score}%)` : `Câu ${s.index + 1}: Điền câu`;
                    return `<button type="button" class="${cls}" data-blank-idx="${s.index}">${label}</button>`;
                }
                return `<span>${escapeHtml(s.text)}</span>`;
            }).join(" ");
            return `<p>${inner}</p>`;
        }).join("");

        const cardsHtml = sents.filter(s => hidden.has(s.index)).map(s => {
            const cls = `ws-recall-card ${studioState.activePracticeIdx === s.index ? "active" : ""} ${s.checked && s.score >= 85 ? "completed" : ""}`;
            const statusText = s.checked ? `Đã kiểm tra (${s.score}%)` : "Chưa làm";
            const badgeCls = s.score >= 85 ? "match" : s.score >= 50 ? "near-match" : "poor-match";
            const diffHtml = s.checked ? s.diff.map(d => `<span class="diff-w ${d.type}">${escapeHtml(d.word)}</span>`).join("") : "";

            return `
                <div class="${cls}" id="ws-recall-card-${s.index}" data-card-idx="${s.index}">
                    <div class="sentence-recall-header" style="padding:0;min-height:auto;cursor:default;">
                        <div class="sentence-title-area">
                            <span class="sentence-number-badge">${s.index + 1}</span>
                            <strong>Câu ${s.index + 1} (Đoạn ${s.paragraphIdx + 1})</strong>
                        </div>
                        <span class="muted-xs">${statusText}</span>
                    </div>
                    <div class="ws-recall-vi">${escapeHtml(s.translation || "Chưa có bản dịch tiếng Việt cho câu này.")}</div>
                    ${s.showHint ? `<div class="hint-display-box active"><div class="hint-title">Gợi ý chữ cái đầu</div><div class="first-letter-text">${escapeHtml(getFirstLetterHint(s.text))}</div></div>` : ""}
                    <textarea class="sentence-recall-textarea" id="ws-recall-input-${s.index}" data-recall-input="${s.index}" placeholder="Dịch lại sang câu tiếng Anh...">${escapeHtml(s.userInput)}</textarea>
                    <div class="sentence-recall-controls">
                        <button type="button" class="btn-recall-check" data-check-idx="${s.index}"><i data-lucide="check" aria-hidden="true"></i> Kiểm tra</button>
                        <button type="button" class="btn-recall-hint" data-hint-idx="${s.index}"><i data-lucide="type" aria-hidden="true"></i> ${s.showHint ? "Ẩn gợi ý" : "Gợi ý chữ cái đầu"}</button>
                        <button type="button" class="btn-recall-hint" data-ans-idx="${s.index}"><i data-lucide="eye" aria-hidden="true"></i> Đáp án mẫu</button>
                    </div>
                    ${s.checked ? `
                        <div class="diff-output-box active">
                            <div class="diff-header">
                                <span class="diff-title">Đối chiếu đáp án mẫu B2</span>
                                <span class="diff-score-badge ${badgeCls}">Khớp ${s.score}%</span>
                            </div>
                            <div>${diffHtml}</div>
                        </div>
                    ` : ""}
                </div>
            `;
        }).join("");

        container.innerHTML = `
            <div class="bento-card" style="margin-bottom: var(--space-4);">
                <div class="card-head-between" style="flex-wrap:wrap;gap:12px;">
                    <div>
                        <h3 class="card-title"><i data-lucide="brain" aria-hidden="true"></i> Luyện dịch &amp; Gợi nhớ câu B2</h3>
                        <p class="muted-sm">Click vào ô trống trên bài mẫu bên trái để định vị nhanh thẻ luyện dịch tương ứng bên phải.</p>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                        <label for="ws-hide-ratio" class="muted-xs">Tỷ lệ ẩn câu:</label>
                        <select id="ws-hide-ratio" class="pro-select compact">
                            <option value="0.25" ${studioState.hideRatio === 0.25 ? "selected" : ""}>Ẩn 25% (Dễ)</option>
                            <option value="0.5" ${studioState.hideRatio === 0.5 ? "selected" : ""}>Ẩn 50% (Trung bình)</option>
                            <option value="1" ${studioState.hideRatio === 1 ? "selected" : ""}>Ẩn 100% (Thử thách)</option>
                        </select>
                        <button type="button" class="btn btn-secondary" id="ws-reshuffle-btn">
                            <i data-lucide="shuffle" aria-hidden="true"></i> Trộn lại
                        </button>
                    </div>
                </div>
                <div style="margin-top: var(--space-3);">
                    <div class="goal-progress-track" style="margin-bottom:6px;"><div class="goal-progress-fill" style="width:${pct}%;"></div></div>
                    <div class="muted-xs">Đã hoàn thành (độ khớp ≥ 85%): <strong>${doneCount} / ${hiddenCount} câu (${pct}%)</strong></div>
                </div>
            </div>

            <div class="ws-practice-grid">
                <div>
                    <h4 style="margin-bottom:var(--space-2);">Bài mẫu B2 với câu trống</h4>
                    <div class="ws-practice-paper">${paperHtml}</div>
                </div>
                <div>
                    <h4 style="margin-bottom:var(--space-2);">Thẻ luyện dịch chi tiết</h4>
                    <div class="ws-practice-cards">${cardsHtml || '<p class="muted-sm">Không có câu nào bị ẩn.</p>'}</div>
                </div>
            </div>
        `;

        document.getElementById("ws-hide-ratio").onchange = (e) => {
            studioState.hideRatio = parseFloat(e.target.value);
            initPracticeData();
            renderPracticeTab(container);
            lucide.createIcons({ nodes: [container] });
        };

        document.getElementById("ws-reshuffle-btn").onclick = () => {
            initPracticeData();
            renderPracticeTab(container);
            lucide.createIcons({ nodes: [container] });
        };

        container.querySelectorAll("[data-blank-idx]").forEach(btn => {
            btn.addEventListener("click", () => {
                const idx = parseInt(btn.getAttribute("data-blank-idx"), 10);
                studioState.activePracticeIdx = idx;
                renderPracticeTab(container);
                lucide.createIcons({ nodes: [container] });
                const card = document.getElementById(`ws-recall-card-${idx}`);
                card?.scrollIntoView({ behavior: "smooth", block: "nearest" });
                document.getElementById(`ws-recall-input-${idx}`)?.focus();
            });
        });

        container.querySelectorAll("[data-recall-input]").forEach(ta => {
            ta.addEventListener("input", () => {
                const idx = parseInt(ta.getAttribute("data-recall-input"), 10);
                if (sents[idx]) sents[idx].userInput = ta.value;
            });
        });

        const checkIdx = (idx) => {
            const s = sents[idx];
            if (!s) return;
            const ta = document.getElementById(`ws-recall-input-${idx}`);
            if (ta) s.userInput = ta.value;
            const diff = diffWords(s.text, s.userInput || "");
            const correctWords = diff.filter(d => d.type === "correct").length;
            const totalWords = s.text.trim().split(/\s+/).filter(Boolean).length;
            s.score = Math.min(100, Math.round((correctWords / Math.max(1, totalWords)) * 100));
            s.diff = diff;
            s.checked = true;
            studioState.activePracticeIdx = idx;
            renderPracticeTab(container);
            lucide.createIcons({ nodes: [container] });
        };

        container.querySelectorAll("[data-check-idx]").forEach(btn => {
            btn.addEventListener("click", () => checkIdx(parseInt(btn.getAttribute("data-check-idx"), 10)));
        });

        container.querySelectorAll("[data-hint-idx]").forEach(btn => {
            btn.addEventListener("click", () => {
                const idx = parseInt(btn.getAttribute("data-hint-idx"), 10);
                if (sents[idx]) sents[idx].showHint = !sents[idx].showHint;
                studioState.activePracticeIdx = idx;
                renderPracticeTab(container);
                lucide.createIcons({ nodes: [container] });
            });
        });

        container.querySelectorAll("[data-ans-idx]").forEach(btn => {
            btn.addEventListener("click", () => {
                const idx = parseInt(btn.getAttribute("data-ans-idx"), 10);
                if (sents[idx]) {
                    sents[idx].userInput = sents[idx].text;
                    const ta = document.getElementById(`ws-recall-input-${idx}`);
                    if (ta) ta.value = sents[idx].text;
                    checkIdx(idx);
                }
            });
        });
    }

    window.VSTEPWritingStudio = {
        async handleRoute(hash) {
            const root = document.getElementById("writing-studio-root");
            if (!root) return;

            try {
                if (!studioState.loaded) {
                    root.innerHTML = `<div class="bento-card"><p class="muted-sm">Đang tải Kho Viết B1–B2...</p></div>`;
                    await ensureDataLoaded();
                }
            } catch (err) {
                root.innerHTML = `<div class="bento-card"><p class="muted-sm">Không thể tải dữ liệu Kho Viết B1–B2.</p></div>`;
                return;
            }

            const essayMatch = hash.match(/^#\/writing-studio\/p([12])\/(\d+)$/);
            if (essayMatch) {
                const partNum = parseInt(essayMatch[1], 10);
                const id = parseInt(essayMatch[2], 10);
                studioState.mode = `p${partNum}`;
                localStorage.setItem(STORAGE_KEYS.MODE, studioState.mode);
                openEssayWorkspace(partNum, id);
                return;
            }

            const patternMatch = hash.match(/^#\/writing-studio\/patterns(?:\/([a-z-]+))?$/);
            if (patternMatch) {
                studioState.mode = "patterns";
                if (patternMatch[1]) studioState.patternType = patternMatch[1];
                localStorage.setItem(STORAGE_KEYS.MODE, "patterns");
                renderHub();
                return;
            }

            const listMatch = hash.match(/^#\/writing-studio\/(p[12])$/);
            if (listMatch) {
                studioState.mode = listMatch[1];
                localStorage.setItem(STORAGE_KEYS.MODE, studioState.mode);
            }
            renderHub();
        },

        onLeave() {
            stopTimer();
        },

        onThemeChange(theme) {
            const iframe = document.getElementById("ws-trainer-iframe");
            if (iframe) getPortal().syncIframeTheme(iframe, theme);
        }
    };
})();
