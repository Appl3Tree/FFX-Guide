# Final Fantasy X HD · Spira Pyrefly 100% Guide — 6-Persona Multi-Pass Review & Remediation Log

Independent read-only reviews were executed by `FfxReviewer` (`reviewer` — Passes 1, 2, 3, 5, 6) and `FfxSecurityReviewer` (`security-reviewer` — Pass 4) after Wave 21 integration. Every Critical, High, Medium, and targeted Low finding was remediated and re-verified across `typecheck`, `lint`, `vitest`, `audit:data`, `audit:missables`, `audit:search`, `build`, `audit:data -- --dist`, and `npm audit --omit=dev`.

## Summary Verdict

| Pass | Persona | Critical | High | Medium | Low | Unresolved C/H/M |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| **Pass 1** | Senior Full-Stack Developer | 0 | 1 | 2 | 1 | **0** |
| **Pass 2** | Principal UI/UX Designer | 0 | 0 | 0 | 3 | **0** |
| **Pass 3** | Veteran FFX 100% Completionist & Fact-Checker | 0 | 2 | 2 | 0 | **0** |
| **Pass 4** | Application Security Engineer (`security-reviewer`) | 0 | 0 | 2 | 3 | **0** |
| **Pass 5** | Performance Engineer | 0 | 0 | 2 | 1 | **0** |
| **Pass 6** | QA & Accessibility Engineer | 0 | 0 | 2 | 1 | **0** |
| **Total** | **All 6 Specialist Passes** | **0** | **3** | **10** | **9** | **0** |

---

## Detailed Findings & Remediations

### Pass 1 — Senior Full-Stack Developer
- **`[P1-1]` (High — Resolved):** All 25 `CUSTOMIZE_RECIPES` search documents in `src/lib/search.ts:311-325` routed to `view: 'arena'` instead of `view: 'codex'`, landing on Monster Arena Captures with no scroll/highlight.
  - **Fix:** Updated `view: 'codex'` (`subTab: 'customize'`) in `src/lib/search.ts` and updated `scripts/audit-search.mjs` to assert `view: 'codex'` for `cust-ribbon` and `cust-auto-haste`.
- **`[P1-2]` (Medium — Resolved):** `CodexAndShopsView` Customize deep-links raced `useTargetHighlight` across two effects and stayed stuck in `'all-127'` mode when jumping back to `cust-*` curated recipes; tabbed views passed unconditional `ready: true`.
  - **Fix:** Merged `'all-127'` / `'curated'` mode switching into the single navigation `useEffect` in `CodexAndShopsView.tsx`, gated `targetReady` on `tabMatchesDeepLink` + Customize DOM-list readiness, and applied `(!subTab || activeTab === normalizeSubTab(subTab))` (and `visibleSteps.some(...)` in `WalkthroughView.tsx`) across all tabbed views.
- **`[P1-3]` (Medium — Resolved):** Signed-in users with a residual `:guest` localStorage record experienced a brief Light ↔ Dark theme flash on reload before `onAuthStateChanged` settled.
  - **Fix:** Seeded initial `preferences.theme` from `THEME_MIRROR_KEY` in `src/hooks/useGuideProgress.ts` whenever `ff10Guide.cloudSessionHint.v1 === '1'` or `ff-guides:sso === '1'`.
- **`[P1-4]` (Low — Resolved):** `App.tsx` passed `773` instead of the full `1,112`-entry catalog count to `CommandPalette`.
  - **Fix:** Computed `catalogTotalEntries` from `SEARCH_DOCUMENTS.length + BESTIARY_META.totalEntries + ITEMS_META.totalEntries + 317` (`1,112`) and updated `CommandPalette` indexing text.

### Pass 2 — Principal UI/UX Designer
- **`[P2-1]` (Low — Resolved):** Multi-clause 94-character Cloister `Destruction Sphere` reward strings wrapped awkwardly inside `rounded-full` (`.ff10-pill`) on `390×844` mobile.
  - **Fix:** Replaced `.ff10-pill` with a clean `rounded-md` badge in `WalkthroughView.tsx`.
- **`[P2-2]` (Low — Resolved):** Stage 3 & Stage 5 sublabels in `SphereGridEndgameSchematic.tsx` had tight right-edge clearance under wider OS fallback fonts.
  - **Fix:** Reduced `fontSize` from `10.8` to `10` and tightened `"Keep HP Low (No BHPL)"` → `"Low Max HP (No BHPL)"`.
- **`[P2-3]` (Low — Resolved):** Customize filter buttons sat in one flat unsegmented flex row.
  - **Fix:** Separated Mode, Slot, and Priority controls into distinct labeled `<div role="group" aria-label="...">` rows in `CodexAndShopsView.tsx`.

### Pass 3 — Veteran FFX 100% Completionist & Fact-Checker
- **`[P3-1]` (High — Resolved):** Nine `customizeUse` entries in `src/data/itemsEncyclopedia.ts` had wrong slots or reagent counts (`item-hi-potion` Aeon Cure, `item-x-potion` Armor HP +5% + Aeon Cura, `item-mega-potion` Aeon Curaga, `item-silence-grenade` `x20`, `item-shining-gem` `x16`, `item-silver-hourglass` Aeon Delay Attack `x20`, `item-stamina-tablet` HP Stroll `x2`, `item-twin-stars` Half MP Cost `x20`, `item-mana-sphere` Aeon Focus `x10` / Extract Mana `x20`).
  - **Fix:** Corrected all 9 entries in `src/data/itemsEncyclopedia.ts` to exact parity with `autoAbilities.ts` and `abilitiesAndStatuses.ts`.
- **`[P3-2]` (High — Resolved):** Three `mixHighlight` entries in `src/data/itemsEncyclopedia.ts` listed wrong Rikku Mix outcomes (`item-elixir` `Elixir + Dark Matter` = `Eccentrick`, not `Sunburst`; `item-shadow-gem` `Shadow Gem ×2` = `Nega Burst`, not `Black Hole`; `item-petrify-grenade` `Petrify Grenade ×2` = `Calamity Bomb`, not `Blaster Mine / Chaos Grenade`).
  - **Fix:** Updated all 3 entries with verified Ultimania / `Ceebs` Mix recipes.
- **`[P3-3]` (Medium — Resolved):** `110` remaining Bestiary entries, `63` Item Bribe citations, and `ab-bribe` still displayed unlabeled `20×` HP payouts instead of uniform HD Remaster `25× Max HP` (100% success) payouts.
  - **Fix:** Standardized all `130` bribeable Bestiary entries, all Item Bribe citations, and `ab-bribe` (`abilitiesAndStatuses.ts`) to `25× Max HP` (with `20× = 75%` context).
- **`[P3-4]` (Medium — Resolved):** Six Ronso Rage learners omitted `ronsoRage` in `bestiaryEncyclopedia.ts` (`enemy-grenade`, `enemy-puroboros`, `enemy-demonolith`, `enemy-spirit`, `enemy-ykt-63`, `enemy-ykt-11`), and `enemy-ykt-63` / `enemy-ykt-11` had `gil: 0` / contradictory `Lightning` / Steal-dismantle tactics.
  - **Fix:** Added all 6 `ronsoRage` tags, set `gil: 1300` on `enemy-ykt-63`, and corrected both machina tactics to Fire/Water + Piercing (no Steal-dismantle).

### Pass 4 — Application Security Engineer (`security-reviewer`)
- **`[P4-01]` (Medium — Resolved):** Authenticated edits/imports/notes during pending or failed guest-migration loads persisted to `:guest` (`persistUidRef.current === null`), risking cross-user exposure on shared browsers.
  - **Fix:** Promoted `persistUidRef.current = activeUidRef.current` inside `commitLocalState` whenever `activeUidRef.current !== null && persistUidRef.current === null`.
- **`[P4-02]` (Medium — Resolved):** Synced per-UID `localStorage` cache was not scrubbed on cross-tab / Shared Suite SSO sign-out or account switch, and closing `AuthModal` during async sign-out could allow state resurrection before `onAuthStateChanged(null)`.
  - **Fix:** Snapshotted prior UID sync cleanliness at the top of `handleAuthStateChange` to scrub cleanly synced per-UID cache on cross-tab sign-out/switch, added `signingOutRef` guard in `useGuideProgress.ts` (reset on `signOut` error), and blocked `AuthModal` `onClose` (Escape, backdrop, and close button) while `busy === true`.
- **`[P4-03]` (Low — Resolved):** `replaceState` and `resetProgress` lacked an active-conflict guard (`conflictRef.current !== null`).
  - **Fix:** Rejected `replaceState` and `resetProgress` while `conflictRef.current !== null || signingOutRef.current` and updated `BackupModal.tsx` user feedback.
- **`[P4-04]` (Low — Resolved):** `sendResetEmail` surfaced `auth/user-not-found` on Firebase projects without Email Enumeration Protection enabled.
  - **Fix:** Silenced `auth/user-not-found` as a clean return inside `sendResetEmail` (`src/hooks/useAuth.ts`).
- **`[P4-05]` (Low — Resolved):** Post-build `audit:data -- --dist` did not scan `public/` or verify emitted CSP / zero inline `<script>`/`<style>` tags in `dist/index.html`.
  - **Fix:** Added `public/` scanning and strict emitted CSP + zero inline tag assertions to `scripts/audit-data.mjs`.

### Pass 5 — Performance Engineer
- **`[P5-1]` (Medium — Remediated / Scoped):** Deferred `buildCoreSearchDocuments()` indexing via `ensureCoreIndexed()` in `src/lib/search.ts` so cold-load script evaluation performs zero search indexing work; all 4 heavy chunks (`firebase` 93 KB gz, `encyclopedia-bestiary` 33 KB gz, `encyclopedia-items` 24 KB gz, `encyclopedia-reference` 21 KB gz) stay strictly `0 B` cold load. *(Remaining static core data in `index-*.js` is `121.9 KB` gzip — well within budget; splitting core manifest metadata further is unnecessary complexity.)*
- **`[P5-2]` (Medium — Resolved):** `shouldAutoBootFirebase()` returned `true` when `indexedDB.databases` was unavailable, risking eager `427 KB` Firebase boot for signed-out visitors.
  - **Fix:** Changed fallback return in `src/hooks/useAuth.ts` to `false`.
- **`[P5-3]` (Low — Accepted / Verified):** All 3 new GameFAQs-parity reference files live strictly inside the lazy `encyclopedia-reference` chunk (`0 B` cold load, excluded from `modulePreload`, verified by `audit:data -- --dist`).

### Pass 6 — QA & Accessibility Engineer
- **`[P6-1]` (Medium — Resolved):** Focus dropped to `document.body` when `BackupModal` reset confirmation buttons unmounted, when `WalkthroughView` `"Return to Active Stop"` unmounted, or on cross-view navigation.
  - **Fix:** Added focus refs across `BackupModal` reset confirm/cancel transitions, focused the active stop `<h2>` on Focus Mode jump in `WalkthroughView.tsx`, and focused `#main-content` on cross-view navigation in `App.tsx`.
- **`[P6-2]` (Medium — Resolved):** Misleading `aria-pressed` on 20 navigation `<g role="button">` SVG nodes and the Grid Mode toggle pill.
  - **Fix:** Removed `aria-pressed` from all navigation & mode `<g role="button">` elements in `PilgrimageRoutePonrSchematic.tsx` and `SphereGridEndgameSchematic.tsx` (status is conveyed directly via `aria-label`).
- **`[P6-3]` (Low — Resolved):** `CheckBoxRow` used draft `aria-description` instead of standard `aria-describedby`.
  - **Fix:** Switched to `aria-describedby={`${id}-disabled-reason`}` bound to the rendered error `<p>` in `CheckBoxRow.tsx`, and grouped Customize filter chips in labeled `role="group"` containers.

---

## Tier 3 GameFAQs Deepening Review (`T3-10`, 2027-01-01)

Ran independent `reviewer` (`FFXDeepReview`) and `security-reviewer` (`FFXSecReview`) passes plus cold-load Suspense navigation diagnosis:

- **`FFXSecReview` (Application Security):** **0 security findings (`[]`)** — zero XSS/DOM sinks, zero inline `style=` under strict `style-src 'self'` CSP, `firestore.rules` & 209 canonical `progressIds.ts` keys untouched, pure leaf `stat-max-bribe-planner` chunk strictly `0 B` cold load.
- **Cold-Load Suspense Anchor Race Fix (`skill://diagnose`):** Reproduced cold-chunk jump from Arena Captures → `Ctrl+K` → `#bribe-planner` (`scrollY: 0, hasHighlightClass: false`); moved `useTargetHighlight` directly inside `StatMaxAndBribePanel.tsx`, gated parent highlight off for planner targets, tracked `plannerDeepLink` state cleanly in `ArenaAndDarkAeonsView.tsx` (preventing stale scroll hijack on manual tab switch), and auto-opened `#arena-kilika-gil-loop` on deep-link.
- **`FFXDeepReview` (Full-Stack, Math, Fact-Check & UX/A11y):** Surfaced 1 High, 4 Medium, and 2 Low findings — **all 7 remediated and re-verified**:
  1. **[High]** Implemented `computePresetFarmingPlan()` separating 0-Clear-Sphere `9,999 HP` math (`268`/`277` openable slots, `0` new HP/MP spheres from native `+200 HP` / `+20/+40 MP`, `137`–`169` total new purple spheres) from Cleared-Grid `99,999 HP` BHPL math (`720` nodes, `33` HP nodes for `9,999 HP` cleared reference), and synced `celestialsAndAeons.ts:601`.
  2. **[Medium]** Corrected `threshold-luck-114` (`Dark Sandy` `80 Luck / 100 Evasion` requires `155 Luck` below 230 Acc or `Aim ×5`; `23+` native Acc covers Valefor/Ifrit).
  3. **[Medium]** Rendered `secondaryTargetNote` (exposing `Master Tonberry` repeatable Pendulum Bribe, `Great Malboro`, `Alcyone`, `Epaaj`) + added it to search matching + added `Open Arena Alternative` and Kilika jumpstart Arena links in `StatMaxAndBribePanel.tsx`.
  4. **[Medium]** Replaced nonexistent `border-hairline` with `ff10-divider`, removed duplicate `<details>` top borders, added `ff10-details-chevron` and `shrink-0` to disclosure icons, switched `text-cyan-400` → `text-aqua`, and switched Sphere Grid mode switcher to clean `role="group"` + `aria-pressed`.
  5. **[Medium]** Fixed `partyMixesBlitzball.ts:293` (`all-enemies` Tornado) and synced `enemy-ghost.tactics` (`249,975 Gil`) & `enemy-land-worm.tactics` (`2,000,000 Gil`) to 25× HD Remaster prices.
  6. **[Low]** Qualified `230 Luck` Overdrive critical-hit claims (crit-capable Overdrives like Blitz Ace/Bushido; Wakka's Attack Reels & Aeon Overdrives cannot crit).
  7. **[Low]** Updated Ultima Weapon 99-cap average (`~93.8`), added `Land Worm` Inside Sin PONR warning, cleaned `step-22.title` (`12-Chest Luck`), parenthesized Yojimbo motivation formula, and added `statMaxAndBribePlanner.ts` / `stat-max-bribe-planner` to `scripts/audit-data.mjs` leaf & `--dist` cold-load guards.
