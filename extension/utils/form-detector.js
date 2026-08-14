/**
 * form-detector.js — Détection des champs de formulaire, de leur caractère
 * obligatoire et de leur type sémantique.
 *
 * Le détecteur ne modifie jamais le DOM : il produit uniquement une liste de
 * descripteurs de champs consommée par form-filler.js.
 */
(function (global) {
  'use strict';

  const AutoForm = (global.AutoForm = global.AutoForm || {});
  if (AutoForm.FormDetector) return;

  const Log = AutoForm.Logger;

  /* ------------------------------------------------------------------ */
  /* Constantes                                                          */
  /* ------------------------------------------------------------------ */

  /** Classes CSS fréquemment utilisées pour marquer un champ obligatoire. */
  const REQUIRED_CLASS_RE = /(^|[\s_-])(required|mandatory|obligatoire|obligatory|is-required|required-field|champ-obligatoire|req)($|[\s_-])/i;

  /** Types d'input jamais remplis (sécurité / non pertinents). */
  const SKIPPED_INPUT_TYPES = new Set([
    'hidden', 'submit', 'reset', 'button', 'image', 'file'
  ]);

  /** Motifs indiquant un champ de paiement — remplissage strictement interdit. */
  const PAYMENT_RE = /(\bcard[\s_-]?(number|num|holder|name|expiry|expiration)|credit[\s_-]?card|debit[\s_-]?card|carte[\s_-]?(bancaire|de[\s_-]?credit|de[\s_-]?paiement|bleue)|numero[\s_-]?de[\s_-]?carte|cc[\s_-]?(num|number|exp|cvv|cvc)|\bcvv\b|\bcvc\b|\bcvn\b|security[\s_-]?code|cryptogramme|\biban\b|\bbic\b|swift|\brib\b|account[\s_-]?number|routing|sort[\s_-]?code|paypal|\bexpiry\b|expiration|exp[\s_-]?(date|month|year))/i;

  /**
   * Motifs TOUJOURS bloqués : secrets d'authentification et identifiants
   * financiers. Aucune option ne permet de les remplir.
   */
  const SENSITIVE_RE = /(ssn|social[\s_-]?security|securite[\s_-]?sociale|numero[\s_-]?de[\s_-]?securite|nir\b|otp|one[\s_-]?time|2fa|mfa|code[\s_-]?(secret|sms|verification)|pin[\s_-]?code|\bcode[\s_-]?pin\b|\bpin\b(?![\s_-]*(g|terest))|token|api[\s_-]?key)/i;

  /**
   * Documents d'identité : bloqués PAR DÉFAUT, mais déblocables par l'utilisateur
   * via l'option `security.allowIdentityDocuments` (utile pour tester un
   * formulaire de visa, de dossier administratif, d'inscription scolaire…).
   */
  const IDENTITY_DOC_RE = /(passport|passeport|driver[\s_'’-]?licen|permis[\s_'’-]?de[\s_'’-]?conduire|carte[\s_'’-]?(nationale[\s_'’-]?)?(d[\s_'’-]?)?identit[ée]|\bcni\b|id[\s_'’-]?card|national[\s_'’-]?id|titre[\s_'’-]?de[\s_'’-]?sejour|residence[\s_'’-]?permit)/i;

  /** Motifs de CAPTCHA — on ne tente jamais de les résoudre. */
  const CAPTCHA_RE = /(captcha|recaptcha|hcaptcha|turnstile|antibot|anti[\s_-]?spam)/i;

  /** Champs pot-de-miel (honeypot) : les remplir trahirait un robot. */
  const HONEYPOT_NAME_RE = /(honey[\s_-]?pot|hp[\s_-]?field|leave[\s_-]?blank|do[\s_-]?not[\s_-]?fill|bot[\s_-]?trap|nickname[\s_-]?trap|url[\s_-]?trap|winnie)/i;

  /**
   * Table de correspondance sémantique.
   * L'ordre compte : les motifs les plus spécifiques doivent venir en premier.
   */
  const SEMANTIC_RULES = [
    ['emailConfirm', /(email|mail|courriel).*(confirm|verif|repeat|again|bis|2)|(confirm|verif|repeat).*(email|mail|courriel)/i],
    ['email', /\b(e[-_ ]?mail|mail|courriel|adresse[\s_-]?electronique)\b/i],

    ['passwordConfirm', /(pass|mot[\s_-]?de[\s_-]?passe|mdp).*(confirm|verif|repeat|again|bis|2)|(confirm|verif|repeat|retype).*(pass|mdp)/i],
    ['newPassword', /(new[\s_-]?password|nouveau[\s_-]?mot[\s_-]?de[\s_-]?passe|create[\s_-]?password|choisir[\s_-]?un[\s_-]?mot|password|mot[\s_-]?de[\s_-]?passe|mdp)/i],

    ['civility', /\b(civilit|salutation|title[\s_-]?(mr|mrs)|gender|genre|sexe|anrede)\b/i],
    // --- Filiation (avant les règles génériques prénom/nom : plus spécifiques) ---
    ['motherMaidenName', /((nom|name).*(jeune[\s_-]?fille|maiden|naissance.*m[eè]re)|(m[eè]re|mother).*(jeune[\s_-]?fille|maiden|nom[\s_-]?de[\s_-]?naissance))/i],
    ['motherFirstName', /(pr[ée]nom|first[\s_-]?name|given[\s_-]?name).*(m[eè]re|mother|maman)|(m[eè]re|mother|maman).*(pr[ée]nom|first[\s_-]?name)/i],
    ['motherLastName', /(nom|last[\s_-]?name|family[\s_-]?name|surname).*(m[eè]re|mother|maman)|(m[eè]re|mother|maman).*(nom|last[\s_-]?name|family[\s_-]?name)/i],
    ['motherFullName', /(m[eè]re|mother|maman)/i],
    ['fatherFirstName', /(pr[ée]nom|first[\s_-]?name|given[\s_-]?name).*(p[eè]re|father|papa)|(p[eè]re|father|papa).*(pr[ée]nom|first[\s_-]?name)/i],
    ['fatherLastName', /(nom|last[\s_-]?name|family[\s_-]?name|surname).*(p[eè]re|father|papa)|(p[eè]re|father|papa).*(nom|last[\s_-]?name|family[\s_-]?name)/i],
    ['fatherFullName', /(p[eè]re|father|papa)/i],
    ['parentsNames', /(parents|filiation|nom[\s_-]?des[\s_-]?parents)/i],
    ['spouseFirstName', /(conjoint|[ée]poux|[ée]pouse|spouse|partner|marital[\s_-]?partner)/i],
    ['emergencyContact', /(contact[\s_-]?(d')?urgence|emergency[\s_-]?contact|personne[\s_-]?[àa][\s_-]?pr[ée]venir)/i],

    // --- Documents d'identité et état civil ---
    ['passportNumber', /(passport|passeport)/i],
    ['drivingLicense', /(driver[\s_-]?licen|permis[\s_-]?de[\s_-]?conduire)/i],
    ['idCardNumber', /(carte[\s_-]?(nationale[\s_-]?)?d?[\s_-]?identite|numero[\s_-]?cni|id[\s_-]?card|national[\s_-]?id)/i],
    ['nationality', /(nationalit|nationality|citizenship|staatsangeh)/i],
    ['birthPlace', /(lieu[\s_-]?de[\s_-]?naissance|place[\s_-]?of[\s_-]?birth|ville[\s_-]?de[\s_-]?naissance|geburtsort|born[\s_-]?in)/i],
    ['birthCountry', /(pays[\s_-]?de[\s_-]?naissance|country[\s_-]?of[\s_-]?birth)/i],
    ['maritalStatus', /(situation[\s_-]?(de[\s_-]?)?famil|[ée]tat[\s_-]?civil|marital[\s_-]?status|familienstand)/i],
    ['issueDate', /(date[\s_-]?(de[\s_-]?)?(d[ée]livrance|[ée]mission)|issue[\s_-]?date|delivr[ée][\s_-]?le)/i],
    ['expiryDate', /(date[\s_-]?(d')?expiration|expiry|expiration[\s_-]?date|valable[\s_-]?jusqu|valid[\s_-]?until)/i],

    ['firstName', /(first[\s_-]?name|given[\s_-]?name|prenom|prénom|forename|vorname|fname|nombre)/i],
    // \bnom\b capture un champ simplement libellé « Nom » ; la parenthèse
    // négative évite d'absorber « nom complet » (traité par fullName juste après).
    ['lastName', /(last[\s_-]?name|family[\s_-]?name|surname|nom[\s_-]?de[\s_-]?famille|lname|nachname|apellido|\bnom\b(?![\s_'’-]*(complet|and|et\b|de[\s_-]*(la|l[' ’])?[\s_-]*(societe|société|entreprise|rue|voie|domaine|fichier)|du[\s_-]*(produit|fichier|projet|site))))/i],
    ['fullName', /(full[\s_-]?name|nom[\s_-]?complet|your[\s_-]?name|votre[\s_-]?nom|name[\s_-]?(and|et)|display[\s_-]?name|nom[\s_-]?et[\s_-]?prenom)/i],
    ['username', /(user[\s_-]?name|login|identifiant|pseudo|nickname|compte)/i],

    ['mobile', /(mobile|portable|cell|gsm)/i],
    ['phone', /(phone|tel(ephone)?|téléphone|numero[\s_-]?de[\s_-]?tel|contact[\s_-]?number)/i],

    ['postalCode', /(postal|post[\s_-]?code|zip|cp\b|code[\s_-]?postal|plz)/i],
    ['streetNumber', /(street[\s_-]?number|numero[\s_-]?(de[\s_-]?)?(rue|voie)|house[\s_-]?number|hausnummer)/i],
    ['address2', /(address(e)?[\s_-]?(2|line[\s_-]?2|complement)|complement[\s_-]?d?[\s_-]?adresse|apt|apartment|suite|batiment|bâtiment)/i],
    ['address', /(address|adresse|street|rue|voie|strasse|line[\s_-]?1)/i],
    ['city', /(city|ville|town|localite|localité|commune|stadt|ciudad)/i],
    ['state', /(state|region|région|province|departement|département|county|bundesland)/i],
    ['country', /(country|pays|nation|land)/i],

    ['birthDay', /(birth|naissance|geb).*(day|jour|tag)|(day|jour).*(birth|naissance)/i],
    ['birthMonth', /(birth|naissance|geb).*(month|mois|monat)|(month|mois).*(birth|naissance)/i],
    ['birthYear', /(birth|naissance|geb).*(year|annee|année|jahr)|(year|annee).*(birth|naissance)/i],
    ['birthDate', /(birth[\s_-]?date|date[\s_-]?of[\s_-]?birth|date[\s_-]?de[\s_-]?naissance|dob|birthday|geburtsdatum|ne[\s_-]?le)/i],
    ['age', /\b(age|âge|alter)\b/i],

    ['company', /(company|societe|société|entreprise|organisation|organization|employer|firma|raison[\s_-]?sociale)/i],
    ['jobTitle', /(job[\s_-]?title|poste|fonction|position|occupation|metier|métier|role|beruf)/i],
    ['vat', /(vat|tva|ust[\s_-]?id|numero[\s_-]?tva)/i],
    ['siret', /(siret|siren|registration[\s_-]?number|numero[\s_-]?entreprise)/i],
    ['website', /(website|site[\s_-]?web|url|homepage|lien)/i],

    ['subject', /(subject|objet|sujet|betreff)/i],
    ['message', /(message|comment|commentaire|description|remarque|note|demande|question|body|nachricht)/i],
    ['number', /(quantity|quantite|quantité|amount|montant|nombre|number)/i]
  ];

  /* ------------------------------------------------------------------ */
  /* Helpers DOM                                                         */
  /* ------------------------------------------------------------------ */

  /** L'élément est-il réellement visible et interactif pour l'utilisateur ? */
  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    // `checkVisibility` (Chrome 105+) gère content-visibility et opacity.
    if (typeof el.checkVisibility === 'function') {
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    }
    const style = global.getComputedStyle(el);
    if (!style) return false;
    if (style.display === 'none' || style.visibility === 'hidden' || style.visibility === 'collapse') return false;
    if (parseFloat(style.opacity || '1') < 0.05) return false;
    const rect = el.getBoundingClientRect();
    // Les inputs stylés (ex. checkbox custom) peuvent avoir une taille nulle
    // tout en étant pilotés par un label visible : on tolère ce cas.
    if (rect.width < 1 && rect.height < 1) {
      const label = findLabel(el);
      if (!label) return false;
      const lr = label.getBoundingClientRect();
      if (lr.width < 1 && lr.height < 1) return false;
    }
    // Élément positionné hors écran (technique classique de honeypot).
    if (rect.bottom < -2000 || rect.right < -2000) return false;
    return true;
  }

  /** Recherche le(s) label(s) associé(s) à un champ. */
  function findLabel(el) {
    if (!el) return null;
    const doc = el.ownerDocument || document;

    if (el.id) {
      const esc = global.CSS && CSS.escape ? CSS.escape(el.id) : el.id.replace(/["\\]/g, '\\$&');
      const byFor = doc.querySelector(`label[for="${esc}"]`);
      if (byFor) return byFor;
    }
    const wrapping = el.closest('label');
    if (wrapping) return wrapping;

    // <div class="form-group"><span class="label">…</span><input></div>
    const group = el.closest('.form-group, .field, .form-field, .input-group, .form-row, .form-item, fieldset, li, tr, p, div');
    if (group) {
      const lbl = group.querySelector('label, .label, .form-label, legend, .control-label');
      if (lbl && !lbl.contains(document.activeElement)) return lbl;
    }
    return null;
  }

  /** Texte accessible utile à la détection (label + aria + placeholder…). */
  function getFieldText(el) {
    const parts = [];
    const label = findLabel(el);
    if (label) parts.push(label.textContent || '');

    const doc = el.ownerDocument || document;
    const labelledBy = el.getAttribute('aria-labelledby');
    if (labelledBy) {
      labelledBy.split(/\s+/).forEach((id) => {
        const n = doc.getElementById(id);
        if (n) parts.push(n.textContent || '');
      });
    }
    const describedBy = el.getAttribute('aria-describedby');
    if (describedBy) {
      describedBy.split(/\s+/).forEach((id) => {
        const n = doc.getElementById(id);
        if (n) parts.push(n.textContent || '');
      });
    }

    ['aria-label', 'placeholder', 'name', 'id', 'title', 'autocomplete', 'data-testid', 'data-name'].forEach((attr) => {
      const v = el.getAttribute(attr);
      if (v) parts.push(v);
    });

    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }

  /** Le label (ou son conteneur) contient-il un astérisque signalant l'obligation ? */
  function hasAsterisk(el) {
    const label = findLabel(el);
    const candidates = [];
    if (label) candidates.push(label);
    const group = el.closest('.form-group, .field, .form-field, .input-group, .form-row, .form-item');
    if (group) candidates.push(group);

    for (const node of candidates) {
      // Astérisque textuel : « Nom * » ou « * Nom ».
      const text = (node.textContent || '').trim();
      if (/[*\u2217\u066D]/.test(text)) return true;
      // Astérisque injecté en CSS via ::after { content: "*" }
      try {
        const after = global.getComputedStyle(node, '::after').content;
        const before = global.getComputedStyle(node, '::before').content;
        if (/[*\u2217]/.test(after) || /[*\u2217]/.test(before)) return true;
      } catch {
        /* getComputedStyle sur pseudo-élément peut échouer dans certains contextes */
      }
      // Marqueur dédié.
      if (node.querySelector('.required, .mandatory, .obligatoire, .asterisk, abbr[title*="required" i], abbr[title*="obligatoire" i]')) {
        return true;
      }
    }
    return false;
  }

  /** Détermine si un champ est obligatoire, et par quel indice. */
  function detectRequired(el) {
    const reasons = [];

    if (el.required || el.hasAttribute('required')) reasons.push('attribut required');
    if ((el.getAttribute('aria-required') || '').toLowerCase() === 'true') reasons.push('aria-required');

    const cls = el.getAttribute('class') || '';
    if (REQUIRED_CLASS_RE.test(cls)) reasons.push('classe CSS');

    // Classe portée par le conteneur (pattern Bootstrap / Material fréquent).
    const group = el.closest('.form-group, .field, .form-field, .input-group, .form-row, .form-item');
    if (group && REQUIRED_CLASS_RE.test(group.getAttribute('class') || '')) reasons.push('classe CSS du conteneur');

    const label = findLabel(el);
    if (label && REQUIRED_CLASS_RE.test(label.getAttribute('class') || '')) reasons.push('classe CSS du label');

    if (hasAsterisk(el)) reasons.push('astérisque');

    // Attributs de frameworks (Angular, ng-*, data-val de ASP.NET…).
    for (const attr of ['data-required', 'data-val-required', 'ng-required', 'v-required', 'data-rule-required']) {
      const v = el.getAttribute(attr);
      if (v !== null && v !== 'false') reasons.push(attr);
    }

    // Contraintes HTML5 : un champ non rempli déjà invalide est de facto requis.
    if (el.validity && el.validity.valueMissing) reasons.push('validation HTML5');

    // minlength > 0 impose une saisie dès lors que le champ participe à la validation.
    const minLength = parseInt(el.getAttribute('minlength') || '', 10);
    if (!Number.isNaN(minLength) && minLength > 0) reasons.push('minlength');

    return { required: reasons.length > 0, reasons };
  }

  /** Détecte le type sémantique du champ à partir de son contexte textuel. */
  function detectSemantic(el, text) {
    const type = (el.getAttribute('type') || el.type || '').toLowerCase();
    const autocomplete = (el.getAttribute('autocomplete') || '').toLowerCase();

    // 1) L'attribut autocomplete est la source la plus fiable (et standard).
    const AC_MAP = {
      'given-name': 'firstName',
      'additional-name': 'firstName',
      'family-name': 'lastName',
      name: 'fullName',
      nickname: 'username',
      username: 'username',
      email: 'email',
      'new-password': 'newPassword',
      'current-password': 'currentPassword',
      organization: 'company',
      'organization-title': 'jobTitle',
      'street-address': 'address',
      'address-line1': 'address',
      'address-line2': 'address2',
      'address-level1': 'state',
      'address-level2': 'city',
      'postal-code': 'postalCode',
      country: 'country',
      'country-name': 'country',
      bday: 'birthDate',
      'bday-day': 'birthDay',
      'bday-month': 'birthMonth',
      'bday-year': 'birthYear',
      tel: 'phone',
      'tel-national': 'phone',
      url: 'website',
      sex: 'civility',
      'honorific-prefix': 'civility'
    };
    for (const token of autocomplete.split(/\s+/)) {
      if (AC_MAP[token]) return AC_MAP[token];
    }

    // 2) Type natif explicite.
    if (type === 'email') return 'email';
    if (type === 'url') return 'website';
    if (type === 'password') return /current/i.test(text) ? 'currentPassword' : 'newPassword';

    // 3) Heuristiques textuelles.
    for (const [semantic, re] of SEMANTIC_RULES) {
      if (re.test(text)) return semantic;
    }

    // 4) Repli sur le type natif.
    if (type === 'tel') return 'phone';
    if (type === 'date') return 'date';
    if (type === 'number' || type === 'range') return 'number';
    if (type === 'color') return 'color';
    if (type === 'time') return 'time';
    if (el.tagName === 'TEXTAREA') return 'message';
    return 'text';
  }

  /** Analyse de sécurité : ce champ doit-il être refusé ? */
  function assessSecurity(el, text, settings) {
    const sec = (settings && settings.security) || {};
    const type = (el.getAttribute('type') || el.type || '').toLowerCase();
    const autocomplete = (el.getAttribute('autocomplete') || '').toLowerCase();
    const haystack = `${text} ${autocomplete}`;

    if (type === 'password') {
      // Un mot de passe existant ne doit jamais être écrit ; un mot de passe de
      // création peut l'être si l'utilisateur ne l'a pas désactivé.
      if (autocomplete.includes('current-password') || /current|actuel|ancien|old/i.test(text)) {
        return { blocked: true, reason: 'mot de passe actuel' };
      }
      if (sec.skipPasswordFields !== false) {
        return { blocked: true, reason: 'champ mot de passe (désactivé par sécurité)' };
      }
    }

    if (sec.skipPaymentFields !== false && (PAYMENT_RE.test(haystack) || /^cc-/.test(autocomplete))) {
      return { blocked: true, reason: 'champ de paiement' };
    }
    if (SENSITIVE_RE.test(haystack)) {
      return { blocked: true, reason: 'donnée sensible' };
    }
    // Documents d'identité : déblocables explicitement par l'utilisateur.
    if (IDENTITY_DOC_RE.test(haystack) && sec.allowIdentityDocuments !== true) {
      return { blocked: true, reason: 'document d’identité (activable dans les options)' };
    }
    if (sec.skipCaptcha !== false && (CAPTCHA_RE.test(haystack) || el.closest('.g-recaptcha, .h-captcha, .cf-turnstile, [data-sitekey]'))) {
      return { blocked: true, reason: 'CAPTCHA (jamais résolu)' };
    }
    if (HONEYPOT_NAME_RE.test(haystack)) {
      return { blocked: true, reason: 'champ pot-de-miel' };
    }

    // Motifs personnalisés définis par l'utilisateur.
    const custom = sec.blockedNamePatterns || [];
    const norm = haystack.toLowerCase();
    for (const p of custom) {
      const s = String(p).trim().toLowerCase();
      if (s && norm.includes(s)) return { blocked: true, reason: `motif bloqué « ${s} »` };
    }

    return { blocked: false, reason: '' };
  }

  /* ------------------------------------------------------------------ */
  /* Champs personnalisés définis par l'utilisateur                      */
  /* ------------------------------------------------------------------ */

  /** Normalise une chaîne pour la comparaison (sans accents, minuscules). */
  function norm(s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  /**
   * Recherche parmi les champs personnalisés celui qui correspond au champ HTML.
   * La correspondance se fait sur les mots-clés (`keywords`) ou, à défaut, sur
   * le libellé (`label`). Le champ le plus « spécifique » (mot-clé le plus long)
   * l'emporte, ce qui évite qu'un mot-clé générique comme « nom » ne capture
   * « nom de la mère ».
   *
   * @param {string} text - contexte textuel du champ HTML
   * @param {object[]} customFields - définitions utilisateur
   * @returns {object|null}
   */
  function matchCustomField(text, customFields) {
    if (!customFields || !customFields.length) return null;
    const hay = norm(text);
    if (!hay) return null;

    let best = null;
    let bestLen = 0;

    for (const def of customFields) {
      if (!def || def.enabled === false) continue;

      const keywords = (Array.isArray(def.keywords) ? def.keywords : String(def.keywords || '').split(','))
        .map((k) => norm(k).trim())
        .filter(Boolean);
      // À défaut de mots-clés, le libellé sert de motif.
      if (!keywords.length && def.label) keywords.push(norm(def.label));

      for (const kw of keywords) {
        let hit = false;
        if (kw.startsWith('/') && kw.lastIndexOf('/') > 0) {
          // Mot-clé fourni sous forme d'expression régulière : /motif/
          try {
            const body = kw.slice(1, kw.lastIndexOf('/'));
            hit = new RegExp(body, 'i').test(hay);
          } catch { hit = false; }
        } else {
          hit = hay.includes(kw);
        }
        if (hit && kw.length > bestLen) {
          best = def;
          bestLen = kw.length;
        }
      }
    }
    return best;
  }

  /** Le champ est-il déjà correctement rempli ? */
  function isAlreadyFilled(el) {
    const tag = el.tagName;
    if (tag === 'SELECT') {
      const v = el.value;
      return v !== '' && v !== null && el.selectedIndex > 0;
    }
    const type = (el.type || '').toLowerCase();
    if (type === 'checkbox' || type === 'radio') return el.checked;
    return String(el.value || '').trim() !== '';
  }

  /** Construit le descripteur normalisé d'un champ. */
  function describe(el, settings, index) {
    const tag = el.tagName;
    const inputType = tag === 'INPUT' ? (el.getAttribute('type') || 'text').toLowerCase() : tag.toLowerCase();
    const text = getFieldText(el);
    const requiredInfo = detectRequired(el);
    const security = assessSecurity(el, text, settings);

    // Un champ personnalisé correspondant prend le pas sur la détection interne.
    const customField = matchCustomField(text, settings && settings.customFields);

    /*
     * Un champ personnalisé vaut consentement explicite de l'utilisateur : il
     * lève le blocage « document d'identité ». En revanche, les secrets
     * d'authentification (OTP, mot de passe) et les données bancaires restent
     * bloqués en toutes circonstances — aucune option ne les débloque.
     */
    if (customField && security.blocked && /document d’identité/.test(security.reason)) {
      security.blocked = false;
      security.reason = '';
    }

    return {
      index,
      element: el,
      tag,
      inputType,
      name: el.name || el.id || '',
      text,
      customField,
      semantic: customField ? 'custom:' + (customField.id || customField.label) : detectSemantic(el, text),
      required: requiredInfo.required,
      requiredReasons: requiredInfo.reasons,
      blocked: security.blocked,
      blockedReason: security.reason,
      filled: isAlreadyFilled(el),
      visible: isVisible(el),
      disabled: !!(el.disabled || el.readOnly || el.getAttribute('aria-disabled') === 'true'),
      pattern: el.getAttribute('pattern') || '',
      maxLength: el.maxLength > 0 ? el.maxLength : 0,
      minLength: parseInt(el.getAttribute('minlength') || '0', 10) || 0,
      min: el.getAttribute('min'),
      max: el.getAttribute('max'),
      step: el.getAttribute('step'),
      form: el.form || null,
      // Les boutons radio partagent un nom : on n'en remplit qu'un par groupe.
      groupKey: (el.type === 'radio' && el.name) ? `radio:${el.name}` : null
    };
  }

  /* ------------------------------------------------------------------ */
  /* Parcours du DOM (y compris Shadow DOM)                              */
  /* ------------------------------------------------------------------ */

  const FIELD_SELECTOR = 'input, select, textarea, [contenteditable="true"], [role="textbox"], [role="combobox"]';

  /** Collecte récursivement les champs, en traversant les shadow roots ouverts. */
  function collectElements(root, out, depth) {
    if (!root || depth > 12) return out;
    let nodes = [];
    try {
      nodes = Array.from(root.querySelectorAll(FIELD_SELECTOR));
    } catch {
      nodes = [];
    }
    for (const n of nodes) if (!out.includes(n)) out.push(n);

    // Shadow DOM ouvert (web components).
    let all = [];
    try {
      all = Array.from(root.querySelectorAll('*'));
    } catch {
      all = [];
    }
    for (const el of all) {
      if (el.shadowRoot) collectElements(el.shadowRoot, out, depth + 1);
    }
    return out;
  }

  /**
   * Détermine le conteneur « actif » : si une modale/dialogue est ouverte, on
   * restreint la détection à celle-ci (comportement attendu par l'utilisateur).
   */
  function getActiveScope(doc) {
    const dialogs = Array.from(
      doc.querySelectorAll('dialog[open], [role="dialog"], [role="alertdialog"], .modal.show, .modal.in, .modal[style*="display: block"], [aria-modal="true"]')
    ).filter((d) => isVisible(d));
    if (dialogs.length) {
      // La modale la plus « haute » dans la pile z-index / la dernière du DOM.
      return dialogs[dialogs.length - 1];
    }
    return doc;
  }

  AutoForm.FormDetector = {
    FIELD_SELECTOR,
    isVisible,
    findLabel,
    getFieldText,
    detectRequired,
    detectSemantic,
    isAlreadyFilled,
    getActiveScope,

    /**
     * Scanne le document et retourne les descripteurs de champs.
     * @param {object} settings
     * @param {Document|Element} [rootOverride]
     * @returns {{fields: object[], scope: Node, stats: object}}
     */
    scan(settings, rootOverride) {
      const doc = (rootOverride && rootOverride.ownerDocument) || document;
      const scope = rootOverride || getActiveScope(doc);

      const elements = collectElements(scope, [], 0);
      const seenGroups = new Set();
      const fields = [];

      elements.forEach((el, i) => {
        const tag = el.tagName;
        if (tag === 'INPUT') {
          const t = (el.getAttribute('type') || 'text').toLowerCase();
          if (SKIPPED_INPUT_TYPES.has(t)) return;
        }
        const f = describe(el, settings, i);

        // Un seul champ par groupe de radios.
        if (f.groupKey) {
          if (seenGroups.has(f.groupKey)) return;
          seenGroups.add(f.groupKey);
        }
        fields.push(f);
      });

      const stats = {
        total: fields.length,
        required: fields.filter((f) => f.required).length,
        blocked: fields.filter((f) => f.blocked).length,
        visible: fields.filter((f) => f.visible).length,
        filled: fields.filter((f) => f.filled).length
      };

      if (Log) Log.debug('Scan terminé', stats);
      return { fields, scope, stats };
    },

    /**
     * Filtre les champs réellement remplissables selon les réglages.
     */
    selectFillable(fields, settings) {
      const sec = (settings && settings.security) || {};
      return fields.filter((f) => {
        if (f.blocked) return false;
        if (sec.skipHiddenFields !== false && !f.visible) return false;
        if (sec.skipReadonlyDisabled !== false && f.disabled) return false;
        if (f.inputType === 'file') return false;
        if (f.filled) return false; // on ne réécrit jamais une saisie existante
        if (settings && settings.requiredOnly) return f.required;
        return true;
      });
    },

    /** Champs obligatoires encore vides (utilisé pour décider du clic). */
    pendingRequired(fields) {
      return fields.filter((f) => f.required && !f.blocked && f.visible && !f.disabled && !AutoForm.FormDetector.isAlreadyFilled(f.element));
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
