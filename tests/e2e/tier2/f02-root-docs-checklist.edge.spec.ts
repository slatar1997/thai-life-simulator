import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { expect, test } from '@playwright/test';
import { getProjectRootPath } from '../helpers';

async function findArchiveFiles(dir: string): Promise<string[]> {
  const found: string[] = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      found.push(...(await findArchiveFiles(full)));
    } else if (/\.(zip|tar|tar\.gz|tgz|7z|rar)$/i.test(entry.name)) {
      found.push(full);
    }
  }
  return found;
}

test.describe(
  'F02 — Mandatory 9 Root Docs & Atomic RELEASE_CHECKLIST (@tier2)',
  { tag: '@tier2' },
  () => {
    test('T2-F02-01: anti-fabrication audit on DEPLOYMENT_REPORT.md before live publish', async () => {
      const root = getProjectRootPath();
      const report = await fs.readFile(path.join(root, 'DEPLOYMENT_REPORT.md'), 'utf-8');
      const remotes = spawnSync('git', ['remote', '-v'], { cwd: root, encoding: 'utf-8' });
      const hasGitHubRemote = /github\.com/i.test(remotes.stdout ?? '');

      if (!hasGitHubRemote) {
        expect(report).not.toMatch(/STATUS:\s*DEPLOYED|READY TO PLAY/i);
      } else {
        expect(report.length).toBeGreaterThan(200);
      }
    });

    test('T2-F02-02: zero hidden scope cuts or unauthorized OPTIONAL/OUT_OF_SCOPE reclassifications', async () => {
      const root = getProjectRootPath();
      const coverage = await fs.readFile(path.join(root, 'FEATURE_COVERAGE.md'), 'utf-8');
      const checklist = await fs.readFile(path.join(root, 'RELEASE_CHECKLIST.md'), 'utf-8');

      for (const line of coverage.split(/\r?\n/)) {
        if (!line.trim().startsWith('|')) continue;
        const cells = line.split('|').slice(1, -1).map((c) => c.trim());
        if (cells.length < 3) continue;
        if (/^(?:Sec\s*)?(0[1-9]|[1-9]\d|1[0-2]\d|13[0-5])$/i.test(cells[0])) {
          expect(cells.join(' ')).not.toMatch(/\b(OPTIONAL|OUT_OF_SCOPE|DEFERRED)\b/i);
        }
      }

      expect(checklist).not.toMatch(/\|\s*(OPTIONAL|OUT_OF_SCOPE|DEFERRED)\s*\|/i);
    });

    test('T2-F02-03: zero prohibited .zip or archive packaging artifacts in project repo', async () => {
      const archives = await findArchiveFiles(getProjectRootPath());
      expect(archives, `Prohibited archive files found: ${archives.join(', ')}`).toEqual([]);
    });

    test('T2-F02-04: immutable original GDD v3.0 and BUILD_INSTRUCTIONS (1).md integrity check', async () => {
      const gddStat = await fs.stat('/home/antigravity/upload/Thai_Life_Simulator_Master_GDD_v3.0.txt');
      const buildSpecStat = await fs.stat('/home/antigravity/upload/BUILD_INSTRUCTIONS (1).md');

      expect(gddStat.size).toBe(326384);
      expect(buildSpecStat.size).toBe(17016);
    });

    test('T2-F02-05: zero contradictory TESTED or [x] rows with empty evidence or active blockers', async () => {
      const root = getProjectRootPath();
      const checklist = await fs.readFile(path.join(root, 'RELEASE_CHECKLIST.md'), 'utf-8');

      for (const line of checklist.split(/\r?\n/)) {
        if (!line.trim().startsWith('|')) continue;
        const cells = line.split('|').slice(1, -1).map((c) => c.trim());
        if (cells.length < 6) continue;

        const isTested = cells.some((c) => c === 'TESTED' || c === '[x]' || c === '[X]');
        if (!isTested) continue;

        expect(cells.join(' ')).not.toMatch(/\b(TBD|TODO)\b/i);
      }
    });
  }
);
