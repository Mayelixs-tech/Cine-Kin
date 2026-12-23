# Micro-relais HTTPS CinetPay (hors ASN Cloudflare)

## Pourquoi ce relais existe

L’API CinetPay (`api.cinetpay.net` et `api.cinetpay.co`) est protégée par Cloudflare WAF. Lorsqu’un Worker Cloudflare appelle directement un autre domaine proxifié par Cloudflare, Cloudflare transmet l’IP partagée `2a06:98c0:3600::103` (`AS13335`), que le WAF de CinetPay peut bloquer en `HTTP 403`.

Le fichier `relay/cinetpay-relay.mjs` fournit un **micro-relais HTTPS Node.js zéro dépendance** destiné à tourner sur un hébergeur hors Cloudflare (Render Free, Railway, Fly.io, Cloud Run ou VPS).

## Garanties de sécurité

- **Signature HMAC-SHA256 horodatée** (`X-Relay-Timestamp` + `X-Relay-Signature`, comparaison constant-time, fenêtre anti-replay de ±60 s).
- **Liste blanche stricte des cibles** : uniquement `https://api.cinetpay.net` et `https://api.cinetpay.co`.
- **Liste blanche stricte des routes** : uniquement `POST /v1/oauth/login`, `POST /v1/payment` et `GET /v1/payment/{id}`.
- **Aucune clé CinetPay stockée sur le relais** : seul `CINETPAY_RELAY_SECRET` (partagé avec le Worker Cloudflare) est nécessaire.

## Déploiement en 2 minutes sur Render (gratuit)

1. Connectez-vous sur [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint** (ou **Web Service**) et sélectionnez le dépôt `Mayelixs-tech/Cine-Kin` (`main`).
   - Le fichier `render.yaml` à la racine configure automatiquement :
     - Service : `cine-kin-cinetpay-relay` (Node 22, plan `free`)
     - Build Command : `true`
     - Start Command : `node relay/cinetpay-relay.mjs`
     - Health Check : `/health`
2. Définissez la variable d’environnement **`CINETPAY_RELAY_SECRET`** sur Render (une chaîne aléatoire d’au moins 48 caractères).
3. Une fois le service Render en ligne, vérifiez `https://<votre-service>.onrender.com/health` → `{"ok":true,"service":"cinetpay-relay"}`.
4. Dans **Cloudflare Dashboard → `cine-kin-premium` → Settings → Variables and Secrets**, ajoutez :
   - **`CINETPAY_RELAY_URL`** (Text) : `https://<votre-service>.onrender.com`
   - **`CINETPAY_RELAY_SECRET`** (Secret) : exactement la même valeur que sur Render.

Dès l’enregistrement sur Cloudflare, le Worker route automatiquement toutes les requêtes CinetPay via le relais (vérifiable sur `/api/trpc/payments.config` → `"viaRelay": true`).

## Maintien éveillé 24h/24 (Cron Trigger Cloudflare)

Le Worker `cine-kin-premium` intègre un **Cron Trigger toutes les 10 minutes** (`*/10 * * * *` dans `wrangler.jsonc` / `server/worker.ts`) qui appelle automatiquement `GET ${CINETPAY_RELAY_URL}/health`. Le service Render Free ne passe donc jamais en veille (les 750 h/mois gratuites couvrent un mois complet de 744 h).

## Revenir en mode direct plus tard

Si le support technique CinetPay autorise votre domaine Cloudflare Workers sur leur WAF, il suffit de supprimer `CINETPAY_RELAY_URL` et `CINETPAY_RELAY_SECRET` dans Cloudflare : le Worker repasse automatiquement en appel direct et le cron devient inactif sans aucune modification de code.
