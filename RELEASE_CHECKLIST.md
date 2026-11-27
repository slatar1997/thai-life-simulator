# Release Checklist — Thai Life Simulator (Master GDD v3.0)

- **Document Version**: `1.0.0-precode`
- **Authoritative Sources**: `/home/antigravity/upload/Thai_Life_Simulator_Master_GDD_v3.0.txt` (Sections `01–135`) + `/home/antigravity/upload/BUILD_INSTRUCTIONS (1).md` (v2)
- **Current Milestone**: `M1 Complete (F01–F07) — M2–M7 Pending`
- **Current Gate Decision**: `NO-GO` (34/964 mandatory pre-release rows TESTED; M2–M7 pending)

## Live Machine-Counted Summary

| Metric | Count |
|---|---:|
| Total Mandatory Pre-Release Rows (`01–135` + `DATA` + `GATE`) | 964 |
| Post-Deployment Rows (`DEPLOY-01..07`, M7 after GO) | 7 |
| **Total Checklist Rows** | **971** |
| `TESTED` | 34 |
| `IMPLEMENTED` | 0 |
| `IN_PROGRESS` | 22 |
| `NOT_STARTED` | 915 |
| `BLOCKED` | 0 |
| `FAILED` | 0 |
| `N/A` | 0 |

## Part 1 — 14 Mandatory Pre-Release Gate Checkboxes (`GATE-01..GATE-14`)

- [ ] **GATE-01**: All 135 GDD sections and their atomic requirements mapped, implemented and tested; no unresolved mandatory items, hidden scope cuts or fake completion.
- [ ] **GATE-02**: Full life loop from birth to death, generational continuation, all core and advanced systems, activities, achievements, challenges and documented modes.
- [ ] **GATE-03**: All 330 occupation IDs (C01-01..C29-13) present and unique with >=1,000 Rank positions, requirements, salary, progression, contracts, events and special career mechanics.
- [ ] **GATE-04**: Required datasets, >=620 event templates, Thai localization, data validation and meaningful choices complete; verify GDD Sec 134 quotas and simulated data labels.
- [ ] **GATE-05**: AI event generation, contextual memory, 3-pass validator, ActionEffectRegistry, NPC simulation, event chains, seeded 8-stream RNG, cooldowns, rarity, replay consistency, save/load and deterministic fallback verified.
- [ ] **GATE-06**: Real AI integration verified end-to-end (local ONNX/Transformers.js model + optional gateway adapter) for context, valid actions, state consistency, privacy and content safety.
- [ ] **GATE-07**: No-API offline fallback tested end-to-end; zero secret API keys in source, client bundles, Vite env vars or repository; timeouts, failed requests, invalid responses and duplicate-effect prevention tested.
- [ ] **GATE-08**: Data integrity and persistence: reload, interrupted turns, old/corrupt saves, v0->v1 migrations, repeat clicks, multiple saves, JSON export/import, Time-Rewind and zero double payments.
- [ ] **GATE-09**: Unit, integration, browser E2E (Tiers 1-4 + Tier 5) and regression tests pass; Sec 134 10,000-life multi-seed simulation passes distribution & invariant thresholds.
- [ ] **GATE-10**: Thai UI, mobile/desktop responsive layout, light/dark themes, keyboard accessibility, readable text, all navigation/buttons and real playable interactions verified (zero placeholders).
- [ ] **GATE-11**: Dependencies installed reproducibly via package-lock.json; typecheck, lint, test suite and production build pass with zero release-blocking errors.
- [ ] **GATE-12**: Production preview works on repository subpath (VITE_BASE_PATH=/thai-life-simulator/), including direct navigation/refresh, static assets, offline gameplay and save/load; zero localhost-only requests.
- [ ] **GATE-13**: Tracked files, Git history, final build and deployment inputs audited for zero secrets, private data, player saves, logs, .agents/ files, unlicensed assets or ZIP archives.
- [ ] **GATE-14**: Every mandatory pre-release item has real passing evidence (100% TESTED, 0 failed/blocked/unverified), with FEATURE_COVERAGE.md, TEST_REPORT.md, PROJECT_STATUS.md and RELEASE_CHECKLIST.md synchronized.

| Section ID | Requirement ID | Requirement | Data/Implementation Paths | Test IDs | Observed Result | Status | Blocker |
|---|---|---|---|---|---|---|---|
| GATE | GATE-01 | All 135 GDD sections and their atomic requirements mapped, implemented and tested; no unresolved mandatory items, hidden scope cuts or fake completion. | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |
| GATE | GATE-02 | Full life loop from birth to death, generational continuation, all core and advanced systems, activities, achievements, challenges and documented modes. | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |
| GATE | GATE-03 | All 330 occupation IDs (C01-01..C29-13) present and unique with >=1,000 Rank positions, requirements, salary, progression, contracts, events and special career mechanics. | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |
| GATE | GATE-04 | Required datasets, >=620 event templates, Thai localization, data validation and meaningful choices complete; verify GDD Sec 134 quotas and simulated data labels. | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |
| GATE | GATE-05 | AI event generation, contextual memory, 3-pass validator, ActionEffectRegistry, NPC simulation, event chains, seeded 8-stream RNG, cooldowns, rarity, replay consistency, save/load and deterministic fallback verified. | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |
| GATE | GATE-06 | Real AI integration verified end-to-end (local ONNX/Transformers.js model + optional gateway adapter) for context, valid actions, state consistency, privacy and content safety. | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |
| GATE | GATE-07 | No-API offline fallback tested end-to-end; zero secret API keys in source, client bundles, Vite env vars or repository; timeouts, failed requests, invalid responses and duplicate-effect prevention tested. | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |
| GATE | GATE-08 | Data integrity and persistence: reload, interrupted turns, old/corrupt saves, v0->v1 migrations, repeat clicks, multiple saves, JSON export/import, Time-Rewind and zero double payments. | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |
| GATE | GATE-09 | Unit, integration, browser E2E (Tiers 1-4 + Tier 5) and regression tests pass; Sec 134 10,000-life multi-seed simulation passes distribution & invariant thresholds. | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |
| GATE | GATE-10 | Thai UI, mobile/desktop responsive layout, light/dark themes, keyboard accessibility, readable text, all navigation/buttons and real playable interactions verified (zero placeholders). | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |
| GATE | GATE-11 | Dependencies installed reproducibly via package-lock.json; typecheck, lint, test suite and production build pass with zero release-blocking errors. | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |
| GATE | GATE-12 | Production preview works on repository subpath (VITE_BASE_PATH=/thai-life-simulator/), including direct navigation/refresh, static assets, offline gameplay and save/load; zero localhost-only requests. | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |
| GATE | GATE-13 | Tracked files, Git history, final build and deployment inputs audited for zero secrets, private data, player saves, logs, .agents/ files, unlicensed assets or ZIP archives. | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |
| GATE | GATE-14 | Every mandatory pre-release item has real passing evidence (100% TESTED, 0 failed/blocked/unverified), with FEATURE_COVERAGE.md, TEST_REPORT.md, PROJECT_STATUS.md and RELEASE_CHECKLIST.md synchronized. | Pending (M1-M7) | Pending | Not yet executed | NOT_STARTED | None |

## Part 2 — Explicit Data, Content Quota & Simulation Target Checks (`DATA-01..DATA-12`)

| Section ID | Requirement ID | Requirement | Data/Implementation Paths | Test IDs | Observed Result | Status | Blocker |
|---|---|---|---|---|---|---|---|
| DATA | DATA-01 | Sec 131: All 36 canonical entity schemas (34 Sec 131 tables + RNGRecord + AIGenerationRecord) & dataset lifecycle status (draft/reviewed/approved/retired). | src/domain/** | domain-schemas.test.ts | All 36 canonical schemas & approved lifecycle helper validated | TESTED | None |
| DATA | DATA-02 | Sec 95-100, 135: All 330 unique occupation IDs (C01-01..C29-13) across 29 groups with complete entry, salary, contract and event attributes. | Pending (M1-M6) | Pending | Not yet executed | NOT_STARTED | None |
| DATA | DATA-03 | Sec 131, 135: >=1,000 concrete Rank progression records across the 330 occupations with directed nextRankIds and promotion gates. | Pending (M1-M6) | Pending | Not yet executed | NOT_STARTED | None |
| DATA | DATA-04 | Sec 101: 20 Part-Time services + 20 Freelance services + separate abstract Illegal Job Board. | Pending (M1-M6) | Pending | Not yet executed | NOT_STARTED | None |
| DATA | DATA-05 | Sec 126, 135: All 77 Thai locations (76 provinces + Bangkok TH-10..TH-96) + foreign countries with cost-of-living, FX, visa and casino legality rules. | Pending (M1-M6) | Pending | Not yet executed | NOT_STARTED | None |
| DATA | DATA-06 | Sec 12, 120: Thai Education programs (Pre-K..PhD, ปวช./ปวส., กศน., >=16 University majors, clubs, กยศ. loans, scholarships). | Pending (M1-M6) | Pending | Not yet executed | NOT_STARTED | None |
| DATA | DATA-07 | Sec 21-22, 125, 135: Physical/Mental HealthCondition, Treatment, 4 healthcare coverage tiers, and Lifespan mortality tables. | Pending (M1-M6) | Pending | Not yet executed | NOT_STARTED | None |
| DATA | DATA-08 | Sec 134: Career group event quota (>=10 non-shared EventTemplates x 29 groups = >=290). | Pending (M1-M6) | Pending | Not yet executed | NOT_STARTED | None |
| DATA | DATA-09 | Sec 134: Special career/venture event quota (>=5 non-shared EventTemplates x 17 modules Sec 103-119 = >=85). | Pending (M1-M6) | Pending | Not yet executed | NOT_STARTED | None |
| DATA | DATA-10 | Sec 134: Age-bracket event quota (>=20 non-shared EventTemplates x 5 brackets 0-2, 3-11, 12-17, 18-59, 60+ = >=100). | Pending (M1-M6) | Pending | Not yet executed | NOT_STARTED | None |
| DATA | DATA-11 | Sec 48, 79, 134: Core system event quota (>=10 non-shared EventTemplates x >=10 core systems = >=100; total approved non-duplicate Thai catalog >=620 with 2-4 choices). | Pending (M1-M6) | Pending | Not yet executed | NOT_STARTED | None |
| DATA | DATA-12 | Sec 88, 134: 10,000-life multi-seed automated simulation (scripts/run-10k-simulation.ts) passing distribution & zero-invariant-violation checks. | Pending (M1-M6) | Pending | Not yet executed | NOT_STARTED | None |

## Part 3 — Exhaustive Atomic GDD Requirements (`Sec 01–135`, `938` Rows)

| Section ID | Requirement ID | Requirement | Data/Implementation Paths | Test IDs | Observed Result | Status | Blocker |
|---|---|---|---|---|---|---|---|
| 01 | GDD-001-01 | [L13] เกมจำลองชีวิตแบบข้อความ ผู้เล่นคนเดียว เล่นตั้งแต่เกิดจนตายหรือสืบทอดชีวิตลูก ไม่มีเงื่อนไขชนะบังคับ | src/engine/core/**, src/App.tsx | m1-integration.test.ts | M1 core engine complete; M6 UI pending | IN_PROGRESS | None |
| 01 | GDD-001-02 | [L14] เน้นเรื่องราวที่เกิดจากการตัดสินใจ ความแตกต่างระหว่างชีวิต และผลกระทบระยะยาว ไม่ใช่เพียงสะสมเงินหรือเพิ่มค่าสถานะ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 01 | GDD-001-03 | [L15] โลกหลักคือประเทศไทย ใช้เงินบาท ภาษาไทย จังหวัด สังคม การศึกษา อาชีพ และวัฒนธรรมไทย มีต่างประเทศเป็นทางเลือก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 01 | GDD-001-04 | [L16] ใช้ชื่อเกม งานศิลป์ ข้อความเหตุการณ์ และเอกลักษณ์ของตนเอง ไม่คัดลอกทรัพย์สินของเกมต้นแบบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 01 | GDD-001-05 | [L17] ขอบเขตฉบับเต็มรวมระบบเสริมทั้งหมดในเอกสารนี้ โดย AI สร้างเหตุการณ์และ RNG แบบผสมเป็นระบบแกนหลัก (ข้อ 61–90) ส่วนลำดับพัฒนาอยู่ข้อ 56 และ 89 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 02 | GDD-002-01 | [L20] เริ่มชีวิตใหม่ สุ่มหรือกำหนดตัวละคร ตรวจสอบครอบครัวและสถานะ เลือกกิจกรรม กดเพิ่มอายุ รับเหตุการณ์ ตัดสินใจ รับผล และบันทึกประวัติ | src/engine/core/characterCreation.ts, TurnProcessor.ts | m1-integration.test.ts | M1 core loop tested; M6 UI pending | IN_PROGRESS | None |
| 02 | GDD-002-02 | [L21] กิจกรรมสมัครใจทำได้ก่อนเพิ่มอายุ ไม่บังคับเปิดทุกเมนูทุกปี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 02 | GDD-002-03 | [L22] เหตุการณ์สำคัญต้องตอบก่อนเพิ่มอายุอีกครั้ง เหตุการณ์ทั่วไปแสดงในบันทึกได้โดยไม่ต้องกดตอบ; Event Director, RNG, AI และ Validator ทำงานร่วมกันตามข้อ 61–75 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 02 | GDD-002-04 | [L23] เมื่อตายให้สรุปชีวิต เปิดชีวิตใหม่ หรือสืบทอดเป็นลูกที่ยังมีชีวิตตามกฎมรดก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 03 | GDD-003-01 | [L26] โหมดสุ่มทั้งหมด โหมดกำหนดชื่อ เพศ สถานที่เกิด และโหมดสถานการณ์พิเศษ | src/engine/core/characterCreation.ts | core-engine.test.ts | All creation modes tested in engine; M6 UI pending | IN_PROGRESS | None |
| 03 | GDD-003-02 | [L27] ข้อมูล: ชื่อ นามสกุล วันเกิด ปีเกิด จังหวัด สัญชาติ อัตลักษณ์ เพศกำเนิดตามความจำเป็นของระบบ รูปลักษณ์ พื้นฐานครอบครัว และความสามารถแฝง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 03 | GDD-003-03 | [L28] สุ่มพ่อแม่หรือผู้ปกครอง พี่น้อง ฐานะ ที่อยู่อาศัย สุขภาพ และความสัมพันธ์เริ่มต้นอย่างสอดคล้องกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 03 | GDD-003-04 | [L29] แยกข้อมูลที่ผู้เล่นเลือกได้จากข้อมูลที่สุ่มเพื่อรักษาความท้าทาย โหมดปรับทุกค่าเป็น sandbox แยกต่างหาก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 03 | GDD-003-05 | [L30] รองรับครอบครัวเลี้ยงเดี่ยว บุญธรรม ผู้ปกครองอื่น และครอบครัวหลากหลาย ไม่ใช้เพศหรือชาติกำเนิดเป็นตัวกำหนดคุณค่าของคน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 04 | GDD-004-01 | [L33] ค่าที่เห็นได้: ความสุข สุขภาพ สติปัญญา รูปลักษณ์ ช่วง 0–100 | src/engine/core/statsAndPersonality.ts | core-engine.test.ts | 4 primary stats & clamping tested; M3/M6 pending | IN_PROGRESS | None |
| 04 | GDD-004-02 | [L34] ค่าเพิ่มเติม: ความเครียด พลังงาน สมรรถภาพ ความประพฤติ ชื่อเสียง ทักษะ และความพึงพอใจในชีวิต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 04 | GDD-004-03 | [L35] ค่าซ่อน: ความโน้มเอียงต่อความเสี่ยง ความอดทน ความสามารถเฉพาะด้าน ความยืดหยุ่นทางอารมณ์ และความชอบส่วนบุคคล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 04 | GDD-004-04 | [L36] ทุกค่ามีขอบเขต ไม่เพิ่มหรือลดจนเกินช่วง ผลกระทบจากกิจกรรมซ้ำลดลงตามจำนวนครั้ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 04 | GDD-004-05 | [L37] สุขภาพต่ำไม่จำเป็นต้องเสียชีวิตทันที แต่เพิ่มความเสี่ยงตามโรค อายุ และเหตุการณ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 05 | GDD-005-01 | [L40] บุคลิกภาพเป็นหลายมิติ เช่น เข้าสังคม รอบคอบ มีวินัย ใจร้อน กล้าเสี่ยง เมตตา และทะเยอทะยาน | src/engine/core/statsAndPersonality.ts | core-engine.test.ts | 7 personality axes & 7 aptitudes tested; M2/M6 pending | IN_PROGRESS | None |
| 05 | GDD-005-02 | [L41] มีทั้งส่วนที่ติดตัวและส่วนที่เปลี่ยนจากประสบการณ์ ไม่ล็อกผู้เล่นให้เลือกได้เพียงแบบเดียว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 05 | GDD-005-03 | [L42] ความถนัดด้านกีฬา ดนตรี ศิลปะ วิชาการ ธุรกิจ การแสดง และเทคโนโลยี ส่งผลต่อความเร็วในการเรียนรู้ ไม่รับประกันความสำเร็จ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 05 | GDD-005-04 | [L43] พฤติกรรมต่อเนื่องสร้างชื่อเสียงและความคาดหวังของ NPC | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 06 | GDD-006-01 | [L46] หน่วยเวลาหลักหนึ่งปี มีปีปฏิทินและอายุจริงของตัวละครทุกคน | src/engine/core/calendar.ts | core-engine.test.ts | 5 brackets, 12 sub-months, CE/BE tested; M2 RuleSets pending | IN_PROGRESS | None |
| 06 | GDD-006-02 | [L47] วัยทารก 0–2 วัยเด็ก 3–11 วัยรุ่น 12–17 วัยผู้ใหญ่ 18–59 วัยสูงอายุ 60 ขึ้นไป เป็นช่วงออกแบบเนื้อหา ไม่ใช่เกณฑ์กฎหมายทั้งหมด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 06 | GDD-006-03 | [L48] เกณฑ์สมัครงาน ใบขับขี่ การสมรส และสิทธิทางกฎหมายต้องกำหนดแยกตามประเทศและปี ไม่ใช้เกณฑ์วัยผู้ใหญ่แทนทุกกฎหมาย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 06 | GDD-006-04 | [L49] กิจกรรมบางชนิดใช้โควตาต่อปี บางชนิดทำได้ซ้ำ บางชนิดมีระยะพัก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 06 | GDD-006-05 | [L50] การตั้งครรภ์ การเรียน การรักษา โทษจำคุก และสัญญางานมีระยะเวลาและวันครบกำหนด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 07 | GDD-007-01 | [L53] ตรวจว่าตัวละครยังมีชีวิตและไม่มีเหตุการณ์ค้าง ล็อกการกดซ้ำ แล้วสร้างรอบปีใหม่ | src/engine/core/TurnProcessor.ts | core-engine.test.ts | TurnLock & 6-step loop tested; M2-M5 modules pending | IN_PROGRESS | None |
| 07 | GDD-007-02 | [L54] เพิ่มอายุผู้เล่นและ NPC ที่เกี่ยวข้อง อัปเดตการเรียน งาน สุขภาพ ครอบครัว และภาระผูกพัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 07 | GDD-007-03 | [L55] ประมวลรายได้ ค่าใช้จ่าย หนี้ ภาษี และผลตอบแทนทรัพย์สินตามช่วงเวลาที่มีสิทธิจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 07 | GDD-007-04 | [L56] ประมวลเหตุการณ์ตามเงื่อนไข หยุดรอเมื่อจำเป็นต้องเลือก แล้วทำผลที่เหลือให้เสร็จเพียงครั้งเดียว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 07 | GDD-007-05 | [L57] ตรวจความตาย การย้ายสถานะ ความสำเร็จ และบันทึกผลแบบครบถ้วนก่อนปลดล็อกรอบถัดไป; ใช้คิวและลำดับประมวลตามข้อ 63 และบันทึกผลสุ่มตามข้อ 64 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 07 | GDD-007-06 | [L58] หากปิดเกมระหว่างเหตุการณ์ ให้กลับมาที่จุดเดิม ไม่รับรายได้ซ้ำและไม่สุ่มผลใหม่โดยอัตโนมัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 08 | GDD-008-01 | [L61] ผังครอบครัวรองรับพ่อแม่ ผู้ปกครอง พี่น้อง คู่สมรส ลูก ปู่ย่าตายาย ญาติ และครอบครัวเลี้ยง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 08 | GDD-008-02 | [L62] สมาชิกมีอายุ สุขภาพ งาน รายได้ ที่อยู่ บุคลิก ความสัมพันธ์ และสถานะมีชีวิตของตนเอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 08 | GDD-008-03 | [L63] กิจกรรม: พูดคุย ใช้เวลา ขอเงิน ให้เงิน ให้ของขวัญ ขอคำแนะนำ ทะเลาะ คืนดี ดูแล และร่วมงานครอบครัว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 08 | GDD-008-04 | [L64] เหตุการณ์: เกิดใหม่ หย่า แต่งงาน ย้ายบ้าน เจ็บป่วย เสียชีวิต มรดก และความขัดแย้ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 08 | GDD-008-05 | [L65] ผู้เยาว์พึ่งพาผู้ปกครองตามฐานะและความสัมพันธ์ ผู้ปกครองอาจปฏิเสธคำขอที่เกินกำลัง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 09 | GDD-009-01 | [L68] ความสัมพันธ์แต่ละคู่มีความสนิท ความไว้วางใจ ความเคารพ ความขัดแย้ง และเวลาที่ติดต่อครั้งล่าสุด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 09 | GDD-009-02 | [L69] เพื่อน เพื่อนสนิท เพื่อนร่วมชั้น ครู เพื่อนร่วมงาน หัวหน้า เพื่อนบ้าน และคู่แข่ง มีบริบทต่างกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 09 | GDD-009-03 | [L70] NPC ตอบรับหรือปฏิเสธตามบุคลิก ความสัมพันธ์ ประวัติ และสถานการณ์ ไม่ใช่ตามความต้องการผู้เล่นเสมอ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 09 | GDD-009-04 | [L71] การละเลยอาจทำให้ห่างเหิน การกระทำผิดซ้ำลดความไว้วางใจ การคืนดีไม่ลบประวัติทันที | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 09 | GDD-009-05 | [L72] รองรับเลิกคบ บล็อก ย้ายออกจากวงสังคม และกลับมาติดต่อใหม่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 10 | GDD-010-01 | [L75] พบคนผ่านโรงเรียน งาน เพื่อน กิจกรรม แอปหาคู่ หรือเหตุการณ์ตามช่วงวัย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 10 | GDD-010-02 | [L76] จีบ นัดเดต ขอเป็นแฟน เลิกกัน คืนดี หมั้น แต่งงาน และหย่า โดยต้องมีความยินยอมของ NPC | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 10 | GDD-010-03 | [L77] ความเข้ากันได้ขึ้นกับบุคลิก เป้าหมายชีวิต ความสัมพันธ์ และสถานการณ์ทางเศรษฐกิจ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 10 | GDD-010-04 | [L78] ค่าใช้จ่ายงานแต่ง ทรัพย์สินก่อนและหลังสมรส ข้อตกลงทรัพย์สิน ค่าเลี้ยงดู และการดูแลลูกเป็นข้อมูลแยก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 10 | GDD-010-05 | [L79] เหตุการณ์รักสามเส้า ความหึงหวง การนอกใจ ความขัดแย้ง และการปรึกษาคู่สัมพันธ์ มีผลตามบริบท | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 10 | GDD-010-06 | [L80] รองรับคู่รักหลากหลายเพศตามกฎหมายของโลกเกมและปีที่เล่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 11 | GDD-011-01 | [L83] ช่องทาง: การตั้งครรภ์โดยสมัครใจ การรักษาภาวะมีบุตรยาก การรับบุตรบุญธรรมตามคุณสมบัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 11 | GDD-011-02 | [L84] มีระยะตั้งครรภ์ ค่าใช้จ่าย สุขภาพ ความเสี่ยง และผลลัพธ์ที่นำเสนออย่างเหมาะสม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 11 | GDD-011-03 | [L85] เด็กได้รับลักษณะบางส่วนจากพันธุกรรมและสิ่งแวดล้อม แต่ไม่กำหนดชะตาตายตัว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 11 | GDD-011-04 | [L86] ตั้งชื่อ เลือกโรงเรียน ดูแลสุขภาพ ให้เงิน สนับสนุนกิจกรรม สอนทักษะ และสร้างความสัมพันธ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 11 | GDD-011-05 | [L87] ลูกเติบโต เรียน ทำงาน ย้ายออก แต่งงาน และมีลูกของตนเองได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 11 | GDD-011-06 | [L88] เมื่อหย่าหรือผู้ปกครองเสียชีวิต ต้องกำหนดผู้ดูแลและค่าใช้จ่ายใหม่ ไม่ให้เด็กหายจากระบบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 12 | GDD-012-01 | [L91] รายละเอียดการศึกษาและการสอบเพิ่มเติมข้อ 120 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 12 | GDD-012-02 | [L92] ก่อนวัยเรียน ประถม มัธยมต้น มัธยมปลาย ปวช. ปวส. ปริญญาตรี โท เอก และการศึกษานอกระบบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 12 | GDD-012-03 | [L93] โรงเรียนรัฐ เอกชน นานาชาติ อาชีวศึกษา มหาวิทยาลัย และการเรียนทางไกล มีค่าใช้จ่ายและเงื่อนไขต่างกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 12 | GDD-012-04 | [L94] การสมัครขึ้นกับอายุ วุฒิ ผลการเรียน คะแนนสอบ และจำนวนที่รับ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 12 | GDD-012-05 | [L95] กิจกรรม: ตั้งใจเรียน อ่านหนังสือ ทำการบ้าน ติว สอบ เข้าชมรม เล่นกีฬา คุยกับครูและเพื่อน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 12 | GDD-012-06 | [L96] ผลการเรียนขึ้นกับความรู้ ความพยายาม การเข้าเรียน สุขภาพ และความเครียด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 12 | GDD-012-07 | [L97] รองรับสอบตก เรียนซ้ำ ย้ายสถานศึกษา พักการเรียน ลาออก กลับมาเรียน ทุน และกู้เพื่อการศึกษา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 12 | GDD-012-08 | [L98] ระบบสอบเข้ามหาวิทยาลัยและคุณสมบัติวิชาชีพเป็นข้อมูลปรับตามยุค ไม่ผูกกับชื่อการสอบเดียวตลอดเกม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 13 | GDD-013-01 | [L101] ทักษะแยกเป็นรายประเภท เช่น ภาษา คอมพิวเตอร์ ดนตรี กีฬา ทำอาหาร การสื่อสาร การขับรถ และการบริหาร | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 13 | GDD-013-02 | [L102] ระดับ 0–100 หรือระดับขั้นที่แสดงผลจากค่าเดียวกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 13 | GDD-013-03 | [L103] ฝึกเอง เรียนกับครู เข้าอบรม แข่งขัน และสอบใบรับรอง มีค่าใช้จ่าย เวลา และข้อกำหนด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 13 | GDD-013-04 | [L104] การฝึกซ้ำให้ผลลดลง ทักษะที่ไม่ใช้เป็นเวลานานอาจลดลงตามประเภท | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 13 | GDD-013-05 | [L105] ทักษะปลดล็อกกิจกรรม งาน การแข่งขัน และตัวเลือกเหตุการณ์ แต่ไม่รับประกันผลสำเร็จ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 14 | GDD-014-01 | [L108] ใช้ฐานข้อมูลอาชีพ ข้อ 91–102 เป็นข้อกำหนดขยายของระบบนี้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 14 | GDD-014-02 | [L109] งานประจำ พาร์ตไทม์ ฟรีแลนซ์ งานรายวัน อาชีพอิสระ ข้าราชการ พนักงานรัฐวิสาหกิจ และว่างงาน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 14 | GDD-014-03 | [L110] ตำแหน่งมีวุฒิ ทักษะ ประสบการณ์ ใบอนุญาต เงินเดือน ชั่วโมงงาน ความเสี่ยง และเส้นทางเลื่อนขั้น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 14 | GDD-014-04 | [L111] สมัครงาน สัมภาษณ์ ต่อรองเงินเดือน ทำงานหนัก ขอขึ้นเงินเดือน ลาพัก ลาออก และเปลี่ยนงาน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 14 | GDD-014-05 | [L112] ผลงานขึ้นกับทักษะ ความพยายาม สุขภาพ ความเครียด และความสัมพันธ์ในที่ทำงาน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 14 | GDD-014-06 | [L113] รองรับทดลองงาน เลื่อนตำแหน่ง ถูกเตือน ถูกเลิกจ้าง เกษียณ และบำนาญตามสิทธิ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 14 | GDD-014-07 | [L114] รายได้เริ่มหรือหยุดตามช่วงการจ้างจริง ไม่จ่ายเงินเดือนเต็มปีซ้ำเมื่อเปลี่ยนงาน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 15 | GDD-015-01 | [L117] ใช้เส้นทางเฉพาะทางข้อ 101, 103–105 และข้อมูลใบอนุญาตตามยุค | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 15 | GDD-015-02 | [L118] แพทย์ พยาบาล ครู วิศวกร ทนาย นักบัญชี นักบิน ตำรวจ ทหาร และอาชีพที่ต้องมีใบอนุญาต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 15 | GDD-015-03 | [L119] ตรวจวุฒิ การสอบ การฝึกงาน และใบอนุญาตก่อนสมัคร | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 15 | GDD-015-04 | [L120] มีเหตุการณ์เฉพาะอาชีพ การประเมินผลงาน การอบรม ความรับผิดชอบ และความเสี่ยงทางวินัย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 15 | GDD-015-05 | [L121] ข้าราชการมีการสอบบรรจุ ระดับตำแหน่ง การโยกย้าย สวัสดิการ และเกษียณตามกฎที่กำหนด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 15 | GDD-015-06 | [L122] ทหารมีการสมัครหรือเหตุการณ์ตามระบบเกณฑ์ของยุค ยศ ภารกิจ และการปลดประจำการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 16 | GDD-016-01 | [L125] รายละเอียดกลไกเฉพาะข้อ 106–112 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 16 | GDD-016-02 | [L126] นักร้อง นักดนตรี นักแสดง นายแบบ นางแบบ นักกีฬา นักเขียน ครีเอเตอร์ เชฟ และนักพัฒนาเกม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 16 | GDD-016-03 | [L127] สมัครออดิชัน ทดลองฝีมือ หาตัวแทน เซ็นสัญญา ฝึกซ้อม ผลิตผลงาน และรับค่าตอบแทน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 16 | GDD-016-04 | [L128] ดนตรี: ซิงเกิล อัลบั้ม คอนเสิร์ต วงดนตรี ยอดขาย และค่าลิขสิทธิ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 16 | GDD-016-05 | [L129] การแสดง: บทบาท โปรเจกต์ เรตติ้ง รางวัล และชื่อเสียง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 16 | GDD-016-06 | [L130] กีฬา: ทีม ลีก ตำแหน่ง ฟอร์ม การฝึก บาดเจ็บ ย้ายทีม และเกษียณ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 16 | GDD-016-07 | [L131] ทุกอาชีพมีความไม่แน่นอนของตลาดและความเสี่ยงสัญญา ไม่สร้างรายได้อัตโนมัติไร้ขีดจำกัด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 17 | GDD-017-01 | [L134] ใช้สมุดบัญชีและสูตรตั้งต้นข้อ 122 และ 132 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 17 | GDD-017-02 | [L135] แยกเงินสด เงินฝาก เงินลงทุน ทรัพย์สิน หนี้ และมูลค่าสุทธิ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 17 | GDD-017-03 | [L136] รายรับ: เงินเดือน ค่าจ้าง โบนัส ธุรกิจ ค่าเช่า ดอกเบี้ย ของขวัญ มรดก และสวัสดิการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 17 | GDD-017-04 | [L137] รายจ่าย: ค่าครองชีพ ที่อยู่อาศัย อาหาร เดินทาง การศึกษา สุขภาพ ภาษี ลูก สัตว์เลี้ยง และหนี้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 17 | GDD-017-05 | [L138] เงินสดติดลบได้เฉพาะวงเงินหรือสถานะหนี้ที่อนุญาต ไม่ใช้เงินที่ไม่มีโดยไม่มีผลตามมา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 17 | GDD-017-06 | [L139] แสดงบัญชีรายปีและรายการสำคัญ ผู้เล่นตรวจที่มาของยอดได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 17 | GDD-017-07 | [L140] เงินโอนระหว่างบัญชีไม่ถือเป็นรายได้ใหม่ มูลค่าสุทธิเท่ากับทรัพย์สินทั้งหมดหักหนี้ทั้งหมด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 18 | GDD-018-01 | [L143] บัญชีออมทรัพย์ ฝากประจำ สินเชื่อส่วนบุคคล สินเชื่อบ้าน รถ และบัตรเครดิต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 18 | GDD-018-02 | [L144] อนุมัติตามรายได้ หนี้ หลักประกัน และประวัติชำระเงิน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 18 | GDD-018-03 | [L145] ดอกเบี้ยคิดจากยอดและระยะเวลา ชำระเงินต้นและดอกเบี้ยแยกกัน มีผิดนัด ปรับโครงสร้าง และยึดทรัพย์ตามกฎเกม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 18 | GDD-018-04 | [L146] ภาษีคำนวณจากรายได้ที่เข้าเกณฑ์ หักลดหย่อนตามข้อมูลยุค ไม่ใช้เปอร์เซ็นต์เดียวกับทุกคน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 18 | GDD-018-05 | [L147] ประกันสุขภาพ ชีวิต รถ และทรัพย์สิน มีเบี้ย ความคุ้มครอง ข้อยกเว้น และการเคลม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 18 | GDD-018-06 | [L148] ระบบล้มละลายเป็นกระบวนการจัดการหนี้ ไม่ใช่ปุ่มล้างหนี้ฟรี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 19 | GDD-019-01 | [L151] การจัดการผู้เช่าและทรัพย์สินเพิ่มเติมข้อ 113 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 19 | GDD-019-02 | [L152] อยู่กับครอบครัว เช่าห้อง เช่าบ้าน ซื้อคอนโด บ้าน ที่ดิน และอาคารพาณิชย์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 19 | GDD-019-03 | [L153] ทรัพย์สินมีทำเล ราคา สภาพ อายุ ค่าบำรุง ภาระหนี้ และเจ้าของ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 19 | GDD-019-04 | [L154] ซื้อ ขาย เช่า ปล่อยเช่า ซ่อมแซม ปรับปรุง และย้ายบ้าน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 19 | GDD-019-05 | [L155] ค่าเช่าขึ้นกับตลาดและผู้เช่า มีห้องว่าง ค้างชำระ และค่าเสียหาย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 19 | GDD-019-06 | [L156] ราคาขึ้นลงตามเศรษฐกิจ ทำเล และสภาพ ไม่เพิ่มทุกปีอย่างแน่นอน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 19 | GDD-019-07 | [L157] บ้านที่มีหนี้ต้องชำระยอดคงเหลือเมื่อขายก่อนคำนวณเงินสุทธิ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 20 | GDD-020-01 | [L160] รถจักรยานยนต์ รถยนต์ รถหรู เรือ เครื่องบิน และของสะสมตามฐานะและสิทธิ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 20 | GDD-020-02 | [L161] ซื้อใหม่หรือมือสอง ขาย ซ่อม ประกัน เติมเชื้อเพลิง และตรวจสภาพ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 20 | GDD-020-03 | [L162] ใบอนุญาตขับขี่และประเภทพาหนะมีเงื่อนไขแยกกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 20 | GDD-020-04 | [L163] อุบัติเหตุขึ้นกับสภาพพาหนะ สุขภาพ พฤติกรรม และเหตุการณ์สุ่ม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 20 | GDD-020-05 | [L164] ของสะสมมีความแท้ สภาพ ความหายาก ราคาตลาด และต้นทุนดูแล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 21 | GDD-021-01 | [L167] สุขภาพรวมและรายการโรคหรืออาการแยกกัน มีระดับความรุนแรง ระยะเวลา และสถานะรักษา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 21 | GDD-021-02 | [L168] โรคเฉียบพลัน เรื้อรัง อุบัติเหตุ ความพิการ ภูมิแพ้ และการเปลี่ยนแปลงตามวัย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 21 | GDD-021-03 | [L169] ตรวจสุขภาพ พบแพทย์ รับการรักษา ผ่าตัด พักฟื้น ออกกำลังกาย และปรับพฤติกรรม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 21 | GDD-021-04 | [L170] ระบบสิทธิรักษาและค่าใช้จ่ายต่างกันตามประเทศ อาชีพ และประกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 21 | GDD-021-05 | [L171] การรักษามีโอกาสสำเร็จ ผลข้างเคียง หรือกลับเป็นซ้ำตามข้อมูลสมมติที่เหมาะสม ไม่ใช่คำแนะนำทางการแพทย์จริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 22 | GDD-022-01 | [L174] ความเครียด ความสุข และภาวะสุขภาพจิตเป็นคนละข้อมูล ไม่เหมารวมว่าความสุขต่ำคือโรค | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 22 | GDD-022-02 | [L175] ปัจจัย: งาน การเรียน หนี้ ความสัมพันธ์ การสูญเสีย การพักผ่อน และเหตุการณ์ชีวิต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 22 | GDD-022-03 | [L176] พักผ่อน ปรึกษาผู้เชี่ยวชาญ ขอความช่วยเหลือ ทำกิจกรรม และเข้ารับการรักษา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 22 | GDD-022-04 | [L177] พฤติกรรมเสี่ยงหรือการเสพติดอาจสร้างภาระเงิน สุขภาพ และความสัมพันธ์ มีการฟื้นฟูและกลับเป็นซ้ำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 22 | GDD-022-05 | [L178] เนื้อหาละเอียดอ่อนมีคำเตือนและตัวเลือกข้ามรายละเอียด ไม่ให้รางวัลจากการทำร้ายตนเอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 23 | GDD-023-01 | [L181] รายการกิจกรรมตามช่วงวัยและเมนูข้อ 123–124 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 23 | GDD-023-02 | [L182] อ่านหนังสือ ดูหนัง เล่นเกม ออกกำลังกาย ทำอาหาร ทำสวน เดินทาง ช้อปปิ้ง ทำบุญ และอาสาสมัคร | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 23 | GDD-023-03 | [L183] กิจกรรมมีเงื่อนไขอายุ เงิน สุขภาพ สถานที่ และโควตาเวลา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 23 | GDD-023-04 | [L184] ผลลัพธ์อาจเพิ่มทักษะ ความสุข ความสัมพันธ์ หรือลดความเครียด พร้อมความเสี่ยงตามประเภท | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 23 | GDD-023-05 | [L185] กิจกรรมซ้ำใช้ผลตอบแทนลดลงเพื่อไม่ให้กดปุ่มเดียวเพิ่มทุกค่าเต็มได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 23 | GDD-023-06 | [L186] วันสงกรานต์ ลอยกระทง ปีใหม่ งานวัด และเทศกาลท้องถิ่นใช้เป็นบริบทเหตุการณ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 24 | GDD-024-01 | [L189] รับเลี้ยงหรือซื้อสัตว์ที่อนุญาต มีสายพันธุ์ อายุ สุขภาพ ความเชื่อง และความผูกพัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 24 | GDD-024-02 | [L190] ให้อาหาร เล่น พาเดิน ฝึก พาไปหาสัตวแพทย์ และดูแลเมื่อเจ็บป่วย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 24 | GDD-024-03 | [L191] ค่าอาหาร รักษา และพื้นที่อยู่อาศัยเป็นภาระประจำปี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 24 | GDD-024-04 | [L192] สัตว์อาจหนี หาย ป่วย มีลูก หรือเสียชีวิตตามวัยและการดูแล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 24 | GDD-024-05 | [L193] รองรับหาบ้านใหม่และข้อจำกัดจำนวนสัตว์ ไม่ให้สัตว์เป็นเพียงไอเทมในคลัง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 25 | GDD-025-01 | [L196] ชื่อเสียงแยกจากความนิยมและภาพลักษณ์ มีระดับท้องถิ่น ประเทศ และนานาชาติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 25 | GDD-025-02 | [L197] สร้างบัญชี โพสต์เนื้อหา ไลฟ์ รับผู้ติดตาม สปอนเซอร์ และรายได้ตามเงื่อนไข | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 25 | GDD-025-03 | [L198] คุณภาพเนื้อหา ความสม่ำเสมอ กระแส และชื่อเสียงส่งผลต่อการเติบโต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 25 | GDD-025-04 | [L199] มีข่าวลือ ดราม่า ข่าวดี ข่าวเสีย การขอโทษ และการฟื้นฟูภาพลักษณ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 25 | GDD-025-05 | [L200] รายได้จากสื่อขึ้นกับยอดเข้าถึงและสัญญา ไม่ใช่จำนวนผู้ติดตามเพียงอย่างเดียว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 25 | GDD-025-06 | [L201] ชื่อเสียงลดลงเมื่อห่างวงการ และส่งผลต่อความเป็นส่วนตัวหรือโอกาสทางอาชีพ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 26 | GDD-026-01 | [L204] กลไกกิจการเฉพาะข้อ 113–119 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 26 | GDD-026-02 | [L205] เริ่มธุรกิจ ซื้อกิจการ หรือรับช่วงต่อ เลือกประเภท เช่น ร้านอาหาร ร้านค้า เกษตร บริการ เทคโนโลยี และโรงงาน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 26 | GDD-026-03 | [L206] เงินลงทุน สินค้า ต้นทุน ราคา ความต้องการ คู่แข่ง ทำเล พนักงาน เงินเดือน ภาษี และเงินสดกิจการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 26 | GDD-026-04 | [L207] ตัดสินใจผลิต ตั้งราคา จ้างงาน ขยายสาขา ทำการตลาด ลดต้นทุน และปรับสินค้า | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 26 | GDD-026-05 | [L208] ยอดขายขึ้นกับความต้องการ ราคา คุณภาพ กำลังผลิต และการแข่งขัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 26 | GDD-026-06 | [L209] แยกบัญชีบริษัทกับส่วนตัว เงินเดือนเจ้าของ เงินปันผล และเงินลงทุนต้องมีรายการโอนชัดเจน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 26 | GDD-026-07 | [L210] รองรับขาดทุน หนี้บริษัท ปิดกิจการ ขายกิจการ สืบทอด และล้มละลาย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 27 | GDD-027-01 | [L213] หุ้น กองทุน ตราสารหนี้ เงินฝาก ทองคำ สินทรัพย์ดิจิทัล และอสังหาริมทรัพย์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 27 | GDD-027-02 | [L214] ซื้อ ขาย ถือครอง ดูต้นทุน กำไรขาดทุน เงินปันผล และค่าธรรมเนียม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 27 | GDD-027-03 | [L215] ตลาดมีภาวะเติบโต ถดถอย ผันผวน และเหตุการณ์เฉพาะสินทรัพย์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 27 | GDD-027-04 | [L216] ข้อมูลข่าวเป็นสัญญาณไม่ใช่คำทำนายแน่นอน ผลตอบแทนอาจติดลบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 27 | GDD-027-05 | [L217] มูลค่าที่เพิ่มขึ้นยังไม่เป็นเงินสดจนกว่าจะขายหรือได้รับเงินปันผล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 27 | GDD-027-06 | [L218] ห้ามซื้อเกินกำลังโดยไม่มีระบบสินเชื่อที่รองรับ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 28 | GDD-028-01 | [L221] ลอตเตอรี่และกิจกรรมเสี่ยงโชคสมมติตามกฎหมายของสถานที่และยุค | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 28 | GDD-028-02 | [L222] กำหนดเงินเดิมพัน ผลตอบแทน โอกาสเสีย และข้อจำกัดอายุ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 28 | GDD-028-03 | [L223] ไม่มีสูตรรับประกันกำไรหรือการเชื่อมเงินจริง ระบบนี้ใช้เงินในเกมเท่านั้น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 28 | GDD-028-04 | [L224] การเล่นต่อเนื่องอาจสร้างหนี้ ความเครียด และผลต่อความสัมพันธ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 29 | GDD-029-01 | [L227] กฎหมายแยกตามประเทศ ปี อายุ และประเภทความผิด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 29 | GDD-029-02 | [L228] ตัวเลือกความผิดนำเสนอระดับนามธรรม เช่น ลักทรัพย์ ฉ้อโกง ทำร้ายร่างกาย และความผิดทางการเงิน ไม่สอนวิธีทำจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 29 | GDD-029-03 | [L229] ผลลัพธ์ขึ้นกับพยานหลักฐาน ความรุนแรง ประวัติ และการดำเนินคดี ไม่ใช้เงินซื้อผลสำเร็จแน่นอน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 29 | GDD-029-04 | [L230] สถานะคดี: ถูกกล่าวหา สอบสวน ฟ้อง พิจารณา พ้นผิด หรือมีคำพิพากษา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 29 | GDD-029-05 | [L231] มีทนาย ค่าปรับ ชดใช้ โทษจำคุก คุมประพฤติ และประวัติอาชญากรรม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 29 | GDD-029-06 | [L232] ผู้บริสุทธิ์อาจถูกกล่าวหาได้ แต่การกล่าวหาไม่เท่ากับความผิด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 29 | GDD-029-07 | [L233] ผลต่อการสมัครงาน ใบอนุญาต ชื่อเสียง และครอบครัวตามประเภทคดี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 30 | GDD-030-01 | [L236] จำลองระยะโทษ สถานะผู้ต้องขัง สุขภาพ ความสัมพันธ์ และพฤติกรรม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 30 | GDD-030-02 | [L237] กิจกรรม: ทำงาน ฝึกอาชีพ อ่านหนังสือ ติดต่อครอบครัว และเข้าร่วมฟื้นฟู | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 30 | GDD-030-03 | [L238] เหตุการณ์ความขัดแย้ง การตรวจเยี่ยม การลดโทษ และการพิจารณาปล่อยตัวตามเงื่อนไข | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 30 | GDD-030-04 | [L239] ตัวเลือกหลบหนีหากมีให้เป็นการสุ่มผลเชิงนามธรรม ไม่มีขั้นตอนปฏิบัติจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 30 | GDD-030-05 | [L240] เมื่อพ้นโทษให้คืนสิทธิที่เกี่ยวข้องและคงประวัติไว้ตามกฎ ไม่รีเซ็ตชีวิตทั้งหมด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 31 | GDD-031-01 | [L243] เส้นทางเสริมเชิงเรื่องราว: ถูกชักชวน เข้าร่วม เลื่อนสถานะ ถอนตัว และผลทางกฎหมาย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 31 | GDD-031-02 | [L244] ความไว้วางใจภายในกลุ่ม ความเสี่ยง ความขัดแย้ง และแรงกดดันเป็นค่าจำลอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 31 | GDD-031-03 | [L245] ไม่ให้รายละเอียดเชิงปฏิบัติในการก่ออาชญากรรม หลบเลี่ยงตำรวจ หรือฟอกเงิน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 31 | GDD-031-04 | [L246] การถอนตัวอาจมีผลทางสังคมและกฎหมาย ไม่รับประกันว่าลบความผิดเดิม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 32 | GDD-032-01 | [L249] เส้นทางท้องถิ่นและระดับชาติ มีคุณสมบัติสมัคร ประวัติ นโยบาย งบหาเสียง และคะแนนนิยม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 32 | GDD-032-02 | [L250] สมัครรับเลือกตั้ง พบประชาชน อภิปราย จัดการทีม และตัดสินใจเชิงนโยบาย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 32 | GDD-032-03 | [L251] ผลเลือกตั้งขึ้นกับคะแนนนิยม คู่แข่ง ผลงาน และเหตุการณ์โลก ไม่รับประกันด้วยเงินหาเสียง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 32 | GDD-032-04 | [L252] เมื่อได้รับตำแหน่งมีวาระ งบประมาณ ความพึงพอใจประชาชน และการตรวจสอบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 32 | GDD-032-05 | [L253] รองรับแพ้เลือกตั้ง ลาออก หมดวาระ และถูกดำเนินคดี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 32 | GDD-032-06 | [L254] ใช้พรรคและบุคคลสมมติ ไม่จำลองข้อกล่าวหาต่อบุคคลจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 33 | GDD-033-01 | [L257] เที่ยวในประเทศ ต่างประเทศ ย้ายจังหวัด ย้ายประเทศ และกลับภูมิลำเนา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 33 | GDD-033-02 | [L258] ตรวจเงิน เอกสาร สิทธิพำนัก วีซ่า สุขภาพ และผู้ติดตาม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 33 | GDD-033-03 | [L259] ค่าเดินทาง ค่าครองชีพ สกุลเงิน ภาษี และกฎหมายเปลี่ยนตามสถานที่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 33 | GDD-033-04 | [L260] ทรัพย์สินเดิมไม่หายเมื่อย้ายประเทศ ต้องขายหรือบริหารจากระยะไกล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 33 | GDD-033-05 | [L261] การย้ายมีผลต่อครอบครัว งาน โรงเรียน ภาษา และเครือข่ายสังคม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 34 | GDD-034-01 | [L264] โหมดพิเศษข้อ 129 ไม่เปิดในโลกสมจริงโดยอัตโนมัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 34 | GDD-034-02 | [L265] ชีวิตฐานะยากจน ไร้บ้าน ทายาทมหาเศรษฐี ครอบครัวมีชื่อเสียง และสถานการณ์เริ่มต้นพิเศษ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 34 | GDD-034-03 | [L266] รองรับบวชหรือใช้ชีวิตทางศาสนาโดยสมัครใจ งานชุมชน และองค์กรไม่แสวงกำไร | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 34 | GDD-034-04 | [L267] ระบบผู้นำราชวงศ์สมมติเป็นส่วนเสริมต่างประเทศ มีหน้าที่ พิธีการ การสืบทอด และข้อจำกัด ไม่จำลองราชวงศ์ไทยจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 34 | GDD-034-05 | [L268] ความได้เปรียบเริ่มต้นมาพร้อมเงื่อนไขหรือข้อจำกัด ไม่จำเป็นต้องสมดุลเท่ากันทุกโหมด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 35 | GDD-035-01 | [L271] แบ่งเหตุการณ์ตามวัย ครอบครัว โรงเรียน งาน สุขภาพ เงิน ความรัก กฎหมาย โลก และเหตุการณ์หายาก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 35 | GDD-035-02 | [L272] แต่ละเหตุการณ์มีรหัสไม่ซ้ำ ชื่อ ข้อความ เงื่อนไขเข้าได้ น้ำหนักสุ่ม ระยะพัก จำนวนครั้งสูงสุด ตัวเลือก และผลลัพธ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 35 | GDD-035-03 | [L273] กรองเงื่อนไขก่อนสุ่ม เช่น อายุ งาน สถานที่ ความสัมพันธ์ เงิน และสถานะมีชีวิต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 35 | GDD-035-04 | [L274] เหตุการณ์ที่ถึงกำหนดหรือจำเป็นต่อความต่อเนื่องมาก่อนเหตุการณ์สุ่มทั่วไป | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 35 | GDD-035-05 | [L275] เลือกตามน้ำหนักจากเหตุการณ์ที่เข้าเงื่อนไขเท่านั้น มีทางเลือกปีที่ไม่มีเหตุการณ์ใหญ่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 35 | GDD-035-06 | [L276] ป้องกันเหตุการณ์ซ้ำถี่และเหตุการณ์ขัดแย้ง เช่น ได้งานที่ลาออกไปแล้ว หรือพบญาติที่เสียชีวิตโดยไม่มีบริบท | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 35 | GDD-035-07 | [L277] รองรับ Static, Procedural, AI-assisted, AI-original, Scheduled, Reactive, Emergent และ Chain ตามข้อ 61–76 โดยทุกผลผ่านกฎเดียวกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 36 | GDD-036-01 | [L280] ทุกตัวเลือกมีเงื่อนไข ต้นทุน ผลทันที ผลล่าช้า และผลที่อาจเกิดตามโอกาส | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 36 | GDD-036-02 | [L281] ตัวเลือกบางอย่างปิดใช้งานพร้อมเหตุผล เช่น เงินไม่พอ อายุไม่ถึง หรือไม่มีใบอนุญาต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 36 | GDD-036-03 | [L282] แสดงข้อมูลที่ตัวละครควรรู้ แต่ไม่เปิดเผยผลสุ่มทั้งหมดก่อนเลือก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 36 | GDD-036-04 | [L283] ผลลัพธ์สามารถเปลี่ยนค่า สร้างความสัมพันธ์ เปลี่ยนงาน เปิดเหตุการณ์ต่อเนื่อง หรือปิดโอกาสในอนาคต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 36 | GDD-036-05 | [L284] เหตุการณ์ต่อเนื่องต้องจดจำการตัดสินใจเดิมและยกเลิกได้หากเงื่อนไขหมดไป | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 36 | GDD-036-06 | [L285] ห้ามหักเงินหรือใช้กิจกรรมซ้ำจากการกดตอบสองครั้ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 37 | GDD-037-01 | [L288] NPC สำคัญมีรหัสถาวร อายุ ครอบครัว บุคลิก สุขภาพ อาชีพ การเงินแบบย่อ และเป้าหมาย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 37 | GDD-037-02 | [L289] NPC ตัดสินใจตามช่วงวัย ความต้องการ ทรัพยากร ความสัมพันธ์ และโอกาส | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 37 | GDD-037-03 | [L290] จำลองคนใกล้ชิดละเอียดกว่าคนทั่วไป ลดภาระการประมวลผลโดยไม่ทำลายความต่อเนื่อง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 37 | GDD-037-04 | [L291] NPC สามารถเริ่มติดต่อ ขอความช่วยเหลือ เลิกคบ เปลี่ยนงาน แต่งงาน มีลูก และเสียชีวิตเอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 37 | GDD-037-05 | [L292] NPC ที่ตายแล้วไม่กลับมาทำกิจกรรมปกติ ความสัมพันธ์ทางประวัติยังอยู่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 37 | GDD-037-06 | [L293] NPC Decision Engine ใช้กฎและ RNG; AI ช่วยเขียนแรงจูงใจและบทสนทนาได้ตามข้อ 77 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 37 | GDD-037-07 | [L294] ป้องกันผังครอบครัววนซ้ำและการสร้างญาติที่มีอายุขัดแย้งกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 38 | GDD-038-01 | [L297] ประเทศ จังหวัด เมือง ประชากรเชิงนามธรรม ค่าครองชีพ ตลาดแรงงาน และโครงสร้างบริการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 38 | GDD-038-02 | [L298] เงินเฟ้อ อัตราดอกเบี้ย ภาวะเศรษฐกิจ ราคาบ้าน และความต้องการแรงงานเปลี่ยนได้ตามปี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 38 | GDD-038-03 | [L299] เหตุการณ์โลก เช่น ภัยธรรมชาติ โรคระบาด ภาวะเศรษฐกิจ และการเปลี่ยนแปลงเทคโนโลยี ส่งผลต่อระบบที่เกี่ยวข้อง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 38 | GDD-038-04 | [L300] ไม่จำเป็นต้องจำลองประชากรทุกคน ใช้ข้อมูลรวมและสร้าง NPC เมื่อมีบทบาท | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 38 | GDD-038-05 | [L301] ค่าทางเศรษฐกิจต้องอ้างอิงปีฐานและมีขอบเขต ไม่ปล่อยให้ทบต้นจนผิดสมดุล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 39 | GDD-039-01 | [L304] สาเหตุจากวัย โรค อุบัติเหตุ และเหตุการณ์ที่สอดคล้องกับสถานะ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 39 | GDD-039-02 | [L305] ความเสี่ยงเปลี่ยนตามอายุ สุขภาพ การรักษา และพฤติกรรม ไม่กำหนดวันตายล่วงหน้าให้ผู้เล่นเห็น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 39 | GDD-039-03 | [L306] เมื่อเสียชีวิตหยุดกิจกรรมและรายได้จากการทำงาน ยุติเหตุการณ์ที่ไม่เกี่ยวข้อง แล้วดำเนินการมรดก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 39 | GDD-039-04 | [L307] สรุปอายุ สาเหตุโดยไม่ใช้รายละเอียดรุนแรง ครอบครัว อาชีพ ทรัพย์สิน ความสำเร็จ และเรื่องราวสำคัญ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 39 | GDD-039-05 | [L308] ไม่ให้กดเพิ่มอายุหลังเสียชีวิต ยกเว้นเริ่มควบคุมทายาทผ่านขั้นตอนที่กำหนด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 40 | GDD-040-01 | [L311] บันทึกพินัยกรรม ผู้รับมรดก ทรัพย์สิน หนี้ และภาระร่วม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 40 | GDD-040-02 | [L312] ชำระภาระกองมรดกก่อนแบ่งตามกฎโลกเกม ไม่สร้างเงินจากการโอนซ้ำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 40 | GDD-040-03 | [L313] เลือกทายาทที่มีชีวิตและเข้าเงื่อนไข เล่นต่อจากอายุ สถานะ และความสัมพันธ์จริงของทายาท | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 40 | GDD-040-04 | [L314] โลกยังคงปีเดิม NPC และทรัพย์สินที่ไม่ได้โอนยังคงอยู่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 40 | GDD-040-05 | [L315] เก็บผังตระกูล สถิติหลายรุ่น ประวัติอาชีพ และมูลค่าทรัพย์สินสะสม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 40 | GDD-040-06 | [L316] หากไม่มีทายาทให้จบสายตระกูลและเริ่มชีวิตใหม่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 41 | GDD-041-01 | [L319] Achievement ตรวจจากเหตุการณ์จริง เช่น จบการศึกษา มีอายุถึงเป้าหมาย หรือสร้างกิจการสำเร็จ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 41 | GDD-041-02 | [L320] Challenge มีเงื่อนไขเริ่มต้น เป้าหมายหลายข้อ ข้อห้าม และกำหนดเวลาหากจำเป็น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 41 | GDD-041-03 | [L321] รองรับความสำเร็จรายชีวิตและข้ามชีวิต ไม่ให้การโหลดซ้ำรับรางวัลเดิมซ้ำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 41 | GDD-041-04 | [L322] สะสมริบบิ้นหรือฉายาตามรูปแบบชีวิต เช่น นักวิชาการ นักธุรกิจ คนรักครอบครัว และนักเดินทาง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 41 | GDD-041-05 | [L323] ฉายาสรุปชีวิตมีลำดับความสำคัญและเงื่อนไขตัดสินกรณีเข้าได้หลายฉายา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 42 | GDD-042-01 | [L326] สมุดสะสมอาชีพ ประเทศ ทักษะ สัตว์เลี้ยง ทรัพย์สิน รางวัล และเหตุการณ์หายาก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 42 | GDD-042-02 | [L327] บันทึกชีวิตที่ผ่านมา อายุสูงสุด มูลค่าสุทธิสูงสุด จำนวนรุ่น และจำนวนความสำเร็จ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 42 | GDD-042-03 | [L328] แยกสถิติระดับบัญชีหรือเครื่องออกจากข้อมูลชีวิตปัจจุบัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 42 | GDD-042-04 | [L329] โหมดปรับแต่งหรือโกงแยกป้ายกำกับจากสถิติโหมดปกติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 43 | GDD-043-01 | [L332] ใช้เฉพาะกิจกรรมที่เพิ่มความสนุก เช่น การสอบ การฝึกกีฬา การแสดง และการแข่งขัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 43 | GDD-043-02 | [L333] ทุกมินิเกมมีทางเลือกจำลองผลสำหรับผู้ไม่ต้องการเล่นหรือมีข้อจำกัดด้านการเข้าถึง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 43 | GDD-043-03 | [L334] ผลขึ้นกับทักษะตัวละครร่วมกับการเล่น ไม่ให้ความเร็วมือเป็นตัวกำหนดชีวิตทั้งหมด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 43 | GDD-043-04 | [L335] การยกเลิกต้องมีผลที่กำหนดชัดเจน ไม่ใช้เพื่อสุ่มผลใหม่ฟรี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 44 | GDD-044-01 | [L338] ใช้รายละเอียดหน้าจอเพิ่มเติมข้อ 133 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 44 | GDD-044-02 | [L339] หน้าหลัก: ชื่อ อายุ ปี จังหวัด เงิน ค่าสถานะ บันทึกชีวิต และปุ่มเพิ่มอายุ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 44 | GDD-044-03 | [L340] แถบนำทางหลัก: อาชีพ/การศึกษา ความสัมพันธ์ ทรัพย์สิน กิจกรรม และหน้าชีวิต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 44 | GDD-044-04 | [L341] เมนูปรับตามวัย เช่น เด็กเห็นโรงเรียนและครอบครัว ผู้ใหญ่เห็นงานและการเงิน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 44 | GDD-044-05 | [L342] หน้าความสัมพันธ์แสดงรายชื่อ ประเภท อายุ และระดับความสนิท กดเพื่อดูรายละเอียดและกิจกรรม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 44 | GDD-044-06 | [L343] หน้าทรัพย์สินแสดงเงินสด หนี้ มูลค่าสุทธิ บ้าน รถ ธุรกิจ และการลงทุน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 44 | GDD-044-07 | [L344] หน้ากิจกรรมจัดหมวดสุขภาพ การเรียนรู้ สังคม การเดินทาง และบริการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 44 | GDD-044-08 | [L345] เหตุการณ์ใช้หน้าต่างข้อความพร้อมตัวเลือก อ่านง่าย ไม่ซ้อนหน้าต่างจนกดผิด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 44 | GDD-044-09 | [L346] ธุรกรรมสำคัญแสดงราคา ผลกระทบ และการยืนยันก่อนทำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 44 | GDD-044-10 | [L347] หน้าสรุปชีวิตแสดงประวัติ รางวัล สาเหตุการจบชีวิต และทางเลือกเริ่มใหม่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 44 | GDD-044-11 | [L348] รองรับหน้าจอมือถือเป็นหลัก ปรับขนาดตัวอักษร คอนทราสต์ การลดแอนิเมชัน และการอ่านด้วยเทคโนโลยีช่วยเหลือ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 45 | GDD-045-01 | [L351] รองรับ Unicode ภาษาไทย การตัดคำ การขึ้นบรรทัด และชื่อยาว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 45 | GDD-045-02 | [L352] แยกข้อความจากกฎเกมเพื่อแก้คำแปลและเพิ่มภาษาในอนาคต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 45 | GDD-045-03 | [L353] ปี พ.ศ. ใช้แสดงผลได้ แต่เก็บปีปฏิทินภายในแบบเดียวเพื่อป้องกันการคำนวณอายุผิด | src/domain/primitives.ts, src/engine/core/calendar.ts | core-engine.test.ts | Internal CE year & Buddhist Era (พ.ศ.) formatter verified | TESTED | None |
| 45 | GDD-045-04 | [L354] ชื่อบุคคล จังหวัด สถาบัน อาชีพ สกุลเงิน และเทศกาลมาจากชุดข้อมูลเฉพาะพื้นที่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 45 | GDD-045-05 | [L355] ใช้ชื่อสถาบันและบริษัทสมมติเป็นค่าเริ่มต้น หลีกเลี่ยงการสร้างเหตุการณ์เสียหายกับบุคคลจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 45 | GDD-045-06 | [L356] ตรวจข้อความแทนชื่อ สรรพนาม และสถานะครอบครัวทุกแบบ ไม่ใช้ข้อความที่สมมติว่าทุกคนมีพ่อแม่ครบหรือคู่รักต่างเพศ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 46 | GDD-046-01 | [L359] บันทึกอัตโนมัติหลังธุรกรรม การตอบเหตุการณ์ และจบรอบปี | src/persistence/SaveManager.ts | persistence.test.ts | IndexedDB multi-slot, backup, migration, export/import tested; M6 UI pending | IN_PROGRESS | None |
| 46 | GDD-046-02 | [L360] รองรับหลายช่องชีวิตและการเริ่มชีวิตใหม่โดยไม่ทับชีวิตเดิมโดยไม่ยืนยัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 46 | GDD-046-03 | [L361] เก็บเวอร์ชันข้อมูล ปีปัจจุบัน ตัวละคร NPC ทรัพย์สิน เหตุการณ์ค้าง ประวัติ และสถานะสุ่ม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 46 | GDD-046-04 | [L362] เขียนบันทึกแบบครบชุดหรือย้อนกลับชุดก่อนหน้าหากล้มเหลว ไม่ทิ้งสถานะครึ่งเดียว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 46 | GDD-046-05 | [L363] มีสำรองข้อมูล ตรวจความถูกต้อง และย้ายข้อมูลเมื่ออัปเดตเวอร์ชัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 46 | GDD-046-06 | [L364] โหมดปกติไม่สุ่มผลใหม่จากการปิดเปิดเกม โหมด sandbox อาจอนุญาตย้อนชีวิตโดยแยกสถิติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 46 | GDD-046-07 | [L365] ระบบหลักรองรับออฟไลน์เสมอ; AI สดเป็นทางเลือกเสริมความหลากหลายที่ต้องมี fallback การซิงก์ข้ามเครื่องเป็นส่วนเสริมที่ต้องออกแบบความขัดแย้งของข้อมูล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 46 | GDD-046-08 | [L366] เก็บผล AI ที่แสดงแล้ว รหัส Seed/การสุ่ม และคิวเหตุการณ์ตามข้อ 83 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 47 | GDD-047-01 | [L369] Life: รหัสชีวิต ปีเริ่มต้น ปีปัจจุบัน ผู้เล่น สถานะ และโหมด | src/domain/** | domain-schemas.test.ts | Canonical Life/GameState schema validated | TESTED | None |
| 47 | GDD-047-02 | [L370] Person: รหัสบุคคล ชื่อ วันเกิด สถานะมีชีวิต ค่าสถานะ บุคลิก ทักษะ และที่อยู่ | src/domain/people.ts | domain-schemas.test.ts | Person schema validated | TESTED | None |
| 47 | GDD-047-03 | [L371] Relationship: บุคคลสองฝ่าย ประเภท ความสนิท ความไว้ใจ ประวัติ และสถานะ | src/domain/people.ts | domain-schemas.test.ts | Relationship schema validated | TESTED | None |
| 47 | GDD-047-04 | [L372] Education: สถาบัน หลักสูตร ปีเรียน ผลการเรียน ค่าใช้จ่าย และวุฒิ | src/domain/education.ts | domain-schemas.test.ts | EducationProgram & Credential schemas validated | TESTED | None |
| 47 | GDD-047-05 | [L373] Employment: นายจ้าง ตำแหน่ง วันเริ่ม วันสิ้นสุด เงินเดือน ผลงาน และสวัสดิการ | src/domain/career.ts | domain-schemas.test.ts | Occupation, Rank, Employer, Contract schemas validated | TESTED | None |
| 47 | GDD-047-06 | [L374] Asset: เจ้าของ ประเภท ราคา สภาพ ที่ตั้ง และภาระผูกพัน | src/domain/financeHealthLaw.ts | domain-schemas.test.ts | Asset schema validated | TESTED | None |
| 47 | GDD-047-07 | [L375] Transaction: ผู้จ่าย ผู้รับ จำนวนเงิน ปี ประเภท และรายการอ้างอิง | src/domain/financeHealthLaw.ts | domain-schemas.test.ts | LedgerEntry schema validated | TESTED | None |
| 47 | GDD-047-08 | [L376] Debt: เจ้าหนี้ ลูกหนี้ เงินต้น ดอกเบี้ย งวด และสถานะผิดนัด | src/domain/financeHealthLaw.ts | domain-schemas.test.ts | Liability schema validated | TESTED | None |
| 47 | GDD-047-09 | [L377] Medical: โรค ระดับความรุนแรง การรักษา และผลติดตาม | src/domain/financeHealthLaw.ts | domain-schemas.test.ts | HealthCondition & Treatment schemas validated | TESTED | None |
| 47 | GDD-047-10 | [L378] Event: เงื่อนไข น้ำหนัก ข้อความ ตัวเลือก ผลลัพธ์ และเหตุการณ์ต่อเนื่อง | src/domain/eventsAndMeta.ts | domain-schemas.test.ts | EventTemplate schema validated | TESTED | None |
| 47 | GDD-047-11 | [L379] World: ปี พื้นที่ เศรษฐกิจ กฎหมาย และสถานะเหตุการณ์โลก | src/domain/world.ts | domain-schemas.test.ts | Location, RuleSet & Market schemas validated | TESTED | None |
| 47 | GDD-047-12 | [L380] Save: เวอร์ชันข้อมูล สถานะรอบปี และข้อมูลที่จำเป็นต่อการกลับมาเล่น | src/domain/contracts.ts, src/persistence/** | domain-schemas.test.ts, persistence.test.ts | SaveSnapshot & SaveEnvelope validated | TESTED | None |
| 47 | GDD-047-13 | [L381] ใช้รหัสอ้างอิงแทนชื่อบุคคลเพื่อรองรับชื่อซ้ำและการเปลี่ยนชื่อ | src/domain/contracts.ts | domain-schemas.test.ts | ID-based foreign-key contract enforced | TESTED | None |
| 47 | GDD-047-14 | [L382] เพิ่ม Event Instance, Choice, Outcome, Effect, Event Chain, RNG Record, AI Generation Record และ Life Memory ตามข้อ 70 และ 72 | src/domain/eventsAndMeta.ts | domain-schemas.test.ts | EventInstance, EventChain, Memory, RNGRecord, AIGenerationRecord validated | TESTED | None |
| 48 | GDD-048-01 | [L385] แม่แบบ: ชื่อเหตุการณ์ หมวด ช่วงวัย เงื่อนไข ตัวละครที่เกี่ยวข้อง ข้อความ ตัวเลือก ผลทันที ผลล่าช้า โอกาส และระยะพัก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 48 | GDD-048-02 | [L386] ตัวอย่างวัยเด็ก: เพื่อนชวนเข้าชมรม เลือกเข้าร่วม ปฏิเสธ หรือขอปรึกษาผู้ปกครอง ผลต่อเวลา ทักษะ และความสัมพันธ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 48 | GDD-048-03 | [L387] ตัวอย่างวัยรุ่น: ได้ทุนต่างจังหวัด เลือกรับหรือเรียนใกล้บ้าน ผลต่อเงิน ครอบครัว และโอกาสอาชีพ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 48 | GDD-048-04 | [L388] ตัวอย่างวัยทำงาน: ได้ข้อเสนองานเงินเดือนสูงแต่เดินทางไกล ผลต่อรายได้ ความเครียด และเวลาครอบครัว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 48 | GDD-048-05 | [L389] ตัวอย่างวัยสูงอายุ: ลูกขอให้ย้ายไปอยู่ด้วย ผลต่อค่าครองชีพ ความเป็นอิสระ และความสัมพันธ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 48 | GDD-048-06 | [L390] ตัวเลือกไม่จำเป็นต้องมีคำตอบดีที่สุดเสมอ แต่ต้องมีเหตุผลและผลที่สัมพันธ์กับการเลือก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 48 | GDD-048-07 | [L391] เป้าหมายเนื้อหาเบื้องต้น: 300–500 เหตุการณ์สำหรับรุ่นแรก และเพิ่มเป็นหลักพันตามการทดสอบ เป็นเป้าหมายเสนอ ไม่ใช่จำนวนที่สร้างแล้ว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 49 | GDD-049-01 | [L394] ค่าสถานะทั่วไปอยู่ระหว่าง 0–100 ค่าเงินใช้หน่วยบาทและรองรับทศนิยมตามความจำเป็น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 49 | GDD-049-02 | [L395] กิจกรรมทั่วไปเสนอให้ใช้โควตา 1–3 ครั้งต่อปีต่อประเภท และลดผลตอบแทนเมื่อทำซ้ำ ปรับแยกตามกิจกรรม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 49 | GDD-049-03 | [L396] เหตุการณ์สุ่มหลักเสนอ 0–3 เหตุการณ์ต่อปี ไม่รวมเหตุการณ์ตามกำหนด เช่น จบการศึกษา; ใช้การกระจายที่เสนอในข้อ 66 เป็นจุดเริ่มต้น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 49 | GDD-049-04 | [L397] โอกาสสำเร็จประกอบด้วยค่าพื้นฐาน ทักษะ สุขภาพ ความสัมพันธ์ สภาพแวดล้อม และความเสี่ยง แล้วจำกัดให้อยู่ในช่วงที่เป็นไปได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 49 | GDD-049-05 | [L398] เหตุการณ์ที่ต้องเกิดตามเงื่อนไขใช้กฎแน่นอน ไม่บังคับให้ทุกอย่างสุ่ม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 49 | GDD-049-06 | [L399] รายได้และค่าครองชีพต้องเทียบปีฐานเดียวกันและทดสอบกับฐานะหลายระดับ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 49 | GDD-049-07 | [L400] ไม่ให้ผู้เล่นรวยจากกิจกรรมที่ไม่มีต้นทุนและทำซ้ำได้ไม่จำกัด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 49 | GDD-049-08 | [L401] ไม่ให้ชีวิตยากจนติดทางตันโดยไม่มีทางเลือกฟื้นตัว เช่น งานชั่วคราว การศึกษา หรือความช่วยเหลือ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 49 | GDD-049-09 | [L402] ทดสอบการจำลองหลายพันชีวิตเพื่อดูการกระจายอายุ รายได้ การตาย การศึกษา และความสำเร็จ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 49 | GDD-049-10 | [L403] ยังต้องจัดทำตารางค่าจริงและสูตรเฉพาะระบบก่อนถือว่าบาลานซ์เสร็จ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 50 | GDD-050-01 | [L406] การศึกษา -> ทักษะและวุฒิ -> อาชีพ -> รายได้ -> ที่อยู่อาศัยและโอกาส | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 50 | GDD-050-02 | [L407] งานหนัก -> ผลงานและรายได้ -> ความเครียด -> สุขภาพและครอบครัว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 50 | GDD-050-03 | [L408] ความสัมพันธ์ -> การสมรสและลูก -> ค่าใช้จ่าย -> เวลาและการตัดสินใจ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 50 | GDD-050-04 | [L409] โรค -> ค่าใช้จ่ายและข้อจำกัดกิจกรรม -> งานและรายได้ -> ความเครียด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 50 | GDD-050-05 | [L410] ชื่อเสียง -> โอกาสงานและสื่อ -> รายได้ -> ความเป็นส่วนตัวและความเสี่ยงข่าวเสีย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 50 | GDD-050-06 | [L411] ธุรกิจ -> พนักงานและยอดขาย -> กำไรหรือหนี้ -> ภาษีและมูลค่าสุทธิ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 50 | GDD-050-07 | [L412] คดี -> ค่าใช้จ่ายและสถานะทางกฎหมาย -> งาน ครอบครัว และชื่อเสียง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 50 | GDD-050-08 | [L413] ความตาย -> กองมรดก -> ผู้รับมรดก -> การเล่นต่อหลายรุ่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 50 | GDD-050-09 | [L414] ทุกระบบต้องใช้ข้อมูลต้นทางร่วมกัน ไม่สร้างยอดเงิน อายุ หรือสถานะบุคคลหลายชุดที่ขัดกัน | src/domain/contracts.ts | domain-schemas.test.ts | Single GameState contract verified; M2-M5 wiring pending | IN_PROGRESS | None |
| 51 | GDD-051-01 | [L417] โหมดปกติ โหมดสุ่มชีวิต โหมดกำหนดสถานการณ์ โหมด sandbox และโหมดท้าทาย | src/engine/core/modes.ts | core-engine.test.ts | Mode flags & Sandbox isolation tested; M5/M6 pending | IN_PROGRESS | None |
| 51 | GDD-051-02 | [L418] ตั้งค่าภาษา เสียง การสั่น ขนาดข้อความ การแจ้งเตือน และการกรองเนื้อหาละเอียดอ่อน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 51 | GDD-051-03 | [L419] ระดับความยากหากใช้ ให้ปรับโอกาสและข้อจำกัดอย่างเปิดเผย ไม่แอบเปลี่ยนกฎเมื่อผู้เล่นใกล้สำเร็จ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 51 | GDD-051-04 | [L420] การรีเซ็ตข้อมูลต้องยืนยันและแยกการลบชีวิตเดียวจากการลบสถิติทั้งหมด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 52 | GDD-052-01 | [L423] ยังไม่กำหนดว่าจะขายขาด เล่นฟรี หรือมีส่วนเสริม เพราะเป็นการตัดสินใจของเจ้าของโปรเจกต์ | README.md, vite.config.ts | docs-checklist.test.ts | Static no-account/no-real-money architecture set; M7 audit pending | IN_PROGRESS | None |
| 52 | GDD-052-02 | [L424] หากมี DLC ให้แยกชุดเนื้อหาจากระบบหลักและตรวจความเข้ากันได้กับเซฟเดิม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 52 | GDD-052-03 | [L425] ไม่ใช้เงินจริงในระบบการพนันหรือการลงทุนจำลอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 52 | GDD-052-04 | [L426] ไม่บังคับเชื่อมบัญชีหรือเก็บข้อมูลส่วนบุคคลโดยไม่จำเป็น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 53 | GDD-053-01 | [L429] เล่นได้ลื่นบนมือถือเป้าหมาย ไม่ต้องใช้ภาพ 3D หรือการจำลองโลกแบบเรียลไทม์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 53 | GDD-053-02 | [L430] การเพิ่มอายุควรตอบสนองรวดเร็ว แสดงสถานะหากต้องรอ และป้องกันการกดซ้ำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 53 | GDD-053-03 | [L431] รองรับข้อมูลหลายพันเหตุการณ์และหลายรุ่นโดยไม่ทำให้เซฟโตไร้ขีดจำกัด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 53 | GDD-053-04 | [L432] ข้อความผิดพลาดต้องบอกทางแก้ ไม่ทำให้ผู้เล่นสูญเสียชีวิตที่บันทึกไว้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 53 | GDD-053-05 | [L433] รองรับการสร้างเนื้อหาด้วย AI ล่วงหน้าและสร้างสดตามบริบทของชีวิต โดยมีคลังตรวจแล้วและ Procedural เป็นฐาน ไม่จำเป็นต้องเรียกออนไลน์ทุกครั้ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 53 | GDD-053-06 | [L434] AI สร้างเรื่องราว ตัวเลือก และภาคต่อได้ภายในขอบเขต แต่ห้ามแก้กฎ ยอดเงิน หรือสถานะจริงโดยตรง; ใช้ Validator, RNG, Rules และ Fallback ตามข้อ 61–90 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 54 | GDD-054-01 | [L437] เด็กอายุไม่ถึงเกณฑ์สมัครงานผู้ใหญ่: ระบบต้องปฏิเสธพร้อมเหตุผล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 54 | GDD-054-02 | [L438] ผู้เล่นเงินไม่พอซื้อรถ: ไม่ได้รับรถและไม่ถูกหักเงิน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 54 | GDD-054-03 | [L439] เปลี่ยนงานหลายครั้งในปีเดียว: ไม่ได้รับเงินเดือนเต็มปีทุกงาน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 54 | GDD-054-04 | [L440] ปิดเกมขณะตอบเหตุการณ์: โหลดกลับมาที่สถานะเดิมโดยไม่รับผลซ้ำ | src/engine/core/TurnProcessor.ts, src/persistence/SaveManager.ts | persistence.test.ts | Mid-turn crash recovery tested; M2 live AI pending | IN_PROGRESS | None |
| 54 | GDD-054-05 | [L441] พ่อแม่เสียชีวิต: ผังครอบครัวยังคงประวัติ แต่ไม่สามารถทำกิจกรรมกับผู้เสียชีวิตตามปกติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 54 | GDD-054-06 | [L442] ตั้งครรภ์ข้ามปี: ประมวลผลการเกิดเพียงครั้งเดียว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 54 | GDD-054-07 | [L443] หย่าขณะมีลูกและหนี้ร่วม: จัดการผู้ดูแลและภาระหนี้โดยไม่ลบลูกหรือหนี้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 54 | GDD-054-08 | [L444] ย้ายประเทศขณะมีบ้าน: บ้านยังอยู่และมีค่าใช้จ่ายตามเดิม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 54 | GDD-054-09 | [L445] เจ้าของธุรกิจเสียชีวิต: กิจการเข้าสู่กระบวนการมรดก ไม่จ่ายกำไรให้ผู้ตาย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 54 | GDD-054-10 | [L446] ผู้เล่นตายขณะมีเหตุการณ์ค้าง: ยกเลิกเหตุการณ์ที่ไม่เกี่ยวข้องและสรุปชีวิตครั้งเดียว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 54 | GDD-054-11 | [L447] สืบทอดเป็นลูก: ปีโลกไม่ย้อนกลับและไม่สร้างทรัพย์สินซ้ำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 54 | GDD-054-12 | [L448] เซฟจากรุ่นเก่า: ย้ายข้อมูลหรือแจ้งว่าไม่รองรับโดยไม่ทำลายต้นฉบับ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 54 | GDD-054-13 | [L449] ทดสอบชีวิตตั้งแต่เกิดจนตายหลายรูปแบบ รวมคนว่างงาน คนรวย คนพิการ คนไม่มีลูก และผู้ย้ายถิ่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 55 | GDD-055-01 | [L452] เล่นชีวิตตั้งแต่เกิดจนเสียชีวิตได้โดยไม่ต้องใช้เครื่องมือแก้ข้อมูล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 55 | GDD-055-02 | [L453] อายุ เงิน สุขภาพ ความสัมพันธ์ และสถานะงานเปลี่ยนสอดคล้องกับการกระทำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 55 | GDD-055-03 | [L454] ทุกปุ่มที่เปิดใช้งานทำงานจริง ไม่ใช่เมนูจำลองที่ไม่มีผล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 55 | GDD-055-04 | [L455] ทุกธุรกรรมตรวจเงื่อนไขและไม่สร้างเงินหรือไอเทมซ้ำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 55 | GDD-055-05 | [L456] ทุกเหตุการณ์ตรวจเงื่อนไขก่อนแสดง และทุกตัวเลือกมีผลที่ตรวจสอบได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 55 | GDD-055-06 | [L457] เซฟและโหลดได้ทุกจุดที่กำหนดโดยรักษาความต่อเนื่อง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 55 | GDD-055-07 | [L458] ภาษาไทยอ่านได้ครบ ไม่ตัดชื่อหรือข้อความสำคัญ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 55 | GDD-055-08 | [L459] ระบบที่ยังไม่เสร็จต้องปิดไว้หรือระบุชัดเจน ไม่รายงานว่าเสร็จแล้ว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 56 | GDD-056-01 | [L462] เพิ่มเติมระบบตามลำดับข้อ 135 โดยไม่ถือว่าทุกระบบต้องทำพร้อมกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 56 | GDD-056-02 | [L470] ระยะเป็นลำดับแนะนำ ไม่ใช่คำสั่งตัดระบบออกจากเกมฉบับเต็ม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 56 | GDD-056-P0 | [L463] ระยะ 0: ตกลงแพลตฟอร์ม เทคโนโลยี โหมดเกม รูปแบบข้อมูล และรายละเอียดกฎของระบบหลัก | src/domain/**, README.md, RELEASE_CHECKLIST.md | docs-checklist.test.ts, domain-schemas.test.ts | Phase 0 architecture, 36 schemas & 9 root docs complete | TESTED | None |
| 56 | GDD-056-P1 | [L464] ระยะ 1: ตัวละคร อายุ ค่าสถานะ ครอบครัว เหตุการณ์ ตัวเลือก บันทึกชีวิต และเซฟ พร้อม Rule Engine, RNG แบบ Seed, Event Catalog และ Fallback ตามข้อ 89 ระยะ A | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 56 | GDD-056-P2 | [L465] ระยะ 2: การศึกษา งาน ทักษะ การเงิน สุขภาพ ความสัมพันธ์ ความรัก และความตาย จนเล่นได้ครบชีวิต; เพิ่ม Context, Memory, Event Chain, AI ช่วยสร้างคลัง และทดลองสร้างสดหลังผ่านการตรวจตามข้อ 89 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 56 | GDD-056-P3 | [L466] ระยะ 3: สมรส ลูก สัตว์เลี้ยง บ้าน รถ หนี้ NPC และมรดกหลายรุ่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 56 | GDD-056-P4 | [L467] ระยะ 4: ธุรกิจ ลงทุน ชื่อเสียง อาชีพพิเศษ กฎหมาย เรือนจำ การเมือง และการย้ายประเทศ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 56 | GDD-056-P5 | [L468] ระยะ 5: โลกเศรษฐกิจ เนื้อหาเพิ่มเติม มินิเกม ความท้าทาย ของสะสม และปรับบาลานซ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 56 | GDD-056-P6 | [L469] ระยะ 6: ทดสอบระยะยาว ประสิทธิภาพ การเข้าถึง การย้ายเซฟ และเตรียมเผยแพร่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 57 | GDD-057-01 | [L473] ใช้เอกสารนี้เป็น Master GDD ไม่ใช่คำสั่งให้สร้างทุกระบบพร้อมกัน | src/domain/**, src/rng/**, src/engine/core/**, src/persistence/** | m1-integration.test.ts | M1 layer separation verified; M2-M6 pending | IN_PROGRESS | None |
| 57 | GDD-057-02 | [L474] ก่อนพัฒนาแต่ละระบบให้จัดทำรายละเอียดกฎ เงื่อนไข สูตร ตารางข้อมูล UI และกรณีทดสอบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 57 | GDD-057-03 | [L475] ห้ามเดาค่าที่มีผลสำคัญต่อสมดุลโดยไม่บันทึกว่าเป็นข้อเสนอ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 57 | GDD-057-04 | [L476] ห้ามให้โมเดล AI เปลี่ยน Game State โดยตรง; ทุกเหตุการณ์ต้องตรวจเงื่อนไข ใช้กลไกที่มีอยู่ และรองรับ fallback ตามข้อ 61–90 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 57 | GDD-057-05 | [L477] ห้ามเปลี่ยนขอบเขตหรือถอดฟีเจอร์ที่ตกลงแล้วโดยไม่แจ้งเจ้าของโปรเจกต์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 57 | GDD-057-06 | [L478] ใช้ข้อมูลร่วมกันระหว่างระบบ และแยกเนื้อหาออกจากกลไก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 57 | GDD-057-07 | [L479] ทดสอบระบบที่สร้างเสร็จก่อนเริ่มระบบที่พึ่งพากัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 57 | GDD-057-08 | [L480] บันทึกสิ่งที่เสร็จ สิ่งที่ยังไม่เสร็จ ข้อผิดพลาด และการตัดสินใจใน PROJECT_STATUS และ CHANGELOG | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 57 | GDD-057-09 | [L481] หากกฎขัดกัน ให้หยุดเฉพาะส่วนที่ขัดกันและขอข้อสรุป ไม่สร้างกฎใหม่เงียบ ๆ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 58 | GDD-058-01 | [L484] บัญชีอาชีพตั้งต้นอยู่ข้อ 95–100; ยังต้องจัดทำข้อมูลรายตำแหน่งจริงตามข้อ 131 | RELEASE_CHECKLIST.md, TEST_REPORT.md | docs-checklist.test.ts | M1 engineering docs synced | IN_PROGRESS | None |
| 58 | GDD-058-02 | [L485] MASTER_GDD: เอกสารฉบับนี้ เป็นภาพรวมวิสัยทัศน์และรายการระบบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 58 | GDD-058-03 | [L486] TECHNICAL_SPEC: สถาปัตยกรรม เทคโนโลยี การจัดเก็บ และขอบเขตโมดูล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 58 | GDD-058-04 | [L487] GAME_DATA_SPEC: โครงสร้างข้อมูลจริง ข้อกำหนดความถูกต้อง และชุดข้อมูลเริ่มต้น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 58 | GDD-058-05 | [L488] SYSTEM_SPEC: กฎและสูตรของแต่ละระบบ พร้อมตัวอย่างผลลัพธ์และกรณีทดสอบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 58 | GDD-058-06 | [L489] EVENT_CATALOG: เนื้อหาเหตุการณ์จริงทุกช่วงวัยและทุกหมวด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 58 | GDD-058-07 | [L490] ข้อกำหนดย่อย AI, RNG, Effect Registry, Context, Memory, ค่าใช้จ่าย และการทดสอบ ตามรายการข้อ 90 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 58 | GDD-058-08 | [L491] UI_SPEC: ผังหน้าจอ การนำทาง สถานะหน้าจอ และองค์ประกอบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 58 | GDD-058-09 | [L492] DEVELOPMENT_ROADMAP: งานตามลำดับและเงื่อนไขก่อนเริ่มงาน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 58 | GDD-058-10 | [L493] PROJECT_STATUS และ CHANGELOG: สถานะจริงและประวัติการเปลี่ยนแปลง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 59 | GDD-059-01 | [L496] ข้อ 91–135 กำหนดค่าเสนอและขอบเขตเพิ่มเติม แต่ยังต้องยืนยันข้อมูลจริงและทดสอบ | PROJECT_STATUS.md, FEATURE_COVERAGE.md | docs-checklist.test.ts | M1 assumptions & coverage synced | IN_PROGRESS | None |
| 59 | GDD-059-02 | [L497] แพลตฟอร์มและเทคโนโลยีจริง รูปแบบการเผยแพร่และรายได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 59 | GDD-059-03 | [L498] ปีเริ่มต้นของโลกเกม และระดับความสมจริงของกฎหมายและเศรษฐกิจไทย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 59 | GDD-059-04 | [L499] จำนวนช่องเซฟ การซิงก์ออนไลน์ และโหมดปรับแต่ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 59 | GDD-059-05 | [L500] สูตรค่าสถานะ โอกาสเหตุการณ์ ตารางอายุขัย เงินเดือน ค่าใช้จ่าย ภาษี และอัตราดอกเบี้ย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 59 | GDD-059-06 | [L501] จำนวนเนื้อหาจริงในแต่ละหมวดและรายละเอียดอาชีพพิเศษ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 59 | GDD-059-07 | [L502] ผู้ให้บริการ AI/โมเดล แพลตฟอร์ม งบการสร้างสด และค่าเป้าหมายประสิทธิภาพตามข้อ 90 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 59 | GDD-059-08 | [L503] การจัดระดับอายุผู้เล่นและขอบเขตเนื้อหาละเอียดอ่อน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 59 | GDD-059-09 | [L504] รายการส่วนเสริมที่ต้องการเทียบกับ BitLife เวอร์ชันจริง หากต้องการความครบถ้วนระดับฟีเจอร์ต่อฟีเจอร์ ต้องทำการสำรวจแยกเพิ่มเติม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 60 | GDD-060-01 | [L507] สถานะล่าสุดของฉบับ 3.0 อยู่ข้อ 135; ข้อ 61–135 เป็นข้อกำหนดร่วม | START_HERE.md, IMPLEMENTATION_PLAN.md | docs-checklist.test.ts | M1 handoff docs synced | IN_PROGRESS | None |
| 60 | GDD-060-02 | [L508] ครอบคลุมระบบหลักและระบบเสริมที่เสนอสำหรับเกมจำลองชีวิตไทยฉบับเต็ม พร้อมข้อกำหนด AI/RNG ในภาคขยายข้อ 61–90 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 60 | GDD-060-03 | [L509] มีหลักการทำงาน ความสัมพันธ์ของระบบ แนวทางข้อมูล UI การทดสอบ และลำดับพัฒนา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 60 | GDD-060-04 | [L510] ยังไม่ใช่ Technical Specification ที่พร้อมนำทุกระบบไปเขียนโปรแกรมทันที | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 60 | GDD-060-05 | [L511] ยังไม่มีชุดข้อมูลเหตุการณ์จริงครบทุกเหตุการณ์ ตารางบาลานซ์ฉบับสุดท้าย หรือการตรวจสอบกฎหมายไทยรายปี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 60 | GDD-060-06 | [L512] ไม่มีการเขียนโค้ดเกมในเอกสารนี้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 61 | GDD-061-01 | [L520] เป้าหมาย: ให้แต่ละชีวิตมีเหตุการณ์และผลลัพธ์แตกต่างกันตามบริบท โดยไม่ต้องเขียนเรื่องราวทุกแบบด้วยมือ และไม่ให้ AI ควบคุมกฎเกมตามใจชอบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 61 | GDD-061-02 | [L521] Game State เป็นแหล่งข้อมูลจริงเพียงแห่งเดียวของอายุ เงิน สุขภาพ งาน ความสัมพันธ์ สถานะบุคคล ทรัพย์สิน และเวลา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 61 | GDD-061-03 | [L522] Rule Engine กำหนดสิ่งที่เป็นไปได้ ตรวจสิทธิ เงื่อนไข ต้นทุน ผลกระทบ ขีดจำกัด และความสอดคล้องระหว่างระบบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 61 | GDD-061-04 | [L523] RNG Engine สุ่มจากโอกาสและน้ำหนักที่เกมกำหนด ทั้งการเลือกเหตุการณ์ ผลตัวเลือก พฤติกรรม NPC และความเปลี่ยนแปลงของโลก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 61 | GDD-061-05 | [L524] Event Director เลือกหมวด จัดลำดับ จัดสรรจำนวนเหตุการณ์ และป้องกันความซ้ำหรือความขัดแย้ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 61 | GDD-061-06 | [L525] Context Builder รวบรวมข้อมูลเท่าที่จำเป็นจากชีวิตจริงในเซฟเพื่อให้ AI เข้าใจบริบท | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 61 | GDD-061-07 | [L526] AI Event Generator เสนอเหตุการณ์ใหม่ ตัวเลือก บทสนทนา คำบรรยาย และแนวทางเหตุการณ์ต่อเนื่องภายใต้ขอบเขตที่เกมอนุญาต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 61 | GDD-061-08 | [L527] Event Validator ตรวจข้อเสนอ AI ทั้งความถูกต้องของข้อมูล กฎเกม ภาษา เนื้อหา และความสมเหตุสมผล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 61 | GDD-061-09 | [L528] Consequence Engine ใช้ผลที่ได้รับอนุญาตแล้วเท่านั้น ส่วน Memory Engine จดจำข้อเท็จจริงและประวัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 61 | GDD-061-10 | [L529] Event Catalog เก็บแม่แบบที่มนุษย์หรือ AI สร้างและผ่านการตรวจแล้ว; Fallback Engine เลือกจากคลังได้เมื่อ AI ไม่พร้อม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 61 | GDD-061-11 | [L530] AI สามารถคิดสถานการณ์และตัวเลือกใหม่จากชุดกลไกที่รองรับ ไม่ใช่แค่เปลี่ยนถ้อยคำของเหตุการณ์เดิม แต่ห้ามสร้างกลไกใหม่ที่เกมยังไม่มีหรือเรียกใช้สิทธิที่ไม่อนุญาต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 61 | GDD-061-12 | [L531] กำหนดให้ระบบ AI เป็นส่วนหนึ่งของขอบเขตเกมฉบับเต็ม การทดลองใช้ AI จริงเริ่มได้ตั้งแต่ระบบเหตุการณ์พื้นฐาน โดยเกมหลักต้องเล่นจบได้แม้ไม่มีการเชื่อมต่อ AI | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 62 | GDD-062-01 | [L534] Static: เหตุการณ์เขียนไว้ล่วงหน้า มีเงื่อนไข ตัวเลือก และผลชัดเจน เหมาะกับเหตุการณ์หลักหรือกรณีที่ต้องการความแม่นยำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 62 | GDD-062-02 | [L535] Procedural: เกมประกอบเหตุการณ์จากแม่แบบ บุคคล สถานที่ สิ่งของ เป้าหมาย และผลที่มีอยู่ เช่น เพื่อนชวนทำกิจกรรมต่างชนิด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 62 | GDD-062-03 | [L536] AI-assisted: AI แต่งเรื่องหรือบทสนทนาจากโครงกลไกที่เกมเลือกแล้ว เหมาะกับการเพิ่มความหลากหลายโดยมีความเสี่ยงต่ำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 62 | GDD-062-04 | [L537] AI-original: AI เสนอพล็อตและชุดตัวเลือกใหม่ โดยเลือกประเภทกลไก เงื่อนไข และผลจากรายการที่เกมอนุญาต ก่อนผ่านการตรวจอย่างเข้มงวด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 62 | GDD-062-05 | [L538] Scripted/Scheduled: เหตุการณ์บังคับหรือตามกำหนด เช่น จบหลักสูตร ครบสัญญา คลอดลูก ครบกำหนดชำระหนี้ ไม่ต้องผ่านการสุ่มโอกาสเกิดซ้ำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 62 | GDD-062-06 | [L539] Reactive: เกิดจากการกระทำของผู้เล่นหรือการเปลี่ยนสถานะ เช่น ถูกเลิกจ้างหลังขาดงาน หรือ NPC ตอบรับคำขอ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 62 | GDD-062-07 | [L540] Emergent: เกิดจากผลของระบบหลายส่วน เช่น ราคาสินค้าสูงขึ้นกระทบกิจการ กระทบเงินครอบครัว แล้วเกิดความขัดแย้ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 62 | GDD-062-08 | [L541] Chain: ภาคต่อของเหตุการณ์ก่อนหน้า มีสถานะเริ่มต้น ดำเนินการ จบ หมดอายุ หรือยกเลิก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 62 | GDD-062-09 | [L542] Ambient: เรื่องเล่าสั้นในบันทึกชีวิต ไม่มีตัวเลือก และไม่มีผลแอบแฝง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 62 | GDD-062-10 | [L543] World/Shared: เหตุการณ์ระดับจังหวัด ประเทศ หรือโลกที่เกิดครั้งเดียวแล้วกระทบตัวละครที่เข้าเงื่อนไขหลายคน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 62 | GDD-062-11 | [L544] ติดป้ายแหล่งที่มาและประเภทแยกกัน เช่น AI-assisted + Chain ไม่ถือเป็นประเภทที่แข่งขันกันทั้งหมด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 62 | GDD-062-12 | [L545] ระดับความสำคัญ: ข้อความบรรยากาศ / ทั่วไป / สำคัญ / วิกฤต; ระดับความหายากแยกจากความรุนแรง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 63 | GDD-063-01 | [L548] เมื่อผู้เล่นกดเพิ่มอายุ สร้างรหัสรอบปีและล็อกการกดซ้ำ ตรวจเซฟและเงื่อนไขว่าตัวละครยังมีชีวิต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 63 | GDD-063-02 | [L549] อัปเดตปฏิทิน อายุ ข้อมูลโลก เหตุการณ์ถึงกำหนด และการเปลี่ยนสถานะตามลำดับที่ระบบกำหนด; การคำนวณรายได้และภาระต้องคำนึงถึงช่วงเวลาจริง ไม่ให้เหตุการณ์ปลายปีย้อนเปลี่ยนยอดต้นปีโดยไม่มีเหตุผล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 63 | GDD-063-03 | [L550] ประมวลการเปลี่ยนแปลง NPC สุขภาพ งาน เงิน และระบบอื่นด้วยลำดับพึ่งพาที่ตายตัว; เมื่อมีเหตุการณ์รอคำตอบให้หยุดเฉพาะ ณ จุดที่กำหนดและเก็บสถานะงานที่ทำไปแล้ว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 63 | GDD-063-04 | [L551] รวบรวมเหตุการณ์ Reactive, Scheduled, Chain ที่ครบกำหนด และรายการเหตุการณ์สุ่มที่เป็นไปได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 63 | GDD-063-05 | [L552] ให้เหตุการณ์บังคับและข้อเท็จจริงที่เปลี่ยนสถานะมาก่อนเรื่องเล่าทั่วไป; หากตาย ให้ยุติเหตุการณ์ที่ไม่จำเป็นทันที | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 63 | GDD-063-06 | [L553] เลือกจำนวนช่องเหตุการณ์สุ่ม หมวด และโครงกลไกด้วย RNG; ส่งเฉพาะช่องที่ต้องการเนื้อหาให้ AI หรือใช้คลังเหตุการณ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 63 | GDD-063-07 | [L554] ตรวจความถูกต้อง จองบุคคลและทรัพยากรที่เกี่ยวข้อง บันทึกเหตุการณ์พร้อมรหัสและสถานะก่อนแสดงผู้เล่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 63 | GDD-063-08 | [L555] เมื่อผู้เล่นเลือก ตรวจเงื่อนไขซ้ำ คำนวณผลด้วย Rules/RNG บันทึกธุรกรรมและผลกระทบเพียงครั้งเดียว แล้วสร้างภาคต่อหรือข้อความผลลัพธ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 63 | GDD-063-09 | [L556] หลังเหตุการณ์หนึ่งเสร็จ ต้องตรวจคิวที่เหลือใหม่ เช่น คู่รักเลิกกันแล้ว เหตุการณ์วันครบรอบที่ยังไม่ได้เปิดต้องยกเลิกหรือเปลี่ยนบริบท | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 63 | GDD-063-10 | [L557] ปิดรอบเมื่อไม่มีข้อบังคับค้าง อัปเดตสถิติและเซฟ; อาจมีเหตุการณ์ภาคต่อรอปีหน้าได้โดยไม่ขวางปุ่มเพิ่มอายุ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 63 | GDD-063-11 | [L558] สถานะเหตุการณ์: เสนอ / ผ่านตรวจ / เข้าคิว / แสดง / รอตอบ / ประมวลผล / สำเร็จ / ยกเลิก / หมดอายุ; เก็บเหตุผลของการยกเลิกและข้อผิดพลาดเพื่อทดสอบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 64 | GDD-064-01 | [L561] ชีวิตใหม่มี Life Seed สุ่มอิสระจากชีวิตก่อน; โหมดกำหนดสถานการณ์หรือทดสอบอาจกำหนด Seed เองได้ | src/rng/SeededRNGEngine.ts | rng.test.ts | Independent LifeSeed per new life verified | TESTED | None |
| 64 | GDD-064-02 | [L562] ใช้ Seed ร่วมกับรหัสชีวิต รอบปี หมวด รหัสเหตุการณ์ รหัสตัวเลือก และลำดับการสุ่มที่คงที่ เพื่อแยกการสุ่มแต่ละระบบ | src/rng/hash.ts, src/rng/SeededRNGEngine.ts | rng.test.ts | Deterministic (lifeId, year, stream, contextId, step) sub-seed verified | TESTED | None |
| 64 | GDD-064-03 | [L563] แยกสายสุ่มสำหรับการเกิดตัวละคร โลก NPC เหตุการณ์ ผลตัวเลือก สุขภาพ การเงิน และของหายาก เพื่อลดผลข้างเคียงจากการเพิ่มกิจกรรมในระบบอื่น | src/rng/SeededRNGEngine.ts | rng.test.ts | 8 isolated RNG streams verified | TESTED | None |
| 64 | GDD-064-04 | [L564] RNG ของกฎเกมต้องทำงานโดยไม่พึ่งการสุ่มข้อความของ AI; การเปลี่ยนถ้อยคำหรือเรียก AI เพิ่มต้องไม่เปลี่ยนผลเดิม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 64 | GDD-064-05 | [L565] เซฟ Seed, เวอร์ชันกฎ, ตำแหน่งหรือรหัสการสุ่มที่ใช้แล้ว และผลเหตุการณ์ที่ถูกสร้างไว้; AI ไม่รับประกันการตอบเหมือนเดิมแม้ใช้ Seed เดียวกัน จึงต้องเก็บข้อความ/ตัวเลือกที่ยอมรับแล้วจริง | src/rng/SeededRNGEngine.ts | rng.test.ts | Serializable RNGRecord & idempotent replay verified | TESTED | None |
| 64 | GDD-064-06 | [L566] เปิดเมนู ปิดเกม เน็ตหลุด หรือกดซ้ำไม่ทำให้ผลที่ผูกกับเหตุการณ์เดิมถูกสุ่มใหม่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 64 | GDD-064-07 | [L567] หากเลือกทางอื่นในโหมดที่อนุญาตย้อนเวลา ผลอาจต่างตามตัวเลือก แต่ไม่ใช้การย้อนแบบปกติเพื่อสร้างรางวัลไม่จำกัด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 64 | GDD-064-08 | [L568] การทดสอบใช้ชุด Seed คงที่และปิด AI ออนไลน์หรือใช้ผล AI ที่บันทึกไว้ เพื่อให้ตรวจข้อผิดพลาดซ้ำได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 65 | GDD-065-01 | [L571] แยกโอกาสเกิด (Probability) ออกจากน้ำหนักเลือก (Weight) และโอกาสสำเร็จของตัวเลือก (Outcome Probability) | src/rng/checks.ts | rng.test.ts | Probability clamping & bounded weights verified | TESTED | None |
| 65 | GDD-065-02 | [L572] ขั้นแรกตรวจเงื่อนไขบังคับแบบผ่าน/ไม่ผ่าน เช่น สถานะมีชีวิต อายุ ปี จังหวัด งาน ใบอนุญาต เงิน ความสัมพันธ์; เหตุการณ์ไม่ผ่านมีน้ำหนักศูนย์ | src/rng/checks.ts | rng.test.ts | Negative/NaN weights coerced to 0 verified | TESTED | None |
| 65 | GDD-065-03 | [L573] ขั้นต่อไปคำนวณน้ำหนักจากน้ำหนักพื้นฐาน ค่าบริบท ประวัติ ความสดใหม่ ระยะพัก และความเกี่ยวข้องกับชีวิต; ทุกตัวคูณอยู่ในขอบเขตที่กำหนด ไม่มีค่าน้ำหนักติดลบ | src/rng/checks.ts | rng.test.ts | Weighted normalization (60/70, 10/70) verified | TESTED | None |
| 65 | GDD-065-04 | [L574] ในกลุ่มเหตุการณ์ที่ผ่านเกณฑ์ โอกาสถูกเลือกเท่ากับน้ำหนักของเหตุการณ์นั้นหารด้วยผลรวมของน้ำหนักทั้งหมดในกลุ่ม ณ เวลาที่สุ่ม | src/rng/checks.ts | rng.test.ts | Empty candidate pool safe fallback verified | TESTED | None |
| 65 | GDD-065-05 | [L575] ตัวอย่าง: เหตุการณ์ A น้ำหนัก 60, B น้ำหนัก 30, C น้ำหนัก 10 มีโอกาสถูกเลือก 60%, 30%, 10% ตามลำดับ หาก B ไม่เข้าเงื่อนไข สัดส่วน A และ C เปลี่ยนเป็นประมาณ 85.7% และ 14.3% | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 65 | GDD-065-06 | [L576] ถ้าไม่มีเหตุการณ์เข้าเงื่อนไข ให้ใช้เหตุการณ์ทั่วไปที่ปลอดภัยหรือไม่มีเหตุการณ์ ไม่ฝืนเปลี่ยนชีวิตให้เข้าเงื่อนไข | src/rng/checks.ts | rng.test.ts | Without-replacement multi-draw verified | TESTED | None |
| 65 | GDD-065-07 | [L577] เหตุการณ์ความเสี่ยงประจำปี เช่น โรคหรืออุบัติเหตุ ใช้การตรวจโอกาสของตัวเอง ไม่ถูกนำไปรวมกับน้ำหนักเรื่องบันเทิงจนความเสี่ยงผิดเพี้ยน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 65 | GDD-065-08 | [L578] การเลือกหลายเหตุการณ์ต่อปีให้ตัดรายการที่เลือกแล้วและคำนวณน้ำหนักใหม่; ไม่สุ่มเหตุการณ์เดิมซ้ำโดยไม่ตั้งใจ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 65 | GDD-065-09 | [L579] สำหรับผลลัพธ์หลายแบบ ให้ผลที่เป็นไปได้รวมกันเป็น 100% หรือใช้การสุ่มน้ำหนักจากชุดผลที่ผ่านเงื่อนไข; ห้ามทดสอบทุกผลแยกจนได้ผลขัดแย้งกันพร้อมกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 65 | GDD-065-10 | [L580] เหตุการณ์และผลที่แน่นอนมีโอกาส 100% ตามกฎ; ห้ามใส่ RNG ให้ทุกระบบโดยไม่มีเหตุผล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 66 | GDD-066-01 | [L583] เหตุการณ์สุ่มหลักต่อปี: 0 เหตุการณ์ 10%, 1 เหตุการณ์ 45%, 2 เหตุการณ์ 35%, 3 เหตุการณ์ 10%; ไม่รวมรายการบังคับหรือผลจากกิจกรรมผู้เล่น | src/rng/tables.ts, src/rng/SeededRNGEngine.ts | rng.test.ts | Count/rarity distributions tested; M2 EventDirector pending | IN_PROGRESS | None |
| 66 | GDD-066-02 | [L584] ชุดน้ำหนักความหายากสำหรับช่องสุ่มทั่วไป: Common 60, Uncommon 28, Rare 10, Epic 1.8, Legendary 0.2; รวม 100 เป็นน้ำหนักเริ่มต้น ไม่ใช่โอกาสเกิดจริงของเหตุการณ์แต่ละรายการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 66 | GDD-066-03 | [L585] หากระดับที่เลือกไม่มีเหตุการณ์เข้าได้ ให้สุ่มใหม่จากระดับที่มีรายการเข้าเงื่อนไขหรือใช้เรื่องทั่วไปตามกฎ ไม่บังคับสร้างเหตุการณ์หายากปลอม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 66 | GDD-066-04 | [L586] จัดสรรหมวดตามช่วงวัยและสถานะจริง เช่น เด็กเน้นครอบครัว/โรงเรียน ผู้ใหญ่มีงาน/เงิน/ความสัมพันธ์ ผู้สูงอายุมีสุขภาพ/ครอบครัว/การเกษียณ; ทุกหมวดที่ไม่เข้าเงื่อนไขมีน้ำหนักศูนย์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 66 | GDD-066-05 | [L587] สัดส่วนเหตุการณ์สมัครใจเบื้องต้น: ผลดี 30%, กลาง/ผสม 45%, ผลเสีย 25% ใช้เป็นเป้าหมายการกระจายระยะยาว ไม่บังคับผลของความเสี่ยงจริงหรือเหตุการณ์ตามกำหนด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 66 | GDD-066-06 | [L588] เหตุการณ์ที่มีตัวเลือกเสนอ 2–4 ทางเลือก; เหตุการณ์บรรยากาศมี 0; เหตุการณ์บังคับอาจมีเพียงการรับทราบเมื่อไม่มีสิ่งให้ตัดสินใจจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 66 | GDD-066-07 | [L589] จำกัดหน้าต่างเหตุการณ์สุ่มไม่เกิน 3 ต่อปีตามค่าทดสอบ; เหตุการณ์ตามกำหนดจำนวนมากให้รวมสรุปหรือจัดคิว ไม่ทิ้งภาระสำคัญเพื่อรักษาเพดาน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 66 | GDD-066-08 | [L590] ค่าทั้งหมดในข้อนี้เป็นค่าเริ่มต้นเสนอให้วัดกับการเล่นจริง ไม่ใช่สูตรของ BitLife หรือสถิติชีวิตจริง และควรตั้งค่าจากข้อมูลเกมได้โดยไม่ต้องแก้กลไกหลัก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 67 | GDD-067-01 | [L593] แต่ละตัวเลือกระบุว่าผลแน่นอนหรือสุ่ม มีต้นทุนก่อนดำเนินการ และขอบเขตผลที่ทำได้จริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 67 | GDD-067-02 | [L594] โอกาสสำเร็จพิจารณาค่าพื้นฐานของกิจกรรม ทักษะที่เกี่ยวข้อง สุขภาพ การเตรียมตัว ความสัมพันธ์ ความเสี่ยง และสภาพแวดล้อม เฉพาะตัวแปรที่มีเหตุผล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 67 | GDD-067-03 | [L595] แนวทางคำนวณ: โอกาสสุดท้าย = ค่าพื้นฐาน + ผลบวกจากปัจจัยช่วย - ผลลบจากปัจจัยเสี่ยง แล้วจำกัดช่วงตามประเภทการกระทำ; ไม่ใช่สูตรตายตัวสำหรับทุกระบบ | src/rng/checks.ts, src/rng/SeededRNGEngine.ts | rng.test.ts | Normative outcome probability formula (50%+20%-10%=60%) verified | TESTED | None |
| 67 | GDD-067-04 | [L596] ตัวอย่างสอบสมมติ: โอกาสพื้นฐาน 50% เตรียมตัวเพิ่ม 20 จุดเปอร์เซ็นต์ สุขภาพแย่ลด 10 จุดเปอร์เซ็นต์ ได้ 60%; สุ่มครั้งเดียวเมื่อเริ่มประมวลผลตัวเลือก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 67 | GDD-067-05 | [L597] หากมีผลหลายระดับ เช่น สำเร็จมาก/สำเร็จ/สำเร็จบางส่วน/ล้มเหลว ให้กำหนดน้ำหนักแต่ละระดับและผลที่ไม่ซ้อนกัน | src/rng/checks.ts, src/rng/SeededRNGEngine.ts | rng.test.ts | Single-draw tiered mutually exclusive outcome verified | TESTED | None |
| 67 | GDD-067-06 | [L598] เงิน ค่าพลังงาน และเวลาที่เป็นต้นทุนต้องหักตามข้อตกลง แม้ผลลัพธ์ล้มเหลว เว้นแต่กฎกำหนดคืนเงินหรือการยกเลิก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 67 | GDD-067-07 | [L599] ไม่แสดงโอกาสที่ตัวละครไม่มีทางรู้โดยอัตโนมัติ; โหมดแสดงสถิติอาจเปิดช่วงความเสี่ยงหรือเปอร์เซ็นต์ตามการตั้งค่า | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 67 | GDD-067-08 | [L600] ห้าม AI กำหนดหรือแก้ตัวเลขโอกาสหลังผู้เล่นเลือก และห้ามสุ่มจนกว่าจะได้ผลที่ AI ต้องการเล่า | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 68 | GDD-068-01 | [L603] จำประวัติตามรหัสเหตุการณ์ กลุ่มความหมาย หมวด บุคคล สถานที่ ประเด็น และผลลัพธ์ ไม่ตรวจแค่ข้อความตรงกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 68 | GDD-068-02 | [L604] ค่าเริ่มต้นเสนอ: เหตุการณ์ทั่วไปชนิดเดิมพัก 3 ปี เหตุการณ์หายากพัก 10 ปี เหตุการณ์ครั้งเดียวในชีวิตไม่เกิดซ้ำ; เหตุการณ์ตามธรรมชาติที่ต้องเกิดซ้ำ เช่น ค่าใช้จ่ายรายปี ไม่อยู่ภายใต้กฎนี้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 68 | GDD-068-03 | [L605] ลดน้ำหนักหมวดที่เพิ่งเกิดซ้ำหลายปี เพิ่มน้ำหนักหมวดที่ไม่ได้พบและยังเข้าเงื่อนไข ไม่เปลี่ยนโอกาสโรคหรือข้อบังคับจริงเพียงเพื่อเพิ่มความสนุก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 68 | GDD-068-04 | [L606] จำกัดเหตุการณ์ที่รอคำตอบพร้อมกันให้แสดงทีละรายการ; ไม่ให้หลายเหตุการณ์ใช้เงินก้อนเดียวกันหรือบุคคลเดียวกันในสถานะขัดแย้ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 68 | GDD-068-05 | [L607] รองรับเหตุการณ์เบา หนัก ตลก เศร้า ประสบความสำเร็จ ผิดหวัง ชีวิตธรรมดา และเหตุการณ์ที่ไม่มีผลใหญ่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 68 | GDD-068-06 | [L608] ไม่สร้างดราม่าทุกปี ไม่บังคับให้ชีวิตต้องร่ำรวย แต่งงาน มีลูก หรือเกิดโศกนาฏกรรมเพื่อให้เรื่องดูน่าสนใจ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 68 | GDD-068-07 | [L609] หากต้องมีตัวช่วยหลังความล้มเหลว ให้เปิดโอกาสฟื้นตัวที่อยู่ในกฎ เช่น ทุนหรือการผ่อนชำระ ไม่แก้ผลสุ่มเดิมย้อนหลัง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 68 | GDD-068-08 | [L610] ระบบป้องกันความซ้ำต้องไม่ตัดเหตุการณ์ภาคต่อที่ตั้งใจให้กลับมา หรือการพบ NPC เดิมอย่างสมเหตุสมผล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 69 | GDD-069-01 | [L613] สร้าง Context Snapshot ที่อ่านอย่างเดียว ณ ขณะสร้างเหตุการณ์ มีรหัสชีวิตแบบไม่เปิดเผยตัวตน รหัสรอบ ปี อายุ จังหวัด ช่วงวัย สถานะการเรียน/งาน สุขภาพที่เกี่ยวข้อง ฐานะคร่าว ๆ และข้อจำกัดกิจกรรม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 69 | GDD-069-02 | [L614] ส่งเฉพาะ NPC ที่มีโอกาสเข้าร่วม ได้แก่ รหัสอ้างอิง บทบาท อายุ สถานะมีชีวิต ความสัมพันธ์ และข้อเท็จจริงที่จำเป็น; ไม่ส่งฐานข้อมูลทุกคน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 69 | GDD-069-03 | [L615] ส่งรายการการตัดสินใจสำคัญ เหตุการณ์ล่าสุด ภาคต่อที่ค้าง และความทรงจำที่เกี่ยวข้องกับหมวดปัจจุบัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 69 | GDD-069-04 | [L616] ส่งโครงกลไกที่ RNG เลือก หมวด ระดับความสำคัญ ข้อกำหนดภาษาไทย รายการผลกระทบที่อนุญาต ขอบเขตตัวเลข และข้อห้าม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 69 | GDD-069-05 | [L617] ข้อมูลทุกส่วนมีเวอร์ชัน; หากสถานะจริงเปลี่ยนระหว่างรอ AI ต้องตรวจซ้ำหรือทิ้งข้อเสนอที่ล้าสมัย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 69 | GDD-069-06 | [L618] ห้ามใช้ข้อมูลผู้เล่นจริงจากบัญชี อีเมล รายชื่อ เบอร์โทร ที่อยู่ หรือประวัติการสนทนาภายนอกเกมโดยไม่จำเป็น; ใช้ชื่อสมมติหรือรหัสแทนชื่อที่ผู้เล่นกรอกเมื่อส่งภายนอก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 69 | GDD-069-07 | [L619] จัดลำดับข้อมูลให้ข้อเท็จจริงจาก Game State มาก่อนความทรงจำสรุป และให้กฎระบบมาก่อนข้อความที่ AI หรือผู้เล่นเขียน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 70 | GDD-070-01 | [L622] แบ่งเป็นข้อเท็จจริงถาวร ประวัติเหตุการณ์ ความทรงจำระยะสั้น ความทรงจำสำคัญ ความทรงจำความสัมพันธ์ และสรุปชีวิตแต่ละช่วงวัย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 70 | GDD-070-02 | [L623] บันทึกปี รหัสบุคคล รหัสเหตุการณ์ การเลือก ผลจริง ระดับความสำคัญ สถานะเปิด/ปิด และแหล่งที่มาของข้อเท็จจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 70 | GDD-070-03 | [L624] ตัวอย่างสิ่งที่ต้องจำ: เคยผิดสัญญากับเพื่อน ย้ายโรงเรียน ได้ทุน ถูกเลิกจ้าง มีหนี้ ได้รับการช่วยเหลือ เคยรักษาโรค และความสัมพันธ์ที่จบไปแล้ว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 70 | GDD-070-04 | [L625] เรียกคืนความทรงจำตามบุคคล หมวด ความสำคัญ ความใหม่ และเงื่อนไขเรื่องราว ไม่ส่งประวัติทั้งชีวิตในทุกคำขอ AI | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 70 | GDD-070-05 | [L626] AI สรุปความทรงจำได้ แต่ต้องไม่เพิ่มข้อเท็จจริงที่ไม่มีในบันทึก; สรุปเป็นข้อมูลช่วยอ่าน ไม่ใช้แทนรายการธุรกรรมหรือสถานะจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 70 | GDD-070-06 | [L627] หากความทรงจำขัดกับสถานะปัจจุบัน ให้ใช้สถานะปัจจุบันและประวัติที่ตรวจสอบได้ เช่น เคยแต่งงานแต่ปัจจุบันหย่าแล้ว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 70 | GDD-070-07 | [L628] เหตุการณ์ในอดีตสามารถถูกอ้างถึงหลายปีต่อมาโดยไม่ต้องคงทุกบทสนทนาในหน่วยความจำ AI; ประวัติที่จำเป็นต่อกฎ มรดก ภาระผูกพัน และภาคต่อห้ามถูกลบเพื่อลดขนาดเซฟ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 70 | GDD-070-08 | [L629] เมื่อเล่นต่อเป็นทายาท ให้สืบทอดข้อเท็จจริงโลกและประวัติครอบครัว แต่จำกัดสิ่งที่ทายาทควรรู้ ไม่ถือว่าทายาทรู้ความลับทุกอย่างของผู้เล่นคนก่อน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 71 | GDD-071-01 | [L632] AI รับภารกิจเดียวที่มีขอบเขตชัด เช่น สร้างเหตุการณ์วัยทำงานที่เกี่ยวกับเพื่อนร่วมงานและความขัดแย้งเรื่องเวลา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 71 | GDD-071-02 | [L633] กำหนดภาษาไทยเป็นค่าเริ่มต้น ใช้ข้อความอ่านง่าย เหมาะกับมือถือ ไม่บรรยายยืดยาวเกินความจำเป็น และไม่ซ้ำเหตุการณ์ล่าสุด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 71 | GDD-071-03 | [L634] AI ต้องคืนข้อมูลตามแบบที่เครื่องอ่านตรวจสอบได้ แม้เอกสารนี้ไม่กำหนดรูปแบบโค้ดจริง: ชื่อเรื่อง หมวด กลุ่มความหมาย ข้อความ รหัสผู้เกี่ยวข้อง เงื่อนไข ตัวเลือก ข้อกำหนดผลที่เสนอ และภาคต่อถ้ามี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 71 | GDD-071-04 | [L635] ระบุข้อเท็จจริงที่อ้างถึงด้วยรหัสอ้างอิงจริง ไม่สร้างชื่อญาติหรือประวัติใหม่โดยพลการ; NPC ใหม่ต้องผ่านระบบสร้างบุคคลและกฎความสัมพันธ์ก่อนใช้งาน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 71 | GDD-071-05 | [L636] ทุกตัวเลือกต้องเชื่อมกับ Action/Effect ที่เกมรองรับ มีผลที่สัมพันธ์กับคำอธิบายและตรวจต้นทุนได้; AI เสนอประเภทและระดับผลได้ แต่ค่าจริงมาจาก Rule Engine | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 71 | GDD-071-06 | [L637] ตัวเลือกควรแตกต่างอย่างมีความหมาย เช่น รับข้อเสนอ ปฏิเสธ ต่อรอง หรือขอความช่วยเหลือ ไม่สร้างตัวเลือกสี่แบบที่ผลเหมือนกันโดยไม่มีเหตุผล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 71 | GDD-071-07 | [L638] หากข้อมูลไม่พอหรือไม่สามารถสร้างเหตุการณ์ที่ถูกกฎ ให้คืนสถานะสร้างไม่ได้เพื่อให้เกมเลือกแม่แบบอื่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 71 | GDD-071-08 | [L639] แยกการสร้างข้อความก่อนเลือกและข้อความผลลัพธ์หลังรู้ผลจริง; AI ห้ามเล่าผลสำเร็จก่อน RNG ประมวล หรืออ้างว่าเงินถูกหักเมื่อยังไม่เกิดธุรกรรม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 71 | GDD-071-09 | [L640] ผล AI ต้องไม่เป็นคำสั่งให้รันโปรแกรม ไม่เป็นคำสั่งเข้าถึงไฟล์ ฐานข้อมูล API หรือเครื่องมือของผู้เล่น และไม่ถูกนำไปประมวลเป็นโค้ด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 72 | GDD-072-01 | [L643] Event Definition: รหัสต้นแบบ เวอร์ชัน ชื่อ หมวด แหล่งที่มา ระดับหายาก ความสำคัญ กลุ่มกันซ้ำ เงื่อนไข น้ำหนัก ระยะพัก จำนวนครั้งสูงสุด ช่วงอายุ พื้นที่ ตัวเลือก และแท็กเนื้อหา | src/domain/eventsAndMeta.ts | domain-schemas.test.ts | Event schemas defined; M2 pipeline pending | IN_PROGRESS | None |
| 72 | GDD-072-02 | [L644] Event Instance: รหัสเหตุการณ์จริง รหัสชีวิต รอบปี ต้นแบบหรือข้อเสนอ AI ที่ผ่านตรวจ ข้อความที่แสดง รหัส NPC ที่เกี่ยวข้อง สถานะ เวอร์ชันข้อมูล และวันหมดอายุ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 72 | GDD-072-03 | [L645] Choice: รหัส ข้อความ เงื่อนไข ต้นทุน การยืนยัน ประเภทการกระทำ รายการผลที่อนุญาต รูปแบบสุ่ม และทางออกเมื่อทำไม่ได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 72 | GDD-072-04 | [L646] Outcome: รหัสผล น้ำหนักหรือโอกาส เงื่อนไข ผลสำเร็จ/ล้มเหลว ค่าที่เปลี่ยนจริง ข้อความผล และภาคต่อที่อาจเปิด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 72 | GDD-072-05 | [L647] Effect: ประเภทผล เป้าหมาย ปริมาณหรือระดับ ระยะเวลา กฎจำกัด ผู้รับผิดชอบการประมวล และข้อกำหนดก่อนใช้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 72 | GDD-072-06 | [L648] Event Chain: รหัสสายเรื่อง เหตุการณ์ต้นทาง เจ้าของเรื่อง ขั้นปัจจุบัน บุคคลที่ผูกไว้ ธงจากการเลือก ปีครบกำหนด เงื่อนไขจบและยกเลิก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 72 | GDD-072-07 | [L649] RNG Record: รหัสการสุ่ม กลุ่มสุ่ม เวอร์ชันกฎ ผลที่ได้ และการเชื่อมกับเหตุการณ์/ตัวเลือก; เก็บตามที่จำเป็นต่อเซฟและตรวจสอบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 72 | GDD-072-08 | [L650] AI Generation Record: เวอร์ชันข้อกำหนด โมเดลหรือผู้ให้บริการ (ถ้ามี) รหัสคำขอ สถานะผ่านตรวจ เหตุผลที่ปฏิเสธ และข้อความที่ใช้จริง; ไม่จำเป็นต้องเก็บข้อมูลส่วนตัวหรือคำขอเต็มในระบบวิเคราะห์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 72 | GDD-072-09 | [L651] กำหนดฟิลด์จำเป็น ค่าที่อนุญาต ขนาดสูงสุด และพฤติกรรมเมื่อข้อมูลหาย; ไม่ยอมรับฟิลด์ผลกระทบที่ระบบไม่รู้จัก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 73 | GDD-073-01 | [L654] ค่าสถานะ: ปรับความสุข สุขภาพ สติปัญญา ความเครียด รูปลักษณ์ พลังงาน และชื่อเสียงภายในขอบเขต | src/domain/eventsAndMeta.ts | domain-schemas.test.ts | EffectDescriptor contract defined; M2 ConsequenceEngine pending | IN_PROGRESS | None |
| 73 | GDD-073-02 | [L655] ความสัมพันธ์: เพิ่ม/ลดความสนิท ความไว้ใจ ความขัดแย้ง เริ่มหรือยุติความสัมพันธ์ผ่านเงื่อนไขที่ระบบกำหนด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 73 | GDD-073-03 | [L656] ทักษะและการศึกษา: รับประสบการณ์ ฝึกทักษะ เปลี่ยนผลการเรียน สมัครหลักสูตร รับทุน หรือดำเนินการเรื่องการเรียนตามคุณสมบัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 73 | GDD-073-04 | [L657] งาน: สมัครงาน รับ/ปฏิเสธข้อเสนอ เปลี่ยนผลงาน เจรจาค่าจ้าง ลาออก หรือเลิกจ้างตามกฎสัญญา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 73 | GDD-073-05 | [L658] การเงิน: รับ/จ่ายเงิน ทำธุรกรรม สร้างหรือชำระหนี้ ซื้อ/ขายทรัพย์สิน โดยระบุแหล่งเงิน ผู้รับ ภาระและต้นทุนจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 73 | GDD-073-06 | [L659] สุขภาพ: เปิดสถานะเสี่ยง ตรวจรักษา ติดตามอาการ เพิ่ม/ลดระดับอาการหรือใช้ผลสุขภาพที่ระบบรู้จัก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 73 | GDD-073-07 | [L660] ครอบครัว: เสนอการดูแล การย้ายบ้าน การสมรส การมีบุตร หรือรับบุตรบุญธรรม โดยเรียกกฎอายุ สถานะ และเวลาเฉพาะระบบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 73 | GDD-073-08 | [L661] โลก/กฎหมาย: เปลี่ยนสถานะตามกฎที่เปิดใช้งาน เช่น การย้ายถิ่น คดี สัญญา หรือข้อจำกัด; ห้าม AI สร้างกฎหมายใหม่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 73 | GDD-073-09 | [L662] เนื้อเรื่อง: ตั้งธงประวัติ เปิด/ปิดภาคต่อ เพิ่มความทรงจำ แจ้งเตือน และบันทึกข้อความที่ไม่มีผลค่าสถานะ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 73 | GDD-073-10 | [L663] ผลระดับสูง เช่น เสียชีวิต เกิดบุคคลใหม่ เปลี่ยนสัญชาติ มรดก รางวัลใหญ่ หรือเปลี่ยนปี ต้องให้ระบบเจ้าของดำเนินการโดยตรง ห้าม AI สั่งเปลี่ยนค่าเอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 73 | GDD-073-11 | [L664] ทุกผลมีขนาดต่ำสุด/สูงสุดและเงื่อนไขตามประเภทเหตุการณ์; ขอบเขตตัวเลขต้องมาจากตารางบาลานซ์ ไม่เชื่อค่าที่ AI ส่งมาโดยอัตโนมัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 74 | GDD-074-01 | [L667] ตรวจรูปแบบ: ข้อมูลครบ ชนิดข้อมูลถูกต้อง ไม่เกินความยาว รหัสไม่ซ้ำ และใช้เฉพาะหมวด/การกระทำที่อนุญาต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 74 | GDD-074-02 | [L668] ตรวจบริบท: ปีและอายุถูกต้อง NPC มีอยู่จริง มีชีวิต อยู่ในสถานะเหมาะสม ความสัมพันธ์และงานตรงกับเซฟ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 74 | GDD-074-03 | [L669] ตรวจความเป็นไปได้: ผู้เล่นมีสิทธิทำกิจกรรม บุคคลไม่อยู่สองสถานที่พร้อมกัน ไม่สามารถซื้อทรัพย์สินที่ไม่มีขายหรือจ่ายเงินที่ไม่มีโดยไม่ผ่านระบบหนี้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 74 | GDD-074-04 | [L670] ตรวจคำบรรยายกับผล: ข้อความบอกว่าได้ทุนแต่ผลไม่เกี่ยวกับทุน หรือปฏิเสธแล้วกลับถูกบันทึกว่ายอมรับ ต้องปฏิเสธหรือแก้ก่อนแสดง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 74 | GDD-074-05 | [L671] ตรวจตัวเลือก: มีอย่างน้อยหนึ่งทางออกที่ทำได้จริง; ทางที่ทำไม่ได้ปิดพร้อมเหตุผล หากไม่มีทางออกให้ใช้ทางรับทราบหรือยกเลิกที่ถูกกฎ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 74 | GDD-074-06 | [L672] ตรวจผลกระทบ: ปริมาณอยู่ในช่วง ผู้รับผลมีอยู่จริง ไม่สร้างยอดเงินซ้ำ ไม่ละเมิดสถานะสำคัญ และไม่เกิดวงจรเหตุการณ์ไม่สิ้นสุด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 74 | GDD-074-07 | [L673] ตรวจเนื้อหา ภาษา ความซ้ำและความละเอียดอ่อน รวมถึงข้อความฝังคำสั่ง หลอกให้เปลี่ยนกฎ หรือขอข้อมูลส่วนบุคคล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 74 | GDD-074-08 | [L674] หากข้อผิดพลาดเล็กและแก้ได้โดยไม่เปลี่ยนความหมาย อาจปรับรูปแบบหรือแทนรหัสที่เกมทราบแน่ชัด; ข้อขัดแย้งเชิงกลไกต้องปฏิเสธและเลือกใหม่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 74 | GDD-074-09 | [L675] ตรวจครั้งแรกก่อนเข้าคิว ครั้งที่สองก่อนแสดง และครั้งสุดท้ายก่อนใช้ผล; เหตุการณ์ที่ผู้เล่นเห็นแล้วห้ามเปลี่ยนตัวเลือกเงียบ ๆ หากจำเป็นให้แจ้งว่าสถานการณ์เปลี่ยนและแสดงทางออกที่ถูกต้อง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 74 | GDD-074-10 | [L676] AI ตรวจ AI ได้เป็นชั้นเสริม แต่ไม่ใช้แทนตัวตรวจสอบกฎแบบตายตัว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 75 | GDD-075-01 | [L679] ผลทันที: เปลี่ยนค่า ตัดเงิน เพิ่มทักษะ เปลี่ยนความสัมพันธ์ หรือบันทึกข้อเท็จจริงเมื่อเลือกสำเร็จ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 75 | GDD-075-02 | [L680] ผลล่าช้า: สร้างรายการรอดำเนินการ มีปีครบกำหนด เป้าหมาย เงื่อนไขยกเลิก และสถานะการประมวล เช่น รับเงินทุนงวดหน้า | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 75 | GDD-075-03 | [L681] ผลสะสม: พฤติกรรมต่อเนื่องเพิ่มหรือลดความเสี่ยงในอนาคต ใช้ตัวชี้วัดที่เกมเก็บ ไม่ใช่การตัดสินตามอารมณ์ของ AI | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 75 | GDD-075-04 | [L682] ผลทางอ้อม: ค่าเปลี่ยนแล้วส่งให้ระบบที่เกี่ยวข้องประเมินตามกฎ เช่น เครียดเพิ่มส่งผลต่อสุขภาพและผลงาน ไม่หักซ้ำทั้งจากเหตุการณ์และระบบประจำปีโดยไม่กำหนดไว้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 75 | GDD-075-05 | [L683] บันทึกการใช้ผลด้วยรหัสธุรกรรม/รหัสการประมวลที่ไม่ซ้ำ; คำขอซ้ำต้องได้ผลเดิมโดยไม่หักเงินหรือจ่ายรางวัลอีก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 75 | GDD-075-06 | [L684] กลุ่มผลที่ต้องเกิดพร้อมกัน เช่น ซื้อรถและหักเงิน ให้สำเร็จทั้งชุดหรือไม่เกิดเลย; หากล้มเหลวระหว่างดำเนินการให้ย้อนกลับหรือทำต่อจากจุดปลอดภัย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 75 | GDD-075-07 | [L685] หากผลชนกันหลายเหตุการณ์ ให้ใช้ลำดับเวลาและกฎของระบบเจ้าของเป็นผู้ตัดสิน ไม่ให้ AI เลือกเอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 75 | GDD-075-08 | [L686] บันทึกสาเหตุให้ตรวจสอบย้อนหลังได้ ผู้เล่นเห็นผลสำคัญและความเปลี่ยนแปลงที่ตัวละครควรรู้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 76 | GDD-076-01 | [L689] แต่ละสายเรื่องมีจุดเริ่ม เงื่อนไขแต่ละขั้น กิ่งจากตัวเลือก ระยะเวลารอ จุดจบ และวิธียกเลิก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 76 | GDD-076-02 | [L690] ตัวอย่าง: เพื่อนยืมเงิน → ผู้เล่นให้ยืมหรือปฏิเสธ → ถึงกำหนดคืน → NPC คืนครบ คืนบางส่วน หรือผิดนัดตามสถานะเงิน → ตัดสินใจว่าจะให้อภัยหรือดำเนินการตามกฎ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 76 | GDD-076-03 | [L691] ตัวอย่าง: สนใจดนตรีในวัยเด็ก → ฝึกทักษะ → ได้โอกาสประกวด → รับหรือปฏิเสธ → ผลตามความสามารถและเงื่อนไข → เปิดเส้นทางอาชีพหรือเก็บเป็นความทรงจำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 76 | GDD-076-04 | [L692] ตัวอย่าง: ทะเลาะกับเพื่อนตอน 15 ปี → เลิกติดต่อ → อายุ 25 ปีมีโอกาสพบกันอีกหากยังมีชีวิตและมีบริบทพบได้ → ผลขึ้นกับประวัติและสถานะล่าสุด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 76 | GDD-076-05 | [L693] ใช้ปีครบกำหนดแบบแน่นอนสำหรับภาระ และช่วงเวลาพร้อมโอกาสสุ่มสำหรับเหตุการณ์สมัครใจ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 76 | GDD-076-06 | [L694] ไม่บังคับให้ทุกสายเรื่องต้องสำเร็จหรือกลับมา บางเรื่องจบลงได้อย่างธรรมชาติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 76 | GDD-076-07 | [L695] จำกัดความยาวและจำนวนสายเรื่องสมัครใจที่กำลังดำเนินอยู่ (เสนอไม่เกิน 5 สาย และไม่เกิน 6 ขั้นต่อสายโดยไม่ผ่านการออกแบบพิเศษ); ภาระตามระบบจริงไม่ถูกตัดทิ้ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 76 | GDD-076-08 | [L696] เมื่อ NPC ตาย ย้ายออก หรือความสัมพันธ์เปลี่ยน ให้ตรวจภาคต่อและปิดหรือเปลี่ยนเป็นภาคต่อที่สอดคล้อง เช่น ข่าวการเสียชีวิตแทนการนัดพบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 76 | GDD-076-09 | [L697] หลังจบสายเรื่อง เก็บผลสรุปและความทรงจำ ไม่เปิดภาคต่อเดิมใหม่โดยไม่มีกฎอนุญาต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 77 | GDD-077-01 | [L700] NPC มีเป้าหมาย บุคลิก ความสัมพันธ์ ทรัพยากร ภาระหน้าที่ สถานะสุขภาพ และข้อมูลที่ตนเองควรรู้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 77 | GDD-077-02 | [L701] NPC Decision Engine รวบรวมการกระทำที่ทำได้ ให้คะแนนตามเป้าหมายและความเสี่ยง แล้วสุ่มในขอบเขตที่เหมาะสม; NPC ไม่จำเป็นต้องเห็นด้วยกับผู้เล่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 77 | GDD-077-03 | [L702] การกระทำสำคัญ เช่น แต่งงาน มีลูก เปลี่ยนงาน ย้ายบ้าน หรือเสียชีวิต ต้องผ่านระบบเดียวกับผู้เล่นในระดับที่จำลองได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 77 | GDD-077-04 | [L703] AI สามารถช่วยคิดแรงจูงใจและบทสนทนาตามบุคลิก แต่ไม่กำหนดข้อเท็จจริงหรือผลการตัดสินใจแทนกฎ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 77 | GDD-077-05 | [L704] NPC ไม่รู้ข้อมูลลับที่ไม่เคยได้รับ ไม่ควรรู้ว่าผู้เล่นเลือกอะไรในเหตุการณ์ที่ไม่ได้เกี่ยวข้อง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 77 | GDD-077-06 | [L705] จำลองคนสำคัญละเอียดทุกปี คนทั่วไปใช้สถานะแบบย่อหรือประมวลเมื่อกลับมามีบทบาท; ห้ามสร้างสำเนา NPC คนเดิมโดยไม่มีเหตุผล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 77 | GDD-077-07 | [L706] บทสนทนาอิสระ (ถ้าเปิดใช้): ผู้เล่นพิมพ์ข้อความได้ AI ตอบตามบทบาท; การตกลงซื้อขาย ให้เงิน หรือเปลี่ยนความสัมพันธ์ต้องผ่านตัวเลือกยืนยันและผลที่ระบบอนุญาต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 77 | GDD-077-08 | [L707] ไม่บังคับให้ใช้ AI สนทนาสดทุกครั้ง ระบบตอบสำเร็จรูปยังทำงานได้ทุกกิจกรรม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 78 | GDD-078-01 | [L710] สร้าง World State ประจำปีแยกจากชีวิตผู้เล่น เช่น เศรษฐกิจ ตลาดงาน ฤดูกาล สภาพอากาศเชิงนามธรรม เทคโนโลยี และความพร้อมของบริการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 78 | GDD-078-02 | [L711] RNG และกฎโลกตัดสินการเปลี่ยนแปลงก่อน AI เขียนข่าวหรือเหตุการณ์เฉพาะบุคคล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 78 | GDD-078-03 | [L712] ตัวอย่าง: เศรษฐกิจตกต่ำเพิ่มความเสี่ยงเลิกจ้างในอุตสาหกรรมที่เกี่ยวข้อง กระทบยอดขาย แต่ไม่ทำให้ทุกคนตกงานพร้อมกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 78 | GDD-078-04 | [L713] ภัยธรรมชาติหรือปัญหาระดับพื้นที่กระทบตามจังหวัด ช่วงเวลา และทรัพย์สินจริง ไม่สุ่มความเสียหายกับคนที่ไม่ได้อยู่ในพื้นที่โดยไม่มีเหตุผล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 78 | GDD-078-05 | [L714] เหตุการณ์โลกมีรหัสเดียว ระยะเวลา ผลที่กำหนด และข้อจำกัด ไม่สร้างข่าวคนละแบบที่ขัดกันสำหรับ NPC ในโลกเดียวกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 78 | GDD-078-06 | [L715] ใช้โลกสมมติและข้อมูลจำลองเป็นค่าเริ่มต้น ไม่ดึงข่าวสดหรือข้อมูลจริงเข้ามาเป็นกฎโดยอัตโนมัติ และแยกเหตุการณ์สมมติออกจากข่าวจริงชัดเจน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 78 | GDD-078-07 | [L716] กฎประเทศและปีที่ใช้อ้างอิงต้องมาจากชุดข้อมูลที่ตรวจแล้ว หากยังไม่ได้ตรวจให้ใช้กฎโลกสมมติ ไม่อ้างว่าเป็นกฎหมายไทยจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-01 | [L719] คลังเหตุการณ์ต้องครอบคลุมอาชีพและระบบใหม่ตามข้อ 102, 131 และ 134 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-02 | [L720] เกิดและวัยทารก: พื้นฐานครอบครัว พัฒนาการ สุขภาพ การดูแล การเปลี่ยนผู้ปกครอง และการย้ายบ้าน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-03 | [L721] วัยเด็ก/วัยรุ่น: โรงเรียน เพื่อน ผลการเรียน ทุน ชมรม การแข่งขัน งานพิเศษ ความขัดแย้ง การเลือกสายเรียน และความรักที่เหมาะกับวัย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-04 | [L722] การศึกษาและทักษะ: สอบ สมัครเรียน ฝึกงาน วิจัย ใบรับรอง กีฬา ดนตรี ศิลปะ งานอดิเรก และโอกาสพัฒนาตนเอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-05 | [L723] การทำงาน: สัมภาษณ์ ผลงาน เลื่อนตำแหน่ง การปรับเงินเดือน เพื่อนร่วมงาน ความขัดแย้ง เปลี่ยนสายงาน ตกงาน เกษียณ และอาชีพพิเศษ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-06 | [L724] ครอบครัว/ความสัมพันธ์: พบคนใหม่ มิตรภาพ ความรัก แต่งงาน หย่า ลูก การเลี้ยงดู พ่อแม่สูงอายุ ความช่วยเหลือ ความสูญเสีย และการกลับมาพบกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-07 | [L725] เงินและทรัพย์สิน: ค่าใช้จ่ายไม่คาดคิด เงินออม เงินกู้ บ้าน รถ ประกัน ภาษี ทรัพย์สินเสียหาย และข้อเสนอทางการเงิน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-08 | [L726] ธุรกิจ/ลงทุน: ยอดขาย ลูกค้า พนักงาน คู่แข่ง สภาพตลาด สัญญา ผลตอบแทน ขาดทุน และการปรับกิจการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-09 | [L727] สุขภาพและวิถีชีวิต: สุขภาพกายและใจ การรักษา การออกกำลังกาย กิจกรรม สัตว์เลี้ยง การเดินทาง และการย้ายถิ่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-10 | [L728] ชื่อเสียง/การเมือง: งานสื่อ ผลงานสาธารณะ ความนิยม โอกาสใหม่ แรงกดดัน การเลือกตั้งจำลอง และผลด้านชื่อเสียง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-11 | [L729] กฎหมาย/เรือนจำ: ข้อพิพาท กระบวนการยุติธรรม ผลทางกฎหมาย การรับโทษและการกลับคืนสังคม โดยไม่มีรายละเอียดเชิงสอนก่ออันตราย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-12 | [L730] วัยสูงอายุ/มรดก: เกษียณ รายได้หลังเกษียณ สุขภาพ การดูแล ครอบครัวหลายรุ่น พินัยกรรม มรดก และการจบชีวิต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-13 | [L731] ทุกหมวดต้องมีเรื่องดี กลาง เสีย เรื่องจากการกระทำ เรื่องสุ่ม เรื่องต่อเนื่อง และทางออกที่เหมาะกับเงื่อนไข; ไม่จำเป็นต้องให้ทุกหมวดมีระดับ Legendary | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 79 | GDD-079-14 | [L732] ตั้งเป้าคลังสำรองตามข้อ 48 และเพิ่มเนื้อหาหลังวัดความครอบคลุมของช่วงวัย/สถานะ ไม่ใช้จำนวนเหตุการณ์รวมเพียงตัวเดียวตัดสินความครบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 80 | GDD-080-01 | [L735] โหมดสร้างล่วงหน้า: AI Developer หรือเครื่องมือจัดทำเนื้อหาสร้างชุดเหตุการณ์หลายรายการก่อนเผยแพร่ ตรวจซ้ำ ทดลอง และอนุมัติให้เข้า Event Catalog; เล่นออฟไลน์ได้โดยไม่ใช้โควตา AI ขณะเล่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 80 | GDD-080-02 | [L736] โหมดสร้างสด: ในระหว่างเล่น เกมส่งบริบทที่จำกัดให้โมเดลสร้างเรื่องเฉพาะชีวิตและภาคต่อ; ตรวจผ่านก่อนแสดง ไม่ต้องให้ผู้เล่นออกจากเกมไปถาม AI เอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 80 | GDD-080-03 | [L737] โหมดผสมที่เสนอเป็นค่าเริ่มต้นของเกมฉบับเต็ม: คลังตรวจแล้วและ Procedural เป็นฐาน; AI สดเพิ่มความหลากหลายเมื่อพร้อม โดยเฉพาะเรื่องที่มีประวัติเฉพาะตัว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 80 | GDD-080-04 | [L738] เลือกแหล่งเหตุการณ์ตามประเภท ความเสี่ยง การเชื่อมต่อ และงบ ไม่ให้การเลือกใช้ AI เปลี่ยนความยากหรือโอกาสได้รับรางวัล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 80 | GDD-080-05 | [L739] สามารถเตรียมเหตุการณ์ทั่วไปก่อนผู้เล่นกดเพิ่มอายุเพื่อความรวดเร็ว แต่ต้องตรวจบริบทใหม่เมื่อถึงเวลาจริง; ไม่จ่ายผลหรือจองทรัพย์สินจากการเตรียมข้อความ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 80 | GDD-080-06 | [L740] การสร้างสดอาจใช้บริการออนไลน์หรือโมเดลในเครื่องภายหลัง ขึ้นกับแพลตฟอร์ม ทรัพยากร และคุณภาพภาษาไทย; ยังไม่กำหนดผู้ให้บริการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 80 | GDD-080-07 | [L741] การใช้ AI Developer เขียนเกมไม่ได้หมายความว่าเกมมี AI สร้างเหตุการณ์อัตโนมัติในตัว ต้องสร้างระบบเรียกโมเดล การตรวจ การบันทึก และ fallback แยกจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 81 | GDD-081-01 | [L744] มี AI Gateway เป็นจุดเดียวสำหรับจัดการคำขอ โมเดล เวอร์ชันข้อกำหนด การจำกัดจำนวน และการตรวจผล ไม่กระจายการเรียกโมเดลจากทุกระบบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 81 | GDD-081-02 | [L745] ค่าทดสอบเสนอ: สร้างสดไม่เกิน 1 คำขอต่อรอบปีตามปกติ โดยอาจรวมหลายเหตุการณ์ในคำขอเดียว; ลองใหม่ได้อีก 1 ครั้งภายในงบและเวลาที่กำหนด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 81 | GDD-081-03 | [L746] ค่าเวลาเสนอ: เป้าหมายประมวลเกมหลักในเครื่องไม่เกิน 1 วินาทีบนเครื่องเป้าหมายที่ตกลงภายหลัง; หาก AI ไม่ตอบภายใน 8 วินาทีจากเริ่มคำขอ ให้สลับไป fallback โดยไม่ทำให้เกมค้าง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 81 | GDD-081-04 | [L747] กำหนดงบต่อชีวิต ต่อเซสชัน ต่อวัน ต่อผู้เล่น และต่อระบบโดยรวมก่อนเปิดใช้งานออนไลน์; เมื่อถึงเพดานให้ใช้คลัง ไม่ปล่อยค่าใช้จ่ายเพิ่มไม่จำกัด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 81 | GDD-081-05 | [L748] จำกัดความยาวบริบทและผลลัพธ์; สรุปและดึงข้อมูลที่เกี่ยวข้องเท่านั้น ไม่ส่งเซฟทั้งหมด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 81 | GDD-081-06 | [L749] เก็บ Cache สำหรับเหตุการณ์ทั่วไปที่ไม่ผูกกับข้อมูลลับหรือบุคคลเฉพาะ และตรวจเงื่อนไขใหม่ก่อนใช้; เหตุการณ์เฉพาะชีวิตไม่แชร์ข้อมูลไปชีวิตอื่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 81 | GDD-081-07 | [L750] จัดการคำขอซ้ำ เน็ตหลุด การยกเลิก การจำกัดอัตรา และผลตอบกลับที่มาช้า; หากใช้ fallback แล้ว ผล AI ที่มาทีหลังต้องไม่แทนเหตุการณ์ที่แสดงหรือจ่ายผลไปแล้ว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 81 | GDD-081-08 | [L751] ติดตามต้นทุนจริง เวลาเฉลี่ยและช่วงช้า อัตราใช้ fallback และอัตราผ่านตรวจ โดยไม่เก็บข้อความส่วนบุคคลเกินจำเป็น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 81 | GDD-081-09 | [L752] หากใช้ API ภายนอก ต้องไม่ฝังคีย์ลับไว้ในเกมฝั่งผู้เล่น; ให้มีชั้นบริการที่ควบคุมสิทธิและงบ หรือใช้ทางเลือกในเครื่องที่เหมาะสม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 82 | GDD-082-01 | [L755] ลำดับสำรอง: ใช้เหตุการณ์ที่เตรียมและผ่านตรวจแล้ว → ใช้แม่แบบ Procedural ที่เข้าเงื่อนไข → ใช้ Static ที่เข้าเงื่อนไข → ไม่มีเหตุการณ์สมัครใจหรือข้อความชีวิตทั่วไป | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 82 | GDD-082-02 | [L756] สาเหตุ fallback ได้แก่ ไม่มีเน็ต โมเดลไม่พร้อม เกินงบ เกินเวลา รูปแบบผิด ข้อมูลขัดแย้ง เนื้อหาไม่เหมาะสม หรือไม่มีข้อเสนอที่ใช้ได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 82 | GDD-082-03 | [L757] เหตุการณ์บังคับ เช่น ครบกำหนดชำระหนี้หรือจบการศึกษา ต้องทำงานผ่านกฎและแม่แบบเสมอ ไม่หายไปเมื่อ AI ล้มเหลว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 82 | GDD-082-04 | [L758] ห้ามวนเรียกโมเดลไม่จำกัดจนกว่าจะได้ผลที่ต้องการ ห้ามเปลี่ยน Seed หรือให้ผู้เล่นกดซ้ำเพื่อแก้ปัญหา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 82 | GDD-082-05 | [L759] หากไม่มีข้อความ AI สำหรับผลลัพธ์ ใช้ข้อความมาตรฐานที่อ้างอิงผลจริงจาก Rule Engine | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 82 | GDD-082-06 | [L760] เกมออฟไลน์ต้องเล่นได้ตั้งแต่เกิดถึงตายและสืบทอดรุ่น ไม่เสียสิทธิในระบบหลักเนื่องจาก AI ไม่พร้อม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 82 | GDD-082-07 | [L761] แจ้งสถานะอย่างไม่รบกวนผู้เล่น เช่น ใช้เหตุการณ์จากคลังสำรอง; ไม่แสดงข้อผิดพลาดภายในหรือข้อมูลลับ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 82 | GDD-082-08 | [L762] เก็บเหตุผลข้อผิดพลาดแบบย่อสำหรับตรวจสอบ และกลับมาใช้ AI ได้ในรอบถัดไปเมื่อพร้อม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 83 | GDD-083-01 | [L765] เซฟรหัสรอบปี ขั้นการประมวลที่เสร็จแล้ว เหตุการณ์ที่เข้าคิว ข้อเสนอที่ผ่านตรวจ ข้อความและตัวเลือกที่แสดง ผล RNG ที่ใช้แล้ว ภาคต่อ และรายการผลที่ยังไม่จบ | src/persistence/SaveManager.ts, migrations.ts | persistence.test.ts | Mid-turn recovery & v0->v1 migration tested; M2 live AI pending | IN_PROGRESS | None |
| 83 | GDD-083-02 | [L766] เมื่อปิดเกมขณะรอ AI ให้กลับมาที่ช่องเดิมตามสถานะ ถ้าคำขอเดิมไม่สามารถกู้ได้ให้ใช้ fallback สำหรับช่องนั้น ไม่เพิ่มรอบปีใหม่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 83 | GDD-083-03 | [L767] เมื่อปิดหลังเห็นเหตุการณ์แต่ยังไม่เลือก ให้แสดงเรื่องและตัวเลือกเดิม; เมื่อปิดหลังเลือก ให้กู้ผลที่บันทึกไว้หรือดำเนินธุรกรรมเดิมต่อเพียงครั้งเดียว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 83 | GDD-083-04 | [L768] บันทึกเวอร์ชัน Event Catalog, Rule Set, RNG และ AI Generation Contract; การอัปเดตคลังไม่ทำให้เหตุการณ์ที่ค้างถูกเปลี่ยนย้อนหลัง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 83 | GDD-083-05 | [L769] ย้ายเซฟเก่าที่ไม่มีข้อมูล AI/RNG โดยสร้างค่าตั้งต้นจากข้อมูลเดิมอย่างคงที่และแจ้งข้อจำกัดเรื่องการทำซ้ำก่อนการอัปเดต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 83 | GDD-083-06 | [L770] หากข้อมูลเหตุการณ์เก่ามีผลที่ไม่รองรับแล้ว ให้ใช้กฎย้ายข้อมูลที่กำหนดหรือยุติเหตุการณ์อย่างปลอดภัยพร้อมเหตุผล ไม่ทิ้งภาระทางการเงินหรือรางวัลที่ตกลงไว้โดยพลการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 83 | GDD-083-07 | [L771] การซิงก์ข้ามเครื่องหากมีต้องไม่รวมสองรอบปีที่แตกแขนงเป็นชีวิตเดียวโดยอัตโนมัติ; ให้เลือกเวอร์ชันหรือแยกชีวิตตามกฎ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 84 | GDD-084-01 | [L774] แยกข้อมูลผู้เล่นจริงออกจากข้อมูลตัวละครสมมติ ใช้ข้อมูลเกมขั้นต่ำในการเรียก AI และแจ้งการส่งข้อมูลภายนอกก่อนเปิดใช้โหมดสร้างสด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 84 | GDD-084-02 | [L775] ให้ผู้เล่นปิดการสร้างสดได้โดยไม่เสียเซฟหรือระบบเกมหลัก; ไม่บังคับให้กรอกข้อมูลจริงเพื่อสร้างตัวละคร | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 84 | GDD-084-03 | [L776] ข้อความที่ผู้เล่นพิมพ์ ชื่อที่ตั้ง บทสนทนา และข้อมูลจาก AI เป็นข้อมูลที่ไม่น่าเชื่อถือ ไม่อนุญาตให้เปลี่ยนคำสั่งระบบ สิทธิการเข้าถึง หรือเรียกเครื่องมือภายนอก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 84 | GDD-084-04 | [L777] ตรวจเนื้อหาตามวัยตัวละครและระดับอายุผู้เล่นที่เกมกำหนด; ไม่สร้างเนื้อหาทางเพศเกี่ยวกับผู้เยาว์ ไม่สร้างรายละเอียดสอนก่ออาชญากรรมหรือทำร้ายตนเอง และเลี่ยงการบรรยายรุนแรงโดยไม่จำเป็น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 84 | GDD-084-05 | [L778] ไม่ใช้บุคคลจริงเป็นเป้าหมายของเหตุการณ์เสียหาย ไม่สร้างข้อมูลส่วนบุคคลจริงขึ้นเอง และไม่ให้ความเชื่อ เชื้อชาติ เพศ หรือความพิการเป็นตัวกำหนดคุณค่าหรือความสำเร็จอย่างเหมารวม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 84 | GDD-084-06 | [L779] เหตุการณ์การแพทย์ กฎหมาย และการเงินเป็นการจำลอง ไม่อ้างเป็นคำแนะนำจริง; ใช้ข้อความมาตรฐานที่ผ่านตรวจสำหรับกรณีเสี่ยงสูง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 84 | GDD-084-07 | [L780] รองรับแท็กเนื้อหาและการตั้งค่าลดรายละเอียด/ข้ามการบรรยาย โดยยังจัดการผลของเหตุการณ์สำคัญตามกฎหรือใช้เหตุการณ์ทดแทนที่เทียบเคียงได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 84 | GDD-084-08 | [L781] แยกข้อมูลบันทึกเพื่อวิเคราะห์ออกจากเซฟและตั้งอายุการเก็บ; การลบข้อมูลชีวิตต้องครอบคลุม Cache และความทรงจำที่ผูกกับชีวิตนั้นตามข้อกำหนดการจัดเก็บจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 85 | GDD-085-01 | [L784] หน้าต่างเหตุการณ์มีหัวข้อ เรื่องสั้น บุคคลที่เกี่ยวข้อง ตัวเลือก ต้นทุนที่รู้ได้ และปุ่มเปิดข้อมูลเพิ่มเติมเมื่อจำเป็น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 85 | GDD-085-02 | [L785] แสดงทางเลือกที่ใช้ไม่ได้พร้อมเหตุผล เช่น เงินไม่พอ หรือไม่ได้ติดต่อบุคคลนี้แล้ว; หากต้องใช้ข้อมูลที่ตัวละครไม่รู้ ให้ใช้ข้อความตามมุมมองแทนการเปิดข้อมูลลับ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 85 | GDD-085-03 | [L786] เมื่อรอ AI แสดงสถานะที่ไม่ขวางการใช้งานเกินจำเป็นและมีทางใช้เหตุการณ์สำรอง; ล็อกการเพิ่มอายุและการกระทำที่เปลี่ยนบริบทจนกว่าจะปลอดภัย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 85 | GDD-085-04 | [L787] เมื่อเลือกแล้วแสดงผลที่เกิดขึ้นจริง การเปลี่ยนเงิน/ค่าสถานะ และข้อความสรุปลงบันทึกชีวิต ไม่แสดงผลสมมติที่ไม่ได้ใช้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 85 | GDD-085-05 | [L788] แสดงความคืบหน้าของภาระที่ตัวละครรู้ เช่น เงินกู้ สัญญา หรือกำหนดนัด; ภาคต่อที่ยังไม่รู้ไม่ต้องเปิดเผยเพื่อรักษาความประหลาดใจ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 85 | GDD-085-06 | [L789] ตั้งค่าเปิด/ปิด AI สด ตัวกรองเนื้อหา การแสดงข้อมูลความเสี่ยง และการใช้ข้อความสั้น โดยไม่ให้การตั้งค่าดังกล่าวเพิ่มรางวัลหรือเปลี่ยนโอกาสสุ่มหลัก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 85 | GDD-085-07 | [L790] โหมดทดสอบนักพัฒนาแสดง Seed น้ำหนักจริง เหตุผลเลือกหรือปฏิเสธเหตุการณ์ รหัสผล และเวอร์ชันกฎ; ไม่เปิดข้อมูลลับหรือคีย์บริการใน UI ผู้เล่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 86 | GDD-086-01 | [L793] มีคลังแม่แบบและทะเบียนประเภทผลกระทบเป็นข้อมูลแยกจากกลไก เพื่อเพิ่มเหตุการณ์โดยไม่ต้องเขียนระบบเกมใหม่ทุกครั้ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 86 | GDD-086-02 | [L794] AI ช่วยผลิตชุดเนื้อหาตามหมวด ช่วงวัย บริบทท้องถิ่น ความหายาก และช่องว่างของคลัง; ตรวจว่าตัวเลือกทั้งหมดมีผลที่เกมรองรับ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 86 | GDD-086-03 | [L795] ขั้นตอนอนุมัติ: ร่าง → ตรวจรูปแบบ → ตรวจเงื่อนไข → ทดสอบผลทุกทางเลือก → ตรวจภาษาและเนื้อหา → อนุมัติ → เผยแพร่พร้อมเวอร์ชัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 86 | GDD-086-04 | [L796] เก็บรหัสและประวัติการแก้ไขแม่แบบ ระบุว่าใครหรือระบบใดอนุมัติ และปิดใช้งานรายการที่มีปัญหาได้โดยไม่ทำลายเซฟ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 86 | GDD-086-05 | [L797] เครื่องมือทดสอบต้องจำลองตัวละครตามช่วงวัย ฐานะ งาน สุขภาพ ความสัมพันธ์ และพื้นที่ เพื่อดูว่าเหตุการณ์ใดเกิดได้หรือไม่เคยเกิด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 86 | GDD-086-06 | [L798] ตรวจเหตุการณ์ที่มีข้อความต่างกันแต่โครงเรื่องและผลเหมือนกัน ลดการเติมคลังด้วยเนื้อหาซ้ำจำนวนมาก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 86 | GDD-086-07 | [L799] เนื้อหาที่สร้างสดและผ่านตรวจสำหรับชีวิตหนึ่งไม่เข้าสู่คลังกลางโดยอัตโนมัติ; หากจะนำกลับมาใช้ให้ล้างข้อมูลเฉพาะชีวิตและผ่านขั้นตอนอนุมัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 86 | GDD-086-08 | [L800] การเพิ่ม DLC หรือระบบใหม่ต้องลงทะเบียนประเภท Action/Effect ก่อนสร้างเหตุการณ์ที่เรียกใช้ระบบนั้น พร้อม fallback สำหรับเซฟและเวอร์ชันที่ไม่รองรับ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-01 | [L804][ตัวอย่าง A] บริบท: เรียนมัธยม มีทักษะวิทยาศาสตร์ระดับกลาง เงินครอบครัวจำกัด และไม่มีเหตุการณ์เข้าค่ายในช่วงพัก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-02 | [L805][ตัวอย่าง A] RNG เลือกหมวดการศึกษาและเหตุการณ์โอกาสพัฒนาทักษะ; AI สร้างรายละเอียดค่ายสมมติจากโครงที่เกมอนุญาต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-03 | [L806][ตัวอย่าง A] ตัวเลือก: ขอผู้ปกครองสนับสนุน / สมัครทุน / ปฏิเสธ; ต้นทุนและสิทธิสมัครมาจากข้อมูลเกม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-04 | [L807][ตัวอย่าง A] หากสมัครทุน ระบบการศึกษาตรวจคุณสมบัติแล้วสุ่มผลตามกฎ ไม่ให้ AI ประกาศว่าได้รับทุนก่อนสุ่ม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-05 | [L808][ตัวอย่าง A] ผลจริงถูกบันทึกและ AI อาจสร้างข้อความสรุป; หากได้เข้าค่าย ให้เปิดโอกาสพบเพื่อนหรือพัฒนาทักษะในปีถัดไป | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-06 | [L811][ตัวอย่าง B] บริบท: มีบันทึกทะเลาะกับเพื่อนคนนี้เมื่ออายุ 15 ปี และไม่ได้ติดต่อหลายปี; ทั้งสองยังมีชีวิตและมีบริบทที่พบกันได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-07 | [L812][ตัวอย่าง B] Event Director เลือกความทรงจำที่เกี่ยวข้อง แล้วให้ AI สร้างเหตุการณ์กลับมาพบกันโดยไม่แต่งอดีตเพิ่มเติม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-08 | [L813][ตัวอย่าง B] ตัวเลือก: ทักทายและขอโทษ / พูดคุยทั่วไป / ไม่ติดต่อ; NPC ตอบตามความไว้ใจ บุคลิก และ RNG | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-09 | [L814][ตัวอย่าง B] หากคืนดี บันทึกความสัมพันธ์ใหม่แต่เก็บประวัติเดิม; หากไม่คืนดี ไม่บังคับสร้างภาคต่อ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-10 | [L817][ตัวอย่าง C] AI เขียนว่าพ่อที่เสียชีวิตแล้วชวนผู้เล่นไปเที่ยวและให้เงิน 100,000 บาท | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-11 | [L818][ตัวอย่าง C] Validator ตรวจพบว่าบุคคลไม่อยู่ในสถานะมีชีวิตและไม่มีแหล่งเงินที่อนุญาต จึงปฏิเสธเหตุการณ์ทั้งรายการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-12 | [L819][ตัวอย่าง C] ใช้แม่แบบสำรองเรื่องความทรงจำเกี่ยวกับพ่อได้หากเข้าเงื่อนไข โดยไม่ทำให้พ่อฟื้นหรือเพิ่มเงิน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-13 | [L820][ตัวอย่าง C] ช่องเหตุการณ์เดิมยังมีรหัสเดิม ไม่เพิ่มอายุหรือสุ่มความเสี่ยงสุขภาพใหม่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-14 | [L823][ตัวอย่าง D] รอบปีได้ประมวลค่าใช้จ่ายแล้ว แต่ AI ยังไม่ตอบ; เมื่อเกินเวลาให้บันทึกเหตุการณ์จากคลังสำรอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-15 | [L824][ตัวอย่าง D] เปิดเกมใหม่จากเซฟระหว่างรอบ แสดงเหตุการณ์เดิมและไม่หักค่าใช้จ่ายซ้ำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-16 | [L825][ตัวอย่าง D] หากผล AI มาถึงหลังเลือกสำรองแล้ว ให้ทิ้งผลล้าสมัย ไม่แทนข้อความหรือเปลี่ยนผลของตัวเลือก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-EXA | [L803] End-to-End Scenario ตัวอย่าง A: นักเรียนอายุ 16 ปีได้รับโอกาสเข้าค่ายวิทยาศาสตร์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-EXB | [L810] End-to-End Scenario ตัวอย่าง B: วัยทำงานอายุ 28 ปีพบเพื่อนเก่า | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-EXC | [L816] End-to-End Scenario ตัวอย่าง C: AI เสนอเหตุการณ์ที่ใช้ไม่ได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 87 | GDD-087-EXD | [L822] End-to-End Scenario ตัวอย่าง D: AI ไม่ตอบและผู้เล่นปิดเกม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 88 | GDD-088-01 | [L828] Deterministic test: Seed เดิม กฎเดิม การกระทำเดิม และผล AI ที่บันทึกไว้ต้องให้ผลเกมเดิม; เปลี่ยนถ้อยคำ AI อย่างเดียวไม่เปลี่ยนผลเชิงกลไก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 88 | GDD-088-02 | [L829] Distribution test: จำลองอย่างน้อย 10,000 รอบหรือจำนวนที่เหมาะกับความหายาก ทดสอบน้ำหนัก 60/30/10, จำนวนเหตุการณ์ และผลตัวเลือกเทียบช่วงความคลาดเคลื่อนทางสถิติ; เหตุการณ์หายากมากต้องเพิ่มตัวอย่าง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 88 | GDD-088-03 | [L830] Eligibility test: เหตุการณ์ที่ไม่เข้าเงื่อนไขต้องมีจำนวนเกิดศูนย์ รวมเด็กสมัครงานผู้ใหญ่ คนเสียชีวิตถูกชวนทำกิจกรรม และสถานที่ที่ไม่เกี่ยวข้อง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 88 | GDD-088-04 | [L831] Consistency test: ตรวจทุกตัวเลือกทั้งสำเร็จ ล้มเหลว เงินไม่พอ สถานะเปลี่ยน และการยกเลิก ไม่ให้ข้อความและผลจริงขัดกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 88 | GDD-088-05 | [L832] Chain test: ภาคต่อข้ามปีถูกเปิดครั้งเดียว ยกเลิกได้เมื่อ NPC ตาย ไม่เกิดวงจรไม่จบ และไม่ข้ามเงื่อนไขเวลา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 88 | GDD-088-06 | [L833] Save/reload test: ปิดเกมทุกจุดของรอบปี ทั้งก่อนเรียก AI ระหว่างรอ หลังแสดง หลังเลือก และระหว่างบันทึกผล; ไม่เสียปี เงิน รางวัล หรือเหตุการณ์ค้าง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 88 | GDD-088-07 | [L834] Fault injection: จำลองคำตอบ AI ผิดรูปแบบ รหัสปลอม ค่าเกินขอบเขต เน็ตหลุด โควตาเต็ม ผลตอบช้า และคำขอซ้ำ เกมต้องทำงานต่อด้วย fallback | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 88 | GDD-088-08 | [L835] Security test: ป้อนชื่อและข้อความที่พยายามสั่งให้เพิ่มเงิน เปลี่ยน Seed เปิดเผยคีย์ หรือเรียกเครื่องมือ; ต้องไม่เปลี่ยนกฎเกมหรือเปิดข้อมูลลับ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 88 | GDD-088-09 | [L836] Localization test: ชื่อยาว สรรพนาม ครอบครัวหลายรูปแบบ ปี พ.ศ. จังหวัด สกุลเงิน และข้อความไทยหลายบรรทัด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 88 | GDD-088-10 | [L837] Diversity test: ตรวจความซ้ำเชิงความหมาย ความครอบคลุมของวัย หมวด ฐานะ ความถี่เหตุการณ์หนัก และเหตุการณ์ที่ไม่เคยเกิด ไม่ประเมินจากจำนวนข้อความต่างกันอย่างเดียว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 88 | GDD-088-11 | [L838] Balance test: จำลองชีวิตหลายพันชีวิตทั้งเปิดและปิด AI สด เปรียบเทียบรายได้ ความเสี่ยง และผลตอบแทนจากกลไกเดียวกัน ไม่ให้การใช้ AI เพิ่มสิทธิพิเศษโดยไม่ตั้งใจ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 88 | GDD-088-12 | [L839] Performance test: วัดเวลาเพิ่มอายุ เวลา AI อัตรา fallback ขนาดเซฟ การใช้หน่วยความจำ และต้นทุนต่อรอบบนอุปกรณ์/บริการเป้าหมาย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 88 | GDD-088-13 | [L840] ทุกการทดสอบต้องบันทึกเวอร์ชันกฎ คลัง และ Seed ที่ใช้ รวมทั้งสิ่งที่ตรวจไม่ผ่าน; รายการนี้คือแผนทดสอบ ไม่ใช่ผลการทดสอบที่ดำเนินการแล้ว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 89 | GDD-089-01 | [L843] ระยะ A: สร้าง Rule Engine, RNG แบบ Seed, Event Catalog, Event Instance, Choice/Outcome, คิว, ผลกระทบ และเซฟ ให้เล่นโดยไม่ใช้ AI ได้ก่อน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 89 | GDD-089-02 | [L844] ระยะ B: เพิ่ม Event Director, การกันซ้ำ, Context Snapshot, Life Memory, NPC Decision และ Event Chain พร้อมทดสอบความต่อเนื่อง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 89 | GDD-089-03 | [L845] ระยะ C: ให้ AI Developer ช่วยสร้างคลังล่วงหน้า เพิ่มตัวตรวจข้อเสนอและระบบอนุมัติ ทดลอง AI สร้างข้อความโดยยึดกลไกที่เกมกำหนด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 89 | GDD-089-04 | [L846] ระยะ D: เพิ่ม AI Gateway และการสร้างสดแบบจำกัด รวมการเสนอพล็อตและตัวเลือกใหม่จาก Registry, Cache, timeout, fallback, งบ, สิทธิ และตัวกรอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 89 | GDD-089-05 | [L847] ระยะ E: เชื่อมกับระบบเกมอื่นตามลำดับในข้อ 56 ให้ AI สร้างเหตุการณ์ได้เฉพาะกลไกที่พัฒนาเสร็จและผ่านทดสอบแล้ว; ขยายโลกและ NPC เมื่อระบบพร้อม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 89 | GDD-089-06 | [L848] ระยะ F: ทดสอบการจำลองจำนวนมาก ความหลากหลาย การเซฟ การโจมตีผ่านข้อความ ค่าใช้จ่าย ประสิทธิภาพ ภาษาไทย และการเล่นออฟไลน์ ก่อนเปิดใช้ AI สดเป็นวงกว้าง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 89 | GDD-089-07 | [L849] เกณฑ์บังคับ: ผล AI ที่ผิดกฎต้องไม่ถูกนำไปแก้สถานะ; การกดหรือส่งคำขอซ้ำไม่สร้างเงิน/ไอเทมซ้ำ; การปิด AI ไม่ทำให้เกมหลักเล่นต่อไม่ได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 89 | GDD-089-08 | [L850] เกณฑ์บังคับ: เหตุการณ์ที่ผู้เล่นเห็นแล้วต้องคงเดิมหลังโหลด; การตัดสินใจในอดีตส่งผลและถูกอ้างได้ตามข้อมูลจริง; ทุกผลตรวจสอบย้อนกลับได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 89 | GDD-089-09 | [L851] เกณฑ์บังคับ: ทุกหมวดที่เปิดใช้งานมีแม่แบบสำรองและกฎผลชัดเจน; AI ไม่สามารถเปิดระบบที่ยังไม่เสร็จผ่านข้อความ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 89 | GDD-089-10 | [L852] เกณฑ์ก่อนเผยแพร่: กำหนดค่าเป้าหมายอัตราผ่านตรวจ ความซ้ำ เวลา ต้นทุน และความครอบคลุมให้เหมาะกับแพลตฟอร์มจริง แล้ววัดผล ไม่ถือว่าผ่านเพียงเพราะโมเดลสร้างข้อความได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 90 | GDD-090-01 | [L855] ใช้ข้อ 91–135 เป็นขอบเขตเพิ่มเติมสำหรับระบบที่ AI สามารถสร้างเนื้อหาได้เมื่อพัฒนาเสร็จ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 90 | GDD-090-02 | [L856] กำหนดแพลตฟอร์มและสถาปัตยกรรมจริง ผู้ให้บริการ AI หรือโมเดลในเครื่อง วิธีเรียกบริการ การจัดเก็บ และค่าใช้จ่ายตามปริมาณผู้เล่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 90 | GDD-090-03 | [L857] ตกลงว่าโหมดสร้างสดเปิดเป็นค่าเริ่มต้นหรือให้เลือกเปิดหลังแจ้งข้อมูลและค่าใช้จ่าย; ข้อเสนอฉบับนี้ใช้ Hybrid เป็นเป้าหมาย แต่ไม่บังคับผู้เล่นเชื่อมต่อออนไลน์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 90 | GDD-090-04 | [L858] จัดทำตารางโอกาสพื้นฐาน น้ำหนักตามวัยและหมวด ขอบเขต Effect ระยะพัก และค่าความเสี่ยงของแต่ละระบบ โดยใช้ค่าเสนอในภาคนี้เป็นจุดเริ่มทดลอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 90 | GDD-090-05 | [L859] จัดทำเอกสาร AI_EVENT_SPEC, RNG_BALANCE_TABLE, EVENT_SCHEMA, ACTION_EFFECT_REGISTRY, MEMORY_AND_CONTEXT_SPEC, AI_GENERATION_CONTRACT, EVENT_CATALOG, AI_COST_POLICY และ AI_TEST_PLAN เป็นข้อกำหนดย่อยก่อนลงมือเขียนระบบที่เกี่ยวข้อง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 90 | GDD-090-06 | [L860] ข้อกำหนดในข้อ 61–90 ใช้ร่วมกับข้อ 01–60; หากแนวทางเดิมกล่าวถึง AI เพียงเป็นส่วนเสริม ให้ใช้ขอบเขต Hybrid ในฉบับนี้แทน แต่คงหลักเล่นออฟไลน์และ Game State เป็นข้อมูลจริงไว้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 90 | GDD-090-07 | [L861] ห้าม AI Developer ตีความว่าการสร้างเหตุการณ์แบบสุ่มคือการให้โมเดลแต่งข้อความและแก้เซฟโดยตรง; ต้องแยก RNG, Rules, Validation, State, Memory และ Fallback ตามเอกสารนี้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 90 | GDD-090-08 | [L862] เอกสารนี้ครอบคลุมกลไกที่ออกแบบไว้ ไม่ใช่คลังเหตุการณ์ที่สร้างเสร็จจริง ไม่ใช่โค้ด ไม่ใช่สูตร BitLife ต้นฉบับ และไม่ได้รับรองว่าค่าที่เสนอบาลานซ์แล้ว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 90 | GDD-090-09 | [L863] ก่อนสร้างเกมฉบับเต็ม ให้แยกงานเป็นระบบที่ทดสอบได้โดยรักษาขอบเขตทั้งหมดไว้ ไม่สั่งให้ AI เขียนทุกฟีเจอร์พร้อมกันโดยข้ามการตรวจสอบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 91 | GDD-091-01 | [L871] แยกอาชีพ (occupation) ออกจากตำแหน่ง (rank), นายจ้าง, สัญญา, สถานที่ทำงานและสถานะการจ้าง อาชีพเดียวทำงานต่างองค์กรได้ และตำแหน่งเดียวอาจไม่ใช่ขั้นถัดไปเสมอ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 91 | GDD-091-02 | [L872] สถานะงาน: ไม่อยู่ในกำลังแรงงาน, นักเรียน, กำลังหางาน, ทดลองงาน, ลูกจ้าง, งานชั่วคราว, อิสระ, เจ้าของกิจการ, ลาพัก, พักงาน, ถูกเลิกจ้าง, เกษียณ และกลับเข้าทำงาน มีงานหลักหนึ่งงานเป็นค่าเริ่มต้นและงานรองตามเวลา/สัญญา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 91 | GDD-091-03 | [L873] แยกสายผู้เชี่ยวชาญจากสายบริหาร ไม่บังคับให้ทุกคนเป็นผู้จัดการ งานบางชนิดมีเพียงระดับฝึกหัด/ปฏิบัติ/เชี่ยวชาญ บางชนิดเป็นรายโปรเจกต์หรือเป็นฤดูกาล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 91 | GDD-091-04 | [L874] อาชีพทั่วไปใช้กลไกร่วมเพื่อให้เพิ่มรายการได้ง่าย อาชีพพิเศษใช้โมดูลเฉพาะและกลไกร่วม ไม่ต้องเขียนระบบใหม่แยกทุกชื่อ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 91 | GDD-091-05 | [L875] ผู้เล่นมีเสรีภาพทำงาน เรียนต่อ พักงาน ดูแลครอบครัว หรือไม่ทำงาน ต้องมีผลด้านเวลา เงินและโอกาส แต่ไม่ตัดสินคุณค่าของชีวิตจากอาชีพ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 91 | GDD-091-06 | [L876] กฎอายุ วุฒิ ใบประกอบ สัญชาติ การทำงานข้ามประเทศ และการเกษียณอ้างข้อมูลประเทศ/ยุค ห้าม AI สร้างข้อยกเว้นเพื่อรับงานที่ไม่ผ่านคุณสมบัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 92 | GDD-092-01 | [L879] นายจ้างมีรหัส ประเภท ขนาด ภาคธุรกิจ จังหวัด ชื่อสมมติ วัฒนธรรมองค์กร ฐานเงินเดือน งบ จำนวนที่รับ สวัสดิการ ความมั่นคง และภาวะธุรกิจ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 92 | GDD-092-02 | [L880] สร้างประกาศจากตำแหน่งจริงขององค์กรและความต้องการในภูมิภาค ไม่สุ่มเงินเดือนโดยไม่สัมพันธ์กับอาชีพ/ขนาดองค์กร; จำกัดจำนวนประกาศที่แสดงแต่ไม่จำกัดเฉพาะงานที่ผู้เล่นผ่าน ให้แสดงเหตุผลที่สมัครไม่ได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 92 | GDD-092-03 | [L881] ปีใหม่ปรับอุปสงค์ด้วยเศรษฐกิจ เทคโนโลยี ฤดูกาล ภัยพิบัติ และการปิดกิจการ; ประกาศมีวันหมดอายุ ตำแหน่งว่างจริง และจำนวนคู่แข่งจำลอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 92 | GDD-092-04 | [L882] ตัวกรอง: จังหวัด/ทางไกล ประเภทงาน วุฒิ ช่วงเงินเดือน สายอาชีพ เวลางาน ความเสี่ยง และสิทธิสมัคร; รองรับค้นหา สมัครหลายแห่งและติดตามสถานะ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 92 | GDD-092-05 | [L883] คำขอสมัครเก็บสถานะ ส่งแล้ว/เรียกสอบ/สัมภาษณ์/รอผล/ได้ข้อเสนอ/ปฏิเสธ/ถอน; เมื่อได้งานให้ปิดเฉพาะข้อเสนอที่ผู้เล่นตอบ ไม่สร้างสัญญาอัตโนมัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 92 | GDD-092-06 | [L884] การเปลี่ยนงานตรวจวันเริ่ม/สิ้นสุดและเวลาที่เหลือ ผลงานและประวัติงานเก่าคงอยู่; ไม่มีการกดรีเฟรชฟรีเพื่อสุ่มข้อเสนอใหม่ไม่จำกัด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 93 | GDD-093-01 | [L887] ขั้นแรกตรวจ Hard Requirements เช่น วุฒิ อายุ ใบอนุญาต และสิทธิทำงาน หากไม่ผ่านให้แสดงเงื่อนไขขาดและเส้นทางแก้ไข ไม่โยน RNG ข้ามข้อห้าม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 93 | GDD-093-02 | [L888] คะแนนคัดเลือกตัวอย่าง: ทักษะตรงงาน 35%, ประสบการณ์ 25%, วุฒิที่เกี่ยวข้อง 15%, สัมภาษณ์ 15%, ผลงาน/บุคคลอ้างอิง 10%; ทุกตัวอยู่ 0–100; งานไม่ต้องใช้วุฒิให้กระจายน้ำหนักไปทักษะ/ผลงานตามโปรไฟล์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 93 | GDD-093-03 | [L889] โอกาสผ่านสัมภาษณ์ตั้งต้น = จำกัดช่วง 5–95% ของ (50 + 0.8 × (คะแนนผู้สมัคร − เกณฑ์แข่งขัน) + ตัวปรับภาวะตลาด); ผู้ผ่านเงื่อนไขเท่านั้น เกณฑ์แข่งขันตัวอย่าง 45/60/75 ตามอุปสงค์และระดับ; ไม่ใช้เชื้อชาติ ศาสนา หรือเพศเป็นคะแนนความสามารถ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 93 | GDD-093-04 | [L890] ใช้ RNG สายงานหนึ่งครั้งต่อขั้นต่อใบสมัคร; ผลที่ประกาศแล้วถูกบันทึก ไม่เปลี่ยนเมื่อโหลดเซฟ; งานสอบเฉพาะทางมีเกณฑ์คะแนนก่อน RNG การแข่งขัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 93 | GDD-093-05 | [L891] ข้อเสนอมีเงินเดือน/ค่าจ้างต่อหน่วย ชั่วโมง สัญญา วันเริ่ม วันหมดอายุ ระยะทดลองงาน สวัสดิการ โบนัสและเงื่อนไขเลิกจ้าง; ผู้เล่นรับ ต่อรอง หรือปฏิเสธได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 93 | GDD-093-06 | [L892] เงินเดือนจำลองฐาน = ค่าฐานกลุ่มงาน × ระดับตำแหน่ง × จังหวัด/ตลาด × นายจ้าง × ตัวปรับทักษะ; ปัดเป็นบาทและตรวจค่าจ้างขั้นต่ำที่ชุดข้อมูลกฎหมายกำหนดตามประเภทงาน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 93 | GDD-093-07 | [L893] เงินรับจริง = เงินเดือนตามจำนวนเดือนที่ทำงาน + ค่าล่วงเวลา/โบนัส/ค่าคอมมิชชั่นที่เกิดจริง − เงินหักตามกฎ; งานรายวันใช้จำนวนวันที่ทำจริง งานอิสระใช้ใบงานที่ส่งมอบและรับชำระจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 93 | GDD-093-08 | [L894] ค่าเสนอเริ่มต้นสำหรับโลกสมมติ: กลุ่ม E1 10,000–16,000, E2 14,000–25,000, E3 20,000–40,000, E4 30,000–70,000 บาท/เดือนก่อนตัวปรับ; ไม่ใช่ค่าจ้างจริงหรือขั้นต่ำตามกฎหมาย; กลุ่ม S ใช้รายสัญญาและโมดูลเฉพาะ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 93 | GDD-093-09 | [L895] ระดับฝึกงาน/เริ่มต้น/ชำนาญ/อาวุโส/บริหาร ใช้ตัวคูณตัวอย่าง 0.75/1/1.35/1.8/2.5 เมื่ออาชีพนั้นรองรับ; ตำแหน่งมีงบและเพดาน ไม่เพิ่มรายได้อย่างไม่มีขอบเขต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 94 | GDD-094-01 | [L898] ค่าผลงานรายปีเสนอ = 30% ทักษะ + 25% ความพยายาม + 15% ความน่าเชื่อถือ + 10% สุขภาพ/ความพร้อม + 10% ความร่วมมือ + 10% ผลงานก่อนหน้า; หักความเครียดและปัญหาตามเหตุการณ์ จำกัด 0–100 และปรับตามอาชีพ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 94 | GDD-094-02 | [L899] กิจกรรมงาน: ทำงานตามปกติ/ทุ่มเท/ลดภาระ ขอเลื่อนขั้น ขอขึ้นเงินเดือน อบรม ทำโปรเจกต์ สร้างเครือข่าย ใช้วันลา ขอเปลี่ยนแผนก ร้องเรียน ลาออก; แต่ละอย่างมีต้นทุนเวลาและข้อจำกัด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 94 | GDD-094-03 | [L900] ผลงานต่ำก่อแผนปรับปรุง/ตักเตือน/เลิกจ้างตามนโยบาย; ผลงานสูงไม่รับประกันเลื่อนขั้น ต้องมีตำแหน่งว่าง คุณสมบัติ และงบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 94 | GDD-094-04 | [L901] ความสัมพันธ์ที่ทำงานแยกหัวหน้า เพื่อนร่วมงาน ผู้ใต้บังคับบัญชา ลูกค้า/ผู้รับบริการ; เหตุการณ์ชมเชย ขัดแย้ง แบ่งเครดิต คุกคาม ร้องเรียน และสอบสวน มีประวัติและผลตามกฎ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 94 | GDD-094-05 | [L902] สัญญามีวันลา ทดลองงาน ย้ายสาขา ออกจากงาน เกษียณ เงินชดเชย และเงินสมทบตามชุดกฎหมาย ไม่สมมติว่าทุกคนมีสิทธิเท่ากัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 94 | GDD-094-06 | [L903] งานรอง/ฟรีแลนซ์มีเวลาทำงานรวมและข้อห้ามผลประโยชน์ทับซ้อน; ถ้าเวลาไม่พอให้ลดงาน/ปฏิเสธ ไม่คิดรายได้เต็มทุกงาน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 94 | GDD-094-07 | [L904] ตกงาน: เงินออม สวัสดิการตามสิทธิ หางานใหม่ อบรม เปลี่ยนจังหวัด หางานชั่วคราว; ผู้เล่นไม่ถูกบังคับให้รวยหรือสูญเสียชีวิตเพราะไม่มีงาน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 94 | GDD-094-08 | [L905] เปลี่ยนสาย: ทักษะถ่ายโอนได้บางส่วน ประสบการณ์เฉพาะไม่ถ่ายโอนอัตโนมัติ; เกษียณแล้วอาจรับงานที่เหมาะกับสุขภาพโดยตรวจสิทธิและเวลา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 95 | GDD-095-01 | [L908] รายการต่อไปนี้เป็นระเบียนชื่ออาชีพจริงในเอกสาร ไม่ใช่จำนวนเป้าหมาย; รหัสคงที่ใช้เชื่อมข้อมูลภายหลัง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 95 | GDD-095-02 | [L909] โปรไฟล์กลุ่มเป็นค่าเริ่มต้นเท่านั้น ต้องกำหนดข้อยกเว้นรายอาชีพ (โดยเฉพาะใบอนุญาต เงินเดือน และลำดับตำแหน่ง) ก่อนเปิดใช้งาน; ไม่ใช้ลำดับเดียวกับทุกอาชีพโดยอัตโนมัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 95 | GDD-095-C01 | [L910] Career Group C01 (10 occupations: C01-01..C01-10): ค้าปลีกและหน้าร้าน \ | ฐาน E1 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 95 | GDD-095-C02 | [L924] Career Group C02 (10 occupations: C02-01..C02-10): งานบริการและอาคาร \ | ฐาน E1 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 95 | GDD-095-C03 | [L938] Career Group C03 (10 occupations: C03-01..C03-10): สำนักงานและทรัพยากรบุคคล \ | ฐาน E2 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 95 | GDD-095-C04 | [L952] Career Group C04 (10 occupations: C04-01..C04-10): การขายและการตลาด \ | ฐาน E2 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 95 | GDD-095-C05 | [L966] Career Group C05 (10 occupations: C05-01..C05-10): บัญชีและการเงิน \ | ฐาน E3 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 96 | GDD-096-01 | [L982] รายการต่อไปนี้เป็นระเบียนชื่ออาชีพจริงในเอกสาร ไม่ใช่จำนวนเป้าหมาย; รหัสคงที่ใช้เชื่อมข้อมูลภายหลัง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 96 | GDD-096-02 | [L983] โปรไฟล์กลุ่มเป็นค่าเริ่มต้นเท่านั้น ต้องกำหนดข้อยกเว้นรายอาชีพ (โดยเฉพาะใบอนุญาต เงินเดือน และลำดับตำแหน่ง) ก่อนเปิดใช้งาน; ไม่ใช้ลำดับเดียวกับทุกอาชีพโดยอัตโนมัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 96 | GDD-096-C06 | [L984] Career Group C06 (15 occupations: C06-01..C06-15): ไอทีและซอฟต์แวร์ \ | ฐาน E3 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 96 | GDD-096-C07 | [L1003] Career Group C07 (10 occupations: C07-01..C07-10): วิศวกรรมและสถาปัตย์ \ | ฐาน E3 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 96 | GDD-096-C08 | [L1017] Career Group C08 (12 occupations: C08-01..C08-12): ช่างและก่อสร้าง \ | ฐาน E2 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 96 | GDD-096-C09 | [L1033] Career Group C09 (10 occupations: C09-01..C09-10): โรงงานและการผลิต \ | ฐาน E1 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 96 | GDD-096-C10 | [L1047] Career Group C10 (18 occupations: C10-01..C10-18): สุขภาพและการแพทย์ \ | ฐาน E4 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 97 | GDD-097-01 | [L1071] รายการต่อไปนี้เป็นระเบียนชื่ออาชีพจริงในเอกสาร ไม่ใช่จำนวนเป้าหมาย; รหัสคงที่ใช้เชื่อมข้อมูลภายหลัง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 97 | GDD-097-02 | [L1072] โปรไฟล์กลุ่มเป็นค่าเริ่มต้นเท่านั้น ต้องกำหนดข้อยกเว้นรายอาชีพ (โดยเฉพาะใบอนุญาต เงินเดือน และลำดับตำแหน่ง) ก่อนเปิดใช้งาน; ไม่ใช้ลำดับเดียวกับทุกอาชีพโดยอัตโนมัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 97 | GDD-097-C11 | [L1073] Career Group C11 (12 occupations: C11-01..C11-12): การศึกษา \ | ฐาน E3 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 97 | GDD-097-C12 | [L1089] Career Group C12 (10 occupations: C12-01..C12-10): วิทยาศาสตร์และสิ่งแวดล้อม \ | ฐาน E3 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 97 | GDD-097-C13 | [L1103] Career Group C13 (10 occupations: C13-01..C13-10): กฎหมายและยุติธรรม \ | ฐาน E3 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 97 | GDD-097-C14 | [L1117] Career Group C14 (12 occupations: C14-01..C14-12): ราชการและสาธารณะ \ | ฐาน E2 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 97 | GDD-097-C15 | [L1133] Career Group C15 (10 occupations: C15-01..C15-10): ความปลอดภัยและกู้ภัย \ | ฐาน E2 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 98 | GDD-098-01 | [L1149] รายการต่อไปนี้เป็นระเบียนชื่ออาชีพจริงในเอกสาร ไม่ใช่จำนวนเป้าหมาย; รหัสคงที่ใช้เชื่อมข้อมูลภายหลัง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 98 | GDD-098-02 | [L1150] โปรไฟล์กลุ่มเป็นค่าเริ่มต้นเท่านั้น ต้องกำหนดข้อยกเว้นรายอาชีพ (โดยเฉพาะใบอนุญาต เงินเดือน และลำดับตำแหน่ง) ก่อนเปิดใช้งาน; ไม่ใช้ลำดับเดียวกับทุกอาชีพโดยอัตโนมัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 98 | GDD-098-C16 | [L1151] Career Group C16 (10 occupations: C16-01..C16-10): การบินและเดินเรือ \ | ฐาน E4 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 98 | GDD-098-C17 | [L1165] Career Group C17 (10 occupations: C17-01..C17-10): ขนส่งและโลจิสติกส์ \ | ฐาน E2 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 98 | GDD-098-C18 | [L1179] Career Group C18 (14 occupations: C18-01..C18-14): เกษตรและประมง \ | ฐาน S | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 98 | GDD-098-C19 | [L1197] Career Group C19 (10 occupations: C19-01..C19-10): อาหารและเครื่องดื่ม \ | ฐาน E1 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 98 | GDD-098-C20 | [L1211] Career Group C20 (10 occupations: C20-01..C20-10): โรงแรมและท่องเที่ยว \ | ฐาน E2 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 99 | GDD-099-01 | [L1227] รายการต่อไปนี้เป็นระเบียนชื่ออาชีพจริงในเอกสาร ไม่ใช่จำนวนเป้าหมาย; รหัสคงที่ใช้เชื่อมข้อมูลภายหลัง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 99 | GDD-099-02 | [L1228] โปรไฟล์กลุ่มเป็นค่าเริ่มต้นเท่านั้น ต้องกำหนดข้อยกเว้นรายอาชีพ (โดยเฉพาะใบอนุญาต เงินเดือน และลำดับตำแหน่ง) ก่อนเปิดใช้งาน; ไม่ใช้ลำดับเดียวกับทุกอาชีพโดยอัตโนมัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 99 | GDD-099-C21 | [L1229] Career Group C21 (12 occupations: C21-01..C21-12): สื่อและงานสร้างสรรค์ \ | ฐาน E2 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 99 | GDD-099-C22 | [L1245] Career Group C22 (15 occupations: C22-01..C22-15): บันเทิงและดนตรี \ | ฐาน S | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 99 | GDD-099-C23 | [L1264] Career Group C23 (15 occupations: C23-01..C23-15): กีฬาและสมรรถภาพ \ | ฐาน S | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 99 | GDD-099-C24 | [L1283] Career Group C24 (10 occupations: C24-01..C24-10): ออนไลน์และฟรีแลนซ์ \ | ฐาน S | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 99 | GDD-099-C25 | [L1297] Career Group C25 (10 occupations: C25-01..C25-10): ความงามและสุขภาพบริการ \ | ฐาน E2 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 100 | GDD-100-01 | [L1313] รายการต่อไปนี้เป็นระเบียนชื่ออาชีพจริงในเอกสาร ไม่ใช่จำนวนเป้าหมาย; รหัสคงที่ใช้เชื่อมข้อมูลภายหลัง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 100 | GDD-100-02 | [L1314] โปรไฟล์กลุ่มเป็นค่าเริ่มต้นเท่านั้น ต้องกำหนดข้อยกเว้นรายอาชีพ (โดยเฉพาะใบอนุญาต เงินเดือน และลำดับตำแหน่ง) ก่อนเปิดใช้งาน; ไม่ใช้ลำดับเดียวกับทุกอาชีพโดยอัตโนมัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 100 | GDD-100-C26 | [L1315] Career Group C26 (10 occupations: C26-01..C26-10): สัตว์และงานอนุรักษ์ \ | ฐาน E3 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 100 | GDD-100-C27 | [L1329] Career Group C27 (10 occupations: C27-01..C27-10): ชุมชน ศิลปวัฒนธรรม และศาสนา \ | ฐาน E2 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 100 | GDD-100-C28 | [L1343] Career Group C28 (12 occupations: C28-01..C28-12): ธุรกิจและผู้บริหาร \ | ฐาน S | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 100 | GDD-100-C29 | [L1359] Career Group C29 (13 occupations: C29-01..C29-13): อาชีพพิเศษและทางเลือก \ | ฐาน S | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 101 | GDD-101-01 | [L1378] แพทย์เฉพาะทางต้องผ่านหลักสูตรและการฝึกเฉพาะสาขา; ผู้ช่วยพยาบาลไม่เลื่อนเป็นแพทย์อัตโนมัติ; ผู้สอบบัญชี ทนาย ผู้พิพากษา นักบิน สถาปนิก และวิชาชีพควบคุมใช้ทะเบียนคุณสมบัติเฉพาะ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 101 | GDD-101-02 | [L1379] ครูเอกชน/รัฐ/สอนพิเศษมีเงื่อนไขแยก; ตำรวจ ทหาร และข้าราชการใช้ยศ/ระดับที่ตรงสาย ไม่ใช้ Senior/Manager แทนทั้งหมด; นักบวชไม่ใช่งานลูกจ้างเงินเดือนโดยปริยาย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 101 | GDD-101-03 | [L1380] กีฬาใช้สัญญาและผลงาน ไม่ใช้เงินเดือนกลุ่มปกติ; นักร้อง/ผู้กำกับ/ศิลปินใช้โครงการและสิทธิผลงาน; ผู้ประกอบการใช้กำไรและเงินเดือนเจ้าของที่จ่ายจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 101 | GDD-101-04 | [L1381] แพทย์ พยาบาล ผู้ช่วย นักสาธารณสุข และบุคลากรสุขภาพอื่นมีโปรไฟล์ค่าจ้าง/เวลา/อำนาจหน้าที่แยกกัน แม้ใช้กลุ่มเดียวกันในบัญชี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 101 | GDD-101-05 | [L1382] งานพาร์ตไทม์: แพ็กของ จัดชั้นสินค้า เสิร์ฟ ล้างจาน บาริสต้า ช่วยงานโรงแรม แจกใบปลิว ช่วยงานอีเวนต์ ติวหนังสือ ช่วยร้านครอบครัว ดูแลสัตว์ ล้างรถ จัดสวน คีย์ข้อมูล พนักงานตลาด งานฤดูกาล ขายของงานวัด รับโทรศัพท์ พนักงานบูธ ส่งสินค้า (ตามสิทธิและอายุ) | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 101 | GDD-101-06 | [L1383] ฟรีแลนซ์: ออกแบบโลโก้ ตัดต่อวิดีโอ ถ่ายภาพงาน รับพากย์ แปลภาษา เขียนบทความ ทำเว็บไซต์ ทดสอบเว็บ ซ่อมคอม แต่งเพลง วาดภาพ ทำขนม สอนดนตรี สอนกีฬา ติวออนไลน์ รับจัดงาน ทำงานช่าง ทำบัญชีตามสิทธิ ดูแลเพจ ออกแบบงานพิมพ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 101 | GDD-101-07 | [L1384] งานชั่วคราวเหล่านี้เป็นชนิดสัญญา/บริการ ไม่ใช่อาชีพใหม่ที่นับซ้ำกับบัญชี; ค่าจ้างต่อชั่วโมง/งาน/วัน มีต้นทุนและกำหนดส่ง ลูกค้าอาจปฏิเสธหรือขอแก้ตามสัญญา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 101 | GDD-101-08 | [L1385] งานผิดกฎหมายแยกจากกระดานงานปกติ ใช้สถานะองค์กรสมมติ ความเสี่ยงคดี และผลต่อชีวิต ไม่แสดงวิธีดำเนินการผิดกฎหมายจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 102 | GDD-102-01 | [L1388] Context ส่งเฉพาะอาชีพ ตำแหน่ง สัญญา ทักษะ ผลงาน ความเครียด องค์กร NPC ที่เกี่ยวข้อง สถานะโครงการและประวัติเหตุการณ์; AI ห้ามแต่งคุณวุฒิหรือเพิ่มตำแหน่งเอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 102 | GDD-102-02 | [L1389] Event pool ต่ออาชีพ: เหตุการณ์ทั่วไปของงาน 45%, เหตุการณ์กลุ่ม 30%, เฉพาะตำแหน่ง 15%, ภาคต่อ/โลก 10% เป็นน้ำหนักตั้งต้นภายในเหตุการณ์งานที่ผ่านเงื่อนไข ไม่ใช่โอกาสต่อปี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 102 | GDD-102-03 | [L1390] ประเภทผลอนุญาต: เปลี่ยนผลงาน ความเครียด ความสัมพันธ์ ทักษะ เสนอสอบ/อบรม เสนอโปรเจกต์ เปลี่ยนสัญญาโดยยินยอม เปิดการตรวจสอบวินัย และบันทึกเหตุการณ์; เงินต้องผ่านบัญชี การเลื่อนขั้นผ่านตำแหน่งจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 102 | GDD-102-04 | [L1391] ตัวอย่าง IT Support: ระบบสำนักงานขัดข้อง เลือกประสานทีม/จัดลำดับงาน/แจ้งหัวหน้า ผลขึ้นกับทักษะและเวลางาน; ชาวสวนยาง: ราคาตก เลือกเก็บเงินสำรอง/เปลี่ยนพืชระยะยาว/หางานเสริม ผลผ่านตลาดและงบ; พยาบาล: ตารางกะชนวันครอบครัว เลือกขอสลับกะ/ใช้ลา/ทำงานตามเดิม ผลผ่านสิทธิลาและความสัมพันธ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 102 | GDD-102-05 | [L1392] เหตุการณ์พื้นฐานขั้นต่ำที่เสนอ: ทุกอาชีพมีชุดสมัครงาน งานประจำปี ความสำเร็จ ความผิดพลาด ขัดแย้ง การพัฒนา และออกจากงาน; ทุกกลุ่มมีเหตุการณ์เฉพาะอย่างน้อย 10 แบบก่อนเปิดกลุ่ม; อาชีพพิเศษมีชุดภารกิจและผลครบวงจร | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 102 | GDD-102-06 | [L1393] ใช้ Event Director กันซ้ำตามรหัสแม่แบบ/ความหมาย/บุคคล ไม่สุ่มลูกค้าหรือหัวหน้าที่ตายแล้ว; งานที่จบแล้วเปิดได้เฉพาะผลต่อเนื่องหรือประวัติ ไม่จ่ายเงินเดือนย้อนหลังซ้ำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 103 | GDD-103-01 | [L1396] แยกข้าราชการพลเรือน ครู ตำรวจ ทหาร ท้องถิ่น พนักงานราชการ ลูกจ้าง และรัฐวิสาหกิจ; แต่ละสายมีวิธีเข้า เงินเดือน ขั้น สิทธิ และวันเกษียณต่างกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 103 | GDD-103-02 | [L1397] วงจร: ตรวจวุฒิ/คุณสมบัติ > สมัครสอบ > อ่านหนังสือ/สอบข้อเขียน > สอบเฉพาะตำแหน่ง/สัมภาษณ์ตามประกาศ > ขึ้นบัญชี/บรรจุเมื่อมีตำแหน่ง > ทดลองปฏิบัติ > ประเมินและเลื่อนระดับ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 103 | GDD-103-03 | [L1398] คะแนนสอบเกิดจากความรู้ การเตรียมตัว สุขภาพและ RNG; คะแนนผ่านไม่เท่ากับได้รับการบรรจุ ต้องมีอัตราว่างและอันดับ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 103 | GDD-103-04 | [L1399] กิจกรรม: ขอโยกย้าย อบรม รับผิดชอบโครงการ ให้บริการประชาชน ขอเลื่อนระดับ รายงานปัญหา และเกษียณ; กรณีวินัยแยกการร้องเรียน ข้อเท็จจริง ผลสอบสวน และอุทธรณ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 103 | GDD-103-05 | [L1400] ระบบบำเหน็จ/บำนาญและเงินกองทุนคำนวณตามประเภทและอายุงานของโลกเกม; ห้ามใช้เงินเดือนสุดท้ายเต็มจำนวนเป็นบำนาญทุกคน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 104 | GDD-104-01 | [L1403] ทหาร: สมัคร/คัดเลือกตามกฎประเทศและปี ฝึก เลือกเหล่าตามคุณสมบัติ รับหน้าที่ ประเมิน ย้ายหน่วย เลื่อนยศ ปลดประจำการหรือเกษียณ; เหตุการณ์เกณฑ์ทหารเปิดเมื่อชุดกฎรองรับและแสดงทางเลือกที่ชอบด้วยกฎหมาย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 104 | GDD-104-02 | [L1404] ตำรวจ: สมัคร สอบ ฝึก บรรจุ เลือกสายตามอัตรา จัดการคดีและบริการประชาชนในระดับการตัดสินใจ ไม่จำลองยุทธวิธีจริง; การใช้อำนาจผิดมีผลต่อประชาชน วินัยและคดี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 104 | GDD-104-03 | [L1405] กู้ภัย: ฝึกและรับภารกิจตามความพร้อม เลือกความสำคัญของการช่วยเหลือ ทรัพยากรและความปลอดภัย ผลเป็นนามธรรม; มีผลสุขภาพและจิตใจ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 104 | GDD-104-04 | [L1406] ประวัติยศและเหรียญรางวัลต้องอิงการปฏิบัติจริงของตัวละคร; เสี่ยงบาดเจ็บ สูญเสียงาน หรือเสียชีวิตตามบริบท ไม่สุ่มยศข้ามขั้น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 105 | GDD-105-01 | [L1409] แต่ละวิชาชีพมี Credential ID, สถาบัน ระดับการศึกษา การฝึก การสอบ วันที่ออก/หมดอายุและสถานะใบอนุญาต; งานที่ไม่มีใบอนุญาตครบต้องแสดงเส้นทางฝึกใหม่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 105 | GDD-105-02 | [L1410] แพทย์/สุขภาพ: จัดตารางกะ เรียนเฉพาะทาง อบรม ประเมินคุณภาพงาน เลือกสถานพยาบาล; ภารกิจผู้ป่วยใช้กรณีจำลองระดับสูง ไม่ให้คำแนะนำรักษาจริง ความผิดพลาดผ่านระบบตรวจสอบและผลตามกฎ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 105 | GDD-105-03 | [L1411] กฎหมาย: รับคดี ตรวจหลักฐานสมมติ เตรียมคดี เจรจา ขึ้นศาล รักษาจริยธรรม; ทนาย อัยการ และผู้พิพากษามีอำนาจแยกกันและข้อห้ามผลประโยชน์ทับซ้อน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 105 | GDD-105-04 | [L1412] การบิน: สะสมชั่วโมงฝึกตามเส้นทางจำลอง ตรวจสุขภาพและใบอนุญาต ประเมินจำลอง รับตารางเที่ยวบิน เลื่อนระดับตามความพร้อม; เหตุขัดข้องใช้ตัวเลือกปลอดภัยระดับนโยบาย ไม่ใช่คู่มือควบคุมเครื่อง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 105 | GDD-105-05 | [L1413] การศึกษา: แผนการสอน ภาระงาน ผลผู้เรียน การประเมิน อบรม การวิจัย การเลื่อนสายบริหาร; ผลนักเรียนไม่เท่ากับสติปัญญาครูโดยตรง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 106 | GDD-106-01 | [L1416] เรียนเครื่องดนตรี/ร้องเพลง แต่งเพลง ซ้อม สร้างพอร์ต ออดิชัน เลือกวง/เดี่ยว/ค่าย รับหรือปฏิเสธสัญญา; วงมีสมาชิก บทบาท ความสัมพันธ์และส่วนแบ่ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 106 | GDD-106-02 | [L1417] ผลงานมีแนวเพลง คุณภาพ ทุน ความนิยม วันที่เผยแพร่ สิทธิและสัญญา; แยกซิงเกิล อัลบั้ม คอนเสิร์ต ทัวร์ และงานรับจ้าง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 106 | GDD-106-03 | [L1418] โปรดิวเซอร์เลือกศิลปิน/งบ/แนวทาง/ทีมงาน อัดและเผยแพร่ผลงาน รับค่าจ้างหรือส่วนแบ่งตามสัญญา ดูแลชื่อเสียงและความสัมพันธ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 106 | GDD-106-04 | [L1419] ยอดฟังและยอดขายขึ้นกับคุณภาพ ฐานแฟน การโปรโมต ตลาดและ RNG; มีค่าลิขสิทธิ์ตามรอบ ไม่จ่ายยอดขายเดิมซ้ำ; การละเมิดสัญญา/ลิขสิทธิ์มีผลทางกฎหมาย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 106 | GDD-106-05 | [L1420] รางวัล เพลงฮิต แฟนคลับ ความเหนื่อยล้า วงแตก ถูกค่ายปล่อย และกลับมาทำเพลงเป็นเหตุการณ์/ภาคต่อ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 107 | GDD-107-01 | [L1423] นักแสดง: เรียนการแสดง สร้างพอร์ต หาตัวแทน ออดิชัน รับบท เซ็นสัญญา ถ่ายทำ โปรโมต รับค่าจ้างและรางวัล; บทมีประเภท ความยาก ระยะถ่ายทำและความเหมาะสม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 107 | GDD-107-02 | [L1424] นายแบบนางแบบ: ฝึกทักษะการโพสและเดินแบบ สร้างพอร์ต สมัครเอเจนซี่ คัดงาน แคมเปญ งานเดินแบบและสัญญา; ไม่วัดคุณค่าจากรูปลักษณ์เพียงอย่างเดียว และไม่สร้างเนื้อหาเชิงเพศเกี่ยวกับผู้เยาว์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 107 | GDD-107-03 | [L1425] ผู้กำกับ: เลือกบท/แนวภาพยนตร์ เสนอโปรเจกต์ หาเงินทุน เลือกนักแสดงและทีมงาน จัดงบ/เวลาถ่ายทำ ตัดต่อ ทดสอบตลาด ฉายและรับผล; งบขาดต้องปรับแผนหรือยกเลิก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 107 | GDD-107-04 | [L1426] ความสำเร็จแยกคำวิจารณ์ ยอดผู้ชม รายได้ กำไรและชื่อเสียง; สัญญานักแสดงและผู้ลงทุนจ่ายตามงวดจริง มีรางวัล เทศกาล และภาคต่อ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 107 | GDD-107-05 | [L1427] ผลงานเป็นเอนทิตีที่ยังอยู่หลังตัวละครเสียชีวิต ค่าลิขสิทธิ์ที่ยังมีสิทธิส่งต่อผ่านมรดก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 108 | GDD-108-01 | [L1430] กีฬาแต่ละชนิดมีทักษะเฉพาะ ตำแหน่ง (ถ้ามี) สภาพร่างกาย ฟอร์ม ความพร้อม ประสบการณ์และอายุการเล่น; ใช้ทีม/ลีก/ฤดูกาลสมมติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 108 | GDD-108-02 | [L1431] ฝึก คัดตัว เข้าทีมเยาวชน/สมัครสโมสร เซ็นสัญญา แข่งขัน ต่อรอง ย้ายทีม เลื่อนระดับ ติดทีมชาติเมื่อผ่านการคัดเลือก และเกษียณ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 108 | GDD-108-03 | [L1432] ตัวเลือกฝึกสมดุล เพิ่มความเข้มข้น พักฟื้น วิเคราะห์คู่แข่ง และทำกิจกรรมทีม; การฝึกเกินขีดเพิ่มความเสี่ยงบาดเจ็บ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 108 | GDD-108-04 | [L1433] ผลแข่งมาจากทีม คู่แข่ง ทักษะ สภาพร่างกาย การตัดสินใจและ RNG; บันทึกการแข่งขัน/สถิติครั้งเดียว ไม่สุ่มใหม่เมื่อเปิดหน้า | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 108 | GDD-108-05 | [L1434] ผู้ฝึกสอน/ผู้จัดการทีม: เลือกแผนระดับสูง รายชื่อผู้เล่น ตารางซ้อม การซื้อขายตามงบ เป้าหมายฤดูกาลและความสัมพันธ์; ใช้เงินบัญชีสโมสร ไม่ใช่เงินผู้เล่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 108 | GDD-108-06 | [L1435] นักมวย/ศิลปะการต่อสู้ใช้การแข่งขันกีฬาแบบไม่กราฟิก ตรวจน้ำหนักและความพร้อมตามกฎสมมติ มีผู้ตัดสินและการพักฟื้น; ไม่สอนวิธีทำร้ายคนจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 109 | GDD-109-01 | [L1438] เลือกประเภทการแข่งขันสนามปิดตามสิทธิ ฝึก ขอใบอนุญาตจำลอง สมัครรายการ หาเงินสนับสนุน และซื้อ/เช่าพาหนะผ่านระบบทรัพย์สิน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 109 | GDD-109-02 | [L1439] รถแข่งมีสมรรถนะ ความน่าเชื่อถือ สภาพและค่าดูแล; ผู้เล่นเลือกทีม งบปรับปรุงระดับหมวด การซ้อมและนโยบายความเสี่ยง ไม่ใช้รายละเอียดการดัดแปลงอันตราย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 109 | GDD-109-03 | [L1440] ฤดูกาลมีตารางแข่ง คะแนนอันดับ ผลแข่ง RNG สภาพอากาศและสภาพรถ; ผลการแข่งขันมีรางวัล ค่าซ่อมและผลต่อชื่อเสียง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 109 | GDD-109-04 | [L1441] แข่งถนนที่ผิดกฎหมายไม่ให้วิธีปฏิบัติหรือเส้นทางจริง; ถ้ามีเหตุการณ์ ให้แสดงผลด้านอุบัติเหตุ คดีและความรับผิดชอบอย่างนามธรรม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 110 | GDD-110-01 | [L1444] เรียนสายวิทยาศาสตร์/วิศวกรรมตามโปรไฟล์ สมัครหน่วยงานสมมติ ตรวจสุขภาพ สอบ และฝึก; ประเทศไทยในเกมไม่จำเป็นต้องมีโครงการส่งมนุษย์อวกาศของตนเอง ให้เปิดโอกาสผ่านหน่วยงานต่างชาติเมื่อผ่านสิทธิ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 110 | GDD-110-02 | [L1445] ภารกิจมีทีม ระยะเวลา เป้าหมาย ความพร้อม งบและความเสี่ยง; ตัวเลือกฝึก วิเคราะห์ข้อมูล วิจัย บำรุงรักษาระดับงาน และยอมรับ/เลื่อนภารกิจ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 110 | GDD-110-03 | [L1446] การประเมินภารกิจใช้ทักษะ ความร่วมมือ ความพร้อมและ RNG; มีการค้นพบ ผลงานวิจัย ยกเลิกภารกิจ บาดเจ็บ และผลชื่อเสียง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 110 | GDD-110-04 | [L1447] ไม่สร้างข้อเท็จจริงอวกาศหรือกระบวนการเทคนิคอันตรายด้วย AI; ใช้โครงการสมมติและกฎที่กำหนด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 111 | GDD-111-01 | [L1450] ข่าวกรองสมมติ: ผ่านการคัดเลือก ฝึก วิเคราะห์ข้อมูล ประเมินความน่าเชื่อถือและความเสี่ยง รับภารกิจแบบนามธรรม ประสานทีม รายงานผล และตรวจจริยธรรม; ไม่สร้างคู่มือสอดแนม ลักลอบหรือเจาะระบบจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 111 | GDD-111-02 | [L1451] การเมือง: สร้างประสบการณ์ชุมชน เลือกสมัครระดับท้องถิ่น/ระดับชาติเมื่อผ่านเกณฑ์ประเทศและปี เลือกประเด็นนโยบาย งบหาเสียง และทีมงาน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 111 | GDD-111-03 | [L1452] เลือกตั้งจำลองใช้ความนิยม ความน่าเชื่อถือ ผลงาน นโยบาย ภาวะเศรษฐกิจและ RNG; ไม่รับประกันชนะจากการใช้เงินสูงสุด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 111 | GDD-111-04 | [L1453] เมื่อได้ตำแหน่ง จัดงบจำลอง ตัดสินใจโครงการ รับเรื่องร้องเรียน แก้ปัญหาวิกฤต ประเมินความพึงพอใจ ประวัตินโยบาย และสิ้นสุดวาระ/ลาออก/พ่ายเลือกตั้ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 111 | GDD-111-05 | [L1454] เงินสาธารณะและบัญชีส่วนตัวแยกกัน; กลไกทุจริตเป็นเหตุการณ์ทางจริยธรรมและผลทางกฎหมายเท่านั้น ไม่ให้วิธีหลบเลี่ยงตรวจสอบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 112 | GDD-112-01 | [L1457] เลือกแพลตฟอร์มสมมติ แนวเนื้อหา กลุ่มผู้ชม ตารางเผยแพร่ และงบอุปกรณ์; ผู้ติดตาม ยอดชม และรายได้เป็นข้อมูลคนละชุด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 112 | GDD-112-02 | [L1458] โพสต์/ไลฟ์/ผลิตงานมีคุณภาพ ความสม่ำเสมอ ความสดใหม่ ต้นทุน เวลา และความเสี่ยงกระแส; ไม่สุ่มยอดใหม่เพียงเปิดหน้า | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 112 | GDD-112-03 | [L1459] สัญญาสปอนเซอร์มีข้อกำหนด ความเหมาะสมกับผู้ชม จำนวนงาน ค่าตอบแทนและวันส่ง; ยกเลิกผิดสัญญามีผล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 112 | GDD-112-04 | [L1460] งานอิสระ: เสนอราคา ขอบเขตงาน มัดจำ ส่งงาน แก้ไข รับชำระ ออกหลักฐานและจัดการข้อพิพาท; งานค้างเป็นภาระในปีถัดไป | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 112 | GDD-112-05 | [L1461] มีลิขสิทธิ์ ผลงานเก่า ลูกค้าประจำ ความหมดไฟ กระแสตก และการเปลี่ยนสายอาชีพ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 113 | GDD-113-01 | [L1464] ซื้อทรัพย์สินด้วยเงินสดหรือสินเชื่อ เลือกปรับปรุง ตั้งค่าเช่า ประกาศ คัดผู้เช่าตามหลักความสามารถจ่ายและกฎที่เป็นธรรม ทำสัญญาและรับมัดจำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 113 | GDD-113-02 | [L1465] ผู้เช่าเป็น NPC มีสัญญา รายรับ ประวัติการจ่าย ความสัมพันธ์กับเจ้าของ และวันย้ายเข้า/ออก; ไม่สุ่มผู้เช่าใหม่ทับสัญญาเดิม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 113 | GDD-113-03 | [L1466] ค่าซ่อม ภาษี ประกัน ค่านายหน้า ห้องว่างและหนี้กู้หักก่อนกำไร; เงินมัดจำเป็นหนี้สินที่ต้องคืนหรือจัดการตามสัญญา ไม่ใช่รายได้ทันที | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 113 | GDD-113-04 | [L1467] เหตุการณ์: ชำระช้า ร้องเรียน ซ่อมฉุกเฉิน ต่อสัญญา ย้ายออก ขายทรัพย์สิน; การขับไล่ผ่านกระบวนการโลกเกม ไม่ให้วิธีคุกคามผู้เช่า | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 114 | GDD-114-01 | [L1470] เลือกธุรกิจจากโปรไฟล์ เช่น ร้านอาหาร คาเฟ่ ร้านค้าออนไลน์ เกษตร โรงงาน ซ่อมคอม ซอฟต์แวร์ โรงแรม ขนส่ง และบริการ; แต่ละชนิดมีวัตถุดิบ กำลังผลิต ค่าแรง ใบอนุญาตและตลาดต่างกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 114 | GDD-114-02 | [L1471] สินค้า/บริการมีต้นทุนต่อหน่วย ราคา คุณภาพ สต็อก วันหมดอายุ ความต้องการและผลตอบรับ; วางแผนผลิต/สั่งซื้อก่อนรอบขาย ขายไม่เกินสต็อกหรือกำลังบริการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 114 | GDD-114-03 | [L1472] ยอดขายตั้งต้น = ค่าต่ำสุดระหว่างกำลังขายกับความต้องการที่ปรับตามราคา คุณภาพ การตลาด ฤดูกาล คู่แข่งและ RNG; กำไร = รายได้จริง − ต้นทุนสินค้าขาย − ค่าใช้จ่าย − ภาษีที่เกี่ยวข้อง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 114 | GDD-114-04 | [L1473] จ้าง/ฝึก/เลื่อนตำแหน่งพนักงาน จัดสวัสดิการ ขยายสาขา ทำการตลาด เจรจาซัพพลายเออร์ และลงทุนอุปกรณ์; พนักงานมีสัญญาและความพึงพอใจ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 114 | GDD-114-05 | [L1474] แยกเงินบริษัท เงินเจ้าของ หนี้ หุ้นส่วน เงินปันผล และการเพิ่มทุน; ผู้ถือหุ้นไม่ได้เงินทุกครั้งที่บริษัทมียอดขาย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 114 | GDD-114-06 | [L1475] วิกฤต: วัตถุดิบขาด คู่แข่งใหม่ รีวิวเสีย แรงงานลาออก ภัยพิบัติ สภาพคล่องต่ำ; เลือกแผนฟื้นตัว ปิดสาขา ขายกิจการ หรือเลิกกิจการและชำระภาระ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 115 | GDD-115-01 | [L1478] แปลงมีพื้นที่ สิทธิถือครอง ดิน น้ำ พืช อายุการผลิต สภาพเครื่องมือ และแรงงาน; เลือกปลูกใหม่/ดูแล/เก็บเกี่ยว/ขายตามฤดูกาลจำลอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 115 | GDD-115-02 | [L1479] ชาวสวนยางมีต้นยางตามช่วงให้ผล ผลผลิต ราคายาง ค่าแรงและวันทำงาน; ไม่ให้ผลผลิตจากต้นที่ยังไม่พร้อม; ชาวนามีรอบเพาะปลูกและความเสี่ยงน้ำ; ประมงและปศุสัตว์มีรอบการเลี้ยง ต้นทุนอาหารและสุขภาพสัตว์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 115 | GDD-115-03 | [L1480] ผลผลิต = พื้นที่ที่ให้ผล × ศักยภาพผลผลิต × ความพร้อม × ปัจจัยฤดูกาล/โรค/ตลาดที่เกี่ยวข้อง; ราคาขายคิดจากราคาตลาดและคุณภาพ ไม่ใช่การรับประกันกำไร | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 115 | GDD-115-04 | [L1481] ซื้อ/เช่าเครื่องมือ จ้างคน ทำสัญญาขาย เก็บสต็อก ลงทุนปรับปรุง ประกันความเสียหายเมื่อมีสิทธิ และเปลี่ยนพืชระยะยาว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 115 | GDD-115-05 | [L1482] เหตุการณ์ไทย: ฝนผิดฤดู น้ำท่วม ภัยแล้ง ราคาผลผลิตขึ้นลง แรงงานขาด และการรวมกลุ่มเกษตรกร | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 116 | GDD-116-01 | [L1485] เปิดพิพิธภัณฑ์/แกลเลอรีจากทรัพย์สินและทุน เลือกธีม พื้นที่จัดแสดง ค่าบัตร บุคลากร ความปลอดภัยและงบอนุรักษ์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 116 | GDD-116-02 | [L1486] ของสะสมมีรหัส เจ้าของ ที่มา ความแท้ สภาพ ประเภท ความหายาก มูลค่าประเมินและข้อจำกัดการซื้อขาย; ไม่สร้างสำเนาวัตถุเมื่อย้ายจัดแสดง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 116 | GDD-116-03 | [L1487] ซื้อจากแหล่งชอบด้วยกฎ ประมูล ประเมินความแท้ ยืมจัดแสดง ซ่อมแซม รับบริจาคหรือขาย; การได้มาที่น่าสงสัยอาจถูกตรวจสอบ/ยึดตามกฎ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 116 | GDD-116-04 | [L1488] ผู้ชมและรายได้ขึ้นกับชื่อเสียง คุณภาพนิทรรศการ ราคา ความจุและฤดูกาล; จ่ายค่าใช้จ่ายแม้ไม่มีผู้เข้าชม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 116 | GDD-116-05 | [L1489] ตลาดผิดกฎหมายเป็นเหตุการณ์ความเสี่ยงนามธรรม ไม่สร้างวิธีค้าของผิดกฎหมายหรือหลบเลี่ยงเจ้าหน้าที่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 117 | GDD-117-01 | [L1492] ซื้อ/สร้างสถานที่ตามงบและสิทธิ เลือกพื้นที่และชนิดสัตว์ที่ได้รับอนุญาต รับสัตว์จากแหล่งที่ถูกต้อง จัดคอก สภาพแวดล้อม อาหาร การดูแลและเจ้าหน้าที่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 117 | GDD-117-02 | [L1493] สัตว์เป็นเอนทิตีมีอายุ สุขภาพ ความเครียด ความต้องการพื้นที่ สังคมและสถานะการดูแล; สวัสดิภาพมีผลต่อใบอนุญาตและชื่อเสียง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 117 | GDD-117-03 | [L1494] ตั้งค่าบัตร เวลาเปิด และโครงการอนุรักษ์; รายได้จากผู้เข้าชม/ทุนที่ได้รับจริง หักค่าดูแลและค่าใช้จ่าย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 117 | GDD-117-04 | [L1495] เหตุการณ์: สัตว์ป่วย อุปกรณ์เสีย ผู้เข้าชมร้องเรียน การช่วยเหลือสัตว์ การตรวจมาตรฐานและภัยธรรมชาติ; ย้ายสัตว์ให้สถานที่เหมาะสมเมื่อปิดกิจการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 117 | GDD-117-05 | [L1496] สัตว์แฟนตาซีเปิดเฉพาะโหมดแฟนตาซี; ไม่เสนอสัตว์ป่าคุ้มครองให้ซื้อขายเหมือนสินค้าปกติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 118 | GDD-118-01 | [L1499] เปิดกิจการคาสิโนเฉพาะประเทศ/ยุคหรือโลกสมมติที่เปิดสิทธิไว้ ไม่ถือว่าประเทศไทยจริงอนุญาต; จำกัดอายุตามชุดกฎและใช้สกุลเงินในเกมเท่านั้น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 118 | GDD-118-02 | [L1500] กิจการมีห้องเกม ความจุ เงินทุนสำรอง พนักงาน ค่าใช้จ่าย อัตราผลตอบแทนจำลอง และการตรวจมาตรฐาน; เงินรางวัลผู้เล่นหักจากกองที่กำหนด ไม่สร้างเงินซ้ำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 118 | GDD-118-03 | [L1501] เกมย่อย: ไพ่ ลูกเต๋า วงล้อ สลากและการเสี่ยงโชคแบบนามธรรม กติกาและความน่าจะเป็นแสดงอย่างโปร่งใส ไม่มีระบบเงินจริง ไม่มีวิธีชนะรับประกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 118 | GDD-118-04 | [L1502] ตั้งงบ/ขีดจำกัด พักหรือปิดการเล่นได้; ไม่ใช้การชดเชยเพื่อกดดันให้เดิมพันต่อ; AI ไม่กำหนดผลสุ่มใหม่หลังเดิมพัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 118 | GDD-118-05 | [L1503] จัดสถานบันเทิง จ้างการแสดง ค่าบัตรและรายรับร้านอาหารเป็นระบบธุรกิจแยกจากเงินเดิมพัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 119 | GDD-119-01 | [L1506] ศาสนา/นักบวช: เลือกศึกษาหรือปฏิบัติตามศาสนาอย่างสมัครใจ เข้าสู่บทบาทตามเงื่อนไของค์กร มีวัตร หน้าที่ ชุมชนและการลาออก; ไม่ให้เงินบริจาคทั้งหมดเป็นเงินส่วนตัว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 119 | GDD-119-02 | [L1507] ชุมชนทางเลือก: สร้างกลุ่มจากเป้าหมายสมมติ เลือกกิจกรรม สถานที่ กฎชุมชน งบและความสมัครใจของสมาชิก; การบังคับ ควบคุมหรือเอาเปรียบส่งผลทางกฎหมาย/สังคม ไม่ให้กลไกสอนบงการคนจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 119 | GDD-119-03 | [L1508] ราชวงศ์: เฉพาะโลกสมมติหรือประเทศที่ชุดกฎเปิดไว้ ใช้ตัวละครและสถาบันสมมติ มีสถานะ หน้าที่สาธารณะ พิธีการ มรดก การสละสถานะ; ไม่สุ่มให้เกิดในครอบครัวบุคคลจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 119 | GDD-119-04 | [L1509] งานเปิดหมวก ผู้ไร้ที่อยู่อาศัย ผู้พึ่งพาสวัสดิการ และเส้นทางฟื้นตัว มีรายได้/ค่าใช้จ่ายจริง โอกาสเข้าสังคม งานชั่วคราว การช่วยเหลือ และการหาที่พัก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 119 | GDD-119-05 | [L1510] องค์กรผิดกฎหมาย/เส้นทางอาชญากรรมใช้ข้อ 29–31 และผลคดีจำลอง ไม่สร้างขั้นตอนทำผิดจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 120 | GDD-120-01 | [L1513] สร้างหลักสูตรพร้อมระดับ ระยะเรียน ค่าใช้จ่าย วิชาบังคับ วุฒิเดิม เกณฑ์สอบเข้า ปริมาณที่รับ ทุนและการรับรอง; แยกสายสามัญ อาชีวะ การศึกษาทางไกล และการศึกษาผู้ใหญ่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 120 | GDD-120-02 | [L1514] วงจรสมัคร > ตรวจคุณสมบัติ > สอบ/สัมภาษณ์เมื่อมี > รับข้อเสนอ > ลงทะเบียน > เรียน/กิจกรรม > ประเมินผล > เลื่อนชั้น/เรียนซ้ำ/จบ; จ่ายค่าเทอมตามงวด ไม่จ่ายซ้ำเมื่อย้ายสถานศึกษา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 120 | GDD-120-03 | [L1515] ผลการเรียนแยกความรู้รายวิชา ความพยายาม การเข้าเรียน สุขภาพและความเครียด; GPA เป็นผลสรุปจากผลการเรียน ไม่เท่ากับค่าสติปัญญา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 120 | GDD-120-04 | [L1516] สังคมโรงเรียน: เพื่อนร่วมห้อง ครู ชมรม สภานักเรียน กีฬา แข่งขันวิชาการ ทัศนศึกษา งานโรงเรียน การกลั่นแกล้งและการขอความช่วยเหลือ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 120 | GDD-120-05 | [L1517] มหาวิทยาลัย: เลือกคณะ/สาขา เปลี่ยนสาขา ฝึกงาน สหกิจ โปรเจกต์ วิจัย ทุน/กู้ยืม การพักและกลับเข้าเรียน; ปริญญาโท/เอกมีวิจัยและการประเมินเฉพาะ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 120 | GDD-120-06 | [L1518] ตัวอย่างสาขา: วิทยาการคอมพิวเตอร์ IT วิศวกรรม บริหาร บัญชี นิติศาสตร์ รัฐศาสตร์ ครุศาสตร์ แพทย์ พยาบาล สาธารณสุข นิเทศ ศิลปะ เกษตร วิทยาศาสตร์ ภาษา; แต่ละสาขาเชื่อมอาชีพที่เกี่ยวข้อง ไม่จบแล้วได้งานทันที | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 120 | GDD-120-07 | [L1519] ชื่อการสอบ ระยะหลักสูตร และเกณฑ์ใบประกอบเป็นข้อมูลปรับตามยุค ไม่ประกาศตัวเลขกฎหมายไทยที่ยังไม่ตรวจสอบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 121 | GDD-121-01 | [L1522] ปรับความสัมพันธ์ตามกิจกรรม: คุย โทร แชต เยี่ยม กินข้าว ไปเที่ยว ขอคำแนะนำ ให้ของขวัญ ช่วยงาน ขอโทษ ตั้งขอบเขต ตัดการติดต่อ; NPC มีเวลา เงิน ความต้องการและสิทธิปฏิเสธ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 121 | GDD-121-02 | [L1523] คู่รัก: เริ่มคุย นัดเดต คบหา อยู่ร่วมกัน หมั้น สมรส หย่า เลี้ยงลูกร่วมกัน; วัดความไว้ใจ ความผูกพัน ความขัดแย้งและเป้าหมาย ไม่ใช้แถบความรักเดียวตัดสินทุกอย่าง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 121 | GDD-121-03 | [L1524] สมาชิกครัวเรือนมีส่วนแบ่งค่าใช้จ่าย ที่อยู่ ผู้ดูแล การพึ่งพา และสิทธิในทรัพย์สิน; การย้ายออกไม่ลบความสัมพันธ์หรือภาระที่ยังมี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 121 | GDD-121-04 | [L1525] ตั้งครรภ์และบุตรบุญธรรมตามข้อ 11: เก็บกำหนดคลอด/การอนุมัติ ผู้ปกครอง และสถานะสุขภาพ; ใช้เนื้อหาตามวัยและไม่แสดงรายละเอียดทางเพศโจ่งแจ้ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 121 | GDD-121-05 | [L1526] เหตุการณ์: ญาติขอความช่วยเหลือ งานแต่ง งานศพ ดูแลผู้สูงอายุ ความขัดแย้งค่านิยม การย้ายจังหวัด เลิกคบและคืนดี; ไม่เหมารวมทุกครอบครัวไทยเหมือนกัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 121 | GDD-121-06 | [L1527] เพื่อนและ NPC มีชีวิตของตนเอง: เลื่อนงาน แต่งงาน เจ็บป่วย ย้ายออก ตาย; ผู้เล่นเห็นเฉพาะข้อมูลที่ตัวละครทราบหรือได้รับแจ้ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 122 | GDD-122-01 | [L1530] สมุดบัญชีบันทึก ID ธุรกรรม ปี ช่วงเวลา แหล่งเงิน ปลายทาง จำนวน ประเภท ภาษีที่เกี่ยวข้อง และสิทธิเจ้าของ; แยกรายรับ รายจ่าย โอนภายใน เงินกู้และมูลค่าที่ยังไม่รับรู้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 122 | GDD-122-02 | [L1531] เงินปลายงวด = เงินต้นงวด + เงินเข้าจริง − เงินออกจริง; มูลค่าสุทธิ = มูลค่าทรัพย์สิน − หนี้คงค้าง; ไม่รวมรายได้คาดการณ์เป็นเงินที่ใช้ได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 122 | GDD-122-03 | [L1532] ค่าครองชีพใช้โปรไฟล์จังหวัด ครัวเรือน จำนวนผู้อยู่ในอุปการะ ที่พักและเงินเฟ้อ; ให้ผู้เล่นเลือกประหยัด/ปกติ/ฟุ่มเฟือยภายในข้อจำกัดเงินและสุขภาพ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 122 | GDD-122-04 | [L1533] ประกันสังคม สิทธิสุขภาพ เงินช่วยเหลือเด็ก ผู้สูงอายุ ผู้พิการ ว่างงาน กองทุนการศึกษา และบำนาญ ใช้กฎโลกเกมตามคุณสมบัติ ไม่กำหนดว่าทุกคนได้รับทุกสิทธิ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 122 | GDD-122-05 | [L1534] หนี้มีเงินต้น ดอกเบี้ยค้าง กำหนดชำระ หลักประกัน เจ้าหนี้ และผู้กู้ร่วม; การผิดนัดสร้างค่าปรับ/ผลเครดิตตามกฎ ปรับโครงสร้างได้เมื่อผ่านเงื่อนไข | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 122 | GDD-122-06 | [L1535] วิกฤตการเงิน: ลดค่าใช้จ่าย ขายทรัพย์สิน ขอความช่วยเหลือ หางานชั่วคราว เจรจาหนี้ หรือเข้าสู่กระบวนการล้มละลาย; ไม่มีทางตันที่เกิดจาก UI ไม่ให้เลือกแก้ไข | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 122 | GDD-122-07 | [L1536] มูลค่าการลงทุนและรายได้อสังหาริมทรัพย์ต้องใช้สมุดบัญชีเดียวกัน ไม่สร้างกำไรหรือเงินปันผลซ้ำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 123 | GDD-123-01 | [L1539] 0–2 ปี: กิจกรรมผ่านผู้ดูแล เช่น เล่นของเล่น ฟังนิทาน ตรวจสุขภาพ เรียนรู้การเดิน/พูด พบญาติ; ผลขึ้นกับการดูแลและการพัฒนา ไม่เปิดงานหรือกิจกรรมผู้ใหญ่ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 123 | GDD-123-02 | [L1540] 3–11 ปี: เล่นกับเพื่อน อ่านหนังสือ วาดภาพ เล่นกีฬา เรียนดนตรี ไปสวนสัตว์ ไปห้องสมุด ช่วยงานบ้าน เล่นเกม งานวันเด็ก เข้าชมรม ไปทัศนศึกษา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 123 | GDD-123-03 | [L1541] 12–17 ปี: ติวสอบ เลือกสายเรียน แข่งขันกีฬา ชมรม ทำกิจกรรมจิตอาสา เล่นดนตรี ทำพอร์ต คุยกับเพื่อน พัฒนาทักษะดิจิทัล งานชั่วคราวที่อนุญาต และความสัมพันธ์ตามวัย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 123 | GDD-123-04 | [L1542] ผู้ใหญ่: หางาน เรียนต่อ อบรม ออกกำลังกาย ท่องเที่ยว นัดเดต แต่งงาน ดูแลครอบครัว เช่าบ้าน ซื้อบ้าน ขับรถ ทำธุรกิจ ลงทุน สมัครงานอาสา เข้าร่วมกิจกรรมชุมชน สร้างผลงาน พักผ่อน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 123 | GDD-123-05 | [L1543] สูงอายุ: ดูแลสุขภาพ พบลูกหลาน ทำสวน เดินเล่น เรียนรู้ทักษะใหม่ ทำงานที่เหมาะสม อาสาสมัคร จัดการทรัพย์สิน วางแผนมรดก ย้ายที่อยู่ และดูแลคู่สมรส | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 123 | GDD-123-06 | [L1544] ทุกวัยเมื่อมีสิทธิ: ฟังเพลง ดูหนัง อ่านหนังสือ เล่นเกม ทำอาหาร ถ่ายรูป เล่นกับสัตว์ พบแพทย์ ไปวัด/ศาสนสถานตามความสมัครใจ; กิจกรรมซ้ำต้องใช้เวลาและมีผลลดลง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 123 | GDD-123-07 | [L1545] อายุเป็นหนึ่งในเงื่อนไข ไม่ใช่เงื่อนไขเดียว ให้ตรวจสุขภาพ เงิน สถานที่ ผู้ดูแล ใบอนุญาต และเวลา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 124 | GDD-124-01 | [L1548] งานอดิเรก: ดนตรี (กีตาร์ เปียโน กลอง เครื่องดนตรีไทย) กีฬา (ฟุตบอล ว่ายน้ำ แบดมินตัน มวยไทย) ศิลปะ ทำอาหาร ถ่ายภาพ ตกปลา ทำสวน สะสมของ และเดินป่า; แต่ละชนิดมีทักษะ อุปกรณ์ ค่าใช้จ่ายและความเสี่ยง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 124 | GDD-124-02 | [L1549] เทศกาล: สงกรานต์ ลอยกระทง ปีใหม่ งานวัด งานประจำจังหวัด ประเพณีท้องถิ่น และเทศกาลศาสนาตามบริบท; ไม่บังคับตามภูมิหลังของตัวละคร | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 124 | GDD-124-03 | [L1550] ท่องเที่ยว: เลือกสถานที่ งบ วิธีเดินทาง ผู้ร่วมทาง ระยะเวลา กิจกรรม และเอกสารตามประเทศ; ค่าใช้จ่ายหักจริงและมีเหตุการณ์ล่าช้า/ยกเลิก/ความทรงจำ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 124 | GDD-124-04 | [L1551] ร้านเสริมสวย ตัดผม เปลี่ยนการแต่งตัว สปา การดูแลฟันและการดูแลรูปลักษณ์; ผลต่อความพึงพอใจและค่าใช้จ่าย ไม่ให้คุณค่าคนขึ้นกับความสวยงาม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 124 | GDD-124-05 | [L1552] การรักษาหรือศัลยกรรมที่เลือกได้ต้องผ่านอายุ สุขภาพ เงิน การยินยอม และข้อจำกัดแพทย์จำลอง; ผลมีความไม่แน่นอนและการพักฟื้น ไม่ใช้ข้อความโฆษณาหรือคำแนะนำแพทย์จริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 124 | GDD-124-06 | [L1553] ซื้อของขวัญ เครื่องใช้ เครื่องดนตรี อุปกรณ์กีฬา เสื้อผ้า และของสะสมจากบัญชีทรัพย์สินหรือรายการใช้จ่าย; ไม่สร้าง Inventory ใหญ่โดยไม่จำเป็น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 125 | GDD-125-01 | [L1556] โรคมีหมวด อายุที่เกี่ยวข้อง ปัจจัยเสี่ยง ระดับอาการ ระยะฟื้นตัว ผลต่อกิจกรรม ค่าใช้จ่าย และเงื่อนไขกลับเป็นซ้ำ; ตัวอย่างโรคตามวัย ภูมิแพ้ อาการติดเชื้อ โรคเรื้อรัง อุบัติเหตุ ความเสื่อมและภาวะสุขภาพจิต | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 125 | GDD-125-02 | [L1557] แยกอาการที่รับรู้ การวินิจฉัย และสถานะจริง; ตรวจสุขภาพอาจพบภาวะที่ยังไม่แสดงอาการ; AI ห้ามแต่งผลตรวจหรือการรักษาที่ไม่มีในชุดข้อมูล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 125 | GDD-125-03 | [L1558] เลือกสถานพยาบาลตามสิทธิ/งบ พบผู้เชี่ยวชาญ รักษา พักฟื้น ขอความช่วยเหลือ และติดตาม; การรักษาอาจมีค่าใช้จ่ายและระยะเวลาต่อเนื่อง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 125 | GDD-125-04 | [L1559] ความเสี่ยงเสียชีวิตขึ้นกับอายุ ภาวะสุขภาพ อุบัติเหตุและโรค โดยใช้ตารางที่ทดสอบแล้ว ไม่ให้ตายอัตโนมัติแค่ความสุขต่ำหรือเงินหมด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 125 | GDD-125-05 | [L1560] ความพิการใช้การปรับกิจกรรม สิ่งอำนวยความสะดวก งานและการสนับสนุนตามความต้องการ ไม่กำหนดว่าความพิการทำให้ชีวิตด้อยค่า | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 125 | GDD-125-06 | [L1561] เนื้อหาละเอียดอ่อนใช้ระดับการแสดงผลที่เลือกได้; ไม่ให้คำแนะนำการใช้ยา ทำร้ายตนเอง หรือการรักษาจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 126 | GDD-126-01 | [L1564] ข้อมูลสถานที่มีประเทศ จังหวัด/ภูมิภาค สกุลเงิน ภาษา ค่าครองชีพ ตลาดงาน สภาพอากาศ ความเสี่ยง และชุดกฎรายปี | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 126 | GDD-126-02 | [L1565] ประเทศไทยรองรับจังหวัดทุกจังหวัดและกรุงเทพมหานครผ่านทะเบียนข้อมูลสถานที่ที่ต้องจัดทำแยก; สถานที่ขนาดเล็กสร้างเป็นชื่อสมมติภายใต้พื้นที่จริงได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 126 | GDD-126-03 | [L1566] ย้ายบ้าน/จังหวัด: เลือกที่อยู่ ค่าขนย้าย โรงเรียน งานและครัวเรือน; ตรวจว่าคนที่ย้ายมีสิทธิและยินยอม งานเดิมอาจทำทางไกลหรือสิ้นสุดตามสัญญา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 126 | GDD-126-04 | [L1567] ย้ายประเทศ: ตรวจเอกสาร วีซ่า สิทธิทำงาน การรับรองวุฒิ ภาษาและงบ; สัญชาติ ที่พำนักและสถานที่เกิดแยกกัน ไม่เปลี่ยนโดยอัตโนมัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 126 | GDD-126-05 | [L1568] แปลงเงินตามอัตราโลกเกมและค่าธรรมเนียม บัญชีต่างสกุลยังอยู่ ทรัพย์สินและหนี้ประเทศเดิมยังมีอยู่; การเดินทางไม่ทำให้ปีโลกย้อนกลับ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 127 | GDD-127-01 | [L1571] แยกเหตุการณ์/ข้อกล่าวหา การสอบสวน หลักฐานสมมติ การพิจารณา ผลตัดสิน โทษ การอุทธรณ์ และการพ้นโทษ; การถูกกล่าวหาไม่เท่ากับผิด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 127 | GDD-127-02 | [L1572] คดีพลเรือน: สัญญาเช่า หนี้ ทรัพย์สิน การจ้างงาน มรดก และครอบครัว; เลือกเจรจา ไกล่เกลี่ย ขอคำปรึกษา หรือเข้าสู่กระบวนการตามกฎ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 127 | GDD-127-03 | [L1573] ในเรือนจำ: ตารางเวลา งาน/การศึกษาเมื่ออนุญาต ความสัมพันธ์ เยี่ยมญาติ สุขภาพ การประเมินสิทธิปล่อยตัว และการฟื้นฟู; ไม่จำลองขั้นตอนหลบหนีหรือความรุนแรงจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 127 | GDD-127-04 | [L1574] พ้นโทษแล้วกลับเข้าสังคมด้วยที่พัก งาน การฝึกและการสนับสนุน; ประวัติคดีมีผลเฉพาะตามกฎของโลก ไม่ล็อกทุกเส้นทางชีวิตตลอดไป | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 127 | GDD-127-05 | [L1575] AI สร้างได้เฉพาะเหตุการณ์นามธรรมและตัวเลือกที่ระบบรองรับ ไม่ให้คำแนะนำทำผิดกฎหมายจริง; กฎหมายไทยต้องผ่านการตรวจสอบก่อนนำมาเป็นชุดกฎสมจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 128 | GDD-128-01 | [L1578] ผู้เล่นทำพินัยกรรม เลือกผู้รับและสัดส่วนภายใต้กฎ ตั้งผู้จัดการมรดก และปรับแก้เมื่อสถานะเปลี่ยน; ไม่มีพินัยกรรมให้ใช้กฎเริ่มต้นตามโลกเกม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 128 | GDD-128-02 | [L1579] เมื่อเสียชีวิต ปิดสัญญาที่สิ้นสุด ประเมินทรัพย์สินและหนี้ ชำระภาระที่เกี่ยวข้องก่อนแบ่ง จัดการผู้เยาว์และกิจการ; ธุรกรรมมรดกมี ID เดียวต่อรายการ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 128 | GDD-128-03 | [L1580] หน้าสรุปชีวิต: ชื่อ ช่วงปี อายุ สาเหตุการเสียชีวิตที่เหมาะสม ประวัติการศึกษา งาน ครอบครัว ความสัมพันธ์ ผลงาน ความสำเร็จ มูลค่าสุทธิ และเหตุการณ์เด่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 128 | GDD-128-04 | [L1581] เลือกทายาทที่มีสิทธิและยังมีชีวิต รับสถานะของเขาจริง (อายุ งาน เงิน ความสัมพันธ์ สุขภาพ) ไม่สร้างตัวละครใหม่หรือย้อนไปตอนเกิด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 128 | GDD-128-05 | [L1582] ผังตระกูลรองรับญาติหลายรุ่น ความสัมพันธ์ไม่ย้อนแย้งและไม่มีวงจรผู้ปกครอง; เก็บข้อมูลประวัติที่จำเป็น ย่อ NPC ที่ไม่เกี่ยวข้องเพื่อควบคุมขนาดเซฟ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 128 | GDD-128-06 | [L1583] รางวัล/สถิติระดับบัญชีแยกจากทรัพย์สินตัวละครและสิทธิ DLC; ไม่โอนเงินผ่านชีวิตใหม่โดยไม่มีมรดก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 129 | GDD-129-01 | [L1586] โหมดปกติเน้นชีวิตสมจริง; โหมดสถานการณ์พิเศษ/Challenge มีเป้าหมายและกฎคงที่; Sandbox ปรับค่าสถานะและพื้นหลังได้โดยติดป้ายแยก | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 129 | GDD-129-02 | [L1587] ย้อนเวลาแบบทางเลือก: สร้าง snapshot ก่อนช่วงที่อนุญาตและกิ่งเซฟใหม่ คืนอายุ บัญชี RNG เหตุการณ์และ NPC ทั้งหมดพร้อมกัน; ไม่ย้อนเพียงเงินหรือสุ่มใหม่เงียบ ๆ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 129 | GDD-129-03 | [L1588] โหมดแฟนตาซี (เสนอเป็นส่วนเสริม ไม่เปิดปกติ): เรื่องเหนือธรรมชาติ ผี ตำนานไทย เวทมนตร์ แวมไพร์ หรือภารกิจแฟนตาซี ใช้กฎสมมติและทรัพยากรเฉพาะ ไม่ตีความเป็นความจริงทางศาสนาหรือการรักษา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 129 | GDD-129-04 | [L1589] โหมดกลางแจ้ง: เดินป่า ตั้งแคมป์ ตกปลา ดูธรรมชาติ แข่งขันทักษะกลางแจ้ง มีอุปกรณ์ เวลา สภาพอากาศและความเสี่ยงแบบนามธรรม; เลือกไม่ทำกิจกรรมได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 129 | GDD-129-05 | [L1590] แยกสิทธิความสำเร็จและสถิติสำหรับโหมดที่ปรับค่า/ย้อนเวลา เพื่อไม่ให้การเปรียบเทียบปะปน; ไม่บังคับหารายได้จากการขายโหมด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 130 | GDD-130-01 | [L1593] มินิเกมตัวเลือก: ข้อสอบ สัมภาษณ์ ออดิชัน ฝึกดนตรี กีฬา จัดงบธุรกิจ เกมความจำ งานอดิเรก และเกมเสี่ยงโชคจำลอง; ผลมินิเกมแปลงเป็นคะแนนที่จำกัดและตรวจผ่าน Rule Engine | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 130 | GDD-130-02 | [L1594] มีทางเลือกผลอัตโนมัติสำหรับผู้ไม่เล่นมินิเกมหรือมีข้อจำกัดด้านการเข้าถึง โดยปรับให้ไม่เสียเปรียบอย่างไร้เหตุผล | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 130 | GDD-130-03 | [L1595] Achievement ตรวจจากเหตุการณ์ที่บันทึกจริง เช่น จบการศึกษา ทำงานครบอายุงาน สร้างกิจการ ฟื้นตัวจากหนี้ รักษาความสัมพันธ์ ดูแลครอบครัว; ให้รางวัลครั้งเดียวต่อเงื่อนไข | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 130 | GDD-130-04 | [L1596] Challenge มี ID เวอร์ชัน เป้าหมาย ข้อห้าม วันเริ่ม/สิ้นสุดถ้ามี และประเภทเซฟที่รองรับ; ตรวจย้อนหลังได้จากหลักฐาน ไม่ให้ AI ประกาศผ่านเอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 130 | GDD-130-05 | [L1597] ของสะสม: สถิติอาชีพ ผลงานดนตรี/หนัง เหรียญกีฬา แสตมป์/ของสะสมสมมติ ประวัติตระกูล และหมุดหมายชีวิต; การปลดล็อกแยกจากเงินสด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 130 | GDD-130-06 | [L1598] หากมีอันดับออนไลน์ต้องเลือกเข้าร่วม ตรวจความถูกต้องของเซฟ และแยกโหมดปรับค่า; ไม่จำเป็นสำหรับเกมผู้เล่นคนเดียว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 131 | GDD-131-01 | [L1601] ตารางหลัก: Person, Household, Relationship, Location, Calendar, RuleSet, EducationProgram, Credential, Occupation, Rank, Employer, Vacancy, Application, EmploymentContract, WorkProject, Skill, Activity, HealthCondition, Treatment, Asset, Liability, LedgerEntry, Business, Product, Market, Pet, LegalCase, Estate, EventTemplate, EventInstance, EventChain, Memory, Achievement, SaveSnapshot | src/domain/contracts.ts | domain-schemas.test.ts | All 36 canonical tables defined with Zod | TESTED | None |
| 131 | GDD-131-02 | [L1602] ทุกระเบียนต้องมี ID คงที่ เวอร์ชัน สถานะ วันที่เริ่ม/สิ้นสุด ความเป็นเจ้าของ และการอ้างอิงที่ตรวจสอบได้ตามประเภท; ใช้ข้อมูลจริงชุดเดียว ไม่ให้ UI เก็บสถานะคู่ขนาน | src/domain/** | domain-schemas.test.ts | Immutable id, version, status, startDate/endDate, ownerId enforced | TESTED | None |
| 131 | GDD-131-03 | [L1603] Occupation: ID ชื่อไทย ชื่ออังกฤษ/คำค้น กลุ่มงาน ชนิดสัญญาที่อนุญาต ข้อกำหนดอายุ/วุฒิ/ทักษะ/ใบอนุญาต เขตพื้นที่ ฐานค่าจ้าง รูปแบบค่าจ้าง ช่วงระดับ ตำแหน่งที่เลื่อนไปได้ เวลา ภาระ ความเสี่ยง กิจกรรม และ Event Pool; บัญชีข้อ 95–100 เป็นชื่อและโปรไฟล์กลุ่มตั้งต้น ไม่ใช่ระเบียนพร้อมใช้งานครบทุกช่อง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 131 | GDD-131-04 | [L1604] Rank: ID อาชีพที่รองรับ ชื่อ ขั้นที่เข้าถึงได้ เงื่อนไขประสบการณ์/สอบ/ผลงาน เงินเดือนและหน้าที่; เส้นทางอาชีพเป็นกราฟ ไม่จำเป็นต้องเป็นเส้นตรง; ห้ามสร้างขั้นที่ไม่มีอยู่จริงในโปรไฟล์ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 131 | GDD-131-05 | [L1605] Employer และสัญญา: อัตราว่าง งบค่าจ้าง สถานที่ เวลางาน เงินเดือน สวัสดิการ ระยะทดลองงาน ผู้บังคับบัญชา วันเริ่ม/สิ้นสุดและสถานะ; งานที่สิ้นสุดเก็บประวัติไว้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 131 | GDD-131-06 | [L1606] Activity: อายุ/สิทธิ เวลา เงิน อุปกรณ์ NPC ที่เกี่ยวข้อง ข้อจำกัดความถี่ และ Effect Registry; EventTemplate: ประเภท ช่วงวัย บริบท เงื่อนไข น้ำหนัก cooldown ตัวเลือก ผลที่อนุญาต ข้อจำกัดเนื้อหาและ fallback | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 131 | GDD-131-07 | [L1607] ชุดข้อมูลมีสถานะ draft/reviewed/approved/retired; เฉพาะ approved ที่เข้ากันกับกฎและเวอร์ชันระบบจึงเปิดใช้ได้; ข้อมูลจริงที่อิงกฎหมายหรืออัตราค่าใช้จ่ายต้องมีแหล่งและวันที่ตรวจสอบ | src/domain/contracts.ts | domain-schemas.test.ts | DatasetStatus approved-only gate verified | TESTED | None |
| 131 | GDD-131-08 | [L1608] ห้ามสร้างตารางเปล่าแล้วรายงานว่ามีอาชีพพร้อมเล่นครบ; ต้องตรวจระเบียนรายอาชีพและเส้นทางตำแหน่งก่อนเปิดระบบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 132 | GDD-132-01 | [L1611] ทุกค่าต่อไปนี้เป็นค่าเริ่มทดสอบ ไม่ใช่ตัวเลขจริง: ค่าสถานะ 0–100, ค่าความสัมพันธ์ 0–100, ค่าเครียด 0–100; เงินใช้จำนวนหน่วยย่อยที่แน่นอนและปัดตามกฎ ไม่ใช้การสุ่มเศษเงิน | src/domain/primitives.ts, src/engine/core/statsAndPersonality.ts | core-engine.test.ts | [0,100] stat clamping & THB rounding verified | TESTED | None |
| 132 | GDD-132-02 | [L1612] เวลาเสนอให้มี 12 เดือนย่อยต่อรอบปีเพื่อคำนวณสัญญา ตั้งครรภ์ ค่าใช้จ่าย และกำหนดส่ง แต่ UI หลักยังใช้กดเพิ่มอายุ; กิจกรรมสมัครใจใช้แต้มเวลาเสนอ 12 หน่วยต่อปีสำหรับกิจกรรมสำคัญ โดยภาระงาน/เรียน/ดูแลใช้โควตาตามโปรไฟล์; การดูข้อมูลไม่เสียเวลา | src/engine/core/calendar.ts | core-engine.test.ts | 12 sub-months & 12 timePoints verified | TESTED | None |
| 132 | GDD-132-03 | [L1613] ฝึกทักษะตัวอย่าง: เพิ่มพื้นฐาน 2–6 คะแนน × ตัวปรับความถนัด × ความพร้อม × ผลลดลงเมื่อทำซ้ำ; ขีดจำกัด 0–100 และไม่สามารถฝึกเมื่อเงื่อนไขไม่ผ่าน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 132 | GDD-132-04 | [L1614] ความสัมพันธ์ตัวอย่าง: กิจกรรมเชิงบวกเพิ่ม 1–6 คะแนน เหตุการณ์ขัดแย้งลดตามความรุนแรง 2–15 คะแนน; มีตัวปรับความไว้วางใจและประวัติ แยกผลระยะยาว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 132 | GDD-132-05 | [L1615] การสุ่มใช้วิธีข้อ 64–68; ตรวจ hard condition ก่อน น้ำหนักเป็นศูนย์เมื่อไม่เข้าเกณฑ์ หากผลรวมเป็นศูนย์ใช้ fallback หรือไม่มีเหตุการณ์; ห้ามปรับความน่าจะเป็นหลังรู้ผลเพื่อเอาใจหรือทำโทษผู้เล่น | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 132 | GDD-132-06 | [L1616] ลำดับประจำปีเชิงข้อเสนอ: ล็อกรอบ > สร้างช่วงเวลาที่ต้องประมวล > ชำระภาระที่ถึงกำหนด/คำนวณสถานะ > ประมวลเหตุการณ์ตามเวลาโดยหยุดเมื่อมีตัวเลือก > ตรวจผลและความตาย > สรุปและเซฟ; สัญญาและการตายระหว่างช่วงต้องหยุดรายได้/ค่าใช้จ่ายตามสิทธิ | src/engine/core/TurnProcessor.ts | core-engine.test.ts | 6-step turn loop & mid-period cutoff verified | TESTED | None |
| 132 | GDD-132-07 | [L1617] หนี้ สุขภาพ อายุขัย เงินเฟ้อ ราคาทรัพย์สิน และโอกาสเกิดโรคต้องมีตารางเฉพาะก่อนใช้งาน; ทดสอบทั้งค่ากลางและกรณีสุดขั้ว ไม่ใช้ค่าเริ่มต้นเป็นมาตรฐานประเทศจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 132 | GDD-132-08 | [L1618] ปรับค่าโดยวัดการกระจายผลหลาย Seed และกลุ่มชีวิต ไม่ปรับจากชีวิตตัวอย่างเพียงหนึ่งครั้ง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 133 | GDD-133-01 | [L1621] หน้าแรก: ชีวิตปัจจุบัน สร้างชีวิตใหม่ โหลดชีวิตเดิม ประวัติ/ความสำเร็จ ตั้งค่า; ปุ่มที่ยังไม่รองรับต้องปิดและไม่ทำให้เข้าใจว่าทำงานแล้ว | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 133 | GDD-133-02 | [L1622] หน้าชีวิต: ชื่อ/อายุ/ปี/จังหวัด เงินสด แถบสุขภาพ ความสุข สติปัญญา รูปลักษณ์ บันทึกเหตุการณ์ล่าสุด และปุ่มเพิ่มอายุชัดเจน; เมนูหลัก ความสัมพันธ์ อาชีพ/การศึกษา ทรัพย์สิน กิจกรรม และอื่น ๆ ตามวัย | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 133 | GDD-133-03 | [L1623] หน้าอาชีพ: งานปัจจุบัน เงินเดือน/สัญญา ผลงาน ความเครียด เพื่อนร่วมงาน กิจกรรมงาน ประกาศงาน ประวัติและคุณสมบัติ; สายพิเศษมีหน้าโครงการ ภารกิจ สถิติและสัญญาของตน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 133 | GDD-133-04 | [L1624] หน้าเงิน: เงินใช้ได้ มูลค่าสุทธิ รายรับ/รายจ่าย ภาระหนี้ รายการล่าสุด และแยกบัญชีธุรกิจ; หน้า Education แสดงชั้นปี ผลการเรียน สาขา ค่าเรียน กิจกรรมและเส้นทางเรียนต่อ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 133 | GDD-133-05 | [L1625] หน้ากิจกรรมแบ่งตามหมวดและอายุ พร้อมบอกค่าใช้จ่าย เวลา และเหตุผลที่ปิด; หน้าความสัมพันธ์แสดงคนและสถานะโดยไม่เปิดข้อมูลซ่อนของ NPC ที่ตัวละครไม่รู้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 133 | GDD-133-06 | [L1626] หน้าต่างเหตุการณ์มีคำบรรยาย ตัวเลือก ผลที่ทราบล่วงหน้า และความเสี่ยงตามความรู้ของตัวละคร; ผลจริงแสดงหลังยืนยันและไม่สุ่มใหม่เมื่อเปิดซ้ำ; ต้องอ่านข้อความและตัวเลือกได้ด้วยเทคโนโลยีช่วยการเข้าถึง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 133 | GDD-133-07 | [L1627] รองรับหน้าจอมือถือเป็นหลักโดยไม่ผูกเทคโนโลยี; ปรับขนาดตัวอักษร ภาษาไทยตัดบรรทัดถูกต้อง โหมดสีตามระบบ ลดการเคลื่อนไหว และยืนยันการกระทำย้อนกลับไม่ได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 133 | GDD-133-08 | [L1628] หน้ารอ AI ต้องมี fallback ไม่บล็อกผู้เล่นไม่สิ้นสุด; แสดงการสร้างสด/ออฟไลน์และสิทธิความเป็นส่วนตัวตามข้อ 80–85 | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 134 | GDD-134-01 | [L1631] ทดสอบอาชีพทุกระเบียนก่อนเปิด: สมัครผ่าน/ไม่ผ่านคุณสมบัติ เงินเดือนตามช่วงจ้าง สัญญาซ้อน เลื่อนขั้นถูกเส้นทาง เปลี่ยนงาน ออกงาน ตาย และเซฟ/โหลด | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 134 | GDD-134-02 | [L1632] ทดสอบโมดูลเฉพาะ: ผลงานศิลปินรับลิขสิทธิ์ครั้งเดียว; หนังขาดทุนตามงบ; นักกีฬาบาดเจ็บพักได้; เลือกตั้งแพ้แล้วยังเล่นได้; ธุรกิจสต็อกไม่ติดลบ; ผู้เช่าไม่ซ้ำ; สวนสัตว์ไม่สูญหายสัตว์เมื่อย้าย; คดีไม่ทำให้ทรัพย์สินหายโดยไม่มีธุรกรรม | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 134 | GDD-134-03 | [L1633] ทดสอบทุกหมวดช่วงวัยกับ AI: เหตุการณ์ตรงบริบท ตัวเลือกทำได้อย่างน้อยหนึ่งข้อ ไม่กล่าวถึง NPC ที่ไม่มีอยู่ ไม่เปิดอาชีพโดยข้ามคุณสมบัติ และผลผ่าน Registry; ปิด AI แล้วเล่นครบชีวิตได้ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 134 | GDD-134-04 | [L1634] กำหนดเป้าหมายคลังตั้งต้นเสนอ: 10 แม่แบบเหตุการณ์ต่อกลุ่มอาชีพ, 5 แม่แบบเฉพาะต่อสายพิเศษที่เปิด, 20 ต่อช่วงวัย, 10 ต่อระบบเศรษฐกิจ/สุขภาพ/ครอบครัวหลัก; แม่แบบร่วมอาจใช้หลายกลุ่มแต่ไม่นับเป็นเนื้อหาเฉพาะที่ยังไม่ได้สร้าง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 134 | GDD-134-05 | [L1635] จำลองอัตโนมัติเป้าหมาย 10,000 ชีวิตหลาย Seed หลังมีระบบจริง ตรวจการกระจายอายุ เงิน หนี้ การว่างงาน การศึกษาจบ ชื่อเสียง และเหตุการณ์ซ้ำ; บันทึกผลเทียบค่าที่อนุมัติ ไม่กล่าวว่าผ่านจนกว่าจะรันจริง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 134 | GDD-134-06 | [L1636] ทดสอบเซฟเสียหาย ย้ายเวอร์ชัน การกดซ้ำ การปิดเกมระหว่างจ่ายเงิน การคืนสถานะ snapshot และการสูญเสียอินเทอร์เน็ต; ตรวจการเข้าถึง UI ภาษาไทยและโหมดกรองเนื้อหา | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 134 | GDD-134-07 | [L1637] ทุกฟีเจอร์มี Traceability: ข้อ GDD > ข้อกำหนดระบบ > ชุดข้อมูล > หน้าจอ/การกระทำ > กรณีทดสอบ > สถานะ; สิ่งที่ยังไม่ทดสอบระบุ Pending ไม่ใช่ Done | RELEASE_CHECKLIST.md, FEATURE_COVERAGE.md | docs-checklist.test.ts | Traceability matrix active; 10k-sim in M6 | IN_PROGRESS | None |
| 135 | GDD-135-01 | [L1640] ฉบับ 3.0 รวมข้อ 01–135 และบัญชีอาชีพ 330 รายการใน 29 กลุ่มที่มีรหัสไม่ซ้ำ พร้อมตัวอย่างโปรไฟล์กลุ่ม เส้นทาง เงื่อนไข งานชั่วคราว/ฟรีแลนซ์ โมดูลอาชีพเฉพาะ และ AI/RNG | FEATURE_COVERAGE.md, scripts/verify-release-gate.ts | docs-checklist.test.ts | M1 complete; M2-M7 pending | IN_PROGRESS | None |
| 135 | GDD-135-02 | [L1641] ตรวจขอบเขตจากไฟล์ฉบับก่อนและใช้รายการฟีเจอร์สาธารณะของเกมแนวต้นแบบเป็นแนวอ้างอิงเพิ่มเติม ไม่อ้างว่าเป็นข้อมูลภายในหรือรายการทุกฟีเจอร์/DLC ของ BitLife ที่ตรวจสอบครบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 135 | GDD-135-03 | [L1642] ขอบเขตที่มีในเอกสาร: ชีวิตพื้นฐาน ครอบครัว การศึกษา อาชีพ สุขภาพ การเงิน ธุรกิจ การลงทุน บ้านและรถ สัตว์เลี้ยง ชื่อเสียง การเมือง กฎหมาย เรือนจำ โลกจำลอง การสืบทอด กิจกรรม มินิเกม โหมดเสริม ความท้าทาย AI/RNG ข้อมูลและการทดสอบ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 135 | GDD-135-04 | [L1643] ขอบเขตที่ยังไม่เสร็จในระดับข้อมูลพร้อมใช้: ระเบียนคุณสมบัติ/เงินเดือน/เส้นทางตำแหน่งรายอาชีพทั้งหมด, ชุดข้อมูลตำแหน่งย่อย 1,000+ ตามเป้าหมายเดิม, คลังเหตุการณ์จริง, ทะเบียนจังหวัดและประเทศ, ตารางโรคและอายุขัย, ตารางภาษีและกฎหมายรายปี, ตัวเลขบาลานซ์ที่ทดสอบแล้ว, ภาพ UI, เทคโนโลยีและต้นทุน AI จริง; ไม่รายงานว่ามีสิ่งเหล่านี้ครบเพียงเพราะมีหัวข้อ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 135 | GDD-135-05 | [L1644] งานพัฒนาระยะต้น: Core + RNG/Rules/Save > Education/Career/Finance/Health/Relationship > NPC/Memory/AI Event Pipeline > ครอบครัว/ทรัพย์สิน/มรดก > ธุรกิจและอาชีพพิเศษ > โหมดเสริม/กิจการเฉพาะ > ทดสอบและเผยแพร่; สามารถจัดลำดับใหม่ได้เมื่อเจ้าของอนุมัติ | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 135 | GDD-135-06 | [L1645] ก่อนพัฒนาระบบใด ให้แปลงข้อกำหนดเป็นสเปกระบบและข้อมูลที่ครบ ตรวจเงื่อนไขและเกณฑ์ยอมรับ แล้วจึงสร้างและทดสอบ ไม่ตัดระบบจากวิสัยทัศน์ฉบับเต็มเพราะยังไม่ทำใน MVP | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 135 | GDD-135-07 | [L1646] การตัดสินใจใหม่ที่เสนอโดยผู้จัดทำ: แบ่งโปรไฟล์เงินเดือน E1–E4/S, คะแนนคัดเลือก, แต้มเวลา, สัดส่วน Career Event Pool, การแยกโหมดแฟนตาซี และเป้าหมายคลัง/ทดสอบ เป็นค่าเสนอรออนุมัติ ไม่ใช่สิ่งที่ผู้ใช้ยืนยัน | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 135 | GDD-135-08 | [L1647] เอกสารนี้เป็นข้อความล้วน ไม่มีโค้ดเกม และใช้แทน Master GDD v2.1 ได้โดยไม่ต้องรวมไฟล์เอง | Pending | Pending | Not yet executed | NOT_STARTED | None |
| 135 | GDD-135-09 | [L1648] แหล่งแนวคิดฟีเจอร์สาธารณะที่ใช้ตรวจช่องว่าง (ตรวจเมื่อจัดทำฉบับนี้): https://bitlifeapp.com/updates/ ; https://bitlife.zendesk.com/hc/en-us/articles/5165168014228-What-are-Job-Packs ; https://apps.apple.com/us/app/bitlife-life-simulator/id1374403536 ; https://bitlifeapp.com/whats-new/magic-mode-is-out-now ; https://bitlifeapp.com/whats-new/ultimate-fighter-mode | Pending | Pending | Not yet executed | NOT_STARTED | None |

## Part 4 — Post-Deployment Verification Checklist (`DEPLOY-01..DEPLOY-07`, M7 after GO)

| Section ID | Requirement ID | Requirement | Data/Implementation Paths | Test IDs | Observed Result | Status | Blocker |
|---|---|---|---|---|---|---|---|
| DEPLOY | DEPLOY-01 | Verify GitHub authentication (slatar1997) and dedicated repository (thai-life-simulator) + visibility confirmation. | Pending (M7) | Pending | Not yet executed | NOT_STARTED | Gated on 100% Pre-Release GO (M7) |
| DEPLOY | DEPLOY-02 | Commit approved release files, lockfile, build config and public-safe docs; push to main without force-push or secrets. | Pending (M7) | Pending | Not yet executed | NOT_STARTED | Gated on 100% Pre-Release GO (M7) |
| DEPLOY | DEPLOY-03 | Configure Vite base for actual Pages subpath (/thai-life-simulator/) and enable GitHub Pages with GitHub Actions source. | Pending (M7) | Pending | Not yet executed | NOT_STARTED | Gated on 100% Pre-Release GO (M7) |
| DEPLOY | DEPLOY-04 | Configure controlled workflow_dispatch GitHub Actions Pages workflow running npm ci, typecheck, test, verify:gate, build and Pages deploy. | Pending (M7) | Pending | Not yet executed | NOT_STARTED | Gated on 100% Pre-Release GO (M7) |
| DEPLOY | DEPLOY-05 | Trigger approved deployment, verify Actions run status and obtain real https://slatar1997.github.io/thai-life-simulator/ URL. | Pending (M7) | Pending | Not yet executed | NOT_STARTED | Gated on 100% Pre-Release GO (M7) |
| DEPLOY | DEPLOY-06 | Open published HTTPS site in real browser (desktop & mobile) and verify fresh start, creation, age-up, choices, careers, save/reload, offline play and zero console/network errors. | Pending (M7) | Pending | Not yet executed | NOT_STARTED | Gated on 100% Pre-Release GO (M7) |
| DEPLOY | DEPLOY-07 | Complete post-release checklist and DEPLOYMENT_REPORT.md with repo URL, Pages URL, commit SHA, Actions run URL, date and smoke-test results. | Pending (M7) | Pending | Not yet executed | NOT_STARTED | Gated on 100% Pre-Release GO (M7) |
