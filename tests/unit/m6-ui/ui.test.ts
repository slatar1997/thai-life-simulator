import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThaiLifeApp } from '../../../src/ui/ThaiLifeApp.tsx';

describe('Milestone 6: Mobile-First Thai UI/UX', () => {
  it('renders ThaiLifeApp successfully with mobile-first layout', () => {
    const html = renderToStaticMarkup(React.createElement(ThaiLifeApp));
    expect(html).toContain('Thai Life Simulator');
    expect(html).toContain('สถานะตัวละคร');
    expect(html).toContain('ดำเนินชีวิตปีถัดไป');
  });
});
