# UI & Theming Guide

The portal implements **Aditya University's** institutional visual identity with full **Light** and **Dark** theme support, custom Tailwind color tokens, an interactive SVG campus map, print styles, and a custom desktop brand cursor.

---

## 1. Tailwind Design Tokens ([`tailwind.config.js`](../tailwind.config.js))

Tailwind is configured with `darkMode: 'class'` and extends the theme under `aditya`:

| Token Group | Values | Usage |
| --- | --- | --- |
| `aditya.gold*` | `gold` (`#C59A45`), `gold-bright` (`#D4AF37`), `gold-light` (`#F3E5AB`), `gold-muted` (`#997328`), `gold-dark` (`#7A5A1B`) | Primary accents, active role badges, borders, scrollbars, selection highlights |
| `aditya.blue*` | `DEFAULT` (`#004B87`), `dark` (`#003B73`), `deep` (`#0F3663`), `navy` (`#0A2540`), `light` (`#EBF3FA`) | Light-mode headings, institutional primary blues |
| `aditya.navy.*` | `950` (`#101114`) through `500` (`#5c6170`) | Dark-mode charcoal/graphite surfaces and card gradients |
| Custom Shadows | `gold-sm`, `gold-md`, `gold-lg`, `blue-sm`, `card-glow` | Elevated cards and active buttons |
| Animations | `pulse-slow` (3s), `spin-slow` (12s) | Live status indicators and decorative motion |

---

## 2. Light & Dark Theme Architecture ([`ThemeContext.tsx`](../src/context/ThemeContext.tsx))

- **Default Theme**: `'light'` (set in both `<html className="light">` in `src/app/layout.tsx` and `ThemeProvider` initial state).
- **Persistence**: Saved to `localStorage` under the key `'aditya-theme'`.
- **DOM Application**: `applyTheme(t)` toggles `'dark'` and `'light'` classes on `document.documentElement`.
- **Light Mode Typography & Contrast ([`globals.css`](../src/app/globals.css))**:
  - Uses a clean `#F8FAFC` background with `#003B73` headings and boosted font weights for legibility on high-DPI displays.
  - Overrides muted slate utilities (`text-slate-400`–`text-slate-700`) under `html.light` to preserve WCAG-friendly contrast.
- **Dark Mode**: Uses a charcoal radial gradient (`#22242b` → `#16171b` → `#101114`) with slate borders and gold accents.
- **Toggle Control**: [`ThemeToggle.tsx`](../src/components/ThemeToggle.tsx) switches between themes from both the login screen and dashboard header.

---

## 3. Custom Brand Cursor ([`CustomCursor.tsx`](../src/components/CustomCursor.tsx))

On desktop devices with fine pointers (`@media (pointer: fine)` and excluding `(pointer: coarse)`):

- [`globals.css`](../src/app/globals.css) sets a fallback PNG cursor (`/aditya-cursor-gold-32.png`) and hides the native pointer over interactive elements (`cursor: none !important`).
- [`CustomCursor.tsx`](../src/components/CustomCursor.tsx) tracks mouse coordinates with `translate3d` and renders `/aditya-cursor-gold.png` (`36×36px`) centered on the cursor hotspot.
- Hovering interactive targets (`button`, `a`, `input`, `select`, `textarea`, `[role="button"]`, `.cursor-pointer`) scales the emblem (`scale-125`) with a pulsing gold halo; clicking scales it down (`scale-90`).

### Public Image Assets (`public/`)

| Asset | Purpose |
| --- | --- |
| `aditya-cursor.png` | Source emblem image used by `scripts/generate-gold-cursor.js` |
| `aditya-cursor-gold.png`, `aditya-cursor-gold-32.png` | Gold-themed cursor and brand emblem assets rendered by `CustomCursor`, `AdityaLogo`, and CSS cursor fallback |

---

## 4. Print & Academic Dossier Styling

[`globals.css`](../src/app/globals.css) includes `@media print` rules that force a white background, black foreground text, restore standard cursor rendering, and hide `<header>`, `<form>`, and `.no-print` elements so [`DossierModal.tsx`](../src/components/DossierModal.tsx) produces clean printable PDF reports via `window.print()`.
