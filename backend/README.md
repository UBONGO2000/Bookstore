# Bookstore API — Next.js

Backend REST de l'application Angular **Bookstore**, construit avec **Next.js 16 (App Router)**, TypeScript, Zod et **`@libsql/client`** (fichier SQLite local en développement, base Turso/libSQL en production).

## Démarrage

```bash
cd backend
cp .env.example .env.local
npm install
npm run dev
```

L'API écoute sur `http://localhost:3000`. Le front Angular (`npm start`) redirige `/api` vers cette adresse grâce à `proxy.conf.json`.

## Scripts

```bash
npm run dev         # serveur de développement (port 3000)
npm run build       # build de production Next.js
npm run start       # serveur de production
npm run typecheck   # tsc --noEmit
npm test            # tests Vitest des route handlers
npm run test:watch
```

## Variables d'environnement

| Variable | Défaut | Rôle |
|---|---|---|
| `TURSO_DATABASE_URL` | — | URL Turso/libSQL (`libsql://...`) ; prioritaire sur `DATABASE_PATH` |
| `TURSO_AUTH_TOKEN` | — | Token d'accès Turso |
| `DATABASE_PATH` | `./data/bookstore.db` | Fichier SQLite local si Turso n'est pas configuré |
| `CORS_ORIGINS` | `http://localhost:4200` | Origines autorisées, séparées par des virgules |
| `COOKIE_SAME_SITE` | `lax` | `none` pour des cookies cross-site (HTTPS obligatoire) ; `lax` suffit via la réécriture same-origin du frontend |

En production sur Vercel, définir `TURSO_DATABASE_URL` et `TURSO_AUTH_TOKEN`. Le schéma et les livres de démonstration sont initialisés automatiquement au premier accès. Sans Turso, le fichier local n'est pas persistant sur Vercel.

### Déploiement Vercel

Le projet Vercel `bookstore-api` est relié au dépôt GitHub avec **Root Directory = `backend`** et le fichier `backend/vercel.json` (framework Next.js, build `npm run build`). Chaque push sur `master` déclenche un déploiement ; un redéploiement manuel peut être lancé depuis l’onglet **Deployments** du dashboard Vercel.

Variables de production à définir dans **Settings → Environment Variables** :

```bash
npx vercel env add TURSO_DATABASE_URL production
npx vercel env add TURSO_AUTH_TOKEN production
npx vercel env add CORS_ORIGINS production
npx vercel env add COOKIE_SAME_SITE production
```

Avec la configuration racine (`vercel.json`), le frontend proxifie `/api/:path*` vers ce backend : les cookies restent first-party et `COOKIE_SAME_SITE=lax` convient.

## Endpoints

### Livres

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/books` | Liste tous les livres (public) |
| `POST` | `/api/books` | Crée un livre (session requise) |
| `GET` | `/api/books/:id` | Détail d'un livre (public) |
| `PATCH` | `/api/books/:id` | Mise à jour partielle (session requise) |
| `DELETE` | `/api/books/:id` | Supprime un livre (session requise) |

Les opérations d'écriture (`POST`, `PATCH`, `DELETE`) exigent une session valide via le cookie `bookstore_session` et répondent `401 UNAUTHENTICATED` sinon. La lecture reste publique.

Les champs `description`, `pageCount` et `coverImageUrl` acceptent `null` pour être effacés. L'ISBN est normalisé (sans tirets ni espaces) et unique. Les dates utilisent le format `YYYY-MM-DD`.

### Authentification

| Méthode | Route | Description |
|---|---|---|
| `POST` | `/api/auth/signup` | Crée un compte et ouvre une session |
| `POST` | `/api/auth/signin` | Connexion, crée une session |
| `POST` | `/api/auth/signout` | Ferme la session |
| `GET` | `/api/auth/me` | Utilisateur courant |

Les mots de passe sont hashés avec `scrypt` + sel aléatoire. Les sessions sont stockées en base et portées par un cookie `HttpOnly`, `SameSite=Lax` (configurable), `Secure` en production. Le token de session est stocké hashé en SHA-256.

### Santé

`GET /api/health` → `{ "status": "ok", "service": "bookstore-api" }`

## Format des réponses

Succès :

```json
{ "books": [] }
{ "book": {} }
{ "user": {} }
```

Erreur :

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request body.",
    "details": { "issues": [] }
  }
}
```

## Limites connues

- En local, `DATABASE_PATH` suffit ; sur Vercel, une base Turso persistante est obligatoire. L'initialisation du schéma n'est pas verrouillée contre des démarrages totalement simultanés (les insertions de seed sont idempotentes).
- Aucun email de vérification ni réinitialisation de mot de passe.
- Pas encore de rate limiting sur les routes d'authentification.
- La suppression d'un compte n'est pas exposée.
