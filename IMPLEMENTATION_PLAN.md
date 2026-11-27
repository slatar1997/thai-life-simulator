# Implementation Plan — Thai Life Simulator

Mapped to `Thai_Life_Simulator_Master_GDD_v3.0.txt` (`Sec 56` Phases `0–6`, `Sec 89` Phases `A–F`, `Sec 135`) and `PROJECT.md`:

| Milestone | Scope | Features | Owned Directories |
|---|---|---|---|
| **M1** | Pre-code docs (`F02`), Scaffold (`F01`), 36 Domain Schemas (`F03`), 8-Stream PRNG (`F04`), Creation/Stats/Calendar/TurnLoop (`F05–F06`), Crash-Safe IndexedDB (`F07`) | `F01–F07` | Root docs, `src/domain/`, `src/rng/`, `src/engine/core/`, `src/persistence/`, `tests/unit/m1-foundation/` |
| **E2E_Track** | Opaque-box requirement-driven Playwright & CLI E2E suite (Tiers 1–4) | `F30` | `tests/e2e/` |
| **M2** | Hybrid AI/RNG Event Pipeline, 3-Pass Validator, Local ONNX LLM + Fallback, 77 Provinces World & NPCs | `F08–F13` | `src/events/`, `src/ai/`, `src/engine/world/`, `src/data/locations/` |
| **M3** | Family, Thai Education, Skills, Activities, Double-Entry Finance, 3-Layer Health & Living-Heir Dynasty | `F14–F18` | `src/engine/{family,education,finance,health,legacy}/`, `src/data/{education,health,activities,assets}/` |
| **M4** | 330 Occupations (`C01–C29`), >=1,000 Ranks, Labor Market & 10 Special Careers | `F19–F22` | `src/engine/{career,specialCareers}/`, `src/data/careers/` |
| **M5** | Ventures, Law/Prison, 9 Minigames (+ Auto-Resolve), Modes, >=620 Thai EventTemplates & Unified Coordinator | `F23–F27` | `src/engine/{ventures,law,meta,orchestrator}/`, `src/data/{ventures,achievements,events}/` |
| **M6** | Complete Mobile-First & Desktop Thai UI (`#/`..`#/debug`), 10,000-Life Sim & Release Gate Verifier | `F28–F29` | `src/ui/`, `scripts/` |
| **M7** | E2E Tiers 1–4 + Tier 5 Adversarial Hardening, 100% GO Gate & GitHub Pages Live Deployment | `F31–F32` | `.github/workflows/deploy-pages.yml`, final docs |
