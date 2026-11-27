import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Milestone 6 Data & Release-Gate Audit', () => {
  it('verifies RELEASE_CHECKLIST.md and FEATURE_COVERAGE.md requirements', () => {
    const root = resolve(process.cwd());
    const fcPath = resolve(root, 'FEATURE_COVERAGE.md');
    const rcPath = resolve(root, 'RELEASE_CHECKLIST.md');

    expect(existsSync(fcPath)).toBe(true);
    expect(existsSync(rcPath)).toBe(true);

    const fcText = readFileSync(fcPath, 'utf-8');
    const fcRows = fcText
      .split('\n')
      .filter((line) => /^\|\s*(0[1-9]|[1-9][0-9]|1[0-2][0-9]|13[0-5])\s*\|/.test(line));
    expect(fcRows.length).toBe(135);
  });
});
