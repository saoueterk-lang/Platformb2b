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
  function customFieldItem(def, index) {
    const li = document.createElement('li');
    li.className = 'cfitem';

    /* --- En-tête : activation, titre, suppression --- */
    const head = document.createElement('div');
    head.className = 'cfhead';

    const toggle = document.createElement('input');
    toggle.type = 'checkbox';
    toggle.checked = def.enabled !== false;
    toggle.id = 'cf-on-' + index;
    toggle.addEventListener('change', async () => {
      settings.customFields[index].enabled = toggle.checked;
      await persist();
      announce(`${def.label} ${toggle.checked ? 'activé' : 'désactivé'}`);
    });

    const lblFor = document.createElement('label');
    lblFor.className = 'sr-only';
    lblFor.setAttribute('for', toggle.id);
    lblFor.textContent = `Activer le champ ${def.label}`;

    const title = document.createElement('span');
    title.className = 'cftitle';
    title.textContent = def.label || '(sans libellé)';

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'iconbtn';
    del.textContent = '✕';
    del.title = 'Supprimer ce champ';
    del.setAttribute('aria-label', `Supprimer le champ ${def.label}`);
    del.addEventListener('click', async () => {
      settings.customFields.splice(index, 1);
      await persist();
      renderCustomFields();
      announce(`${def.label} supprimé`);
    });

    head.append(toggle, lblFor, title, del);

    /* --- Corps : libellé, mots-clés, valeur, mode --- */
    const body = document.createElement('div');
    body.className = 'cfbody';

    const mk = (labelText, value, key, placeholder) => {
      const wrap = document.createElement('label');
      wrap.className = 'field';
      const sp = document.createElement('span');
      sp.textContent = labelText;
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.value = value || '';
      inp.placeholder = placeholder || '';
      inp.autocomplete = 'off';
      inp.spellcheck = false;
      inp.addEventListener('change', async () => {
        settings.customFields[index][key] = inp.value;
        if (key === 'label') title.textContent = inp.value || '(sans libellé)';
        await persist();
      });
      wrap.append(sp, inp);
      return wrap;
    };

    body.appendChild(mk('Libellé', def.label, 'label', 'Ex. Numéro de passeport'));
    body.appendChild(mk('Mots-clés de détection (séparés par des virgules)', def.keywords, 'keywords', 'passeport, passport number'));

    const row = document.createElement('div');
    row.className = 'cfrow';
    row.appendChild(mk('Valeur', def.value, 'value', '{{digits:8}}'));

    const modeWrap = document.createElement('label');
    modeWrap.className = 'field';
    const modeSp = document.createElement('span');
    modeSp.textContent = 'Mode';
    const modeSel = document.createElement('select');
    [
      ['template', 'Gabarit'],
      ['fixed', 'Fixe'],
      ['random', 'Aléatoire']
    ].forEach(([v, t]) => {
      const o = document.createElement('option');
      o.value = v; o.textContent = t;
      if ((def.mode || 'template') === v) o.selected = true;
      modeSel.appendChild(o);
    });
    modeSel.addEventListener('change', async () => {
      settings.customFields[index].mode = modeSel.value;
      await persist();
    });
    modeWrap.append(modeSp, modeSel);
    row.appendChild(modeWrap);
    body.appendChild(row);

    if (def.note) {
      const note = document.createElement('p');
      note.className = 'cfnote';
      note.textContent = 'ℹ ' + def.note;
      body.appendChild(note);
    }

    li.append(head, body);
    return li;
  }

  function renderCustomFields() {
    const list = $('custom-list');
    list.textContent = '';
    settings.customFields.forEach((def, i) => list.appendChild(customFieldItem(def, i)));
    renderTemplateOptions();
  }

  function bindCustomFields() {
    $('btn-add-tpl').addEventListener('click', async () => {
      const id = $('tpl-select').value;
      if (!id) return;
      const tpl = TEMPLATES.find((t) => t.id === id);
      if (!tpl || settings.customFields.some((f) => f.id === id)) return;
      settings.customFields.push(Object.assign({ enabled: true }, tpl));
      await persist();
      renderCustomFields();
      announce(`${tpl.label} ajouté aux champs personnalisés`);
    });

    $('btn-add-blank').addEventListener('click', async () => {
      settings.customFields.push({
        id: 'custom_' + Date.now().toString(36),
        label: 'Nouveau champ',
        keywords: '',
        value: '',
        mode: 'template',
        enabled: true
      });
      await persist();
      renderCustomFields();
      // Le focus part sur le libellé du champ fraîchement créé.
      const inputs = $('custom-list').querySelectorAll('.cfitem:last-child input[type="text"]');
      if (inputs.length) inputs[0].focus();
      announce('Champ personnalisé vide ajouté');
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
