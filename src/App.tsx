import { useEffect, useState } from 'react';

type HashRoute =
  | '#/'
  | '#/new-life'
  | '#/play'
  | '#/saves'
  | '#/achievements'
  | '#/compendium'
  | '#/settings'
  | '#/debug';

const ROUTE_META: Record<HashRoute, { testId: string; titleTH: string; descTH: string }> = {
  '#/': {
    testId: 'screen-home',
    titleTH: 'หน้าหลัก — Thai Life Simulator',
    descTH: 'โครงสร้างพื้นฐาน Milestone 1 (F01–F07) พร้อมใช้งานในระดับเอนจินและฐานข้อมูล; ส่วนติดต่อผู้ใช้เต็มรูปแบบกำหนดไว้ใน Milestone 6 (F28)',
  },
  '#/new-life': {
    testId: 'screen-new-life',
    titleTH: 'สร้างตัวละครใหม่',
    descTH: 'ระบบสร้างตัวละครและโหมดการเล่น (src/engine/core) พร้อมใช้งานใน M1; หน้าจอ Character Studio กำหนดไว้ใน M6',
  },
  '#/play': {
    testId: 'screen-play',
    titleTH: 'จำลองชีวิตประจำปี',
    descTH: 'วงจรรอบปี 12 เดือนย่อย และ 12 แต้มเวลา (TurnProcessor) พร้อมใช้งานใน M1; หน้าจอหลักกำหนดไว้ใน M6',
  },
  '#/saves': {
    testId: 'screen-saves',
    titleTH: 'จัดการช่องเซฟ (IndexedDB)',
    descTH: 'ระบบ SaveManager, Time-Rewind, Migration v0→v1 และ Export/Import (src/persistence) พร้อมใช้งานใน M1; หน้าจอจัดการเซฟกำหนดไว้ใน M6',
  },
  '#/achievements': {
    testId: 'screen-achievements',
    titleTH: 'ความสำเร็จและชาเลนจ์',
    descTH: 'กำหนดการพัฒนาใน Milestone 5 (F26) และ Milestone 6 (F28)',
  },
  '#/compendium': {
    testId: 'screen-compendium',
    titleTH: 'สารานุกรมอาชีพและเหตุการณ์',
    descTH: 'กำหนดการพัฒนาใน Milestone 4–6 (330 อาชีพ, 1,000+ ตำแหน่ง, 620+ เหตุการณ์)',
  },
  '#/settings': {
    testId: 'screen-settings',
    titleTH: 'ตั้งค่าระบบ',
    descTH: 'กำหนดการตั้งค่าธีม การเข้าถึง และโหมด AI ใน Milestone 2 และ Milestone 6',
  },
  '#/debug': {
    testId: 'screen-debug',
    titleTH: 'ตัวตรวจสอบ RNG และสถานะระบบ',
    descTH: 'เอนจินสุ่ม 8 สตรีม (SeededRNGEngine) พร้อมใช้งานใน M1; หน้าจอ Dev Inspector กำหนดไว้ใน M6',
  },
};

function normalizeHash(hash: string): HashRoute {
  if (hash in ROUTE_META) {
    return hash as HashRoute;
  }
  return '#/';
}

export function App() {
  const [route, setRoute] = useState<HashRoute>(() => normalizeHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(normalizeHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const current = ROUTE_META[route];

  return (
    <div className="min-h-screen p-6 max-w-4xl mx-auto">
      <header className="mb-6 border-b pb-4" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold">Thai Life Simulator — เกมจำลองชีวิตไทย</h1>
          <span className="px-3 py-1 rounded text-sm font-semibold bg-amber-100 text-amber-900">
            M1 Foundation Shell (NO-GO)
          </span>
        </div>
        <nav className="mt-4 flex flex-wrap gap-2 text-sm" aria-label="Primary routes">
          {(Object.keys(ROUTE_META) as HashRoute[]).map((key) => (
            <a
              key={key}
              href={key}
              className={`px-3 py-1 rounded border ${
                route === key ? 'font-bold bg-teal-700 text-white border-teal-700' : ''
              }`}
              style={route !== key ? { borderColor: 'var(--border-subtle)' } : undefined}
            >
              {key}
            </a>
          ))}
        </nav>
      </header>

      <main
        data-testid={current.testId}
        className="rounded-lg border p-6 shadow-sm"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <h2 className="text-xl font-semibold mb-2">{current.titleTH}</h2>
        <p className="text-base" style={{ color: 'var(--text-secondary)' }}>
          {current.descTH}
        </p>
      </main>
    </div>
  );
}

export default App;
