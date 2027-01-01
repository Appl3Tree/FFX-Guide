# Final Fantasy X HD · Spira Pyrefly 100% Guide — Production QA & Verification Report

## 1. Automated Verification Summary (All Green)

| Gate | Command | Result |
| --- | --- | --- |
| **TypeScript Strict Check** | `npm run typecheck` | **PASS** (`0` errors across app & node tsconfigs) |
| **ESLint** | `npm run lint` | **PASS** (`0` warnings / `0` errors) |
| **Unit Test Suite** | `npm test` | **PASS** (`4/4` suites, `16/16` tests — `storage`, `syncEngine`, `progressAndGate`, `search` 5-catalog lazy loader) |
| **Data & Gate 0 Integrity Audit** | `npm run audit:data` | **PASS** (`209` progress IDs, `26` steps, `26` Primers, `10` Jecht Spheres, `7` Celestials, `8` Aeons, `85` Grid Abilities [`67` Aeon Teach], `44` Statuses, `127` Auto-Abilities [`53` Wpn + `74` Arm], `61` Blitz Techs, `20` Shops, `13` Capture Regions [`102/102` linked], `35` Arena Creations, `8` Dark Aeons, `34` Achievements, `256` Bestiary [`256/256` inline], `200` Items, `0` inline styles, leaf chunks pure) |
| **Chronological Missable & PONR Audit** | `npm run audit:missables` | **PASS** (`10` `PreCutoffGate`s verified, `0` pre-trigger paradoxes, True 100% single-missing-ID invariant enforced across all `13` permanent missables & Dark Aeon roadblocks) |
| **Global Search & Spoiler Audit** | `npm run audit:search` | **PASS** (`1,112` indexed search docs [`339` core + `773` lazy across 5 encyclopedias], `29/29` player queries in top hits, `0` spoiler leaks across `10` protected late-game terms) |
| **Production Build & SPA Fallback** | `npm run build` | **PASS** (`dist/index.html` = `dist/404.html`, Latin-only `@fontsource` subsets, `assetsInlineLimit: 0`) |
| **Post-Build Cold-Load & Emitted CSP Gate** | `node scripts/audit-data.mjs --dist` | **PASS** (`style-src 'self'`, `font-src 'self'`, `0` inline `<script>`/`<style>`, `0 B` modulepreload/static entry imports of `firebase`, `encyclopedia-bestiary`, `encyclopedia-items`, or `encyclopedia-reference`) |
| **Dependency Security Audit** | `npm audit --omit=dev` | **PASS** (`0` production vulnerabilities) |

---

## 2. Production Bundle & Cold-Load Profile

- **Cold-load isolation (`0 B` network verified on first visit):**
  - `firebase-*.js`: `437.21 kB` (`95.12 kB` gzip) — **0 B cold load**
  - `encyclopedia-bestiary-*.js`: `153.10 kB` (`34.24 kB` gzip) — **0 B cold load**
  - `encyclopedia-items-*.js`: `115.52 kB` (`24.68 kB` gzip) — **0 B cold load**
  - `encyclopedia-reference-*.js`: `95.32 kB` (`21.25 kB` gzip) — **0 B cold load**
- **Route-level lazy view chunks:** `WalkthroughView`, `CelestialsAndAeonsView` (`9.55 kB` gz), `PartyAndOverdrivesView` (`6.97 kB` gz), `ArenaAndDarkAeonsView`, `CodexAndShopsView` (`7.71 kB` gz), and `TrophiesAndEditionsView` split cleanly via `React.lazy`.

---

## 3. Real Headless Chromium Interactive & Visual QA (`1440×900`, `768×1024`, `390×844`)

Executed against `vite preview` (`http://127.0.0.1:4173/FFX-Guide/`) using managed headless Chromium (`app: 'chromium'`) and Tern browser verification:

- **Zero runtime & network defects:**
  - `consoleErrors`: `[]` (`0`)
  - `pageErrors`: `[]` (`0`)
  - `failedRequests` (`status >= 400`): `[]` (`0`)
  - `document.querySelectorAll('[style]').length`: `0` on cold load and after full interaction sweep
  - Horizontal overflow (`scrollWidth > clientWidth`): `false` at Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`) in both Zanarkand Pyrefly Night (Dark) and Besaid Lagoon (Light) themes
- **Interactive flow assertions (all `true`):**
  - **Cold-load network isolation:** `coldForbidden: []` (`0` requests for `firebase` or any `encyclopedia-*` chunk on fresh visit)
  - **Password-manager-safe `AuthModal` isolation & focus return:** `shellRef.inert === true` while `document.body.inert === false` (so password-manager popups appended to `<body>` remain clickable), and `Escape` restores focus directly to the header trigger `<button>`
  - **Keyboard focus preservation in `BackupModal`:** Activating `"Clear All Checked Progress..."` moves focus to `"Cancel"`, and activating `"Cancel"` returns focus to `"Clear All Checked Progress..."` (`resetFocusKept: true`)
  - **Validated JSON Backup Import/Export round-trip:** Restored `{ 'step-01': true, 'primer-19': true }` + run notes into `:guest` storage and verified persistence across full page reload (`backupRoundTripOk: true`, `persistedChecked: true`)
  - **Default Spoiler-Safe protection:** Searching `"Yu Yevon"` in `Ctrl+K` with `Spoiler-Safe` ON returned `0` hits (`spoilerHitsSafe: 0`)
  - **Cross-view `Ctrl+K` deep-links verified end-to-end:**
    - `"Customize: Ribbon"` → `Codex & Shops` → `Customize` (`#cust-ribbon` mounted & highlighted)
    - `"SOS Protect"` → `Codex & Shops` → `All 127 HD Auto-Abilities` (`#aa-arm-sos-protect` mounted & highlighted)
    - `"Quick Hit"` → `Celestials & Aeons` → `Sphere Grid` (`#ab-quick-hit` mounted & highlighted)
    - `"Jecht Shot 2"` → `Party, Mix & Primers` → `Blitzball` (`#bt-jecht-shot-2` mounted & highlighted)
  - **Inline Walkthrough enemy dossiers:** Expanding `"Stop Area Enemies & Encounters"` on Stop `#01` lazy-loaded the Bestiary and rendered complete inline HP, AP/Overkill, Gil, Weaknesses, Resistances, Steal, Drop, Bribe, and tactics without leaving the walkthrough (`inlineEnemyHasStats: true`)
  - **Live Platform Crest/Sigil swap:** Toggling `PS / Steam` → `Xbox / Switch` live-swapped Wakka's `World Champion` from `Jupiter Crest & Sigil` to `Mercury Crest & Sigil` (`namingSwapOk: true`)
- **Custom Inline SVG Visual Inspection (Verified Clip-Free & Overlap-Free):**
  - `PyreflySphereCrest.tsx` — crisp orbital pyrefly rings and Besaid sphere core in both Dark & Light themes at desktop and `390px` mobile widths
  - `PilgrimageRoutePonrSchematic.tsx` (`980×430`) — all 3 Act bands and all 10 PONR / Dark Aeon Guard cards inspected; zero text clipping, zero overlap, high-contrast `DARK AEON` / `PONR` / `GATE` badges
  - `SphereGridEndgameSchematic.tsx` (`980×410`) — all 7 power-loop stages and interactive `STANDARD · 860 / 775 EDIT` toggle pill inspected; generous horizontal margins on Stage 3 & Stage 5 subtitles, zero clipping or overlap

---

## 4. Tier 3 GameFAQs Deepening QA (`T3-10`, 2027-01-01)

- **Automated Gates (Post-Final-Edit):** `tsc -b` (0 errors), `eslint .` (0 errors/warnings), `vitest run` (`5` test files, all tests passing including `tests/statMaxAndBribe.test.ts` validating 0-Clear-Sphere vs. Cleared-Grid math and all 24 Bribe rows), `audit:data` (209 progress IDs, 0 inline styles, `statMaxAndBribePlanner.ts` pure leaf verified), `audit:missables` (10 gates, 0 paradoxes), `audit:search` (`1,115` docs, 29 queries, 0 spoiler leaks), `vite build` + `dist/404.html` (`stat-max-bribe-planner` lazy chunk), `audit:data -- --dist` (`0 B` cold load for `stat-max-bribe-planner` + all 3 encyclopedias + `firebase`), and `audit-player-voice.mjs FFX-Guide --check` (`0 copy candidates`).
- **4-Viewport Managed Chromium QA (`1440×900`, `1024×768`, `768×1024`, `390×844` — Dark & Light):**
  - `0 px` horizontal overflow, `0` console errors, `0` uncaught page errors, `0` failed local requests across all 4 viewports in both Zanarkand Pyrefly Night (Dark) and Besaid Lagoon (Light).
  - Verified **fresh-tab cold-chunk deep-link scroll & highlight** (`Arena Captures → Ctrl+K → #bribe-planner` and `Codex → Bestiary → Bribe Efficiency Table →` and `Ctrl+K → #arena-kilika-gil-loop` auto-opening disclosure): target element scrolled directly into viewport (`top < 200px`) with `.ff10-target-highlight` pulsing cleanly, and manual tab switches do not replay stale highlights.
  - Verified 0-Clear-Sphere node budgets (`137/268` Standard Balanced, `155/277` Expert Balanced, `0` new HP/MP spheres), `720/720` Expert BHPL fit, `"Master Tonberry"` search hit in Bribe table, and Bestiary `Ghost` (`9,999 HP`, `249,975 Gil`) & `Mech Leader` (`92,500 Gil`).
