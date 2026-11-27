import { expect, type Page } from '@playwright/test';
import type { OpaqueGameState } from './contracts';
import type { DashboardSnapshot } from './turn-driver';

export function assertBuddhistEraMatchesCE(yearBE: number, yearCE: number): void {
  expect(Number.isInteger(yearBE), `yearBE (${yearBE}) must be an integer`).toBe(true);
  expect(Number.isInteger(yearCE), `yearCE (${yearCE}) must be an integer`).toBe(true);
  expect(yearBE, `Thai Buddhist Era พ.ศ. must equal CE + 543`).toBe(yearCE + 543);
}

export function assertStatsWithinCanonicalBounds(snapshot: DashboardSnapshot): void {
  const entries = Object.entries(snapshot.stats) as Array<[string, number]>;
  for (const [statName, value] of entries) {
    expect(Number.isFinite(value), `Stat "${statName}" must be finite (got ${value})`).toBe(true);
    expect(value, `Stat "${statName}" must be >= 0`).toBeGreaterThanOrEqual(0);
    expect(value, `Stat "${statName}" must be <= 100`).toBeLessThanOrEqual(100);
  }
}

export function assertTimePointsValid(remainingTimePoints: number): void {
  expect(
    Number.isInteger(remainingTimePoints),
    `remainingTimePoints (${remainingTimePoints}) must be an integer`
  ).toBe(true);
  expect(remainingTimePoints, 'remainingTimePoints must be >= 0').toBeGreaterThanOrEqual(0);
  expect(remainingTimePoints, 'remainingTimePoints must be <= 12').toBeLessThanOrEqual(12);
}

export async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));

  expect(
    metrics.scrollWidth,
    `Horizontal overflow detected: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`
  ).toBeLessThanOrEqual(metrics.clientWidth + 1);
}

export async function assertReadableThaiTypographyAndContrast(page: Page): Promise<void> {
  const typography = await page.evaluate(() => {
    const body = document.body;
    const style = window.getComputedStyle(body);
    const fontSizePx = Number.parseFloat(style.fontSize || '0');
    const textContent = (body.innerText || '').trim();
    const hasThaiCharacters = /[\u0E00-\u0E7F]/.test(textContent);

    return {
      fontFamily: style.fontFamily,
      fontSizePx,
      color: style.color,
      backgroundColor: style.backgroundColor,
      hasThaiCharacters,
      textLength: textContent.length,
    };
  });

  expect(typography.textLength, 'Page body must render visible text').toBeGreaterThan(0);
  expect(typography.hasThaiCharacters, 'UI must display readable Thai text').toBe(true);
  expect(typography.fontSizePx, 'Base Thai font size must be >= 12px').toBeGreaterThanOrEqual(12);
  expect(
    typography.color,
    'Text color and background color must not be identical'
  ).not.toBe(typography.backgroundColor);
}

export function assertDeterministicReplayMatch(
  runA: DashboardSnapshot,
  runB: DashboardSnapshot
): void {
  expect(runA.characterName).toBe(runB.characterName);
  expect(runA.age).toBe(runB.age);
  expect(runA.yearBE).toBe(runB.yearBE);
  expect(runA.location).toBe(runB.location);
  expect(runA.cashTHB).toBe(runB.cashTHB);
  expect(runA.stats).toEqual(runB.stats);
  expect(runA.remainingTimePoints).toBe(runB.remainingTimePoints);
  expect(runA.timelineEntries).toEqual(runB.timelineEntries);
}

export function assertExportedGameStateContract(state: OpaqueGameState): void {
  const requiredTopKeys: Array<keyof OpaqueGameState> = [
    'meta',
    'protagonistId',
    'people',
    'households',
    'relationships',
    'education',
    'career',
    'finance',
    'ventures',
    'health',
    'law',
    'world',
    'events',
    'dynasty',
  ];

  for (const key of requiredTopKeys) {
    expect(state[key], `Exported GameState missing top-level key "${String(key)}"`).toBeDefined();
  }

  expect(typeof state.meta.schemaVersion).toBe('number');
  expect(typeof state.meta.saveId).toBe('string');
  expect(typeof state.meta.lifeSeed).toBe('string');
  expect(['normal', 'scenario', 'sandbox', 'challenge']).toContain(state.meta.mode);
  expect(typeof state.meta.calendarYearCE).toBe('number');
  expect(typeof state.meta.remainingTimePoints).toBe('number');
  expect(state.people[state.protagonistId], 'protagonistId must resolve in people').toBeDefined();
  expect(typeof state.finance.cashTHB).toBe('number');
}
