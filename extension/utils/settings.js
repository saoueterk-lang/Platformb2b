/**
 * settings.js — Chargement, fusion et persistance des paramètres.
 *
 * Compatible Chrome / Edge (`chrome.*`) et Firefox (`browser.*`).
 * Les réglages sont stockés dans `storage.local` sous la clé `settings`.
 */
(function (global) {
  'use strict';

  const AutoForm = (global.AutoForm = global.AutoForm || {});
  if (AutoForm.Settings) return;

  // Abstraction cross-browser : Firefox expose `browser`, Chrome/Edge `chrome`.
  const api = global.browser && global.browser.runtime ? global.browser : global.chrome;

  const STORAGE_KEY = 'settings';

  /** Valeurs par défaut — miroir de config/settings.json (embarqué pour éviter un fetch). */
  const DEFAULTS = {
    enabled: true,
    mode: 'manual', // 'auto' | 'manual'
    autoRunOnLoad: false,
    requiredOnly: true,
    clickButtons: true,
    multiStep: true,
    maxSteps: 10,
    fillIframes: true,
    handleModals: true,
    notifyBeforeAction: true,
    highlightFields: true,
    logLevel: 'info',
    delays: {
      betweenFields: 120,
      beforeClick: 800,
      afterClick: 1500,
      mutationSettle: 700,
      maxWaitForStep: 12000
    },
    locale: 'fr-FR',
    country: 'FR',
    excludedDomains: [
      'bank',
      'paypal.com',
      'stripe.com',
      'accounts.google.com',
      'login.microsoftonline.com'
    ],
    siteOverrides: {}, // { "exemple.com": { enabled: false, mode: "auto" } }
    customData: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      postalCode: '',
      country: '',
      birthDate: '',
      company: '',
      jobTitle: '',
      website: '',
      username: ''
    },
    /**
     * Champs personnalisés ajoutés par l'utilisateur.
     * Chaque entrée : {
     *   id       : identifiant unique,
     *   label    : libellé affiché,
     *   keywords : mots-clés de détection (chaîne séparée par des virgules,
     *              ou /expression réguliere/),
     *   value    : valeur ou gabarit ({{digits:6}}, {{motherFirstName}}…),
     *   mode     : 'template' | 'fixed' | 'random',
     *   enabled  : booléen
     * }
     */
    customFields: [],

    security: {
      skipPasswordFields: true,
      skipPaymentFields: true,
      // Passeport, CNI, permis : bloqués par défaut, activables ici.
      allowIdentityDocuments: false,
      skipCaptcha: true,
      skipHiddenFields: true,
      skipReadonlyDisabled: true,
      skipFileInputs: true,
      blockedNamePatterns: [
        'cvv', 'cvc', 'iban', 'bic', 'rib',
        'otp', '2fa', 'mfa', 'code-secret'
      ]
    }
  };

  /**
   * Catalogue de champs personnalisés prêts à l'emploi, proposés dans le popup.
   * L'utilisateur peut les ajouter en un clic puis les modifier.
   */
  const CUSTOM_FIELD_TEMPLATES = [
    {
      id: 'passportNumber',
      placeholder: 'Ex. 19AB45678C — vide = généré',
      label: 'Numéro de passeport',
      keywords: 'passeport, passport, n° passeport, passport number',
      value: '{{passportNumber}}',
      mode: 'template',
      note: 'Lève le blocage « document d’identité » pour ce champ.'
    },
    {
      id: 'idCardNumber',
      placeholder: 'Ex. 123456789012 — vide = généré',
      label: 'Numéro de carte d’identité (CNI)',
      keywords: "carte d'identite, cni, id card, national id, numero identite",
      value: '{{idCardNumber}}',
      mode: 'template'
    },
    {
      id: 'drivingLicense',
      placeholder: 'Ex. 123456789012 — vide = généré',
      label: 'Numéro de permis de conduire',
      keywords: 'permis de conduire, driving licence, driver license',
      value: '{{drivingLicense}}',
      mode: 'template'
    },
    {
      id: 'motherFirstName',
      placeholder: 'Ex. Marie — vide = généré',
      label: 'Prénom de la mère',
      keywords: 'prenom de la mere, prenom mere, mother first name, prenom maman',
      value: '{{motherFirstName}}',
      mode: 'template'
    },
    {
      id: 'motherMaidenName',
      placeholder: 'Ex. Moreau — vide = généré',
      label: 'Nom de jeune fille de la mère',
      keywords: 'nom de jeune fille, maiden name, nom de naissance de la mere',
      value: '{{motherMaidenName}}',
      mode: 'template'
    },
    {
      id: 'motherLastName',
      placeholder: 'Ex. Dupont — vide = généré',
      label: 'Nom de la mère',
      keywords: 'nom de la mere, nom mere, mother last name, mother name',
      value: '{{motherLastName}}',
      mode: 'template'
    },
    {
      id: 'fatherFirstName',
      placeholder: 'Ex. Jean — vide = généré',
      label: 'Prénom du père',
      keywords: 'prenom du pere, prenom pere, father first name, prenom papa',
      value: '{{fatherFirstName}}',
      mode: 'template'
    },
    {
      id: 'fatherLastName',
      placeholder: 'Ex. Dupont — vide = généré',
      label: 'Nom du père',
      keywords: 'nom du pere, nom pere, father last name, father name',
      value: '{{fatherLastName}}',
      mode: 'template'
    },
    {
      id: 'birthPlace',
      placeholder: 'Ex. Lyon — vide = généré',
      label: 'Lieu de naissance',
      keywords: 'lieu de naissance, place of birth, ville de naissance, geburtsort',
      value: '{{birthPlace}}',
      mode: 'template'
    },
    {
      id: 'nationality',
      placeholder: 'Ex. Française — vide = généré',
      label: 'Nationalité',
      keywords: 'nationalite, nationality, citizenship',
      value: '{{nationality}}',
      mode: 'template'
    },
    {
      id: 'maritalStatus',
      placeholder: 'Ex. Célibataire — vide = généré',
      label: 'Situation de famille',
      keywords: 'situation de famille, etat civil, marital status',
      value: '{{maritalStatus}}',
      mode: 'template'
    },
    {
      id: 'emergencyContact',
      placeholder: 'Ex. Claire Petit — vide = généré',
      label: 'Personne à prévenir',
      keywords: "contact d'urgence, emergency contact, personne a prevenir",
      value: '{{emergencyContact}}',
      mode: 'template'
    },
    {
      id: 'socialSecurity',
      placeholder: 'Ex. REF-12345678 — vide = généré',
      label: 'Numéro de dossier / matricule',
      keywords: 'numero de dossier, matricule, reference dossier, file number',
      value: 'REF-{{digits:8}}',
      mode: 'template'
    }
  ];

  /** Fusion profonde non destructive (les objets sont fusionnés, les tableaux remplacés). */
  function deepMerge(base, override) {
    if (!override || typeof override !== 'object') return clone(base);
    const out = clone(base);
    for (const [k, v] of Object.entries(override)) {
      if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
        out[k] = deepMerge(out[k], v);
      } else if (v !== undefined) {
        out[k] = clone(v);
      }
    }
    return out;
  }

  function clone(v) {
    return v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
  }

  function storageGet(key) {
    return new Promise((resolve) => {
      try {
        const res = api.storage.local.get(key, (data) => resolve(data || {}));
        if (res && typeof res.then === 'function') res.then(resolve).catch(() => resolve({}));
      } catch {
        resolve({});
      }
    });
  }

  function storageSet(obj) {
    return new Promise((resolve) => {
      try {
        const res = api.storage.local.set(obj, () => resolve(true));
        if (res && typeof res.then === 'function') res.then(() => resolve(true)).catch(() => resolve(false));
      } catch {
        resolve(false);
      }
    });
  }

  /** Extrait le domaine « nu » (sans www.) d'une URL ou du document courant. */
  function getDomain(url) {
    try {
      const u = new URL(url || global.location.href);
      return u.hostname.replace(/^www\./i, '').toLowerCase();
    } catch {
      return '';
    }
  }

  AutoForm.Settings = {
    DEFAULTS,
    CUSTOM_FIELD_TEMPLATES,
    STORAGE_KEY,
    api,
    deepMerge,
    getDomain,

    /** Charge les réglages fusionnés avec les valeurs par défaut. */
    async load() {
      const data = await storageGet(STORAGE_KEY);
      return deepMerge(DEFAULTS, data[STORAGE_KEY]);
    },

    /** Enregistre un patch partiel et retourne l'état complet résultant. */
    async save(patch) {
      const current = await this.load();
      const next = deepMerge(current, patch);
      await storageSet({ [STORAGE_KEY]: next });
      return next;
    },

    /** Réinitialise complètement les réglages. */
    async reset() {
      await storageSet({ [STORAGE_KEY]: clone(DEFAULTS) });
      return clone(DEFAULTS);
    },

    /**
     * Réglages effectifs pour un domaine donné :
     * réglages globaux + surcharge éventuelle du site.
     */
    resolveForDomain(settings, domain) {
      const override = settings.siteOverrides && settings.siteOverrides[domain];
      const merged = override ? deepMerge(settings, override) : clone(settings);
      merged.__domain = domain;
      merged.__excluded = this.isExcluded(settings, domain);
      return merged;
    },

    /** Un domaine est exclu s'il correspond (sous-chaîne ou suffixe) à la liste noire. */
    isExcluded(settings, domain) {
      const d = (domain || '').toLowerCase();
      if (!d) return false;
      return (settings.excludedDomains || []).some((pattern) => {
        const p = String(pattern).trim().toLowerCase();
        if (!p) return false;
        return d === p || d.endsWith('.' + p) || d.includes(p);
      });
    },

    /** L'extension doit-elle agir sur ce domaine ? */
    isActiveOn(settings, domain) {
      if (this.isExcluded(settings, domain)) return false;
      const eff = this.resolveForDomain(settings, domain);
      return eff.enabled !== false;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
