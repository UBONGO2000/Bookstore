# Bookstore

Application full-stack de gestion de catalogue de livres : catalogue public, création de compte, authentification par session et CRUD de livres protégé.

**Frontend Angular 22** · **API Next.js 16** · **Turso/libSQL** · **Déployé sur Vercel** · **Tests Vitest**

## Démo en ligne

- **Application** : https://bookstore-web-pink.vercel.app
- **API** : https://bookstore-api-eight-bice.vercel.app/api/health
- **Compte de démonstration** :
  - Email : `demo@bookstore.dev`
  - Mot de passe : `Demo1234!`

> ⚠️ Le compte de démonstration est **partagé publiquement** et l’application n’a pas encore de rôles : toute personne connectée peut créer, modifier ou supprimer des livres. Ne pas y stocker de données sensibles. Voir [Limites et compromis](#limites-et-compromis).

## Fonctionnalités

- **Catalogue public** : liste des livres accessible sans connexion, responsive (tableau sur desktop, cartes sous 640 px).
- **CRUD complet** : création, édition et suppression via une boîte de dialogue Material, avec validation côté client et côté API.
- **Authentification réelle** : inscription, connexion, déconnexion, restauration de session et redirection vers `/books` après connexion ou inscription.
- **Session sécurisée** : mot de passe hashé avec `scrypt` + sel, token de session aléatoire stocké hashé en SHA-256, cookie `HttpOnly`.
- **Gestion protégée** : les mutations (`POST`, `PATCH`, `DELETE`) exigent une session valide ; l’interface masque les actions de gestion hors connexion et redirige vers `/auth/signin`.
- **États de l’interface** : chargement, erreur, catalogue vide, messages de validation et retours d’erreur API.
- **Accessibilité et responsive** : navigation clavier, `focus-visible`, labels et `aria-*`, `aria-live`, `prefers-reduced-motion`, header mobile, footer adapté à l’état de session.
- **Recherche de route inconnue** : page 404 dédiée et titres de page par route.

## Compte de test

Le compte suivant est disponible dans la base de production **Turso** :

| Email | Mot de passe |
|---|---|
| `demo@bookstore.dev` | `Demo1234!` |

Il permet de tester immédiatement le parcours connecté : bouton **Add New Book**, édition, suppression et déconnexion.

## Stack technique et justifications

| Couche | Technologie | Pourquoi ce choix |
|---|---|---|
| Frontend | **Angular 22** standalone, signals, `inject()`, lazy loading | Framework structurant pour une application à plusieurs routes, avec un socle moderne sans NgModules et des composants isolés. |
| UI | **Angular Material** + SCSS | Composants accessibles et cohérents (dialog, table, boutons, formulaires) pour livrer vite une interface professionnelle, avec styles personnalisés pour le responsive et l’identité visuelle. |
| Rendu | **SSR Angular + prerender** activés | Le build Angular prérend `/books`, `/auth/signin` et `/auth/signup`, avec fallback serveur pour les autres routes. Sur Vercel, le frontend est servi en statique pour rester simple, rapide et sans serveur Node dédié. |
| Backend | **Next.js 16** App Router, Route Handlers REST | Permet de garder une API TypeScript légère, colocalisée et déployable directement en fonctions serverless Vercel, sans monter un serveur Express séparé. |
| Validation | **Zod 4** | Validation runtime des entrées et typage TypeScript inféré depuis les schémas, pour rejeter les payloads invalides avant d’atteindre la base. |
| Base de données | **`@libsql/client`** avec SQLite local en dev et **Turso/libSQL** en production | Même dialecte SQL en local et en ligne, aucune base à installer pour développer, et persistance adaptée aux fonctions serverless de Vercel (contrairement à un fichier SQLite local). |
| Authentification | `node:crypto` (`scrypt`, SHA-256, `randomBytes`), sessions en base | Pas de dépendance externe lourde, mots de passe salés et ralentis, sessions révocables côté serveur et token stocké hashé. |
| Tests | **Vitest 5**, `jsdom`, `HttpTestingController` | Exécution rapide des tests unitaires front et back, sans navigateur ni base externe pour la majorité des vérifications. |
| Qualité | TypeScript strict, **Prettier**, `tsc --noEmit` | Détecter les erreurs tôt, garder un formatage homogène et sécuriser les types côté API et frontend. |
| Hébergement | **Vercel** (deux projets) + **Turso** | Déploiement continu depuis GitHub, environnements de prévisualisation et fonctions serverless. Le frontend proxifie `/api/*` vers l’API pour conserver des cookies first-party. |

## Architecture

```text
Navigateur
│
├── Angular 22 (Vercel — statique)
│   ├── /books, /auth/signin, /auth/signup, 404
│   ├── AuthenticationService + BookStore
│   └── /api/* ── réécriture Vercel ──▶ API Next.js (Vercel Functions)
│                                           ├── Route Handlers REST
│                                           ├── Validation Zod
│                                           ├── Auth (scrypt + sessions)
│                                           └── @libsql/client ──▶ Turso
│
└── Développement local
    ng serve :4200 ── proxy /api ──▶ next dev :3000 ──▶ SQLite local
```

### Pourquoi le proxy `/api` du frontend ?

Le frontend et l’API sont deux projets Vercel distincts. Le navigateur appelle donc toujours `https://<frontend>/api/*`, et Vercel réécrit ces requêtes vers le backend. Cela apporte :

- des **cookies first-party** (pas de cookies tiers bloqués par Safari ou les navigateurs restrictifs) ;
- aucun besoin de CORS pour l’usage normal ;
- une URL d’API unique et transparente côté Angular.

Le backend reste autonome et peut être appelé directement avec CORS configuré via `CORS_ORIGINS`.

### Structure du dépôt

```text
Bookstore/
├── src/                         # Application Angular
│   └── app/
│       ├── core/
│       │   ├── config/          # API_BASE_URL (runtime config)
│       │   └── services/        # Authentication, BookStore, erreurs API
│       ├── features/
│       │   ├── books/           # Liste, tableau/cartes, formulaire livre
│       │   ├── auth/            # Sign in, sign up, formulaires
│       │   └── not-found/       # Page 404
│       └── shared/
│           ├── layout/          # Header et footer
│           ├── models/          # Types Book, User, Auth
│           └── validators/      # Validateurs de formulaires
├── backend/                     # API Next.js
│   ├── src/app/api/             # Route handlers REST (/api/books, /api/auth…)
│   ├── src/lib/                 # db libSQL, auth, books, validation Zod, http
│   └── tests/                   # Tests Vitest des routes et de l’auth
├── scripts/                     # Runtime config + préparation build Vercel
├── proxy.conf.json              # Proxy Angular /api -> localhost:3000
├── vercel.json                  # Build statique + réécritures /api et SPA
└── public/runtime-config.js     # Configuration API générée au build
```

### Frontend Angular

- Composants **standalone** organisés par fonctionnalité (`features/books`, `features/auth`).
- Routes chargées en lazy loading via `loadChildren` / `loadComponent`.
- État local avec **signals**, services `providedIn: 'root'`, injection via `inject()`.
- Formulaires réactifs typés et validators personnalisés.
- `AuthenticationService` : signup, signin, signout, `/auth/me` et signal `user`.
- `BookStore` : CRUD HTTP avec `withCredentials: true`, gestion des états chargement/erreur.
- `API_BASE_URL` lit `globalThis.__BOOKSTORE_CONFIG__.apiBaseUrl`, généré par `scripts/write-runtime-config.mjs` (`/api` par défaut).

### Backend Next.js

Les routes concernées (`/api/health`, `/api/books`, `/api/books/:id`, `/api/auth/me`) sont déclarées `force-dynamic` pour éviter toute mise en cache des données :

- **Routes** : validation Zod, vérification de session, réponse JSON normalisée ou erreur structurée.
- **`src/lib/auth.ts`** : hash `scrypt`, vérification en temps constant, création/lecture/suppression de session, helpers cookie.
- **`src/lib/books.ts`** : requêtes SQL et mapping base → DTO.
- **`src/lib/http.ts`** : CORS par liste blanche, réponses JSON, préflight `OPTIONS`, format d’erreur.
- **`src/lib/db.ts`** : schéma, seed idempotent, connexion Turso ou fichier SQLite local.

### Modèle de données

| Table | Rôle |
|---|---|
| `books` | Livres : titre, auteur, genre, prix, date de publication, ISBN unique, description, pages, couverture, timestamps. |
| `users` | Comptes : email unique, prénom/nom, coordonnées optionnelles, hash de mot de passe. |
| `sessions` | Sessions : hash SHA-256 du token, utilisateur, expiration (7 jours), date de création. |
| `meta` | Drapeau d’initialisation du seed (`books_seeded`). |

Le schéma est créé automatiquement au premier appel API, puis les 4 livres de démonstration sont insérés avec `INSERT OR IGNORE`.

### Flux d’authentification

1. `POST /api/auth/signup` ou `POST /api/auth/signin` valide le payload avec Zod.
2. Le mot de passe est vérifié ou hashé avec `scrypt` et un sel aléatoire.
3. L’API génère un token aléatoire de 32 octets, stocke son hash SHA-256 en base et renvoie un cookie `bookstore_session` :
   - `HttpOnly`
   - `SameSite=Lax` par défaut (`COOKIE_SAME_SITE=none` possible pour du cross-site)
   - `Secure` en production
   - durée de 7 jours
4. Angular envoie les requêtes avec `withCredentials: true` ; au démarrage, `AuthenticationService` appelle `GET /api/auth/me` pour restaurer la session.
5. `POST /api/auth/signout` supprime la session en base et efface le cookie.

### Flux des livres

| Action | Frontend | API |
|---|---|---|
| Lire le catalogue | `GET /api/books` public | Aucune session requise |
| Créer un livre | Bouton affiché uniquement connecté, sinon redirection vers `/auth/signin` | `POST /api/books` → `401 UNAUTHENTICATED` sans session |
| Modifier un livre | Colonnes d’actions masquées hors connexion | `PATCH /api/books/:id` → `401` sans session |
| Supprimer un livre | Dialogue de confirmation, masqué hors connexion | `DELETE /api/books/:id` → `401` sans session |

## API REST

| Méthode | Route | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | Non | Statut du service |
| `GET` | `/api/books` | Non | Liste des livres |
| `POST` | `/api/books` | Oui | Crée un livre |
| `GET` | `/api/books/:id` | Non | Détail d’un livre |
| `PATCH` | `/api/books/:id` | Oui | Mise à jour partielle (champs optionnels effaçables avec `null`) |
| `DELETE` | `/api/books/:id` | Oui | Supprime un livre (`204`) |
| `POST` | `/api/auth/signup` | Non | Crée un compte et ouvre une session |
| `POST` | `/api/auth/signin` | Non | Connexion et ouverture de session |
| `POST` | `/api/auth/signout` | Non | Ferme la session et efface le cookie |
| `GET` | `/api/auth/me` | Oui | Utilisateur courant |

Format d’erreur :

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request body.",
    "details": { "issues": [] }
  }
}
```

Codes principaux : `UNAUTHENTICATED`, `INVALID_CREDENTIALS`, `EMAIL_ALREADY_EXISTS`, `ISBN_ALREADY_EXISTS`, `BOOK_NOT_FOUND`, `VALIDATION_ERROR`.

## Démarrage local

Prérequis : **Node.js 22+** et npm.

### 1. Backend Next.js

```bash
cd backend
cp .env.example .env.local
npm install
npm run dev
```

L’API démarre sur `http://localhost:3000` avec une base SQLite locale dans `backend/data/bookstore.db` et les livres de démonstration.

### 2. Frontend Angular

Dans un autre terminal, depuis la racine :

```bash
npm install
npm start
```

Le frontend démarre sur `http://localhost:4200` et redirige `/api` vers `http://localhost:3000` via `proxy.conf.json`.

### Variables d’environnement

**Backend (`backend/.env.local` ou variables Vercel)** :

| Variable | Défaut | Rôle |
|---|---|---|
| `TURSO_DATABASE_URL` | — | URL Turso (`libsql://...`), prioritaire sur le fichier local |
| `TURSO_AUTH_TOKEN` | — | Token Turso |
| `DATABASE_PATH` | `./data/bookstore.db` | Fichier SQLite local en dev/test |
| `CORS_ORIGINS` | `http://localhost:4200` | Origines autorisées, séparées par des virgules |
| `COOKIE_SAME_SITE` | `lax` | `none` pour du cross-site HTTPS, `lax` derrière le proxy same-origin |

**Frontend (build)** :

| Variable | Défaut | Rôle |
|---|---|---|
| `API_BASE_URL` | `/api` | Base des appels API, injectée dans `runtime-config.js` au build |

## Déploiement Vercel

L’application est déployée en deux projets Vercel reliés au dépôt GitHub :

| Projet | Dossier | URL de production | Rôle |
|---|---|---|---|
| `bookstore-web` | racine | https://bookstore-web-pink.vercel.app | Frontend Angular statique + réécriture `/api` et fallback SPA |
| `bookstore-api` | `backend/` | https://bookstore-api-eight-bice.vercel.app | API Next.js + accès Turso |

### Configuration Vercel

- **Frontend** : `vercel.json` désactive la détection de framework, lance `npm run build:vercel`, sert `dist/Bookstore/browser` et applique deux réécritures :
  - `/api/:path*` → `https://bookstore-api-eight-bice.vercel.app/api/:path*`
  - `/(.*)` → `/index.html` pour les routes SPA.
- **Backend** : Root Directory = `backend`, framework Next.js, `backend/vercel.json` force `npm run build` et `.next` (pour ne pas hériter du `vercel.json` Angular de la racine). Variables de production : `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `CORS_ORIGINS=https://bookstore-web-pink.vercel.app`, `COOKIE_SAME_SITE=lax`.
- **Base** : schéma et seed initialisés automatiquement dans Turso au premier appel.

### Redéploiement

Chaque push sur `master` déclenche automatiquement le CI GitHub Actions et les déploiements Vercel des deux projets. Pour relancer un déploiement sans nouveau commit, utiliser **Deployments → Redeploy** dans le dashboard Vercel du projet concerné.

L’URL `https://bookstore-api-eight-bice.vercel.app` est l’alias de production stable du backend ; les déploiements suivants conservent cet alias. Si cet alias change, mettre à jour la destination `/api/:path*` dans `vercel.json` à la racine.

## Scripts utiles

| Commande | Rôle |
|---|---|
| `npm start` | Serveur de développement Angular |
| `npm run build` | Build production Angular |
| `npm run build:vercel` | Génère la config runtime, build Angular et prépare `index.html` pour Vercel |
| `npm run test:run` | Tests unitaires Angular |
| `npm run serve:ssr:Bookstore` | Serveur SSR Express après build |
| `npm run api:dev` | Backend Next.js en développement |
| `npm run api:test` | Tests backend |
| `npm run api:typecheck` | Typecheck backend |
| `npm run api:build` | Build production backend |
| `npm run format` | Formate le code avec Prettier |
| `npm run format:check` | Vérifie le formatage |

## Tests et qualité

| Vérification | Résultat |
|---|---|
| Tests Angular (`npm run test:run`) | **92 tests / 92**, 15 fichiers |
| Tests backend (`npm run api:test`) | **16 tests / 16** |
| Typecheck backend (`npm run api:typecheck`) | OK |
| Build frontend (`npm run build:vercel`) | OK — prérendu 3 routes, `index.html` statique généré |
| Build backend (`npm run api:build`) | OK |
| Formatage (`npm run format:check`) | OK |
| Parcours production vérifié | Health, catalogue, `401` sans session, inscription → session → création → suppression → déconnexion |

Les tests couvrent notamment : health, CORS et préflight, lecture publique, refus des mutations sans session, création/validation/ISBN dupliqué, mise à jour partielle et suppression, signup/signin/signout, cookie `HttpOnly`, `/me` et invalidation de session.

## Limites et compromis

- **Pas de rôles ni de permissions fines** : tout utilisateur connecté peut gérer tous les livres. Le compte de démonstration partagé peut donc modifier le catalogue public.
- **Pas de rate limiting** sur les routes d’authentification, ni vérification d’email, ni réinitialisation de mot de passe, ni suppression de compte.
- **Pas de recherche, filtres, tri serveur, pagination ni page détail** : le catalogue charge tous les livres.
- **Interface en anglais et prix en USD** : choix hérité du projet, non internationalisé.
- **Pas encore de tests end-to-end navigateur** (Playwright) ni de mesure automatisée Lighthouse/axe.
- **Budget bundle Angular** : le build initial est d’environ 566 kB pour un avertissement à 500 kB ; le découpage lazy des routes limite déjà le chargement initial, mais Angular Material et le thème représentent une part importante du bundle.
- **Initialisation du schéma** : les insertions de seed sont idempotentes, mais l’initialisation n’est pas verrouillée contre des démarrages totalement simultanés.
- **SQLite local** : pratique en développement, mais non persistant sur Vercel ; la production dépend de Turso.
- **Build SSR** : disponible côté Angular, mais le déploiement Vercel actuel sert la sortie navigateur statique.

## Pistes d’évolution

1. **Recherche et filtres** (titre, auteur, genre) avec paramètres API et pagination.
2. **Page détail d’un livre** et éventuellement couvertures/images.
3. **Rôles et propriété des livres** (admin/éditeur) pour protéger la démo et limiter les mutations.
4. **Tests Playwright** des parcours critiques et audits Lighthouse/axe en CI.
5. **Sécurité** : rate limiting, vérification d’email, réinitialisation de mot de passe, politique de mot de passe renforcée.
6. **Performance** : réduire le bundle initial, vérifier les budgets et le rendu mobile.
7. **Produit** : étagères/favoris, historique ou recommandations à partir du catalogue existant.

