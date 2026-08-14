/**
 * data-generator.js — Générateur de données factices cohérentes.
 *
 * Aucune dépendance externe : mini-« Faker » embarqué (Faker.js n'est pas
 * chargeable depuis un CDN dans un content script MV3 à cause de la CSP).
 *
 * Cohérence : une même « identité » est générée une fois par session, de sorte
 * que prénom / nom / email / login se correspondent entre eux et restent
 * stables d'une étape de formulaire à l'autre.
 */
(function (global) {
  'use strict';

  const AutoForm = (global.AutoForm = global.AutoForm || {});
  if (AutoForm.DataGenerator) return;

  /* ------------------------------------------------------------------ */
  /* Jeux de données par localisation                                    */
  /* ------------------------------------------------------------------ */

  const DATASETS = {
    FR: {
      locale: 'fr-FR',
      firstNamesM: ['Jean', 'Pierre', 'Luc', 'Thomas', 'Nicolas', 'Antoine', 'Julien', 'Maxime'],
      firstNamesF: ['Marie', 'Sophie', 'Claire', 'Camille', 'Julie', 'Léa', 'Emma', 'Chloé'],
      lastNames: ['Dupont', 'Martin', 'Bernard', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Girard'],
      streets: ['rue de Paris', 'avenue Victor Hugo', 'boulevard Saint-Michel', 'rue des Lilas', 'place de la République', 'chemin des Vignes'],
      cities: [
        { name: 'Paris', zip: '75001' },
        { name: 'Lyon', zip: '69002' },
        { name: 'Marseille', zip: '13001' },
        { name: 'Bordeaux', zip: '33000' },
        { name: 'Lille', zip: '59000' },
        { name: 'Nantes', zip: '44000' }
      ],
      countryName: 'France',
      countryCode: 'FR',
      phoneFormat: '0# ## ## ## ##',
      mobilePrefixes: ['06', '07'],
      dialCode: '+33',
      dateFormat: 'DD/MM/YYYY',
      companies: ['Société Générale', 'Groupe Bertrand', 'Innovatech SARL', 'Atelier Dubois', 'Nord Logistique SAS'],
      jobTitles: ['Développeur', 'Chef de projet', 'Analyste', 'Consultante', 'Ingénieure QA', 'Responsable marketing'],
      states: ['Île-de-France', 'Occitanie', 'Bretagne', 'Normandie', 'Grand Est'],
      lorem: "Ceci est un message de test généré automatiquement pour valider le formulaire. Merci de ne pas en tenir compte."
    },
    US: {
      locale: 'en-US',
      firstNamesM: ['John', 'Michael', 'David', 'James', 'Robert', 'Daniel'],
      firstNamesF: ['Mary', 'Jennifer', 'Sarah', 'Emily', 'Jessica', 'Laura'],
      lastNames: ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis'],
      streets: ['Main Street', 'Oak Avenue', 'Maple Drive', 'Sunset Boulevard', 'Park Lane'],
      cities: [
        { name: 'New York', zip: '10001', state: 'NY' },
        { name: 'Austin', zip: '73301', state: 'TX' },
        { name: 'Seattle', zip: '98101', state: 'WA' },
        { name: 'Denver', zip: '80202', state: 'CO' }
      ],
      countryName: 'United States',
      countryCode: 'US',
      phoneFormat: '(###) ###-####',
      mobilePrefixes: ['2', '3'],
      dialCode: '+1',
      dateFormat: 'MM/DD/YYYY',
      companies: ['Acme Corp', 'Globex Inc', 'Initech LLC', 'Umbrella Group'],
      jobTitles: ['Software Engineer', 'Product Manager', 'Data Analyst', 'QA Engineer'],
      states: ['NY', 'TX', 'WA', 'CO', 'CA'],
      lorem: 'This is an automatically generated test message used to validate the form. Please ignore it.'
    },
    GB: {
      locale: 'en-GB',
      firstNamesM: ['Oliver', 'Harry', 'George', 'Jack'],
      firstNamesF: ['Olivia', 'Amelia', 'Isla', 'Emily'],
      lastNames: ['Smith', 'Taylor', 'Brown', 'Wilson', 'Evans'],
      streets: ['High Street', 'Church Lane', 'Station Road', 'Victoria Road'],
      cities: [
        { name: 'London', zip: 'SW1A 1AA' },
        { name: 'Manchester', zip: 'M1 1AE' },
        { name: 'Bristol', zip: 'BS1 4DJ' }
      ],
      countryName: 'United Kingdom',
      countryCode: 'GB',
      phoneFormat: '07### ######',
      mobilePrefixes: ['07'],
      dialCode: '+44',
      dateFormat: 'DD/MM/YYYY',
      companies: ['Britwide Ltd', 'Thames Solutions', 'Northgate PLC'],
      jobTitles: ['Developer', 'Project Manager', 'Analyst'],
      states: ['England', 'Scotland', 'Wales'],
      lorem: 'This is an automatically generated test message used to validate the form. Please ignore it.'
    },
    DE: {
      locale: 'de-DE',
      firstNamesM: ['Lukas', 'Jonas', 'Felix', 'Maximilian'],
      firstNamesF: ['Anna', 'Lena', 'Sophie', 'Marie'],
      lastNames: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber'],
      streets: ['Hauptstraße', 'Bahnhofstraße', 'Gartenweg', 'Lindenallee'],
      cities: [
        { name: 'Berlin', zip: '10115' },
        { name: 'München', zip: '80331' },
        { name: 'Hamburg', zip: '20095' }
      ],
      countryName: 'Deutschland',
      countryCode: 'DE',
      phoneFormat: '01## #######',
      mobilePrefixes: ['015', '016', '017'],
      dialCode: '+49',
      dateFormat: 'DD.MM.YYYY',
      companies: ['Muster GmbH', 'Nordlicht AG', 'Technik Werke'],
      jobTitles: ['Entwickler', 'Projektleiter', 'Analyst'],
      states: ['Bayern', 'Berlin', 'Hessen'],
      lorem: 'Dies ist eine automatisch generierte Testnachricht zur Validierung des Formulars.'
    }
  };

  /* ------------------------------------------------------------------ */
  /* Utilitaires aléatoires                                              */
  /* ------------------------------------------------------------------ */

  const rand = (n) => Math.floor(Math.random() * n);
  const pick = (arr) => arr[rand(arr.length)];
  const pad = (n, len = 2) => String(n).padStart(len, '0');

  /** Retire les accents et normalise pour construire un email / identifiant. */
  function slug(str) {
    return String(str)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.|\.$/g, '');
  }

  /** Applique un gabarit type '0# ## ## ## ##' en remplaçant chaque # par un chiffre. */
  function applyMask(maskPattern, digits) {
    let i = 0;
    return maskPattern.replace(/#/g, () => (digits[i] !== undefined ? digits[i++] : String(rand(10))));
  }

  function formatDate(d, fmt) {
    const map = {
      YYYY: d.getFullYear(),
      MM: pad(d.getMonth() + 1),
      DD: pad(d.getDate())
    };
    return fmt.replace(/YYYY|MM|DD/g, (m) => map[m]);
  }

  /* ------------------------------------------------------------------ */
  /* Génération d'une identité cohérente                                 */
  /* ------------------------------------------------------------------ */

  function buildIdentity(country, customData) {
    const ds = DATASETS[country] || DATASETS.FR;
    const gender = Math.random() < 0.5 ? 'M' : 'F';
    const firstName = pick(gender === 'M' ? ds.firstNamesM : ds.firstNamesF);
    const lastName = pick(ds.lastNames);
    const city = pick(ds.cities);
    const streetNo = 1 + rand(140);
    const street = pick(ds.streets);

    // Date de naissance : adulte entre 25 et 55 ans (évite les validations d'âge).
    const now = new Date();
    const birth = new Date(now.getFullYear() - (25 + rand(30)), rand(12), 1 + rand(28));

    const digits = Array.from({ length: 12 }, () => String(rand(10)));
    const prefix = pick(ds.mobilePrefixes);
    let phone = applyMask(ds.phoneFormat, digits);
    if (country === 'FR') phone = prefix + phone.slice(2);

    const uniq = Date.now().toString(36).slice(-4);
    const emailLocal = `${slug(firstName)}.${slug(lastName)}.${uniq}`;

    // --- Filiation : les parents partagent le nom de famille (mère : nom de jeune fille) ---
    const fatherFirstName = pick(ds.firstNamesM);
    const motherFirstName = pick(ds.firstNamesF);
    let motherMaidenName = pick(ds.lastNames);
    // On évite que le nom de jeune fille de la mère soit identique au nom de famille.
    if (motherMaidenName === lastName) motherMaidenName = pick(ds.lastNames.filter((n) => n !== lastName));

    // --- Documents d'identité (numéros manifestement factices) ---
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const L = () => letters[rand(letters.length)];
    const passportNumber =
      country === 'FR' ? `${rand(10)}${rand(10)}${L()}${L()}${rand(10)}${rand(10)}${rand(10)}${rand(10)}${L()}`
      : country === 'US' ? `${rand(9) + 1}${String(rand(100000000)).padStart(8, '0')}`
      : `${L()}${L()}${String(rand(10000000)).padStart(7, '0')}`;

    const identity = {
      gender,
      civility: gender === 'M' ? (country === 'FR' ? 'M.' : 'Mr') : country === 'FR' ? 'Mme' : 'Ms',
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      initials: firstName[0] + lastName[0],
      // Domaines réservés à la documentation (RFC 2606) : jamais de vrai destinataire.
      email: `${emailLocal}@example.com`,
      emailAlt: `${emailLocal}@example.org`,
      username: `${slug(firstName)}_${slug(lastName)}${rand(1000)}`,
      // Mot de passe fort, uniquement pour les champs de *création* de compte.
      password: `Af!${uniq.toUpperCase()}${rand(9000) + 1000}x`,
      phone,
      phoneInternational: `${ds.dialCode}${phone.replace(/\D/g, '').replace(/^0/, '')}`,
      streetNumber: String(streetNo),
      street,
      address: `${streetNo} ${street}`,
      address2: `Bâtiment ${String.fromCharCode(65 + rand(6))}`,
      city: city.name,
      postalCode: city.zip,
      state: city.state || pick(ds.states),
      country: ds.countryName,
      countryCode: ds.countryCode,
      fullAddress: `${streetNo} ${street}, ${city.zip} ${city.name}`,
      birthDate: formatDate(birth, ds.dateFormat),
      birthDateISO: `${birth.getFullYear()}-${pad(birth.getMonth() + 1)}-${pad(birth.getDate())}`,
      birthDay: pad(birth.getDate()),
      birthMonth: pad(birth.getMonth() + 1),
      birthYear: String(birth.getFullYear()),
      age: String(now.getFullYear() - birth.getFullYear()),
      // --- Filiation ---
      fatherFirstName,
      fatherLastName: lastName,
      fatherFullName: `${fatherFirstName} ${lastName}`,
      motherFirstName,
      motherLastName: motherMaidenName,
      motherMaidenName,
      motherFullName: `${motherFirstName} ${motherMaidenName}`,
      parentsNames: `${fatherFirstName} ${lastName} et ${motherFirstName} ${motherMaidenName}`,
      spouseFirstName: gender === 'M' ? pick(ds.firstNamesF) : pick(ds.firstNamesM),
      emergencyContact: `${pick(ds.firstNamesF)} ${pick(ds.lastNames)}`,

      // --- Documents d'identité (valeurs factices, format plausible) ---
      passportNumber,
      idCardNumber: `${String(rand(1000000000000)).padStart(12, '0')}`,
      drivingLicense: `${String(rand(1000000000000)).padStart(12, '0')}`,
      nationality: country === 'FR' ? 'Française' : ds.countryName,
      birthPlace: pick(ds.cities).name,
      birthCountry: ds.countryName,
      issueDate: formatDate(new Date(now.getFullYear() - 3, rand(12), 1 + rand(28)), ds.dateFormat),
      expiryDate: formatDate(new Date(now.getFullYear() + 7, rand(12), 1 + rand(28)), ds.dateFormat),
      maritalStatus: country === 'FR' ? pick(['Célibataire', 'Marié(e)', 'Pacsé(e)']) : pick(['Single', 'Married']),

      company: pick(ds.companies),
      jobTitle: pick(ds.jobTitles),
      website: `https://www.${slug(lastName)}-${uniq}.example.com`,
      vat: country === 'FR' ? `FR${10 + rand(89)}${rand(900000000) + 100000000}` : `${ds.countryCode}${rand(900000000) + 100000000}`,
      siret: String(rand(90000) + 10000) + String(rand(900000000) + 100000000).slice(0, 9),
      lorem: ds.lorem,
      subject: 'Demande de renseignements',
      number: String(1 + rand(9)),
      color: '#2563eb',
      time: `${pad(9 + rand(9))}:${pick(['00', '15', '30', '45'])}`,
      dataset: ds
    };

    // Les valeurs personnalisées par l'utilisateur ont priorité.
    if (customData) {
      for (const [k, v] of Object.entries(customData)) {
        if (typeof v === 'string' && v.trim() !== '') identity[k] = v.trim();
      }
      if (customData.firstName || customData.lastName) {
        identity.fullName = `${identity.firstName} ${identity.lastName}`.trim();
      }
    }

    return identity;
  }

  /* ------------------------------------------------------------------ */
  /* Valeurs par « type sémantique » de champ                            */
  /* ------------------------------------------------------------------ */

  /**
   * Retourne une valeur adaptée au type sémantique détecté par form-detector.
   * @param {string} semantic - ex. 'email', 'firstName', 'postalCode'…
   * @param {object} identity - identité cohérente courante
   * @param {object} [field]  - descripteur de champ (contraintes HTML5)
   */
  function valueFor(semantic, identity, field) {
    const f = field || {};
    const map = {
      civility: identity.civility,
      firstName: identity.firstName,
      lastName: identity.lastName,
      fullName: identity.fullName,
      username: identity.username,
      email: identity.email,
      emailConfirm: identity.email,
      newPassword: identity.password,
      passwordConfirm: identity.password,
      phone: identity.phone,
      mobile: identity.phone,
      address: identity.address,
      address2: identity.address2,
      streetNumber: identity.streetNumber,
      city: identity.city,
      postalCode: identity.postalCode,
      state: identity.state,
      country: identity.country,
      birthDate: identity.birthDate,
      birthDay: identity.birthDay,
      birthMonth: identity.birthMonth,
      birthYear: identity.birthYear,
      age: identity.age,
      // Filiation
      fatherFirstName: identity.fatherFirstName,
      fatherLastName: identity.fatherLastName,
      fatherFullName: identity.fatherFullName,
      motherFirstName: identity.motherFirstName,
      motherLastName: identity.motherLastName,
      motherMaidenName: identity.motherMaidenName,
      motherFullName: identity.motherFullName,
      parentsNames: identity.parentsNames,
      spouseFirstName: identity.spouseFirstName,
      emergencyContact: identity.emergencyContact,

      // Documents d'identité
      passportNumber: identity.passportNumber,
      idCardNumber: identity.idCardNumber,
      drivingLicense: identity.drivingLicense,
      nationality: identity.nationality,
      birthPlace: identity.birthPlace,
      birthCountry: identity.birthCountry,
      issueDate: identity.issueDate,
      expiryDate: identity.expiryDate,
      maritalStatus: identity.maritalStatus,

      company: identity.company,
      jobTitle: identity.jobTitle,
      website: identity.website,
      vat: identity.vat,
      siret: identity.siret,
      subject: identity.subject,
      message: identity.lorem,
      number: identity.number,
      color: identity.color,
      time: identity.time,
      date: identity.birthDateISO,
      text: identity.lorem.slice(0, 40)
    };

    let value = map[semantic];

    // Types natifs HTML5 : le navigateur impose un format strict.
    switch (f.inputType) {
      case 'date':
        value = identity.birthDateISO;
        break;
      case 'month':
        value = identity.birthDateISO.slice(0, 7);
        break;
      case 'week':
        value = `${identity.birthYear}-W${pad(1 + rand(52))}`;
        break;
      case 'time':
        value = identity.time;
        break;
      case 'datetime-local':
        value = `${identity.birthDateISO}T${identity.time}`;
        break;
      case 'color':
        value = identity.color;
        break;
      case 'range':
      case 'number': {
        const min = f.min !== undefined && f.min !== '' ? Number(f.min) : 1;
        const max = f.max !== undefined && f.max !== '' ? Number(f.max) : Math.max(min + 10, 10);
        if (semantic === 'age') value = identity.age;
        else if (semantic === 'postalCode') value = identity.postalCode;
        else value = String(Math.min(max, Math.max(min, min + rand(Math.max(1, max - min + 1)))));
        break;
      }
      case 'url':
        value = identity.website;
        break;
      case 'email':
        value = identity.email;
        break;
      case 'tel':
        if (!value) value = identity.phone;
        break;
      default:
        break;
    }

    if (value === undefined || value === null || value === '') value = identity.lorem.slice(0, 20);
    return String(value);
  }

  /**
   * Ajuste une valeur pour satisfaire les contraintes HTML5 du champ
   * (pattern, maxlength, minlength) — sans jamais tomber dans une boucle infinie.
   */
  function conform(value, field) {
    const f = field || {};
    let v = String(value);

    if (f.maxLength && f.maxLength > 0 && v.length > f.maxLength) v = v.slice(0, f.maxLength);
    if (f.minLength && v.length < f.minLength) v = v.padEnd(f.minLength, 'x');

    if (f.pattern) {
      let re = null;
      try {
        re = new RegExp('^(?:' + f.pattern + ')$', 'u');
      } catch {
        re = null;
      }
      if (re && !re.test(v)) {
        const candidate = generateFromPattern(f.pattern, v);
        if (candidate !== null && re.test(candidate)) v = candidate;
      }
    }
    return v;
  }

  /**
   * Tentative « best effort » de génération d'une chaîne satisfaisant un pattern
   * simple (classes de caractères + quantificateurs). Retourne null si trop complexe.
   */
  function generateFromPattern(pattern, hint) {
    // Heuristiques rapides pour les patterns les plus courants.
    const p = pattern.replace(/^\^|\$$/g, '');
    const quickMaps = [
      [/^\\d\{(\d+)\}$/, (m) => Array.from({ length: +m[1] }, () => rand(10)).join('')],
      [/^\[0-9\]\{(\d+)\}$/, (m) => Array.from({ length: +m[1] }, () => rand(10)).join('')],
      [/^\\d\{(\d+),(\d+)\}$/, (m) => Array.from({ length: +m[1] }, () => rand(10)).join('')],
      [/^\[A-Za-z\]\+$/, () => 'Test'],
      [/^\[a-zA-Z\]\+$/, () => 'Test']
    ];
    for (const [re, fn] of quickMaps) {
      const m = p.match(re);
      if (m) return fn(m);
    }

    // Cas fréquent : le pattern n'accepte que des chiffres → on ne garde que les chiffres du hint.
    if (/^[\\d0-9\[\]{},+*?\-]+$/.test(p)) {
      const digits = String(hint).replace(/\D/g, '') || String(rand(1e9));
      return digits;
    }
    return null;
  }

  /* ------------------------------------------------------------------ */
  /* API publique                                                        */
  /* ------------------------------------------------------------------ */

  /* ------------------------------------------------------------------ */
  /* Champs personnalisés définis par l'utilisateur                      */
  /* ------------------------------------------------------------------ */

  /**
   * Remplace les jetons d'un gabarit de valeur personnalisée :
   *   {{firstName}}      → une propriété de l'identité courante
   *   {{random:8}}       → 8 caractères alphanumériques aléatoires
   *   {{digits:6}}       → 6 chiffres aléatoires
   *   {{letters:3}}      → 3 lettres majuscules
   *   {{date}} / {{year}}→ date du jour / année courante
   *   {{timestamp}}      → horodatage court, utile pour garantir l'unicité
   */
  function expandTemplate(template, identity) {
    return String(template).replace(/\{\{\s*([a-zA-Z]+)(?::(\d+))?\s*\}\}/g, (whole, key, arg) => {
      const n = arg ? parseInt(arg, 10) : 0;
      switch (key) {
        case 'random':
          return Array.from({ length: n || 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[rand(32)]).join('');
        case 'digits':
          return Array.from({ length: n || 6 }, () => rand(10)).join('');
        case 'letters':
          return Array.from({ length: n || 3 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[rand(24)]).join('');
        case 'timestamp':
          return Date.now().toString(36).slice(-6).toUpperCase();
        case 'year':
          return String(new Date().getFullYear());
        case 'date':
          return formatDate(new Date(), (identity.dataset && identity.dataset.dateFormat) || 'DD/MM/YYYY');
        default:
          // Toute propriété de l'identité est utilisable comme jeton.
          return identity[key] !== undefined ? String(identity[key]) : whole;
      }
    });
  }

  /**
   * Retourne la valeur d'un champ personnalisé.
   * @param {object} def - { id, label, keywords, value, mode }
   *   mode : 'fixed' (valeur telle quelle) | 'template' (jetons) | 'random'
   */
  function customValue(def, identity) {
    if (!def) return '';
    const raw = def.value || '';
    if (def.mode === 'random' || (!raw && def.mode !== 'fixed')) {
      // Sans valeur saisie, on retombe sur une propriété d'identité de même nom,
      // sinon sur une chaîne aléatoire lisible.
      if (identity[def.id] !== undefined) return String(identity[def.id]);
      return expandTemplate('{{letters:2}}{{digits:6}}', identity);
    }
    if (def.mode === 'fixed') return raw;
    return expandTemplate(raw, identity);
  }

  let cachedIdentity = null;
  let cachedKey = '';

  AutoForm.DataGenerator = {
    DATASETS,
    slug,
    formatDate,

    /** Identité stable pour la session (régénérée si le pays/les données changent). */
    getIdentity(settings, forceNew) {
      const country = (settings && settings.country) || 'FR';
      const key = country + JSON.stringify((settings && settings.customData) || {});
      if (forceNew || !cachedIdentity || key !== cachedKey) {
        cachedIdentity = buildIdentity(country, settings && settings.customData);
        cachedKey = key;
      }
      return cachedIdentity;
    },

    /** Force la génération d'une nouvelle identité. */
    regenerate(settings) {
      return this.getIdentity(settings, true);
    },

    valueFor,
    conform,
    expandTemplate,
    customValue,

    /** Valeur finale prête à être écrite dans le champ. */
    generate(field, settings) {
      const identity = this.getIdentity(settings);

      // Un champ personnalisé défini par l'utilisateur est prioritaire sur
      // toute heuristique interne.
      if (field.customField) {
        return conform(customValue(field.customField, identity), field);
      }

      const raw = valueFor(field.semantic, identity, field);
      return conform(raw, field);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
