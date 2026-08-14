/**
 * button-detector.js — Identification et classement des boutons d'action.
 *
 * On ne clique jamais « au hasard » : chaque candidat reçoit un score et seul
 * le meilleur, au-dessus d'un seuil, est actionné — et uniquement après que
 * tous les champs obligatoires ont été remplis.
 */
(function (global) {
  'use strict';

  const AutoForm = (global.AutoForm = global.AutoForm || {});
  if (AutoForm.ButtonDetector) return;

  const Log = AutoForm.Logger;

  /**
   * Catégories de boutons, avec leur poids.
   * Un poids élevé = bouton faisant progresser le formulaire.
   */
  const CATEGORIES = [
    { name: 'next',     score: 100, re: /^(suivant|next|continuer|continue|étape suivante|etape suivante|weiter|siguiente|avanti|poursuivre|passer à l|proceed)/i },
    { name: 'submit',   score: 95,  re: /^(valider|submit|envoyer|send|soumettre|confirmer|confirm|terminer|finish|finaliser|complete|enregistrer|save|absenden|enviar)/i },
    { name: 'signup',   score: 90,  re: /^(s'?inscrire|inscription|sign\s?up|register|créer (mon |un )?compte|creer (mon |un )?compte|create account|rejoindre|commencer)/i },
    { name: 'login',    score: 85,  re: /^(se connecter|connexion|log\s?in|sign\s?in|identifiez|anmelden|entrar|accéder|acceder)/i },
    { name: 'order',    score: 80,  re: /^(commander|payer|checkout|passer (la )?commande|place order|acheter|buy)/i },
    { name: 'accept',   score: 60,  re: /^(accepter|j'accepte|tout accepter|accept|ok|d'accord|compris|got it|allow)/i },
    { name: 'search',   score: 20,  re: /^(rechercher|search|filtrer|filter)/i }
  ];

  /** Boutons à ne JAMAIS cliquer automatiquement. */
  const NEGATIVE_RE = /(annuler|cancel|retour|back|précédent|precedent|previous|supprimer|delete|effacer|clear|reset|réinitialiser|reinitialiser|fermer|close|abandonner|quitter|logout|déconnexion|deconnexion|refuser|reject|décliner|decliner|non merci|skip|passer cette étape|désabonner|desabonner|delete account|supprimer mon compte)/i;

  /** Actions destructrices ou payantes nécessitant une vigilance accrue. */
  const RISKY_RE = /(payer|pay now|acheter|buy now|commander|purchase|débiter|souscrire|subscribe|confirmer le paiement|supprimer)/i;

  const CLICKABLE_SELECTOR = [
    'button',
    'input[type="submit"]',
    'input[type="button"]',
    'input[type="image"]',
    '[role="button"]',
    'a.btn, a.button, a[class*="btn"]',
    '[class*="submit"]',
    '[data-action="submit"]'
  ].join(', ');

  /** Texte accessible d'un bouton (contenu, aria-label, value, title). */
  function buttonText(el) {
    const parts = [
      el.getAttribute('aria-label'),
      el.value,
      el.textContent,
      el.getAttribute('title'),
      el.getAttribute('name'),
      el.getAttribute('data-testid')
    ];
    // Icône seule : on récupère le texte du <img alt> / <svg><title>.
    const img = el.querySelector && el.querySelector('img[alt], svg title');
    if (img) parts.push(img.getAttribute ? img.getAttribute('alt') || img.textContent : '');
    return parts
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Un bouton est-il actionnable (visible, actif, non masqué) ? */
  function isActionable(el) {
    if (!el || !el.isConnected) return false;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
    if ((el.getAttribute('class') || '').match(/\b(disabled|is-disabled|btn-disabled)\b/i)) return false;
    if (!AutoForm.FormDetector.isVisible(el)) return false;
    return true;
  }

  /** Score d'un candidat : catégorie + bonus contextuels. */
  function scoreButton(el, context) {
    const raw = buttonText(el);
    const text = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    if (!text && !el.querySelector('svg, img')) return null;

    if (NEGATIVE_RE.test(raw)) {
      return { el, text: raw, category: 'negative', score: -1000, risky: false };
    }

    let best = null;
    for (const cat of CATEGORIES) {
      // On teste le texte brut et la version sans accents, en début de chaîne
      // puis en sous-chaîne (les boutons contiennent souvent une icône + libellé).
      if (cat.re.test(raw) || cat.re.test(text) || new RegExp(cat.re.source.replace(/^\^/, ''), 'i').test(text)) {
        if (!best || cat.score > best.score) best = cat;
      }
    }

    let score = best ? best.score : 0;
    const category = best ? best.name : 'unknown';

    // Bonus : type=submit dans le formulaire ciblé.
    const type = (el.getAttribute('type') || '').toLowerCase();
    if (type === 'submit') score += 25;
    if (context && context.form && el.form === context.form) score += 20;
    if (context && context.scope && context.scope.contains && context.scope.contains(el)) score += 15;

    // Bonus visuel : bouton « primaire ».
    const cls = el.getAttribute('class') || '';
    if (/\b(btn-primary|primary|cta|is-primary|main-action|submit)\b/i.test(cls)) score += 10;

    // Malus : bouton hors du formulaire courant (barre de navigation, footer…).
    if (el.closest('header, nav, footer, [role="navigation"], [role="banner"]')) score -= 40;
    // Malus : bandeau cookies (à ne traiter que si rien d'autre n'est disponible).
    if (el.closest('[id*="cookie" i], [class*="cookie" i], [id*="consent" i], [class*="consent" i]')) score -= 25;

    // Malus : bouton sans aucun libellé reconnu.
    if (category === 'unknown') score -= 30;

    return { el, text: raw.slice(0, 60), category, score, risky: RISKY_RE.test(raw) };
  }

  /** Collecte des candidats en traversant le shadow DOM. */
  function collect(root, out, depth) {
    if (!root || depth > 12) return out;
    try {
      Array.from(root.querySelectorAll(CLICKABLE_SELECTOR)).forEach((n) => {
        if (!out.includes(n)) out.push(n);
      });
      Array.from(root.querySelectorAll('*')).forEach((el) => {
        if (el.shadowRoot) collect(el.shadowRoot, out, depth + 1);
      });
    } catch { /* ignoré */ }
    return out;
  }

  AutoForm.ButtonDetector = {
    CATEGORIES,
    NEGATIVE_RE,
    buttonText,
    isActionable,

    /**
     * Retourne tous les candidats triés par score décroissant.
     * @param {object} context - { scope, form, allowRisky }
     */
    findCandidates(context) {
      const ctx = context || {};
      const doc = (ctx.scope && ctx.scope.ownerDocument) || document;
      const scope = ctx.scope || AutoForm.FormDetector.getActiveScope(doc);

      // On cherche dans la portée active, puis dans tout le document si vide
      // (certains wizards placent le bouton hors de la modale).
      let els = collect(scope, [], 0);
      if (!els.length && scope !== doc) els = collect(doc, [], 0);

      return els
        .filter(isActionable)
        .map((el) => scoreButton(el, { scope, form: ctx.form }))
        .filter(Boolean)
        .filter((c) => c.score > 0)
        .sort((a, b) => b.score - a.score);
    },

    /**
     * Meilleur bouton à cliquer, ou null si aucun candidat n'est assez sûr.
     */
    findBest(context) {
      const ctx = context || {};
      const candidates = this.findCandidates(ctx);
      if (!candidates.length) return null;

      const best = candidates[0];
      const MIN_SCORE = 50;
      if (best.score < MIN_SCORE) {
        Log.debug('Aucun bouton suffisamment fiable (meilleur score :', best.score, ')');
        return null;
      }
      // Une action risquée (paiement) exige une confirmation explicite.
      if (best.risky && !ctx.allowRisky) {
        Log.warn('Bouton à risque ignoré :', best.text);
        return null;
      }
      return best;
    },

    /**
     * Clique de manière réaliste (pointer + mouse + click natif).
     * @returns {Promise<boolean>}
     */
    async click(el) {
      if (!isActionable(el)) return false;
      try {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } catch { /* ignoré */ }

      const rect = el.getBoundingClientRect();
      const opts = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: global,
        clientX: Math.round(rect.left + rect.width / 2),
        clientY: Math.round(rect.top + rect.height / 2),
        button: 0
      };
      try {
        el.dispatchEvent(new PointerEvent('pointerdown', opts));
        el.dispatchEvent(new MouseEvent('mousedown', opts));
        try { el.focus(); } catch { /* ignoré */ }
        el.dispatchEvent(new PointerEvent('pointerup', opts));
        el.dispatchEvent(new MouseEvent('mouseup', opts));
        el.dispatchEvent(new MouseEvent('click', opts));
      } catch {
        // Repli : clic natif direct.
        try { el.click(); } catch { return false; }
      }
      Log.info('Clic effectué sur', buttonText(el).slice(0, 60));
      return true;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
