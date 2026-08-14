/**
 * build.mjs — Produit les archives distribuables (Chrome/Edge et Firefox).
 *
 *   node scripts/build.mjs
 *
 * Sortie : dist/autoform-chrome-<version>.zip et dist/autoform-firefox-<version>.zip
 * La version Firefox retire les clés spécifiques à Chromium et inversement.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, 'extension');
const dist = resolve(root, 'dist');

const manifest = JSON.parse(readFileSync(resolve(src, 'manifest.json'), 'utf8'));
const version = manifest.version;

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

function buildTarget(name, transform) {
  const out = resolve(dist, name);
  cpSync(src, out, { recursive: true });

  const m = JSON.parse(JSON.stringify(manifest));
  transform(m);
  writeFileSync(resolve(out, 'manifest.json'), JSON.stringify(m, null, 2) + '\n');

  const zip = resolve(dist, `autoform-${name}-${version}.zip`);
  try {
    execFileSync('zip', ['-qr', zip, '.'], { cwd: out });
    console.log('✓', zip.replace(root + '/', ''));
  } catch {
    console.log('⚠ commande `zip` indisponible — dossier prêt :', out.replace(root + '/', ''));
  }
}

// Chromium (Chrome / Edge / Brave / Opera) : pas de clé gecko.
buildTarget('chrome', (m) => {
  delete m.browser_specific_settings;
});

// Firefox : le service worker MV3 est supporté depuis la v121 ; on conserve
// aussi `scripts` pour les versions ESR antérieures.
buildTarget('firefox', (m) => {
  delete m.minimum_chrome_version;
  m.background = { scripts: ['background.js'], type: 'module' };
});

console.log(`\nVersion ${version} construite dans dist/.`);
if (!existsSync(resolve(src, 'icons', 'icon128.png'))) {
  console.warn('⚠ Icônes manquantes dans extension/icons/');
}
