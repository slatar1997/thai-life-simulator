import { expect, type Page } from '@playwright/test';
import { HASH_ROUTES, TEST_IDS, type GameMode } from './contracts';
import { findSemanticControl, gotoRoute } from './navigation';
import { readDashboardSnapshot, type DashboardSnapshot } from './turn-driver';

export interface CharacterCreationOptions {
  mode?: GameMode;
  fantasyEnabled?: boolean;
  outdoorEnabled?: boolean;
  firstName?: string;
  lastName?: string;
  gender?: string;
  birthProvince?: string;
  lifeSeed?: string;
  scenarioPattern?: RegExp | string;
  challengePattern?: RegExp | string;
  autoResolveMinigames?: boolean;
  aiMode?: string;
}

export interface SettingsUpdateOptions {
  theme?: 'light' | 'dark';
  fontScale?: string;
  reducedMotion?: boolean;
  minigameAutoResolve?: boolean;
  aiMode?: string;
}

async function setCheckboxLike(
  page: Page,
  testId: string,
  desired: boolean
): Promise<void> {
  const control = page.getByTestId(testId);
  await expect(control).toBeVisible();
  const role = await control.getAttribute('role');
  const tag = await control.evaluate((el) => el.tagName.toLowerCase());

  if (tag === 'input') {
    const checked = await control.isChecked();
    if (checked !== desired) {
      await control.click();
    }
    return;
  }

  const ariaChecked = await control.getAttribute('aria-checked');
  const ariaPressed = await control.getAttribute('aria-pressed');
  const current =
    ariaChecked !== null
      ? ariaChecked === 'true'
      : ariaPressed !== null
        ? ariaPressed === 'true'
        : role === 'switch'
          ? (await control.getAttribute('data-state')) === 'checked'
          : false;

  if (current !== desired) {
    await control.click();
  }
}

async function selectProvinceOrOption(
  page: Page,
  testId: string,
  valueOrLabel: string
): Promise<void> {
  const select = page.getByTestId(testId);
  await expect(select).toBeVisible();

  const optionValue = await select.evaluate((el, target) => {
    if (el.tagName.toLowerCase() !== 'select') {
      return null;
    }
    const sel = el as HTMLSelectElement;
    const opts = Array.from(sel.options);
    const byVal = opts.find((o) => o.value === target);
    if (byVal) return byVal.value;
    const byLabel = opts.find((o) => o.text.includes(target));
    if (byLabel) return byLabel.value;
    return null;
  }, valueOrLabel);

  if (optionValue !== null) {
    await select.selectOption(optionValue);
  } else {
    await select.selectOption({ label: valueOrLabel }).catch(async () => {
      await select.selectOption(valueOrLabel);
    });
  }
}

export async function configureSettings(
  page: Page,
  options: SettingsUpdateOptions
): Promise<void> {
  await gotoRoute(page, HASH_ROUTES.SETTINGS);

  if (options.theme !== undefined) {
    const toggle = page.getByTestId(TEST_IDS.TOGGLE_THEME);
    await expect(toggle).toBeVisible();
    const currentTheme = await page.evaluate(
      () =>
        document.documentElement.getAttribute('data-theme') ??
        (document.documentElement.classList.contains('dark') ? 'dark' : 'light')
    );
    if (currentTheme !== options.theme) {
      await toggle.click();
    }
  }

  if (options.fontScale !== undefined) {
    await selectProvinceOrOption(page, TEST_IDS.SELECT_FONT_SCALE, options.fontScale);
  }

  if (options.reducedMotion !== undefined) {
    await setCheckboxLike(page, TEST_IDS.TOGGLE_REDUCED_MOTION, options.reducedMotion);
  }

  if (options.minigameAutoResolve !== undefined) {
    await setCheckboxLike(
      page,
      TEST_IDS.TOGGLE_MINIGAME_AUTORESOLVE,
      options.minigameAutoResolve
    );
  }

  if (options.aiMode !== undefined) {
    await selectProvinceOrOption(page, TEST_IDS.SELECT_AI_MODE, options.aiMode);
  }
}

export async function openCharacterStudio(page: Page): Promise<void> {
  const currentHash = await page.evaluate(() => window.location.hash || '#/');
  if (currentHash === HASH_ROUTES.NEW_LIFE) {
    await expect(page.getByTestId(TEST_IDS.SCREEN_NEW_LIFE)).toBeVisible();
    return;
  }

  await gotoRoute(page, HASH_ROUTES.HOME);
  const newLifeBtn = page.getByTestId(TEST_IDS.BTN_NEW_LIFE);
  await expect(newLifeBtn).toBeVisible();
  await newLifeBtn.click();
  await expect(page.getByTestId(TEST_IDS.SCREEN_NEW_LIFE)).toBeVisible();
}

export async function fillCharacterStudio(
  page: Page,
  options: CharacterCreationOptions
): Promise<void> {
  await expect(page.getByTestId(TEST_IDS.SCREEN_NEW_LIFE)).toBeVisible();

  if (options.mode !== undefined) {
    await selectProvinceOrOption(page, TEST_IDS.SELECT_GAME_MODE, options.mode);
  }

  if (options.scenarioPattern !== undefined) {
    const scenarioCtrl = findSemanticControl(page, options.scenarioPattern);
    if ((await scenarioCtrl.count()) > 0) {
      await scenarioCtrl.click();
    }
  }

  if (options.challengePattern !== undefined) {
    const challengeCtrl = findSemanticControl(page, options.challengePattern);
    if ((await challengeCtrl.count()) > 0) {
      await challengeCtrl.click();
    }
  }

  if (options.fantasyEnabled !== undefined) {
    await setCheckboxLike(page, TEST_IDS.TOGGLE_FANTASY_MODE, options.fantasyEnabled);
  }

  if (options.outdoorEnabled !== undefined) {
    await setCheckboxLike(page, TEST_IDS.TOGGLE_OUTDOOR_MODE, options.outdoorEnabled);
  }

  if (options.firstName !== undefined) {
    await page.getByTestId(TEST_IDS.INPUT_FIRST_NAME).fill(options.firstName);
  }

  if (options.lastName !== undefined) {
    await page.getByTestId(TEST_IDS.INPUT_LAST_NAME).fill(options.lastName);
  }

  if (options.gender !== undefined) {
    await selectProvinceOrOption(page, TEST_IDS.SELECT_GENDER, options.gender);
  }

  if (options.birthProvince !== undefined) {
    await selectProvinceOrOption(page, TEST_IDS.SELECT_BIRTH_PROVINCE, options.birthProvince);
  }

  if (options.lifeSeed !== undefined) {
    await page.getByTestId(TEST_IDS.INPUT_LIFE_SEED).fill(options.lifeSeed);
  }
}

export async function randomizeCharacter(page: Page): Promise<{
  firstName: string;
  lastName: string;
  gender: string;
  birthProvince: string;
}> {
  await expect(page.getByTestId(TEST_IDS.SCREEN_NEW_LIFE)).toBeVisible();
  await page.getByTestId(TEST_IDS.BTN_RANDOMIZE_CHARACTER).click();

  const firstName = await page.getByTestId(TEST_IDS.INPUT_FIRST_NAME).inputValue();
  const lastName = await page.getByTestId(TEST_IDS.INPUT_LAST_NAME).inputValue();
  const gender = await page.getByTestId(TEST_IDS.SELECT_GENDER).inputValue();
  const birthProvince = await page.getByTestId(TEST_IDS.SELECT_BIRTH_PROVINCE).inputValue();

  return {
    firstName,
    lastName,
    gender,
    birthProvince,
  };
}

export async function startNewLife(
  page: Page,
  options?: CharacterCreationOptions
): Promise<DashboardSnapshot> {
  if (options?.autoResolveMinigames !== undefined || options?.aiMode !== undefined) {
    await configureSettings(page, {
      minigameAutoResolve: options.autoResolveMinigames,
      aiMode: options.aiMode,
    });
  }

  await openCharacterStudio(page);

  if (options) {
    await fillCharacterStudio(page, options);
  }

  await page.getByTestId(TEST_IDS.BTN_START_LIFE).click();
  await expect(page.getByTestId(TEST_IDS.SCREEN_PLAY)).toBeVisible();
  return readDashboardSnapshot(page);
}
