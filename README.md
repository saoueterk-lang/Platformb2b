# DzAirTicket — Portail de Billetterie Aérienne (B2B Agences & B2C Particuliers)

**DzAirTicket** est une plateforme complète et intégrée de billetterie aérienne (de type OTA & portail GDS) offrant un **accès B2C pour les particuliers** et un **portail B2B exclusif pour les agences de voyages**, comparable aux solutions comme [flyntrips.com](http://flyntrips.com), [flyntrips.pro](http://flyntrips.pro), et [ipro-booking.com](http://ipro-booking.com).

---

## 🌟 Fonctionnalités Principales

### 1. 👥 Portail Particuliers (B2C — Grand Public)
- **Moteur de recherche avancé** :
  - Billets **Aller-retour**, **Aller simple** ou **Multi-destinations**.
  - Autocomplétion intelligente par ville, pays ou code IATA avec mise en avant des **aéroports algériens** et des destinations internationales populaires.
  - Sélection interactive de la classe de voyage : *Économique Basic*, *Économique Flex (Remboursable)*, *Classe Affaires*.
  - Sélecteur du nombre de passagers (Adultes, Enfants 2-11 ans, Bébés <2 ans).
- **Affichage des tarifs en temps réel & Multi-devises** :
  - Prix en **Dinar Algérien (DZD / DA)** avec possibilité de basculer instantanément en **Euro (EUR €)** ou **Dollar (USD $)**.
  - Cartes de vols détaillées montrant les horaires, durées, compagnies (Air Algérie, Turkish Airlines, Emirates, Saudia, Air France, Transavia, Vueling, Qatar Airways...), escales et franchises bagages (ex: `1x23 kg en soute + 10 kg cabine`, `2x23 kg + 5L Zamzam`).
- **Parcours de réservation complet** :
  - Saisie des informations passeports et nationalité des passagers.
  - Options additionnelles : Choix du siège interactif, bagages excédentaires (+23 kg), assurance voyage.
  - **Paiement algérien et international** : Carte Edahabia (Algérie Poste sans frais), Carte CIB, Carte Visa / Mastercard internationale, ou réservation avec paiement en agence partenaire.
- **Confirmation PNR & E-Ticket** :
  - Génération immédiate d'un **numéro PNR** (ex: `DZA89X`) et d'un **billet E-Ticket IATA PDF** téléchargeable, imprimable et doté d'un code QR.
- **Espace "Mes Réservations"** :
  - Recherche par PNR ou nom du client pour suivre le statut de sa réservation (*Émis*, *En option*, *Annulé*), télécharger son billet ou demander une modification.

---

### 2. 🏢 Portail Agences de Voyages (B2B — DzAirTicket Pro)
- **Tableau de bord Agence (`/b2b`)** :
  - Suivi en temps réel du **Solde Crédit Agence (Wallet)** disponible en DA (ex: `2 500 000 DA` pour l'agence *Sahara Tours & Voyages*) et du plafond autorisé.
  - **Statistiques de performance** : Marge brute réalisée ce mois, nombre d'émissions IATA, nombre d'options en attente.
  - Module de **Rechargement du solde** par virement bancaire BEA/BNA, versement CCP Algérie Poste ou chèque avec reçu.
- **Moteur de tarification GDS (Tarif Net vs Tarif Client)** :
  - En mode B2B, chaque carte de vol affiche le **Tarif Net B2B agence** exclusif, la **Marge Agence configurée** (+X DA) et le **Tarif de vente Client final**.
- **Actions de réservation B2B duales** :
  - **Mise en option avec Time Limit (48h)** : Bloque le siège et crée un PNR sans débiter le crédit agence.
  - **Émission Immédiate (Billet IATA)** : Émet le billet et déduit le Tarif Net du solde crédit de l'agence.
- **Gestion de la Marge personnalisée** :
  - Configuration de la marge par défaut (montant fixe en DA ou pourcentage %).
  - Configuration spécifique par compagnie aérienne (ex: Air Algérie `+2 500 DA`, Emirates `+5 000 DA`, Turkish Airlines `+3 500 DA`). Les marges sont automatiquement appliquées aux résultats et aux billets en Marque Blanche.
- **File d'Émissions et PNRs (Queue GDS)** :
  - Tableau de toutes les réservations B2B avec filtrage par statut (*Émis*, *En option*, *Annulés*) et recherche PNR.
  - Conversion d'un PNR *En option* vers un billet *Émis* en un clic.
- **E-Ticket en Marque Blanche (White Label B2B)** :
  - Option permettant d'imprimer ou de télécharger au format PDF un billet E-Ticket avec **l'en-tête, le logo et les coordonnées de l'agence de voyages**, en affichant **uniquement le prix de vente public** (le Tarif Net agence est masqué pour le client).
- **Gestion d'équipe & Sous-comptes** :
  - Suivi des guichetiers et agents avec plafonds d'émission quotidiens.

---

### 3. 🕋 Espace Spécial Omra & Hajj (`/omra`)
- Page dédiée aux vols vers **Djeddah (JED)** et **Médine (MED)** depuis Alger, Oran et Constantine.
- Inclusion garantie des franchises bagages pèlerinage (`2x23 kg en soute + 5 litres d'eau de Zamzam`).
- Options de groupes B2B pour les agences organisatrices de pèlerinage.

---

## ✈️ Aéroports Algériens et Destinations Couvertes

### 🇩🇿 Aéroports Algériens au catalogue
- `ALG` — Alger (Aéroport International Houari Boumédiène)
- `ORN` — Oran (Aéroport Ahmed Ben Bella)
- `CZL` — Constantine (Aéroport Mohamed Boudiaf)
- `AAE` — Annaba (Aéroport Rabah Bitat)
- `BJJ` — Béjaïa (Aéroport Soummam - Abane Ramdane)
- `TLM` — Tlemcen (Aéroport Messali El Hadj)
- `TMR` — Tamanrasset (Aéroport Aguenar - Hadj Bey Akhamok)
- `QSF` — Sétif (Aéroport 8 Mai 1945)
- `GHA` — Ghardaïa (Aéroport Noumérat)
- `BSK` — Biskra (Aéroport Mohamed Khider)
- `HME` — Hassi Messaoud (Aéroport Oued Irara)

### 🌍 Principales Destinations Mondiales
- **Europe** : Paris (`ORY` / `CDG`), Istanbul (`IST` / `SAW`), Lyon (`LYS`), Marseille (`MRS`), Alicante (`ALC`), Barcelone (`BCN`), Madrid (`MAD`), Londres (`LHR`), Rome (`FCO`), Genève (`GVA`), Francfort (`FRA`).
- **Moyen-Orient** : Dubaï (`DXB`), Djeddah (`JED` — Omra), Médine (`MED`), Doha (`DOH`).
- **Amérique du Nord** : Montréal (`YUL`).
- **Afrique** : Le Caire (`CAI`), Tunis (`TUN`).

### 🛫 Compagnies Aériennes Intégrées
- `AH` — Air Algérie (Compagnie Nationale)
- `SF` — Tassili Airlines
- `AF` — Air France
- `TK` — Turkish Airlines
- `EK` — Emirates
- `QR` — Qatar Airways
- `SV` — Saudia
- `TO` — Transavia France
- `VY` — Vueling Airlines
- `TU` — Tunisair
- `MS` — EgyptAir
- `LH` — Lufthansa

---

## 🛠️ Guide de Test & Accès Démo

La plateforme est préconfigurée avec des profils de démonstration complets et des réservations initiales.

### 🔄 Comment changer de mode (B2C / B2B Pro / Admin)
Dans l'en-tête (Header) de l'application :
1. **Bouton "Particuliers"** : Active le mode B2C grand public avec prix publics et sélection d'ancillaires.
2. **Bouton "Agences B2B"** : Active le mode Agence Pro (avec l'agence *Sahara Tours & Voyages* par défaut, solde de `2 500 000 DA`, tarifs nets et marges gérables).
3. **Bouton "Admin / Démo"** : Ouvre le contrôleur d'administration pour :
   - Basculer entre 3 agences de voyages B2B (*Sahara Tours*, *Al-Quds Travel & Omra*, *El-Djazair Voyages*).
   - **Ajouter un vol GDS personnalisé** (n'importe quelle route, compagnie, appareil et tarif en DZD).
   - Réinitialiser toutes les données de démonstration.
4. **Sélecteur de devise** : Bascule instantanément entre **DZD (DA)**, **EUR (€)** et **USD ($)** sur tous les tarifs.

### 📄 Références PNR préexistantes à tester dans "Mes Réservations"
- **PNR `DZA89X`** : Vol Alger ✈ Paris CDG (Air Algérie) — Statut : **Émis (Ticketed)** — Client B2C.
- **PNR `SAH401`** : Vol Alger ✈ Istanbul (Turkish Airlines) — Statut : **Émis (Ticketed)** — Agence *Sahara Tours*.
- **PNR `SAH882`** : Vol Oran ✈ Alicante (Air Algérie) — Statut : **En option (Hold - Time Limit 48h)** — Agence *Sahara Tours*.
- **PNR `OMR991`** : Vol Alger ✈ Djeddah (Saudia - Spécial Omra) — Statut : **Émis (Ticketed)**.

---

## 🚀 Stack Technique & Architecture
- **Framework** : Next.js 14 (App Router) + React 18 + TypeScript.
- **Styles** : Tailwind CSS + Lucide Icons + conception responsive & modale imprimable en Marque Blanche.
- **Persistance locale** : `localStorage` pour conserver les réservations créées, les marges B2B modifiées, les rechargements de solde et les vols ajoutés.
- **Pages & Routes** :
  - `/` — Portail Principal unifié (B2C & B2B).
  - `/b2b` — Accès direct au Tableau de Bord Agences de Voyages B2B.
  - `/reservations` — Moteur de recherche et téléchargement d'E-Ticket par PNR.
  - `/omra` — Portail dédié aux vols Omra & Hajj.
