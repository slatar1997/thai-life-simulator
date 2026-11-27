import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { expect, test } from '@playwright/test';
import {
  HASH_ROUTES,
  TEST_IDS,
  attachRuntimeGuard,
  getProjectRootPath,
  gotoRoute,
  reloadPreservingSubpath,
  runProjectCliScript,
} from '../helpers';

test.describe('F29 10k Simulation & Release-Gate Negative / Fail-Closed Boundaries @tier2', { tag: ['@tier2', '@f29'] }, () => {
  test('T2-F29-01 verify-release-gate fails closed (non-zero, NO-GO) on BLOCKED checklist row @tier2', async () => {
    const scratchDir = path.join(getProjectRootPath(), 'test-results', 'e2e', 'tmp-gate-blocked');
    await fs.mkdir(scratchDir, { recursive: true });
    try {
      await fs.writeFile(
        path.join(scratchDir, 'RELEASE_CHECKLIST.md'),
        '| ID | Section | Status |\n| 1 | Sec 01 | BLOCKED |\n',
        'utf-8'
      );
      const res = await runProjectCliScript('verify:gate', ['--checklist', path.join(scratchDir, 'RELEASE_CHECKLIST.md')]);
      expect(res.exitCode).not.toBe(0);
      expect(`${res.stdout}\n${res.stderr}`).toMatch(/NO-GO|BLOCKED|FAIL/i);
    } finally {
      await fs.rm(scratchDir, { recursive: true, force: true });
    }
  });

  test('T2-F29-02 verify-release-gate rejects shared-template double-counting on Sec 134 quotas @tier2', async () => {
    const scratchDir = path.join(getProjectRootPath(), 'test-results', 'e2e', 'tmp-gate-quota');
    await fs.mkdir(scratchDir, { recursive: true });
    try {
      const fakeCatalog = Array.from({ length: 10 }, (_, i) => ({
        id: `shared_evt_${i}`,
        careerGroups: ['C01', 'C02', 'C03', 'C04', 'C05'],
        status: 'approved',
      }));
      const catalogPath = path.join(scratchDir, 'events.json');
      await fs.writeFile(catalogPath, JSON.stringify(fakeCatalog), 'utf-8');

      const res = await runProjectCliScript('verify:gate', ['--events-catalog', catalogPath]);
      expect(res.exitCode).not.toBe(0);
    } finally {
      await fs.rm(scratchDir, { recursive: true, force: true });
    }
  });

  test('T2-F29-03 verify-release-gate fails immediately on secret key pattern or .agents artifact @tier2', async () => {
    const scratchDir = path.join(getProjectRootPath(), 'test-results', 'e2e', 'tmp-gate-secret');
    await fs.mkdir(scratchDir, { recursive: true });
    try {
      const badBundlePath = path.join(scratchDir, 'leaked.js');
      await fs.writeFile(badBundlePath, 'const apiKey = "sk-live-1234567890abcdef12345";', 'utf-8');

      const res = await runProjectCliScript('verify:gate', ['--scan-dir', scratchDir]);
      expect(res.exitCode).not.toBe(0);
      expect(`${res.stdout}\n${res.stderr}`).toMatch(/secret|NO-GO|FAIL/i);
    } finally {
      await fs.rm(scratchDir, { recursive: true, force: true });
    }
  });

  test('T2-F29-04 run-10k-simulation deterministic reproducibility yields identical summary metrics @tier2', async () => {
    const runA = await runProjectCliScript('sim:10k', ['--seed=THAI_SIM_AUDIT_2026', '--lives=250', '--json']);
    expect(runA.exitCode, `sim:10k runA failed: ${runA.stderr}`).toBe(0);

    const runB = await runProjectCliScript('sim:10k', ['--seed=THAI_SIM_AUDIT_2026', '--lives=250', '--json']);
    expect(runB.exitCode, `sim:10k runB failed: ${runB.stderr}`).toBe(0);

    expect(runA.stdout).toBe(runB.stdout);
  });

  test('T2-F29-05 Subpath direct deep-link refresh (#/compendium, #/saves) returns 200 with 0 404s @tier2', async ({
    page,
  }) => {
    const guard = attachRuntimeGuard(page, { forbidLocalhostRequests: true });

    await gotoRoute(page, HASH_ROUTES.COMPENDIUM);
    await reloadPreservingSubpath(page, HASH_ROUTES.COMPENDIUM);
    await expect(page.getByTestId(TEST_IDS.SCREEN_COMPENDIUM)).toBeVisible();

    await gotoRoute(page, HASH_ROUTES.SAVES);
    await reloadPreservingSubpath(page, HASH_ROUTES.SAVES);
    await expect(page.getByTestId(TEST_IDS.SCREEN_SAVES)).toBeVisible();

    guard.assertClean();
  });
});
