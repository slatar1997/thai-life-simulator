import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { expect, test } from '@playwright/test';
import { auditMandatoryRootDocs, getProjectRootPath } from '../helpers';

const MANDATORY_DOCS = [
  { file: 'README.md', headingHint: /thai life simulator|readme/i },
  { file: 'START_HERE.md', headingHint: /start here|เริ่มต้น/i },
  { file: 'PROJECT_STATUS.md', headingHint: /project status|สถานะ/i },
  { file: 'IMPLEMENTATION_PLAN.md', headingHint: /implementation plan|แผน/i },
  { file: 'FEATURE_COVERAGE.md', headingHint: /feature coverage|ความครอบคลุม/i },
  { file: 'RELEASE_CHECKLIST.md', headingHint: /release checklist|รายการตรวจ/i },
  { file: 'CHANGELOG.md', headingHint: /changelog|บันทึกการเปลี่ยนแปลง/i },
  { file: 'TEST_REPORT.md', headingHint: /test report|รายงานการทดสอบ/i },
  { file: 'DEPLOYMENT_REPORT.md', headingHint: /deployment report|รายงานการเผยแพร่/i },
] as const;

const VALID_COVERAGE_STATUSES = new Set([
  'NOT_STARTED',
  'IN_PROGRESS',
  'IMPLEMENTED',
  'TESTED',
  'BLOCKED',
]);

test.describe('F02 — Mandatory 9 Root Docs & Pre-Code Atomic RELEASE_CHECKLIST (@tier1)', { tag: '@tier1' }, () => {
  test('T1-F02-01: all 9 mandatory root markdown deliverables exist and are non-empty', async () => {
    const audit = await auditMandatoryRootDocs();
    expect(audit.missingDocs, `Missing docs: ${audit.missingDocs.join(', ')}`).toEqual([]);
    expect(audit.emptyDocs, `Empty docs: ${audit.emptyDocs.join(', ')}`).toEqual([]);

    const root = getProjectRootPath();
    for (const doc of MANDATORY_DOCS) {
      const fullPath = path.join(root, doc.file);
      const stat = await fs.stat(fullPath);
      expect(stat.size, `${doc.file} should be > 200 bytes`).toBeGreaterThan(200);

      const content = await fs.readFile(fullPath, 'utf-8');
      const firstHeading = content.split(/\r?\n/).find((line) => line.trim().startsWith('# '));
      expect(firstHeading, `${doc.file} must start with a top-level # heading`).toBeDefined();
      expect(firstHeading ?? '').toMatch(doc.headingHint);
    }
  });

  test('T1-F02-02: FEATURE_COVERAGE.md maps all 135 GDD sections with valid status enum', async () => {
    const root = getProjectRootPath();
    const content = await fs.readFile(path.join(root, 'FEATURE_COVERAGE.md'), 'utf-8');
    const lines = content.split(/\r?\n/);

    const seenSections = new Set<string>();
    for (const line of lines) {
      if (!line.trim().startsWith('|')) continue;
      const cells = line
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim());
      if (cells.length < 3) continue;

      const secMatch = cells[0].match(/^(?:Sec\s*)?(0[1-9]|[1-9]\d|1[0-2]\d|13[0-5])$/i);
      if (!secMatch) continue;

      const secId = secMatch[1].padStart(2, '0');
      seenSections.add(secId);

      const statusCell = cells.find((c) => VALID_COVERAGE_STATUSES.has(c));
      expect(
        statusCell,
        `Section ${secId} row in FEATURE_COVERAGE.md must have valid status enum`
      ).toBeDefined();
    }

    expect(seenSections.size, 'FEATURE_COVERAGE.md must cover all 135 unique sections').toBe(135);
    for (let i = 1; i <= 135; i++) {
      const id = String(i).padStart(2, '0');
      expect(seenSections.has(id), `Missing GDD Section ${id} in FEATURE_COVERAGE.md`).toBe(true);
    }
  });

  test('T1-F02-03: RELEASE_CHECKLIST.md contains >= 898 atomic rows and 14 gate categories', async () => {
    const audit = await auditMandatoryRootDocs();
    expect(
      audit.releaseChecklistAtomicRowCount,
      'RELEASE_CHECKLIST.md must contain >= 898 atomic requirement rows'
    ).toBeGreaterThanOrEqual(898);

    const root = getProjectRootPath();
    const content = await fs.readFile(path.join(root, 'RELEASE_CHECKLIST.md'), 'utf-8');

    expect(content).toMatch(/Section/i);
    expect(content).toMatch(/Requirement/i);
    expect(content).toMatch(/Status/i);
    expect(content).toMatch(/Test IDs|Test/i);
    expect(content).toMatch(/Blocker/i);

    const gateCheckboxes = content.match(/^- \[[ xX]\].*$/gm) ?? [];
    expect(
      gateCheckboxes.length,
      'RELEASE_CHECKLIST.md must contain at least 14 pre-release gate checkboxes'
    ).toBeGreaterThanOrEqual(14);
  });

  test('T1-F02-04: README.md and START_HERE.md document setup, CLI scripts, and resume workflow', async () => {
    const root = getProjectRootPath();
    const readme = await fs.readFile(path.join(root, 'README.md'), 'utf-8');
    const startHere = await fs.readFile(path.join(root, 'START_HERE.md'), 'utf-8');
    const pkgRaw = await fs.readFile(path.join(root, 'package.json'), 'utf-8');
    const pkg = JSON.parse(pkgRaw) as { scripts: Record<string, string> };

    const expectedScripts = [
      'dev',
      'build',
      'preview',
      'typecheck',
      'lint',
      'test',
      'test:e2e',
      'sim:10k',
      'verify:gate',
    ];
    for (const scriptName of expectedScripts) {
      expect(pkg.scripts[scriptName], `package.json missing script "${scriptName}"`).toBeDefined();
      expect(readme, `README.md must document script "${scriptName}"`).toContain(scriptName);
    }

    for (const layer of ['domain', 'rng', 'engine', 'events', 'ai', 'data', 'persistence', 'ui']) {
      expect(readme.toLowerCase(), `README.md should document layer "${layer}"`).toContain(layer);
    }

    expect(startHere).toContain('PROJECT_STATUS.md');
    expect(startHere).toContain('FEATURE_COVERAGE.md');
    expect(startHere).toContain('RELEASE_CHECKLIST.md');
  });

  test('T1-F02-05: cross-document consistency across FEATURE_COVERAGE, RELEASE_CHECKLIST, and TEST_REPORT', async () => {
    const root = getProjectRootPath();
    const coverage = await fs.readFile(path.join(root, 'FEATURE_COVERAGE.md'), 'utf-8');
    const checklist = await fs.readFile(path.join(root, 'RELEASE_CHECKLIST.md'), 'utf-8');
    const testReport = await fs.readFile(path.join(root, 'TEST_REPORT.md'), 'utf-8');
    const projectStatus = await fs.readFile(path.join(root, 'PROJECT_STATUS.md'), 'utf-8');

    expect(testReport.length).toBeGreaterThan(200);
    expect(projectStatus.length).toBeGreaterThan(200);
    expect(testReport).toMatch(/vitest|playwright|typecheck|npm/i);

    const testedSections = new Set<string>();
    for (const line of coverage.split(/\r?\n/)) {
      if (!line.trim().startsWith('|')) continue;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 3) continue;
      const secMatch = cells[0].match(/^(?:Sec\s*)?(0[1-9]|[1-9]\d|1[0-2]\d|13[0-5])$/i);
      if (secMatch && cells.includes('TESTED')) {
        testedSections.add(secMatch[1].padStart(2, '0'));
      }
    }

    // For every section marked TESTED in FEATURE_COVERAGE.md, ensure its checklist rows are not NOT_STARTED/BLOCKED
    for (const line of checklist.split(/\r?\n/)) {
      if (!line.trim().startsWith('|')) continue;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 4) continue;
      const secMatch = cells[0].match(/^(?:Sec\s*)?(0[1-9]|[1-9]\d|1[0-2]\d|13[0-5])/i);
      if (secMatch && testedSections.has(secMatch[1].padStart(2, '0'))) {
        expect(cells.some((c) => /NOT_STARTED|BLOCKED/i.test(c))).toBe(false);
      }
    }
  });
});
