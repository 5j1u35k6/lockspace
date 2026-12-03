// Copies the admin console into admin-site/ for Firebase Hosting (lockspace-19edc.web.app).
// A separate origin makes it a separate home-screen app on Android: Chrome counts every page under
// lockspace-app.github.io as part of the member app. Run by .github/workflows/admin-hosting.yml.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'admin-site');
export const ADMIN_FILES = ['admin.html', 'sheet-swipe.js', 'select-sheet.js', 'net-status.js', 'admin-login.js', 'admin-startup.js', 'age-check.js', 'sw.js', 'vendor/firebase-admin-12.3.0.min.js',
  'public/favicon.svg', 'public/apple-touch-icon.png', 'public/icon-192.png', 'public/icon-512.png', 'public/badge-96.png', 'public/notification-blank.png'];
export const MEMBER_SITE = 'https://lockspace-app.github.io/';

export function hostedManifest(manifest) {
  // On its own origin the admin app owns the whole site.
  return { ...manifest, id: './admin.html', start_url: './admin.html', scope: './' };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.rmSync(out, { recursive: true, force: true });
  for (const file of ADMIN_FILES) {
    fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true });
    fs.copyFileSync(path.join(root, file), path.join(out, file));
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'admin.webmanifest'), 'utf8'));
  fs.writeFileSync(path.join(out, 'admin.webmanifest'), JSON.stringify(hostedManifest(manifest), null, 2));
  // The 會員頁 link points back to the member site.
  const html = fs.readFileSync(path.join(out, 'admin.html'), 'utf8').replace('href="index.html"', `href="${MEMBER_SITE}"`);
  fs.writeFileSync(path.join(out, 'admin.html'), html);
  console.log(`admin-site: ${ADMIN_FILES.length + 1} files`);
}
