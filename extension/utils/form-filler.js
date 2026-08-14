/**
 * form-filler.js — Écriture des valeurs dans les champs.
 *
 * Points clés :
 *  - Les frameworks (React, Vue, Angular) n'observent pas `el.value = x`.
 *    On utilise le setter natif du prototype puis on émet `input`/`change`,
 *    ce qui met correctement à jour l'état du composant.
 *  - Chaque écriture est précédée d'un focus et suivie d'un blur pour
 *    déclencher les validations « on blur ».
 *  - Les masques de saisie sont respectés en simulant la frappe caractère par
 *    caractère lorsque le champ réécrit sa propre valeur.
 */
(function (global) {
  'use strict';

  const AutoForm = (global.AutoForm = global.AutoForm || {});
  if (AutoForm.FormFiller) return;

  const Log = AutoForm.Logger;
  const Gen = AutoForm.DataGenerator;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ------------------------------------------------------------------ */
  /* Écriture bas niveau compatible frameworks                           */
  /* ------------------------------------------------------------------ */

  /** Récupère le setter natif `value` du bon prototype. */
  function nativeValueSetter(el) {
    const proto =
      el instanceof global.HTMLTextAreaElement
        ? global.HTMLTextAreaElement.prototype
        : el instanceof global.HTMLSelectElement
        ? global.HTMLSelectElement.prototype
        : global.HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, 'value');
    return desc && desc.set ? desc.set : null;
  }

  function setNativeValue(el, value) {
    const setter = nativeValueSetter(el);
    if (setter) setter.call(el, value);
    else el.value = value;
  }

  /** Émet la séquence d'évènements qu'une vraie saisie produirait. */
  function dispatchInputEvents(el, opts) {
    const o = opts || {};
    const fire = (type, Ctor, init) => {
      try {
        el.dispatchEvent(new Ctor(type, Object.assign({ bubbles: true, cancelable: true, composed: true }, init)));
      } catch {
        const ev = document.createEvent('Event');
        ev.initEvent(type, true, true);
        el.dispatchEvent(ev);
      }
    };
    if (o.keys) {
      fire('keydown', global.KeyboardEvent, { key: o.key || 'a' });
      fire('keypress', global.KeyboardEvent, { key: o.key || 'a' });
    }
    fire('input', global.InputEvent, { data: o.data, inputType: 'insertText' });
    if (o.keys) fire('keyup', global.KeyboardEvent, { key: o.key || 'a' });
    if (o.change !== false) fire('change', global.Event);
  }

  function focus(el) {
    try {
      el.focus({ preventScroll: false });
    } catch {
      try { el.focus(); } catch { /* ignoré */ }
    }
    el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  }

  function blur(el) {
    el.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    try { el.blur(); } catch { /* ignoré */ }
  }

  /** Fait défiler doucement jusqu'au champ (utile en mode visuel/manuel). */
  function scrollIntoView(el) {
    try {
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
    } catch { /* ignoré */ }
  }

  /* ------------------------------------------------------------------ */
  /* Stratégies de remplissage par type de champ                         */
  /* ------------------------------------------------------------------ */

  /** Champ texte simple (avec repli sur une frappe caractère par caractère). */
  async function fillText(el, value, settings) {
    focus(el);

    // Vider proprement une valeur partielle existante.
    if (el.value) {
      setNativeValue(el, '');
      dispatchInputEvents(el, { change: false });
    }

    setNativeValue(el, value);
    dispatchInputEvents(el, { data: value });

    // Certains champs masqués (téléphone, date, IBAN) réécrivent la valeur :
    // si le résultat diffère fortement, on simule une vraie frappe.
    if (normalize(el.value) !== normalize(value) && value.length <= 64) {
      await typeCharByChar(el, value, settings);
    }

    blur(el);
    return el.value;
  }

  function normalize(v) {
    return String(v || '').replace(/[\s()\-./]/g, '').toLowerCase();
  }

  /** Simule une saisie humaine, caractère par caractère (respecte les masques). */
  async function typeCharByChar(el, value, settings) {
    const delay = Math.max(0, Math.min(40, ((settings && settings.delays && settings.delays.betweenFields) || 120) / 8));
    setNativeValue(el, '');
    dispatchInputEvents(el, { change: false });
    for (const ch of String(value)) {
      const next = el.value + ch;
      setNativeValue(el, next);
      dispatchInputEvents(el, { data: ch, key: ch, keys: true, change: false });
      if (delay) await sleep(delay);
    }
    dispatchInputEvents(el, { change: true });
  }

  /** Sélection dans un <select> : choisit l'option la plus pertinente. */
  function fillSelect(el, field, identity) {
    const options = Array.from(el.options).filter(
      (o) => !o.disabled && o.value !== '' && !/^(--|choisir|s[ée]lectionner|select|please|veuillez|choose)/i.test((o.textContent || '').trim())
    );
    if (!options.length) return null;

    const wanted = preferredOptionText(field.semantic, identity);
    let chosen = null;

    if (wanted) {
      const w = normalizeText(wanted);
      chosen =
        options.find((o) => normalizeText(o.value) === w || normalizeText(o.textContent) === w) ||
        options.find((o) => normalizeText(o.textContent).includes(w) || w.includes(normalizeText(o.textContent)));
    }
    if (!chosen) chosen = options[Math.floor(Math.random() * options.length)];

    if (el.multiple) {
      Array.from(el.options).forEach((o) => (o.selected = false));
      chosen.selected = true;
    } else {
      setNativeValue(el, chosen.value);
    }
    dispatchInputEvents(el, { change: true });
    return chosen.textContent.trim();
  }

  function normalizeText(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  /** Valeur souhaitée pour un select, selon la sémantique du champ. */
  function preferredOptionText(semantic, identity) {
    switch (semantic) {
      case 'country': return identity.country;
      case 'state': return identity.state;
      case 'city': return identity.city;
      case 'civility': return identity.civility;
      case 'birthDay': return identity.birthDay;
      case 'birthMonth': return identity.birthMonth;
      case 'birthYear': return identity.birthYear;
      case 'jobTitle': return identity.jobTitle;
      default: return null;
    }
  }

  /** Case à cocher : on ne coche que si elle est obligatoire (CGU, consentement). */
  function fillCheckbox(el, field) {
    if (el.checked) return 'déjà cochée';
    // Ne jamais cocher un opt-in marketing non obligatoire.
    if (!field.required && /(newsletter|marketing|publicit|offre|partenaire|commercial)/i.test(field.text)) {
      return null;
    }
    el.checked = true;
    dispatchInputEvents(el, { change: true });
    try { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); } catch { /* ignoré */ }
    // Le clic peut avoir inversé l'état : on force la valeur finale.
    if (!el.checked) {
      el.checked = true;
      dispatchInputEvents(el, { change: true });
    }
    return 'cochée';
  }

  /** Groupe de boutons radio : sélectionne la première option non « refus ». */
  function fillRadio(el) {
    const doc = el.ownerDocument || document;
    const name = el.name;
    const group = name
      ? Array.from(doc.querySelectorAll(`input[type="radio"][name="${(global.CSS && CSS.escape ? CSS.escape(name) : name)}"]`))
      : [el];
    const usable = group.filter((r) => !r.disabled && AutoForm.FormDetector.isVisible(r));
    if (!usable.length) return null;
    if (usable.some((r) => r.checked)) return 'déjà sélectionné';

    const target = usable[0];
    target.checked = true;
    dispatchInputEvents(target, { change: true });
    try { target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); } catch { /* ignoré */ }
    if (!target.checked) {
      target.checked = true;
      dispatchInputEvents(target, { change: true });
    }
    const label = AutoForm.FormDetector.findLabel(target);
    return label ? label.textContent.trim().slice(0, 40) : target.value;
  }

  /** Champ contenteditable (éditeurs riches). */
  function fillContentEditable(el, value) {
    focus(el);
    el.textContent = value;
    dispatchInputEvents(el, { data: value });
    blur(el);
    return value;
  }

  /* ------------------------------------------------------------------ */
  /* API publique                                                        */
  /* ------------------------------------------------------------------ */

  AutoForm.FormFiller = {
    setNativeValue,
    dispatchInputEvents,

    /**
     * Remplit un champ unique.
     * @returns {Promise<{ok:boolean, value?:string, reason?:string}>}
     */
    async fillField(field, settings) {
      const el = field.element;
      if (!el || !el.isConnected) return { ok: false, reason: 'élément détaché' };
      if (field.blocked) return { ok: false, reason: field.blockedReason };

      const identity = Gen.getIdentity(settings);

      if (settings && settings.highlightFields && AutoForm.Overlay) {
        AutoForm.Overlay.highlight(el);
      }
      scrollIntoView(el);

      try {
        let result = null;
        const type = field.inputType;

        if (field.tag === 'SELECT') {
          result = fillSelect(el, field, identity);
        } else if (type === 'checkbox') {
          result = fillCheckbox(el, field);
        } else if (type === 'radio') {
          result = fillRadio(el);
        } else if (el.isContentEditable || field.tag === 'DIV' || field.tag === 'SPAN') {
          result = fillContentEditable(el, Gen.generate(field, settings));
        } else {
          const value = Gen.generate(field, settings);
          result = await fillText(el, value, settings);
        }

        if (result === null || result === undefined) {
          return { ok: false, reason: 'aucune valeur applicable' };
        }

        // Vérification post-remplissage via la Constraint Validation API.
        const valid = typeof el.checkValidity === 'function' ? el.checkValidity() : true;
        if (!valid && el.validationMessage) {
          Log.warn('Validation refusée pour', field.name || field.semantic, ':', el.validationMessage);
        }

        Log.debug('Champ rempli', { champ: field.name || field.semantic, valeur: String(result).slice(0, 40) });
        return { ok: true, value: String(result), valid };
      } catch (err) {
        Log.error('Échec du remplissage de', field.name || field.semantic, err && err.message);
        return { ok: false, reason: (err && err.message) || 'erreur inconnue' };
      }
    },

    /**
     * Remplit une liste de champs séquentiellement, avec throttling.
     * @param {object[]} fields
     * @param {object} settings
     * @param {{isAborted:Function, onProgress:Function}} ctrl
     */
    async fillAll(fields, settings, ctrl) {
      const control = ctrl || {};
      const delay = (settings && settings.delays && settings.delays.betweenFields) || 120;
      const report = { filled: 0, skipped: 0, failed: 0, details: [] };

      for (let i = 0; i < fields.length; i++) {
        if (control.isAborted && control.isAborted()) {
          Log.warn('Remplissage interrompu par l’utilisateur');
          report.aborted = true;
          break;
        }
        const field = fields[i];
        const res = await this.fillField(field, settings);

        if (res.ok) report.filled++;
        else if (res.reason && /bloqué|paiement|mot de passe|CAPTCHA|pot-de-miel|sensible/i.test(res.reason)) report.skipped++;
        else report.failed++;

        report.details.push({
          name: field.name || field.semantic,
          semantic: field.semantic,
          required: field.required,
          ok: res.ok,
          value: res.value,
          reason: res.reason
        });

        if (control.onProgress) {
          control.onProgress({ current: i + 1, total: fields.length, field, result: res });
        }
        if (delay) await sleep(delay);
      }
      return report;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
