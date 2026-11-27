import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

describe('Documentation & Atomic Checklist Integrity (F02)', () => {
  it('contains all 9 mandatory root markdown documents and .gitignore protections', () => {
    const docs = [
      'README.md',
      'START_HERE.md',
      'PROJECT_STATUS.md',
      'IMPLEMENTATION_PLAN.md',
      'FEATURE_COVERAGE.md',
      'RELEASE_CHECKLIST.md',
      'CHANGELOG.md',
      'TEST_REPORT.md',
      'DEPLOYMENT_REPORT.md',
    ];
    for (const d of docs) {
      expect(existsSync(resolve(ROOT, d))).toBe(true);
    }

    const gitignore = readFileSync(resolve(ROOT, '.gitignore'), 'utf-8');
    expect(gitignore).toContain('.agents/');
    expect(gitignore).toContain('.gemini/');
    expect(gitignore).toContain('upload/');
    expect(gitignore).toContain('.env');
    expect(gitignore).toContain('node_modules/');
    expect(gitignore).toContain('dist/');

    const deployReport = readFileSync(resolve(ROOT, 'DEPLOYMENT_REPORT.md'), 'utf-8');
    expect(deployReport).toMatch(/NO-GO|DEPLOYED_AND_VERIFIED/);
    expect(deployReport).toMatch(/NOT_DEPLOYED|DEPLOYED_AND_VERIFIED/);
  });

  it('has all 135 GDD sections (01..135) in FEATURE_COVERAGE.md', () => {
    const fc = readFileSync(resolve(ROOT, 'FEATURE_COVERAGE.md'), 'utf-8');
    const rows = fc
      .split('\n')
      .filter((line) => /^\|\s*(0[1-9]|[1-9][0-9]|1[0-2][0-9]|13[0-5])\s*\|/.test(line));
    expect(rows).toHaveLength(135);
  });

  it('has all 971 atomic rows (964 mandatory pre-release + 7 post-deploy) in RELEASE_CHECKLIST.md', () => {
    const rc = readFileSync(resolve(ROOT, 'RELEASE_CHECKLIST.md'), 'utf-8');
    const rowRegex =
      /^\|\s*(GATE|DATA|DEPLOY|\d{2,3})\s*\|\s*([A-Z0-9-]+)\s*\|.*\|\s*(NOT_STARTED|IN_PROGRESS|IMPLEMENTED|TESTED|BLOCKED|FAILED|N\/A)\s*\|\s*([^|]*)\|$/;

    let preRelease = 0;
    let deploy = 0;
    for (const line of rc.split('\n')) {
      const m = rowRegex.exec(line.trim());
      if (!m) continue;
      if (m[1] === 'DEPLOY') deploy += 1;
      else preRelease += 1;
    }

    expect(preRelease).toBe(964);
    expect(deploy).toBe(7);
    expect(preRelease + deploy).toBe(971);
  });
});
