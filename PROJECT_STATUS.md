# Project Status — Thai Life Simulator

- **Current Milestone**: `M1 Complete (F01–F07) — M2, M3, M4 Ready to Start`
- **Release Gate Decision**: `NO-GO`
- **Deployment Status**: `NOT_DEPLOYED`

## Live Coverage & Checklist Counts
- **GDD Sections (`FEATURE_COVERAGE.md`, 135 total)**: `TESTED: 1` (`Sec 47`), `IN_PROGRESS: 29`, `NOT_STARTED: 105`, `IMPLEMENTED: 0`, `BLOCKED: 0`
- **Checklist Rows (`RELEASE_CHECKLIST.md`, 971 total / 964 mandatory pre-release)**: `TESTED: 34`, `IMPLEMENTED: 0`, `IN_PROGRESS: 22`, `NOT_STARTED: 915`, `BLOCKED: 0`, `FAILED: 0`, `N/A: 0`

## Recorded Assumptions & Configurable Defaults
- Internal calendar uses Common Era (`ค.ศ.` / CE); UI formats Buddhist Era (`พ.ศ. = CE + 543`), with base era `2025 CE / พ.ศ. 2568`.
- Annual turn uses `12` monthly sub-periods (`subMonth: 1..12`) and `12` voluntary activity `timePoints` per year (`Sec 132`).
- `E1–E4/S` salary bands, tax brackets, welfare payouts, and legal ages are configurable simulated `RuleSet` defaults (`Sec 78, Sec 93, Sec 131`).

## Current Blockers & Next Tasks
- **Blockers**: `M2–M7` systems, 330-occupation & >=620-event datasets, real local neural LLM verification (`M2`), full Thai UI (`M6`), 10,000-life simulation (`M6`), E2E verification (`M7`), and GitHub repository visibility confirmation (`M7`) remain pending.
- **Next Tasks**: Launch parallel `M2` (`F08–F13`), `M3` (`F14–F18`), and `M4` (`F19–F22`) milestones against the locked `src/domain/**` contracts.
