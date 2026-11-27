# Thai Life Simulator — เกมจำลองชีวิตไทย

An original, full-scope, Thai-language single-player life simulation web game built from `Thai_Life_Simulator_Master_GDD_v3.0.txt` (135 sections, 330 occupations, 1,000+ ranks) and `BUILD_INSTRUCTIONS (1).md` (v2). Designed as a static-first client SPA (React 19 + TypeScript + Vite + Tailwind CSS + IndexedDB) with zero mandatory backend, zero BitLife branding/assets, and hash-based navigation compatible with subpath hosting (e.g. GitHub Pages).

> **Disclaimer**: All legal ages, tax brackets, welfare rules, medical conditions, financial returns, and institutions in this simulation are configurable simulated game defaults unless explicitly cited and verified (`Sec 78, Sec 84, Sec 131`).

## Prerequisites
- **Node.js**: `>= 22.0.0`
- **npm**: `>= 10.0.0`

## Setup & Commands
```bash
npm install
npm run dev
npm run build
VITE_BASE_PATH=/thai-life-simulator/ npm run build
npm run preview
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run sim:10k
npm run verify:gate
```

## 7-Layer Architecture
1. `src/domain`: 36 canonical Zod schemas (`Person`..`SaveSnapshot` + `RNGRecord` + `AIGenerationRecord`), `GameState`, `SimulationModule`, and `EffectDescriptor`.
2. `src/rng`: Deterministic 8-stream `SeededRNGEngine` (`character`, `world`, `npc`, `event`, `outcome`, `health`, `finance`, `rare`) with `cyrb128` + `sfc32` and idempotent `RNGRecord` replay.
3. `src/engine`: Pure, zero-DOM simulation modules (`core/`, `world/`, `family/`, `education/`, `finance/`, `health/`, `legacy/`, `career/`, `specialCareers/`, `ventures/`, `law/`, `meta/`, `orchestrator/`).
4. `src/events` & `src/ai`: Hybrid `EventDirector`, `ContextEngine`, `LifeMemory`, 3-pass `EventValidator`, `ActionEffectRegistry`, `ConsequenceEngine`, `EventChainEngine`, local ONNX/Transformers.js provider + optional HTTPS gateway + 4-tier offline fallback.
5. `src/data`: Versioned, `approved`-gated datasets (77 Thai provinces, 330 occupations, 1,000+ ranks, 20+20 gigs, education, health, ventures, >=620 Thai `EventTemplate`s).
6. `src/persistence`: Crash-safe IndexedDB (`saves`, `snapshots`, `meta_profile`, `ai_cache`) with mid-turn lock recovery, Time-Rewind branching, `v0 -> v1` migrations, and JSON export/import.
7. `src/ui`: Mobile-first & desktop Thai UI with light/dark themes, accessibility, minigames + auto-resolve, and Dev Debug Inspector.
