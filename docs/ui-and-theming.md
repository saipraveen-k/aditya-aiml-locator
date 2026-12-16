# UI Architecture, Visual Identity & Responsive Theming

## 1. Aditya University Design Identity

The platform preserves the signature Aditya University visual system while extending it across five unified Command Center workspaces:

- **Primary Royal Blue:** `#004B87` (`aditya-navy-*` scale) representing institutional authority and executive governance
- **Accent Sun Gold:** `#C59A45` / `#D4AF37` (`aditya-gold` tokens) used for primary action indicators, NAAC accreditation badges, active role borders, and timetable highlights
- **Theme Engine:** Powered by custom `ThemeContext` + Tailwind `class`-based `darkMode`, giving every new and existing component crisp **Light Mode** (`bg-slate-50` / white surfaces) and **Dark Mode** (`#050608` / `#0F1420` navy surfaces) parity without contrast regressions.

---

## 2. Semantic Status Color System (Light & Dark Parity)

### Staff Availability Badges (`STATUS_META` in `src/lib/availability/staffAvailability.ts`)
| Status | Palette | Usage |
|---|---|---|
| `IN_CLASS` | Emerald (`bg-emerald-500/15`, `text-emerald-700 dark:text-emerald-300`) | Active lecture, lab support, or programmer lab session |
| `FREE_HOUR` | Sky Blue (`bg-sky-500/15`, `text-sky-700 dark:text-sky-300`) | Verified free working period (`LOCATION UNKNOWN` displayed cleanly) |
| `BREAK` | Amber (`bg-amber-500/15`, `text-amber-700 dark:text-amber-300`) | Standard `S4` Lunch, `VI-T5` shifted `S5` lunch, or short transition recess |
| `IN_MEETING` | Indigo (`bg-indigo-500/15`, `text-indigo-700 dark:text-indigo-300`) | Recorded departmental or faculty meeting |
| `ON_DUTY` | Purple (`bg-purple-500/15`, `text-purple-700 dark:text-purple-300`) | Recorded university duty or examination squad assignment |
| `SCHEDULE_UNKNOWN` | Neutral Slate (`bg-slate-500/15`) | Missing timetable sheet (`31` staff); visually distinct from Free Hour |
| `OFF_DUTY` | Muted Zinc (`bg-zinc-500/15`) | Outside `09:30–16:30 IST` working hours or Sunday |

### Institutional Telemetry & Feedback
- **Simulated Student Telemetry:** Tagged explicitly with amber/slate `"SIMULATED TELEMETRY"` indicators so ERP/Wi-Fi mock values are never mistaken for live hardware connections.
- **ICP Escalations:** Color-coded urgency chips (`LOW`, `MEDIUM`, `URGENT`) and closed-loop state badges (`OPEN` Rose, `SOLVED / Awaiting Verification` Amber, `VERIFIED` Emerald).

---

## 3. Multi-Device Responsive Architecture

- **Desktop (`lg`+):** Persistent 5-workspace top navigation bar, global quick-search box (jumping straight to matching Student or Staff records), inline Day (`Mon`–`Sat`) and Period (`S1`–`S8` + Live IST) controls, and 12-column split analytical grids.
- **Tablet (`md`):** Responsive 2-column summary grids, compact header controls, and adaptive workspace tabs.
- **Mobile (`sm` / `< 640px`):**
  - Scrollable compact workspace tabs without horizontal page overflow
  - Responsive stacked staff/student KPI cards
  - Horizontally scrollable Monday–Saturday timetable tables (`overflow-x-auto`) inside both `TimetableModal.tsx` and `StaffProfileModal.tsx`
  - Accessible touch targets and modal scroll containers (`max-h-[90vh] overflow-y-auto`)

---

## 4. Custom Micro-Interactions
- **Dynamic Custom Pointer (`CustomCursor.tsx`):** Preserved branded Aditya gold/navy cursor ring and pointer feedback on interactive controls.
- **Live IST Wall Clock:** Header displays synchronized `Asia/Kolkata` time and academic period status, with instant toggle between **LIVE (Auto IST)** and manual **Day/Period Simulation**.
