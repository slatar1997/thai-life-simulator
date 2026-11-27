# Changelog

## [0.1.0-m1] — Milestone 1 Foundation Complete (`F01–F07`)
- **Scaffold (`F01`)**: Configured React 19, TypeScript 5.9 (`strict: true`), Vite 6 (`VITE_BASE_PATH`), Tailwind v4 + `@fontsource/noto-sans-thai`, Vitest 5, Playwright 1.65.1, ESLint 10, `src/App.tsx` hash-routed M1 shell, `scripts/run-10k-simulation.ts` stub, and `scripts/verify-release-gate.ts`.
- **Domain Schemas (`F03`)**: Implemented all 36 canonical entity schemas (`Person`..`SaveSnapshot` + `RNGRecord` + `AIGenerationRecord`), 10 companion schemas, `GameStateSchema`, `SimulationModule`, and `CANONICAL_ENTITY_SCHEMAS` in `src/domain/`.
- **8-Stream Seeded PRNG (`F04`)**: Implemented `cyrb128` + `sfc32` deterministic PRNG with 8 isolated streams, idempotent `RNGRecord` replay, and `Sec 65–67` probability/weight/skill-check formulas in `src/rng/`.
- **Core Engine (`F05`, `F06`)**: Implemented 77 Thai provinces (`TH-10`..`TH-96`), Thai identity/pronoun helpers, stats/personality/aptitudes, creation modes + Sandbox isolation, CE/พ.ศ. calendar, 12 sub-months pro-rata engine, 12 `timePoints`, and 6-step `TurnProcessor` with `TurnLock` in `src/engine/core/`.
- **Crash-Safe Persistence (`F07`)**: Implemented `SaveManager` on IndexedDB (`idb`) with 4 stores (`saves`, `snapshots`, `meta_profile`, `ai_cache`), mid-turn lock recovery, Time-Rewind branching, corrupt-save backup fallback, `v0 -> v1` migration, future-version guard, JSON export/import with fork-on-conflict, and atomic cascade `ai_cache` purge in `src/persistence/`.
- **Verification**: All 6 M1 Vitest suites (27 tests), `typecheck`, `lint`, `build`, and subpath `build` passed.

## [0.1.0-m1.s1] — Pre-Code Documentation Baseline
- Initialized Git repository (`main`) and `.gitignore` protecting `.agents/`, `.gemini/`, `upload/`, secrets, build outputs, test artifacts, and archives.
- Generated all 9 mandatory root documentation files (`README.md`, `START_HERE.md`, `PROJECT_STATUS.md`, `IMPLEMENTATION_PLAN.md`, `FEATURE_COVERAGE.md` with 135 sections, `RELEASE_CHECKLIST.md` with 971 atomic rows, `CHANGELOG.md`, `TEST_REPORT.md`, and `DEPLOYMENT_REPORT.md`).
