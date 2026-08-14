/**
 * overlay.js — Interface visuelle injectée dans la page (bannière + surbrillance).
 *
 * Accessibilité :
 *  - la bannière est un `role="status"` avec `aria-live="polite"` afin d'être
 *    annoncée par les lecteurs d'écran sans voler le focus ;
 *  - le bouton « Arrêter » est réellement focusable et activable au clavier ;
 *  - les animations respectent `prefers-reduced-motion` (voir content.css).
 *
 * Isolation : tout est rendu dans un Shadow DOM fermé au style de la page.
 */
(function (global) {
  'use strict';

  const AutoForm = (global.AutoForm = global.AutoForm || {});
  if (AutoForm.Overlay) return;

  let host = null;
  let root = null;
  let els = {};
  let onStop = null;
  let hideTimer = null;

  const CSS = `
    :host { all: initial; }
    .panel {
      position: fixed; z-index: 2147483646; right: 16px; bottom: 16px;
      width: 320px; max-width: calc(100vw - 32px);
      font: 13px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      color: #0f172a; background: #ffffff;
      border: 1px solid #cbd5e1; border-left: 4px solid #2563eb;
      border-radius: 10px; box-shadow: 0 10px 30px rgba(15,23,42,.18);
      padding: 12px 14px; box-sizing: border-box;
    }
    .panel[hidden] { display: none; }
    .row { display: flex; align-items: center; gap: 8px; }
    .title { font-weight: 600; font-size: 13px; flex: 1; }
    .badge { font-size: 11px; padding: 1px 6px; border-radius: 999px; background: #eff6ff; color: #1d4ed8; }
    .msg { margin: 8px 0 0; color: #334155; }
    .bar { height: 6px; background: #e2e8f0; border-radius: 999px; overflow: hidden; margin-top: 10px; }
    .bar > i { display: block; height: 100%; width: 0%; background: #2563eb; transition: width .2s ease; }
    .actions { display: flex; gap: 8px; margin-top: 10px; }
    button {
      font: inherit; padding: 6px 10px; border-radius: 6px; cursor: pointer;
      border: 1px solid #cbd5e1; background: #f8fafc; color: #0f172a;
    }
    button.stop { border-color: #fecaca; background: #fef2f2; color: #b91c1c; }
    button.primary { border-color: #2563eb; background: #2563eb; color: #fff; }
    button:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px; }
    .panel.ok { border-left-color: #16a34a; }
    .panel.warn { border-left-color: #d97706; }
    .panel.err { border-left-color: #dc2626; }
    @media (prefers-reduced-motion: reduce) { .bar > i { transition: none; } }
    @media (prefers-color-scheme: dark) {
      .panel { background:#0f172a; color:#e2e8f0; border-color:#1e293b; }
      .msg { color:#cbd5e1; } .bar { background:#1e293b; }
      button { background:#1e293b; color:#e2e8f0; border-color:#334155; }
    }
  `;

  function ensure() {
    if (host && host.isConnected) return;
    host = document.createElement('div');
    host.setAttribute('data-autoform-overlay', '');
    // Le hôte lui-même est invisible pour l'AT : le contenu porte les rôles.
    host.style.cssText = 'all:initial;position:fixed;z-index:2147483646;';
    root = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = CSS;

    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.setAttribute('role', 'status');
    panel.setAttribute('aria-live', 'polite');
    panel.setAttribute('aria-label', 'AutoForm — état du remplissage automatique');

    panel.innerHTML = `
      <div class="row">
        <span class="title">AutoForm</span>
        <span class="badge" data-el="step">prêt</span>
      </div>
      <p class="msg" data-el="msg">En attente…</p>
      <div class="bar"><i data-el="bar"></i></div>
      <div class="actions">
        <button type="button" class="primary" data-el="confirm" hidden>Lancer</button>
        <button type="button" class="stop" data-el="stop">Arrêter (Échap)</button>
      </div>
    `;
    root.append(style, panel);
    (document.body || document.documentElement).appendChild(host);

    els = {
      panel,
      step: panel.querySelector('[data-el="step"]'),
      msg: panel.querySelector('[data-el="msg"]'),
      bar: panel.querySelector('[data-el="bar"]'),
      stop: panel.querySelector('[data-el="stop"]'),
      confirm: panel.querySelector('[data-el="confirm"]')
    };

    els.stop.addEventListener('click', () => {
      if (onStop) onStop();
    });
  }

  /** Surbrillance temporaire d'un champ en cours de remplissage. */
  function highlight(el) {
    try {
      const prev = el.style.outline;
      el.style.outline = '2px solid #2563eb';
      el.style.outlineOffset = '1px';
      setTimeout(() => {
        el.style.outline = prev || '';
        el.style.outlineOffset = '';
      }, 900);
    } catch { /* ignoré */ }
  }

  AutoForm.Overlay = {
    highlight,

    /** Affiche/actualise la bannière. */
    show(message, opts) {
      const o = opts || {};
      ensure();
      clearTimeout(hideTimer);
      els.panel.hidden = false;
      els.panel.className = 'panel' + (o.tone ? ' ' + o.tone : '');
      els.msg.textContent = message;
      if (o.step !== undefined) els.step.textContent = o.step;
      if (o.progress !== undefined) els.bar.style.width = Math.max(0, Math.min(100, o.progress)) + '%';
      if (o.onStop !== undefined) onStop = o.onStop;
      els.stop.hidden = !!o.hideStop;
      if (o.autoHide) hideTimer = setTimeout(() => this.hide(), o.autoHide);
    },

    /**
     * Demande une confirmation avant action (mode manuel / notification préalable).
     * @returns {Promise<boolean>} true si l'utilisateur accepte
     */
    confirm(message, opts) {
      const o = opts || {};
      ensure();
      clearTimeout(hideTimer);
      els.panel.hidden = false;
      els.panel.className = 'panel warn';
      els.msg.textContent = message;
      els.step.textContent = o.step || 'confirmation';
      els.confirm.hidden = false;
      els.confirm.textContent = o.confirmLabel || 'Lancer';
      els.stop.hidden = false;

      return new Promise((resolve) => {
        const accept = () => { cleanup(); resolve(true); };
        const refuse = () => { cleanup(); resolve(false); };
        function cleanup() {
          els.confirm.removeEventListener('click', accept);
          els.stop.removeEventListener('click', refuse);
          els.confirm.hidden = true;
        }
        els.confirm.addEventListener('click', accept);
        els.stop.addEventListener('click', refuse);
        // Le focus est déplacé sur le bouton d'action : navigation clavier possible.
        try { els.confirm.focus(); } catch { /* ignoré */ }
        if (o.timeout) setTimeout(() => { cleanup(); resolve(!!o.defaultAccept); }, o.timeout);
      });
    },

    hide() {
      if (els.panel) els.panel.hidden = true;
    },

    destroy() {
      if (host && host.isConnected) host.remove();
      host = null; root = null; els = {};
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
