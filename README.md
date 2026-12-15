# Aditya University — AIML Student Presence & Locator Portal

An **Agentic AI Student Presence, Spatial Locator & Intensive Care Proctoring (ICP)** web application built with **Next.js 14**, **React 18**, **TypeScript**, and **Tailwind CSS** for the **Department of Artificial Intelligence & Machine Learning (AIML)** at **Aditya University**.

The portal enables the Head of Department (HOD) and 19 official Faculty Proctors to track real-time scheduled vs. network-detected student presence across **538 student records**, **6 academic sections**, and **91 department staff profiles**, manage attendance interventions, and run closed-loop **Intensive Care Proctoring (ICP)** escalation workflows.

---

## Key Capabilities

- **Role-Based Institutional Access (`ADMIN` & `PROCTOR`)**
  - **HOD / Admin Portal (`ADMIN`)**: Campus-wide visibility across all 538 students, 6 sections (`T1(NS)`–`T6(CA3)`), discrepancy audits, critical detention rosters (`< 60%`), and faculty staff directory.
  - **Faculty Proctor Portal (`PROCTOR`)**: Personalized mentorship dashboard for 19 official faculty proctors with ward-specific attendance health metrics, quick ward selection, and direct communication tools.
- **Zero-Hardware Spatial Locator & Live Timetable Engine (`LOCATOR` Workspace)**
  - Supports roll-number, name, section, and natural-language search queries (e.g., *"Where is 24B11AI005 right now?"*).
  - Automatically resolves the active class period (`P1`–`P7` and `LUNCH`) against official Mon–Sat section timetables, with manual day/period simulation controls.
  - Displays interactive campus building previews (`Bhaskara Bhavan`, `Cotton Bhavan`, `Central Library`, `Ramanujan Bhavan`, `Newton Bhavan`) and simulated Aruba Wi-Fi AP / DHCP / ERP / LMS telemetry.
- **Attendance Analytics & Detention Management**
  - Interactive SVG Donut/Pie attendance breakdowns (`≥ 75%` Good Standing, `65%–74.9%` Condonation Alert, `60%–64.9%` Detention Shortage, `< 60%` Critical Detention).
  - Dedicated **Critical Detention List** modal with batch and per-proctor WhatsApp/SMS alert dispatch.
- **Intensive Care Proctoring (`ICP` Workspace)**
  - Closed-loop academic infraction and mentorship ticketing (`OPEN` → `SOLVED` → `VERIFIED`, with faculty reopen support).
  - Five infraction categories (`RECORD_PENDING`, `IRREGULAR_ATTENDANCE`, `PROJECT_NOT_COMPLETED`, `RASH_BEHAVIOUR`, `OTHER`), urgency levels (`LOW`, `MEDIUM`, `URGENT`), real-time toasts, and `localStorage` persistence.
- **Multi-Channel Faculty & Student Communication + Official Dossier Export**
  - Pre-formatted WhatsApp (`wa.me`), SMS (`sms:`), and Email (`mailto:`) outreach for proctors, teaching faculty, and wards.
  - Print/PDF-ready **Official Academic Dossier** (`DossierModal`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js `14.2.15` (App Router) |
| UI Library | React `18.3.1` |
| Language | TypeScript `5.6.3` (`strict` mode) |
| Styling | Tailwind CSS `3.4.14`, PostCSS, custom light/dark themes |
| Icons & Motion | `lucide-react`, `framer-motion` |
| Utilities | `clsx`, `tailwind-merge` |

---

## Getting Started

### Prerequisites

- **Node.js** `18+` (verified with Node `v22.14.0`)
- **npm** `9+` (verified with npm `10.9.2`)

### Installation

```bash
npm install
```

### Running the Application

Start the development server (configured on port `3002`):

```bash
npm run dev
```

Open [http://localhost:3002](http://localhost:3002) in your browser.

### Other Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Next.js development server on port `3002` |
| `npm run build` | Builds the production bundle |
| `npm run start` | Runs the production server on port `3002` |
| `npm run lint` | Runs `next lint` |

---

## Demo Login Credentials & Quick Profiles

The login screen ([`LoginPage.tsx`](src/components/LoginPage.tsx)) supports selecting **HOD / Admin Portal** or any of the **19 Faculty Proctors**, plus **1-Click Instant Evaluation Logins**:

- **HOD / Admin**: `hod_aiml@aditya.ac.in` (Dr. Kovvuri Naga Bhargavi — full 538-student view)
- **Sample Faculty Proctors**:
  - `venkatakumar.2237@aditya.ac.in` (Dr. Vinnakota Venkata Kumar — 30 wards)
  - `lakshmanakumar.2248@aditya.ac.in` (Dr. K. N. S. Lakshmana Kumar — 30 wards)
  - `rajesh.2347@aditya.ac.in` (Dr. Nekkanti Rajesh — 30 wards)
  - Plus 16 additional official proctors selectable from the login dropdown.

> **Note:** Authentication and telemetry/notification feeds run client-side against curated institutional datasets in `src/data/` for demonstration and evaluation without external backend dependencies.

---

## Project Structure

```text
aditya-aiml-locator/
├── docs/                       # Project documentation
│   ├── architecture.md         # App architecture, state flow & component map
│   ├── features-and-roles.md   # Roles, Locator, ICP workflow & modals
│   ├── data-and-scripts.md     # Data models, dataset stats & scripts/
│   └── ui-and-theming.md       # Tailwind theme, light/dark mode & custom cursor
├── public/                     # Institutional logo and custom cursor PNG assets
├── scripts/                    # Dataset builders, auditors & cursor asset tools
└── src/
    ├── app/                    # Next.js App Router (layout, globals.css, page.tsx)
    ├── components/             # UI components, modals & ICP workspace
    │   └── icp/                # Intensive Care Proctoring sub-components
    ├── context/                # ThemeContext (light/dark persistence)
    └── data/                   # Typed student, timetable, staff, contact & ICP data
```

---

## Documentation

Detailed technical documentation is available in [`docs/`](docs/):

- **[Architecture Overview](docs/architecture.md)** — Application entry point, state management, workspace switching, and modal orchestration.
- **[Features & Role Portals](docs/features-and-roles.md)** — HOD vs. Proctor capabilities, search engine, live period detection, attendance analytics, and the closed-loop ICP workflow.
- **[Data Model & Scripts](docs/data-and-scripts.md)** — TypeScript interfaces, section/proctor/staff dataset breakdown, and `scripts/` build & audit utilities.
- **[UI & Theming Guide](docs/ui-and-theming.md)** — Aditya University color tokens, light/dark mode mechanics, `CustomCursor`, `CampusMapPreview`, and print styling.
