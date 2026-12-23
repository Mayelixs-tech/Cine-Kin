import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDir = path.join(root, "db", "migrations");

const EXPECTED_TABLES = [
  "activations",
  "app_clients",
  "customers",
  "newsletter_subscribers",
  "orders",
  "payments",
  "playlists",
  "rate_limit_counters",
  "reseller_credit_ledger",
  "resellers",
  "users",
];

const EXPECTED_INDEXES = [
  "activations_app_client_idx",
  "activations_reseller_created_idx",
  "activations_created_at_idx",
  "app_clients_mac_unique",
  "app_clients_email_unique",
  "app_clients_reseller_idx",
  "customers_status_idx",
  "newsletter_subscribers_email_unique",
  "orders_status_idx",
  "orders_created_at_idx",
  "payments_merchant_transaction_id_unique",
  "payments_order_id_idx",
  "payments_provider_tx_idx",
  "payments_status_idx",
  "playlists_app_client_idx",
  "rate_limit_reset_idx",
  "credit_ledger_reseller_created_idx",
  "credit_ledger_activation_unique",
  "resellers_username_unique",
  "users_union_id_unique",
];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const files = (await readdir(migrationsDir))
  .filter(file => file.endsWith(".sql"))
  .sort();

assert(files.length > 0, "Aucun fichier de migration SQL trouvé dans db/migrations.");

const db = new DatabaseSync(":memory:");
try {
  for (const file of files) {
    const sql = await readFile(path.join(migrationsDir, file), "utf8");
    const statements = sql
      .split("--> statement-breakpoint")
      .map(s => s.trim())
      .filter(Boolean);
    for (const stmt of statements) {
      db.exec(stmt);
    }
  }

  const tables = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'"
    )
    .all()
    .map(r => r.name);

  for (const table of EXPECTED_TABLES) {
    assert(tables.includes(table), `Table manquante dans la migration D1 : ${table}`);
  }

  const indexes = db
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'index' AND name NOT LIKE 'sqlite_%'"
    )
    .all()
    .map(r => r.name);

  for (const indexName of EXPECTED_INDEXES) {
    assert(indexes.includes(indexName), `Index manquant dans la migration D1 : ${indexName}`);
  }

  // Vérifier l'UPSERT atomique RETURNING utilisé par DatabaseRateLimitStore
  const now = Date.now();
  const upsert = db.prepare(`
    INSERT INTO rate_limit_counters (counter_key, hits, reset_at)
    VALUES (?, 1, ?)
    ON CONFLICT(counter_key) DO UPDATE SET
      hits = CASE WHEN reset_at <= ? THEN 1 ELSE hits + 1 END,
      reset_at = CASE WHEN reset_at <= ? THEN excluded.reset_at ELSE reset_at END
    RETURNING hits AS totalHits, reset_at AS resetTime
  `);
  const first = upsert.get("k1", now + 60_000, now, now);
  const second = upsert.get("k1", now + 60_000, now, now);
  assert(first.totalHits === 1 && second.totalHits === 2, "UPSERT rate_limit_counters défaillant.");

  // Vérifier la déduction atomique de crédits revendeur
  db.prepare(
    "INSERT INTO resellers (name, username, password_hash, credits, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run("Rev Test", "rev-test", "hash", 2, now);

  const deduct = db.prepare(
    "UPDATE resellers SET credits = credits - ? WHERE username = ? AND credits >= ? RETURNING credits"
  );
  const afterFirst = deduct.get(2, "rev-test", 2);
  const afterSecond = deduct.get(1, "rev-test", 1);
  assert(afterFirst?.credits === 0, "Déduction atomique initiale échouée.");
  assert(afterSecond === undefined, "La garde credits >= cost n'a pas bloqué le débit négatif.");

  // Vérifier la contrainte unique sur newsletter_subscribers
  db.prepare(
    "INSERT INTO newsletter_subscribers (email, created_at) VALUES (?, ?)"
  ).run("a@example.com", now);
  let duplicateCaught = false;
  try {
    db.prepare(
      "INSERT INTO newsletter_subscribers (email, created_at) VALUES (?, ?)"
    ).run("a@example.com", now);
  } catch (err) {
    duplicateCaught = /UNIQUE constraint failed/i.test(String(err.message));
  }
  assert(duplicateCaught, "Contrainte unique newsletter_subscribers non appliquée.");

  console.log(
    `✓ ${files.length} migration(s) D1/SQLite validée(s) : ${tables.length} tables, ${indexes.length} index, contraintes et requêtes atomiques vérifiés.`
  );
} finally {
  db.close();
}
