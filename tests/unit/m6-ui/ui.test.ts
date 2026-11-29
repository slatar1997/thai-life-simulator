// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { NewLifeModal } from '../../../src/ui/NewLifeModal.tsx';
import { ThaiLifeApp } from '../../../src/ui/ThaiLifeApp.tsx';
import { PoliticsPanel } from '../../../src/ui/GddExtraPanels.tsx';
import { getUltimateData, processUltimateAnnualTick, withUltimateData } from '../../../src/ui/ultimateState.ts';
import { resolveConscriptionChoice } from '../../../src/engine/career/index.ts';
import { createAdultTestState } from '../m4-careers/testHelpers.ts';

describe('Milestone 6 Playable Thai UI', () => {
  it('shows the playable game after checking an empty save store', async () => {
    const { container } = render(React.createElement(ThaiLifeApp));
    expect(await screen.findByRole('button', { name: '+1 ปี (อายุถัดไป)' })).toBeTruthy();
    const html = container.innerHTML;
    expect(html).toContain('พ.ศ.');
    expect(html).toContain('บันทึกชีวิต (Life Log)');
    expect(html).toContain('+1 ปี (อายุถัดไป)');
    expect(html).toContain('ครอบครัว');
    expect(html).toContain('เรียน/อาชีพ');
    expect(html).toContain('การเงิน');
    expect(html).toContain('ธุรกิจ/มินิเกม');
  });
});

describe('Political campaigns', () => {
  it.each([
    { roll: 0.99, expectedOffice: 0, result: /ได้รับเลือกเป็น.*%/ },
    { roll: 0, expectedOffice: -1, result: /ไม่ได้รับเลือกเป็น.*%/ },
  ])('requires campaigning and sets office from the vote result ($expectedOffice)', ({ roll, expectedOffice, result }) => {
    let state = createAdultTestState({ age: 30, smarts: 50 });
    const renderPanel = () => React.createElement(PoliticsPanel, {
      state,
      onUpdateState: (next) => { state = next; },
    });
    const view = render(renderPanel());
    const click = (name: string) => {
      fireEvent.click(screen.getAllByRole('button', { name })[0]!);
      view.rerender(renderPanel());
    };

    click('ลงสมัคร');
    expect(getUltimateData(state).politics.officeIndex).toBe(-1);
    expect((screen.getByRole('button', { name: 'เปิดลงคะแนนเลือกตั้ง' }) as HTMLButtonElement).disabled).toBe(true);
    click('ลงพื้นที่พบประชาชน (ฟรี)');
    expect((screen.getByRole('button', { name: 'พบประชาชนแล้ว' }) as HTMLButtonElement).disabled).toBe(true);

    const randomness = vi.spyOn(Math, 'random').mockReturnValue(roll);
    try {
      click('เปิดลงคะแนนเลือกตั้ง');
    } finally {
      randomness.mockRestore();
    }
    expect(getUltimateData(state).politics.officeIndex).toBe(expectedOffice);
    expect(screen.getByRole('status').textContent).toMatch(result);
    expect((screen.getAllByRole('button', { name: /^ลงสมัคร$/ })[0] as HTMLButtonElement).disabled).toBe(true);
    view.unmount();
  });
});

it('expires a prime minister at eight years and removes old saves without a term on the next tick', () => {
  const state = createAdultTestState({ age: 45 });
  const data = getUltimateData(state);
  const legacy = withUltimateData(state, { ...data, politics: { ...data.politics, officeIndex: 3 } });
  expect(getUltimateData(processUltimateAnnualTick(legacy)).politics.officeIndex).toBe(-1);

  const atLimit = withUltimateData(state, { ...data, politics: {
    ...data.politics, officeIndex: 3, primeMinisterYears: 7, termEndsYearCE: 2025,
  } });
  const ended = processUltimateAnnualTick(atLimit);
  expect(getUltimateData(ended).politics).toMatchObject({ officeIndex: -1, primeMinisterYears: 8 });
  const after = processUltimateAnnualTick(ended);
  expect(after.finance.bankBalanceTHB).toBe(ended.finance.bankBalanceTHB);
});

it.each([false, true])('resolves the fictional coup event and applies its consequences on success=%s', (success) => {
  const base = createAdultTestState({ age: 21, birthSex: 'male', cashTHB: 1000, bankBalanceTHB: 2000 });
  let state = resolveConscriptionChoice(base, 'voluntary_enlistment').state;
  const contract = Object.values(state.career.contracts)[0]!;
  const renderPanel = () => React.createElement(PoliticsPanel, {
    state,
    onUpdateState: (next) => { state = next; },
  });
  const name = /รัฐประหาร.*เหตุการณ์จำลอง/;
  const view = render(renderPanel());
  expect(screen.queryByRole('button', { name })).toBeNull();

  state = { ...state, career: { ...state.career, contracts: {
    ...state.career.contracts, [contract.id]: { ...contract, rankId: 'RANK-C15-05-7' },
  } } };
  view.rerender(renderPanel());
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
  const randomness = vi.spyOn(Math, 'random').mockReturnValue(success ? 0 : 0.99);
  try {
    fireEvent.click(screen.getByRole('button', { name }));
  } finally {
    confirm.mockRestore();
    randomness.mockRestore();
  }
  const data = getUltimateData(state);
  if (success) {
    expect(data.politics.interimGovernmentUntilYearCE).toBe(state.meta.calendarYearCE + 1);
  } else {
    expect(state.law.isIncarcerated).toBe(true);
    expect(data.prisonYearsLeft).toBe(30);
    expect(state.finance).toMatchObject({ cashTHB: 0, bankBalanceTHB: 0 });
    expect(state.career.contracts[contract.id]?.status).toBe('terminated');
  }
  view.rerender(renderPanel());
  expect(screen.queryByRole('button', { name })).toBeNull();
  view.unmount();
});

it('passes the sandbox starting controls and selected challenge to character creation', () => {
  const onStart = vi.fn();
  const view = render(React.createElement(NewLifeModal, { onStart }));
  const mode = screen.getByLabelText('โหมดการเล่น');
  fireEvent.change(mode, { target: { value: 'sandbox' } });
  fireEvent.change(screen.getByLabelText('เงินสดเริ่มต้น (บาท)'), { target: { value: '25000' } });
  fireEvent.change(screen.getByLabelText('สุขภาพ (0–100)'), { target: { value: '82' } });
  fireEvent.click(screen.getByRole('button', { name: 'เริ่มชีวิตใหม่' }));
  expect(onStart).toHaveBeenLastCalledWith(expect.objectContaining({
    mode: 'sandbox', sandboxOverrides: { startingCashTHB: 25000, stats: { health: 82 } },
  }));

  fireEvent.change(mode, { target: { value: 'challenge' } });
  fireEvent.change(screen.getByRole('combobox', { name: /เลือกโจทย์ท้าทาย/ }), { target: { value: 'first_degree' } });
  fireEvent.click(screen.getByRole('button', { name: 'เริ่มชีวิตใหม่' }));
  expect(onStart).toHaveBeenLastCalledWith(expect.objectContaining({
    mode: 'challenge', challengeId: 'first_degree', sandboxOverrides: undefined,
  }));
  view.unmount();
});
