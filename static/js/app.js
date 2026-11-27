// VSTEP Pro Portal — Full UI/UX Pro Max WebApp Engine
// Offline-first Audio • 4-Skill Exam Simulator • Bento Analytics • Flashcard Notebook

document.addEventListener("DOMContentLoaded", () => {
    const STORAGE_KEYS = {
        THEME: "vstep_portal_theme",
        FONT_SCALE: "vstep_portal_font_scale",
        HISTORY: "vstep_portal_history_v1",
        DRAFTS: "vstep_portal_writing_drafts_v1",
        STARRED: "vstep_portal_starred_v1",
        VOCAB: "vstep_portal_vocab_v1",
        SETTINGS: "vstep_portal_settings_v1"
    };

    const SKILL_CONFIG = {
        listening: {
            label: "Nghe (Listening)",
            shortLabel: "Đề Nghe",
            examTitle: "Luyện đề NGHE",
            icon: "headphones",
            durationMin: 40,
            partDurationsMin: [10, 15, 15],
            partsCount: 3,
            questionsLabel: "35 câu • Offline Audio"
        },
        reading: {
            label: "Đọc (Reading)",
            shortLabel: "Đề Đọc",
            examTitle: "Luyện đề ĐỌC",
            icon: "book-open",
            durationMin: 60,
            partDurationsMin: [15, 15, 15, 15],
            partsCount: 4,
            questionsLabel: "40 câu • 4 bài đọc"
        },
        writing: {
            label: "Viết (Writing)",
            shortLabel: "Đề Viết",
            examTitle: "Luyện đề VIẾT",
            icon: "pen-tool",
            durationMin: 60,
            partDurationsMin: [20, 40],
            partsCount: 2,
            questionsLabel: "2 Tasks (Thư & Luận)"
        },
        speaking: {
            label: "Nói (Speaking)",
            shortLabel: "Đề Nói",
            examTitle: "Luyện đề NÓI",
            icon: "mic",
            durationMin: 12,
            partDurationsMin: [3, 4, 5],
            partsCount: 3,
            questionsLabel: "3 Parts ghi âm"
        }
    };

    const CORE_B2_VOCAB = [
        { term: "take steps to address", meaning: "thực hiện các biện pháp để giải quyết", example: "Governments should take steps to address environmental pollution." },
        { term: "play a pivotal role in", meaning: "đóng vai trò then chốt trong việc", example: "Education plays a pivotal role in shaping young people's future." },
        { term: "outweigh the drawbacks", meaning: "vượt trội hơn so với những hạn chế", example: "The long-term benefits clearly outweigh the potential drawbacks." },
        { term: "have a profound impact on", meaning: "có tác động sâu sắc đến", example: "Digital technology has had a profound impact on modern communication." },
        { term: "strike a balance between", meaning: "đạt được sự cân bằng giữa", example: "Students need to strike a balance between academic study and leisure." },
        { term: "raise public awareness of", meaning: "nâng cao nhận thức cộng đồng về", example: "Campaigns should be launched to raise public awareness of healthy habits." },
        { term: "on the one hand ... on the other hand", meaning: "một mặt ... mặt khác", example: "On the one hand, remote work saves commuting time; on the other hand, it may cause isolation." },
        { term: "broaden one's horizons", meaning: "mở mang tầm hiểu biết", example: "Studying abroad enables students to broaden their horizons." },
        { term: "be attributed to", meaning: "được quy cho nguyên nhân từ", example: "The rise in youth stress can be attributed to intense academic pressure." },
        { term: "foster sustainable development", meaning: "thúc đẩy sự phát triển bền vững", example: "Renewable energy policies help foster sustainable development." }
    ];

    const AUDIO_BASE_HOSTS = [
        "https://app.luyenthivstep.vn",
        "https://luyenthivstep.vn"
    ];

    const state = {
        exams: { reading: [], listening: [], writing: [], speaking: [] },
        examsMeta: { reading: [], listening: [], writing: [], speaking: [] },

        // Practice filters
        filterCategory: "all",
        filterPartScope: "all",
        filterStatus: "all",
        sortOrder: "id-asc",
        searchQuery: "",

        // Exam session state
        currentCategory: null,
        currentExamId: null,
        currentPartScope: null,
        currentExamData: null,
        userAnswers: {},
        flaggedQuestions: {},
        isSubmitted: false,
        examStartedAt: null,
        playbackRate: 1.0,
        hoverTransActive: false,
        currentTranslationSentences: [],

        // Timer
        examTimer: {
            interval: null,
            totalSeconds: 3600,
            remainingSeconds: 3600,
            isPaused: false,
            isFinished: false
        },

        // Writing & Speaking
        currentWritingTaskIdx: 0,
        userWritingAnswers: {},
        currentSpeakingPartIdx: 0,
        speakingRecordings: {},
        mediaRecorder: null,
        audioChunks: [],
        recordingTimer: null,
        recordingSeconds: 0,
        micAnalyserFrame: null,
        micAudioCtx: null,
        prepTimerInterval: null,
        prepSecondsLeft: 0,

        // Mock 4-Skill Session
        mockSession: null,

        // Flashcards
        flashcardIndex: 0,
        flashcardFlipped: false,

        // Charts
        trendChartInstance: null,
        radarChartInstance: null,

        // Accessibility Focus Restore
        lastDialogTrigger: null,
        testMicRecorder: null,
        testMicStream: null,
        testMicFrame: null,
        testMicCtx: null
    };

    const elements = {
        themeToggle: document.getElementById("theme-toggle-btn"),
        logoHome: document.getElementById("btn-logo-home"),
        mobileLogo: document.getElementById("btn-mobile-logo"),
        btnFocusSearch: document.getElementById("btn-focus-search"),
        btnUserHistory: document.getElementById("btn-user-history"),
        headerCompletedCount: document.getElementById("header-completed-count"),
        topbarTargetBadge: document.getElementById("topbar-target-badge"),
        srAnnouncer: document.getElementById("sr-announcer"),
        toastRegion: document.getElementById("toast-region"),

        // Sidebar widgets
        navBadgeTotal: document.getElementById("nav-badge-total"),
        navBadgeVocab: document.getElementById("nav-badge-vocab"),
        sidebarTargetPill: document.getElementById("sidebar-target-pill"),
        sidebarProgressBar: document.getElementById("sidebar-progress-bar"),
        sidebarProgressFill: document.getElementById("sidebar-progress-fill"),
        sidebarDoneText: document.getElementById("sidebar-done-text"),
        btnSidebarDevice: document.getElementById("btn-sidebar-device"),

        // Views
        dashboardView: document.getElementById("dashboard-view"),
        practiceView: document.getElementById("practice-view"),
        mockView: document.getElementById("mock-view"),
        notebookView: document.getElementById("notebook-view"),
        historyView: document.getElementById("history-view"),
        examView: document.getElementById("exam-view"),

        // Dashboard Elements
        dashRecommendTitle: document.getElementById("dash-recommend-title"),
        dashRecommendDesc: document.getElementById("dash-recommend-desc"),
        dashRecommendCta: document.getElementById("dash-recommend-cta"),
        dashEstBandShort: document.getElementById("dash-est-band-short"),
        btnQuick15m: document.getElementById("btn-quick-15m"),
        selectTargetBand: document.getElementById("select-target-band"),
        inputExamDate: document.getElementById("input-exam-date"),
        dashExamCountdown: document.getElementById("dash-exam-countdown"),
        dashGoalGapText: document.getElementById("dash-goal-gap-text"),
        dashTotalAttemptsLbl: document.getElementById("dash-total-attempts-lbl"),
        trendChartEmpty: document.getElementById("trend-chart-empty"),

        // Practice Elements
        statTotalExams: document.getElementById("stat-total-exams"),
        statDoneExams: document.getElementById("stat-done-exams"),
        statAvgScore: document.getElementById("stat-avg-score"),
        readingCount: document.getElementById("reading-count"),
        listeningCount: document.getElementById("listening-count"),
        writingCount: document.getElementById("writing-count"),
        speakingCount: document.getElementById("speaking-count"),
        readingDonePill: document.getElementById("reading-done-pill"),
        listeningDonePill: document.getElementById("listening-done-pill"),
        writingDonePill: document.getElementById("writing-done-pill"),
        speakingDonePill: document.getElementById("speaking-done-pill"),
        selectPartScope: document.getElementById("select-part-scope"),
        selectStatusFilter: document.getElementById("select-status-filter"),
        selectSortOrder: document.getElementById("select-sort-order"),
        searchExamInput: document.getElementById("search-exam-input"),
        examsGridContainer: document.getElementById("exams-grid-container"),

        // Mock Elements
        mockSelectListening: document.getElementById("mock-select-listening"),
        mockSelectReading: document.getElementById("mock-select-reading"),
        mockSelectWriting: document.getElementById("mock-select-writing"),
        mockSelectSpeaking: document.getElementById("mock-select-speaking"),
        btnRandomMock: document.getElementById("btn-random-mock"),
        btnStartCustomMock: document.getElementById("btn-start-custom-mock"),
        btnMockDeviceCheck: document.getElementById("btn-mock-device-check"),
        mockSessionSummary: document.getElementById("mock-session-summary"),
        mockStepperBar: document.getElementById("mock-stepper-bar"),

        // Notebook / Flashcards
        btnSeedB2Vocab: document.getElementById("btn-seed-b2-vocab"),
        btnOpenAddVocab: document.getElementById("btn-open-add-vocab"),
        flashcardCounterText: document.getElementById("flashcard-counter-text"),
        flashcardCard: document.getElementById("flashcard-card"),
        fcFrontTerm: document.getElementById("fc-front-term"),
        fcFrontContext: document.getElementById("fc-front-context"),
        fcBackMeaning: document.getElementById("fc-back-meaning"),
        fcBackExample: document.getElementById("fc-back-example"),
        btnFcPrev: document.getElementById("btn-fc-prev"),
        btnFcNext: document.getElementById("btn-fc-next"),
        btnFcSpeak: document.getElementById("btn-fc-speak"),
        vocabSearchInput: document.getElementById("vocab-search-input"),
        vocabListContainer: document.getElementById("vocab-list-container"),

        // History & Backup
        kpiTotalAttempts: document.getElementById("kpi-total-attempts"),
        kpiUniqueDone: document.getElementById("kpi-unique-done"),
        kpiAvgListening: document.getElementById("kpi-avg-listening"),
        kpiAvgReading: document.getElementById("kpi-avg-reading"),
        kpiEstBand: document.getElementById("kpi-est-band"),
        historySkillFilter: document.getElementById("history-skill-filter"),
        historyItemsContainer: document.getElementById("history-items-container"),
        btnExportData: document.getElementById("btn-export-data"),
        inputImportData: document.getElementById("input-import-data"),
        btnClearHistory: document.getElementById("btn-clear-history"),

        // Exam Room
        examTitle: document.getElementById("exam-current-title"),
        examId: document.getElementById("exam-current-id"),
        examModeBadge: document.getElementById("exam-mode-badge"),
        examActionButtons: document.getElementById("exam-action-buttons"),
        examWorkspace: document.getElementById("exam-workspace-layout"),
        btnExamBack: document.getElementById("btn-exam-back"),
        btnExamSaveVocab: document.getElementById("btn-exam-save-vocab"),

        // Offcanvas & Native Dialogs
        offcanvas: document.getElementById("offcanvas-panel"),
        offcanvasTitle: document.getElementById("offcanvas-title"),
        offcanvasClose: document.getElementById("offcanvas-close-btn"),
        offcanvasBody: document.getElementById("offcanvas-body-content"),

        btnOpenDeviceCheck: document.getElementById("btn-open-device-check"),
        deviceModal: document.getElementById("device-modal"),
        deviceModalClose: document.getElementById("device-modal-close"),
        btnTestSpeaker: document.getElementById("btn-test-speaker"),
        speakerTestStatus: document.getElementById("speaker-test-status"),
        btnTestMicStart: document.getElementById("btn-test-mic-start"),
        btnTestMicStop: document.getElementById("btn-test-mic-stop"),
        micTestLevel: document.getElementById("mic-test-level"),
        micTestStatus: document.getElementById("mic-test-status"),
        micTestPlayback: document.getElementById("mic-test-playback"),

        vocabModal: document.getElementById("vocab-modal"),
        vocabModalClose: document.getElementById("vocab-modal-close"),
        vocabBtnCancel: document.getElementById("vocab-btn-cancel"),
        vocabForm: document.getElementById("vocab-form"),
        vocabInputTerm: document.getElementById("vocab-input-term"),
        vocabInputMeaning: document.getElementById("vocab-input-meaning"),
        vocabInputExample: document.getElementById("vocab-input-example"),

        writingStudioView: document.getElementById("writing-studio-view"),
        patternModal: document.getElementById("pattern-modal"),
        patternModalClose: document.getElementById("pattern-modal-close"),
        patternModalIframe: document.getElementById("pattern-modal-iframe")
    };

    // =========================================================================
    // 1. UTILITIES, TOASTS, STORAGE & THEME
    // =========================================================================
    function escapeHtml(str) {
        if (!str) return "";
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function announceSR(msg) {
        if (elements.srAnnouncer) elements.srAnnouncer.textContent = msg;
    }

    function showToast(message, variant = "info") {
        const iconMap = { success: "check-circle-2", warning: "alert-triangle", info: "info" };
        const toast = document.createElement("div");
        toast.className = `pro-toast ${variant}`;
        toast.innerHTML = `<i data-lucide="${iconMap[variant] || "info"}" aria-hidden="true"></i><span>${escapeHtml(message)}</span>`;
        elements.toastRegion.appendChild(toast);
        lucide.createIcons({ nodes: [toast] });
        announceSR(message);
        setTimeout(() => {
            toast.style.opacity = "0";
            setTimeout(() => toast.remove(), 220);
        }, 3600);
    }

    function readJSON(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) {
            return fallback;
        }
    }

    function writeJSON(key, val) {
        localStorage.setItem(key, JSON.stringify(val));
    }

    // Theme & Font Comfort Scale
    const initialTheme = localStorage.getItem(STORAGE_KEYS.THEME) || "light";
    document.documentElement.setAttribute("data-theme", initialTheme);

    const savedFontScale = localStorage.getItem(STORAGE_KEYS.FONT_SCALE) || "1";
    document.documentElement.style.setProperty("--passage-scale", `${savedFontScale}rem`);
    document.querySelectorAll(".size-btn").forEach(btn => {
        btn.classList.toggle("active", btn.getAttribute("data-font-scale") === savedFontScale);
        btn.addEventListener("click", () => {
            const sc = btn.getAttribute("data-font-scale");
            document.documentElement.style.setProperty("--passage-scale", `${sc}rem`);
            localStorage.setItem(STORAGE_KEYS.FONT_SCALE, sc);
            document.querySelectorAll(".size-btn").forEach(b => b.classList.toggle("active", b === btn));
        });
    });

    elements.themeToggle.addEventListener("click", () => {
        const cur = document.documentElement.getAttribute("data-theme");
        const next = cur === "dark" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem(STORAGE_KEYS.THEME, next);
        if (elements.dashboardView.classList.contains("active")) {
            renderDashboardCharts();
        }
        window.VSTEPWritingStudio?.onThemeChange?.(next);
        syncIframeTheme(elements.patternModalIframe, next);
    });

    function syncIframeTheme(iframe, theme) {
        if (!iframe || !iframe.contentWindow) return;
        try {
            iframe.contentWindow.document.documentElement.setAttribute("data-theme", theme);
            if (typeof iframe.contentWindow.onThemeChange === "function") {
                iframe.contentWindow.onThemeChange(theme);
            }
        } catch (e) {}
    }

    function getHistory() { return readJSON(STORAGE_KEYS.HISTORY, []); }
    function getStarredMap() { return readJSON(STORAGE_KEYS.STARRED, {}); }
    function getVocabList() { return readJSON(STORAGE_KEYS.VOCAB, []); }
    function getSettings() { return readJSON(STORAGE_KEYS.SETTINGS, { targetBand: "B2", examDate: "" }); }
    function getWritingDrafts() { return readJSON(STORAGE_KEYS.DRAFTS, {}); }

    function saveHistoryEntry(entry) {
        const list = getHistory();
        list.unshift({
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            ...entry
        });
        writeJSON(STORAGE_KEYS.HISTORY, list.slice(0, 250));
        refreshAllMetricsUI();
    }

    function getLatestAttempt(category, examId, partScope = null) {
        const list = getHistory();
        return list.find(item =>
            item.category === category &&
            item.examId === examId &&
            (partScope === null ? item.partScope === null : item.partScope === partScope)
        ) || list.find(item => item.category === category && item.examId === examId);
    }

    function saveWritingDraft(examId, taskIdx, text) {
        const drafts = getWritingDrafts();
        drafts[`w_${examId}_${taskIdx}`] = text;
        writeJSON(STORAGE_KEYS.DRAFTS, drafts);
    }

    function calcVstepScore10(correct, total) {
        if (!total) return 0;
        return Math.round(((correct / total) * 10) * 2) / 2;
    }

    function getVstepBand(score10) {
        if (score10 >= 8.5) return { code: "C1", label: "Bậc 5 (C1)", cls: "band-c1" };
        if (score10 >= 6.0) return { code: "B2", label: "Bậc 4 (B2)", cls: "band-b2" };
        if (score10 >= 4.0) return { code: "B1", label: "Bậc 3 (B1)", cls: "band-b1" };
        return { code: "<B1", label: "Chưa đạt B1", cls: "band-below" };
    }

    // =========================================================================
    // 2. DATA LOADING & GLOBAL METRICS SYNC
    // =========================================================================
    async function loadPortalData() {
        try {
            const [examsRes, metaRes] = await Promise.all([
                fetch("extracted_data/exams.json"),
                fetch("extracted_data/exams_meta.json").catch(() => null)
            ]);
            if (!examsRes.ok) throw new Error("Failed to fetch exams.json");
            state.exams = await examsRes.json();

            if (metaRes && metaRes.ok) {
                state.examsMeta = await metaRes.json();
            } else {
                ["reading", "listening", "writing", "speaking"].forEach(cat => {
                    state.examsMeta[cat] = (state.exams[cat] || []).map(id => ({
                        id,
                        category: cat,
                        title: `Đề ${cat} số ${String(id).padStart(2, "0")}`,
                        parts_count: SKILL_CONFIG[cat].partsCount,
                        questions_count: SKILL_CONFIG[cat].partsCount,
                        duration_minutes: SKILL_CONFIG[cat].durationMin,
                        topics: []
                    }));
                });
            }

            populateMockSelectors();
            initGoalSettingsUI();
            refreshAllMetricsUI();
            renderExamsGrid();
        } catch (err) {
            console.error("Error loading portal data:", err);
            showToast("Không thể tải danh mục đề thi. Hãy kiểm tra máy chủ tĩnh.", "warning");
        }
    }

    function refreshAllMetricsUI() {
        const rLen = (state.exams.reading || []).length;
        const lLen = (state.exams.listening || []).length;
        const wLen = (state.exams.writing || []).length;
        const sLen = (state.exams.speaking || []).length;
        const totalExams = rLen + lLen + wLen + sLen || 112;

        elements.readingCount.textContent = rLen;
        elements.listeningCount.textContent = lLen;
        elements.writingCount.textContent = wLen;
        elements.speakingCount.textContent = sLen;
        elements.statTotalExams.textContent = totalExams;
        elements.navBadgeTotal.textContent = totalExams;
        elements.navBadgeVocab.textContent = getVocabList().length;

        document.getElementById("tab-count-all").textContent = totalExams;
        document.getElementById("tab-count-listening").textContent = lLen;
        document.getElementById("tab-count-reading").textContent = rLen;
        document.getElementById("tab-count-writing").textContent = wLen;
        document.getElementById("tab-count-speaking").textContent = sLen;

        const history = getHistory();
        const doneSets = { listening: new Set(), reading: new Set(), writing: new Set(), speaking: new Set() };
        const scoresByCat = { listening: [], reading: [], writing: [], speaking: [] };

        history.forEach(h => {
            if (doneSets[h.category]) doneSets[h.category].add(h.examId);
            if (typeof h.vstepScore === "number" && scoresByCat[h.category]) {
                scoresByCat[h.category].push(h.vstepScore);
            }
        });

        const totalDone = doneSets.listening.size + doneSets.reading.size + doneSets.writing.size + doneSets.speaking.size;
        const pctTotal = Math.round((totalDone / Math.max(1, totalExams)) * 100);

        elements.listeningDonePill.textContent = `${doneSets.listening.size}/${lLen} đã làm`;
        elements.readingDonePill.textContent = `${doneSets.reading.size}/${rLen} đã làm`;
        elements.writingDonePill.textContent = `${doneSets.writing.size}/${wLen} đã làm`;
        elements.speakingDonePill.textContent = `${doneSets.speaking.size}/${sLen} đã làm`;

        elements.statDoneExams.textContent = totalDone;
        elements.headerCompletedCount.textContent = `${totalDone} đề đã làm`;
        elements.sidebarDoneText.textContent = `${totalDone} / ${totalExams} bộ đề hoàn thành`;
        elements.sidebarProgressFill.style.width = `${pctTotal}%`;
        elements.sidebarProgressBar.setAttribute("aria-valuemax", String(totalExams));
        elements.sidebarProgressBar.setAttribute("aria-valuenow", String(totalDone));

        const avgOf = arr => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length) : null;
        const avgL = avgOf(scoresByCat.listening);
        const avgR = avgOf(scoresByCat.reading);
        const avgW = avgOf(scoresByCat.writing);
        const allScored = [...scoresByCat.listening, ...scoresByCat.reading, ...scoresByCat.writing];
        const avgAll = avgOf(allScored);

        elements.statAvgScore.textContent = avgAll !== null ? avgAll.toFixed(1) : "--";
        elements.kpiTotalAttempts.textContent = history.length;
        elements.kpiUniqueDone.textContent = `${totalDone}/${totalExams} bộ đề đã luyện`;
        elements.kpiAvgListening.textContent = avgL !== null ? avgL.toFixed(1) : "--";
        elements.kpiAvgReading.textContent = avgR !== null ? avgR.toFixed(1) : "--";

        if (avgAll !== null) {
            const band = getVstepBand(avgAll);
            elements.kpiEstBand.textContent = `${band.label} (${avgAll.toFixed(1)})`;
            elements.dashEstBandShort.textContent = band.code;
        } else {
            elements.kpiEstBand.textContent = "Chưa đủ dữ liệu";
            elements.dashEstBandShort.textContent = "--";
        }

        // Dashboard 4-Skill Bento Cards
        document.getElementById("dash-l-avg").textContent = avgL !== null ? `${avgL.toFixed(1)}/10` : "--/10";
        document.getElementById("dash-r-avg").textContent = avgR !== null ? `${avgR.toFixed(1)}/10` : "--/10";
        document.getElementById("dash-w-avg").textContent = avgW !== null ? `${avgW.toFixed(1)}/10` : "--/10";
        document.getElementById("dash-s-avg").textContent = `${doneSets.speaking.size} đề`;

        document.getElementById("dash-l-prog").textContent = `${doneSets.listening.size}/${lLen} đề hoàn thành • Offline Audio`;
        document.getElementById("dash-r-prog").textContent = `${doneSets.reading.size}/${rLen} đề hoàn thành • Dịch từng câu`;
        document.getElementById("dash-w-prog").textContent = `${doneSets.writing.size}/${wLen} đề hoàn thành • Bài mẫu B2`;
        document.getElementById("dash-s-prog").textContent = `${doneSets.speaking.size}/${sLen} đề hoàn thành • Thu âm WebAudio`;

        document.getElementById("dash-l-bar").style.width = `${Math.round((doneSets.listening.size / Math.max(1, lLen)) * 100)}%`;
        document.getElementById("dash-r-bar").style.width = `${Math.round((doneSets.reading.size / Math.max(1, rLen)) * 100)}%`;
        document.getElementById("dash-w-bar").style.width = `${Math.round((doneSets.writing.size / Math.max(1, wLen)) * 100)}%`;
        document.getElementById("dash-s-bar").style.width = `${Math.round((doneSets.speaking.size / Math.max(1, sLen)) * 100)}%`;
        elements.dashTotalAttemptsLbl.textContent = `${history.length} lượt làm`;

        // Smart Next Recommended Exam on Dashboard
        updateDashboardRecommendation(doneSets, avgAll);
        updateGoalGapBanner(avgAll);
    }

    function updateDashboardRecommendation(doneSets, avgAll) {
        const order = ["listening", "reading", "writing", "speaking"];
        let nextCat = "listening";
        let nextId = 1;
        for (const cat of order) {
            const list = state.exams[cat] || [];
            const undone = list.find(id => !doneSets[cat].has(id));
            if (undone) {
                nextCat = cat;
                nextId = undone;
                break;
            }
        }
        const cfg = SKILL_CONFIG[nextCat];
        if (avgAll === null) {
            elements.dashRecommendTitle.textContent = "Khởi động lộ trình luyện đề VSTEP của bạn";
            elements.dashRecommendDesc.textContent = "Hoàn thành Đề Nghe số 01 (đã tích hợp sẵn Audio nội bộ offline) hoặc Đề Đọc số 01 để hệ thống chấm điểm quy đổi bậc B1–B2–C1.";
        } else {
            elements.dashRecommendTitle.textContent = `Tiếp tục chinh phục: ${cfg.shortLabel} số ${String(nextId).padStart(2, "0")}`;
            elements.dashRecommendDesc.textContent = `Điểm trung bình hiện tại của bạn là ${avgAll.toFixed(1)}/10. Duy trì luyện đều cả 4 kỹ năng mỗi ngày để bứt phá band điểm mục tiêu.`;
        }
        elements.dashRecommendCta.href = `#/exam/${nextCat}/${nextId}`;
        elements.dashRecommendCta.innerHTML = `<i data-lucide="arrow-right" aria-hidden="true"></i> Làm ${cfg.shortLabel} số ${String(nextId).padStart(2, "0")}`;
    }

    // =========================================================================
    // 3. DASHBOARD GOAL CONFIG & CHART.JS ANALYTICS
    // =========================================================================
    function initGoalSettingsUI() {
        const settings = getSettings();
        elements.selectTargetBand.value = settings.targetBand || "B2";
        elements.inputExamDate.value = settings.examDate || "";
        syncGoalBadges(settings);

        elements.selectTargetBand.addEventListener("change", () => {
            const s = getSettings();
            s.targetBand = elements.selectTargetBand.value;
            writeJSON(STORAGE_KEYS.SETTINGS, s);
            syncGoalBadges(s);
            refreshAllMetricsUI();
        });

        elements.inputExamDate.addEventListener("change", () => {
            const s = getSettings();
            s.examDate = elements.inputExamDate.value;
            writeJSON(STORAGE_KEYS.SETTINGS, s);
            syncGoalBadges(s);
        });

        elements.btnQuick15m.addEventListener("click", () => {
            const rIds = state.exams.reading || [1];
            const randId = rIds[Math.floor(Math.random() * rIds.length)] || 1;
            const randPart = Math.floor(Math.random() * 4);
            window.location.hash = `#/exam/reading/${randId}/part/${randPart}`;
        });

        document.querySelectorAll(".skill-bento").forEach(tile => {
            const openSkill = () => {
                const cat = tile.getAttribute("data-goto-skill");
                window.location.hash = `#/practice/${cat}`;
            };
            tile.addEventListener("click", openSkill);
            tile.addEventListener("keydown", e => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openSkill();
                }
            });
        });
    }

    function syncGoalBadges(settings) {
        const labelMap = { B1: "Bậc 3 (B1)", B2: "Bậc 4 (B2)", C1: "Bậc 5 (C1)" };
        elements.sidebarTargetPill.textContent = labelMap[settings.targetBand] || "Bậc 4 (B2)";
        elements.topbarTargetBadge.textContent = settings.targetBand || "B2";

        if (settings.examDate) {
            const targetTime = new Date(`${settings.examDate}T00:00:00`).getTime();
            const now = new Date();
            const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
            const diffDays = Math.round((targetTime - todayStart) / 86400000);
            if (diffDays > 0) elements.dashExamCountdown.textContent = `Còn ${diffDays} ngày`;
            else if (diffDays === 0) elements.dashExamCountdown.textContent = "Thi hôm nay";
            else elements.dashExamCountdown.textContent = "Đã qua ngày thi";
        } else {
            elements.dashExamCountdown.textContent = "Chưa đặt ngày thi";
        }
    }

    function updateGoalGapBanner(avgAll) {
        const target = getSettings().targetBand || "B2";
        const thresholdMap = { B1: 4.0, B2: 6.0, C1: 8.5 };
        const reqScore = thresholdMap[target] || 6.0;
        if (avgAll === null) {
            elements.dashGoalGapText.innerHTML = `Cần đạt tối thiểu <strong>${reqScore.toFixed(1)}/10</strong> trung bình 4 kỹ năng để đạt chuẩn <strong>${target}</strong>.`;
        } else if (avgAll >= reqScore) {
            elements.dashGoalGapText.innerHTML = `Tuyệt vời! Điểm trung bình hiện tại (<strong>${avgAll.toFixed(1)}/10</strong>) đang đạt ngưỡng mục tiêu <strong>${target} (${reqScore.toFixed(1)}+)</strong>.`;
        } else {
            const gap = (reqScore - avgAll).toFixed(1);
            elements.dashGoalGapText.innerHTML = `Bạn cần cải thiện thêm <strong>+${gap} điểm</strong> (từ ${avgAll.toFixed(1)} lên ${reqScore.toFixed(1)}/10) để chạm ngưỡng <strong>${target}</strong>.`;
        }
    }

    function renderDashboardCharts() {
        if (typeof window.Chart === "undefined") return;
        const styles = getComputedStyle(document.documentElement);
        const fgMuted = styles.getPropertyValue("--color-fg-muted").trim() || "#64748B";
        const borderCol = styles.getPropertyValue("--color-border").trim() || "#E2E8F0";
        const primaryCol = styles.getPropertyValue("--color-primary").trim() || "#4F46E5";
        const successCol = styles.getPropertyValue("--color-success").trim() || "#059669";

        const history = getHistory();
        const scoredRecent = history
            .filter(h => typeof h.vstepScore === "number")
            .slice(0, 10)
            .reverse();

        const trendCanvas = document.getElementById("score-trend-chart");
        if (state.trendChartInstance) {
            state.trendChartInstance.destroy();
            state.trendChartInstance = null;
        }
        if (scoredRecent.length === 0) {
            elements.trendChartEmpty.style.display = "flex";
            trendCanvas.style.display = "none";
        } else {
            elements.trendChartEmpty.style.display = "none";
            trendCanvas.style.display = "block";
            state.trendChartInstance = new window.Chart(trendCanvas, {
                type: "line",
                data: {
                    labels: scoredRecent.map((h, i) => `Lần ${i + 1} (${h.category.slice(0, 1).toUpperCase()}${h.examId})`),
                    datasets: [{
                        label: "Điểm VSTEP (Thang 10)",
                        data: scoredRecent.map(h => h.vstepScore),
                        borderColor: primaryCol,
                        backgroundColor: "rgba(79, 70, 229, 0.14)",
                        fill: true,
                        tension: 0.32,
                        pointRadius: 4,
                        pointBackgroundColor: primaryCol
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: {
                        y: { min: 0, max: 10, ticks: { color: fgMuted, stepSize: 2 }, grid: { color: borderCol } },
                        x: { ticks: { color: fgMuted }, grid: { display: false } }
                    }
                }
            });
        }

        // Skill Balance Bar Chart
        const counts = ["listening", "reading", "writing", "speaking"].map(
            cat => history.filter(h => h.category === cat).length
        );
        const radarCanvas = document.getElementById("skill-radar-chart");
        if (state.radarChartInstance) {
            state.radarChartInstance.destroy();
            state.radarChartInstance = null;
        }
        state.radarChartInstance = new window.Chart(radarCanvas, {
            type: "bar",
            data: {
                labels: ["Nghe", "Đọc", "Viết", "Nói"],
                datasets: [{
                    label: "Số lượt hoàn thành",
                    data: counts,
                    backgroundColor: ["#3B82F6", primaryCol, "#F59E0B", successCol],
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, ticks: { precision: 0, color: fgMuted }, grid: { color: borderCol } },
                    x: { ticks: { color: fgMuted }, grid: { display: false } }
                }
            }
        });
    }

    // =========================================================================
    // 4. ROUTER & GLOBAL KEYBOARD SHORTCUTS
    // =========================================================================
    const goHome = () => { window.location.hash = "#/practice"; };
    elements.logoHome.addEventListener("click", goHome);
    elements.logoHome.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goHome(); } });
    elements.mobileLogo.addEventListener("click", goHome);
    elements.btnUserHistory.addEventListener("click", () => { window.location.hash = "#/history"; });

    const focusPracticeSearch = () => {
        if (!elements.practiceView.classList.contains("active")) {
            window.location.hash = "#/practice";
        }
        setTimeout(() => elements.searchExamInput?.focus(), 60);
    };
    elements.btnFocusSearch.addEventListener("click", focusPracticeSearch);
    elements.btnFocusSearch.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); focusPracticeSearch(); }
    });

    document.addEventListener("keydown", (e) => {
        const tag = (e.target?.tagName || "").toLowerCase();
        const isTyping = tag === "input" || tag === "textarea" || tag === "select" || e.target?.isContentEditable;

        if (e.key === "Escape" && elements.offcanvas.classList.contains("active")) {
            closeOffcanvas();
            return;
        }

        if (!isTyping && e.key === "/" && !document.body.classList.contains("in-exam")) {
            e.preventDefault();
            focusPracticeSearch();
            return;
        }

        if (!isTyping && elements.notebookView.classList.contains("active")) {
            if (e.key === "ArrowRight") elements.btnFcNext.click();
            else if (e.key === "ArrowLeft") elements.btnFcPrev.click();
        }
    });

    elements.btnExamBack.addEventListener("click", () => {
        if (state.mockSession && state.mockSession.active) {
            if (!confirm("Bạn đang trong ca Thi thử 4 kỹ năng. Bạn có muốn dừng ca thi và quay lại sảnh Thi thử?")) return;
            state.mockSession.active = false;
            window.location.hash = "#/mock";
            return;
        }
        const cat = state.currentCategory || "all";
        window.location.hash = cat === "all" ? "#/practice" : `#/practice/${cat}`;
    });

    function updateNavActive(navName) {
        document.querySelectorAll(".sidebar-link, .mob-nav-item").forEach(a => {
            a.classList.toggle("active", a.getAttribute("data-nav") === navName);
        });
    }

    function showView(viewName) {
        [
            elements.dashboardView,
            elements.practiceView,
            elements.mockView,
            elements.notebookView,
            elements.historyView,
            elements.writingStudioView,
            elements.examView
        ].forEach(v => v?.classList.remove("active"));

        if (viewName !== "writing-studio") {
            window.VSTEPWritingStudio?.onLeave?.();
        }

        if (viewName !== "exam") {
            stopExamTimer();
            stopSpeakingRecordingState();
            stopPrepTimer();
            document.body.classList.remove("in-exam");
        } else {
            document.body.classList.add("in-exam");
        }

        const tooltip = document.getElementById("sentence-tooltip");
        if (tooltip) {
            tooltip.classList.remove("active");
            tooltip.style.display = "none";
        }

        if (viewName === "dashboard") {
            elements.dashboardView.classList.add("active");
            updateNavActive("dashboard");
            refreshAllMetricsUI();
            renderDashboardCharts();
        } else if (viewName === "practice") {
            elements.practiceView.classList.add("active");
            updateNavActive("practice");
            renderExamsGrid();
        } else if (viewName === "mock") {
            elements.mockView.classList.add("active");
            updateNavActive("mock");
            renderMockSummaryIfAvailable();
        } else if (viewName === "notebook") {
            elements.notebookView.classList.add("active");
            updateNavActive("notebook");
            renderNotebookView();
        } else if (viewName === "history") {
            elements.historyView.classList.add("active");
            updateNavActive("history");
            refreshAllMetricsUI();
            renderHistoryList();
        } else if (viewName === "writing-studio") {
            elements.writingStudioView?.classList.add("active");
            updateNavActive("writing-studio");
        } else if (viewName === "exam") {
            elements.examView.classList.add("active");
            updateNavActive(state.mockSession && state.mockSession.active ? "mock" : "practice");
        }

        lucide.createIcons();
    }

    async function handleRoute() {
        let hash = window.location.hash;
        if (!hash || hash === "#" || hash === "#/") {
            const path = window.location.pathname;
            if (path.endsWith("/dashboard")) hash = "#/dashboard";
            else if (path.endsWith("/mock") || path.endsWith("/exam")) hash = "#/mock";
            else if (path.endsWith("/notebook")) hash = "#/notebook";
            else if (path.endsWith("/history")) hash = "#/history";
            else if (path.endsWith("/writing-studio")) hash = "#/writing-studio";
            else hash = "#/practice";
        }

        if (hash === "#/dashboard") { showView("dashboard"); return; }
        if (hash === "#/mock") { showView("mock"); return; }
        if (hash === "#/notebook") { showView("notebook"); return; }
        if (hash === "#/history") { showView("history"); return; }
        if (hash.startsWith("#/writing-studio") && window.VSTEPWritingStudio) {
            showView("writing-studio");
            await window.VSTEPWritingStudio.handleRoute(hash);
            return;
        }

        const practiceMatch = hash.match(/^#\/(?:practice|list)(?:\/([a-z]+))?$/);
        if (practiceMatch) {
            const cat = practiceMatch[1] || "all";
            if (cat === "all" || SKILL_CONFIG[cat]) {
                setPracticeCategoryFilter(cat, false);
                showView("practice");
                return;
            }
        }

        const examMatch = hash.match(/^#\/exam\/([a-z]+)\/(\d+)(?:\/part\/(\d+))?$/);
        if (examMatch) {
            const cat = examMatch[1];
            const id = parseInt(examMatch[2], 10);
            const partScope = examMatch[3] !== undefined ? parseInt(examMatch[3], 10) : null;
            if (SKILL_CONFIG[cat] && !isNaN(id)) {
                await loadExam(cat, id, partScope);
                return;
            }
        }

        showView("practice");
    }

    window.addEventListener("hashchange", handleRoute);

    // =========================================================================
    // 5. PRACTICE HUB: FILTERS, STARRED BOOKMARKS & SORTING
    // =========================================================================
    function setPracticeCategoryFilter(cat, updateHash = true) {
        state.filterCategory = cat;
        document.querySelectorAll(".seg-btn").forEach(btn => {
            const isSel = btn.getAttribute("data-filter-cat") === cat;
            btn.classList.toggle("active", isSel);
            btn.setAttribute("aria-selected", String(isSel));
        });
        document.querySelectorAll(".skill-summary-card").forEach(card => {
            card.classList.toggle("selected-skill", card.getAttribute("data-skill-select") === cat);
        });

        updatePartScopeOptions(cat);
        if (updateHash) {
            const targetHash = cat === "all" ? "#/practice" : `#/practice/${cat}`;
            if (window.location.hash !== targetHash) history.replaceState(null, "", targetHash);
        }
        renderExamsGrid();
    }

    function updatePartScopeOptions(cat) {
        const sel = elements.selectPartScope;
        const prev = sel.value;
        let opts = `<option value="all">Full đề kỹ năng</option>`;
        if (cat === "writing") {
            opts += `<option value="0">Task 1 (Thư - 20p)</option><option value="1">Task 2 (Luận - 40p)</option>`;
        } else if (cat === "listening") {
            opts += `<option value="0">Part 1 (8 câu)</option><option value="1">Part 2 (12 câu)</option><option value="2">Part 3 (15 câu)</option>`;
        } else if (cat === "speaking") {
            opts += `<option value="0">Part 1 (Social)</option><option value="1">Part 2 (Solution)</option><option value="2">Part 3 (Topic)</option>`;
        } else if (cat === "reading") {
            opts += `<option value="0">Part 1 (10 câu)</option><option value="1">Part 2 (10 câu)</option><option value="2">Part 3 (10 câu)</option><option value="3">Part 4 (10 câu)</option>`;
        } else {
            opts += `<option value="0">Chỉ Part / Task 1</option><option value="1">Chỉ Part / Task 2</option><option value="2">Chỉ Part 3</option><option value="3">Chỉ Part 4 (Đọc)</option>`;
        }
        sel.innerHTML = opts;
        if ([...sel.options].some(o => o.value === prev)) sel.value = prev;
        else { sel.value = "all"; state.filterPartScope = "all"; }
    }

    document.querySelectorAll(".seg-btn").forEach(btn => {
        btn.addEventListener("click", () => setPracticeCategoryFilter(btn.getAttribute("data-filter-cat"), true));
    });
    document.querySelectorAll(".skill-summary-card").forEach(card => {
        card.addEventListener("click", () => {
            const cat = card.getAttribute("data-skill-select");
            setPracticeCategoryFilter(state.filterCategory === cat ? "all" : cat, true);
            document.getElementById("practice-list-anchor")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
    });

    elements.selectPartScope.addEventListener("change", () => { state.filterPartScope = elements.selectPartScope.value; renderExamsGrid(); });
    elements.selectStatusFilter.addEventListener("change", () => { state.filterStatus = elements.selectStatusFilter.value; renderExamsGrid(); });
    elements.selectSortOrder.addEventListener("change", () => { state.sortOrder = elements.selectSortOrder.value; renderExamsGrid(); });
    elements.searchExamInput.addEventListener("input", () => { state.searchQuery = elements.searchExamInput.value.toLowerCase().trim(); renderExamsGrid(); });

    function renderExamsGrid() {
        elements.examsGridContainer.innerHTML = "";
        const categoriesToRender = state.filterCategory === "all"
            ? ["listening", "reading", "writing", "speaking"]
            : [state.filterCategory];

        const partScopeNum = state.filterPartScope === "all" ? null : parseInt(state.filterPartScope, 10);
        const starredMap = getStarredMap();
        const cards = [];

        categoriesToRender.forEach(cat => {
            const cfg = SKILL_CONFIG[cat];
            if (partScopeNum !== null && partScopeNum >= cfg.partsCount) return;

            (state.examsMeta[cat] || []).forEach(meta => {
                const starKey = `${cat}_${meta.id}`;
                const isStarred = Boolean(starredMap[starKey]);
                const attempt = getLatestAttempt(cat, meta.id, partScopeNum);
                const isDone = Boolean(attempt);

                if (state.filterStatus === "todo" && isDone) return;
                if (state.filterStatus === "done" && !isDone) return;
                if (state.filterStatus === "starred" && !isStarred) return;

                const labelStr = `${cfg.shortLabel} số ${String(meta.id).padStart(2, "0")}`;
                const topicsText = (meta.topics || []).join(" • ");
                if (state.searchQuery) {
                    const hay = `${labelStr} ${cat}-${meta.id} ${meta.id} ${topicsText}`.toLowerCase();
                    if (!hay.includes(state.searchQuery)) return;
                }

                cards.push({ cat, cfg, meta, attempt, isDone, isStarred, starKey, labelStr, partScopeNum });
            });
        });

        if (state.sortOrder === "id-desc") {
            cards.sort((a, b) => b.meta.id - a.meta.id);
        } else if (state.sortOrder === "low-score") {
            cards.sort((a, b) => (a.attempt?.vstepScore ?? -1) - (b.attempt?.vstepScore ?? -1));
        }

        if (cards.length === 0) {
            elements.examsGridContainer.innerHTML = `
                <div class="empty-grid-state">
                    <i data-lucide="search-x" aria-hidden="true"></i>
                    <h4>Không tìm thấy bộ đề phù hợp</h4>
                    <p>Hãy thử điều chỉnh bộ lọc kỹ năng, trạng thái hoặc từ khóa tìm kiếm.</p>
                </div>
            `;
            lucide.createIcons();
            return;
        }

        const frag = document.createDocumentFragment();
        cards.forEach(({ cat, cfg, meta, attempt, isDone, isStarred, starKey, labelStr, partScopeNum }) => {
            const card = document.createElement("article");
            card.className = `exam-list-card ${isDone ? "is-completed" : ""}`;
            card.tabIndex = 0;

            const partBadgeText = partScopeNum !== null
                ? (cat === "writing" ? `Task ${partScopeNum + 1}` : `Part ${partScopeNum + 1}`)
                : `${cfg.partsCount} ${cat === "writing" ? "Tasks" : "Parts"}`;
            const durationMin = partScopeNum !== null ? cfg.partDurationsMin[partScopeNum] : cfg.durationMin;

            const sliceTopics = meta.topics?.length
                ? (partScopeNum !== null ? [meta.topics[partScopeNum]].filter(Boolean) : meta.topics.slice(0, 2))
                : [];
            const topicPreview = sliceTopics.join(" • ") || cfg.questionsLabel;

            let statusHtml = `<span class="attempt-pill todo">Chưa làm</span>`;
            if (attempt) {
                if (typeof attempt.vstepScore === "number") {
                    const band = getVstepBand(attempt.vstepScore);
                    statusHtml = `<span class="attempt-pill done">${attempt.vstepScore}/10 (${band.code})</span>`;
                } else {
                    statusHtml = `<span class="attempt-pill done">Đã hoàn thành</span>`;
                }
            }

            card.innerHTML = `
                <div class="exam-card-top">
                    <div class="skill-icon-box ${cat}">
                        <i data-lucide="${cfg.icon}" aria-hidden="true"></i>
                    </div>
                    <div class="exam-card-badges">
                        ${statusHtml}
                        <span class="badge">#${cat.toUpperCase()}-${meta.id}</span>
                        <button type="button" class="btn-star-exam ${isStarred ? "starred" : ""}" aria-label="Đánh dấu sao ${escapeHtml(labelStr)}" aria-pressed="${isStarred}">
                            <i data-lucide="star" aria-hidden="true"></i>
                        </button>
                    </div>
                </div>
                <div class="exam-card-body">
                    <h4>${escapeHtml(labelStr)}${partScopeNum !== null ? ` — ${partBadgeText}` : ""}</h4>
                    <p class="exam-topic-preview">${escapeHtml(topicPreview)}</p>
                </div>
                <div class="exam-card-meta">
                    <span><i data-lucide="layers" aria-hidden="true"></i> ${partBadgeText}</span>
                    <span><i data-lucide="clock" aria-hidden="true"></i> ${durationMin} phút</span>
                </div>
                <div class="btn-card-cta">
                    <span>${isDone ? "Làm lại đề" : "Vào luyện đề"}</span>
                    <i data-lucide="arrow-right" aria-hidden="true"></i>
                </div>
            `;

            const starBtn = card.querySelector(".btn-star-exam");
            starBtn.addEventListener("click", (e) => {
                e.stopPropagation();
                const map = getStarredMap();
                map[starKey] = !map[starKey];
                writeJSON(STORAGE_KEYS.STARRED, map);
                starBtn.classList.toggle("starred", map[starKey]);
                starBtn.setAttribute("aria-pressed", String(map[starKey]));
                if (state.filterStatus === "starred" && !map[starKey]) renderExamsGrid();
            });

            const openExam = () => {
                state.mockSession = null;
                window.location.hash = partScopeNum !== null
                    ? `#/exam/${cat}/${meta.id}/part/${partScopeNum}`
                    : `#/exam/${cat}/${meta.id}`;
            };
            card.addEventListener("click", openExam);
            card.addEventListener("keydown", e => {
                if (e.target === starBtn) return;
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openExam(); }
            });

            frag.appendChild(card);
        });

        elements.examsGridContainer.appendChild(frag);
        lucide.createIcons();
    }

    // =========================================================================
    // 6. FULL 4-SKILL MOCK TEST (#/mock)
    // =========================================================================
    function populateMockSelectors() {
        [
            ["listening", elements.mockSelectListening, "Đề Nghe"],
            ["reading", elements.mockSelectReading, "Đề Đọc"],
            ["writing", elements.mockSelectWriting, "Đề Viết"],
            ["speaking", elements.mockSelectSpeaking, "Đề Nói"]
        ].forEach(([cat, sel, prefix]) => {
            if (!sel) return;
            sel.innerHTML = (state.exams[cat] || [])
                .map(id => `<option value="${id}">${prefix} mã số ${String(id).padStart(2, "0")}</option>`)
                .join("");
        });
    }

    function startMockSession(idsMap) {
        state.mockSession = {
            active: true,
            stepIdx: 0,
            steps: [
                { category: "listening", id: idsMap.listening, label: "1. Nghe" },
                { category: "reading", id: idsMap.reading, label: "2. Đọc" },
                { category: "writing", id: idsMap.writing, label: "3. Viết" },
                { category: "speaking", id: idsMap.speaking, label: "4. Nói" }
            ],
            results: {}
        };
        const first = state.mockSession.steps[0];
        window.location.hash = `#/exam/${first.category}/${first.id}`;
    }

    elements.btnRandomMock.addEventListener("click", () => {
        const pick = arr => arr[Math.floor(Math.random() * arr.length)] || 1;
        const ids = {
            listening: pick(state.exams.listening),
            reading: pick(state.exams.reading),
            writing: pick(state.exams.writing),
            speaking: pick(state.exams.speaking)
        };
        elements.mockSelectListening.value = ids.listening;
        elements.mockSelectReading.value = ids.reading;
        elements.mockSelectWriting.value = ids.writing;
        elements.mockSelectSpeaking.value = ids.speaking;
        startMockSession(ids);
    });

    elements.btnStartCustomMock.addEventListener("click", () => {
        startMockSession({
            listening: parseInt(elements.mockSelectListening.value, 10) || 1,
            reading: parseInt(elements.mockSelectReading.value, 10) || 1,
            writing: parseInt(elements.mockSelectWriting.value, 10) || 1,
            speaking: parseInt(elements.mockSelectSpeaking.value, 10) || 1
        });
    });

    elements.btnMockDeviceCheck.addEventListener("click", e => openDialog(elements.deviceModal, e.currentTarget));

    function renderMockStepper() {
        if (!state.mockSession || !state.mockSession.active) {
            elements.mockStepperBar.style.display = "none";
            return;
        }
        elements.mockStepperBar.style.display = "flex";
        const stepsHtml = state.mockSession.steps.map((st, idx) => {
            const done = Boolean(state.mockSession.results[st.category]);
            const cur = idx === state.mockSession.stepIdx;
            return `
                <div class="mock-step-chip ${cur ? "active" : ""} ${done ? "done" : ""}">
                    <span>${escapeHtml(st.label)} (#${st.id})</span>
                    ${done ? `<i data-lucide="check-circle-2" aria-hidden="true"></i>` : ""}
                </div>
            `;
        }).join(`<span class="mock-step-sep" aria-hidden="true">/</span>`);

        elements.mockStepperBar.innerHTML = `
            <div class="mock-stepper-title"><i data-lucide="award" aria-hidden="true"></i> Tiến trình Ca thi thử VSTEP:</div>
            <div class="mock-steps-track">${stepsHtml}</div>
        `;
    }

    function advanceMockStepOrFinish() {
        if (!state.mockSession || !state.mockSession.active) return;
        if (state.mockSession.stepIdx < state.mockSession.steps.length - 1) {
            state.mockSession.stepIdx++;
            const nextStep = state.mockSession.steps[state.mockSession.stepIdx];
            window.location.hash = `#/exam/${nextStep.category}/${nextStep.id}`;
        } else {
            state.mockSession.active = false;
            state.mockSession.completed = true;
            window.location.hash = "#/mock";
            showToast("Chúc mừng! Bạn đã hoàn thành trọn vẹn Ca Thi thử 4 kỹ năng.", "success");
        }
    }

    function renderMockSummaryIfAvailable() {
        if (!state.mockSession || !state.mockSession.completed) {
            elements.mockSessionSummary.style.display = "none";
            return;
        }
        const res = state.mockSession.results;
        const l = res.listening?.vstepScore ?? 0;
        const r = res.reading?.vstepScore ?? 0;
        const w = res.writing?.vstepScore ?? 6.5;
        const s = res.speaking?.vstepScore ?? 6.5;
        const avg = Math.round(((l + r + w + s) / 4) * 2) / 2;
        const band = getVstepBand(avg);

        elements.mockSessionSummary.style.display = "block";
        elements.mockSessionSummary.innerHTML = `
            <div class="score-banner-card">
                <div class="score-info">
                    <h4><i data-lucide="award" aria-hidden="true"></i> Bảng Điểm Tổng Kết Ca Thi Thử VSTEP</h4>
                    <p>Nghe: <strong>${l}/10</strong> • Đọc: <strong>${r}/10</strong> • Viết (Ước tính): <strong>${w}/10</strong> • Nói (Hoàn thành): <strong>${s}/10</strong></p>
                    <p style="margin-top: 6px;">Kết quả quy đổi chứng chỉ: <span class="band-badge ${band.cls}">${band.label}</span></p>
                </div>
                <div class="score-circle">
                    <span class="score-num">${avg}</span>
                    <span class="score-lbl">THANG 10</span>
                </div>
            </div>
        `;
    }

    // =========================================================================
    // 7. NOTEBOOK & 3D FLASHCARDS (#/notebook)
    // =========================================================================
    function renderNotebookView() {
        const list = getVocabList();
        elements.navBadgeVocab.textContent = list.length;

        if (list.length === 0) {
            elements.flashcardCounterText.textContent = "Thẻ 0 / 0";
            elements.fcFrontTerm.textContent = "Sổ tay chưa có từ vựng";
            elements.fcFrontContext.textContent = "Nhấn 'Nạp bộ từ vựng cốt lõi B2' ở góc trên hoặc bôi đen từ mới trong bài Đọc/Nghe rồi bấm 'Lưu từ'.";
            elements.fcBackMeaning.textContent = "Chưa có dữ liệu";
            elements.fcBackExample.textContent = "";
        } else {
            if (state.flashcardIndex >= list.length) state.flashcardIndex = 0;
            if (state.flashcardIndex < 0) state.flashcardIndex = list.length - 1;
            const cur = list[state.flashcardIndex];
            elements.flashcardCounterText.textContent = `Thẻ ${state.flashcardIndex + 1} / ${list.length}`;
            elements.fcFrontTerm.textContent = cur.term;
            elements.fcFrontContext.textContent = cur.example || "Nhấn để lật xem nghĩa tiếng Việt";
            elements.fcBackMeaning.textContent = cur.meaning;
            elements.fcBackExample.textContent = cur.example || "";
        }

        state.flashcardFlipped = false;
        elements.flashcardCard.classList.remove("is-flipped");

        const q = (elements.vocabSearchInput.value || "").toLowerCase().trim();
        const filtered = list.filter(v => !q || v.term.toLowerCase().includes(q) || v.meaning.toLowerCase().includes(q));

        if (filtered.length === 0) {
            elements.vocabListContainer.innerHTML = `<p class="muted-sm">Không có từ vựng nào khớp bộ lọc.</p>`;
        } else {
            elements.vocabListContainer.innerHTML = filtered.map((item, idx) => `
                <div class="vocab-item-card">
                    <div class="vocab-item-head">
                        <strong>${escapeHtml(item.term)}</strong>
                        <button type="button" class="icon-close-btn btn-del-vocab" data-term="${escapeHtml(item.term)}" aria-label="Xóa từ ${escapeHtml(item.term)}" style="width:28px;height:28px;">
                            <i data-lucide="trash-2" aria-hidden="true" style="width:14px;height:14px;"></i>
                        </button>
                    </div>
                    <div class="vocab-meaning">${escapeHtml(item.meaning)}</div>
                    ${item.example ? `<div class="vocab-example">"${escapeHtml(item.example)}"</div>` : ""}
                </div>
            `).join("");

            elements.vocabListContainer.querySelectorAll(".btn-del-vocab").forEach(btn => {
                btn.addEventListener("click", () => {
                    const t = btn.getAttribute("data-term");
                    const nextList = getVocabList().filter(x => x.term !== t);
                    writeJSON(STORAGE_KEYS.VOCAB, nextList);
                    renderNotebookView();
                });
            });
        }
        lucide.createIcons();
    }

    const toggleFlip = () => {
        state.flashcardFlipped = !state.flashcardFlipped;
        elements.flashcardCard.classList.toggle("is-flipped", state.flashcardFlipped);
    };
    elements.flashcardCard.addEventListener("click", toggleFlip);
    elements.flashcardCard.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleFlip(); }
    });

    elements.btnFcPrev.addEventListener("click", () => { state.flashcardIndex--; renderNotebookView(); });
    elements.btnFcNext.addEventListener("click", () => { state.flashcardIndex++; renderNotebookView(); });
    elements.btnFcSpeak.addEventListener("click", () => {
        const list = getVocabList();
        if (!list.length || !("speechSynthesis" in window)) return;
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(list[state.flashcardIndex].term);
        u.lang = "en-US";
        window.speechSynthesis.speak(u);
    });

    elements.vocabSearchInput.addEventListener("input", renderNotebookView);

    elements.btnSeedB2Vocab.addEventListener("click", () => {
        const cur = getVocabList();
        const existingTerms = new Set(cur.map(x => x.term.toLowerCase()));
        let added = 0;
        CORE_B2_VOCAB.forEach(item => {
            if (!existingTerms.has(item.term.toLowerCase())) {
                cur.push(item);
                added++;
            }
        });
        writeJSON(STORAGE_KEYS.VOCAB, cur);
        renderNotebookView();
        showToast(added > 0 ? `Đã nạp thêm ${added} cụm từ học thuật B2 cốt lõi!` : "Bộ từ vựng B2 cốt lõi đã có sẵn trong sổ tay.", "success");
    });

    function openAddVocabDialog(triggerEl) {
        const selText = window.getSelection ? window.getSelection().toString().trim() : "";
        elements.vocabForm.reset();
        if (selText && selText.length < 120) {
            elements.vocabInputTerm.value = selText;
        }
        openDialog(elements.vocabModal, triggerEl);
        setTimeout(() => (selText ? elements.vocabInputMeaning : elements.vocabInputTerm).focus(), 50);
    }

    elements.btnOpenAddVocab.addEventListener("click", e => openAddVocabDialog(e.currentTarget));
    elements.btnExamSaveVocab.addEventListener("click", e => openAddVocabDialog(e.currentTarget));
    elements.vocabModalClose.addEventListener("click", () => closeDialog(elements.vocabModal));
    elements.vocabBtnCancel.addEventListener("click", () => closeDialog(elements.vocabModal));

    elements.vocabForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const term = elements.vocabInputTerm.value.trim();
        const meaning = elements.vocabInputMeaning.value.trim();
        const example = elements.vocabInputExample.value.trim();
        if (!term || !meaning) return;

        const list = getVocabList();
        list.unshift({ term, meaning, example });
        writeJSON(STORAGE_KEYS.VOCAB, list);
        elements.navBadgeVocab.textContent = list.length;
        closeDialog(elements.vocabModal);
        if (elements.notebookView.classList.contains("active")) renderNotebookView();
        showToast(`Đã lưu "${term}" vào Sổ tay từ vựng!`, "success");
    });

    // =========================================================================
    // 8. HISTORY & JSON BACKUP / RESTORE (#/history)
    // =========================================================================
    elements.historySkillFilter.addEventListener("change", renderHistoryList);

    elements.btnExportData.addEventListener("click", () => {
        const payload = {
            exportedAt: new Date().toISOString(),
            settings: getSettings(),
            history: getHistory(),
            drafts: getWritingDrafts(),
            studioDrafts: readJSON("vstep_studio_drafts_v1", {}),
            studioDone: readJSON("vstep_studio_done_v1", {}),
            starred: getStarredMap(),
            vocab: getVocabList()
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `VSTEP_Pro_Backup_${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast("Đã tải xuống file sao lưu tiến độ học tập!", "success");
    });

    elements.inputImportData.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed.history)) writeJSON(STORAGE_KEYS.HISTORY, parsed.history);
            if (parsed.drafts) writeJSON(STORAGE_KEYS.DRAFTS, parsed.drafts);
            if (parsed.studioDrafts) writeJSON("vstep_studio_drafts_v1", parsed.studioDrafts);
            if (parsed.studioDone) writeJSON("vstep_studio_done_v1", parsed.studioDone);
            if (parsed.starred) writeJSON(STORAGE_KEYS.STARRED, parsed.starred);
            if (Array.isArray(parsed.vocab)) writeJSON(STORAGE_KEYS.VOCAB, parsed.vocab);
            if (parsed.settings) writeJSON(STORAGE_KEYS.SETTINGS, parsed.settings);
            initGoalSettingsUI();
            refreshAllMetricsUI();
            renderHistoryList();
            showToast("Khôi phục dữ liệu học tập thành công!", "success");
        } catch (err) {
            showToast("File sao lưu không hợp lệ!", "warning");
        }
        e.target.value = "";
    });

    elements.btnClearHistory.addEventListener("click", () => {
        if (confirm("Xác nhận xóa toàn bộ lịch sử nộp bài trên trình duyệt này?")) {
            localStorage.removeItem(STORAGE_KEYS.HISTORY);
            refreshAllMetricsUI();
            renderHistoryList();
            showToast("Đã xóa lịch sử làm bài.", "info");
        }
    });

    function renderHistoryList() {
        const filterCat = elements.historySkillFilter.value;
        const history = getHistory().filter(h => filterCat === "all" || h.category === filterCat);

        if (history.length === 0) {
            elements.historyItemsContainer.innerHTML = `
                <div class="empty-grid-state">
                    <i data-lucide="inbox" aria-hidden="true"></i>
                    <h4>Chưa có bản ghi lịch sử</h4>
                    <p>Các bài thi bạn hoàn thành sẽ tự động lưu điểm số và thời gian làm bài tại đây.</p>
                </div>
            `;
            lucide.createIcons();
            return;
        }

        elements.historyItemsContainer.innerHTML = history.map(item => {
            const cfg = SKILL_CONFIG[item.category] || SKILL_CONFIG.reading;
            const dateStr = new Date(item.timestamp).toLocaleString("vi-VN");
            const partTxt = item.partScope !== null && item.partScope !== undefined
                ? ` (${item.category === "writing" ? "Task" : "Part"} ${item.partScope + 1})`
                : " (Full đề)";
            const mins = Math.max(1, Math.round((item.timeSpentSec || 60) / 60));

            let resultBadge = `<span class="attempt-pill done">Đã hoàn thành</span>`;
            if (typeof item.vstepScore === "number") {
                const band = getVstepBand(item.vstepScore);
                const detail = item.total ? ` (${item.correct}/${item.total} câu)` : "";
                resultBadge = `<span class="band-badge ${band.cls}">${item.vstepScore}/10 • ${band.code}${detail}</span>`;
            }

            const targetHash = item.partScope !== null && item.partScope !== undefined
                ? `#/exam/${item.category}/${item.examId}/part/${item.partScope}`
                : `#/exam/${item.category}/${item.examId}`;

            return `
                <div class="history-row">
                    <div class="history-row-left">
                        <div class="skill-icon-box ${item.category}">
                            <i data-lucide="${cfg.icon}" aria-hidden="true"></i>
                        </div>
                        <div>
                            <h4>${escapeHtml(cfg.shortLabel)} số ${String(item.examId).padStart(2, "0")}${partTxt}</h4>
                            <span class="history-meta-sub">${dateStr} • Thời gian: ~${mins} phút</span>
                        </div>
                    </div>
                    <div class="history-row-right">
                        ${resultBadge}
                        <a href="${targetHash}" class="btn btn-secondary" style="min-height:38px; padding:0 12px; font-size:0.83rem;">Mở đề</a>
                    </div>
                </div>
            `;
        }).join("");
        lucide.createIcons();
    }

    // =========================================================================
    // 9. UNIVERSAL COUNTDOWN TIMER & EXAM WORKSPACE
    // =========================================================================
    function buildTimerWidgetHTML(durationSeconds, labelText) {
        const mins = Math.floor(durationSeconds / 60);
        const secs = durationSeconds % 60;
        return `
            <div class="reading-timer-widget" id="reading-timer-widget">
                <div class="timer-badge" id="reading-timer-badge" title="${escapeHtml(labelText)}">
                    <i data-lucide="clock" aria-hidden="true"></i>
                    <span class="timer-label hide-sm">Thời gian</span>
                    <span class="timer-display" id="reading-timer-display">${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}</span>
                </div>
                <button type="button" class="btn-timer-action" id="btn-timer-pause" aria-label="Tạm dừng hoặc tiếp tục đồng hồ">
                    <i data-lucide="pause" aria-hidden="true"></i>
                </button>
                <button type="button" class="btn-timer-action" id="btn-timer-reset" aria-label="Đặt lại đồng hồ">
                    <i data-lucide="rotate-ccw" aria-hidden="true"></i>
                </button>
            </div>
        `;
    }

    function startExamTimer(seconds, onExpire) {
        stopExamTimer();
        state.examTimer.totalSeconds = seconds;
        state.examTimer.remainingSeconds = seconds;
        state.examTimer.isPaused = false;
        state.examTimer.isFinished = false;
        updateExamTimerUI();

        const btnPause = document.getElementById("btn-timer-pause");
        const btnReset = document.getElementById("btn-timer-reset");
        if (btnPause) {
            btnPause.onclick = () => {
                if (state.examTimer.isFinished) return;
                state.examTimer.isPaused = !state.examTimer.isPaused;
                updateExamTimerUI();
            };
        }
        if (btnReset) {
            btnReset.onclick = () => {
                if (confirm("Đặt lại đồng hồ đếm ngược về thời gian ban đầu?")) {
                    startExamTimer(state.examTimer.totalSeconds, onExpire);
                }
            };
        }

        state.examTimer.interval = setInterval(() => {
            if (state.examTimer.isPaused || state.examTimer.isFinished) return;
            if (state.examTimer.remainingSeconds > 0) {
                state.examTimer.remainingSeconds--;
                updateExamTimerUI();
                if (state.examTimer.remainingSeconds === 0) {
                    state.examTimer.isFinished = true;
                    stopExamTimer();
                    updateExamTimerUI();
                    if (typeof onExpire === "function") onExpire();
                }
            }
        }, 1000);
    }

    function stopExamTimer() {
        if (state.examTimer.interval) {
            clearInterval(state.examTimer.interval);
            state.examTimer.interval = null;
        }
    }

    function updateExamTimerUI() {
        const widget = document.getElementById("reading-timer-widget");
        const display = document.getElementById("reading-timer-display");
        const pauseBtn = document.getElementById("btn-timer-pause");
        if (!widget || !display) return;

        const secs = state.examTimer.remainingSeconds;
        display.textContent = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;

        widget.classList.remove("timer-warning", "timer-critical", "timer-paused", "timer-finished");
        if (state.examTimer.isFinished) widget.classList.add("timer-finished");
        else if (state.examTimer.isPaused) widget.classList.add("timer-paused");
        else if (secs <= 180 && secs > 0) widget.classList.add("timer-critical");
        else if (secs <= 480 && secs > 0) widget.classList.add("timer-warning");

        if (pauseBtn) {
            pauseBtn.innerHTML = `<i data-lucide="${state.examTimer.isPaused ? "play" : "pause"}" aria-hidden="true"></i>`;
            lucide.createIcons({ nodes: [pauseBtn] });
        }
    }

    async function loadExam(category, id, partScope = null) {
        try {
            stopExamTimer();
            stopSpeakingRecordingState();
            stopPrepTimer();

            state.currentCategory = category;
            state.currentExamId = id;
            state.currentPartScope = partScope;
            state.userAnswers = {};
            state.flaggedQuestions = {};
            state.isSubmitted = false;
            state.examStartedAt = Date.now();
            state.speakingRecordings = {};

            const response = await fetch(`extracted_data/${category}/${category}_${id}.json`);
            if (!response.ok) throw new Error("Failed to load exam JSON");
            const data = await response.json();
            state.currentExamData = data;

            const cfg = SKILL_CONFIG[category];
            const scopeSuffix = partScope !== null
                ? ` — ${category === "writing" ? "Task" : "Part"} ${partScope + 1}`
                : "";
            elements.examTitle.textContent = `${cfg.examTitle} số ${String(id).padStart(2, "0")}${scopeSuffix}`;
            elements.examId.textContent = `#${category.toUpperCase()}-${id}`;
            elements.examModeBadge.textContent = state.mockSession && state.mockSession.active
                ? "Ca thi 4 kỹ năng"
                : (partScope !== null ? "Luyện từng phần" : "Luyện đề chuẩn");

            renderMockStepper();
            renderWorkspace(category, data, partScope);
            showView("exam");
        } catch (err) {
            console.error("Error loading exam:", err);
            showToast("Không thể tải dữ liệu đề thi này.", "warning");
            window.location.hash = "#/practice";
        }
    }

    function getActiveQuizParts(category, data, partScope) {
        let offset = 0;
        const mapped = (data.parts || []).map((part, pIdx) => {
            const qs = part.questions || [];
            const item = { part, pIdx, startIndex: offset, count: qs.length };
            offset += qs.length;
            return item;
        });
        return partScope !== null && mapped[partScope] ? [mapped[partScope]] : mapped;
    }

    function renderWorkspace(category, data, partScope) {
        elements.examActionButtons.innerHTML = "";
        elements.examWorkspace.innerHTML = "";

        const cfg = SKILL_CONFIG[category];
        const durationMinutes = partScope !== null ? (cfg.partDurationsMin[partScope] || cfg.durationMin) : cfg.durationMin;
        const durationSeconds = durationMinutes * 60;

        const timerWrap = document.createElement("div");
        timerWrap.innerHTML = buildTimerWidgetHTML(durationSeconds, `Thời gian chuẩn: ${durationMinutes} phút`);
        elements.examActionButtons.appendChild(timerWrap.firstElementChild);

        if (category === "reading") renderReadingWorkspace(data, partScope, durationSeconds);
        else if (category === "listening") renderListeningWorkspace(data, partScope, durationSeconds);
        else if (category === "writing") renderWritingWorkspace(data, partScope, durationSeconds);
        else if (category === "speaking") renderSpeakingWorkspace(data, partScope, durationSeconds);

        lucide.createIcons();
    }

    // -------------------------------------------------------------------------
    // 9A. READING WORKSPACE
    // -------------------------------------------------------------------------
    function renderReadingWorkspace(data, partScope, durationSeconds) {
        const activeParts = getActiveQuizParts("reading", data, partScope);
        state.currentReadingPartIdx = activeParts[0].pIdx;
        state.hoverTransActive = false;

        const btnHover = document.createElement("button");
        btnHover.type = "button";
        btnHover.className = "btn-toggle-tool";
        btnHover.innerHTML = `<i data-lucide="mouse-pointer-click" aria-hidden="true"></i> <span class="hide-md">Dịch từng câu</span>`;
        btnHover.onclick = () => {
            state.hoverTransActive = !state.hoverTransActive;
            btnHover.classList.toggle("active-tool", state.hoverTransActive);
            document.getElementById("passage-panel")?.classList.toggle("hover-trans-active", state.hoverTransActive);
            if (!state.hoverTransActive) {
                const tooltip = document.getElementById("sentence-tooltip");
                if (tooltip) { tooltip.classList.remove("active"); tooltip.style.display = "none"; }
            }
        };
        elements.examActionButtons.appendChild(btnHover);

        const btnFullTrans = document.createElement("button");
        btnFullTrans.type = "button";
        btnFullTrans.className = "btn-toggle-tool";
        btnFullTrans.innerHTML = `<i data-lucide="languages" aria-hidden="true"></i> <span class="hide-md">Bản dịch</span>`;
        btnFullTrans.onclick = (e) => {
            const pIdx = state.currentReadingPartIdx;
            openOffcanvas(data.parts[pIdx]?.translation, `Bản dịch tiếng Việt — Part ${pIdx + 1}`, e.currentTarget);
        };
        elements.examActionButtons.appendChild(btnFullTrans);

        const activeQuestionsFlat = activeParts.flatMap(ap =>
            ap.part.questions.map((q, localIdx) => ({ q, globalIdx: ap.startIndex + localIdx, pIdx: ap.pIdx }))
        );

        elements.examWorkspace.innerHTML = `
            <div class="workspace-panel" id="passage-panel">
                <div class="panel-header-inline">
                    <h3 class="panel-title">Văn Bản Bài Đọc</h3>
                </div>
                <div class="reading-parts-tabs" role="tablist">
                    ${activeParts.map((ap, i) => `
                        <button type="button" class="reading-part-tab-btn ${i === 0 ? "active" : ""}" data-part-idx="${ap.pIdx}">
                            Part ${ap.pIdx + 1} <span class="tab-q-counter" id="tab-counter-${ap.pIdx}">0/${ap.count}</span>
                        </button>
                    `).join("")}
                </div>
                <div class="passage-text" id="passage-text-content">
                    ${preparePassageHTML(data.parts[state.currentReadingPartIdx].passage, data.parts[state.currentReadingPartIdx].translation)}
                </div>
            </div>

            <div class="workspace-panel" id="questions-panel">
                <div class="panel-header-inline">
                    <h3 class="panel-title">Câu Hỏi Trắc Nghiệm</h3>
                    <span class="answered-summary-pill" id="quiz-answered-summary">0/${activeQuestionsFlat.length} câu</span>
                </div>
                <div id="questions-container">
                    ${activeParts.map((ap, i) => `
                        <div class="reading-part-questions-block" id="part-reading-questions-${ap.pIdx}" style="display:${i === 0 ? "block" : "none"};">
                            ${renderQuestions(ap.part.questions, ap.startIndex)}
                        </div>
                    `).join("")}
                </div>
                <div class="exam-submit-area">
                    <div class="questions-progress" id="progress-container">
                        ${renderProgressDots(activeQuestionsFlat)}
                    </div>
                    <div id="submit-btns-wrap">
                        <button type="button" class="btn-submit-exam" id="submit-quiz-btn">
                            <i data-lucide="check-circle-2" aria-hidden="true"></i> Nộp Bài
                        </button>
                    </div>
                </div>
            </div>
        `;

        state.switchReadingPart = (partIdx) => {
            if (!data.parts[partIdx]) return;
            state.currentReadingPartIdx = partIdx;
            document.querySelectorAll(".reading-part-tab-btn").forEach(btn => {
                btn.classList.toggle("active", parseInt(btn.getAttribute("data-part-idx"), 10) === partIdx);
            });
            const passageEl = document.getElementById("passage-text-content");
            if (passageEl) {
                passageEl.innerHTML = preparePassageHTML(data.parts[partIdx].passage, data.parts[partIdx].translation);
                document.getElementById("passage-panel")?.scrollTo({ top: 0, behavior: "smooth" });
            }
            activeParts.forEach(ap => {
                const block = document.getElementById(`part-reading-questions-${ap.pIdx}`);
                if (block) block.style.display = ap.pIdx === partIdx ? "block" : "none";
            });
        };

        document.querySelectorAll(".reading-part-tab-btn").forEach(btn => {
            btn.addEventListener("click", () => state.switchReadingPart(parseInt(btn.getAttribute("data-part-idx"), 10)));
        });

        setupHoverTranslationTooltip();
        setupAnswerListeners(activeParts, activeQuestionsFlat);
        document.getElementById("submit-quiz-btn").onclick = () => submitQuiz(activeParts, activeQuestionsFlat, false);
        addWorkspaceTabs("reading");

        startExamTimer(durationSeconds, () => {
            submitQuiz(activeParts, activeQuestionsFlat, true);
            showToast("Hết giờ làm bài phần Đọc! Bài thi đã tự động nộp.", "warning");
        });
    }

    // -------------------------------------------------------------------------
    // 9B. LISTENING WORKSPACE (OFFLINE-FIRST LOCAL MP3 + FALLBACK)
    // -------------------------------------------------------------------------
    function getAudioCandidates(partOrPath) {
        const rawPath = typeof partOrPath === "string" ? partOrPath : (partOrPath?.audio_url || "");
        const remoteUrl = typeof partOrPath === "object" ? (partOrPath?.remote_audio_url || "") : "";
        if (!rawPath && !remoteUrl) return [];

        const candidates = [];
        const filename = (rawPath || remoteUrl).split("/").pop();
        if (filename) candidates.push(`extracted_data/audio/${filename}`);
        if (rawPath && !rawPath.startsWith("http") && !rawPath.startsWith("/assets/")) {
            candidates.push(rawPath.replace(/^\/+/, ""));
        }
        if (remoteUrl) candidates.push(remoteUrl);
        if (filename) {
            AUDIO_BASE_HOSTS.forEach(host => candidates.push(`${host}/assets/nhch/listening/bac3/${filename}`));
        }
        if (rawPath && rawPath.startsWith("http")) candidates.push(rawPath);
        return [...new Set(candidates)];
    }

    function attachAudioWithFallback(audioEl, statusEl, partOrPath) {
        const candidates = getAudioCandidates(partOrPath);
        let attemptIdx = 0;

        const tryLoad = (idx) => {
            if (idx >= candidates.length) {
                if (statusEl) statusEl.innerHTML = `<span class="text-danger">Không tải được file Audio. Hãy mở Transcript ở thanh trên để luyện tập.</span>`;
                return;
            }
            attemptIdx = idx;
            audioEl.src = candidates[idx];
            audioEl.playbackRate = state.playbackRate || 1.0;
            if (statusEl) statusEl.textContent = idx === 0 ? "Đang nạp Audio nội bộ..." : `Đang thử nguồn dự phòng (${idx + 1}/${candidates.length})...`;
            audioEl.load();
        };

        audioEl.onerror = () => tryLoad(attemptIdx + 1);
        audioEl.onloadedmetadata = () => {
            audioEl.playbackRate = state.playbackRate || 1.0;
            if (statusEl) {
                const m = Math.floor(audioEl.duration / 60);
                const s = String(Math.floor(audioEl.duration % 60)).padStart(2, "0");
                const isLocal = !candidates[attemptIdx].startsWith("http");
                statusEl.textContent = isLocal
                    ? `Audio nội bộ sẵn sàng (${m}:${s}) • Phát mượt cả khi Offline`
                    : `Audio trực tuyến sẵn sàng (${m}:${s})`;
            }
        };
        tryLoad(0);
    }

    function renderListeningWorkspace(data, partScope, durationSeconds) {
        const activeParts = getActiveQuizParts("listening", data, partScope);
        state.currentListeningPartIdx = activeParts[0].pIdx;
        state.playbackRate = 1.0;

        const btnTranscript = document.createElement("button");
        btnTranscript.type = "button";
        btnTranscript.className = "btn-toggle-tool";
        btnTranscript.innerHTML = `<i data-lucide="file-text" aria-hidden="true"></i> <span class="hide-md">Transcript</span>`;
        btnTranscript.onclick = (e) => {
            const pIdx = state.currentListeningPartIdx;
            openOffcanvas(data.parts[pIdx]?.transcript, `Transcript tiếng Anh — Part ${pIdx + 1}`, e.currentTarget);
        };
        elements.examActionButtons.appendChild(btnTranscript);

        const btnTrans = document.createElement("button");
        btnTrans.type = "button";
        btnTrans.className = "btn-toggle-tool";
        btnTrans.innerHTML = `<i data-lucide="languages" aria-hidden="true"></i> <span class="hide-md">Dịch nghĩa</span>`;
        btnTrans.onclick = (e) => {
            const pIdx = state.currentListeningPartIdx;
            openOffcanvas(data.parts[pIdx]?.translation, `Bản dịch bài nghe — Part ${pIdx + 1}`, e.currentTarget);
        };
        elements.examActionButtons.appendChild(btnTrans);

        const activeQuestionsFlat = activeParts.flatMap(ap =>
            ap.part.questions.map((q, localIdx) => ({ q, globalIdx: ap.startIndex + localIdx, pIdx: ap.pIdx }))
        );

        elements.examWorkspace.innerHTML = `
            <div class="workspace-panel" id="listening-left-panel" style="flex: 0.42;">
                <h3 class="panel-title">Trình Phát Bài Nghe</h3>
                <div class="reading-parts-tabs" role="tablist">
                    ${activeParts.map((ap, i) => `
                        <button type="button" class="listening-part-tab-btn ${i === 0 ? "active" : ""}" data-part-idx="${ap.pIdx}">
                            Part ${ap.pIdx + 1} <span class="tab-q-counter" id="tab-counter-${ap.pIdx}">0/${ap.count}</span>
                        </button>
                    `).join("")}
                </div>
                <div class="audio-player-wrapper">
                    <div class="audio-label-row">
                        <div class="audio-label">
                            <i data-lucide="volume-2" aria-hidden="true"></i>
                            <span id="listening-part-heading">Audio Part ${state.currentListeningPartIdx + 1}</span>
                        </div>
                        <div class="speed-pills" role="group" aria-label="Tốc độ phát âm thanh">
                            <button type="button" class="speed-btn" data-rate="0.85">0.85x</button>
                            <button type="button" class="speed-btn active" data-rate="1">1.0x</button>
                            <button type="button" class="speed-btn" data-rate="1.2">1.2x</button>
                        </div>
                    </div>
                    <audio id="listening-audio-element" controls preload="metadata"></audio>
                    <div class="audio-status-note" id="listening-audio-status">Đang chuẩn bị Audio...</div>
                </div>
                <div class="listening-guide-box">
                    <h4><i data-lucide="lightbulb" aria-hidden="true"></i> Cấu trúc đề Nghe VSTEP (35 câu)</h4>
                    <ul>
                        <li><strong>Part 1 (Câu 1–8):</strong> 8 thông báo / hướng dẫn ngắn.</li>
                        <li><strong>Part 2 (Câu 9–20):</strong> 3 đoạn hội thoại (4 câu / đoạn).</li>
                        <li><strong>Part 3 (Câu 21–35):</strong> 3 bài giảng / thuyết trình dài (5 câu / bài).</li>
                    </ul>
                </div>
            </div>

            <div class="workspace-panel" id="questions-panel" style="flex: 0.58;">
                <div class="panel-header-inline">
                    <h3 class="panel-title">Câu Hỏi Trắc Nghiệm</h3>
                    <span class="answered-summary-pill" id="quiz-answered-summary">0/${activeQuestionsFlat.length} câu</span>
                </div>
                <div id="questions-container">
                    ${activeParts.map((ap, i) => `
                        <div class="listening-part-questions-block" id="part-listening-questions-${ap.pIdx}" style="display:${i === 0 ? "block" : "none"};">
                            ${renderQuestions(ap.part.questions, ap.startIndex)}
                        </div>
                    `).join("")}
                </div>
                <div class="exam-submit-area">
                    <div class="questions-progress" id="progress-container">
                        ${renderProgressDots(activeQuestionsFlat)}
                    </div>
                    <div id="submit-btns-wrap">
                        <button type="button" class="btn-submit-exam" id="submit-quiz-btn">
                            <i data-lucide="check-circle-2" aria-hidden="true"></i> Nộp Bài
                        </button>
                    </div>
                </div>
            </div>
        `;

        const audioEl = document.getElementById("listening-audio-element");
        const statusEl = document.getElementById("listening-audio-status");
        attachAudioWithFallback(audioEl, statusEl, data.parts[state.currentListeningPartIdx]);

        document.querySelectorAll(".speed-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const rate = parseFloat(btn.getAttribute("data-rate"));
                state.playbackRate = rate;
                if (audioEl) audioEl.playbackRate = rate;
                document.querySelectorAll(".speed-btn").forEach(b => b.classList.toggle("active", b === btn));
            });
        });

        state.switchListeningPart = (partIdx) => {
            if (!data.parts[partIdx]) return;
            state.currentListeningPartIdx = partIdx;
            document.querySelectorAll(".listening-part-tab-btn").forEach(btn => {
                btn.classList.toggle("active", parseInt(btn.getAttribute("data-part-idx"), 10) === partIdx);
            });
            document.getElementById("listening-part-heading").textContent = `Audio Part ${partIdx + 1}`;
            if (audioEl) {
                audioEl.pause();
                attachAudioWithFallback(audioEl, statusEl, data.parts[partIdx]);
            }
            activeParts.forEach(ap => {
                const block = document.getElementById(`part-listening-questions-${ap.pIdx}`);
                if (block) block.style.display = ap.pIdx === partIdx ? "block" : "none";
            });
        };

        document.querySelectorAll(".listening-part-tab-btn").forEach(btn => {
            btn.addEventListener("click", () => state.switchListeningPart(parseInt(btn.getAttribute("data-part-idx"), 10)));
        });

        setupAnswerListeners(activeParts, activeQuestionsFlat);
        document.getElementById("submit-quiz-btn").onclick = () => submitQuiz(activeParts, activeQuestionsFlat, false);
        addWorkspaceTabs("listening");

        startExamTimer(durationSeconds, () => {
            submitQuiz(activeParts, activeQuestionsFlat, true);
            showToast("Hết giờ làm bài phần Nghe! Bài thi đã tự động nộp.", "warning");
        });
    }

    // -------------------------------------------------------------------------
    // 9C. WRITING WORKSPACE
    // -------------------------------------------------------------------------
    function buildTailoredWritingGuide(taskIdx, promptText) {
        const clean = cleanQuestionText(promptText || "");
        if (taskIdx === 0) {
            const isFormal = /\b(manager|director|sir|madam|organizer|principal|company|apologize|complaint|apply|course|museum|hotel|club)\b/i.test(clean) &&
                !/\b(friend|Lots of love|Best wishes|Write a letter to your friend)\b/i.test(clean);

            let recipient = isFormal ? "Sir or Madam" : "Alex";
            const respondMatch = clean.match(/respond to\s+([A-Z][a-z]+)/) || clean.match(/letter to\s+(?:your friend\s+)?([A-Z][a-z]+)/);
            const signOffMatch = clean.match(/(?:Love|Lots of love|Best wishes|Yours|Best|Regards),\s*\n\s*([A-Z][a-z]+)/i);
            if (signOffMatch) recipient = signOffMatch[1];
            else if (respondMatch && !["The", "Your", "Her", "His", "This"].includes(respondMatch[1])) recipient = respondMatch[1];

            const outline = isFormal
                ? [
                    "Mở đầu: Dear Sir or Madam, + I am writing this email to [mục đích chính] regarding...",
                    "Thân bài 1: Trả lời trực tiếp câu hỏi/yêu cầu thứ nhất trong đề với thông tin rõ ràng, lịch sự.",
                    "Thân bài 2: Giải quyết toàn bộ các ý hỏi còn lại và đề xuất phương án phù hợp.",
                    "Kết thư: I look forward to hearing from you soon. / Best regards,"
                ]
                : [
                    `Mở đầu: Dear ${recipient}, + I hope you are doing well! I am writing to answer all the questions in your last email.`,
                    "Thân bài 1: Chia sẻ chi tiết cho câu hỏi đầu tiên của bạn mình kèm thời gian/lý do cụ thể.",
                    "Thân bài 2: Trả lời các câu hỏi còn lại trong thư và đưa ra lời khuyên thân mật.",
                    "Kết thư: Please let me know if you need anything else. / Lots of love,"
                ];

            const sample = isFormal
                ? `Dear ${recipient},\nI am writing this email in response to your recent inquiry and would like to provide the necessary details regarding the matter.\nFirst of all, concerning your first question, I would like to inform you that everything has been carefully arranged according to the schedule. In addition, this option is particularly suitable because it ensures convenience and high quality for all participants.\nFurthermore, with regard to your second request, I would suggest preparing the essential materials in advance so that we can avoid any unexpected issues. Please let me know if there are any specific requirements I should take into account.\nThank you very much for your time and consideration. I look forward to hearing from you in the near future.\nBest regards,`
                : `Dear ${recipient},\nI hope you are doing well! Thank you so much for your lovely email. I am really excited and I am writing to answer all the questions you asked.\nFirst of all, regarding your first question, I have already planned the schedule carefully so everything will go smoothly. For instance, we can start early in the morning to make the most of our time together.\nIn addition, as for the other things you mentioned, please do not worry too much because it is quite simple to handle. However, I would recommend keeping a few practical tips in mind so you can feel completely comfortable. Please let me know if you have any other questions.\nI look forward to hearing from you soon!\nLots of love,`;

            return { typeLabel: isFormal ? "Task 1 • Thư trang trọng (Formal Email)" : "Task 1 • Thư thân mật (Informal Email)", outline, sample };
        }

        const lower = clean.toLowerCase();
        const sentences = clean.split(/\n+/).map(s => s.trim()).filter(s => s.length > 35 && !/should spend|write an essay|give reasons|at least 250|task fulfillment/i.test(s));
        const contextLine = sentences[0] || "In recent years, this issue has attracted considerable public attention around the world.";

        if (/(cause|reason).*(solution|measure|solve|deal with|address)/i.test(lower)) {
            return {
                typeLabel: "Task 2 • Luận Nguyên nhân & Giải pháp (Causes & Solutions)",
                outline: [
                    "Introduction: Paraphrase chủ đề + Thesis statement (nêu nguyên nhân chính & đề xuất giải pháp).",
                    "Body 1 (Causes): First and foremost... / In addition... kèm ví dụ thực tế.",
                    "Body 2 (Solutions): To begin with, authorities should take steps... / Furthermore, families and schools...",
                    "Conclusion: In conclusion, tóm lược nguyên nhân và khẳng định tính khả thi của giải pháp."
                ],
                sample: `${contextLine} This essay will examine the primary causes behind this phenomenon before proposing practical solutions to address this issue.\nOn the one hand, there are several reasons why this problem has affected modern society. First and foremost, rapid lifestyle changes and growing pressure from work and study have contributed significantly to this trend. In addition, a lack of awareness and insufficient guidance from families and schools have made the situation worse. For instance, many young people today struggle to make balanced decisions without proper support.\nOn the other hand, effective measures can be implemented to tackle these challenges. To begin with, governments and educational institutions should take steps to raise public awareness through practical programs and stricter regulations. Furthermore, families and communities need to cooperate closely to create a healthier and more supportive environment. As a result, individuals will be better equipped to overcome difficulties.\nIn conclusion, although this worrying trend has resulted from multiple factors, I firmly believe that concerted efforts from both individuals and society can successfully resolve the problem.`
            };
        }
        if (/advantage.*disadvantage|benefit.*drawback|positive.*negative/i.test(lower)) {
            return {
                typeLabel: "Task 2 • Luận Ưu điểm & Nhược điểm (Advantages & Disadvantages)",
                outline: [
                    "Introduction: Paraphrase xu hướng + Thesis statement (có cả lợi ích lẫn hạn chế cần cân nhắc).",
                    "Body 1 (Advantages): On the one hand, First and foremost... / In addition... / For instance...",
                    "Body 2 (Disadvantages): On the other hand, Firstly... / Furthermore... / Consequently...",
                    "Conclusion: In conclusion, khẳng định lợi ích vượt trội nếu biết sử dụng cân bằng, hợp lý."
                ],
                sample: `${contextLine} While this trend brings undeniable benefits, it also entails several drawbacks that need to be carefully considered.\nOn the one hand, there are clear advantages associated with this development. First and foremost, it offers greater convenience, flexibility, and access to valuable opportunities in daily life. In addition, it helps individuals save time and broaden their horizons effectively. For instance, many students and workers have improved their productivity thanks to these positive changes.\nOn the other hand, we cannot overlook the potential disadvantages. Firstly, overreliance on this trend may negatively affect physical health and face-to-face social relationships. Furthermore, without proper time management and self-discipline, people may experience stress or reduced efficiency in the long run. Consequently, maintaining a reasonable balance is essential.\nIn conclusion, this phenomenon has both positive and negative impacts. Personally, I would argue that its advantages outweigh the disadvantages provided that people use it wisely and responsibly.`
            };
        }
        if (/both views|some people think.*others/i.test(lower)) {
            return {
                typeLabel: "Task 2 • Luận Thảo luận hai quan điểm (Discussion Essay)",
                outline: [
                    "Introduction: Giới thiệu 2 luồng ý kiến + Thesis statement.",
                    "Body 1 (Quan điểm 1): On the one hand, it is commonly believed that...",
                    "Body 2 (Quan điểm 2 + Ý kiến cá nhân): On the other hand, From my perspective...",
                    "Conclusion: In conclusion, kết hợp hài hòa hai yếu tố mang lại giá trị bền vững nhất."
                ],
                sample: `${contextLine} People hold differing views on this matter, and this essay will discuss both perspectives before presenting my own opinion.\nOn the one hand, it is commonly believed that the first viewpoint brings practical value. First of all, supporters argue that it addresses immediate needs and produces measurable outcomes in a short period of time. For instance, in many competitive environments, prioritizing efficiency helps organizations and individuals achieve their goals faster.\nOn the other hand, many others contend that the alternative approach is equally important in the long term. Furthermore, focusing on sustainable growth, personal well-being, and practical skills fosters lasting success. From my perspective, both sides have valid arguments, and combining them allows people to enjoy comprehensive development.\nIn conclusion, while there are convincing reasons for each viewpoint, I would argue that adopting a balanced approach is the most sensible choice in today's world.`
            };
        }
        return {
            typeLabel: "Task 2 • Luận Nêu quan điểm (Opinion Essay)",
            outline: [
                "Introduction: Paraphrase nhận định + Thesis statement (nêu rõ quan điểm đồng tình/phản đối).",
                "Body 1 (Luận điểm 1): First and foremost... kèm lập luận và ví dụ thực tiễn.",
                "Body 2 (Luận điểm 2): Furthermore / In addition... mở rộng lợi ích đối với cộng đồng.",
                "Conclusion: In conclusion, khẳng định lại quan điểm cá nhân."
            ],
            sample: `${contextLine} Personally, I strongly agree with this viewpoint for several compelling reasons.\nFirst and foremost, adopting this approach brings significant benefits to individuals in their personal and professional lives. When people are equipped with the right mindset and practical knowledge, they can adapt more effectively to modern challenges. For instance, numerous studies have shown that consistent effort in this area leads to higher achievement and satisfaction.\nFurthermore, this perspective plays a vital role in promoting positive outcomes for society as a whole. In addition to improving individual competence, it encourages cooperation, responsibility, and sustainable progress within the community. As a result, living standards and social harmony can be noticeably enhanced.\nIn conclusion, for the reasons mentioned above, I would argue that this view is entirely justifiable and should be widely encouraged in the future.`
        };
    }

    function renderWritingWorkspace(data, partScope, durationSeconds) {
        const allParts = data.parts || [];
        const activeIndices = partScope !== null && allParts[partScope] ? [partScope] : allParts.map((_, i) => i);
        state.currentWritingTaskIdx = activeIndices[0];

        const drafts = getWritingDrafts();
        activeIndices.forEach(idx => {
            state.userWritingAnswers[idx] = drafts[`w_${state.currentExamId}_${idx}`] || "";
        });

        const btnTrans = document.createElement("button");
        btnTrans.type = "button";
        btnTrans.className = "btn-toggle-tool";
        btnTrans.innerHTML = `<i data-lucide="languages" aria-hidden="true"></i> <span class="hide-md">Dịch đề</span>`;
        elements.examActionButtons.appendChild(btnTrans);

        const btnGuide = document.createElement("button");
        btnGuide.type = "button";
        btnGuide.className = "btn-toggle-tool";
        btnGuide.innerHTML = `<i data-lucide="book-marked" aria-hidden="true"></i> <span class="hide-md">Bài mẫu B2</span>`;
        elements.examActionButtons.appendChild(btnGuide);

        const btnPatterns = document.createElement("button");
        btnPatterns.type = "button";
        btnPatterns.className = "btn-toggle-tool";
        btnPatterns.innerHTML = `<i data-lucide="layers" aria-hidden="true"></i> <span class="hide-md">Mẫu câu khung</span>`;
        elements.examActionButtons.appendChild(btnPatterns);

        elements.examWorkspace.innerHTML = `
            <div class="workspace-panel" id="writing-prompt-panel" style="flex: 0.44;">
                <h3 class="panel-title">Đề Bài & Dàn Ý Gợi Ý</h3>
                <div class="reading-parts-tabs" role="tablist">
                    ${activeIndices.map(idx => `
                        <button type="button" class="writing-task-tab-btn ${idx === state.currentWritingTaskIdx ? "active" : ""}" data-task-idx="${idx}">
                            Task ${idx + 1} (${idx === 0 ? "≥120 từ • 20p" : "≥250 từ • 40p"})
                        </button>
                    `).join("")}
                </div>
                <div class="writing-type-pill" id="writing-type-pill"></div>
                <div class="writing-prompt-card" id="writing-prompt-content"></div>
                <div class="writing-outline-box" id="writing-outline-inline"></div>
            </div>

            <div class="workspace-panel" id="writing-sheet-panel" style="flex: 0.56;"></div>
        `;

        const keyPhrases = [
            "In recent years", "First and foremost", "First of all", "In addition",
            "Furthermore", "For instance", "On the one hand", "On the other hand",
            "As a result", "Consequently", "However", "From my perspective",
            "Personally", "I would argue that", "In conclusion", "take steps",
            "address this issue", "resulted from", "I am writing", "I look forward to",
            "Thank you so much", "Thank you very much", "Please let me know",
            "Best regards", "Lots of love"
        ];

        function initClozePractice(sampleText) {
            const phrases = [...keyPhrases].sort((a, b) => b.length - a.length);
            let processed = sampleText;
            const matches = [];
            let matchIdx = 0;

            phrases.forEach(phrase => {
                const regex = new RegExp(`\\b${phrase}\\b`, "gi");
                processed = processed.replace(regex, m => {
                    const idx = matchIdx++;
                    matches.push({ index: idx, originalText: m });
                    return `[INPUT_${idx}]`;
                });
            });

            let html = escapeHtml(processed);
            matches.forEach(item => {
                const w = Math.max(95, item.originalText.length * 8.5);
                html = html.replace(
                    `[INPUT_${item.index}]`,
                    `<input type="text" class="cloze-input" data-idx="${item.index}" style="width:${w}px;" aria-label="Ô trống cụm từ ${item.index + 1}" placeholder="..."><span class="cloze-correct-hint" id="cloze-hint-${item.index}" style="display:none;"></span>`
                );
            });

            const area = document.getElementById("cloze-practice-area");
            if (area) area.innerHTML = html.split("\n").filter(Boolean).map(p => `<p>${p}</p>`).join("");

            const btnCheck = document.getElementById("btn-check-cloze");
            const scoreDisplay = document.getElementById("cloze-score-display");
            if (btnCheck && area) {
                btnCheck.onclick = () => {
                    let score = 0;
                    const inputs = area.querySelectorAll(".cloze-input");
                    inputs.forEach(input => {
                        const idx = parseInt(input.getAttribute("data-idx"), 10);
                        const item = matches.find(m => m.index === idx);
                        const norm = s => s.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()?"']/g, "");
                        if (item && norm(input.value) === norm(item.originalText)) {
                            input.className = "cloze-input correct";
                            score++;
                        } else if (item) {
                            input.className = "cloze-input incorrect";
                            const hint = document.getElementById(`cloze-hint-${item.index}`);
                            if (hint) { hint.textContent = ` (${item.originalText})`; hint.style.display = "inline"; }
                        }
                    });
                    if (scoreDisplay) scoreDisplay.innerHTML = `Đúng <strong>${score}/${inputs.length}</strong> cụm từ học thuật.`;
                };
            }
        }

        function initRecallPractice(sampleText) {
            const sentences = sampleText.split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(s => s.length > 12);
            const area = document.getElementById("recall-practice-area");
            if (!area) return;

            area.innerHTML = sentences.map((sentence, idx) => {
                const words = sentence.split(/\s+/).filter(Boolean);
                const preview = words.length <= 3 ? sentence : `${words.slice(0, 3).join(" ")}...`;
                return `
                    <div class="sentence-recall-card" id="recall-card-${idx}">
                        <div class="sentence-recall-header" data-idx="${idx}">
                            <div class="sentence-title-area">
                                <span class="sentence-number-badge">${idx + 1}</span>
                                <span class="sentence-text-preview">${escapeHtml(preview)}</span>
                            </div>
                            <div class="sentence-meta-area">
                                <span>${words.length} từ</span>
                                <span class="sentence-status-icon" id="recall-status-${idx}"><i data-lucide="circle" aria-hidden="true" style="width:14px;height:14px;"></i></span>
                            </div>
                        </div>
                        <div class="sentence-recall-body">
                            <textarea class="sentence-recall-textarea" id="recall-textarea-${idx}" placeholder="Gõ lại câu tiếng Anh hoàn chỉnh..."></textarea>
                            <div class="sentence-recall-controls">
                                <button type="button" class="btn-recall-check" data-idx="${idx}"><i data-lucide="check" aria-hidden="true"></i> Kiểm tra</button>
                                <button type="button" class="btn-recall-hint btn-hint-letters" data-idx="${idx}"><i data-lucide="type" aria-hidden="true"></i> Chữ cái đầu</button>
                                <button type="button" class="btn-recall-hint btn-hint-scrambled" data-idx="${idx}"><i data-lucide="shuffle" aria-hidden="true"></i> Từ xáo trộn</button>
                            </div>
                            <div class="hint-display-box" id="hint-box-${idx}"></div>
                            <div class="diff-output-box" id="diff-box-${idx}"></div>
                        </div>
                    </div>
                `;
            }).join("");

            area.querySelectorAll(".sentence-recall-header").forEach(header => {
                header.onclick = () => {
                    const idx = parseInt(header.getAttribute("data-idx"), 10);
                    const card = document.getElementById(`recall-card-${idx}`);
                    const active = card.classList.contains("active-card");
                    area.querySelectorAll(".sentence-recall-card").forEach(c => c.classList.remove("active-card"));
                    if (!active) {
                        card.classList.add("active-card");
                        setTimeout(() => document.getElementById(`recall-textarea-${idx}`)?.focus(), 40);
                    }
                };
            });

            area.querySelectorAll(".btn-hint-letters").forEach(btn => {
                btn.onclick = e => {
                    e.stopPropagation();
                    const idx = parseInt(btn.getAttribute("data-idx"), 10);
                    const box = document.getElementById(`hint-box-${idx}`);
                    box.className = "hint-display-box active";
                    box.innerHTML = `<div class="hint-title">Gợi ý chữ cái đầu</div><div class="first-letter-text">${escapeHtml(getFirstLetterHint(sentences[idx]))}</div>`;
                };
            });

            area.querySelectorAll(".btn-hint-scrambled").forEach(btn => {
                btn.onclick = e => {
                    e.stopPropagation();
                    const idx = parseInt(btn.getAttribute("data-idx"), 10);
                    const box = document.getElementById(`hint-box-${idx}`);
                    const badges = getScrambledWords(sentences[idx]).map(w => `<span class="scrambled-word-badge">${escapeHtml(w)}</span>`).join("");
                    box.className = "hint-display-box active";
                    box.innerHTML = `<div class="hint-title">Gợi ý từ xáo trộn</div><div class="scrambled-words-list">${badges}</div>`;
                };
            });

            area.querySelectorAll(".btn-recall-check").forEach(btn => {
                btn.onclick = e => {
                    e.stopPropagation();
                    const idx = parseInt(btn.getAttribute("data-idx"), 10);
                    const expected = sentences[idx];
                    const userText = document.getElementById(`recall-textarea-${idx}`).value.trim();
                    if (!userText) { showToast("Hãy nhập câu trả lời trước khi kiểm tra.", "warning"); return; }
                    const pct = Math.round(getSimilarityScore(userText, expected) * 100);
                    const diff = diffWords(expected, userText);
                    const badgeClass = pct >= 90 ? "match" : pct >= 60 ? "near-match" : "poor-match";
                    const diffBox = document.getElementById(`diff-box-${idx}`);
                    diffBox.className = "diff-output-box active";
                    diffBox.innerHTML = `
                        <div class="diff-header">
                            <span class="diff-title">Kết quả đối chiếu</span>
                            <span class="diff-score-badge ${badgeClass}">Khớp ${pct}%</span>
                        </div>
                        <div>${diff.map(d => `<span class="diff-w ${d.type}">${escapeHtml(d.word)}</span>`).join("")}</div>
                    `;
                    if (pct >= 90) {
                        document.getElementById(`recall-card-${idx}`).classList.add("completed-card");
                        const st = document.getElementById(`recall-status-${idx}`);
                        st.innerHTML = `<i data-lucide="check-circle-2" aria-hidden="true" style="width:14px;height:14px;color:var(--color-success);"></i>`;
                        lucide.createIcons({ nodes: [st] });
                    }
                };
            });
        }

        function evaluateWritingSubmission() {
            const curArea = document.getElementById("user-writing-area");
            if (curArea) {
                state.userWritingAnswers[state.currentWritingTaskIdx] = curArea.value;
                saveWritingDraft(state.currentExamId, state.currentWritingTaskIdx, curArea.value);
            }

            const checks = activeIndices.map(idx => {
                const txt = (state.userWritingAnswers[idx] || "").trim();
                const words = txt ? txt.split(/\s+/).length : 0;
                const target = idx === 0 ? 120 : 250;
                const paras = txt ? txt.split(/\n+/).filter(l => l.trim().length > 0).length : 0;
                const connectors = (txt.match(/\b(however|furthermore|moreover|therefore|consequently|in addition|for instance|for example|on the one hand|on the other hand|in conclusion|firstly|secondly|although|despite)\b/gi) || []).length;

                let estScore = 0;
                if (words > 0) {
                    const lengthRatio = Math.min(1.0, words / target);
                    estScore = 4.0 + lengthRatio * 2.5 + Math.min(1.5, paras * 0.4) + Math.min(1.5, connectors * 0.3);
                    estScore = Math.min(9.0, Math.round(estScore * 2) / 2);
                }
                return { idx, words, target, paras, connectors, estScore };
            });

            if (checks.reduce((s, c) => s + c.words, 0) < 15) {
                if (!confirm("Bài viết còn rất ngắn. Bạn vẫn muốn nộp để lưu lịch sử?")) return;
            }

            const finalScore = checks.length === 2
                ? Math.round(((checks[0].estScore + checks[1].estScore * 2) / 3) * 2) / 2
                : checks[0].estScore;
            const band = getVstepBand(finalScore);

            saveHistoryEntry({
                category: "writing",
                examId: state.currentExamId,
                partScope: state.currentPartScope,
                vstepScore: finalScore,
                band: band.code,
                timeSpentSec: Math.round((Date.now() - state.examStartedAt) / 1000)
            });

            if (state.mockSession && state.mockSession.active) {
                state.mockSession.results.writing = { vstepScore: finalScore };
            }

            const feedbackEl = document.getElementById("writing-eval-result");
            if (feedbackEl) {
                const nextMockBtn = state.mockSession && state.mockSession.active
                    ? `<button type="button" class="btn-submit-exam" id="btn-next-mock-from-writing" style="margin-top:10px;"><i data-lucide="arrow-right" aria-hidden="true"></i> Sang phần Nói (Speaking)</button>`
                    : "";

                feedbackEl.style.display = "block";
                feedbackEl.innerHTML = `
                    <div class="score-banner-card" style="margin-top:12px; margin-bottom:0;">
                        <div class="score-info">
                            <h4><i data-lucide="check-circle-2" aria-hidden="true"></i> Đánh giá cấu trúc & độ dài VSTEP</h4>
                            <ul class="eval-criteria-list">
                                ${checks.map(c => `<li><strong>Task ${c.idx + 1}:</strong> ${c.words}/${c.target} từ • ${c.paras} đoạn • ${c.connectors} từ nối học thuật → <strong>${c.estScore}/10</strong></li>`).join("")}
                            </ul>
                            <p style="margin-top:6px;">Xếp loại ước tính: <span class="band-badge ${band.cls}">${band.label}</span></p>
                            ${nextMockBtn}
                        </div>
                        <div class="score-circle">
                            <span class="score-num">${finalScore}</span>
                            <span class="score-lbl">ƯỚC TÍNH</span>
                        </div>
                    </div>
                `;
                document.getElementById("btn-next-mock-from-writing")?.addEventListener("click", advanceMockStepOrFinish);
                lucide.createIcons({ nodes: [feedbackEl] });
            }
            showToast("Đã lưu bài Viết và chấm tiêu chí sơ bộ!", "success");
        }

        const switchWritingTask = (taskIdx) => {
            const oldTextarea = document.getElementById("user-writing-area");
            if (oldTextarea) {
                state.userWritingAnswers[state.currentWritingTaskIdx] = oldTextarea.value;
                saveWritingDraft(state.currentExamId, state.currentWritingTaskIdx, oldTextarea.value);
            }

            state.currentWritingTaskIdx = taskIdx;
            document.querySelectorAll(".writing-task-tab-btn").forEach(btn => {
                btn.classList.toggle("active", parseInt(btn.getAttribute("data-task-idx"), 10) === taskIdx);
            });

            const partData = data.parts[taskIdx];
            const guide = buildTailoredWritingGuide(taskIdx, partData.question);

            document.getElementById("writing-type-pill").textContent = guide.typeLabel;
            document.getElementById("writing-prompt-content").innerHTML = formatParagraphs(cleanQuestionText(partData.question));
            document.getElementById("writing-outline-inline").innerHTML = `
                <h4><i data-lucide="list-checks" aria-hidden="true"></i> Dàn ý chuẩn (Task ${taskIdx + 1})</h4>
                <ul>${guide.outline.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
            `;

            btnTrans.onclick = e => openOffcanvas(partData.translation, `Bản dịch đề Viết — Task ${taskIdx + 1}`, e.currentTarget);
            btnGuide.onclick = e => {
                const body = `${guide.typeLabel}\n\nDÀN Ý ĐỀ XUẤT:\n${guide.outline.map((o, i) => `${i + 1}. ${o}`).join("\n")}\n\nBÀI VIẾT MẪU B2 THAM KHẢO:\n${guide.sample}`;
                openOffcanvas(body, `Dàn ý & Bài mẫu B2 — Task ${taskIdx + 1}`, e.currentTarget);
            };
            btnPatterns.onclick = e => {
                const lower = (partData.question || "").toLowerCase();
                let pType = "opinion";
                if (/(cause|reason).*(solution|measure|solve|deal with|address)/i.test(lower)) pType = "problem-solution";
                else if (/advantage.*disadvantage|benefit.*drawback|positive.*negative/i.test(lower)) pType = "advantages-disadvantages";
                else if (/both views|some people think.*others/i.test(lower)) pType = "discussion";
                openPatternModal(pType, e.currentTarget);
            };

            const minWords = taskIdx === 0 ? 120 : 250;
            const savedText = state.userWritingAnswers[taskIdx] || "";

            const sheetPanel = document.getElementById("writing-sheet-panel");
            sheetPanel.innerHTML = `
                <div class="panel-header-inline">
                    <h3 class="panel-title">Khung Soạn Thảo (Task ${taskIdx + 1})</h3>
                    <span class="word-count-badge" id="word-count-display">0/${minWords} từ</span>
                </div>
                <div class="writing-tabs">
                    <button type="button" class="writing-tab-btn active" id="tab-btn-free"><i data-lucide="pen-tool" aria-hidden="true"></i> Viết bài làm</button>
                    <button type="button" class="writing-tab-btn" id="tab-btn-model"><i data-lucide="sparkles" aria-hidden="true"></i> Luyện mẫu câu B2</button>
                </div>
                <div class="writing-tab-content active" id="tab-content-free">
                    <div class="writing-sheet-card">
                        <textarea class="writing-textarea" id="user-writing-area" aria-label="Nhập bài viết Task ${taskIdx + 1}" placeholder="Soạn bài viết Task ${taskIdx + 1} tại đây (yêu cầu tối thiểu ${minWords} từ)... Nội dung tự động lưu nháp.">${escapeHtml(savedText)}</textarea>
                        <div class="writing-footer">
                            <span id="draft-save-indicator">Tự động lưu nháp trên trình duyệt</span>
                            <button type="button" class="btn-submit-exam" id="btn-submit-writing">
                                <i data-lucide="check-circle-2" aria-hidden="true"></i> Nộp & Chấm sơ bộ
                            </button>
                        </div>
                        <div id="writing-eval-result" style="display:none;"></div>
                    </div>
                </div>
                <div class="writing-tab-content" id="tab-content-model">
                    <div class="practice-mode-selector">
                        <button type="button" class="mode-select-btn active" id="btn-mode-cloze">Điền cụm từ nối B2</button>
                        <button type="button" class="mode-select-btn" id="btn-mode-recall">Viết gợi nhớ từng câu</button>
                    </div>
                    <div class="practice-mode-container active" id="mode-container-cloze">
                        <div class="cloze-instruction">Điền các liên từ và cụm từ học thuật B2 còn khuyết vào đoạn mẫu Task ${taskIdx + 1}.</div>
                        <div class="cloze-paragraph" id="cloze-practice-area"></div>
                        <div class="cloze-actions">
                            <button type="button" class="btn-cloze-check" id="btn-check-cloze"><i data-lucide="check" aria-hidden="true"></i> Kiểm tra</button>
                            <div id="cloze-score-display"></div>
                        </div>
                    </div>
                    <div class="practice-mode-container" id="mode-container-recall">
                        <div class="cloze-instruction">Mở từng câu để luyện gõ lại câu hoàn chỉnh với gợi ý chữ cái đầu hoặc từ xáo trộn.</div>
                        <div class="sentence-recall-list" id="recall-practice-area"></div>
                    </div>
                </div>
            `;

            const tabBtnFree = document.getElementById("tab-btn-free");
            const tabBtnModel = document.getElementById("tab-btn-model");
            const tabContentFree = document.getElementById("tab-content-free");
            const tabContentModel = document.getElementById("tab-content-model");

            tabBtnFree.onclick = () => {
                tabBtnFree.classList.add("active"); tabBtnModel.classList.remove("active");
                tabContentFree.classList.add("active"); tabContentModel.classList.remove("active");
            };
            tabBtnModel.onclick = () => {
                tabBtnModel.classList.add("active"); tabBtnFree.classList.remove("active");
                tabContentModel.classList.add("active"); tabContentFree.classList.remove("active");
                lucide.createIcons({ nodes: [tabContentModel] });
            };

            const textarea = document.getElementById("user-writing-area");
            const wordCounter = document.getElementById("word-count-display");
            const saveIndicator = document.getElementById("draft-save-indicator");

            const updateWords = () => {
                const txt = textarea.value.trim();
                const words = txt === "" ? 0 : txt.split(/\s+/).length;
                wordCounter.textContent = `${words}/${minWords} từ`;
                wordCounter.classList.toggle("sufficient", words >= minWords);
            };
            textarea.addEventListener("input", () => {
                updateWords();
                state.userWritingAnswers[taskIdx] = textarea.value;
                saveWritingDraft(state.currentExamId, taskIdx, textarea.value);
                if (saveIndicator) saveIndicator.textContent = "Đã lưu nháp tự động";
            });
            updateWords();

            document.getElementById("btn-submit-writing").onclick = evaluateWritingSubmission;

            const btnModeCloze = document.getElementById("btn-mode-cloze");
            const btnModeRecall = document.getElementById("btn-mode-recall");
            const containerCloze = document.getElementById("mode-container-cloze");
            const containerRecall = document.getElementById("mode-container-recall");

            btnModeCloze.onclick = () => {
                btnModeCloze.classList.add("active"); btnModeRecall.classList.remove("active");
                containerCloze.classList.add("active"); containerRecall.classList.remove("active");
            };
            btnModeRecall.onclick = () => {
                btnModeRecall.classList.add("active"); btnModeCloze.classList.remove("active");
                containerRecall.classList.add("active"); containerCloze.classList.remove("active");
            };

            initClozePractice(guide.sample);
            initRecallPractice(guide.sample);
            lucide.createIcons({ nodes: [sheetPanel, document.getElementById("writing-outline-inline")] });
        };

        document.querySelectorAll(".writing-task-tab-btn").forEach(btn => {
            btn.addEventListener("click", () => switchWritingTask(parseInt(btn.getAttribute("data-task-idx"), 10)));
        });

        switchWritingTask(state.currentWritingTaskIdx);
        addWorkspaceTabs("writing");

        startExamTimer(durationSeconds, () => {
            evaluateWritingSubmission();
            showToast("Hết thời gian phần Viết! Bài làm đã được lưu.", "warning");
        });
    }

    // -------------------------------------------------------------------------
    // 9D. SPEAKING WORKSPACE
    // -------------------------------------------------------------------------
    function buildSpeakingTips(partIdx) {
        if (partIdx === 0) {
            return [
                "Part 1 — Social Interaction (3 phút): Trả lời 2 chủ đề xã hội quen thuộc.",
                "Mở rộng mỗi câu thành 2–3 ý theo công thức: Trả lời trực tiếp + Lý do (Because...) + Ví dụ thực tế (For example...)."
            ];
        }
        if (partIdx === 1) {
            return [
                "Part 2 — Solution Discussion (1 phút chuẩn bị + 3 phút nói): Chọn 1 giải pháp tối ưu trong 3 phương án.",
                "Cấu trúc B2: Nêu phương án chọn → Phân tích 2 ưu điểm nổi bật → So sánh vì sao không chọn 2 phương án còn lại → Kết luận."
            ];
        }
        return [
            "Part 3 — Topic Development (1 phút chuẩn bị + 4 phút nói): Phát triển chủ đề theo sơ đồ gợi ý & trả lời câu hỏi phụ.",
            "Cấu trúc B2: Paraphrase chủ đề → Lần lượt triển khai 3 nhánh gợi ý + 1 ý kiến riêng → Trả lời mạch lạc các câu Follow-up."
        ];
    }

    function stopPrepTimer() {
        if (state.prepTimerInterval) {
            clearInterval(state.prepTimerInterval);
            state.prepTimerInterval = null;
        }
    }

    function renderSpeakingWorkspace(data, partScope, durationSeconds) {
        const allParts = data.parts || [];
        const activeIndices = partScope !== null && allParts[partScope] ? [partScope] : allParts.map((_, i) => i);
        state.currentSpeakingPartIdx = activeIndices[0];

        const btnTrans = document.createElement("button");
        btnTrans.type = "button";
        btnTrans.className = "btn-toggle-tool";
        btnTrans.innerHTML = `<i data-lucide="languages" aria-hidden="true"></i> <span class="hide-md">Dịch đề</span>`;
        elements.examActionButtons.appendChild(btnTrans);

        elements.examWorkspace.innerHTML = `
            <div class="workspace-panel" id="speaking-prompt-panel" style="flex: 0.54;">
                <h3 class="panel-title">Chủ Đề Thi Nói (Speaking Prompts)</h3>
                <div class="reading-parts-tabs" role="tablist">
                    ${activeIndices.map(idx => `
                        <button type="button" class="speaking-part-tab-btn ${idx === state.currentSpeakingPartIdx ? "active" : ""}" data-part-idx="${idx}">
                            Part ${idx + 1} (${idx === 0 ? "3p" : idx === 1 ? "1p CB + 3p" : "1p CB + 4p"})
                        </button>
                    `).join("")}
                </div>
                <div class="speaking-prompt-text" id="speaking-prompt-content"></div>
                <div class="writing-outline-box" id="speaking-tips-box"></div>
            </div>

            <div class="workspace-panel" id="speaking-recorder-panel" style="flex: 0.46;">
                <h3 class="panel-title">Thu Âm Bài Trả Lời</h3>
                <div class="recorder-card-inner">
                    <div class="prep-timer-bar" id="speaking-prep-bar">
                        <span id="prep-timer-text">Thời gian chuẩn bị dàn ý: <strong>01:00</strong></span>
                        <button type="button" class="btn-toggle-tool" id="btn-start-prep">
                            <i data-lucide="hourglass" aria-hidden="true"></i> Đếm ngược 60s
                        </button>
                    </div>

                    <div class="recording-mic-visualizer" id="mic-visualizer" aria-hidden="true">
                        <i data-lucide="mic" aria-hidden="true"></i>
                    </div>

                    <div class="mic-level-bar-wrap" style="max-width: 280px;" aria-hidden="true">
                        <div class="mic-level-bar-fill" id="speaking-live-level"></div>
                    </div>

                    <div class="recorder-status-text" id="record-status">Sẵn sàng thu âm</div>
                    <div class="recorder-timer" id="record-timer">00:00</div>

                    <div class="recorder-controls">
                        <button type="button" class="btn-recorder btn-record-start" id="btn-start-record">
                            <i data-lucide="mic" aria-hidden="true"></i> Bắt đầu ghi âm
                        </button>
                        <button type="button" class="btn-recorder btn-record-stop" id="btn-stop-record" style="display:none;">
                            <i data-lucide="square" aria-hidden="true"></i> Dừng ghi âm
                        </button>
                    </div>

                    <div id="playback-container" style="width:100%;"></div>

                    <div class="speaking-finish-row">
                        <button type="button" class="btn-submit-exam" id="btn-finish-speaking">
                            <i data-lucide="check-circle-2" aria-hidden="true"></i> Hoàn thành & Lưu đề Nói
                        </button>
                    </div>
                </div>
            </div>
        `;

        const switchSpeakingPart = (partIdx) => {
            stopSpeakingRecording();
            stopPrepTimer();
            state.currentSpeakingPartIdx = partIdx;

            document.querySelectorAll(".speaking-part-tab-btn").forEach(btn => {
                btn.classList.toggle("active", parseInt(btn.getAttribute("data-part-idx"), 10) === partIdx);
            });

            const partData = data.parts[partIdx];
            document.getElementById("speaking-prompt-content").innerHTML = formatParagraphs(cleanQuestionText(partData.question));
            const tips = buildSpeakingTips(partIdx);
            document.getElementById("speaking-tips-box").innerHTML = `
                <h4><i data-lucide="sparkles" aria-hidden="true"></i> Hướng dẫn trả lời Part ${partIdx + 1}</h4>
                <ul>${tips.map(t => `<li>${escapeHtml(t)}</li>`).join("")}</ul>
            `;
            btnTrans.onclick = e => openOffcanvas(partData.translation, `Bản dịch đề Nói — Part ${partIdx + 1}`, e.currentTarget);

            const prepBar = document.getElementById("speaking-prep-bar");
            const prepText = document.getElementById("prep-timer-text");
            if (prepBar && prepText) {
                prepBar.style.display = partIdx === 0 ? "none" : "flex";
                prepText.innerHTML = `Thời gian chuẩn bị dàn ý: <strong>01:00</strong>`;
            }

            const savedRec = state.speakingRecordings[partIdx];
            const statusText = document.getElementById("record-status");
            const timerDisplay = document.getElementById("record-timer");
            const playbackContainer = document.getElementById("playback-container");

            if (savedRec) {
                statusText.textContent = `Đã thu âm Part ${partIdx + 1}. Bạn có thể nghe lại hoặc tải xuống.`;
                timerDisplay.textContent = `${String(Math.floor(savedRec.recordingSeconds / 60)).padStart(2, "0")}:${String(savedRec.recordingSeconds % 60).padStart(2, "0")}`;
                renderSpeakingPlayback(playbackContainer, savedRec.audioUrl, partIdx);
            } else {
                statusText.textContent = "Nhấn nút đỏ để bắt đầu thu âm câu trả lời";
                timerDisplay.textContent = "00:00";
                playbackContainer.innerHTML = "";
            }
            lucide.createIcons({ nodes: [document.getElementById("speaking-tips-box")] });
        };

        document.getElementById("btn-start-prep").onclick = () => {
            stopPrepTimer();
            state.prepSecondsLeft = 60;
            const prepText = document.getElementById("prep-timer-text");
            prepText.innerHTML = `Đang chuẩn bị: <strong>01:00</strong>`;
            state.prepTimerInterval = setInterval(() => {
                state.prepSecondsLeft--;
                const s = String(Math.max(0, state.prepSecondsLeft)).padStart(2, "0");
                prepText.innerHTML = state.prepSecondsLeft > 0
                    ? `Đang chuẩn bị: <strong>00:${s}</strong>`
                    : `<strong class="text-danger">Hết 60s chuẩn bị! Hãy bắt đầu nói.</strong>`;
                if (state.prepSecondsLeft <= 0) stopPrepTimer();
            }, 1000);
        };

        document.getElementById("btn-start-record").onclick = startSpeakingRecording;
        document.getElementById("btn-stop-record").onclick = stopSpeakingRecording;

        document.getElementById("btn-finish-speaking").onclick = () => {
            stopSpeakingRecording();
            saveHistoryEntry({
                category: "speaking",
                examId: state.currentExamId,
                partScope: state.currentPartScope,
                speakingRecordedParts: Object.keys(state.speakingRecordings).length,
                timeSpentSec: Math.round((Date.now() - state.examStartedAt) / 1000)
            });

            if (state.mockSession && state.mockSession.active) {
                state.mockSession.results.speaking = { vstepScore: 6.5 };
                advanceMockStepOrFinish();
                return;
            }
            showToast(`Đã lưu hoàn thành đề Nói số ${state.currentExamId} vào Lịch sử!`, "success");
        };

        document.querySelectorAll(".speaking-part-tab-btn").forEach(btn => {
            btn.addEventListener("click", () => switchSpeakingPart(parseInt(btn.getAttribute("data-part-idx"), 10)));
        });

        switchSpeakingPart(state.currentSpeakingPartIdx);
        addWorkspaceTabs("speaking");

        startExamTimer(durationSeconds, () => {
            stopSpeakingRecording();
            showToast("Đã hết thời gian phần thi Nói!", "warning");
        });
    }

    function renderSpeakingPlayback(container, audioUrl, partIdx) {
        container.innerHTML = `
            <div class="playback-card">
                <div class="playback-header">
                    <strong>Bản thu Part ${partIdx + 1}</strong>
                    <button type="button" class="btn-download-recording" id="btn-download-audio">
                        <i data-lucide="download" aria-hidden="true" style="width:13px;height:13px;"></i> Tải về (.webm)
                    </button>
                </div>
                <audio controls src="${audioUrl}" style="width:100%;"></audio>
            </div>
        `;
        document.getElementById("btn-download-audio").onclick = () => {
            const a = document.createElement("a");
            a.href = audioUrl;
            a.download = `VSTEP_Speaking_De_${state.currentExamId}_Part_${partIdx + 1}.webm`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        };
        lucide.createIcons({ nodes: [container] });
    }

    // =========================================================================
    // 10. QUIZ RENDERING, FLAGGING & GRADING (ZERO EMOJI ICONS)
    // =========================================================================
    function renderQuestions(questions, startIndex = 0) {
        if (!questions || !questions.length) return "<p>Không có câu hỏi nào.</p>";
        return questions.map((q, localIndex) => {
            const qIndex = startIndex + localIndex;
            const choicesHtml = q.options.map((opt, oIndex) => {
                const letter = String.fromCharCode(65 + oIndex);
                return `
                    <div class="choice-option" role="radio" aria-checked="false" tabindex="0" data-qindex="${qIndex}" data-oindex="${oIndex}" id="choice-q${qIndex}-${oIndex}">
                        <input type="radio" name="q-${qIndex}" value="${oIndex}" id="input-q${qIndex}-${oIndex}">
                        <div class="choice-indicator" aria-hidden="true">${letter}</div>
                        <div class="choice-content-wrapper">
                            <div class="choice-text">${escapeHtml(opt)}</div>
                            <div class="choice-explanation" id="choice-explanation-q${qIndex}-${oIndex}" style="display:none;"></div>
                        </div>
                    </div>
                `;
            }).join("");

            return `
                <div class="question-block" id="block-q-${qIndex}">
                    <div class="q-header-row">
                        <div class="q-text">${escapeHtml(q.question)}</div>
                        <button type="button" class="btn-flag-question" data-qindex="${qIndex}" id="flag-btn-${qIndex}" aria-label="Đánh dấu xem lại câu ${qIndex + 1}" aria-pressed="false">
                            <i data-lucide="flag" aria-hidden="true"></i>
                        </button>
                    </div>
                    <div class="choices-list" role="radiogroup" aria-label="Lựa chọn câu ${qIndex + 1}">
                        ${choicesHtml}
                    </div>
                    <div class="explanation-container" id="explanation-q-${qIndex}" style="display:none;"></div>
                </div>
            `;
        }).join("");
    }

    function renderProgressDots(activeQuestionsFlat) {
        return activeQuestionsFlat.map(({ globalIdx }) => `
            <button type="button" class="progress-dot" data-qindex="${globalIdx}" id="dot-q-${globalIdx}" aria-label="Đi tới câu ${globalIdx + 1}">
                ${globalIdx + 1}
            </button>
        `).join("");
    }

    function updateQuizCountersUI(activeParts, activeQuestionsFlat) {
        const answered = activeQuestionsFlat.filter(x => state.userAnswers[x.globalIdx] !== undefined).length;
        const summaryEl = document.getElementById("quiz-answered-summary");
        if (summaryEl) summaryEl.textContent = `${answered}/${activeQuestionsFlat.length} câu`;

        activeParts.forEach(ap => {
            const counterEl = document.getElementById(`tab-counter-${ap.pIdx}`);
            if (counterEl) {
                let c = 0;
                for (let i = 0; i < ap.count; i++) {
                    if (state.userAnswers[ap.startIndex + i] !== undefined) c++;
                }
                counterEl.textContent = `${c}/${ap.count}`;
            }
        });
    }

    function setupAnswerListeners(activeParts, activeQuestionsFlat) {
        const selectChoice = (option) => {
            if (state.isSubmitted) return;
            const qIndex = parseInt(option.getAttribute("data-qindex"), 10);
            const oIndex = parseInt(option.getAttribute("data-oindex"), 10);

            document.querySelectorAll(`.choice-option[data-qindex="${qIndex}"]`).forEach(el => {
                el.classList.remove("selected");
                el.setAttribute("aria-checked", "false");
            });
            option.classList.add("selected");
            option.setAttribute("aria-checked", "true");
            const radio = option.querySelector('input[type="radio"]');
            if (radio) radio.checked = true;

            state.userAnswers[qIndex] = oIndex;
            document.getElementById(`dot-q-${qIndex}`)?.classList.add("answered");
            updateQuizCountersUI(activeParts, activeQuestionsFlat);
        };

        document.querySelectorAll(".choice-option").forEach(option => {
            option.addEventListener("click", () => selectChoice(option));
            option.addEventListener("keydown", e => {
                if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectChoice(option); }
            });
        });

        document.querySelectorAll(".btn-flag-question").forEach(btn => {
            btn.addEventListener("click", () => {
                if (state.isSubmitted) return;
                const qIndex = parseInt(btn.getAttribute("data-qindex"), 10);
                const flagged = !state.flaggedQuestions[qIndex];
                state.flaggedQuestions[qIndex] = flagged;
                btn.classList.toggle("flagged", flagged);
                btn.setAttribute("aria-pressed", String(flagged));
                document.getElementById(`dot-q-${qIndex}`)?.classList.toggle("flagged", flagged);
            });
        });

        document.querySelectorAll(".progress-dot").forEach(dot => {
            dot.addEventListener("click", () => {
                const qIndex = parseInt(dot.getAttribute("data-qindex"), 10);
                const item = activeQuestionsFlat.find(x => x.globalIdx === qIndex);
                if (item) {
                    if (state.currentCategory === "reading" && state.currentReadingPartIdx !== item.pIdx) state.switchReadingPart(item.pIdx);
                    if (state.currentCategory === "listening" && state.currentListeningPartIdx !== item.pIdx) state.switchListeningPart(item.pIdx);
                }
                const block = document.getElementById(`block-q-${qIndex}`);
                if (block) {
                    document.querySelectorAll(".progress-dot").forEach(el => el.classList.remove("active"));
                    dot.classList.add("active");
                    block.scrollIntoView({ behavior: "smooth", block: "center" });
                }
            });
        });
    }

    function submitQuiz(activeParts, activeQuestionsFlat, isAutoSubmit = false) {
        if (state.isSubmitted) return;

        const total = activeQuestionsFlat.length;
        const answeredCount = activeQuestionsFlat.filter(x => state.userAnswers[x.globalIdx] !== undefined).length;
        if (!isAutoSubmit && answeredCount < total) {
            if (!confirm(`Bạn mới chọn ${answeredCount}/${total} câu. Xác nhận nộp bài ngay?`)) return;
        }

        state.isSubmitted = true;
        stopExamTimer();
        state.examTimer.isFinished = true;
        updateExamTimerUI();

        let score = 0;
        activeQuestionsFlat.forEach(({ q, globalIdx: qIndex }) => {
            const userSel = state.userAnswers[qIndex];
            const ca = (q.correct_answer || "").trim();
            let correctIdx = -1;
            const m = ca.match(/^([A-D])\./i);
            if (m) correctIdx = m[1].toUpperCase().charCodeAt(0) - 65;
            else correctIdx = q.options.findIndex(opt => opt.trim() === ca);

            const isCorrect = userSel === correctIdx;
            if (isCorrect) score++;

            q.options.forEach((_, oIndex) => {
                const card = document.getElementById(`choice-q${qIndex}-${oIndex}`);
                if (!card) return;
                if (oIndex === correctIdx) card.classList.add("correct");
                else if (oIndex === userSel) card.classList.add("incorrect");
            });

            const dot = document.getElementById(`dot-q-${qIndex}`);
            if (dot) {
                dot.classList.remove("answered", "flagged");
                dot.classList.add(isCorrect ? "correct" : "incorrect");
            }
            renderQuestionExplanation(q, qIndex);
        });

        const vstepScore = calcVstepScore10(score, total);
        const band = getVstepBand(vstepScore);

        saveHistoryEntry({
            category: state.currentCategory,
            examId: state.currentExamId,
            partScope: state.currentPartScope,
            correct: score,
            total,
            vstepScore,
            band: band.code,
            timeSpentSec: Math.round((Date.now() - state.examStartedAt) / 1000)
        });

        if (state.mockSession && state.mockSession.active) {
            state.mockSession.results[state.currentCategory] = { correct: score, total, vstepScore };
        }

        const submitWrap = document.getElementById("submit-btns-wrap");
        if (submitWrap) {
            if (state.mockSession && state.mockSession.active) {
                submitWrap.innerHTML = `<button type="button" class="btn-submit-exam" id="btn-next-mock-skill"><i data-lucide="arrow-right" aria-hidden="true"></i> Kỹ năng tiếp theo</button>`;
                document.getElementById("btn-next-mock-skill").onclick = advanceMockStepOrFinish;
            } else {
                submitWrap.innerHTML = `<button type="button" class="btn btn-secondary" id="btn-retry-exam"><i data-lucide="rotate-ccw" aria-hidden="true"></i> Làm lại đề</button>`;
                document.getElementById("btn-retry-exam").onclick = () => loadExam(state.currentCategory, state.currentExamId, state.currentPartScope);
            }
        }

        const questionsPanel = document.getElementById("questions-panel");
        questionsPanel.querySelector(".score-banner-card")?.remove();

        const pct = Math.round((score / Math.max(1, total)) * 100);
        const banner = document.createElement("div");
        banner.className = "score-banner-card";
        banner.innerHTML = `
            <div class="score-info">
                <h4><i data-lucide="award" aria-hidden="true"></i> Kết Quả: ${score}/${total} câu đúng (${pct}%)</h4>
                <p>Điểm quy đổi VSTEP: <strong>${vstepScore}/10</strong> • Xếp loại: <span class="band-badge ${band.cls}">${band.label}</span></p>
                <p class="muted-xs" style="margin-top:4px;">Cuộn xuống từng câu hỏi bên dưới để đọc giải thích chi tiết từng phương án.</p>
            </div>
            <div class="score-circle">
                <span class="score-num">${vstepScore}</span>
                <span class="score-lbl">THANG 10</span>
            </div>
        `;
        questionsPanel.insertBefore(banner, document.getElementById("questions-container"));
        banner.scrollIntoView({ behavior: "smooth", block: "center" });
        lucide.createIcons({ nodes: [questionsPanel] });
        showToast(`Hoàn thành bài thi: ${vstepScore}/10 (${band.label})`, "success");
    }

    function renderQuestionExplanation(q, qIndex) {
        const expContainer = document.getElementById(`explanation-q-${qIndex}`);
        if (!expContainer || !q.explanation) return;

        const cleanOpt = str => (str || "").trim().replace(/^[A-Z](?:\.|\)|\/)?\s+/i, "").replace(/\([^)]*\)/g, "").replace(/[\W_]+/g, "").toLowerCase();

        const extractDetail = (symbol, blockText, isListeningStyle) => {
            let rawText = blockText || "";
            if (isListeningStyle) {
                const lines = rawText.split("\n");
                if (lines.length > 1 && lines[lines.length - 1].trim().length < 100) {
                    lines.pop();
                    rawText = lines.join("\n");
                }
            }
            const paren = rawText.match(/\(([^)]+)\)/);
            const translation = paren ? paren[1].trim() : "";
            let expText = "";
            let matchedSep = null;
            for (const sep of [/→/, /->/, /–/, / - /]) {
                const m = rawText.match(sep);
                if (m) { matchedSep = m; break; }
            }
            expText = matchedSep
                ? rawText.substring(matchedSep.index + matchedSep[0].length).trim()
                : rawText.replace(/\([^)]+\)/g, "").trim();
            expText = expText.replace(/^[✅❌\s\-–→:.,]+/, "").trim();
            return { isRight: symbol === "✅", translation, explanation: expText };
        };

        const parts = q.explanation.split(/(✅|❌)/);
        const optionExplanations = {};
        const generalExplanation = (parts[0] || "").replace(/[✅❌]/g, "");

        if (parts.length > 1) {
            q.options.forEach((opt, oIndex) => {
                const co = cleanOpt(opt);
                if (!co) return;
                let bestIdx = -1;
                for (let i = 1; i < parts.length; i += 2) {
                    const prevL = (parts[i - 1] || "").trim().split("\n");
                    const nextL = (parts[i + 1] || "").trim().split("\n");
                    if (cleanOpt(prevL[prevL.length - 1]) === co || cleanOpt(nextL[0]) === co || cleanOpt(nextL[1]) === co) {
                        bestIdx = i; break;
                    }
                }
                if (bestIdx === -1 && co.length > 3) {
                    for (let i = 1; i < parts.length; i += 2) {
                        const prevL = (parts[i - 1] || "").trim().split("\n");
                        const nextL = (parts[i + 1] || "").trim().split("\n");
                        const ct = cleanOpt(prevL[prevL.length - 1]);
                        const ch = cleanOpt(nextL[0]);
                        const ch2 = cleanOpt(nextL[1]);
                        if ((ct && (ct.includes(co) || co.includes(ct))) || (ch && (ch.includes(co) || co.includes(ch))) || (ch2 && (ch2.includes(co) || co.includes(ch2)))) {
                            bestIdx = i; break;
                        }
                    }
                }
                if (bestIdx !== -1) {
                    const prevL = (parts[bestIdx - 1] || "").trim().split("\n");
                    const ct = cleanOpt(prevL[prevL.length - 1]);
                    const isListeningStyle = ct.length > 0 && (ct.includes(co) || co.includes(ct));
                    optionExplanations[oIndex] = extractDetail(parts[bestIdx], parts[bestIdx + 1], isListeningStyle);
                }
            });
        }

        if (Object.keys(optionExplanations).length > 0) {
            q.options.forEach((_, oIndex) => {
                const optExp = optionExplanations[oIndex];
                const el = document.getElementById(`choice-explanation-q${qIndex}-${oIndex}`);
                if (!el) return;
                if (optExp) {
                    const stCls = optExp.isRight ? "correct" : "incorrect";
                    const stIcon = optExp.isRight ? "check-circle-2" : "x-circle";
                    const stLbl = optExp.isRight ? "Đúng:" : "Sai:";
                    const transHtml = optExp.translation
                        ? `<div class="choice-translation"><span class="lbl-translation">Dịch nghĩa:</span> ${escapeHtml(optExp.translation)}</div>`
                        : "";
                    el.innerHTML = `
                        ${transHtml}
                        <div class="choice-exp-detail">
                            <span class="lbl-status ${stCls}"><i data-lucide="${stIcon}" aria-hidden="true"></i> ${stLbl}</span>
                            <span>${escapeHtml(optExp.explanation)}</span>
                        </div>
                    `;
                    el.style.display = "block";
                } else {
                    el.style.display = "none";
                }
            });

            const cleanGen = generalExplanation.trim().replace(/(Phân tích các lựa chọn|Phân tích lựa chọn|Chi tiết các đáp án):\s*$/i, "").trim();
            if (cleanGen.length > 0) {
                expContainer.style.display = "block";
                expContainer.innerHTML = `
                    <div class="explanation-header"><i data-lucide="help-circle" aria-hidden="true"></i><span>Dẫn chứng & Giải thích câu hỏi</span></div>
                    <div class="explanation-content">${escapeHtml(cleanGen)}</div>
                `;
            }
        } else {
            expContainer.style.display = "block";
            expContainer.innerHTML = `
                <div class="explanation-header"><i data-lucide="help-circle" aria-hidden="true"></i><span>Giải thích chi tiết</span></div>
                <div class="explanation-content">${escapeHtml(q.explanation.replace(/[✅❌]/g, ""))}</div>
            `;
        }
    }

    // =========================================================================
    // 11. SHARED TEXT HELPERS, TOOLTIP, OFFCANVAS & ACCESSIBLE DIALOGS
    // =========================================================================
    function setupHoverTranslationTooltip() {
        const passagePanel = document.getElementById("passage-panel");
        const tooltip = document.getElementById("sentence-tooltip");
        if (!passagePanel || !tooltip) return;

        passagePanel.addEventListener("mouseover", e => {
            if (!state.hoverTransActive) return;
            const target = e.target.closest(".trans-sentence");
            if (!target) return;
            const idx = parseInt(target.getAttribute("data-sentence-idx"), 10);
            const sentences = state.currentTranslationSentences || [];
            const translated = sentences[Math.min(idx, sentences.length - 1)] || "";
            if (!translated) return;

            tooltip.textContent = translated;
            tooltip.style.display = "block";
            const rect = target.getBoundingClientRect();
            const th = tooltip.offsetHeight;
            const tw = tooltip.offsetWidth;
            let top = rect.top + window.scrollY - th - 8;
            if (rect.top - th - 8 < 0) top = rect.bottom + window.scrollY + 8;
            const left = Math.max(tw / 2 + 10, Math.min(rect.left + rect.width / 2 + window.scrollX, window.innerWidth - tw / 2 - 10));
            tooltip.style.left = `${left}px`;
            tooltip.style.top = `${top}px`;
            tooltip.classList.add("active");
        });

        passagePanel.addEventListener("mouseout", e => {
            if (e.target.closest(".trans-sentence")) {
                tooltip.classList.remove("active");
                tooltip.style.display = "none";
            }
        });
    }

    function addWorkspaceTabs(category) {
        const labels = {
            reading: ["book-open", "Bài Đọc", "check-circle-2", "Câu Hỏi"],
            listening: ["headphones", "Nghe Audio", "check-circle-2", "Câu Hỏi"],
            writing: ["file-text", "Đề & Dàn Ý", "pen-tool", "Bài Viết"],
            speaking: ["file-text", "Đề & Gợi Ý", "mic", "Thu Âm"]
        };
        const [lIcon, lText, rIcon, rText] = labels[category] || labels.reading;
        const bar = document.createElement("div");
        bar.className = "workspace-tabs";
        bar.innerHTML = `
            <button type="button" class="workspace-tab-btn active" id="w-tab-left"><i data-lucide="${lIcon}" aria-hidden="true"></i> ${lText}</button>
            <button type="button" class="workspace-tab-btn" id="w-tab-right"><i data-lucide="${rIcon}" aria-hidden="true"></i> ${rText}</button>
        `;
        elements.examWorkspace.prepend(bar);
        elements.examWorkspace.classList.add("show-left");
        elements.examWorkspace.classList.remove("show-right");

        bar.querySelector("#w-tab-left").onclick = () => {
            bar.querySelector("#w-tab-left").classList.add("active");
            bar.querySelector("#w-tab-right").classList.remove("active");
            elements.examWorkspace.classList.add("show-left");
            elements.examWorkspace.classList.remove("show-right");
        };
        bar.querySelector("#w-tab-right").onclick = () => {
            bar.querySelector("#w-tab-right").classList.add("active");
            bar.querySelector("#w-tab-left").classList.remove("active");
            elements.examWorkspace.classList.add("show-right");
            elements.examWorkspace.classList.remove("show-left");
        };
    }

    function formatParagraphs(text) {
        if (!text) return "";
        return text.split("\n").map(p => p.trim()).filter(Boolean).map(p => `<p>${escapeHtml(p)}</p>`).join("");
    }

    function cleanNewlines(text) {
        if (!text) return "";
        const lines = text.replace(/\r/g, "").split("\n").map(l => l.trim()).filter(Boolean);
        if (!lines.length) return "";
        let merged = lines[0];
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i], prev = lines[i - 1];
            const endsWithPunc = /[.!?:"”')]$/.test(prev);
            const startsWithLower = /^[a-z,]/.test(line);
            const isHeading = /^(\([A-Z0-9]\)|Part \d+|Question \d+|Passage \d+|Blood Type|Tính cách)/i.test(line);
            merged += ((!endsWithPunc && !isHeading) || startsWithLower) ? ` ${line}` : `\n${line}`;
        }
        return merged;
    }

    function cleanQuestionText(text) {
        if (!text) return "";
        const stops = ["✍", "🎤", "Trình duyệt của bạn", "🎫", "🧾", "⚠️", "💳", "🚀", "📜", "Bài viết của bạn", "Bài thu âm của bạn", "Bạn còn", "lượt chấm"];
        const out = [];
        for (const line of text.split("\n")) {
            if (stops.some(s => line.trim().includes(s))) break;
            out.push(line);
        }
        return out.join("\n").trim();
    }

    function splitSentences(text) {
        if (!text) return [];
        const raw = text.split(/(?<=[.!?])\s+/);
        const abbrev = /^(Mr|Mrs|Ms|Dr|Prof|St|Co|Corp|Inc|Ltd|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec|vs|eg|ie|U\.S|U\.K|A\.M|P\.M|a\.m|p\.m|vol|approx|dept)$/i;
        const out = [];
        let cur = "";
        for (const chunk of raw) {
            cur = cur ? `${cur} ${chunk}` : chunk;
            const m = cur.match(/(\b\w+)\.[.!?]?$/);
            if (m && abbrev.test(m[1])) continue;
            out.push(cur.trim());
            cur = "";
        }
        if (cur) out.push(cur.trim());
        return out;
    }

    function preparePassageHTML(eng, vie) {
        if (!eng) return "";
        const rawEng = cleanNewlines(eng).replace(/^Bài đọc\s*/i, "").split("\n").map(p => p.trim()).filter(Boolean);
        const rawVie = cleanNewlines(vie || "").replace(/^(Bài dịch|Bản dịch)\s*/i, "").split("\n").map(p => p.trim()).filter(Boolean);
        const vieSentences = [];
        rawVie.forEach(p => vieSentences.push(...splitSentences(p)));
        state.currentTranslationSentences = vieSentences;
        let idx = 0;
        return rawEng.map(p => `<p>${splitSentences(p).map(s => `<span class="trans-sentence" data-sentence-idx="${idx++}">${escapeHtml(s)}</span>`).join(" ")}</p>`).join("");
    }

    function getFirstLetterHint(s) {
        return (s || "").split(/\s+/).map(w => {
            if (w.length <= 1) return w;
            const m = w.match(/^([a-zA-Z0-9])(.*?)(\W*)$/);
            return m ? m[1] + "_".repeat(m[2].length) + m[3] : w;
        }).join(" ");
    }

    function getScrambledWords(s) {
        const words = (s || "").replace(/[.,/#!$%^&*;:{}=\-_`~()?"']/g, "").split(/\s+/).filter(Boolean);
        for (let i = words.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [words[i], words[j]] = [words[j], words[i]];
        }
        return words;
    }

    function getSimilarityScore(s1, s2) {
        s1 = s1.trim().toLowerCase().replace(/\s+/g, " ");
        s2 = s2.trim().toLowerCase().replace(/\s+/g, " ");
        if (s1 === s2) return 1.0;
        if (!s1.length || !s2.length) return 0.0;
        const m = s1.length, n = s2.length;
        const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
        for (let i = 0; i <= m; i++) dp[i][0] = i;
        for (let j = 0; j <= n; j++) dp[0][j] = j;
        for (let i = 1; i <= m; i++) {
            for (let j = 1; j <= n; j++) {
                dp[i][j] = s1[i - 1] === s2[j - 1] ? dp[i - 1][j - 1] : Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + 1);
            }
        }
        return 1.0 - dp[m][n] / Math.max(m, n);
    }

    function diffWords(expected, actual) {
        const expW = expected.trim().split(/\s+/).filter(Boolean);
        const actW = actual.trim().split(/\s+/).filter(Boolean);
        const norm = w => w.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()?"']/g, "");
        const m = expW.length, n = actW.length;
        const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
        for (let i = 1; i <= m; i++) {
            for (let j = 1; j <= n; j++) {
                dp[i][j] = norm(expW[i - 1]) === norm(actW[j - 1]) ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
            }
        }
        let i = m, j = n;
        const res = [];
        while (i > 0 || j > 0) {
            if (i > 0 && j > 0 && norm(expW[i - 1]) === norm(actW[j - 1])) { res.unshift({ word: actW[j - 1], type: "correct" }); i--; j--; }
            else if (j === 0 || (i > 0 && dp[i - 1][j] >= dp[i][j - 1])) { res.unshift({ word: expW[i - 1], type: "missing" }); i--; }
            else { res.unshift({ word: actW[j - 1], type: "inserted" }); j--; }
        }
        return res;
    }

    // Offcanvas & Accessible Native Dialogs
    function openOffcanvas(content, title, triggerEl = null) {
        state.lastDialogTrigger = triggerEl;
        elements.offcanvasBody.innerHTML = content ? formatParagraphs(content) : `<p class="muted-sm">Chưa có dữ liệu cho mục này.</p>`;
        elements.offcanvasTitle.textContent = title;
        elements.offcanvas.classList.add("active");
        elements.offcanvas.setAttribute("aria-hidden", "false");
        setTimeout(() => elements.offcanvasClose?.focus(), 60);
    }

    function closeOffcanvas() {
        elements.offcanvas.classList.remove("active");
        elements.offcanvas.setAttribute("aria-hidden", "true");
        state.lastDialogTrigger?.focus?.();
    }

    elements.offcanvasClose.addEventListener("click", closeOffcanvas);
    elements.offcanvas.addEventListener("click", e => { if (e.target === elements.offcanvas) closeOffcanvas(); });

    function openDialog(dialogEl, triggerEl = null) {
        state.lastDialogTrigger = triggerEl;
        if (typeof dialogEl.showModal === "function") {
            if (!dialogEl.open) dialogEl.showModal();
        } else {
            dialogEl.setAttribute("open", "open");
        }
        lucide.createIcons({ nodes: [dialogEl] });
    }

    function closeDialog(dialogEl) {
        if (typeof dialogEl.close === "function" && dialogEl.open) dialogEl.close();
        else dialogEl.removeAttribute("open");
        state.lastDialogTrigger?.focus?.();
    }

    // =========================================================================
    // 12. SPEAKING RECORDER & DEVICE CHECK DIALOG
    // =========================================================================
    function attachLiveAudioMeter(stream, fillEl, isTestModal = false) {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            const ctx = new AudioCtx();
            const source = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            const arr = new Uint8Array(analyser.frequencyBinCount);
            const tick = () => {
                analyser.getByteFrequencyData(arr);
                const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
                if (fillEl) fillEl.style.width = `${Math.min(100, Math.round((avg / 90) * 100))}%`;
                const id = requestAnimationFrame(tick);
                if (isTestModal) state.testMicFrame = id;
                else state.micAnalyserFrame = id;
            };
            tick();
            if (isTestModal) state.testMicCtx = ctx;
            else state.micAudioCtx = ctx;
        } catch (e) {}
    }

    function cleanupSpeakingAudioMeter() {
        if (state.micAnalyserFrame) { cancelAnimationFrame(state.micAnalyserFrame); state.micAnalyserFrame = null; }
        if (state.micAudioCtx) { state.micAudioCtx.close().catch(() => {}); state.micAudioCtx = null; }
        const liveFill = document.getElementById("speaking-live-level");
        if (liveFill) liveFill.style.width = "0%";
    }

    async function startSpeakingRecording() {
        stopPrepTimer();
        state.audioChunks = [];
        const btnStart = document.getElementById("btn-start-record");
        const btnStop = document.getElementById("btn-stop-record");
        const statusText = document.getElementById("record-status");
        const timerDisplay = document.getElementById("record-timer");
        const micVisualizer = document.getElementById("mic-visualizer");
        const playbackContainer = document.getElementById("playback-container");
        const liveFill = document.getElementById("speaking-live-level");

        playbackContainer.innerHTML = "";
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            attachLiveAudioMeter(stream, liveFill, false);
            state.mediaRecorder = new MediaRecorder(stream);
            state.mediaRecorder.ondataavailable = e => { if (e.data.size > 0) state.audioChunks.push(e.data); };
            state.mediaRecorder.onstop = () => {
                cleanupSpeakingAudioMeter();
                const audioBlob = new Blob(state.audioChunks, { type: "audio/webm" });
                const audioUrl = URL.createObjectURL(audioBlob);
                const pIdx = state.currentSpeakingPartIdx || 0;
                state.speakingRecordings[pIdx] = { audioBlob, audioUrl, recordingSeconds: state.recordingSeconds };
                renderSpeakingPlayback(playbackContainer, audioUrl, pIdx);
                stream.getTracks().forEach(t => t.stop());
            };

            state.mediaRecorder.start();
            btnStart.style.display = "none";
            btnStop.style.display = "inline-flex";
            statusText.textContent = "Đang ghi âm... Hãy trả lời rõ ràng vào Micro";
            statusText.style.color = "var(--color-danger)";
            micVisualizer.classList.add("recording");

            state.recordingSeconds = 0;
            timerDisplay.textContent = "00:00";
            state.recordingTimer = setInterval(() => {
                state.recordingSeconds++;
                timerDisplay.textContent = `${String(Math.floor(state.recordingSeconds / 60)).padStart(2, "0")}:${String(state.recordingSeconds % 60).padStart(2, "0")}`;
            }, 1000);
        } catch (err) {
            showToast("Không thể truy cập Micro! Vui lòng cấp quyền trên trình duyệt.", "warning");
        }
    }

    function stopSpeakingRecording() {
        if (state.mediaRecorder && state.mediaRecorder.state !== "inactive") state.mediaRecorder.stop();
        cleanupSpeakingAudioMeter();
        if (state.recordingTimer) { clearInterval(state.recordingTimer); state.recordingTimer = null; }
        const btnStart = document.getElementById("btn-start-record");
        const btnStop = document.getElementById("btn-stop-record");
        const statusText = document.getElementById("record-status");
        const micVisualizer = document.getElementById("mic-visualizer");
        if (btnStart) btnStart.style.display = "inline-flex";
        if (btnStop) btnStop.style.display = "none";
        if (statusText) { statusText.textContent = "Đã dừng thu âm. Bạn có thể nghe lại bản thu bên dưới."; statusText.style.color = "var(--color-fg)"; }
        micVisualizer?.classList.remove("recording");
    }

    function stopSpeakingRecordingState() {
        if (state.mediaRecorder && state.mediaRecorder.state !== "inactive") state.mediaRecorder.stop();
        cleanupSpeakingAudioMeter();
        if (state.recordingTimer) { clearInterval(state.recordingTimer); state.recordingTimer = null; }
    }

    // Device Check Dialog
    elements.btnOpenDeviceCheck.addEventListener("click", e => openDialog(elements.deviceModal, e.currentTarget));
    elements.btnSidebarDevice.addEventListener("click", e => openDialog(elements.deviceModal, e.currentTarget));
    elements.deviceModalClose.addEventListener("click", () => {
        stopDeviceMicTest();
        window.speechSynthesis?.cancel();
        closeDialog(elements.deviceModal);
    });
    elements.deviceModal.addEventListener("close", () => {
        stopDeviceMicTest();
        window.speechSynthesis?.cancel();
    });

    elements.btnTestSpeaker.addEventListener("click", () => {
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            const ctx = new AudioCtx();
            [523.25, 659.25, 783.99].forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.frequency.value = freq;
                gain.gain.setValueAtTime(0.14, ctx.currentTime + i * 0.18);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.35);
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(ctx.currentTime + i * 0.18);
                osc.stop(ctx.currentTime + i * 0.18 + 0.35);
            });
            if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
                const u = new SpeechSynthesisUtterance("This is the Vietnamese Standardized Test of English Proficiency. Your speaker is working clearly.");
                u.lang = "en-US";
                window.speechSynthesis.speak(u);
            }
            elements.speakerTestStatus.textContent = "Đang phát âm thanh mẫu... Nghe rõ là đạt!";
            elements.speakerTestStatus.style.color = "var(--color-success)";
        } catch (e) {
            elements.speakerTestStatus.textContent = "Không thể phát âm thanh.";
        }
    });

    function stopDeviceMicTest() {
        if (state.testMicRecorder && state.testMicRecorder.state !== "inactive") state.testMicRecorder.stop();
        if (state.testMicFrame) { cancelAnimationFrame(state.testMicFrame); state.testMicFrame = null; }
        if (state.testMicCtx) { state.testMicCtx.close().catch(() => {}); state.testMicCtx = null; }
        if (state.testMicStream) { state.testMicStream.getTracks().forEach(t => t.stop()); state.testMicStream = null; }
        elements.micTestLevel.style.width = "0%";
        elements.btnTestMicStart.style.display = "inline-flex";
        elements.btnTestMicStop.style.display = "none";
    }

    elements.btnTestMicStart.addEventListener("click", async () => {
        elements.micTestPlayback.innerHTML = "";
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            state.testMicStream = stream;
            attachLiveAudioMeter(stream, elements.micTestLevel, true);
            const chunks = [];
            const rec = new MediaRecorder(stream);
            state.testMicRecorder = rec;
            rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
            rec.onstop = () => {
                const url = URL.createObjectURL(new Blob(chunks, { type: "audio/webm" }));
                elements.micTestPlayback.innerHTML = `<audio controls src="${url}"></audio>`;
                elements.micTestStatus.textContent = "Thu thử thành công! Bấm Play để nghe lại.";
                elements.micTestStatus.style.color = "var(--color-success)";
            };
            rec.start();
            elements.btnTestMicStart.style.display = "none";
            elements.btnTestMicStop.style.display = "inline-flex";
            elements.micTestStatus.textContent = "Đang thu thử 5 giây...";
            setTimeout(() => {
                if (state.testMicRecorder === rec && rec.state !== "inactive") stopDeviceMicTest();
            }, 5000);
        } catch (err) {
            elements.micTestStatus.textContent = "Chưa cấp quyền Micro trên trình duyệt!";
            elements.micTestStatus.style.color = "var(--color-danger)";
        }
    });
    elements.btnTestMicStop.addEventListener("click", stopDeviceMicTest);

    function openPatternModal(patternType = "advantages-disadvantages", triggerEl = null) {
        if (!elements.patternModal || !elements.patternModalIframe) return;
        const targetSrc = `static/writing/pattern-trainer.html?type=${encodeURIComponent(patternType)}`;
        if (elements.patternModalIframe.getAttribute("src") !== targetSrc) {
            elements.patternModalIframe.setAttribute("src", targetSrc);
        } else {
            try {
                elements.patternModalIframe.contentWindow?.selectEssayType?.(patternType);
            } catch (e) {}
        }
        elements.patternModalIframe.onload = () => {
            syncIframeTheme(elements.patternModalIframe, document.documentElement.getAttribute("data-theme") || "light");
        };
        openDialog(elements.patternModal, triggerEl);
    }

    elements.patternModalClose?.addEventListener("click", () => closeDialog(elements.patternModal));

    window.VSTEPPortal = {
        escapeHtml,
        showToast,
        getFirstLetterHint,
        diffWords,
        syncIframeTheme,
        openPatternModal,
        getTheme: () => document.documentElement.getAttribute("data-theme") || "light",
        addVocabItem: (term, meaning, example = "") => {
            const cleanTerm = (term || "").trim();
            const cleanMeaning = (meaning || "").trim();
            if (!cleanTerm || !cleanMeaning) return false;
            const list = getVocabList();
            if (list.some(x => x.term.toLowerCase() === cleanTerm.toLowerCase())) {
                showToast(`"${cleanTerm}" đã có trong Sổ tay từ vựng.`, "info");
                return false;
            }
            list.unshift({ term: cleanTerm, meaning: cleanMeaning, example });
            writeJSON(STORAGE_KEYS.VOCAB, list);
            elements.navBadgeVocab.textContent = list.length;
            showToast(`Đã lưu "${cleanTerm}" vào Sổ tay từ vựng!`, "success");
            return true;
        }
    };

    // =========================================================================
    // INIT
    // =========================================================================
    lucide.createIcons();
    loadPortalData().then(handleRoute);
});
