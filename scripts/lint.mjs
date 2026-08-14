/**
 * lint.mjs — Contrôles statiques légers, sans dépendance externe :
 *  - validité syntaxique de chaque fichier JS (parsé par le moteur Node) ;
 *  - JSON bien formé ;
 *  - absence de code inline dans les pages HTML (contrainte CSP de MV3) ;
 *  - cohérence des fichiers référencés par le manifeste.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ext = resolve(root, 'extension');

let errors = 0;
const fail = (msg) => { console.error('✗ ' + msg); errors++; };
const ok = (msg) => console.log('✓ ' + msg);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = resolve(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = walk(ext);

/* --- 1. Syntaxe JavaScript --- */
for (const f of files.filter((f) => extname(f) === '.js')) {
  const code = readFileSync(f, 'utf8');
  const rel = relative(root, f);
  try {
    // background.js est un module ES ; les autres sont des scripts classiques.
    if (rel.endsWith('background.js')) new vm.SourceTextModule(code, { identifier: rel });
    else new vm.Script(code, { filename: rel });
    ok('syntaxe : ' + rel);
  } catch (e) {
    fail(`syntaxe : ${rel} → ${e.message}`);
  }
}

/* --- 2. JSON --- */
for (const f of files.filter((f) => extname(f) === '.json')) {
  try {
    JSON.parse(readFileSync(f, 'utf8'));
    ok('json : ' + relative(root, f));
  } catch (e) {
    fail(`json : ${relative(root, f)} → ${e.message}`);
  }
}

/* --- 3. CSP : aucun script/handler inline dans les pages de l'extension --- */
for (const f of files.filter((f) => extname(f) === '.html')) {
  const html = readFileSync(f, 'utf8');
  const rel = relative(root, f);
  if (/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?\S[\s\S]*?<\/script>/i.test(html)) {
    fail(`CSP : script inline dans ${rel}`);
  } else if (/\son(click|change|submit|load|input)\s*=/i.test(html)) {
    fail(`CSP : gestionnaire d'événement inline dans ${rel}`);
  } else {
    ok('CSP : ' + rel);
  }
}

/* --- 4. Références du manifeste --- */
const manifest = JSON.parse(readFileSync(resolve(ext, 'manifest.json'), 'utf8'));
const refs = [
  manifest.background.service_worker,
  manifest.action.default_popup,
  ...Object.values(manifest.action.default_icon),
  ...Object.values(manifest.icons),
  ...manifest.content_scripts.flatMap((cs) => [...(cs.js || []), ...(cs.css || [])]),
  ...manifest.web_accessible_resources.flatMap((w) => w.resources)
];
for (const r of new Set(refs)) {
  try {
    statSync(resolve(ext, r));
  } catch {
    fail('fichier manquant référencé par le manifeste : ' + r);
  }
}
if (!errors) ok('manifeste : toutes les références existent');

console.log(`\n${errors ? `${errors} problème(s)` : 'Aucun problème détecté.'}`);
process.exit(errors ? 1 : 0);
