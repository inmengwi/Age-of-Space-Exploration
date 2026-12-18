// Renders public/icons/icon.svg to the PNG sizes the web manifest and iOS need.
// Run: NODE_PATH=$(npm root -g) node scripts/icons.mjs (uses a globally installed Playwright).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../public/icons/icon.svg', import.meta.url), 'utf8');
const out = (f) => new URL(`../public/icons/${f}`, import.meta.url).pathname;
const browser = await chromium.launch();
const page = await browser.newPage();
// pad = share of the edge left as safe-zone margin (maskable icons need ~10%).
for (const [file, size, pad] of [
  ['icon-192.png', 192, 0], ['icon-512.png', 512, 0],
  ['maskable-512.png', 512, 0.1], ['apple-touch-icon.png', 180, 0.06],
]) {
  await page.setViewportSize({ width: size, height: size });
  const inner = Math.round(size * (1 - 2 * pad));
  await page.setContent(`<body style="margin:0;background:#070a14;display:grid;place-items:center;width:${size}px;height:${size}px">
    <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div></body>`);
  await page.screenshot({ path: out(file), omitBackground: false });
}
await browser.close();
