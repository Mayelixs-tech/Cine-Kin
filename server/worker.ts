import app from "./app";

// Cloudflare Workers entry point.
// Static SPA assets (`dist/public`) are served directly by Cloudflare Assets
// (`wrangler.jsonc`), while `/api/*` requests are routed to the Hono app.
export default app;
