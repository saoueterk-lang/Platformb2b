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
    security: {
      skipPasswordFields: true,
      skipPaymentFields: true,
      skipCaptcha: true,
      skipHiddenFields: true,
      skipReadonlyDisabled: true,
      skipFileInputs: true,
      blockedNamePatterns: [
        'card', 'carte', 'cb', 'cvv', 'cvc', 'iban', 'bic', 'rib',
        'ssn', 'securite-sociale', 'passport', 'passeport',
        'otp', '2fa', 'mfa', 'code-secret', 'pin'
      ]
    }
  };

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
