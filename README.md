# Bookstore

Application de catalogue de livres avec :

- **Frontend** : Angular 22 (standalone, signals, Angular Material, SSR/prerender, Vitest).
- **Backend** : Next.js 16 (App Router, route handlers REST, Zod, SQLite via `node:sqlite`, sessions cookie `HttpOnly`).

## Démarrage local

Prérequis : Node.js 22+ et npm.

### 1. Backend Next.js

```bash
cd backend
cp .env.example .env.local
npm install
npm run dev
```

L'API démarre sur `http://localhost:3000` avec une base SQLite locale (`backend/data/bookstore.db`) et 4 livres de démonstration.

### 2. Frontend Angular

Dans un autre terminal, depuis la racine :

```bash
npm install
npm start
```

Le front démarre sur `http://localhost:4200` et redirige `/api` vers le backend Next.js via `proxy.conf.json`.

## Scripts utiles

| Commande | Rôle |
|---|---|
| `npm start` | Serveur de développement Angular |
| `npm run build` | Build production Angular |
| `npm run test:run` | Tests unitaires Angular |
| `npm run serve:ssr:Bookstore` | Serveur SSR Express après build |
| `npm run api:dev` | Backend Next.js en développement |
| `npm run api:test` | Tests du backend |
| `npm run api:typecheck` | Typecheck du backend |
| `npm run api:build` | Build production du backend |
| `npm run format:check` | Vérification Prettier (front + back) |

## Architecture

```text
Bookstore/
├── src/                  # Application Angular
│   └── app/
│       ├── core/         # BookStore, Authentication, config API
│       ├── features/     # books, auth, not-found
│       └── shared/       # modèles, layout, validators
├── backend/              # API Next.js
│   ├── src/app/api/      # route handlers REST
│   ├── src/lib/          # db SQLite, auth, validation Zod, http
│   └── tests/            # tests Vitest des routes
├── proxy.conf.json       # proxy Angular /api -> localhost:3000
└── docs/                 # plan projet et archives
```

### Flux principaux

- **Livres** : Angular `BookStore` → `GET/POST/PATCH/DELETE /api/books` → SQLite. La lecture est publique, les mutations (`POST`, `PATCH`, `DELETE`) exigent une session valide ; l'interface masque les actions d'édition hors connexion.
- **Auth** : formulaires Angular → `POST /api/auth/signup|signin|signout` et `GET /api/auth/me` → cookie de session `HttpOnly`. Après une connexion ou une inscription réussie, l'utilisateur est redirigé vers `/books`.
- **404 / titres** : route wildcard Angular et `title` par route.

## Sécurité

- Mots de passe hashés avec `scrypt` + sel.
- Sessions stockées hashées, cookie `HttpOnly` (voir `backend/src/lib/auth.ts`).
- Validation Zod côté API, CORS restreint aux origines configurées.
- Création, modification et suppression de livres réservées aux utilisateurs connectés (401 sinon).
- Aucun secret commité ; utiliser `backend/.env.local`.

## Limites actuelles

- SQLite local (`node:sqlite`) ne convient pas à un déploiement serverless persistant : prévoir PostgreSQL/Turso pour la production.
- Pas encore de rate limiting, vérification d'email ni réinitialisation de mot de passe.
- L'interface est en anglais et les prix en USD.
- Le budget de bundle Angular initial reste au-dessus de 500 kB (avertissement de build).

## Documentation

- `backend/README.md` : API, endpoints, variables d'environnement.
- `AUDIT.md` : audit détaillé et dette technique restante.
- `docs/PLAN-PROJET.md` : vision alternative « Ma Biblio » (Open Library), non implémentée.
