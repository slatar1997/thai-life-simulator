import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThaiLifeApp } from '../../../src/ui/ThaiLifeApp.tsx';

describe('Milestone 6 Playable Thai UI', () => {
  it('renders ThaiLifeApp successfully with mobile-first layout and all tabs', () => {
    const html = renderToStaticMarkup(React.createElement(ThaiLifeApp));
    expect(html).toContain('พ.ศ.');
    expect(html).toContain('บันทึกชีวิต (Life Log)');
    expect(html).toContain('+1 ปี (อายุถัดไป)');
    expect(html).toContain('ครอบครัว');
    expect(html).toContain('เรียน/อาชีพ');
    expect(html).toContain('การเงิน');
    expect(html).toContain('ธุรกิจ/มินิเกม');
  });
});
