# AutoForm — Extension de remplissage intelligent de formulaires (Manifest V3)

Extension de navigateur qui **détecte les champs obligatoires**, les **remplit avec
des données factices cohérentes**, **identifie le bouton d'action** et **enchaîne
les étapes** d'un formulaire multi-étapes — le tout avec des garde-fous de sécurité
stricts (jamais de mot de passe existant, de carte bancaire ni de CAPTCHA).

Compatible **Chrome, Edge, Brave, Opera et Firefox**.

---

## Sommaire

- [Installation](#installation)
- [Utilisation](#utilisation)
- [Architecture](#architecture)
- [Fonctionnalités détaillées](#fonctionnalités-détaillées)
- [Sécurité](#sécurité)
- [Accessibilité](#accessibilité)
- [Configuration](#configuration)
- [Tests](#tests)
- [Banc d'essai](#banc-dessai)
- [Limites connues](#limites-connues)

---

## Installation

### Chrome / Edge / Brave / Opera

1. Ouvrir `chrome://extensions` (ou `edge://extensions`).
2. Activer le **mode développeur**.
3. **Charger l'extension non empaquetée** → sélectionner le dossier `extension/`.

### Firefox

1. Ouvrir `about:debugging#/runtime/this-firefox`.
2. **Charger un module complémentaire temporaire** → sélectionner `extension/manifest.json`.

### Archives de distribution

```bash
npm run build      # → dist/autoform-chrome-1.0.0.zip et dist/autoform-firefox-1.0.0.zip
```

Le script adapte le manifeste à chaque cible (clé `browser_specific_settings` pour
Gecko, `background.scripts` pour la compatibilité Firefox ESR).

---

## Utilisation

| Action | Comment |
| --- | --- |
| Analyser la page (sans rien modifier) | Popup → **Analyser la page** |
| Remplir le formulaire | Popup → **Remplir le formulaire** ou `Alt+Shift+F` |
| Interrompre immédiatement | Touche **Échap**, bouton **Arrêter** de la bannière, ou `Alt+Shift+S` |
| Désactiver sur le site courant | Popup → onglet **Action** → *Activée sur ce site* |
| Exclure définitivement un domaine | Popup → onglet **Sites** |

### Flux de travail

```
Page de formulaire
   ↓ scan du DOM (+ shadow DOM, + iframes, + modale active)
Détection des champs obligatoires  ─── champs sensibles écartés
   ↓ génération de données cohérentes (identité stable par session)
Remplissage champ par champ (throttling configurable)
   ↓ re-scan : les champs conditionnels apparus sont traités
Vérification : plus aucun champ obligatoire vide ?
   ↓ oui                              ↓ non → arrêt, message d'avertissement
Détection du bouton d'action (score) → confirmation → clic
   ↓ attente de stabilisation du DOM / changement d'URL
Nouvelle étape ? → on recommence     │  Message de confirmation ? → fin
```

Le clic n'a **jamais** lieu tant qu'il reste un champ obligatoire non rempli.

---

## Architecture

```
extension/
├── manifest.json           Manifest V3, permissions minimales
├── background.js           Service worker : badge, raccourcis, historique, injection
├── content-script.js       Orchestrateur : boucle multi-étapes, attente SPA, messagerie
├── popup.html / popup.js   Interface de configuration (4 onglets, sans code inline)
├── styles/
│   ├── popup.css           Interface du popup (mode sombre, focus visible)
│   └── content.css         Marqueurs discrets injectés dans la page
├── utils/
│   ├── logger.js           Journalisation + espace de noms `window.AutoForm`
│   ├── settings.js         Chargement/fusion/persistance, exclusions, surcharges par site
│   ├── data-generator.js   Générateur d'identités cohérentes (FR/US/GB/DE)
│   ├── form-detector.js    Détection des champs, du caractère obligatoire, de la sémantique
│   ├── form-filler.js      Écriture compatible React/Vue/Angular, masques, selects, radios
│   ├── button-detector.js  Scoring et clic réaliste des boutons d'action
│   └── overlay.js          Bannière d'état accessible (Shadow DOM)
├── config/settings.json    Réglages par défaut
├── _locales/{fr,en}/       Chaînes localisées
└── icons/                  16 / 32 / 48 / 128 px
```

Les modules `utils/*.js` sont des scripts classiques partageant l'objet global
`window.AutoForm` : les content scripts déclarés dans le manifeste MV3 ne peuvent
pas être des modules ES. Le service worker, lui, est bien un module (`type: "module"`).

---

## Fonctionnalités détaillées

### 1 · Détection des champs obligatoires

Un champ est considéré comme obligatoire si **au moins un** de ces indices est présent :

| Indice | Exemple |
| --- | --- |
| Attribut `required` | `<input required>` |
| `aria-required="true"` | `<input aria-required="true">` |
| Classe CSS | `required`, `mandatory`, `obligatoire`, `is-required`, `champ-obligatoire`… (sur le champ, son label ou son conteneur) |
| Astérisque | texte `*` dans le label, ou injecté via `::before` / `::after` en CSS, ou `<abbr title="obligatoire">` |
| Attributs de frameworks | `data-required`, `data-val-required` (ASP.NET), `ng-required` (Angular), `data-rule-required` (jQuery Validate) |
| Validation HTML5 | `validity.valueMissing`, `minlength > 0` |

La raison de la détection est conservée (`requiredReasons`) et affichée en infobulle
dans le popup.

**Portée du scan** : document courant, **shadow DOM ouverts** (web components),
**iframes** (via `all_frames: true`). Si une **modale** est ouverte
(`<dialog open>`, `role="dialog"`, `.modal.show`, `aria-modal="true"`), la détection
s'y restreint automatiquement.

### 2 · Remplissage intelligent

**Détection sémantique** en trois passes, de la plus fiable à la plus heuristique :

1. attribut `autocomplete` standard (`given-name`, `postal-code`, `bday`…) ;
2. type natif (`email`, `tel`, `url`, `date`, `number`, `color`…) ;
3. ~45 expressions régulières bilingues FR/EN sur le label, `aria-label`,
   `aria-labelledby`, `placeholder`, `name`, `id`, `title`, `data-testid`.

**Données générées** — une identité **cohérente et stable** par session : l'email
dérive du prénom et du nom, le code postal correspond à la ville, la date de
naissance produit un adulte de 25 à 55 ans. Localisations : `FR`, `US`, `GB`, `DE`.

```js
{
  prénom: "Sophie", nom: "Bernard",
  email: "sophie.bernard.k3f9@example.com",   // domaine RFC 2606, jamais de vrai destinataire
  téléphone: "06 42 18 90 33",                 // format du pays sélectionné
  adresse: "38 avenue Victor Hugo", ville: "Lyon", codePostal: "69002",
  dateNaissance: "14/03/1988", société: "Innovatech SARL", fonction: "Développeur"
}
```

**Respect des contraintes** : `maxlength`, `minlength`, `pattern` (avec génération
d'une valeur conforme pour les patterns courants), `min`/`max`/`step` des champs
numériques, formats natifs `date` / `month` / `week` / `time` / `datetime-local` / `color`.

**Compatibilité frameworks** : l'écriture passe par le *setter natif* du prototype
(`HTMLInputElement.prototype.value`) puis émet `input` et `change` — la seule méthode
qui met correctement à jour l'état interne de React, Vue et Angular. Si le champ
réécrit sa valeur (masque de saisie type téléphone ou IBAN), AutoForm bascule
automatiquement sur une **frappe caractère par caractère** avec `keydown`/`keyup`.

**Types spéciaux** : `<select>` (l'option la plus proche sémantiquement, jamais un
placeholder), cases à cocher (uniquement si obligatoires — les opt-in marketing
facultatifs sont laissés décochés), boutons radio (une seule option par groupe),
`contenteditable`.

### 3 · Détection des boutons

Chaque bouton candidat reçoit un **score** :

| Catégorie | Score de base | Libellés reconnus |
| --- | --- | --- |
| `next` | 100 | Suivant, Next, Continuer, Continue, Weiter, Siguiente… |
| `submit` | 95 | Valider, Submit, Envoyer, Send, Confirmer, Terminer, Enregistrer… |
| `signup` | 90 | S'inscrire, Sign up, Register, Créer un compte… |
| `login` | 85 | Se connecter, Log in, Sign in, Connexion… |
| `order` | 80 | Commander, Payer, Checkout *(nécessite `allowRisky`)* |
| `accept` | 60 | Accepter, J'accepte, OK, D'accord |

**Bonus** : `type="submit"` (+25), appartenance au formulaire ciblé (+20), présence
dans la portée active (+15), classe `btn-primary`/`cta` (+10).
**Malus** : bouton dans `<header>`/`<nav>`/`<footer>` (−40), bandeau cookies (−25),
libellé non reconnu (−30).

**Liste noire absolue** (score −1000, jamais cliqué) : Annuler, Retour, Précédent,
Supprimer, Réinitialiser, Fermer, Déconnexion, Refuser, Skip, *Supprimer mon compte*…

Seul le meilleur candidat au-dessus du **seuil de 50** est actionné. Les actions à
risque (paiement, achat, suppression) sont refusées sauf autorisation explicite.
Le clic simule une séquence complète `pointerdown → mousedown → focus → pointerup → mouseup → click`.

### 4 · Navigation multi-étapes

- **Détection de nouvelle étape** : `MutationObserver` sur tout le document, avec
  fenêtre de stabilisation (le DOM doit rester inchangé pendant `mutationSettle` ms),
  plus surveillance de `popstate`, `hashchange` et de l'URL — couvre les SPA React,
  Vue et Angular et la validation AJAX.
- **Empreinte du formulaire** : comparée avant/après le clic pour distinguer une
  vraie nouvelle étape d'une simple erreur de validation.
- **Champs conditionnels** : après chaque passe de remplissage, un re-scan traite
  les champs apparus (ex. « Professionnel » → SIRET + TVA).
- **Arrêt** : message de confirmation détecté (« Merci », « Confirmation », « Votre
  demande a bien été… »), absence de nouvelle étape, CAPTCHA, limite `maxSteps`
  (10 par défaut) ou interruption utilisateur.

### 5 · Cases personnalisées

Onglet **Données**. Sous les cases prédéfinies (Prénom, Nom, E-mail…), une liste
déroulante **« Ajouter une case »** permet d'en créer de nouvelles : passeport,
prénom de la mère, nom du père, etc. La case ajoutée apparaît **dans la même
grille**, avec le même aspect que Prénom ou Nom :

```
┌─────────────────────────┬─────────────────────────┐
│ Prénom                  │ Nom                     │
│ [ Sophie              ] │ [ Bernard             ] │
├─────────────────────────┼─────────────────────────┤
│ Numéro de passeport ⚙ ✕ │ Prénom de la mère  ⚙ ✕ │
│ [ 22FR98765X          ] │ [ Fatima              ] │
└─────────────────────────┴─────────────────────────┘
      ↑ vous tapez votre valeur ici
```

- **Vous saisissez une valeur** → elle est écrite telle quelle dans le formulaire.
- **Vous laissez la case vide** → une valeur cohérente est générée automatiquement
  (le placeholder indique le format attendu, ex. `Ex. 19AB45678C — vide = généré`).
- **✕** retire la case. **⚙** déplie deux réglages avancés : le libellé affiché et
  les **mots-clés** grâce auxquels AutoForm repère le champ sur les formulaires.

**13 cases proposées** : passeport, CNI, permis de conduire, prénom/nom du père,
prénom/nom de la mère, nom de jeune fille, lieu de naissance, nationalité,
situation de famille, personne à prévenir, numéro de dossier. Le bouton
**« Autre… »** crée une case entièrement libre.

#### Mots-clés de détection

Ils déterminent sur quels champs HTML la case s'applique : séparés par des
virgules (`passeport, passport, n° passeport`), ou sous forme d'expression
régulière entre barres obliques (`/n[°o]\s*passeport/`). En cas de
correspondance multiple, c'est le **mot-clé le plus long** qui gagne — « nom de
la mère » l'emporte donc sur « nom ».

#### Valeurs dynamiques (optionnel)

Une valeur peut contenir des jetons, développés à chaque remplissage :

| Jeton | Résultat |
| --- | --- |
| `{{digits:6}}` | 6 chiffres aléatoires |
| `{{letters:3}}` | 3 lettres majuscules |
| `{{random:8}}` | 8 caractères alphanumériques |
| `{{timestamp}}` | horodatage court (garantit l'unicité) |
| `{{date}}` / `{{year}}` | date du jour / année courante |
| `{{motherFirstName}}`, `{{passportNumber}}`, `{{birthPlace}}`… | propriété de l'identité générée |

Exemple : `Dossier AB-{{digits:4}}` → `Dossier AB-7412`. Le mode (fixe, gabarit ou
aléatoire) est déduit automatiquement de ce que vous saisissez.

#### Filiation et documents d'identité en natif

Ces catégories sont reconnues **sans configuration** : prénom/nom du père et de la
mère, nom de jeune fille, parents, conjoint, personne à prévenir, lieu et pays de
naissance, nationalité, situation de famille, dates de délivrance et d'expiration.
Les identités générées sont **cohérentes entre elles** : le père porte le nom de
famille de l'enfant, la mère un nom de jeune fille distinct, et l'expiration d'un
document est toujours postérieure à sa délivrance.

### 6 · Options

Popup à 4 onglets — **Action** (activation globale/par site, mode manuel ou
automatique), **Options** (comportement, sécurité, 6 délais réglables),
**Données** (localisation, 10 champs prédéfinis, champs personnalisés, aperçu
d'identité), **Sites** (domaines exclus, historique des 50 dernières sessions).

---

## Sécurité

| Garde-fou | Comportement |
| --- | --- |
| Mot de passe **actuel** | **Jamais rempli**, sans exception (`autocomplete="current-password"` ou libellé « actuel / ancien / current ») |
| Mot de passe de création | Ignoré par défaut ; peut être activé dans les options |
| Carte bancaire, CVV, IBAN, BIC, RIB | **Jamais remplis** (`cc-*`, motifs FR/EN) |
| CAPTCHA (reCAPTCHA, hCaptcha, Turnstile) | **Jamais résolu** ; la session s'arrête et l'utilisateur est prévenu |
| Numéro de sécurité sociale, OTP, 2FA, code PIN, clés d'API | **Jamais remplis**, aucune option ne les débloque |
| Passeport, CNI, permis de conduire | Bloqués **par défaut** ; déblocables via *Options → Autoriser les documents d'identité*, ou par l'ajout d'un champ personnalisé correspondant (consentement explicite) |
| Champs pot-de-miel | Détectés et laissés vides (les remplir trahirait un robot) |
| Boutons destructeurs ou payants | Jamais cliqués automatiquement |
| Motifs personnalisés | Liste noire éditable dans `config/settings.json` |

**Autres mesures**

- **Permissions minimales** : `storage`, `activeTab`, `scripting`. **Aucune
  `host_permission` accordée par défaut** — l'accès à une page est obtenu via
  `activeTab`, donc uniquement sur action explicite de l'utilisateur.
- **Notification préalable** : une bannière demande confirmation avant le premier
  remplissage et avant chaque clic (option `notifyBeforeAction`, active par défaut).
- **Interruption garantie** : `Échap`, bouton *Arrêter*, ou `Alt+Shift+S`, à tout moment.
- **Aucune exfiltration** : aucune requête réseau sortante, aucune télémétrie.
  Tout reste dans `storage.local`. Les emails générés utilisent `example.com`
  (domaine réservé par la RFC 2606 : aucun message n'atteindra jamais quiconque).
- **CSP MV3 respectée** : aucun script inline, aucun `eval`, aucune dépendance CDN
  (le générateur remplace Faker.js, non chargeable dans un content script MV3).
- **Isolation** : l'interface injectée vit dans un Shadow DOM ; la page hôte n'est
  jamais polluée au-delà de deux attributs `data-autoform-*`.

---

## Accessibilité

- Bannière d'état en `role="status"` / `aria-live="polite"` : annoncée par les
  lecteurs d'écran **sans voler le focus**.
- Popup entièrement navigable au clavier : onglets ARIA (`tablist`/`tab`/`tabpanel`)
  avec flèches, `Home`/`End` ; `focus-visible` de 3 px sur tous les contrôles ;
  région `aria-live` dédiée aux annonces.
- Contrastes conformes **WCAG 2.1 AA**, mode sombre automatique
  (`prefers-color-scheme`), animations désactivées si `prefers-reduced-motion`.
- Cibles tactiles ≥ 32 px, `<fieldset>`/`<legend>` pour les groupes, tous les
  contrôles associés à un `<label>` explicite.
- Le détecteur exploite les attributs d'accessibilité de la page hôte
  (`aria-label`, `aria-labelledby`, `aria-describedby`, `aria-required`), ce qui
  **récompense les sites bien balisés**.

---

## Configuration

Réglages par défaut : [`extension/config/settings.json`](extension/config/settings.json).

```jsonc
{
  "enabled": true,
  "mode": "manual",            // "manual" (confirmation) | "auto" (autonome)
  "requiredOnly": true,        // ne remplir que les champs obligatoires
  "clickButtons": true,
  "multiStep": true,
  "maxSteps": 10,
  "fillIframes": true,
  "notifyBeforeAction": true,
  "delays": {
    "betweenFields": 120,      // throttling entre deux champs
    "beforeClick": 800,
    "afterClick": 1500,
    "mutationSettle": 700,     // stabilisation du DOM avant de valider l'étape
    "maxWaitForStep": 12000
  },
  "country": "FR",             // FR | US | GB | DE
  "excludedDomains": ["bank", "paypal.com", "stripe.com", "accounts.google.com"],
  "siteOverrides": { "exemple.com": { "enabled": false, "mode": "auto" } },
  "customData": { "firstName": "", "email": "" },
  "security": { "skipPasswordFields": true, "skipPaymentFields": true }
}
```

---

## Tests

```bash
npm install     # jsdom (unique dépendance, en dev)
npm test        # 143 tests unitaires
npm run lint    # syntaxe, JSON, CSP, cohérence du manifeste
```

Couverture (`tests/run-tests.mjs`) :

| Suite | Ce qui est vérifié |
| --- | --- |
| Champs obligatoires | `required`, `aria-required`, classe CSS, astérisque, `minlength`, champs facultatifs |
| Sémantique | prénom, nom, email, code postal, date de naissance, société, confirmation d'email, mobile, pays |
| Sécurité | mot de passe actuel, carte, CVV, IBAN, CAPTCHA, pot-de-miel, mot de passe de création |
| Générateur | format email/téléphone/CP/date par pays, cohérence prénom↔email, stabilité de session, `pattern`, `maxlength`, bornes numériques, données personnalisées |
| Remplissage | texte, email, select, checkbox obligatoire vs newsletter, `pattern`, textarea, radio, émission `input`/`change`, interruption |
| Boutons | choix de « Continuer », rejet de « Annuler », pénalité de la barre de nav, refus des boutons de paiement, clic réel |
| Modales & dynamique | restriction à la modale ouverte, exclusion des champs cachés/désactivés/en lecture seule/déjà remplis |
| Réglages | exclusions, surcharges par site, fusion profonde |
| Filiation | prénom/nom du père et de la mère, nom de jeune fille, lieu de naissance, nationalité, situation de famille ; cohérence des liens (père ↔ nom de famille, expiration > délivrance) |
| Documents d'identité | passeport/CNI bloqués par défaut, débloqués par l'option, OTP et carte bancaire bloqués en toutes circonstances |
| Cases personnalisées | détection par mot-clé et par regex, priorité au mot-clé le plus long, valeur saisie écrite telle quelle, case vide → génération, bascule automatique fixe/gabarit/aléatoire, développement des jetons |
| Libellés ambigus | non-régression : « Nom » vs « Nom complet » vs « Nom de la société », « Carte d'identité » vs « carte bancaire », « shipping » vs « code PIN » |
| Popup | ajout d'une case dans la grille, case créée vide et prête à la saisie, placeholder d'exemple, mots-clés repliés, enregistrement de la saisie, refus des doublons, suppression, accessibilité (aria-label, aria-expanded) |
| Manifeste | MV3, service worker, permissions minimales, zéro `host_permission`, fichiers référencés, clé Gecko |

### Scénarios de la spécification

| Test demandé | Statut | Couverture |
| --- | --- | --- |
| Formulaires simples (contact, inscription) | ✅ | tests unitaires + démo 1–2 |
| Formulaires multi-étapes | ✅ | démo 3 (wizard 3 étapes) |
| reCAPTCHA (non résolu) | ✅ | test unitaire + démo 6 |
| Validation AJAX | ✅ | démo 4 |
| SPA (React/Vue/Angular) | ✅ | setter natif + `MutationObserver` + démo 9 |
| Champs dynamiques après sélection | ✅ | re-scan + démo 5 |

---

## Banc d'essai

```bash
npx --yes http-server demo -p 8080     # ou : python3 -m http.server 8080 --directory demo
```

Dix cas de test sur `http://localhost:8080` : contact simple, inscription avec
contraintes HTML5, wizard 3 étapes, validation AJAX, champs conditionnels,
reCAPTCHA, données bancaires (doivent rester vides), modale `<dialog>`, rendu SPA
avec `pushState`, formulaire en iframe, et **dossier administratif** (filiation,
passeport, CNI, OTP) pour valider les champs personnalisés.

---

## Limites connues

- Les **shadow DOM fermés** (`mode: "closed"`) sont inaccessibles à toute extension.
- Les **iframes cross-origin sandboxées** sans `allow-scripts` ne peuvent pas être traitées.
- Les **CAPTCHA ne sont jamais résolus** : c'est un choix de conception assumé.
- Les composants « select » entièrement personnalisés (div + liste virtuelle sans
  `<select>` sous-jacent) ne sont pas gérés à ce stade.
- Sous Firefox, MV3 avec `service_worker` requiert la version 121+ ; le build
  Firefox retombe sur `background.scripts` pour les versions antérieures.

---

## Licence

MIT — à n'utiliser que sur des formulaires que vous êtes autorisé à tester
(environnements de recette, vos propres sites). L'usage sur des services tiers
sans autorisation peut enfreindre leurs conditions d'utilisation.
