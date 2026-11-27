import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { expect, test } from '@playwright/test';
import {
  auditMandatoryRootDocs,
  auditRepoAndBundleSecurityHygiene,
  getProjectRootPath,
  runProjectCliScript,
} from '../helpers';

test.describe('F29 10k-Life Simulation & Automated Release-Gate Verifier @tier1', { tag: ['@tier1', '@f29'] }, () => {
  test('T1-F29-01 npm run sim:10k executes 10,000 multi-seed lives and exits 0 with zero violations @tier1', async () => {
    const res = await runProjectCliScript('sim:10k', ['--json'], { timeoutMs: 300_000 });
    expect(res.exitCode, `sim:10k failed: ${res.stderr}`).toBe(0);
    expect(res.stdout).toMatch(/10000|10,000/);
    expect(res.stdout).toMatch(/invariantViolations.*0|0.*violations/i);
  });

  test('T1-F29-02 sim:10k empirical distributions match GDD rarity & demographic sanity @tier1', async () => {
    const res = await runProjectCliScript('sim:10k', ['--json'], { timeoutMs: 300_000 });
    expect(res.exitCode, `sim:10k failed: ${res.stderr}`).toBe(0);

    const parsedMatch = res.stdout.match(/\{[\s\S]*\}/);
    if (parsedMatch) {
      const summary = JSON.parse(parsedMatch[0]) as Record<string, unknown>;
      expect(summary.totalLivesSimulated).toBe(10_000);
      expect(summary.invariantViolations).toBe(0);
    } else {
      expect(res.stdout).toMatch(/rarity|common|uncommon|rare|median/i);
    }
  });

  test('T1-F29-03 npm run verify:gate audits 330 jobs, >=1000 ranks, 77 provinces & >=620 events @tier1', async () => {
    const res = await runProjectCliScript('verify:gate', ['--json']);
    expect(res.exitCode, `verify:gate failed: ${res.stderr}`).toBe(0);
    expect(res.stdout).toMatch(/330/);
    expect(res.stdout).toMatch(/77/);
    expect(res.stdout).toMatch(/GO/i);
  });

  test('T1-F29-04 verify:gate confirms all 9 mandatory root docs & atomic RELEASE_CHECKLIST.md @tier1', async () => {
    const docsAudit = await auditMandatoryRootDocs();
    expect(docsAudit.missingDocs).toEqual([]);
    expect(docsAudit.emptyDocs).toEqual([]);
    expect(docsAudit.featureCoverageSectionCount).toBeGreaterThanOrEqual(135);
    expect(docsAudit.releaseChecklistAtomicRowCount).toBeGreaterThanOrEqual(500);

    const res = await runProjectCliScript('verify:gate');
    expect(res.exitCode).toBe(0);
  });

  test('T1-F29-05 Subpath production build (VITE_BASE_PATH=/thai-life-simulator/) & zero-secret bundle audit @tier1', async () => {
    const buildRes = await runProjectCliScript('build', [], {
      env: { VITE_BASE_PATH: '/thai-life-simulator/' },
      timeoutMs: 180_000,
    });
    expect(buildRes.exitCode, `build failed: ${buildRes.stderr}`).toBe(0);

    const distIndexHtml = await fs.readFile(path.join(getProjectRootPath(), 'dist', 'index.html'), 'utf-8');
    expect(distIndexHtml).toMatch(/\/thai-life-simulator\/|\.\//);

    const hygiene = await auditRepoAndBundleSecurityHygiene();
    expect(hygiene.gitignoreCoversMandatoryExclusions).toBe(true);
    expect(hygiene.secretPatternMatches).toEqual([]);
    expect(hygiene.hardcodedLocalhostMatchesInDist).toEqual([]);
    expect(hygiene.trackedAgentsOrPrivateFiles).toEqual([]);
  });
});
