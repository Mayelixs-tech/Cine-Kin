# Déploiement sur Cloudflare Workers + D1

L'application complète (frontend React SPA + API Hono/tRPC + base SQLite **Cloudflare D1**) est configurée dans [`wrangler.jsonc`](../wrangler.jsonc).

## 1. Créer la base Cloudflare D1 (une seule fois)

```bash
npx wrangler login
npx wrangler d1 create cine-kin-db
```

Copier le `database_id` affiché par Wrangler dans [`wrangler.jsonc`](../wrangler.jsonc) à la place de `00000000-0000-0000-0000-000000000000`.

## 2. Appliquer la migration initiale sur D1

```bash
npm run db:migrate:remote
```

## 3. Enregistrer les secrets sur Cloudflare Workers

Générer deux secrets distincts de 48+ caractères :

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Puis les enregistrer dans Cloudflare (jamais dans `wrangler.jsonc` ni dans Git) :

```bash
npx wrangler secret put SESSION_SECRET
npx wrangler secret put ENCRYPTION_KEY
npx wrangler secret put ADMIN_PASSWORD
```

*(Optionnel, uniquement si Kimi OAuth est utilisé : `APP_ID`, `APP_SECRET`, `KIMI_AUTH_URL`, `KIMI_OPEN_URL`, `OWNER_UNION_ID`.)*

## 4. Déployer

```bash
npm run deploy
```

Ou connecter directement le dépôt GitHub `Mayelixs-tech/Cine-Kin` dans **Cloudflare Dashboard → Workers & Pages → Create → Import a repository** :
- **Build command** : `npm run build`
- **Deploy command** : `npx wrangler deploy`
- Ajouter le domaine personnalisé `cinekinpremium.live` dans **Settings → Domains & Routes**.

## 5. Vérifier après mise en ligne

- `GET https://cinekinpremium.live/api/health/live` → `{"ok":true}`
- `GET https://cinekinpremium.live/api/health/ready` → `{"ok":true,"checks":{"database":"up"}}`
