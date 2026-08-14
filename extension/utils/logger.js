/**
 * logger.js — Journalisation centralisée + espace de noms global de l'extension.
 *
 * Les content scripts MV3 déclarés dans le manifeste ne sont pas des modules ES :
 * on expose donc un unique objet global `window.AutoForm` partagé par tous les
 * fichiers `utils/*.js`, ce qui évite de polluer la page hôte.
 */
(function (global) {
  'use strict';

  // Espace de noms unique (idempotent : le script peut être ré-injecté).
  const AutoForm = (global.AutoForm = global.AutoForm || {});
  if (AutoForm.Logger) return;

  const PREFIX = '%c[AutoForm]';
  const STYLE = 'background:#2563eb;color:#fff;padding:1px 4px;border-radius:3px';

  /** Niveau courant : 'silent' | 'error' | 'warn' | 'info' | 'debug' */
  let level = 'info';
  const ORDER = { silent: 0, error: 1, warn: 2, info: 3, debug: 4 };

  /** Historique circulaire des évènements, consultable depuis le popup. */
  const history = [];
  const HISTORY_MAX = 200;

  function push(kind, args) {
    history.push({ t: Date.now(), kind, msg: args.map(stringify).join(' ') });
    if (history.length > HISTORY_MAX) history.shift();
  }

  function stringify(v) {
    if (typeof v === 'string') return v;
    try {
      return JSON.stringify(v);
    } catch {
      return String(v);
    }
  }

  function emit(kind, consoleFn, args) {
    push(kind, args);
    if (ORDER[level] >= ORDER[kind === 'log' ? 'info' : kind]) {
      // eslint-disable-next-line no-console
      consoleFn(PREFIX, STYLE, ...args);
    }
  }

  AutoForm.Logger = {
    setLevel(l) {
      if (l in ORDER) level = l;
    },
    debug: (...a) => emit('debug', console.debug.bind(console), a),
    info: (...a) => emit('info', console.info.bind(console), a),
    warn: (...a) => emit('warn', console.warn.bind(console), a),
    error: (...a) => emit('error', console.error.bind(console), a),
    /** Retourne une copie de l'historique (pour le rapport de session). */
    getHistory: () => history.slice(),
    clear: () => history.splice(0, history.length)
  };
})(typeof window !== 'undefined' ? window : globalThis);
