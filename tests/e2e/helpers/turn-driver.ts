import { expect, type Page } from '@playwright/test';
import { TEST_IDS } from './contracts';

export interface PrimaryStatsSnapshot {
  health: number;
  happiness: number;
  smarts: number;
  looks: number;
  stress: number;
  energy: number;
}

export interface DashboardSnapshot {
  characterName: string;
  age: number;
  yearBE: number;
  yearCE: number;
  location: string;
  cashTHB: number;
  stats: PrimaryStatsSnapshot;
  remainingTimePoints: number;
  timelineText: string;
  timelineEntries: string[];
}

export interface EventChoiceSnapshot {
  index: number;
  label: string;
  enabled: boolean;
  disabledReason: string | null;
}

export interface EventModalSnapshot {
  title: string;
  bodyText: string;
  sourceBadge: string;
  choices: EventChoiceSnapshot[];
}

export type ChoiceSelectorStrategy =
  | { type: 'first-enabled' }
  | { type: 'index'; index: number }
  | { type: 'label'; pattern: RegExp | string };

export interface AdvanceYearOptions {
  choiceStrategy?: ChoiceSelectorStrategy;
  maxModalsPerYear?: number;
  stopOnFirstModal?: boolean;
}

export interface TurnStepResult {
  before: DashboardSnapshot;
  after: DashboardSnapshot | null;
  resolvedModals: EventModalSnapshot[];
  stoppedOnPendingModal: EventModalSnapshot | null;
  deathSummary: DeathSummarySnapshot | null;
}

export interface DeathSummarySnapshot {
  deathCause: string;
  estateNetWorthTHB: number;
  availableHeirIds: string[];
  rawSummaryText: string;
}

const THAI_DIGITS: Record<string, string> = {
  '๐': '0',
  '๑': '1',
  '๒': '2',
  '๓': '3',
  '๔': '4',
  '๕': '5',
  '๖': '6',
  '๗': '7',
  '๘': '8',
  '๙': '9',
};

function normalizeThaiDigits(raw: string): string {
  return raw.replace(/[๐-๙]/g, (d) => THAI_DIGITS[d] ?? d);
}

export function parseThaiCurrencyTHB(rawText: string): number {
  const normalized = normalizeThaiDigits(rawText).replace(/,/g, '').replace(/\s+/g, '');
  const match = normalized.match(/-?\d+(?:\.\d+)?/);
  if (!match) {
    throw new Error(`Unable to parse Thai currency THB from "${rawText}"`);
  }
  return Number(match[0]);
}

export function parseThaiInteger(rawText: string): number {
  const normalized = normalizeThaiDigits(rawText).replace(/,/g, '');
  const match = normalized.match(/-?\d+/);
  if (!match) {
    throw new Error(`Unable to parse integer from "${rawText}"`);
  }
  return Number.parseInt(match[0], 10);
}

async function readStatNumber(page: Page, testId: string): Promise<number> {
  const el = page.getByTestId(testId);
  const ariaVal = await el.getAttribute('aria-valuenow');
  if (ariaVal !== null && ariaVal.trim() !== '') {
    return Number(ariaVal);
  }
  const text = (await el.innerText()).trim();
  return parseThaiInteger(text);
}

export async function readDashboardSnapshot(page: Page): Promise<DashboardSnapshot> {
  await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();

  const [
    characterNameRaw,
    ageRaw,
    yearBERaw,
    locationRaw,
    cashRaw,
    health,
    happiness,
    smarts,
    looks,
    stress,
    energy,
    timePointsRaw,
    timelineRaw,
  ] = await Promise.all([
    page.getByTestId(TEST_IDS.HEADER_CHARACTER_NAME).innerText(),
    page.getByTestId(TEST_IDS.HEADER_AGE).innerText(),
    page.getByTestId(TEST_IDS.HEADER_YEAR_BE).innerText(),
    page.getByTestId(TEST_IDS.HEADER_LOCATION).innerText(),
    page.getByTestId(TEST_IDS.HEADER_CASH_THB).innerText(),
    readStatNumber(page, TEST_IDS.STAT_HEALTH),
    readStatNumber(page, TEST_IDS.STAT_HAPPINESS),
    readStatNumber(page, TEST_IDS.STAT_SMARTS),
    readStatNumber(page, TEST_IDS.STAT_LOOKS),
    readStatNumber(page, TEST_IDS.STAT_STRESS),
    readStatNumber(page, TEST_IDS.STAT_ENERGY),
    page.getByTestId(TEST_IDS.TIME_POINTS_REMAINING).innerText(),
    page.getByTestId(TEST_IDS.LIFE_TIMELINE_LOG).innerText(),
  ]);

  const yearBE = parseThaiInteger(yearBERaw);
  const timelineText = timelineRaw.trim();
  const timelineEntries = timelineText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  return {
    characterName: characterNameRaw.trim(),
    age: parseThaiInteger(ageRaw),
    yearBE,
    yearCE: yearBE - 543,
    location: locationRaw.trim(),
    cashTHB: parseThaiCurrencyTHB(cashRaw),
    stats: {
      health,
      happiness,
      smarts,
      looks,
      stress,
      energy,
    },
    remainingTimePoints: parseThaiInteger(timePointsRaw),
    timelineText,
    timelineEntries,
  };
}

export async function isEventModalVisible(page: Page): Promise<boolean> {
  return page.getByTestId(TEST_IDS.MODAL_EVENT).isVisible();
}

export async function readEventModal(page: Page): Promise<EventModalSnapshot> {
  const modal = page.getByTestId(TEST_IDS.MODAL_EVENT);
  await expect(modal).toBeVisible();

  const title = (await page.getByTestId(TEST_IDS.EVENT_TITLE).innerText()).trim();
  const bodyText = (await modal.innerText()).trim();
  const badgeLocator = page.getByTestId(TEST_IDS.EVENT_SOURCE_BADGE);
  const sourceBadge = (await badgeLocator.count()) > 0 ? (await badgeLocator.innerText()).trim() : '';

  const choices: EventChoiceSnapshot[] = [];
  for (let index = 0; index < 10; index++) {
    const btn = page.getByTestId(TEST_IDS.eventChoiceBtn(index));
    if ((await btn.count()) === 0) {
      break;
    }
    const label = (await btn.innerText()).trim();
    const enabled = await btn.isEnabled();
    const reasonEl = page.getByTestId(TEST_IDS.eventChoiceDisabledReason(index));
    const disabledReason =
      (await reasonEl.count()) > 0 && (await reasonEl.isVisible())
        ? (await reasonEl.innerText()).trim()
        : null;
    choices.push({ index, label, enabled, disabledReason });
  }

  return {
    title,
    bodyText,
    sourceBadge,
    choices,
  };
}

export async function chooseEventOption(
  page: Page,
  strategy: ChoiceSelectorStrategy = { type: 'first-enabled' }
): Promise<EventModalSnapshot> {
  const snapshot = await readEventModal(page);
  if (snapshot.choices.length === 0) {
    throw new Error(`Event modal "${snapshot.title}" has no choice buttons.`);
  }

  let selected: EventChoiceSnapshot | undefined;
  if (strategy.type === 'first-enabled') {
    selected = snapshot.choices.find((c) => c.enabled);
  } else if (strategy.type === 'index') {
    selected = snapshot.choices.find((c) => c.index === strategy.index);
  } else {
    const matcher =
      typeof strategy.pattern === 'string'
        ? new RegExp(strategy.pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
        : strategy.pattern;
    selected = snapshot.choices.find((c) => c.enabled && matcher.test(c.label));
  }

  if (!selected) {
    throw new Error(
      `No matching choice found in event "${snapshot.title}" for strategy ${JSON.stringify(strategy)}`
    );
  }

  const btn = page.getByTestId(TEST_IDS.eventChoiceBtn(selected.index));
  await expect(btn).toBeEnabled();
  await btn.click();
  return snapshot;
}

export async function isDeathSummaryVisible(page: Page): Promise<boolean> {
  return page.getByTestId(TEST_IDS.MODAL_DEATH_SUMMARY).isVisible();
}

export async function readDeathSummary(page: Page): Promise<DeathSummarySnapshot> {
  const modal = page.getByTestId(TEST_IDS.MODAL_DEATH_SUMMARY);
  await expect(modal).toBeVisible();

  const deathCause = (await page.getByTestId(TEST_IDS.DEATH_CAUSE).innerText()).trim();
  const netWorthText = (await page.getByTestId(TEST_IDS.ESTATE_NET_WORTH).innerText()).trim();
  const rawSummaryText = (await modal.innerText()).trim();

  const availableHeirIds = await modal
    .locator('[data-testid^="heir-select-btn-"]')
    .evaluateAll((els) =>
      els
        .map((el) => el.getAttribute('data-testid') ?? '')
        .map((id) => id.replace(/^heir-select-btn-/, ''))
        .filter((id) => id.length > 0)
    );

  return {
    deathCause,
    estateNetWorthTHB: parseThaiCurrencyTHB(netWorthText),
    availableHeirIds,
    rawSummaryText,
  };
}

export async function advanceOneYear(
  page: Page,
  options?: AdvanceYearOptions
): Promise<TurnStepResult> {
  const before = await readDashboardSnapshot(page);
  const maxModals = options?.maxModalsPerYear ?? 10;
  const choiceStrategy = options?.choiceStrategy ?? { type: 'first-enabled' };
  const stopOnFirstModal = options?.stopOnFirstModal ?? false;

  const ageUpBtn = page.getByTestId(TEST_IDS.BTN_AGE_UP);
  await expect(ageUpBtn).toBeEnabled();
  await ageUpBtn.click();

  const resolvedModals: EventModalSnapshot[] = [];

  for (let i = 0; i < maxModals; i++) {
    await page.waitForTimeout(50);

    if (await isDeathSummaryVisible(page)) {
      const deathSummary = await readDeathSummary(page);
      return {
        before,
        after: null,
        resolvedModals,
        stoppedOnPendingModal: null,
        deathSummary,
      };
    }

    if (await isEventModalVisible(page)) {
      if (stopOnFirstModal) {
        const stoppedOnPendingModal = await readEventModal(page);
        return {
          before,
          after: null,
          resolvedModals,
          stoppedOnPendingModal,
          deathSummary: null,
        };
      }
      const chosen = await chooseEventOption(page, choiceStrategy);
      resolvedModals.push(chosen);
      continue;
    }

    break;
  }

  if (await isDeathSummaryVisible(page)) {
    const deathSummary = await readDeathSummary(page);
    return {
      before,
      after: null,
      resolvedModals,
      stoppedOnPendingModal: null,
      deathSummary,
    };
  }

  const after = await readDashboardSnapshot(page);
  return {
    before,
    after,
    resolvedModals,
    stoppedOnPendingModal: null,
    deathSummary: null,
  };
}

export async function advanceToAge(
  page: Page,
  targetAge: number,
  options?: AdvanceYearOptions
): Promise<TurnStepResult[]> {
  const steps: TurnStepResult[] = [];
  let current = await readDashboardSnapshot(page);

  while (current.age < targetAge) {
    const step = await advanceOneYear(page, options);
    steps.push(step);

    if (step.deathSummary || step.stoppedOnPendingModal || !step.after) {
      break;
    }
    current = step.after;
  }

  return steps;
}

export async function advanceUntilDeath(
  page: Page,
  maxYears = 130
): Promise<DeathSummarySnapshot> {
  for (let year = 0; year < maxYears; year++) {
    if (await isDeathSummaryVisible(page)) {
      return readDeathSummary(page);
    }
    const step = await advanceOneYear(page);
    if (step.deathSummary) {
      return step.deathSummary;
    }
  }

  if (await isDeathSummaryVisible(page)) {
    return readDeathSummary(page);
  }

  throw new Error(`Protagonist did not die within ${maxYears} simulated years.`);
}

export async function continueAsLivingHeir(
  page: Page,
  preferredHeirId?: string
): Promise<DashboardSnapshot> {
  const summary = await readDeathSummary(page);
  if (summary.availableHeirIds.length === 0) {
    throw new Error('No living heirs available on death summary modal.');
  }

  const heirId =
    preferredHeirId && summary.availableHeirIds.includes(preferredHeirId)
      ? preferredHeirId
      : summary.availableHeirIds[0];

  await page.getByTestId(TEST_IDS.heirSelectBtn(heirId)).click();
  await page.getByTestId(TEST_IDS.BTN_CONTINUE_AS_HEIR).click();
  await expect(page.getByTestId(TEST_IDS.MODAL_DEATH_SUMMARY)).toBeHidden();
  return readDashboardSnapshot(page);
}

export async function spamClickAgeUp(page: Page, rapidClickCount = 5): Promise<void> {
  const btn = page.getByTestId(TEST_IDS.BTN_AGE_UP);
  await expect(btn).toBeVisible();
  for (let i = 0; i < rapidClickCount; i++) {
    await btn.click({ force: true, timeout: 1_000 }).catch(() => undefined);
  }
}
