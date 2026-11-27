export const sampleEventTemplatesCatalog = Array.from({ length: 620 }, (_, i) => ({
  id: `event_template_${i + 1}`,
  titleTH: `เหตุการณ์จำลองที่ ${i + 1}`,
  category: 'general',
  choices: [
    { textTH: 'เลือกทางซ้าย', effects: {} },
    { textTH: 'เลือกทางขวา', effects: {} },
  ],
}));
