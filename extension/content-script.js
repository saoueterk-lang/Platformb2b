/**
 * content-script.js — Orchestrateur exécuté dans chaque page (et chaque iframe).
 *
 * Cycle de vie d'une session :
 *   1. Vérification des réglages (activation, exclusion de domaine).
 *   2. Notification / confirmation utilisateur si demandé.
 *   3. Scan → filtrage → remplissage des champs.
 *   4. Détection du bouton d'action → clic (si tous les obligatoires sont remplis).
 *   5. Attente de la nouvelle étape (MutationObserver + URL watcher) → boucle.
 *   6. Arrêt sur message de confirmation, absence de champs, ou limite d'étapes.
 */
(function (global) {
  'use strict';

  const AutoForm = global.AutoForm;
  if (!AutoForm || AutoForm.__contentLoaded) return;
  AutoForm.__contentLoaded = true;

  const { Logger: Log, Settings, FormDetector, FormFiller, ButtonDetector, DataGenerator, Overlay } = AutoForm;
  const api = Settings.api;
  const IS_TOP = global.top === global.self;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ------------------------------------------------------------------ */
  /* État de session                                                     */
  /* ------------------------------------------------------------------ */

  const session = {
    running: false,
    aborted: false,
    step: 0,
    startedAt: 0,
    settings: null,
    report: { steps: [], filled: 0, skipped: 0, failed: 0, clicks: 0 }
  };

  const isAborted = () => session.aborted;

  /** Interruption utilisateur (bouton « Arrêter » ou touche Échap). */
  function abort(reason) {
    if (!session.running) return;
    session.aborted = true;
    Log.warn('Interruption :', reason || 'demande utilisateur');
    Overlay.show('Processus interrompu.', { tone: 'warn', step: 'arrêté', autoHide: 4000 });
    notifyBackground('session-aborted', { reason });
  }

  // Échap = arrêt d'urgence, toujours disponible pendant une session.
  global.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && session.running) abort('touche Échap');
    },
    true
  );

  /* ------------------------------------------------------------------ */
  /* Communication avec le service worker                                */
  /* ------------------------------------------------------------------ */

  function notifyBackground(type, payload) {
    try {
      api.runtime.sendMessage({ type, payload, url: location.href, frame: IS_TOP ? 'top' : 'iframe' });
    } catch { /* le SW peut être endormi : sans conséquence */ }
  }

  /* ------------------------------------------------------------------ */
  /* Attente d'une nouvelle étape (SPA / AJAX)                           */
  /* ------------------------------------------------------------------ */

  /**
   * Attend que le DOM se stabilise après un clic : on considère l'étape prête
   * quand plus aucune mutation n'a lieu pendant `settle` ms, ou quand l'URL change.
   * @returns {Promise<{changed:boolean, reason:string}>}
   */
  function waitForNextStep(settings, signatureBefore) {
    const d = settings.delays || {};
    const settle = d.mutationSettle || 700;
    const maxWait = d.maxWaitForStep || 12000;

    return new Promise((resolve) => {
      const startUrl = location.href;
      let settleTimer = null;
      let done = false;

      const finish = (reason) => {
        if (done) return;
        done = true;
        clearTimeout(settleTimer);
        clearTimeout(hardTimer);
        observer.disconnect();
        global.removeEventListener('popstate', onNav);
        global.removeEventListener('hashchange', onNav);
        const changed = location.href !== startUrl || domSignature() !== signatureBefore;
        resolve({ changed, reason });
      };

      const armSettle = () => {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => finish('dom-stable'), settle);
      };

      const observer = new MutationObserver(() => {
        if (isAborted()) return finish('aborted');
        armSettle();
      });
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'disabled']
      });

      const onNav = () => finish('navigation');
      global.addEventListener('popstate', onNav);
      global.addEventListener('hashchange', onNav);

      const hardTimer = setTimeout(() => finish('timeout'), maxWait);
      armSettle();
    });
  }

  /** Empreinte grossière du formulaire courant : permet de détecter un changement d'étape. */
  function domSignature() {
    const { fields } = FormDetector.scan(session.settings || Settings.DEFAULTS);
    return fields
      .filter((f) => f.visible)
      .map((f) => `${f.tag}:${f.inputType}:${f.name}:${f.semantic}`)
      .join('|')
      .slice(0, 4000);
  }

  /** Détecte un message de fin de parcours (confirmation, remerciement). */
  function detectCompletion() {
    const SUCCESS_RE = /(merci|thank you|thanks|confirmation|confirmé|confirmée|votre (demande|commande|inscription|message)|successfully|succès|succes|enregistré|bien re[çc]u|nous vous recontacterons|order (confirmed|placed))/i;
    const candidates = document.querySelectorAll(
      '[role="status"], [role="alert"], .alert-success, .success, .confirmation, .thank-you, .thankyou, h1, h2, h3, p'
    );
    for (const el of candidates) {
      if (el.closest('[data-autoform-overlay]')) continue;
      if (!FormDetector.isVisible(el)) continue;
      const t = (el.textContent || '').trim();
      if (t.length > 4 && t.length < 400 && SUCCESS_RE.test(t)) {
        return t.replace(/\s+/g, ' ').slice(0, 160);
      }
    }
    return null;
  }

  /** La page contient-elle un CAPTCHA bloquant ? */
  function detectCaptcha() {
    const el = document.querySelector('.g-recaptcha, .h-captcha, .cf-turnstile, iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="turnstile"]');
    return el && FormDetector.isVisible(el.closest('div') || el) ? el : null;
  }

  /* ------------------------------------------------------------------ */
  /* Traitement d'une étape                                              */
  /* ------------------------------------------------------------------ */

  async function processStep(settings) {
    session.step++;
    const stepReport = { step: session.step, url: location.href, filled: 0, skipped: 0, failed: 0, clicked: null };

    // 1) Scan
    const { fields, scope, stats } = FormDetector.scan(settings);
    Log.info(`Étape ${session.step} — ${stats.total} champ(s), ${stats.required} obligatoire(s), ${stats.blocked} bloqué(s)`);

    // Marquage visuel des champs refusés (transparence pour l'utilisateur).
    fields.filter((f) => f.blocked).forEach((f) => {
      try { f.element.setAttribute('data-autoform-skipped', 'true'); } catch { /* ignoré */ }
    });

    const fillable = FormDetector.selectFillable(fields, settings);

    if (!fillable.length && !stats.total) {
      return { stepReport, outcome: 'no-fields' };
    }

    // 2) Remplissage
    Overlay.show(`Remplissage de ${fillable.length} champ(s)…`, {
      step: `étape ${session.step}`,
      progress: 0,
      onStop: () => abort('bouton Arrêter')
    });

    const report = await FormFiller.fillAll(fillable, settings, {
      isAborted,
      onProgress: ({ current, total, field }) => {
        try { field.element.setAttribute('data-autoform-filled', 'true'); } catch { /* ignoré */ }
        Overlay.show(`Champ ${current}/${total} — ${field.semantic}`, {
          step: `étape ${session.step}`,
          progress: (current / total) * 100,
          onStop: () => abort('bouton Arrêter')
        });
      }
    });

    stepReport.filled = report.filled;
    stepReport.skipped = report.skipped;
    stepReport.failed = report.failed;
    session.report.filled += report.filled;
    session.report.skipped += report.skipped;
    session.report.failed += report.failed;

    if (isAborted()) return { stepReport, outcome: 'aborted' };

    // 3) Vérification : tous les champs obligatoires visibles sont-ils remplis ?
    // (des champs conditionnels ont pu apparaître pendant la saisie)
    const rescan = FormDetector.scan(settings);
    const pending = FormDetector.pendingRequired(rescan.fields).filter((f) => !f.blocked);

    if (pending.length) {
      Log.info(`${pending.length} champ(s) obligatoire(s) apparu(s) dynamiquement — nouveau passage`);
      const extra = FormDetector.selectFillable(pending, settings);
      if (extra.length) {
        const r2 = await FormFiller.fillAll(extra, settings, { isAborted });
        stepReport.filled += r2.filled;
        session.report.filled += r2.filled;
      }
    }

    const stillPending = FormDetector.pendingRequired(FormDetector.scan(settings).fields).filter((f) => !f.blocked);
    if (stillPending.length) {
      Log.warn('Champs obligatoires non remplis :', stillPending.map((f) => f.name || f.semantic));
      Overlay.show(
        `${stillPending.length} champ(s) obligatoire(s) n'ont pas pu être remplis. Clic automatique annulé.`,
        { tone: 'warn', step: `étape ${session.step}`, autoHide: 8000 }
      );
      return { stepReport, outcome: 'incomplete', pending: stillPending };
    }

    // 4) CAPTCHA : on s'arrête, jamais de tentative de résolution.
    if (detectCaptcha()) {
      Overlay.show('CAPTCHA détecté : intervention humaine requise. AutoForm s’arrête.', {
        tone: 'warn',
        step: 'captcha',
        autoHide: 10000
      });
      return { stepReport, outcome: 'captcha' };
    }

    // 5) Détection + clic sur le bouton d'action
    if (!settings.clickButtons) {
      return { stepReport, outcome: 'filled-no-click' };
    }

    const form = fillable.length ? fillable[0].form : null;
    const best = ButtonDetector.findBest({ scope, form, allowRisky: false });

    if (!best) {
      Overlay.show('Champs remplis. Aucun bouton d’action fiable détecté.', {
        tone: 'ok',
        step: `étape ${session.step}`,
        autoHide: 6000
      });
      return { stepReport, outcome: 'no-button' };
    }

    // Notification préalable obligatoire si l'option est active.
    if (settings.notifyBeforeAction) {
      const accepted = await Overlay.confirm(
        `Cliquer sur « ${best.text} » ?`,
        {
          step: `étape ${session.step}`,
          confirmLabel: 'Cliquer',
          timeout: settings.mode === 'auto' ? (settings.delays.beforeClick || 800) + 2500 : 0,
          defaultAccept: settings.mode === 'auto'
        }
      );
      if (!accepted) {
        abort('clic refusé par l’utilisateur');
        return { stepReport, outcome: 'aborted' };
      }
    } else {
      await sleep(settings.delays.beforeClick || 800);
    }

    if (isAborted()) return { stepReport, outcome: 'aborted' };

    const signature = domSignature();
    const clicked = await ButtonDetector.click(best.el);
    if (!clicked) return { stepReport, outcome: 'click-failed' };

    stepReport.clicked = best.text;
    session.report.clicks++;
    notifyBackground('button-clicked', { text: best.text, step: session.step });

    // 6) Attente de la nouvelle étape
    Overlay.show('Chargement de l’étape suivante…', { step: `étape ${session.step}`, progress: 100 });
    await sleep(settings.delays.afterClick || 1500);
    const wait = await waitForNextStep(settings, signature);

    return { stepReport, outcome: 'clicked', changed: wait.changed, waitReason: wait.reason };
  }

  /* ------------------------------------------------------------------ */
  /* Boucle principale multi-étapes                                      */
  /* ------------------------------------------------------------------ */

  async function run(overrides) {
    if (session.running) {
      Log.warn('Session déjà en cours');
      return { ok: false, reason: 'already-running' };
    }

    const stored = await Settings.load();
    const domain = Settings.getDomain();
    const settings = Settings.deepMerge(Settings.resolveForDomain(stored, domain), overrides || {});
    Log.setLevel(settings.logLevel || 'info');

    if (settings.__excluded) {
      Log.warn('Domaine exclu :', domain);
      Overlay.show(`AutoForm est désactivé sur ${domain}.`, { tone: 'warn', autoHide: 4000, hideStop: true });
      return { ok: false, reason: 'excluded' };
    }
    if (settings.enabled === false) {
      return { ok: false, reason: 'disabled' };
    }

    session.running = true;
    session.aborted = false;
    session.step = 0;
    session.startedAt = Date.now();
    session.settings = settings;
    session.report = { steps: [], filled: 0, skipped: 0, failed: 0, clicks: 0, domain };

    // Nouvelle identité par session pour éviter les doublons côté serveur.
    DataGenerator.regenerate(settings);

    // Notification / consentement initial.
    if (settings.notifyBeforeAction && settings.mode === 'manual') {
      const ok = await Overlay.confirm('AutoForm va remplir ce formulaire avec des données factices. Continuer ?', {
        step: 'prêt',
        confirmLabel: 'Remplir'
      });
      if (!ok) {
        session.running = false;
        Overlay.show('Annulé.', { tone: 'warn', autoHide: 3000, hideStop: true });
        return { ok: false, reason: 'refused' };
      }
    }

    notifyBackground('session-started', { domain });

    const maxSteps = settings.multiStep ? Math.max(1, settings.maxSteps || 10) : 1;
    let outcome = 'done';

    try {
      for (let i = 0; i < maxSteps; i++) {
        if (isAborted()) { outcome = 'aborted'; break; }

        const res = await processStep(settings);
        session.report.steps.push(res.stepReport);
        outcome = res.outcome;

        // Fin de parcours détectée.
        const completion = detectCompletion();
        if (completion) {
          Overlay.show(`Formulaire terminé : « ${completion} »`, { tone: 'ok', step: 'terminé', progress: 100, autoHide: 10000, hideStop: true });
          outcome = 'completed';
          break;
        }

        if (['aborted', 'captcha', 'no-button', 'no-fields', 'incomplete', 'filled-no-click', 'click-failed'].includes(res.outcome)) {
          break;
        }
        if (res.outcome === 'clicked' && !res.changed) {
          // Rien n'a bougé : soit la validation a échoué, soit c'était la dernière étape.
          Overlay.show('Aucune nouvelle étape détectée. Fin du processus.', { tone: 'ok', step: 'terminé', autoHide: 6000, hideStop: true });
          outcome = 'no-change';
          break;
        }
        if (!settings.multiStep) break;
      }
    } catch (err) {
      Log.error('Erreur pendant la session :', err && err.stack);
      Overlay.show('Erreur : ' + ((err && err.message) || 'inconnue'), { tone: 'err', autoHide: 8000 });
      outcome = 'error';
    }

    session.running = false;
    const summary = {
      outcome,
      steps: session.step,
      filled: session.report.filled,
      skipped: session.report.skipped,
      failed: session.report.failed,
      clicks: session.report.clicks,
      durationMs: Date.now() - session.startedAt,
      domain
    };

    if (outcome === 'done' || outcome === 'completed' || outcome === 'no-change') {
      Overlay.show(
        `Terminé — ${summary.filled} champ(s) rempli(s), ${summary.skipped} ignoré(s) par sécurité, ${summary.clicks} clic(s).`,
        { tone: 'ok', step: 'terminé', progress: 100, autoHide: 9000, hideStop: true }
      );
    }

    Log.info('Session terminée', summary);
    notifyBackground('session-finished', summary);
    return { ok: true, summary, log: Log.getHistory().slice(-50) };
  }

  /* ------------------------------------------------------------------ */
  /* Aperçu (mode « dry run ») : détecte sans rien modifier               */
  /* ------------------------------------------------------------------ */

  async function preview() {
    const stored = await Settings.load();
    const settings = Settings.resolveForDomain(stored, Settings.getDomain());
    const { fields, stats } = FormDetector.scan(settings);
    const buttons = ButtonDetector.findCandidates({}).slice(0, 5);

    return {
      ok: true,
      stats,
      excluded: settings.__excluded,
      domain: settings.__domain,
      fields: fields.map((f) => ({
        name: f.name,
        semantic: f.semantic,
        type: f.inputType,
        required: f.required,
        reasons: f.requiredReasons,
        blocked: f.blocked,
        blockedReason: f.blockedReason,
        visible: f.visible,
        filled: f.filled
      })),
      buttons: buttons.map((b) => ({ text: b.text, category: b.category, score: b.score }))
    };
  }

  /* ------------------------------------------------------------------ */
  /* Messagerie                                                          */
  /* ------------------------------------------------------------------ */

  api.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'ping':
        sendResponse({ ok: true, frame: IS_TOP ? 'top' : 'iframe', url: location.href, running: session.running });
        return true;

      case 'run':
        run(msg.overrides).then(sendResponse, (e) => sendResponse({ ok: false, reason: String(e) }));
        return true; // réponse asynchrone

      case 'stop':
        abort('demande depuis le popup');
        sendResponse({ ok: true });
        return true;

      case 'preview':
        preview().then(sendResponse, (e) => sendResponse({ ok: false, reason: String(e) }));
        return true;

      case 'status':
        sendResponse({ ok: true, running: session.running, step: session.step, report: session.report });
        return true;

      case 'settings-updated':
        Settings.load().then((s) => {
          session.settings = Settings.resolveForDomain(s, Settings.getDomain());
          Log.setLevel(session.settings.logLevel || 'info');
        });
        return false;

      default:
        return false;
    }
  });

  /* ------------------------------------------------------------------ */
  /* Démarrage automatique éventuel                                      */
  /* ------------------------------------------------------------------ */

  (async function bootstrap() {
    const stored = await Settings.load();
    const domain = Settings.getDomain();
    const eff = Settings.resolveForDomain(stored, domain);
    Log.setLevel(eff.logLevel || 'info');

    if (!IS_TOP && !eff.fillIframes) return; // iframes désactivées
    if (!Settings.isActiveOn(stored, domain)) return;
    if (!eff.autoRunOnLoad || eff.mode !== 'auto') return;

    // On laisse le temps aux SPA de monter leur premier écran.
    await sleep(1200);
    if (!FormDetector.scan(eff).stats.total) return;
    run();
  })();

  Log.debug('Content script prêt', location.href);
})(typeof window !== 'undefined' ? window : globalThis);
