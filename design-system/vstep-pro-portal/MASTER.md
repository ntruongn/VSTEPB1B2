# VSTEP Pro Portal — UI/UX Pro Max Design System Master

> **Source of Truth**: Generated & verified with `ui-ux-pro-max` + `design-system` skills.
> **Visual Style**: Bento Box Grid + Soft UI Evolution (Light & Dark Mode Parity, WCAG AA 4.5:1+ contrast).
> **Product Category**: Professional Certification & Language Exam SaaS WebApp (VSTEP B1–B2–C1).

---

## 1. Three-Layer Token Architecture

1. **Primitive Layer**: Raw calibrated color scales (`indigo`, `blue`, `emerald`, `amber`, `rose`, `slate`), 4/8px spacing rhythm, modular type scale, and motion curves.
2. **Semantic Layer**: Theme-aware aliases (`--color-bg`, `--color-surface`, `--color-primary`, `--color-fg`, `--color-fg-muted`, `--color-border`, `--color-ring`, skill semantic accents).
3. **Component Layer**: Scoped tokens (`--sidebar-w`, `--topbar-h`, `--card-radius`, `--btn-height`, `--choice-bg-selected`, `--passage-font-size`).

### Semantic Color Palette (Verified Contrast >= 4.5:1)

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `--color-bg` | `#F4F6FB` | `#0B0F19` | App canvas background |
| `--color-surface` | `#FFFFFF` | `#111827` | Cards, panels, sidebar |
| `--color-surface-muted` | `#EEF2F9` | `#1E293B` | Inputs, subtle pills, secondary blocks |
| `--color-fg` | `#0F172A` | `#F8FAFC` | Primary text (>13:1 contrast) |
| `--color-fg-secondary` | `#334155` | `#CBD5E1` | Body & secondary text (>7:1 contrast) |
| `--color-fg-muted` | `#475569` | `#94A3B8` | Metadata & labels (>=4.6:1 contrast) |
| `--color-primary` | `#4338CA` | `#6366F1` | Brand primary actions & active indicators |
| `--color-on-primary` | `#FFFFFF` | `#FFFFFF` | Text/icons on primary |
| `--color-accent` | `#059669` | `#10B981` | Progress, completion & submit CTAs |
| `--color-warning` | `#B45309` | `#F59E0B` | Flagged questions, timer warnings |
| `--color-danger` | `#DC2626` | `#EF4444` | Errors, critical timer, mic recording |
| `--color-border` | `#DCE3F0` | `#26334D` | Hairline dividers & card borders |
| `--color-ring` | `#4F46E5` | `#818CF8` | Visible keyboard focus ring |

### Typography Pairing (Vietnamese-Optimized Friendly SaaS)

- **Heading Font**: `Plus Jakarta Sans` (600, 700, 800)
- **Body & Exam Passage Font**: `Be Vietnam Pro` (400, 500, 600, 700) — full Vietnamese diacritic legibility
- **Numeric / Timer Font**: `JetBrains Mono` / `tabular-nums`

---

## 2. Mandatory UI/UX Pro Max Quality Rules

- **Zero Emoji Icons**: Never use emojis (`🎧`, `📖`, `✅`, `❌`, `🎉`, `⏰`) as UI icons. Every icon must be a crisp Lucide vector SVG with `aria-hidden="true"` when decorative.
- **Touch Target Minimum**: All interactive controls >= `44x44px` on touch viewports.
- **No Layout-Shifting Hovers**: Elevate via shadow/border/background transitions (`180ms cubic-bezier(0.2, 0, 0, 1)`), never width/height/layout jitter.
- **Keyboard & Dialog Accessibility**: Skip link, visible `:focus-visible` ring, focus-trapped modals with `Escape` close & focus restoration, exam keyboard shortcuts (`A–D`, `Left/Right`, `F`), and `@media (prefers-reduced-motion: reduce)`.
- **Navigation Discipline**: Collapsible left sidebar on desktop + fixed bottom navigation bar (`<= 5` items, iOS safe-area compliant) on mobile; distraction-free full-viewport Exam Room during tests.
