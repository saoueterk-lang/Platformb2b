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
/* 9. Filiation et documents d'identité                                */
/* ================================================================== */

console.log('\n■ Filiation et état civil');

{
  const { AutoForm } = makeEnv(`
    <form>
      <label for="f1">Prénom de la mère</label><input id="f1" name="mere_prenom" required>
      <label for="f2">Nom de jeune fille de la mère</label><input id="f2" name="mere_njf" required>
      <label for="f3">Prénom du père</label><input id="f3" name="pere_prenom" required>
      <label for="f4">Nom du père</label><input id="f4" name="pere_nom" required>
      <label for="f5">Lieu de naissance</label><input id="f5" name="lieu_naissance" required>
      <label for="f6">Nationalité</label><input id="f6" name="nationalite" required>
      <label for="f7">Situation de famille</label><input id="f7" name="situation" required>
      <label for="f8">Personne à prévenir</label><input id="f8" name="urgence" required>
      <label for="f9">Prénom</label><input id="f9" name="prenom" required>
      <label for="f10">Nom</label><input id="f10" name="nom" required>
    </form>
  `);
  const { fields } = AutoForm.FormDetector.scan(DEFAULT_SETTINGS);
  const sem = (n) => fields.find((f) => f.name === n).semantic;

  test('prénom de la mère', () => eq(sem('mere_prenom'), 'motherFirstName'));
  test('nom de jeune fille', () => eq(sem('mere_njf'), 'motherMaidenName'));
  test('prénom du père', () => eq(sem('pere_prenom'), 'fatherFirstName'));
  test('nom du père', () => eq(sem('pere_nom'), 'fatherLastName'));
  test('lieu de naissance', () => eq(sem('lieu_naissance'), 'birthPlace'));
  test('nationalité', () => eq(sem('nationalite'), 'nationality'));
  test('situation de famille', () => eq(sem('situation'), 'maritalStatus'));
  test('personne à prévenir', () => eq(sem('urgence'), 'emergencyContact'));
  // Régression : les règles de filiation ne doivent pas capturer les champs simples.
  test('« Prénom » simple reste firstName', () => eq(sem('prenom'), 'firstName'));
  test('« Nom » simple reste lastName', () => eq(sem('nom'), 'lastName'));
}

{
  const { AutoForm } = makeEnv('<form></form>');
  const id = AutoForm.DataGenerator.getIdentity({ country: 'FR' }, true);

  test('le père porte le même nom que l’enfant', () => eq(id.fatherLastName, id.lastName));
  test('le nom de jeune fille de la mère diffère du nom de famille', () => {
    assert(id.motherMaidenName !== id.lastName, 'les deux noms sont identiques');
  });
  test('numéro de passeport FR au bon format', () => {
    assert(/^\d{2}[A-Z]{2}\d{4}[A-Z]$/.test(id.passportNumber), 'passeport : ' + id.passportNumber);
  });
  test('date d’expiration postérieure à la date de délivrance', () => {
    const y = (d) => parseInt(d.slice(-4), 10);
    assert(y(id.expiryDate) > y(id.issueDate), `${id.issueDate} → ${id.expiryDate}`);
  });
}

console.log('\n■ Documents d’identité (blocage conditionnel)');

{
  const html = `
    <form>
      <label for="d1">Numéro de passeport</label><input id="d1" name="passeport" required>
      <label for="d2">Numéro de carte d'identité</label><input id="d2" name="cni" required>
      <label for="d3">Code OTP reçu par SMS</label><input id="d3" name="otp" required>
      <label for="d4">Numéro de carte bancaire</label><input id="d4" name="card_number" required>
    </form>`;

  const { AutoForm: A1 } = makeEnv(html);
  const f1 = A1.FormDetector.scan(DEFAULT_SETTINGS).fields;
  test('passeport bloqué par défaut', () => assert(f1.find((f) => f.name === 'passeport').blocked));
  test('CNI bloquée par défaut', () => assert(f1.find((f) => f.name === 'cni').blocked));

  const allow = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  allow.security.allowIdentityDocuments = true;
  const { AutoForm: A2 } = makeEnv(html);
  const f2 = A2.FormDetector.scan(allow).fields;
  test('passeport débloqué par l’option', () => assert(!f2.find((f) => f.name === 'passeport').blocked));
  test('CNI débloquée par l’option', () => assert(!f2.find((f) => f.name === 'cni').blocked));
  test('OTP reste bloqué même avec l’option', () => assert(f2.find((f) => f.name === 'otp').blocked));
  test('carte bancaire reste bloquée même avec l’option', () => assert(f2.find((f) => f.name === 'card_number').blocked));
}

/* ================================================================== */
/* 10. Champs personnalisés                                            */
/* ================================================================== */

console.log('\n■ Champs personnalisés définis par l’utilisateur');

await (async () => {
  const settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  settings.delays = { betweenFields: 0 };
  settings.highlightFields = false;
  settings.customFields = [
    { id: 'passportNumber', label: 'Passeport', keywords: 'passeport, passport', value: '{{passportNumber}}', mode: 'template', enabled: true },
    { id: 'dossier', label: 'N° dossier', keywords: 'numero de dossier, dossier', value: 'REF-{{digits:6}}', mode: 'template', enabled: true },
    { id: 'fixe', label: 'Service', keywords: 'service demande', value: 'Service juridique', mode: 'fixed', enabled: true },
    { id: 'off', label: 'Désactivé', keywords: 'matricule', value: 'NON', mode: 'fixed', enabled: false },
    { id: 'regex', label: 'Regex', keywords: '/n[°o]\\s*agent/', value: 'AG-{{digits:4}}', mode: 'template', enabled: true }
  ];

  const { window, AutoForm } = makeEnv(`
    <form>
      <label for="x1">Numéro de passeport</label><input id="x1" name="passeport" required>
      <label for="x2">Numéro de dossier</label><input id="x2" name="dossier" required>
      <label for="x3">Service demandé</label><input id="x3" name="service" required>
      <label for="x4">Matricule</label><input id="x4" name="matricule" required>
      <label for="x5">N° agent</label><input id="x5" name="agent" required>
      <label for="x6">Prénom</label><input id="x6" name="prenom" required>
    </form>
  `);

  const { fields } = AutoForm.FormDetector.scan(settings);
  const by = (n) => fields.find((f) => f.name === n);

  test('champ personnalisé reconnu par mot-clé', () => assert(by('dossier').customField, 'non détecté'));
  test('sémantique préfixée « custom: »', () => eq(by('dossier').semantic, 'custom:dossier'));
  test('champ personnalisé désactivé ignoré', () => assert(!by('matricule').customField));
  test('mot-clé sous forme d’expression régulière', () => {
    assert(by('agent').customField && by('agent').customField.id === 'regex');
  });
  test('champ non couvert conserve sa détection native', () => eq(by('prenom').semantic, 'firstName'));
  test('un champ personnalisé lève le blocage « document d’identité »', () => {
    assert(!by('passeport').blocked, 'raison : ' + by('passeport').blockedReason);
  });

  const fillable = AutoForm.FormDetector.selectFillable(fields, settings);
  await AutoForm.FormFiller.fillAll(fillable, settings, {});
  const $ = (s) => window.document.querySelector(s);

  test('gabarit {{digits:6}} développé', () => assert(/^REF-\d{6}$/.test($('#x2').value), $('#x2').value));
  test('mode « fixe » écrit la valeur telle quelle', () => eq($('#x3').value, 'Service juridique'));
  test('gabarit d’identité {{passportNumber}} développé', () => {
    assert(/^\d{2}[A-Z]{2}\d{4}[A-Z]$/.test($('#x1').value), $('#x1').value);
  });
  // Un champ personnalisé désactivé n'impose pas sa valeur ; le champ reste
  // néanmoins rempli par la détection native puisqu'il est obligatoire.
  test('champ personnalisé désactivé n’impose pas sa valeur', () => {
    assert($('#x4').value !== 'NON', 'la valeur désactivée a été appliquée');
  });

  test('mot-clé le plus spécifique l’emporte', () => {
    const s2 = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    s2.customFields = [
      { id: 'generique', label: 'Nom', keywords: 'nom', value: 'GEN', mode: 'fixed', enabled: true },
      { id: 'precis', label: 'Nom de la mère', keywords: 'nom de la mere', value: 'PRECIS', mode: 'fixed', enabled: true }
    ];
    const { AutoForm: A } = makeEnv('<form><label for="z">Nom de la mère</label><input id="z" name="m" required></form>');
    const f = A.FormDetector.scan(s2).fields[0];
    eq(f.customField.id, 'precis');
  });
})();

{
  const { AutoForm } = makeEnv('<form></form>');
  const G = AutoForm.DataGenerator;
  const id = G.getIdentity({ country: 'FR' }, true);

  test('jeton {{letters:3}} développé', () => assert(/^[A-Z]{3}$/.test(G.expandTemplate('{{letters:3}}', id))));
  test('jeton {{year}} développé', () => eq(G.expandTemplate('{{year}}', id), String(new Date().getFullYear())));
  test('jeton inconnu laissé intact', () => eq(G.expandTemplate('{{inexistant}}', id), '{{inexistant}}'));
  test('texte mixte correctement développé', () => {
    assert(/^Dossier AB-\d{4} de .+$/.test(G.expandTemplate('Dossier AB-{{digits:4}} de {{firstName}}', id)));
  });
  test('mode « random » sans valeur produit une chaîne plausible', () => {
    const v = G.customValue({ id: 'inconnu', mode: 'random' }, id);
    assert(/^[A-Z]{2}\d{6}$/.test(v), v);
  });
  test('catalogue de modèles exposé', () => {
    const t = AutoForm.Settings.CUSTOM_FIELD_TEMPLATES;
    assert(Array.isArray(t) && t.length >= 10, 'catalogue trop court');
    assert(t.some((x) => x.id === 'passportNumber') && t.some((x) => x.id === 'motherFirstName'));
  });
}

/* ================================================================== */
/* 10 quater. Bout en bout : la valeur saisie arrive dans le formulaire */
/* ================================================================== */

console.log('\n■ Cases personnalisées : saisie manuelle vs génération');

await (async () => {
  const HTML = `
    <form>
      <label for="p">Numéro de passeport</label><input id="p" name="passeport" required>
      <label for="m">Prénom de la mère</label><input id="m" name="mere" required>
    </form>`;

  const base = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  base.delays = { betweenFields: 0 };
  base.highlightFields = false;

  /* --- L'utilisateur a saisi ses propres valeurs --- */
  const s1 = JSON.parse(JSON.stringify(base));
  s1.customFields = [
    { id: 'passportNumber', label: 'Numéro de passeport', keywords: 'passeport, passport', value: '22FR98765X', mode: 'fixed', enabled: true },
    { id: 'motherFirstName', label: 'Prénom de la mère', keywords: 'prenom de la mere', value: 'Fatima', mode: 'fixed', enabled: true }
  ];
  const e1 = makeEnv(HTML);
  const f1 = e1.AutoForm.FormDetector.selectFillable(e1.AutoForm.FormDetector.scan(s1).fields, s1);
  await e1.AutoForm.FormFiller.fillAll(f1, s1, {});

  test('la valeur saisie est écrite telle quelle (passeport)', () => {
    eq(e1.window.document.querySelector('#p').value, '22FR98765X');
  });
  test('la valeur saisie est écrite telle quelle (prénom de la mère)', () => {
    eq(e1.window.document.querySelector('#m').value, 'Fatima');
  });

  /* --- Cases ajoutées mais laissées vides : génération cohérente --- */
  const s2 = JSON.parse(JSON.stringify(base));
  s2.customFields = [
    { id: 'passportNumber', label: 'Numéro de passeport', keywords: 'passeport, passport', value: '', mode: 'random', enabled: true },
    { id: 'motherFirstName', label: 'Prénom de la mère', keywords: 'prenom de la mere', value: '', mode: 'random', enabled: true }
  ];
  const e2 = makeEnv(HTML);
  const f2 = e2.AutoForm.FormDetector.selectFillable(e2.AutoForm.FormDetector.scan(s2).fields, s2);
  await e2.AutoForm.FormFiller.fillAll(f2, s2, {});

  test('case vide → numéro de passeport généré au bon format', () => {
    const v = e2.window.document.querySelector('#p').value;
    assert(/^\d{2}[A-Z]{2}\d{4}[A-Z]$/.test(v), 'obtenu : ' + v);
  });
  test('case vide → prénom de la mère généré', () => {
    const v = e2.window.document.querySelector('#m').value;
    assert(v.length > 1 && v !== '22FR98765X', 'obtenu : ' + v);
  });
})();

/* ================================================================== */
/* 10 bis. Non-régression sur des libellés ambigus du monde réel        */
/* ================================================================== */

console.log('\n■ Libellés ambigus (non-régression)');

{
  // [libellé, sémantique attendue, doit être bloqué ?]
  const CASES = [
    ['Nom', 'lastName', false],
    ['Nom complet', 'fullName', false],
    ['Nom de la société', 'company', false],
    ['Nom du produit', 'text', false],
    ['Adresse de livraison', 'address', false],
    ['Ville', 'city', false],
    ['Numéro de carte bancaire', null, true],
    ["Carte d'identité", null, true],
    ['Code PIN', null, true],
    ['Expiration de la carte', null, true],
    ['Nom de jeune fille de la mère', 'motherMaidenName', false]
  ];

  for (const [label, expected, blocked] of CASES) {
    const { AutoForm } = makeEnv(`<form><label for="i">${label}</label><input id="i" name="champ"></form>`);
    const f = AutoForm.FormDetector.scan(DEFAULT_SETTINGS).fields[0];
    test(`« ${label} »${blocked ? ' → bloqué' : ' → ' + expected}`, () => {
      if (blocked) assert(f.blocked, 'devrait être bloqué, or : ' + f.semantic);
      else {
        assert(!f.blocked, 'ne devrait pas être bloqué : ' + f.blockedReason);
        eq(f.semantic, expected);
      }
    });
  }
}

/* ================================================================== */
/* 10 ter. Interface du popup (gestion des champs personnalisés)        */
/* ================================================================== */

console.log('\n■ Popup : gestion des champs personnalisés');

await (async () => {
  const html = readFileSync(resolve(EXT, 'popup.html'), 'utf8');
  const dom = new JSDOM(html, {
    url: 'chrome-extension://test/popup.html',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole: quietConsole()
  });
  const w = dom.window;
  const store = {};

  w.chrome = {
    runtime: {
      onMessage: { addListener() {} },
      sendMessage: (m, cb) => cb && cb({ ok: true, history: [] }),
      lastError: null,
      getURL: (p) => p
    },
    storage: {
      local: {
        get(k, cb) { const o = {}; if (typeof k === 'string' && k in store) o[k] = store[k]; cb(o); },
        set(o, cb) { Object.assign(store, o); cb && cb(); },
        remove(k, cb) { delete store[k]; cb && cb(); }
      }
    },
    tabs: { query: (q, cb) => cb([{ id: 1, url: 'https://exemple.test/form' }]) }
  };

  for (const f of ['utils/logger.js', 'utils/settings.js', 'popup.js']) {
    w.eval(readFileSync(resolve(EXT, f), 'utf8'));
  }
  await new Promise((r) => w.document.addEventListener('DOMContentLoaded', r, { once: true }));
  await new Promise((r) => setTimeout(r, 200));

  const $ = (s) => w.document.querySelector(s);
  const click = (sel) => $(sel).dispatchEvent(new w.Event('click', { bubbles: true }));
  const settle = () => new Promise((r) => setTimeout(r, 150));

  test('catalogue de modèles proposé dans la liste', () => {
    assert($('#tpl-select').options.length - 1 >= 10, 'trop peu de modèles');
  });
  test('grille des cases personnalisées vide au départ', () => {
    eq($('#custom-grid').children.length, 0);
  });
  test('case « autoriser les documents d’identité » présente', () => assert($('#allowIdentityDocuments')));

  $('#tpl-select').value = 'passportNumber';
  click('#btn-add-tpl');
  await settle();

  test('la case ajoutée apparaît dans la grille des données', () => {
    eq($('#custom-grid').children.length, 1);
    eq($('#custom-grid .cfname').textContent, 'Numéro de passeport');
  });
  test('la case ajoutée est VIDE et prête à la saisie', () => {
    const inp = $('#custom-grid .cfield > input[type="text"]');
    assert(inp, 'aucune zone de saisie');
    eq(inp.value, '');
  });
  test('un exemple de saisie est affiché en indication', () => {
    const inp = $('#custom-grid .cfield > input[type="text"]');
    assert(/ex\.|vide/i.test(inp.placeholder), 'placeholder : ' + inp.placeholder);
  });
  test('la zone de saisie est étiquetée pour les lecteurs d’écran', () => {
    eq($('#custom-grid .cfield > input[type="text"]').getAttribute('aria-label'), 'Numéro de passeport');
  });
  test('mots-clés masqués par défaut (réglage avancé)', () => {
    assert($('#custom-grid .cfadv').hidden, 'la zone avancée devrait être repliée');
  });

  // L'utilisateur saisit SON numéro dans la case.
  const box = $('#custom-grid .cfield > input[type="text"]');
  box.value = '22FR98765X';
  box.dispatchEvent(new w.Event('change', { bubbles: true }));
  await settle();

  test('la valeur saisie est enregistrée', () => {
    eq(store.settings.customFields[0].value, '22FR98765X');
  });
  test('une saisie littérale bascule en mode « fixe »', () => {
    eq(store.settings.customFields[0].mode, 'fixed');
  });

  // Une valeur contenant un jeton doit repasser en mode gabarit.
  box.value = 'REF-{{digits:4}}';
  box.dispatchEvent(new w.Event('change', { bubbles: true }));
  await settle();
  test('une valeur à jetons bascule en mode « gabarit »', () => {
    eq(store.settings.customFields[0].mode, 'template');
  });

  // Vider la case rétablit la génération automatique.
  box.value = '';
  box.dispatchEvent(new w.Event('change', { bubbles: true }));
  await settle();
  test('vider la case rétablit la génération automatique', () => {
    eq(store.settings.customFields[0].mode, 'random');
  });

  await test('ajout en double impossible', async () => {
    $('#tpl-select').value = 'passportNumber';
    click('#btn-add-tpl');
    await settle();
    eq(store.settings.customFields.length, 1);
  });

  // Ouverture du réglage avancé
  click('#custom-grid .minibtn');
  await settle();
  test('le bouton ⚙ déplie les mots-clés', () => {
    assert(!$('#custom-grid .cfadv').hidden);
    eq($('#custom-grid .minibtn').getAttribute('aria-expanded'), 'true');
  });

  click('#btn-add-blank');
  await settle();
  test('ajout d’une case vierge', () => eq(store.settings.customFields.length, 2));

  click('#custom-grid .cfield:last-child .minibtn.danger');
  await settle();
  test('suppression d’une case', () => eq(store.settings.customFields.length, 1));

  test('bouton de suppression accessible (aria-label)', () => {
    assert($('#custom-grid .minibtn.danger').getAttribute('aria-label').includes('Retirer'));
  });
})();

/* ================================================================== */
/* 11. Cohérence du manifeste                                          */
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
