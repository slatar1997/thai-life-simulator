# E2E Testing Infrastructure (`F30` — Thai Life Simulator)

This document defines the opaque-box, requirement-driven End-to-End (E2E) testing infrastructure for **Thai Life Simulator** (`/home/antigravity/thai-life-simulator`). All E2E tests interact strictly with documented user-facing surfaces (hash routes, `data-testid`s, accessible Thai ARIA labels, exported/imported `GameState` JSON, IndexedDB storage, and `package.json` CLI scripts) and **never** import from `src/**`.

---

## 1. Toolchain & Environment

| Component | Version / Path | Notes |
|---|---|---|
| **Test Runner** | `@playwright/test@1.65.1` | Pinned to match `/opt/ms-playwright` `chromium-1255` revision (`1.65.2` does not exist on npm). |
| **TypeScript** | `typescript@5.9.3` | Strict checking via `tests/e2e/tsconfig.e2e.json` (`@types/node@22.20.7`). |
| **Pre-installed Browsers** | `PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright` | Reuses `chromium-1255` without downloading browsers; falls back to `/usr/bin/google-chrome` if needed. |
| **Artifact Output** | `test-results/e2e/` & `playwright-report/` | Explicit project-local output paths; zero `/tmp` files are written. |

### Supported Environment Variables

- `E2E_SERVER_MODE=dev|preview` (default: `dev`)
  - `dev`: Runs `npm run dev -- --host 127.0.0.1 --port <E2E_PORT> --strictPort` at `http://127.0.0.1:4173/`.
  - `preview`: Runs `VITE_BASE_PATH=/thai-life-simulator/ npm run build && npx vite preview --base /thai-life-simulator/ --host 127.0.0.1 --port <E2E_PORT> --strictPort` at `http://127.0.0.1:4173/thai-life-simulator/`.
- `E2E_PORT` (default: `4173`): Local web server port.
- `E2E_BASE_URL`: Overrides target URL (e.g., `https://slatar1997.github.io/thai-life-simulator/` for live GitHub Pages verification).
- `E2E_SKIP_WEBSERVER=1`: Disables Playwright's managed `webServer` (automatically enabled when `E2E_BASE_URL` uses `https://`).
- `E2E_PROJECTS=both`: Registers both `desktop-chromium` (`1440×900`) and `mobile-chromium` (`390×844`). When unset, only the primary project runs so `--list` reports exact `1:1` unique test counts.
- `E2E_VIEWPORT=mobile`: Switches the single primary project to `mobile-chromium` (`390×844`, `isMobile: true`, `hasTouch: true`).
- `E2E_EXECUTABLE_PATH`: Optional browser binary override.

---

## 2. TypeScript & Playwright Configuration

- **`tests/e2e/tsconfig.e2e.json`**: Standalone strict configuration (`strict: true`, `noImplicitAny: true`, `strictNullChecks: true`, `noUnusedLocals: true`, `noUnusedParameters: true`) with `ES2022`, `DOM`, `DOM.Iterable`, and `node` types. Explicitly excludes `../../src/**`, `../../scripts/**`, and `../../dist/**`.
- **`tests/e2e/playwright.e2e.config.ts`**: ESM-safe (`fileURLToPath(import.meta.url)`), `locale: 'th-TH'`, `timezoneId: 'Asia/Bangkok'`, `trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'`, `video: 'off'`.

---

## 3. Opaque-Box Contract

### 3.1 Hash Routes (`HASH_ROUTES` & `ROUTE_SCREEN_TEST_IDS`)
| Route | Screen `data-testid` | Purpose |
|---|---|---|
| `#/` | `screen-home` | Home screen (Continue, New Life, Saves, Achievements, Compendium, Settings) |
| `#/new-life` | `screen-new-life` | Character Creation Studio |
| `#/play` | `screen-play` | Main Life Simulation Dashboard |
| `#/saves` | `screen-saves` | Save Slots, Snapshots & JSON Export/Import |
| `#/achievements` | `screen-achievements` | Achievements, Ribbons & Challenges |
| `#/compendium` | `screen-compendium` | 330 Occupations, Collectibles & Event Compendium |
| `#/settings` | `screen-settings` | Theme, Font Scale, Reduced Motion, Auto-Resolve, AI Mode |
| `#/debug` | `screen-debug` | RNG Seed, Weights & Validator Inspector (zero secrets) |

> **Subpath Navigation Rule**: Always navigate via `gotoRoute(page, HASH_ROUTES.*)` (`new URL(route, baseURL)`), never `page.goto('/#/...')` which strips repository subpaths like `/thai-life-simulator/`.

### 3.2 Canonical `data-testid` Controls
- **Home & Creation**: `btn-new-life`, `btn-continue-life`, `select-game-mode`, `toggle-fantasy-mode`, `toggle-outdoor-mode`, `input-first-name`, `input-last-name`, `select-gender`, `select-birth-province`, `input-life-seed`, `btn-randomize-character`, `btn-start-life`
- **Main Header & Stats**: `header-character-name`, `header-age`, `header-year-be` (`พ.ศ. = CE + 543`), `header-location`, `header-cash-thb`, `stat-health`, `stat-happiness`, `stat-smarts`, `stat-looks`, `stat-stress`, `stat-energy`, `time-points-remaining` (`0–12`)
- **Turn & Timeline**: `btn-age-up` (`เพิ่มอายุ (+1 ปี)`), `life-timeline-log`
- **5 Primary Tabs**: `tab-life`, `tab-career-edu`, `tab-relationships`, `tab-finance-assets`, `tab-activities`
- **Event Modal**: `modal-event`, `event-title`, `event-source-badge`, `event-choice-btn-<index>`, `event-choice-disabled-reason-<index>`
- **Death & Heir Continuation**: `modal-death-summary`, `death-cause`, `estate-net-worth`, `heir-select-btn-<personId>`, `btn-continue-as-heir`, `btn-new-life-from-summary`
- **Persistence & Settings**: `btn-save-slot-<slotId>`, `btn-load-slot-<slotId>`, `btn-delete-slot-<slotId>`, `btn-export-save-json`, `input-import-save-json`, `toggle-theme`, `select-font-scale`, `toggle-reduced-motion`, `toggle-minigame-autoresolve`, `select-ai-mode`

### 3.3 `GameState` Save JSON Contract (`OpaqueGameState`)
Exported/imported JSON contains top-level keys: `meta` (`schemaVersion`, `saveId`, `lifeSeed`, `mode`, `fantasyEnabled`, `outdoorEnabled`, `calendarYearCE`, `subMonth`, `remainingTimePoints`, `generationIndex`, `turnLock`), `protagonistId`, `people`, `households`, `relationships`, `education`, `career`, `finance` (`cashTHB`), `ventures`, `health`, `law`, `world`, `events`, `dynasty`.

### 3.4 CLI Scripts
Standardized `package.json` entry points verified via `cli-runner.ts`:
`build`, `typecheck`, `lint`, `test`, `sim:10k`, `verify:gate`.

---

## 4. Helper & Fixture Modules

### `tests/e2e/helpers/`
- `contracts.ts` — `HASH_ROUTES`, `ROUTE_SCREEN_TEST_IDS`, `VIEWPORTS`, `TEST_IDS`, `OpaqueGameState` types.
- `navigation.ts` — Subpath-safe routing (`resolveHashUrl`, `gotoRoute`, `reloadPreservingSubpath`), tab & semantic sub-panel navigation (`switchPrimaryTab`, `findSemanticControl`, `openSubPanel`), viewport/offline helpers, IndexedDB/storage clear, and `attachRuntimeGuard` (console/pageerror/asset/localhost checks).
- `character-studio.ts` — `configureSettings`, `openCharacterStudio`, `fillCharacterStudio`, `randomizeCharacter`, `startNewLife`.
- `turn-driver.ts` — Thai currency/integer parsing, `readDashboardSnapshot`, event modal readers/choosers, `advanceOneYear`, `advanceToAge`, `advanceUntilDeath`, `continueAsLivingHeir`, `spamClickAgeUp`.
- `save-fixture.ts` — Slot save/load/delete, in-memory download/upload (`exportCurrentSaveJson`, `importSaveJsonString`), `patchCurrentSaveViaExportImport` (live-export → schema-preserving mutate → in-memory import), `SaveMutators`, and `inspectIndexedDbStores`.
- `cli-runner.ts` — `runProjectCliScript`, `auditMandatoryRootDocs`, `auditRepoAndBundleSecurityHygiene`.
- `assertions.ts` — Buddhist Era (`พ.ศ. = CE + 543`), `0–100` stat bounds, `0–12` time points, zero horizontal overflow, readable Thai typography & contrast, deterministic replay match, and `OpaqueGameState` contract assertions.
- `index.ts` — Barrel re-exporting all helper modules.

### `tests/e2e/fixtures/`
- `seed-catalog.ts` — Deterministic `LifeSeed` constants, valid Thai first/last names, GDD occupation IDs (`C01-01`..`C29-13`), and Thai provinces.
- `corrupt-saves.ts` — Malformed JSON, empty object, missing protagonist, negative-cash tampered, `v0` legacy, and `v999999` future schema payloads.

---

## 5. 4-Tier Test Architecture (`F01–F29`)

| Tier | Tag | Minimum Target | Scope |
|---|---|---|---|
| **Tier 1** | `@tier1` | `>= 145` | Isolated happy-path coverage (`>= 5` per feature `F01–F29`) |
| **Tier 2** | `@tier2` | `>= 145` | Boundary, negative, invalid-state & fault-injection (`>= 5` per feature `F01–F29`) |
| **Tier 3** | `@tier3` | `>= 35` | Cross-feature pairwise interaction workflows |
| **Tier 4** | `@tier4` | `>= 15` | Realistic multi-generation, full-career, mobile & subpath offline workloads |

### Verification Commands
```bash
# Typecheck E2E suite
./node_modules/.bin/tsc --noEmit -p tests/e2e/tsconfig.e2e.json

# List tests (1:1 count)
PLAYWRIGHT_BROWSERS_PATH=/opt/ms-playwright ./node_modules/.bin/playwright test --config tests/e2e/playwright.e2e.config.ts --list

# Run against dev server or subpath preview
E2E_SERVER_MODE=dev npm run test:e2e
E2E_SERVER_MODE=preview npm run test:e2e
```
