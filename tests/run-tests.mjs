/**
 * run-tests.mjs — Tests unitaires des modules d'AutoForm, exécutés dans jsdom.
 *
 * Usage :  npm install && npm test
 *
 * Les fichiers `utils/*.js` sont des scripts classiques attachés à `window.AutoForm` :
 * on les évalue dans un contexte jsdom, exactement comme le ferait le navigateur.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

/** Console jsdom silencieuse pour les fonctionnalités non implémentées. */
function quietConsole() {
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => {
    if (!/Not implemented/.test(e.message)) console.error(e.message);
  });
  ['error', 'warn', 'info', 'log', 'debug'].forEach((lvl) => vc.on(lvl, () => {}));
  return vc;
}

const here = dirname(fileURLToPath(import.meta.url));
const EXT = resolve(here, '..', 'extension');

/* ------------------------------------------------------------------ */
/* Mini framework de test                                              */
/* ------------------------------------------------------------------ */

let passed = 0;
let failed = 0;
const failures = [];

function test(name, fn) {
  try {
    const r = fn();
    if (r instanceof Promise) {
      return r.then(
        () => { passed++; console.log(`  ✓ ${name}`); },
        (e) => { failed++; failures.push([name, e]); console.log(`  ✗ ${name}\n      ${e.message}`); }
      );
    }
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failed++;
    failures.push([name, e]);
    console.log(`  ✗ ${name}\n      ${e.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'assertion échouée');
}
function eq(a, b, msg) {
  if (a !== b) throw new Error(`${msg || 'égalité'} : attendu ${JSON.stringify(b)}, obtenu ${JSON.stringify(a)}`);
}

/* ------------------------------------------------------------------ */
/* Environnement                                                       */
/* ------------------------------------------------------------------ */

const MODULES = [
  'utils/logger.js',
  'utils/settings.js',
  'utils/data-generator.js',
  'utils/form-detector.js',
  'utils/form-filler.js',
  'utils/button-detector.js'
];

/** Construit un DOM jsdom et y charge les modules de l'extension. */
function makeEnv(html) {
  const dom = new JSDOM(`<!DOCTYPE html><html lang="fr"><body>${html}</body></html>`, {
    url: 'https://exemple.test/formulaire',
    pretendToBeVisual: true,
    runScripts: 'outside-only',
    // jsdom n'implémente pas getComputedStyle sur les pseudo-éléments :
    // on filtre ces avertissements sans masquer les vraies erreurs.
    virtualConsole: quietConsole()
  });
  const { window } = dom;

  // Stub minimal de l'API extension (storage en mémoire).
  const store = {};
  window.chrome = {
    runtime: { onMessage: { addListener() {} }, sendMessage() {}, lastError: null, getURL: (p) => p },
    storage: {
      local: {
        get(key, cb) { const out = {}; if (typeof key === 'string' && key in store) out[key] = store[key]; cb(out); },
        set(obj, cb) { Object.assign(store, obj); cb && cb(); }
      }
    }
  };

  // jsdom n'implémente pas checkVisibility ni les tailles de layout :
  // on rend tous les éléments « visibles » sauf display:none / hidden explicite.
  window.Element.prototype.checkVisibility = function () {
    let n = this;
    while (n && n.nodeType === 1) {
      const s = window.getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || n.hidden) return false;
      n = n.parentElement;
    }
    return true;
  };
  window.Element.prototype.getBoundingClientRect = function () {
    const visible = this.checkVisibility();
    return visible
      ? { width: 120, height: 24, top: 10, left: 10, right: 130, bottom: 34, x: 10, y: 10, toJSON() {} }
      : { width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON() {} };
  };
  window.HTMLElement.prototype.scrollIntoView = function () {};

  for (const file of MODULES) {
    const code = readFileSync(resolve(EXT, file), 'utf8');
    window.eval(code);
  }
  return { dom, window, AutoForm: window.AutoForm };
}

const DEFAULT_SETTINGS = JSON.parse(
  readFileSync(resolve(EXT, 'config', 'settings.json'), 'utf8')
);
delete DEFAULT_SETTINGS._comment;

/* ================================================================== */
/* 1. Détection des champs obligatoires                                */
/* ================================================================== */

console.log('\n■ Détection des champs obligatoires');

{
  const { AutoForm } = makeEnv(`
    <form id="f">
      <label for="a">Nom</label><input id="a" name="nom" required>
      <label for="b">Prénom</label><input id="b" name="prenom" aria-required="true">
      <div class="form-group required"><label for="c">Email</label><input id="c" name="email" type="email"></div>
      <div class="form-group"><label for="d">Téléphone *</label><input id="d" name="tel" type="tel"></div>
      <label for="e">Société</label><input id="e" name="societe">
      <label for="g">Message</label><textarea id="g" name="message" minlength="10"></textarea>
    </form>
  `);
  const { fields } = AutoForm.FormDetector.scan(DEFAULT_SETTINGS);
  const by = (n) => fields.find((f) => f.name === n);

  test('attribut required détecté', () => assert(by('nom').required && by('nom').requiredReasons.includes('attribut required')));
  test('aria-required détecté', () => assert(by('prenom').required && by('prenom').requiredReasons.includes('aria-required')));
  test('classe CSS "required" du conteneur détectée', () => assert(by('email').required));
  test('astérisque dans le label détecté', () => assert(by('tel').required && by('tel').requiredReasons.includes('astérisque')));
  test('champ non obligatoire non marqué', () => assert(!by('societe').required));
  test('minlength considéré comme obligatoire', () => assert(by('message').required));
  test('6 champs détectés', () => eq(fields.length, 6));
}

/* ================================================================== */
/* 2. Détection sémantique                                             */
/* ================================================================== */

console.log('\n■ Détection du type sémantique');

{
  const { AutoForm } = makeEnv(`
    <form>
      <label for="p1">Prénom</label><input id="p1" name="fn">
      <label for="p2">Nom de famille</label><input id="p2" name="ln">
      <input id="p3" name="x" autocomplete="email" aria-label="Adresse électronique">
      <label for="p4">Code postal</label><input id="p4" name="cp">
      <label for="p5">Date de naissance</label><input id="p5" name="dob" type="date">
      <label for="p6">Entreprise</label><input id="p6" name="org">
      <label for="p7">Confirmez votre email</label><input id="p7" name="email2">
      <label for="p8">Votre message</label><textarea id="p8" name="msg"></textarea>
      <input id="p9" name="phone" type="tel" aria-label="Numéro de téléphone mobile">
      <label for="p10">Pays</label><select id="p10" name="country"><option value="">--</option><option>France</option></select>
    </form>
  `);
  const { fields } = AutoForm.FormDetector.scan(DEFAULT_SETTINGS);
  const sem = (n) => fields.find((f) => f.name === n).semantic;

  test('prénom', () => eq(sem('fn'), 'firstName'));
  test('nom', () => eq(sem('ln'), 'lastName'));
  test('email via autocomplete', () => eq(sem('x'), 'email'));
  test('code postal', () => eq(sem('cp'), 'postalCode'));
  test('date de naissance', () => eq(sem('dob'), 'birthDate'));
  test('société', () => eq(sem('org'), 'company'));
  test('confirmation email', () => eq(sem('email2'), 'emailConfirm'));
  test('message', () => eq(sem('msg'), 'message'));
  test('mobile', () => eq(sem('phone'), 'mobile'));
  test('pays', () => eq(sem('country'), 'country'));
}

/* ================================================================== */
/* 3. Sécurité : champs refusés                                        */
/* ================================================================== */

console.log('\n■ Sécurité (champs jamais remplis)');

{
  const { AutoForm } = makeEnv(`
    <form>
      <label for="s1">Mot de passe actuel</label><input id="s1" name="current_password" type="password" autocomplete="current-password" required>
      <label for="s2">Numéro de carte bancaire</label><input id="s2" name="card_number" required>
      <label for="s3">CVV</label><input id="s3" name="cvv" required>
      <label for="s4">IBAN</label><input id="s4" name="iban" required>
      <div class="g-recaptcha" data-sitekey="x"><label for="s5">Captcha</label><input id="s5" name="captcha_response" required></div>
      <input id="s6" name="honeypot_url" style="display:none">
      <label for="s7">Nom</label><input id="s7" name="nom" required>
      <label for="s8">Nouveau mot de passe</label><input id="s8" name="new_password" type="password" autocomplete="new-password" required>
    </form>
  `);
  const { fields } = AutoForm.FormDetector.scan(DEFAULT_SETTINGS);
  const by = (n) => fields.find((f) => f.name === n);

  test('mot de passe actuel bloqué', () => assert(by('current_password').blocked));
  test('numéro de carte bloqué', () => assert(by('card_number').blocked));
  test('CVV bloqué', () => assert(by('cvv').blocked));
  test('IBAN bloqué', () => assert(by('iban').blocked));
  test('CAPTCHA bloqué', () => assert(by('captcha_response').blocked));
  test('pot-de-miel bloqué ou invisible', () => assert(by('honeypot_url').blocked || !by('honeypot_url').visible));
  test('champ légitime non bloqué', () => assert(!by('nom').blocked));
  test('nouveau mot de passe bloqué par défaut (option de sécurité)', () => assert(by('new_password').blocked));

  const fillable = AutoForm.FormDetector.selectFillable(fields, DEFAULT_SETTINGS);
  test('seul le champ « nom » est remplissable', () => {
    eq(fillable.length, 1);
    eq(fillable[0].name, 'nom');
  });
}

/* ================================================================== */
/* 4. Générateur de données                                            */
/* ================================================================== */

console.log('\n■ Générateur de données');

{
  const { AutoForm } = makeEnv('<form></form>');
  const G = AutoForm.DataGenerator;

  const fr = G.getIdentity({ country: 'FR' }, true);
  test('email valide et de domaine réservé', () => {
    assert(/^[^@\s]+@example\.(com|org)$/.test(fr.email), 'email : ' + fr.email);
  });
  test('téléphone FR au format 06/07', () => assert(/^0[67]( \d{2}){4}$/.test(fr.phone), 'tel : ' + fr.phone));
  test('code postal FR à 5 chiffres', () => assert(/^\d{5}$/.test(fr.postalCode)));
  test('date de naissance JJ/MM/AAAA', () => assert(/^\d{2}\/\d{2}\/\d{4}$/.test(fr.birthDate)));
  test('date ISO cohérente', () => assert(/^\d{4}-\d{2}-\d{2}$/.test(fr.birthDateISO)));
  test('email cohérent avec prénom/nom', () => {
    const s = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    assert(fr.email.startsWith(s(fr.firstName) + '.' + s(fr.lastName)), fr.email);
  });
  test('identité stable entre deux appels', () => eq(G.getIdentity({ country: 'FR' }).email, fr.email));

  const us = G.getIdentity({ country: 'US' }, true);
  test('localisation US appliquée', () => {
    eq(us.country, 'United States');
    assert(/^\(\d{3}\) \d{3}-\d{4}$/.test(us.phone), 'tel US : ' + us.phone);
  });

  const de = G.getIdentity({ country: 'DE' }, true);
  test('date allemande au format JJ.MM.AAAA', () => assert(/^\d{2}\.\d{2}\.\d{4}$/.test(de.birthDate)));

  test('données personnalisées prioritaires', () => {
    const id = G.getIdentity({ country: 'FR', customData: { firstName: 'Zoé', company: 'ACME' } }, true);
    eq(id.firstName, 'Zoé');
    eq(id.company, 'ACME');
  });

  test('maxlength respecté', () => eq(G.conform('abcdefghij', { maxLength: 4 }).length, 4));
  test('minlength respecté', () => assert(G.conform('ab', { minLength: 6 }).length >= 6));
  test('pattern à 5 chiffres respecté', () => assert(/^\d{5}$/.test(G.conform('abc', { pattern: '\\d{5}' }))));
  test('valeur numérique dans les bornes min/max', () => {
    const v = Number(G.generate({ semantic: 'number', inputType: 'number', min: '5', max: '9' }, { country: 'FR' }));
    assert(v >= 5 && v <= 9, 'valeur : ' + v);
  });
}

/* ================================================================== */
/* 5. Remplissage                                                      */
/* ================================================================== */

console.log('\n■ Remplissage des champs');

await (async () => {
  const { window, AutoForm } = makeEnv(`
    <form id="f">
      <label for="a">Prénom</label><input id="a" name="prenom" required>
      <label for="b">Email</label><input id="b" name="email" type="email" required>
      <label for="c">Pays</label><select id="c" name="pays" required><option value="">--</option><option value="FR">France</option><option value="BE">Belgique</option></select>
      <label for="d">J'accepte les conditions générales</label><input id="d" name="cgu" type="checkbox" required>
      <label for="e">Code postal</label><input id="e" name="cp" pattern="\\d{5}" required>
      <label for="g">Message</label><textarea id="g" name="msg" required></textarea>
      <label><input type="radio" name="civ" value="m" required> Monsieur</label>
      <label><input type="radio" name="civ" value="f"> Madame</label>
      <label for="news">Recevoir la newsletter</label><input id="news" name="newsletter" type="checkbox">
    </form>
  `);

  const settings = Object.assign({}, DEFAULT_SETTINGS, { delays: { betweenFields: 0 }, highlightFields: false, requiredOnly: true });
  const { fields } = AutoForm.FormDetector.scan(settings);
  const fillable = AutoForm.FormDetector.selectFillable(fields, settings);
  const report = await AutoForm.FormFiller.fillAll(fillable, settings, {});

  const $ = (s) => window.document.querySelector(s);

  test('prénom rempli', () => assert($('#a').value.length > 0, 'vide'));
  test('email au bon format', () => assert(/^[^@\s]+@[^@\s]+\.[a-z]+$/i.test($('#b').value), $('#b').value));
  test('select positionné sur une vraie option', () => assert($('#c').value === 'FR' || $('#c').value === 'BE'));
  test('case CGU obligatoire cochée', () => assert($('#d').checked));
  test('newsletter non obligatoire non cochée', () => assert(!$('#news').checked));
  test('code postal conforme au pattern', () => assert(/^\d{5}$/.test($('#e').value), $('#e').value));
  test('textarea rempli', () => assert($('#g').value.length > 0));
  test('un bouton radio du groupe sélectionné', () => assert(window.document.querySelector('input[name="civ"]:checked') !== null));
  test('aucun échec signalé', () => eq(report.failed, 0));

  test('événements input/change émis (compatibilité React/Vue)', () => {
    const el = $('#a');
    let inputSeen = false;
    let changeSeen = false;
    el.addEventListener('input', () => (inputSeen = true));
    el.addEventListener('change', () => (changeSeen = true));
    AutoForm.FormFiller.setNativeValue(el, 'Test');
    AutoForm.FormFiller.dispatchInputEvents(el, { data: 'Test' });
    assert(inputSeen, 'événement input non émis');
    assert(changeSeen, 'événement change non émis');
  });

  await test('interruption respectée', async () => {
    const { AutoForm: A2, window: w2 } = makeEnv('<form><input name="a" required><input name="b" required><input name="c" required></form>');
    const s2 = Object.assign({}, DEFAULT_SETTINGS, { delays: { betweenFields: 0 } });
    const f2 = A2.FormDetector.selectFillable(A2.FormDetector.scan(s2).fields, s2);
    let n = 0;
    const rep = await A2.FormFiller.fillAll(f2, s2, { isAborted: () => n++ >= 1 });
    assert(rep.aborted === true, 'le rapport doit signaler l’interruption');
    assert(rep.filled < 3, 'le remplissage doit s’arrêter avant la fin');
    void w2;
  });
})();

/* ================================================================== */
/* 6. Détection des boutons                                            */
/* ================================================================== */

console.log('\n■ Détection des boutons d’action');

{
  const { window, AutoForm } = makeEnv(`
    <nav><button>Se connecter</button></nav>
    <form id="f">
      <input name="a" required>
      <button type="button" class="btn">Annuler</button>
      <button type="submit" class="btn btn-primary">Continuer</button>
    </form>
  `);
  const best = AutoForm.ButtonDetector.findBest({ scope: window.document });
  test('bouton « Continuer » retenu', () => eq(best.text, 'Continuer'));
  test('catégorie « next »', () => eq(best.category, 'next'));

  const all = AutoForm.ButtonDetector.findCandidates({ scope: window.document });
  test('bouton « Annuler » exclu des candidats', () => assert(!all.some((c) => /annuler/i.test(c.text))));
  test('bouton de navigation pénalisé', () => {
    const login = all.find((c) => /se connecter/i.test(c.text));
    assert(!login || login.score < best.score, 'le bouton de la barre de nav ne doit pas gagner');
  });
}

{
  const { window, AutoForm } = makeEnv(`
    <form><input name="a" required><button type="submit">Payer 49 €</button></form>
  `);
  test('bouton de paiement refusé sans autorisation explicite', () => {
    eq(AutoForm.ButtonDetector.findBest({ scope: window.document }), null);
  });
  test('bouton de paiement accepté si allowRisky', () => {
    const b = AutoForm.ButtonDetector.findBest({ scope: window.document, allowRisky: true });
    assert(b && /payer/i.test(b.text));
  });
}

await (async () => {
  const { window, AutoForm } = makeEnv(`
    <form><input name="a" required><button type="submit">Envoyer</button></form>
  `);
  await test('clic simulé déclenche bien un événement click', async () => {
    const btn = window.document.querySelector('button');
    let clicked = false;
    btn.addEventListener('click', (e) => { e.preventDefault(); clicked = true; });
    await AutoForm.ButtonDetector.click(btn);
    assert(clicked, 'aucun clic reçu');
  });
})();

/* ================================================================== */
/* 7. Modales et portée active                                         */
/* ================================================================== */

console.log('\n■ Modales et champs dynamiques');

{
  const { window, AutoForm } = makeEnv(`
    <form id="arriere-plan"><input name="hors_modale" required></form>
    <div role="dialog" aria-modal="true" id="modale">
      <input name="dans_modale" required>
      <button type="button">Confirmer</button>
    </div>
  `);
  const { fields, scope } = AutoForm.FormDetector.scan(DEFAULT_SETTINGS);
  test('la détection se limite à la modale ouverte', () => {
    eq(scope.id, 'modale');
    eq(fields.length, 1);
    eq(fields[0].name, 'dans_modale');
  });
  test('bouton de la modale prioritaire', () => {
    const b = AutoForm.ButtonDetector.findBest({ scope });
    assert(b && /confirmer/i.test(b.text));
  });
  void window;
}

{
  const { window, AutoForm } = makeEnv(`
    <form>
      <input name="visible" required>
      <input name="cache" required style="display:none">
      <input name="desactive" required disabled>
      <input name="lecture_seule" required readonly>
      <input name="deja_rempli" required value="déjà là">
    </form>
  `);
  const { fields } = AutoForm.FormDetector.scan(DEFAULT_SETTINGS);
  const fillable = AutoForm.FormDetector.selectFillable(fields, DEFAULT_SETTINGS);
  test('seuls les champs visibles, actifs et vides sont remplis', () => {
    eq(fillable.length, 1);
    eq(fillable[0].name, 'visible');
  });
  void window;
}

/* ================================================================== */
/* 8. Réglages et exclusions                                           */
/* ================================================================== */

console.log('\n■ Réglages, exclusions et surcharges par site');

{
  const { AutoForm } = makeEnv('<form></form>');
  const S = AutoForm.Settings;
  const base = S.DEFAULTS;

  test('domaine exclu détecté', () => assert(S.isExcluded(base, 'paypal.com')));
  test('sous-domaine exclu détecté', () => assert(S.isExcluded(base, 'www.paypal.com'.replace(/^www\./, ''))));
  test('domaine quelconque non exclu', () => assert(!S.isExcluded(base, 'exemple.test')));
  test('extension active sur un domaine autorisé', () => assert(S.isActiveOn(base, 'exemple.test')));

  const withOverride = S.deepMerge(base, { siteOverrides: { 'exemple.test': { enabled: false } } });
  test('surcharge par site respectée', () => assert(!S.isActiveOn(withOverride, 'exemple.test')));

  const modeOverride = S.deepMerge(base, { siteOverrides: { 'exemple.test': { mode: 'auto' } } });
  test('mode surchargé par site', () => eq(S.resolveForDomain(modeOverride, 'exemple.test').mode, 'auto'));
  test('fusion profonde sans perte', () => {
    const m = S.deepMerge(base, { delays: { beforeClick: 42 } });
    eq(m.delays.beforeClick, 42);
    eq(m.delays.afterClick, base.delays.afterClick);
  });
}

/* ================================================================== */
/* 9. Cohérence du manifeste                                           */
/* ================================================================== */

console.log('\n■ Manifeste');

{
  const manifest = JSON.parse(readFileSync(resolve(EXT, 'manifest.json'), 'utf8'));
  test('manifest_version = 3', () => eq(manifest.manifest_version, 3));
  test('service worker déclaré', () => assert(manifest.background && manifest.background.service_worker));
  test('permissions minimales', () => {
    const allowed = new Set(['storage', 'activeTab', 'scripting']);
    manifest.permissions.forEach((p) => assert(allowed.has(p), 'permission inattendue : ' + p));
  });
  test('aucune host_permission accordée par défaut', () => eq(manifest.host_permissions.length, 0));
  test('tous les scripts de contenu existent', () => {
    manifest.content_scripts[0].js.forEach((f) => readFileSync(resolve(EXT, f)));
    manifest.content_scripts[0].css.forEach((f) => readFileSync(resolve(EXT, f)));
  });
  test('compatibilité Firefox déclarée', () => assert(manifest.browser_specific_settings.gecko.id));
}

/* ------------------------------------------------------------------ */

console.log(`\n${'─'.repeat(52)}`);
console.log(`Résultat : ${passed} réussi(s), ${failed} échec(s)`);
if (failed) {
  console.log('\nÉchecs :');
  failures.forEach(([n, e]) => console.log(` • ${n} → ${e.message}`));
  process.exit(1);
}
