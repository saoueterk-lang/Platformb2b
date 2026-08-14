/**
 * popup.js — Interface de configuration et de pilotage.
 *
 * Aucun code inline (conforme à la CSP de MV3). Toute la communication avec la
 * page passe par le service worker (message `relay`), ce qui permet de
 * réinjecter le content script si nécessaire.
 */
(function () {
  'use strict';

  const api = typeof browser !== 'undefined' && browser.runtime ? browser : chrome;
  const STORAGE_KEY = 'settings';

  const $ = (id) => document.getElementById(id);
  const live = () => $('live');

  let settings = null;
  let currentTab = null;
  let currentDomain = '';

  /** Annonce un message aux lecteurs d'écran. */
  function announce(text) {
    live().textContent = text;
  }

  /* ------------------------------------------------------------------ */
  /* Stockage                                                            */
  /* ------------------------------------------------------------------ */

  function storageGet(key) {
    return new Promise((resolve) => {
      const r = api.storage.local.get(key, (d) => resolve(d || {}));
      if (r && r.then) r.then(resolve).catch(() => resolve({}));
    });
  }

  function storageSet(obj) {
    return new Promise((resolve) => {
      const r = api.storage.local.set(obj, () => resolve());
      if (r && r.then) r.then(resolve).catch(resolve);
    });
  }

  async function loadSettings() {
    const d = await storageGet(STORAGE_KEY);
    // Valeurs par défaut minimales si le service worker n'a pas encore tourné.
    settings = Object.assign(
      {
        enabled: true,
        mode: 'manual',
        requiredOnly: true,
        clickButtons: true,
        multiStep: true,
        fillIframes: true,
        notifyBeforeAction: true,
        highlightFields: true,
        autoRunOnLoad: false,
        maxSteps: 10,
        country: 'FR',
        delays: { betweenFields: 120, beforeClick: 800, afterClick: 1500, mutationSettle: 700, maxWaitForStep: 12000 },
        excludedDomains: [],
        siteOverrides: {},
        customData: {},
        security: { skipPasswordFields: true, skipPaymentFields: true }
      },
      d[STORAGE_KEY] || {}
    );
    settings.delays = Object.assign({ betweenFields: 120, beforeClick: 800, afterClick: 1500, mutationSettle: 700, maxWaitForStep: 12000 }, settings.delays);
    settings.security = Object.assign({ skipPasswordFields: true, skipPaymentFields: true }, settings.security);
    settings.customData = settings.customData || {};
    settings.siteOverrides = settings.siteOverrides || {};
    settings.excludedDomains = settings.excludedDomains || [];
    settings.customFields = Array.isArray(settings.customFields) ? settings.customFields : [];
    return settings;
  }

  async function persist() {
    await storageSet({ [STORAGE_KEY]: settings });
    // Prévient les content scripts ouverts du changement.
    if (currentTab) relay({ type: 'settings-updated' }).catch(() => {});
  }

  /* ------------------------------------------------------------------ */
  /* Communication                                                       */
  /* ------------------------------------------------------------------ */

  function relay(message) {
    return new Promise((resolve) => {
      api.runtime.sendMessage({ type: 'relay', tabId: currentTab.id, message }, (resp) => {
        void api.runtime.lastError;
        resolve(resp || { ok: false, reason: 'aucune réponse du script de page' });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Onglets ARIA (navigation clavier complète)                          */
  /* ------------------------------------------------------------------ */

  function initTabs() {
    const tabs = Array.from(document.querySelectorAll('[role="tab"]'));

    function select(tab) {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        $(t.getAttribute('aria-controls')).hidden = !on;
      });
      tab.focus();
    }

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', (e) => {
        const map = { ArrowRight: 1, ArrowLeft: -1 };
        if (e.key in map) {
          e.preventDefault();
          select(tabs[(i + map[e.key] + tabs.length) % tabs.length]);
        } else if (e.key === 'Home') {
          e.preventDefault(); select(tabs[0]);
        } else if (e.key === 'End') {
          e.preventDefault(); select(tabs[tabs.length - 1]);
        }
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Liaison formulaire ⇄ réglages                                       */
  /* ------------------------------------------------------------------ */

  const BOOL_FIELDS = [
    'enabled', 'requiredOnly', 'clickButtons', 'multiStep', 'fillIframes',
    'notifyBeforeAction', 'highlightFields', 'autoRunOnLoad'
  ];
  const DELAY_FIELDS = ['betweenFields', 'beforeClick', 'afterClick', 'mutationSettle', 'maxWaitForStep'];
  const DATA_FIELDS = ['firstName', 'lastName', 'email', 'phone', 'address', 'city', 'postalCode', 'birthDate', 'company', 'jobTitle'];

  function render() {
    BOOL_FIELDS.forEach((k) => { if ($(k)) $(k).checked = settings[k] !== false && settings[k] !== undefined ? !!settings[k] : false; });
    // `autoRunOnLoad` est faux par défaut : traitement explicite.
    $('autoRunOnLoad').checked = !!settings.autoRunOnLoad;

    const override = settings.siteOverrides[currentDomain] || {};
    $('siteEnabled').checked = override.enabled !== false;

    $('mode-manual').checked = settings.mode !== 'auto';
    $('mode-auto').checked = settings.mode === 'auto';

    $('skipPasswordFields').checked = settings.security.skipPasswordFields !== false;
    $('skipPaymentFields').checked = settings.security.skipPaymentFields !== false;
    $('allowIdentityDocuments').checked = settings.security.allowIdentityDocuments === true;

    DELAY_FIELDS.forEach((k) => { $('d-' + k).value = settings.delays[k]; });
    $('maxSteps').value = settings.maxSteps;
    $('country').value = settings.country || 'FR';

    DATA_FIELDS.forEach((k) => { $('c-' + k).value = settings.customData[k] || ''; });
    $('excluded').value = (settings.excludedDomains || []).join('\n');
    $('domain').textContent = currentDomain || '—';
    renderCustomFields();
  }

  function bindInputs() {
    BOOL_FIELDS.forEach((k) => {
      $(k).addEventListener('change', async (e) => {
        settings[k] = e.target.checked;
        await persist();
        announce(`${k} : ${e.target.checked ? 'activé' : 'désactivé'}`);
      });
    });

    $('siteEnabled').addEventListener('change', async (e) => {
      if (!currentDomain) return;
      settings.siteOverrides[currentDomain] = Object.assign(
        {}, settings.siteOverrides[currentDomain], { enabled: e.target.checked }
      );
      await persist();
      announce(`AutoForm ${e.target.checked ? 'activée' : 'désactivée'} sur ${currentDomain}`);
    });

    document.querySelectorAll('input[name="mode"]').forEach((r) => {
      r.addEventListener('change', async (e) => {
        if (!e.target.checked) return;
        settings.mode = e.target.value;
        await persist();
        announce(`Mode ${e.target.value === 'auto' ? 'automatique' : 'manuel'}`);
      });
    });

    ['skipPasswordFields', 'skipPaymentFields', 'allowIdentityDocuments'].forEach((k) => {
      $(k).addEventListener('change', async (e) => {
        settings.security[k] = e.target.checked;
        await persist();
      });
    });

    DELAY_FIELDS.forEach((k) => {
      $('d-' + k).addEventListener('change', async (e) => {
        const v = parseInt(e.target.value, 10);
        if (!Number.isNaN(v) && v >= 0) { settings.delays[k] = v; await persist(); }
      });
    });

    $('maxSteps').addEventListener('change', async (e) => {
      const v = parseInt(e.target.value, 10);
      if (v >= 1) { settings.maxSteps = v; await persist(); }
    });

    $('country').addEventListener('change', async (e) => {
      settings.country = e.target.value;
      settings.locale = { FR: 'fr-FR', US: 'en-US', GB: 'en-GB', DE: 'de-DE' }[e.target.value] || 'fr-FR';
      await persist();
    });

    DATA_FIELDS.forEach((k) => {
      $('c-' + k).addEventListener('change', async (e) => {
        settings.customData[k] = e.target.value.trim();
        await persist();
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Rendu des résultats d'analyse                                       */
  /* ------------------------------------------------------------------ */

  function renderPreview(data) {
    const box = $('results');
    box.textContent = '';

    if (!data || !data.ok) {
      const p = document.createElement('p');
      p.className = 'pill err';
      p.textContent = 'Analyse impossible : ' + ((data && data.reason) || 'page non accessible');
      box.appendChild(p);
      return;
    }

    const stats = document.createElement('div');
    stats.className = 'stat';
    const pills = [
      [`${data.stats.total} champ(s)`, ''],
      [`${data.stats.required} obligatoire(s)`, 'ok'],
      [`${data.stats.blocked} bloqué(s)`, data.stats.blocked ? 'err' : ''],
      [`${data.stats.filled} déjà rempli(s)`, '']
    ];
    if (data.excluded) pills.push(['domaine exclu', 'err']);
    pills.forEach(([txt, cls]) => {
      const s = document.createElement('span');
      s.className = 'pill' + (cls ? ' ' + cls : '');
      s.textContent = txt;
      stats.appendChild(s);
    });
    box.appendChild(stats);

    const ul = document.createElement('ul');
    ul.className = 'list';
    ul.setAttribute('aria-label', 'Champs détectés');
    data.fields.slice(0, 60).forEach((f) => {
      const li = document.createElement('li');

      const nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = f.name || f.semantic;
      li.appendChild(nm);

      if (f.required) {
        const r = document.createElement('span');
        r.className = 'req';
        r.textContent = '*';
        r.title = 'Obligatoire : ' + (f.reasons || []).join(', ');
        li.appendChild(r);
      }

      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = `${f.semantic} · ${f.type}`;
      li.appendChild(tag);

      if (f.blocked) {
        const b = document.createElement('span');
        b.className = 'blocked';
        b.textContent = '⛔ ' + f.blockedReason;
        li.appendChild(b);
      }
      ul.appendChild(li);
    });
    if (data.fields.length) box.appendChild(ul);

    if (data.buttons && data.buttons.length) {
      const h = document.createElement('p');
      h.className = 'hint';
      h.textContent = 'Bouton retenu : « ' + data.buttons[0].text + ' » (' + data.buttons[0].category + ', score ' + data.buttons[0].score + ')';
      box.appendChild(h);
    }
    announce(`${data.stats.total} champs détectés, dont ${data.stats.required} obligatoires.`);
  }

  function renderSummary(resp) {
    const box = $('results');
    box.textContent = '';
    if (!resp || !resp.ok) {
      const p = document.createElement('p');
      p.className = 'pill err';
      p.textContent = 'Échec : ' + ((resp && resp.reason) || 'inconnu');
      box.appendChild(p);
      return;
    }
    const s = resp.summary || {};
    const div = document.createElement('div');
    div.className = 'stat';
    [
      [`résultat : ${s.outcome}`, s.outcome === 'completed' ? 'ok' : ''],
      [`${s.filled} rempli(s)`, 'ok'],
      [`${s.skipped} ignoré(s)`, s.skipped ? 'warn' : ''],
      [`${s.failed} échec(s)`, s.failed ? 'err' : ''],
      [`${s.clicks} clic(s)`, ''],
      [`${s.steps} étape(s)`, '']
    ].forEach(([t, c]) => {
      const el = document.createElement('span');
      el.className = 'pill' + (c ? ' ' + c : '');
      el.textContent = t;
      div.appendChild(el);
    });
    box.appendChild(div);
    announce(`Terminé : ${s.filled} champs remplis.`);
  }

  /* ------------------------------------------------------------------ */
  /* Historique                                                          */
  /* ------------------------------------------------------------------ */

  function loadHistory() {
    api.runtime.sendMessage({ type: 'get-history' }, (resp) => {
      void api.runtime.lastError;
      const ul = $('history');
      ul.textContent = '';
      const list = (resp && resp.history) || [];
      if (!list.length) {
        const li = document.createElement('li');
        li.textContent = 'Aucune session enregistrée.';
        ul.appendChild(li);
        return;
      }
      list.slice(0, 20).forEach((h) => {
        const li = document.createElement('li');
        const when = new Date(h.at).toLocaleString('fr-FR');
        const what = h.kind === 'finished'
          ? `${(h.summary && h.summary.filled) || 0} champ(s) — ${(h.summary && h.summary.outcome) || ''}`
          : `interrompu (${h.reason || '—'})`;
        li.textContent = `${when} · ${what}`;
        li.title = h.url || '';
        ul.appendChild(li);
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Actions                                                             */
  /* ------------------------------------------------------------------ */

  function bindActions() {
    $('btn-preview').addEventListener('click', async () => {
      announce('Analyse en cours…');
      renderPreview(await relay({ type: 'preview' }));
    });

    $('btn-run').addEventListener('click', async () => {
      $('btn-run').disabled = true;
      announce('Remplissage lancé.');
      $('results').textContent = 'Remplissage en cours… (fermez ce popup, il continue en arrière-plan)';
      try {
        renderSummary(await relay({ type: 'run' }));
      } finally {
        $('btn-run').disabled = false;
        loadHistory();
      }
    });

    $('btn-stop').addEventListener('click', async () => {
      await relay({ type: 'stop' });
      announce('Arrêt demandé.');
      $('results').textContent = 'Arrêt demandé.';
    });

    $('btn-sample').addEventListener('click', () => {
      // Aperçu généré localement : mêmes règles que le générateur du content script.
      const identity = buildPreviewIdentity();
      $('sample').textContent = JSON.stringify(identity, null, 2);
    });

    $('btn-exclude-current').addEventListener('click', async () => {
      if (!currentDomain) return;
      if (!settings.excludedDomains.includes(currentDomain)) settings.excludedDomains.push(currentDomain);
      $('excluded').value = settings.excludedDomains.join('\n');
      await persist();
      announce(`${currentDomain} ajouté aux exclusions.`);
    });

    $('btn-save-sites').addEventListener('click', async () => {
      settings.excludedDomains = $('excluded').value
        .split('\n')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      await persist();
      announce('Liste des domaines exclus enregistrée.');
    });

    $('btn-clear-history').addEventListener('click', () => {
      api.runtime.sendMessage({ type: 'clear-history' }, () => {
        void api.runtime.lastError;
        loadHistory();
      });
    });

    $('btn-reset').addEventListener('click', async () => {
      await storageSet({ [STORAGE_KEY]: null });
      await api.storage.local.remove(STORAGE_KEY);
      await loadSettings();
      render();
      announce('Réglages réinitialisés.');
    });
  }

  /* ------------------------------------------------------------------ */
  /* Champs personnalisés                                                */
  /* ------------------------------------------------------------------ */

  /** Catalogue de modèles, fourni par utils/settings.js. */
  const TEMPLATES = (window.AutoForm && window.AutoForm.Settings && window.AutoForm.Settings.CUSTOM_FIELD_TEMPLATES) || [];

  /** Remplit la liste déroulante des modèles disponibles. */
  function renderTemplateOptions() {
    const sel = $('tpl-select');
    const used = new Set(settings.customFields.map((f) => f.id));
    sel.textContent = '';

    const first = document.createElement('option');
    first.value = '';
    first.textContent = '-- Choisir un modèle --';
    sel.appendChild(first);

    TEMPLATES.forEach((t) => {
      const o = document.createElement('option');
      o.value = t.id;
      o.textContent = t.label + (used.has(t.id) ? ' (déjà ajouté)' : '');
      o.disabled = used.has(t.id);
      sel.appendChild(o);
    });
  }

  /** Construit la carte d'édition d'un champ personnalisé. */
  /**
   * Construit une case de saisie identique à « Prénom » / « Nom », avec un
   * petit bouton de suppression et un accès au réglage avancé (mots-clés).
   */
  function customFieldItem(def, index) {
    const wrap = document.createElement('label');
    wrap.className = 'field cfield';

    /* --- Ligne de titre : libellé + bouton supprimer --- */
    const head = document.createElement('span');
    head.className = 'cflabel';

    const title = document.createElement('span');
    title.className = 'cfname';
    title.textContent = def.label || 'Champ personnalisé';

    const tools = document.createElement('span');
    tools.className = 'cftools';

    // Réglage avancé (mots-clés de détection), replié par défaut.
    const cog = document.createElement('button');
    cog.type = 'button';
    cog.className = 'minibtn';
    cog.textContent = '⚙';
    cog.title = 'Mots-clés de détection';
    cog.setAttribute('aria-label', `Réglages de détection pour ${def.label}`);
    cog.setAttribute('aria-expanded', 'false');

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'minibtn danger';
    del.textContent = '✕';
    del.title = 'Retirer cette case';
    del.setAttribute('aria-label', `Retirer la case ${def.label}`);
    del.addEventListener('click', async () => {
      settings.customFields.splice(index, 1);
      await persist();
      renderCustomFields();
      announce(`${def.label} retiré`);
    });

    tools.append(cog, del);
    head.append(title, tools);

    /* --- Saisie principale : c'est ICI que l'utilisateur tape sa valeur --- */
    const input = document.createElement('input');
    input.type = 'text';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.value = def.value || '';
    input.placeholder = def.placeholder || 'Laisser vide = valeur aléatoire';
    input.setAttribute('aria-label', def.label || 'Champ personnalisé');
    input.addEventListener('change', async () => {
      const v = input.value.trim();
      settings.customFields[index].value = v;
      // Une saisie manuelle est une valeur littérale ; vide = génération auto.
      settings.customFields[index].mode = v === '' ? 'random' : (/\{\{.+\}\}/.test(v) ? 'template' : 'fixed');
      await persist();
      announce(`${def.label} enregistré`);
    });

    /* --- Zone repliable : mots-clés de détection --- */
    const adv = document.createElement('span');
    adv.className = 'cfadv';
    adv.hidden = true;

    const kwLabel = document.createElement('span');
    kwLabel.className = 'cfhint';
    kwLabel.textContent = 'Mots-clés repérés sur les formulaires (séparés par des virgules) :';

    const kw = document.createElement('input');
    kw.type = 'text';
    kw.autocomplete = 'off';
    kw.spellcheck = false;
    kw.value = def.keywords || '';
    kw.placeholder = 'passeport, passport number';
    kw.setAttribute('aria-label', `Mots-clés de détection pour ${def.label}`);
    kw.addEventListener('change', async () => {
      settings.customFields[index].keywords = kw.value;
      await persist();
    });

    const nameLabel = document.createElement('span');
    nameLabel.className = 'cfhint';
    nameLabel.textContent = 'Libellé affiché :';

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.value = def.label || '';
    nameInput.autocomplete = 'off';
    nameInput.setAttribute('aria-label', 'Libellé du champ personnalisé');
    nameInput.addEventListener('change', async () => {
      settings.customFields[index].label = nameInput.value;
      title.textContent = nameInput.value || 'Champ personnalisé';
      input.setAttribute('aria-label', nameInput.value);
      await persist();
    });

    adv.append(nameLabel, nameInput, kwLabel, kw);

    cog.addEventListener('click', () => {
      const open = adv.hidden;
      adv.hidden = !open;
      cog.setAttribute('aria-expanded', String(open));
      if (open) nameInput.focus();
    });

    wrap.append(head, input, adv);
    return wrap;
  }

  function renderCustomFields() {
    const grid = document.getElementById('custom-grid');
    grid.textContent = '';
    settings.customFields.forEach((def, i) => grid.appendChild(customFieldItem(def, i)));
    renderTemplateOptions();
  }

  function bindCustomFields() {
    $('btn-add-tpl').addEventListener('click', async () => {
      const id = $('tpl-select').value;
      if (!id) return;
      const tpl = TEMPLATES.find((t) => t.id === id);
      if (!tpl || settings.customFields.some((f) => f.id === id)) return;
      // La case est ajoutée VIDE : l'utilisateur saisit sa propre valeur,
      // et s'il la laisse vide une valeur cohérente est générée.
      settings.customFields.push({
        id: tpl.id,
        label: tpl.label,
        keywords: tpl.keywords,
        value: '',
        mode: 'random',
        placeholder: tpl.placeholder || 'Laisser vide = valeur aléatoire',
        enabled: true
      });
      await persist();
      renderCustomFields();
      // Le focus va directement dans la case créée : on voit où saisir.
      const inputs = document.querySelectorAll('#custom-grid .cfield > input[type="text"]');
      if (inputs.length) inputs[inputs.length - 1].focus();
      announce(`Case « ${tpl.label} » ajoutée, saisissez sa valeur`);
    });

    $('btn-add-blank').addEventListener('click', async () => {
      settings.customFields.push({
        id: 'custom_' + Date.now().toString(36),
        label: 'Nouvelle case',
        keywords: '',
        value: '',
        mode: 'random',
        enabled: true
      });
      await persist();
      renderCustomFields();
      // Pour une case vierge, on ouvre directement les réglages (libellé + mots-clés).
      const last = document.querySelector('#custom-grid .cfield:last-child');
      if (last) {
        last.querySelector('.minibtn').click();
      }
      announce('Nouvelle case ajoutée : renseignez son libellé et ses mots-clés');
    });
  }


  /** Aperçu simplifié d'une identité (les valeurs réelles sont produites côté page). */
  function buildPreviewIdentity() {
    const sets = {
      FR: { p: ['Jean', 'Marie', 'Sophie'], n: ['Dupont', 'Martin'], v: 'Paris', cp: '75001', tel: '06 12 34 56 78', d: '01/01/1990' },
      US: { p: ['John', 'Mary'], n: ['Smith', 'Johnson'], v: 'New York', cp: '10001', tel: '(212) 555-0134', d: '01/01/1990' },
      GB: { p: ['Oliver', 'Amelia'], n: ['Taylor', 'Brown'], v: 'London', cp: 'SW1A 1AA', tel: '07700 900123', d: '01/01/1990' },
      DE: { p: ['Lukas', 'Anna'], n: ['Müller', 'Schmidt'], v: 'Berlin', cp: '10115', tel: '0151 2345678', d: '01.01.1990' }
    };
    const s = sets[settings.country] || sets.FR;
    const cd = settings.customData || {};
    const first = cd.firstName || s.p[Math.floor(Math.random() * s.p.length)];
    const last = cd.lastName || s.n[Math.floor(Math.random() * s.n.length)];
    const slug = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return {
      prénom: first,
      nom: last,
      email: cd.email || `${slug(first)}.${slug(last)}.${Date.now().toString(36).slice(-4)}@example.com`,
      téléphone: cd.phone || s.tel,
      adresse: cd.address || '12 rue de Paris',
      ville: cd.city || s.v,
      codePostal: cd.postalCode || s.cp,
      dateNaissance: cd.birthDate || s.d,
      société: cd.company || 'Innovatech SARL',
      fonction: cd.jobTitle || 'Développeur'
    };
  }

  /* ------------------------------------------------------------------ */
  /* Initialisation                                                      */
  /* ------------------------------------------------------------------ */

  // Garde d'idempotence : évite tout double-branchement des écouteurs si
  // l'initialisation était déclenchée deux fois.
  let initialised = false;

  async function init() {
    if (initialised) return;
    initialised = true;
    initTabs();
    try {
      const tabs = await new Promise((res) => api.tabs.query({ active: true, currentWindow: true }, res));
      currentTab = tabs && tabs[0];
      if (currentTab && currentTab.url) {
        try { currentDomain = new URL(currentTab.url).hostname.replace(/^www\./, '').toLowerCase(); } catch { currentDomain = ''; }
      }
    } catch { /* popup ouvert hors contexte d'onglet */ }

    await loadSettings();
    render();
    bindInputs();
    bindActions();
    bindCustomFields();
    loadHistory();

    // Les pages internes (chrome://, about:) n'acceptent pas de content script.
    if (currentTab && /^(chrome|edge|about|moz-extension|chrome-extension):/i.test(currentTab.url || '')) {
      ['btn-run', 'btn-preview', 'btn-stop'].forEach((id) => ($(id).disabled = true));
      $('results').textContent = 'AutoForm ne peut pas agir sur les pages internes du navigateur.';
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
