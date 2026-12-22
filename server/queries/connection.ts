import type { D1Database } from "@cloudflare/workers-types";
import { drizzle, type DrizzleD1Database } from "drizzle-orm/d1";
import * as schema from "@db/schema";
import * as relations from "@db/relations";
import { getBindings } from "../lib/runtime";

const fullSchema = { ...schema, ...relations };

export type AppDb = DrizzleD1Database<typeof fullSchema>;

const dbCache = new WeakMap<D1Database, AppDb>();

export function getD1(): D1Database {
  const binding = getBindings()?.DB;
  if (!binding) {
    throw new Error(
      "Binding Cloudflare D1 manquant (DB). Vérifiez wrangler.jsonc."
    );
  }
  return binding;
}

export function getDb(): AppDb {
  const d1 = getD1();
  let instance = dbCache.get(d1);
  if (!instance) {
    instance = drizzle(d1, { schema: fullSchema });
    dbCache.set(d1, instance);
  }
  return instance;
}
