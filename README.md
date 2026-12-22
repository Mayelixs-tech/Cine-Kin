# Ciné Kin Premium

Landing page et tunnel de commande (via WhatsApp) pour un service IPTV, avec un
système complet de licences applicatives (portails `/admin`, `/revendeur` et
`/espace-client`), déployé sur **Cloudflare Workers + Cloudflare D1 (SQLite)**.

## Stack technique

- **Frontend** : React 19 + TypeScript, Vite 7, React Router 7 (`BrowserRouter`), Tailwind CSS 3, Framer Motion, Swiper
- **Backend** : Hono 4 sur Cloudflare Workers (`nodejs_compat`) + tRPC 11 + Zod 4
- **Base de données** : Cloudflare D1 (SQLite) via Drizzle ORM (`drizzle-orm/d1`)
- **Auth** : Sessions JWT HS256 séparées (admin mot de passe ou OAuth Kimi PKCE, revendeur, client MAC+PIN) avec révocation par version de secret
- **Tests** : Vitest + validation réelle des migrations SQLite/D1 (`node:sqlite`)

## Prérequis

- Node.js 22+
- Un compte Cloudflare (pour le déploiement Workers + D1)

## Installation & développement local

```bash
npm ci
cp .dev.vars.example .dev.vars
npm run db:migrate:local
```

Dans deux terminaux :

```bash
npm run dev:worker   # API Hono + D1 local sur http://127.0.0.1:8787
npm run dev          # Frontend Vite sur http://localhost:3000 (proxy /api → 8787)
```

## Scripts

| Commande                    | Rôle                                                                 |
| --------------------------- | -------------------------------------------------------------------- |
| `npm run dev`               | Serveur Vite (port 3000, proxy `/api` vers Wrangler)                 |
| `npm run dev:worker`        | Worker Cloudflare + D1 local via Wrangler (port 8787)                |
| `npm run build`             | Build frontend (`dist/public`) + vérification du bundle Worker       |
| `npm run deploy`            | Build + déploiement sur Cloudflare Workers                           |
| `npm run check`             | Vérification TypeScript (`tsc -b`)                                   |
| `npm run lint`              | ESLint                                                               |
| `npm test`                  | Tests Vitest                                                         |
| `npm run db:generate`       | Génère une nouvelle migration Drizzle SQLite dans `db/migrations/`   |
| `npm run db:check`          | Vérifie la cohérence du journal des migrations Drizzle               |
| `npm run db:migrate:local`  | Applique les migrations sur la base D1 locale                        |
| `npm run db:migrate:remote` | Applique les migrations sur la base D1 distante                      |
| `npm run db:test-migrations`| Valide toutes les migrations et requêtes atomiques sur SQLite        |

## Déploiement sur Cloudflare

Suivre le guide dédié dans [`docs/cloudflare-deployment.md`](docs/cloudflare-deployment.md) (création de la base D1, migrations, secrets et connexion GitHub).

Les sondes d'exploitation sont `GET /api/health/live` (Worker) et
`GET /api/health/ready` (requête réelle sur Cloudflare D1). Chaque réponse HTTP
porte un `X-Request-ID` corrélé aux logs JSON du Worker.
