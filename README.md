# CoVoit Campus – Projet Web (Objectif 4 : version finale)

Plateforme de covoiturage entre étudiants : publier un trajet, chercher une place selon l'horaire, la distance (km) et le prix, réserver, et suivre ses réservations.

**Groupe X** – membres : (à compléter)
SUP'COM – INDP2 – Module Technologies Web – Enseignante : Dr. Maroua Nouioua

---

## 1. Architecture

```
Navigateur  ──►  Frontend Angular 18  ──►  API REST (Node.js)  ──►  Base SQL (SQLite)
              (src/, pages + composants)    (backend/server.js)      (backend/covoit.db)
```

| Couche | Technologie | Rôle |
|---|---|---|
| Structure et style | HTML5, CSS3 | Pages, charte graphique (Objectif 2), design responsive |
| Frontend | Angular 18 (composants autonomes, routage, formulaires) | Interface dynamique |
| Backend | Node.js (module `http`), sans dépendance externe | API REST : trajets, réservations, utilisateurs |
| Base de données | **SQLite (SQL relationnel)** – `backend/schema.sql` | Stockage permanent des données |

## 2. Lancement du projet

**Prérequis** : [Node.js](https://nodejs.org) **22.13 ou plus récent** (version LTS) et npm. Vérifier avec `node -v`.

```bash
npm install            # une seule fois : installe Angular
```

### Mode développement (2 terminaux)
```bash
npm run api            # terminal 1 : API + base SQL sur http://localhost:3000
npm start              # terminal 2 : site Angular sur http://localhost:4200
```
Ouvrir **http://localhost:4200**. (`ng serve` redirige automatiquement `/api` vers le port 3000, voir `proxy.conf.json`.)

### Mode production (1 seul terminal)
```bash
npm run build          # compile le site dans dist/
npm run api            # sert l'API et le site sur http://localhost:3000
```

La base `backend/covoit.db` est créée automatiquement au premier lancement, avec les données de démonstration du fichier **`backend/seed.json`** (3 utilisateurs, 3 trajets, 1 réservation). Pour changer les données de départ, modifier ce fichier (`jours_depuis_aujourdhui` : 1 = demain), puis `npm run db:reset` et relancer l'API.
Pour la remettre à zéro : `npm run db:reset`, puis relancer `npm run api`.

## 3. Base de données SQL

Schéma complet : `backend/schema.sql`. Trois tables liées par des clés étrangères.

| Table | Contenu | Relations |
|---|---|---|
| `utilisateur` | nom, téléphone, établissement | 1 utilisateur → N trajets, N réservations |
| `trajet` | départ, arrivée, point de rendez-vous, date, heure, **distance_km**, durée, **prix_place**, places, véhicule, bagages, fumeur, public, remarque | appartient à un conducteur (`conducteur_id`) |
| `reservation` | trajet, passager, nombre de places | liée à un trajet et à un passager |

Contraintes SQL : `NOT NULL`, `CHECK` (km > 0, prix ≥ 0, 1 à 6 places, listes de valeurs), clés étrangères avec `ON DELETE CASCADE`, index sur la date et les clés étrangères.
Les **places libres** sont calculées en SQL : `places_total − SUM(nb_places)` des réservations. La réservation se fait dans une **transaction** (`BEGIN IMMEDIATE … COMMIT`) pour éviter de vendre deux fois la dernière place.

Consulter la base : ouvrir `backend/covoit.db` avec [DB Browser for SQLite](https://sqlitebrowser.org).

## 4. API REST

| Méthode et route | Rôle |
|---|---|
| `POST /api/utilisateurs` | Créer ou mettre à jour le profil |
| `GET /api/trajets` | Liste des trajets (avec conducteur et places réservées) |
| `GET /api/trajets/mes` | Trajets publiés par l'utilisateur |
| `POST /api/trajets` | Publier un trajet (validation côté serveur) |
| `DELETE /api/trajets/:id` | Supprimer son trajet |
| `GET /api/reservations` | Mes réservations |
| `POST /api/reservations` | Réserver des places |
| `DELETE /api/reservations/:id` | Annuler une réservation |

L'utilisateur est identifié par l'en-tête `X-User-Id` (pas de mot de passe dans cette version).

## 5. Ce qui a été fait pour l'Objectif 4

| Demande du sujet | Réalisation |
|---|---|
| Intégrer toutes les pages du sitemap | 5 pages : Trajets, Publier, Mes réservations, Mes trajets, Profil (`src/app/pages/`) |
| Composants modulaires réutilisables | `navbar`, `trajet-card` (carte réutilisée dans 3 pages), `skeleton`, `toast` (`src/app/components/`) |
| Routing complet | `app.routes.ts` : une route par page, redirection des adresses inconnues |
| Design uniforme (charte Objectif 2) | `src/styles.css` : couleurs, police, style « sticker » |
| Backend réel | API Node.js + base SQL SQLite connectées au frontend par `HttpClient` (`api.service.ts`) |
| Affichage, création, mise à jour de données | Publier / Réserver / Annuler / Supprimer enregistrés dans la base |
| Animations légères | Transitions CSS (apparition des pages et cartes, survol), désactivées si l'utilisateur préfère moins d'animations |
| États de chargement | Cartes « squelettes », messages d'erreur avec bouton « Réessayer », boutons désactivés pendant l'envoi |
| Navigation responsive | Menu horizontal sur ordinateur, bouton « Menu » sur mobile/tablette |
| Accessibilité | Lien « Aller au contenu », `aria-label`, `aria-current`, `aria-expanded`, `aria-live` / `role="status"` pour les notifications, `aria-busy`, icônes décoratives masquées, focus visible, contrastes élevés, `lang="fr"` |
| Optimisation | **Lazy loading** de chaque page (code splitting), préchargement en arrière-plan, budgets de taille du bundle, aucune image lourde (émojis), polices avec `preconnect` et `display=swap` |
| Qualité du code | Code commenté, composants courts, séparation pages / composants / services / modèles, Prettier (`.prettierrc`, `npm run format`) |

### Vérifier la performance (Lighthouse)
1. `npm run build`, puis `npm run api`, et ouvrir http://localhost:3000 dans Chrome.
2. Outils de développement (F12) → onglet **Lighthouse** → « Analyze page load ».
3. Noter les scores Performance, Accessibilité, Bonnes pratiques et SEO.

### Code propre (ESLint, optionnel)
`ng add angular-eslint` puis `ng lint`.

## 6. Scénario de test

1. Ouvrir `/profil`, saisir un nom et un téléphone, enregistrer.
2. Sur `/`, filtrer par départ « Ariana », réserver 1 place : les places libres diminuent.
3. `/mes-reservations` : la réservation apparaît avec le contact du conducteur ; l'annuler rend la place.
4. `/publier` : le bouton reste désactivé tant qu'un champ obligatoire manque ; publier un trajet.
5. `/mes-trajets` : le trajet apparaît ; le supprimer.
6. Arrêter l'API (Ctrl + C) et recharger `/` : un message d'erreur avec « Réessayer » s'affiche.
7. Réduire la fenêtre à moins de 760 px : le bouton « Menu » apparaît.
8. Naviguer au clavier (Tab) : lien « Aller au contenu », puis menu, puis formulaires.

## 7. Dossier `documents/`
Livrables des objectifs : cadrage fonctionnel (Objectif 1), conception, arborescence et prototypage (Objectif 2), et rendu d'avancement avec captures d'écran (Objectif 4, en Word et en PDF).

## 8. Répartition des rôles

| Membre | Rôle |
|---|---|
| (à compléter) | Frontend (pages et composants) |
| (à compléter) | Backend et base de données |
| (à compléter) | Design et accessibilité |
| (à compléter) | Tests et documentation |

## 9. Limites et évolutions
- Pas de mot de passe : le profil est identifié par un numéro (à remplacer par une vraie authentification, par exemple JWT).
- Évolutions possibles : avis et notes, messagerie, carte, notifications, hébergement en ligne.
