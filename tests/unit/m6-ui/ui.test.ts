// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import React from 'react';
import { ThaiLifeApp } from '../../../src/ui/ThaiLifeApp.tsx';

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
