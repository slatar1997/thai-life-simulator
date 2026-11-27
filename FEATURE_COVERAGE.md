# Feature Coverage Matrix — All 135 GDD Sections (`01–135`)

- **Source Spec**: `/home/antigravity/upload/Thai_Life_Simulator_Master_GDD_v3.0.txt` (135 Sections)
- **Cross-Link**: `RELEASE_CHECKLIST.md` (`938` GDD atomic rows + `12` `DATA` + `14` `GATE` + `7` `DEPLOY`)
- **Allowed Statuses**: `NOT_STARTED | IN_PROGRESS | IMPLEMENTED | TESTED | BLOCKED`

## Summary Count by Status

| Status | Section Count |
|---|---:|
| `NOT_STARTED` | 105 |
| `IN_PROGRESS` | 29 |
| `IMPLEMENTED` | 0 |
| `TESTED` | 1 |
| `BLOCKED` | 0 |
| **Total** | **135** |

## Complete 135-Section Coverage Table

| Section ID | GDD Section Title | Milestone | Checklist Row IDs | Implementation & Data Paths | Test Evidence IDs | Status | Notes |
|---|---|---|---|---|---|---|---|
| 01 | วิสัยทัศน์และขอบเขต | M1+ | GDD-001-01..GDD-001-05 (5) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 02 | วงจรการเล่น | M1+ | GDD-002-01..GDD-002-04 (4) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 03 | การสร้างตัวละคร | M1+ | GDD-003-01..GDD-003-05 (5) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 04 | ค่าสถานะตัวละคร | M1+ | GDD-004-01..GDD-004-05 (5) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 05 | บุคลิกภาพและความสามารถ | M1+ | GDD-005-01..GDD-005-04 (4) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 06 | อายุและเวลา | M1+ | GDD-006-01..GDD-006-05 (5) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 07 | การประมวลผลประจำปี | M1+ | GDD-007-01..GDD-007-06 (6) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 08 | ครอบครัว | M3 | GDD-008-01..GDD-008-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 09 | ความสัมพันธ์และสังคม | M3 | GDD-009-01..GDD-009-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 10 | ความรักและการสมรส | M3 | GDD-010-01..GDD-010-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 11 | การมีลูกและการเลี้ยงดู | M3 | GDD-011-01..GDD-011-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 12 | การศึกษาไทย | M3 | GDD-012-01..GDD-012-08 (8) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 13 | ทักษะและกิจกรรมนอกหลักสูตร | M3 | GDD-013-01..GDD-013-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 14 | อาชีพทั่วไป | M4 | GDD-014-01..GDD-014-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 15 | อาชีพเฉพาะทาง | M4 | GDD-015-01..GDD-015-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 16 | อาชีพพิเศษและวงการบันเทิง | M4 | GDD-016-01..GDD-016-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 17 | การเงินส่วนบุคคล | M3 | GDD-017-01..GDD-017-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 18 | ธนาคาร หนี้ ภาษี และประกัน | M3 | GDD-018-01..GDD-018-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 19 | ที่อยู่อาศัยและอสังหาริมทรัพย์ | M3 | GDD-019-01..GDD-019-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 20 | ยานพาหนะและทรัพย์สินส่วนตัว | M3 | GDD-020-01..GDD-020-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 21 | สุขภาพกาย | M3 | GDD-021-01..GDD-021-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 22 | สุขภาพจิตและพฤติกรรมเสพติด | M3 | GDD-022-01..GDD-022-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 23 | กิจกรรมและวิถีชีวิต | M3 | GDD-023-01..GDD-023-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 24 | สัตว์เลี้ยง | M3 | GDD-024-01..GDD-024-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 25 | ชื่อเสียงและสื่อสังคม | M4 | GDD-025-01..GDD-025-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 26 | ธุรกิจ | M5 | GDD-026-01..GDD-026-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 27 | การลงทุน | M5 | GDD-027-01..GDD-027-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 28 | การพนันและความเสี่ยงทางการเงิน | M5 | GDD-028-01..GDD-028-04 (4) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 29 | กฎหมายและอาชญากรรม | M5 | GDD-029-01..GDD-029-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 30 | เรือนจำและการกลับคืนสังคม | M5 | GDD-030-01..GDD-030-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 31 | กลุ่มอาชญากรรมและอาชีพนอกกฎหมาย | M5 | GDD-031-01..GDD-031-04 (4) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 32 | การเมืองและราชการระดับบริหาร | M4 | GDD-032-01..GDD-032-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 33 | การเดินทางและการย้ายถิ่น | M2/M5 | GDD-033-01..GDD-033-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 34 | สถานะพิเศษและเส้นทางชีวิตทางเลือก | M5 | GDD-034-01..GDD-034-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 35 | เหตุการณ์สุ่มและเครื่องมือสร้างเหตุการณ์ | M2/M5 | GDD-035-01..GDD-035-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 36 | ตัวเลือกและผลกระทบ | M2/M5 | GDD-036-01..GDD-036-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 37 | การจำลอง NPC | M2/M5 | GDD-037-01..GDD-037-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 38 | โลกและเศรษฐกิจมหภาค | M2/M5 | GDD-038-01..GDD-038-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 39 | การเสียชีวิต | M3 | GDD-039-01..GDD-039-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 40 | มรดกและการเล่นหลายรุ่น | M3 | GDD-040-01..GDD-040-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 41 | ความสำเร็จและความท้าทาย | M5 | GDD-041-01..GDD-041-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 42 | ของสะสมและประวัติผู้เล่น | M5 | GDD-042-01..GDD-042-04 (4) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 43 | มินิเกม | M5 | GDD-043-01..GDD-043-04 (4) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 44 | UI และ UX | M6 | GDD-044-01..GDD-044-11 (11) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 45 | ภาษาไทยและการปรับบริบท | M1+ | GDD-045-01..GDD-045-06 (6) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 46 | การบันทึกและโหลดเกม | M1+ | GDD-046-01..GDD-046-08 (8) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 47 | โครงสร้างข้อมูลเชิงออกแบบ (ไม่ใช่โค้ด) | M1 | GDD-047-01..GDD-047-14 (14) | src/domain/** | domain-schemas.test.ts | TESTED | All 14/14 schema bullets implemented and tested in M1 |
| 48 | การออกแบบเนื้อหาเหตุการณ์ | M2/M5 | GDD-048-01..GDD-048-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 49 | บาลานซ์และความน่าจะเป็น | M2/M5 | GDD-049-01..GDD-049-10 (10) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 50 | ความเชื่อมโยงระหว่างระบบ | M1+ | GDD-050-01..GDD-050-09 (9) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 51 | การตั้งค่าและโหมดเกม | M1+ | GDD-051-01..GDD-051-04 (4) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 52 | โมเดลรายได้และการเผยแพร่ | M1+ | GDD-052-01..GDD-052-04 (4) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 53 | ข้อกำหนดที่ไม่ใช่ฟีเจอร์ | M1+ | GDD-053-01..GDD-053-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 54 | กรณีทดสอบสำคัญ | M1+ | GDD-054-01..GDD-054-13 (13) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 55 | เกณฑ์ยอมรับงาน | M1+ | GDD-055-01..GDD-055-08 (8) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 56 | ลำดับการพัฒนา | M1+ | GDD-056-01..GDD-056-P6 (9) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 57 | กฎสำหรับ AI Developer | M1+ | GDD-057-01..GDD-057-09 (9) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 58 | เอกสารที่ต้องจัดทำต่อ | M1+ | GDD-058-01..GDD-058-10 (10) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 59 | รายการที่ยังต้องตัดสินใจ | M1+ | GDD-059-01..GDD-059-09 (9) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 60 | สรุปสถานะเอกสาร | M1+ | GDD-060-01..GDD-060-06 (6) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 61 | สถาปัตยกรรมระบบสร้างเหตุการณ์แบบผสม (Hybrid AI + RNG + Rules) | M2/M5 | GDD-061-01..GDD-061-12 (12) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 62 | ประเภทและแหล่งที่มาของเหตุการณ์ | M2/M5 | GDD-062-01..GDD-062-12 (12) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 63 | วงจรชีวิตเหตุการณ์และคิวประมวลผล | M2/M5 | GDD-063-01..GDD-063-11 (11) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 64 | RNG: เมล็ดสุ่มและความสามารถในการทำซ้ำ (Seed & Reproducibility) | M1+ | GDD-064-01..GDD-064-08 (8) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 65 | RNG: โอกาส น้ำหนัก และลำดับการสุ่ม | M1+ | GDD-065-01..GDD-065-10 (10) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 66 | ตารางจำนวนเหตุการณ์และความหายาก (ค่าเริ่มต้นเสนอ) | M1+ | GDD-066-01..GDD-066-08 (8) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 67 | RNG สำหรับผลของตัวเลือกและทักษะ | M1+ | GDD-067-01..GDD-067-08 (8) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 68 | Event Director: ความหลากหลายและการควบคุมจังหวะ | M2/M5 | GDD-068-01..GDD-068-08 (8) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 69 | AI Context Engine และข้อมูลที่ส่งให้โมเดล | M2/M5 | GDD-069-01..GDD-069-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 70 | ระบบความทรงจำและความต่อเนื่อง (Life Memory) | M2/M5 | GDD-070-01..GDD-070-08 (8) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 71 | ข้อกำหนดการสร้างเหตุการณ์ด้วย AI (Generation Contract) | M2/M5 | GDD-071-01..GDD-071-09 (9) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 72 | โครงสร้างข้อมูลเหตุการณ์และตัวเลือก (เพิ่มเติมข้อ 47–48) | M1+ | GDD-072-01..GDD-072-09 (9) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 73 | Action & Effect Registry (รายการการกระทำที่อนุญาต) | M1+ | GDD-073-01..GDD-073-11 (11) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 74 | Event Validator และการป้องกันข้อมูลขัดแย้ง | M2/M5 | GDD-074-01..GDD-074-10 (10) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 75 | Consequence Engine และความถูกต้องของผล | M2/M5 | GDD-075-01..GDD-075-08 (8) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 76 | Event Chain และเรื่องราวต่อเนื่องข้ามปี | M2/M5 | GDD-076-01..GDD-076-09 (9) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 77 | NPC AI, การตัดสินใจ และบทสนทนา | M2/M5 | GDD-077-01..GDD-077-08 (8) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 78 | ระบบโลกจำลองและ AI World Events | M2/M5 | GDD-078-01..GDD-078-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 79 | แผนคลังเหตุการณ์ครอบคลุมระบบทั้งเกม | M2/M5 | GDD-079-01..GDD-079-14 (14) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 80 | การสร้างข้อมูลล่วงหน้าและการสร้างสด (Offline/Online Generation) | M2/M5 | GDD-080-01..GDD-080-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 81 | ประสิทธิภาพ ค่าใช้จ่าย และข้อจำกัด AI | M2/M5 | GDD-081-01..GDD-081-09 (9) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 82 | Fallback, การจัดการข้อผิดพลาด และการเล่นออฟไลน์ | M2/M5 | GDD-082-01..GDD-082-08 (8) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 83 | Save/Load สำหรับ AI, RNG และเหตุการณ์ค้าง | M1+ | GDD-083-01..GDD-083-07 (7) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 84 | ความปลอดภัย ความเป็นส่วนตัว และความเหมาะสมของเนื้อหา | M2/M5 | GDD-084-01..GDD-084-08 (8) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 85 | UI/UX สำหรับ AI และ RNG | M6 | GDD-085-01..GDD-085-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 86 | เครื่องมือจัดทำและตรวจเนื้อหา (Content Pipeline) | M2/M5 | GDD-086-01..GDD-086-08 (8) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 87 | ตัวอย่างการประมวลผลครบวงจร | M2/M5 | GDD-087-01..GDD-087-EXD (20) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 88 | แผนทดสอบ AI และ RNG | M2/M5 | GDD-088-01..GDD-088-13 (13) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 89 | เกณฑ์ยอมรับและลำดับการพัฒนาระบบ AI/RNG | M2/M5 | GDD-089-01..GDD-089-10 (10) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 90 | รายการข้อกำหนดและการตัดสินใจที่ยังต้องลงรายละเอียด | M2/M5 | GDD-090-01..GDD-090-09 (9) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 91 | หลักการออกแบบอาชีพทั้งเกม | M4 | GDD-091-01..GDD-091-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 92 | ตลาดแรงงาน นายจ้าง และประกาศงาน | M4 | GDD-092-01..GDD-092-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 93 | การคัดเลือก สัญญา รายได้ และสูตรเสนอ | M4 | GDD-093-01..GDD-093-09 (9) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 94 | ชีวิตการทำงาน ผลงาน เวลา และการเปลี่ยนอาชีพ | M4 | GDD-094-01..GDD-094-08 (8) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 95 | บัญชีอาชีพตั้งต้น (1/6) | M4 | GDD-095-01..GDD-095-C05 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 96 | บัญชีอาชีพตั้งต้น (2/6) | M4 | GDD-096-01..GDD-096-C10 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 97 | บัญชีอาชีพตั้งต้น (3/6) | M4 | GDD-097-01..GDD-097-C15 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 98 | บัญชีอาชีพตั้งต้น (4/6) | M4 | GDD-098-01..GDD-098-C20 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 99 | บัญชีอาชีพตั้งต้น (5/6) | M4 | GDD-099-01..GDD-099-C25 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 100 | บัญชีอาชีพตั้งต้น (6/6) | M4 | GDD-100-01..GDD-100-C29 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 101 | ข้อยกเว้นรายอาชีพและงานชั่วคราว/อิสระ | M4 | GDD-101-01..GDD-101-08 (8) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 102 | Career AI/RNG และเหตุการณ์เฉพาะงาน | M4 | GDD-102-01..GDD-102-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 103 | ข้าราชการ รัฐวิสาหกิจ และการรับราชการไทย | M4 | GDD-103-01..GDD-103-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 104 | ทหาร ตำรวจ และกู้ภัย | M4 | GDD-104-01..GDD-104-04 (4) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 105 | วิชาชีพควบคุม การแพทย์ กฎหมาย และการบิน | M4 | GDD-105-01..GDD-105-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 106 | นักดนตรี นักร้อง และโปรดิวเซอร์ | M4 | GDD-106-01..GDD-106-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 107 | นักแสดง นายแบบนางแบบ และผู้กำกับภาพยนตร์ | M4 | GDD-107-01..GDD-107-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 108 | นักกีฬาอาชีพและการบริหารทีม | M4 | GDD-108-01..GDD-108-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 109 | นักแข่งรถและมอเตอร์สปอร์ต | M4 | GDD-109-01..GDD-109-04 (4) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 110 | นักบินอวกาศและงานวิทยาศาสตร์ระดับสูง | M4 | GDD-110-01..GDD-110-04 (4) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 111 | งานข่าวกรอง การเมือง และบทบาทสาธารณะ | M4 | GDD-111-01..GDD-111-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 112 | ชีวิตครีเอเตอร์ งานอิสระ และศิลปิน | M4 | GDD-112-01..GDD-112-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 113 | เจ้าของทรัพย์สินให้เช่า | M5 | GDD-113-01..GDD-113-04 (4) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 114 | ธุรกิจและผู้บริหารแบบละเอียด | M5 | GDD-114-01..GDD-114-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 115 | เกษตร ฟาร์ม และธุรกิจตามฤดูกาลไทย | M5 | GDD-115-01..GDD-115-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 116 | พิพิธภัณฑ์ งานประมูล และของสะสม | M5 | GDD-116-01..GDD-116-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 117 | สวนสัตว์ ศูนย์อนุรักษ์ และสัตว์หายาก | M5 | GDD-117-01..GDD-117-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 118 | คาสิโนจำลอง ลอตเตอรี่ และกิจการความบันเทิง | M5 | GDD-118-01..GDD-118-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 119 | ชุมชนทางเลือก ศาสนา ราชวงศ์ และชีวิตนอกระบบ | M5 | GDD-119-01..GDD-119-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 120 | การศึกษาไทยแบบละเอียด | M3 | GDD-120-01..GDD-120-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 121 | ความสัมพันธ์ ครอบครัว และชีวิตในบ้านแบบละเอียด | M3 | GDD-121-01..GDD-121-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 122 | การเงิน ภาษี สวัสดิการและชีวิตยามวิกฤต | M3 | GDD-122-01..GDD-122-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 123 | บัญชีกิจกรรมตามช่วงวัย | M3 | GDD-123-01..GDD-123-07 (7) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 124 | กิจกรรมไทย งานอดิเรก การท่องเที่ยวและการปรับรูปลักษณ์ | M3 | GDD-124-01..GDD-124-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 125 | สุขภาพ อายุขัย โรคและการฟื้นตัวแบบละเอียด | M3 | GDD-125-01..GDD-125-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 126 | การเดินทาง การย้ายถิ่น สัญชาติและแผนที่โลก | M2/M5 | GDD-126-01..GDD-126-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 127 | กฎหมาย คดี การกลับคืนสังคม และข้อพิพาทพลเรือน | M5 | GDD-127-01..GDD-127-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 128 | มรดก การสืบทอด ชีวิตหลายรุ่น และประวัติชีวิต | M3 | GDD-128-01..GDD-128-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 129 | โหมดเสริม Sandbox ย้อนเวลา และแฟนตาซี | M5 | GDD-129-01..GDD-129-05 (5) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 130 | มินิเกม ความสำเร็จ ความท้าทาย และการเล่นซ้ำ | M5 | GDD-130-01..GDD-130-06 (6) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 131 | ทะเบียนข้อมูลจริงที่ต้องจัดทำและสัญญาระหว่างระบบ | M1+ | GDD-131-01..GDD-131-08 (8) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 132 | ข้อเสนอสูตรและค่าบาลานซ์ร่วม | M1+ | GDD-132-01..GDD-132-08 (8) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 133 | UI/UX และเส้นทางหน้าจอเพิ่มเติม | M6 | GDD-133-01..GDD-133-08 (8) | Pending | Pending | NOT_STARTED | Pre-code baseline |
| 134 | แผนตรวจสอบขอบเขต เนื้อหา AI และระบบใหม่ | M1+ | GDD-134-01..GDD-134-07 (7) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
| 135 | สถานะ ความครบถ้วน และลำดับนำไปพัฒนา | M1+ | GDD-135-01..GDD-135-09 (9) | M1 foundation (src/domain, src/rng, src/engine/core, src/persistence) | tests/unit/m1-foundation/*.test.ts | IN_PROGRESS | M1 foundation tested; M2-M6 systems pending |
