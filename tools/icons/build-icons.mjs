// Regenerates the app, home-screen and notification icons in public/ from tools/icons/logo.mjs.
// Run: node tools/icons/build-icons.mjs   (needs Playwright's Chromium, which the cloud sessions have)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { roundedSvg, fullSvg, monoSvg } from './logo.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { chromium } = createRequire(import.meta.url)('playwright');
const out = (f) => path.join(root, 'public', f);

fs.writeFileSync(out('favicon.svg'), roundedSvg + '\n');
const jobs = [
  ['icon-192.png', fullSvg, 192],
  ['icon-512.png', fullSvg, 512],
  ['apple-touch-icon.png', fullSvg, 180],
  ['icon-monochrome-512.png', monoSvg(0), 512],
  ['badge-96.png', monoSvg(4), 96],
];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, svg, size] of jobs) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: out(file), omitBackground: true });
  console.log(file);
}
await browser.close();
