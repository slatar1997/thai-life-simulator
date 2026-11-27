# START HERE — Session Handoff & Resume Instructions

## Authoritative Specifications
- **Master GDD (v3.0)**: `/home/antigravity/upload/Thai_Life_Simulator_Master_GDD_v3.0.txt` (135 sections, 898 bullets, 330 occupations).
- **Authoritative Build Spec (v2)**: `/home/antigravity/upload/BUILD_INSTRUCTIONS (1).md` (supersedes v1 `BUILD_INSTRUCTIONS.md`).

## Resume Reading Sequence
1. `PROJECT_STATUS.md` — Current milestone, live counts, assumptions, and blockers.
2. `FEATURE_COVERAGE.md` — 135-section coverage matrix (`NOT_STARTED | IN_PROGRESS | IMPLEMENTED | TESTED | BLOCKED`).
3. `RELEASE_CHECKLIST.md` — Exhaustive 971-row atomic checklist (`964` mandatory pre-release + `7` post-deployment).
4. `IMPLEMENTATION_PLAN.md` — 7-milestone roadmap (`M1–M7` + `E2E_Track`).
5. `TEST_REPORT.md` — Exact executed commands, pass/fail counts, and unverified features.

## Non-Negotiable Guardrails
- **Zero Scope Reduction**: Every GDD section `01–135`, all `330` occupations, `>=1,000` ranks, and `>=620` event templates are mandatory.
- **No Premature Deployment**: Never push to a remote repository, create ZIP archives, or publish to GitHub Pages until `npm run verify:gate` exits `0` (`100% GO`).
- **No Fake Results**: Never fabricate test results, mark unimplemented work `TESTED`, or ship secret API keys in client code.
