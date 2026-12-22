import { spawnSync } from "node:child_process";
import { hashSecret } from "../server/lib/crypto";
import {
  normalizeMac,
  computeExpiry,
  type LicenseType,
} from "../server/lib/app-license";

// Seed / update a test app-client directly in Cloudflare D1 so /espace-client
// can be tested with a known MAC + PIN.
//
//   npx tsx scripts/register-test-client.ts [MAC] [PIN] [12_months|unlimited] [--remote]
//
// Examples:
//   npx tsx scripts/register-test-client.ts
//   npx tsx scripts/register-test-client.ts 00:1A:2B:3C:4D:5E 123456 12_months

const args = process.argv.slice(2);
const isRemote = args.includes("--remote");
const positional = args.filter(a => a !== "--remote");

const macArg = positional[0] ?? "00:1A:2B:3C:4D:5E";
const pinArg = positional[1] ?? "123456";
const licenseArg = positional[2] as LicenseType | undefined;

const mac = normalizeMac(macArg);
if (!mac) {
  console.error("Adresse MAC invalide :", macArg);
  process.exit(1);
}

const nowMs = Date.now();
const pinHash = hashSecret(pinArg);
const hasLicense = licenseArg === "12_months" || licenseArg === "unlimited";
const expiresAt = hasLicense ? computeExpiry(licenseArg, new Date(nowMs)) : null;

const sqlEscape = (v: string) => `'${v.replace(/'/g, "''")}'`;
const sqlValue = (v: string | number | null) =>
  v === null ? "NULL" : typeof v === "number" ? String(v) : sqlEscape(v);

const query = `
INSERT INTO app_clients (
  mac, pin_hash, claimed_at, claim_code_hash, claim_code_expires_at,
  name, license_type, activated_by_type, activated_at, expires_at, created_at
) VALUES (
  ${sqlValue(mac)},
  ${sqlValue(pinHash)},
  ${sqlValue(nowMs)},
  NULL,
  NULL,
  'Client de test',
  ${sqlValue(hasLicense ? licenseArg : null)},
  ${sqlValue(hasLicense ? "admin" : null)},
  ${sqlValue(hasLicense ? nowMs : null)},
  ${sqlValue(expiresAt ? expiresAt.getTime() : null)},
  ${sqlValue(nowMs)}
)
ON CONFLICT(mac) DO UPDATE SET
  pin_hash = excluded.pin_hash,
  claimed_at = excluded.claimed_at,
  claim_code_hash = NULL,
  claim_code_expires_at = NULL,
  license_type = excluded.license_type,
  activated_by_type = excluded.activated_by_type,
  activated_at = excluded.activated_at,
  expires_at = excluded.expires_at;
`.trim();

const result = spawnSync(
  "npx",
  [
    "wrangler",
    "d1",
    "execute",
    "cine-kin-db",
    isRemote ? "--remote" : "--local",
    "--command",
    query,
  ],
  { stdio: "inherit" }
);

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

console.log("--------------------------------------------------");
console.log(`  Cible D1 : ${isRemote ? "remote" : "local"}`);
console.log("  Connexion /espace-client");
console.log(`  MAC : ${mac}`);
console.log(`  PIN : ${pinArg}`);
console.log(`  Licence : ${hasLicense ? licenseArg : "aucune (inactif)"}`);
console.log("--------------------------------------------------");
