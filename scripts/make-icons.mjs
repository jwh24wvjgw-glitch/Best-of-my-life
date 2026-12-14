// Генерирует PNG-иконки из public/favicon.svg с помощью Playwright (Chromium).
// Запуск: npm run icons  (нужен установленный playwright)
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
async function render(size, file, { maskable = false } = {}) {
  await page.setViewportSize({ width: size, height: size });
  const inner = maskable
    ? `<div style="width:${size}px;height:${size}px;background:#0b1220;display:flex;align-items:center;justify-content:center">
         <div style="width:${size * 0.8}px;height:${size * 0.8}px">${svg.replace('rx="112"', 'rx="0"')}</div></div>`
    : `<div style="width:${size}px;height:${size}px">${svg}</div>`;
  await page.setContent(`<html><body style="margin:0;background:transparent">${inner}
    <style>svg{width:100%;height:100%;display:block}</style></body></html>`);
  await page.screenshot({ path: `public/${file}`, omitBackground: !maskable && file !== 'apple-touch-icon.png' });
}
await render(192, 'icon-192.png');
await render(512, 'icon-512.png');
await render(512, 'icon-maskable-512.png', { maskable: true });
// для iOS — без прозрачности, iOS сам скругляет углы
await page.setViewportSize({ width: 180, height: 180 });
await page.setContent(`<html><body style="margin:0">${svg.replace('rx="112"', 'rx="0"')}<style>svg{width:180px;height:180px;display:block}</style></body></html>`);
await page.screenshot({ path: 'public/apple-touch-icon.png' });
await browser.close();
console.log('Иконки готовы');
