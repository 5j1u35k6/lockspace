// Rebuild the on-demand dictionaries from the existing translation sources.
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sandbox = { window: {} };
for (let part = 1; part <= 4; part++) {
  vm.runInNewContext(fs.readFileSync(path.join(root, `i18n-ui-${part}.js`), 'utf8'), sandbox);
}
const source = fs.readFileSync(path.join(root, 'i18n-content.js'), 'utf8');
// Extract the data declaration only; do not run the browser helpers.
const data = JSON.parse(source.slice(source.indexOf('const DATA = ') + 13, source.indexOf(';\n  window.LOCKSPACE_TASK_TRANSLATIONS')));
const ui = sandbox.window.LOCKSPACE_UI_TRANSLATIONS;
fs.mkdirSync(path.join(root, 'locales'), { recursive: true });
const SUPPORTED = new Set(['en', 'ja', 'ko', 'vi', 'ms', 'fil']);
for (const language of new Set([...Object.keys(ui), ...Object.keys(data.tasks)])) {
  if (!SUPPORTED.has(language)) continue;
  fs.writeFileSync(path.join(root, 'locales', `${language}.json`), JSON.stringify({
    ui: ui[language] || {},
    tasks: data.tasks[language] || data.tasks.en || {},
    policies: {
      'privacy.html': data.policies?.['privacy.html']?.[language] || data.policies?.['privacy.html']?.en || {},
      'terms.html': data.policies?.['terms.html']?.[language] || data.policies?.['terms.html']?.en || {}
    }
  }));
}
