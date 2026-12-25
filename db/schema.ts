import {
  sqliteTable,
  integer,
  text,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  unionId: text("union_id").notNull().unique(),
  name: text("name"),
  email: text("email"),
  avatar: text("avatar"),
  role: text("role", { enum: ["user", "admin"] })
    .default("user")
    .notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date()),
  lastSignInAt: integer("last_sign_in_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Orders table for IPTV subscriptions
export const orders = sqliteTable(
  "orders",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull(),
    customerPhone: text("customer_phone").notNull(),
    planId: text("plan_id").notNull(),
    planName: text("plan_name").notNull(),
    planType: text("plan_type", { enum: ["client", "reseller"] })
      .default("client")
      .notNull(),
    price: text("price").notNull(),
    device: text("device"),
    status: text("status", {
      enum: ["pending", "active", "expired", "cancelled"],
    })
      .default("pending")
      .notNull(),
    activationCode: text("activation_code"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
  },
  table => [
    index("orders_status_idx").on(table.status),
    index("orders_created_at_idx").on(table.createdAt),
  ]
);

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

// Customers table for IPTV clients
export const customers = sqliteTable(
  "customers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    device: text("device"),
    planId: text("plan_id").notNull(),
    planName: text("plan_name").notNull(),
    status: text("status", { enum: ["active", "expired", "suspended"] })
      .default("active")
      .notNull(),
    notes: text("notes"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
  },
  table => [index("customers_status_idx").on(table.status)]
);

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = typeof customers.$inferInsert;

// ---------------------------------------------------------------------------
// Ciné-Kin APPLICATION licence system (Cloudflare D1 / SQLite).
// A device (TV/box) registers with a MAC + PIN, then gets an application
// licence activated by an admin (free) or a reseller (credits).
//
// All secrets (PINs, passwords) are stored hashed (scrypt), never in clear;
// Xtream credentials are encrypted at rest (AES-256-GCM, server/lib/crypto.ts).
// ---------------------------------------------------------------------------

// A client of the application licence — one physical device, keyed by MAC.
export const appClients = sqliteTable(
  "app_clients",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    // Unique + indexed device identifier (canonical aa:bb:cc:dd:ee:ff).
    mac: text("mac").notNull().unique(),
    // Connection PIN, hashed (scrypt). Nullable: an admin/reseller may activate a
    // MAC before the device has ever registered and claimed its PIN.
    pinHash: text("pin_hash"),
    // One-time proof issued by an admin/reseller for a pre-activated device.
    // Only its scrypt hash is stored; the plaintext is displayed once.
    claimCodeHash: text("claim_code_hash"),
    claimCodeExpiresAt: integer("claim_code_expires_at", {
      mode: "timestamp_ms",
    }),
    // Set only after successful one-time-code verification. A device that merely
    // self-registered a MAC is not trusted until this timestamp exists.
    claimedAt: integer("claimed_at", { mode: "timestamp_ms" }),
    name: text("name"),
    // Unique when set; SQLite allows multiple NULLs so unregistered devices are fine.
    email: text("email").unique(),
    // null = registered but not yet activated.
    licenseType: text("license_type", { enum: ["12_months", "unlimited"] }),
    activatedByType: text("activated_by_type", { enum: ["admin", "reseller"] }),
    activatedByResellerId: integer("activated_by_reseller_id"),
    activatedAt: integer("activated_at", { mode: "timestamp_ms" }),
    // null for 'unlimited' (and while inactive).
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }),
    // Parental-control PIN (4 digits), hashed, distinct from the login PIN.
    parentalControlPinHash: text("parental_control_pin_hash"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [index("app_clients_reseller_idx").on(table.activatedByResellerId)]
);

export type AppClient = typeof appClients.$inferSelect;
export type InsertAppClient = typeof appClients.$inferInsert;

// Reseller accounts — authenticate separately from admins and clients.
export const resellers = sqliteTable("resellers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  contact: text("contact"),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  credits: integer("credits").default(0).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type Reseller = typeof resellers.$inferSelect;
export type InsertReseller = typeof resellers.$inferInsert;

// Shared counters for authentication/API rate limiting. Keys are SHA-256
// digests, so raw IP addresses and procedure names are not persisted.
export const rateLimitCounters = sqliteTable(
  "rate_limit_counters",
  {
    key: text("counter_key").primaryKey(),
    hits: integer("hits").notNull(),
    resetAt: integer("reset_at", { mode: "timestamp_ms" }).notNull(),
  },
  table => [index("rate_limit_reset_idx").on(table.resetAt)]
);

export type RateLimitCounter = typeof rateLimitCounters.$inferSelect;

// Immutable financial ledger. The reseller.credits column is the current
// balance; every mutation of that balance must append exactly one row here.
export const resellerCreditLedger = sqliteTable(
  "reseller_credit_ledger",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    resellerId: integer("reseller_id").notNull(),
    delta: integer("delta").notNull(),
    balanceAfter: integer("balance_after").notNull(),
    entryType: text("entry_type", {
      enum: ["initial_grant", "admin_grant", "activation", "refund", "adjustment"],
    }).notNull(),
    activationId: integer("activation_id"),
    actorType: text("actor_type", {
      enum: ["admin", "reseller", "system"],
    }).notNull(),
    actorUserId: integer("actor_user_id"),
    reason: text("reason").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [
    index("credit_ledger_reseller_created_idx").on(
      table.resellerId,
      table.createdAt
    ),
    uniqueIndex("credit_ledger_activation_unique").on(table.activationId),
  ]
);

export type ResellerCreditLedgerEntry =
  typeof resellerCreditLedger.$inferSelect;
export type InsertResellerCreditLedgerEntry =
  typeof resellerCreditLedger.$inferInsert;

// Audit log — one row per activation/renewal.
export const activations = sqliteTable(
  "activations",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    appClientId: integer("app_client_id").notNull(),
    // Denormalised MAC so history survives even if the client row changes.
    mac: text("mac").notNull(),
    licenseType: text("license_type", {
      enum: ["12_months", "unlimited"],
    }).notNull(),
    // 0 when performed by an admin (free).
    creditsCharged: integer("credits_charged").default(0).notNull(),
    activatedByType: text("activated_by_type", {
      enum: ["admin", "reseller"],
    }).notNull(),
    activatedByResellerId: integer("activated_by_reseller_id"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [
    index("activations_app_client_idx").on(table.appClientId),
    index("activations_reseller_created_idx").on(
      table.activatedByResellerId,
      table.createdAt
    ),
    index("activations_created_at_idx").on(table.createdAt),
  ]
);

export type Activation = typeof activations.$inferSelect;
export type InsertActivation = typeof activations.$inferInsert;

// Playlists attached to a client.
export const playlists = sqliteTable(
  "playlists",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    appClientId: integer("app_client_id").notNull(),
    name: text("name").notNull(),
    format: text("format", { enum: ["m3u", "xtream"] }).notNull(),
    source: text("source", { enum: ["cinekin", "external"] }).notNull(),
    m3uUrl: text("m3u_url"),
    // Xtream credentials are stored ENCRYPTED at rest (AES-256-GCM).
    xtreamServerUrl: text("xtream_server_url"),
    xtreamUsername: text("xtream_username"),
    xtreamPassword: text("xtream_password"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  table => [index("playlists_app_client_idx").on(table.appClientId)]
);

export type Playlist = typeof playlists.$inferSelect;
export type InsertPlaylist = typeof playlists.$inferInsert;

// Newsletter subscribers from the marketing site.
export const newsletterSubscribers = sqliteTable("newsletter_subscribers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  email: text("email").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type NewsletterSubscriber = typeof newsletterSubscribers.$inferSelect;
export type InsertNewsletterSubscriber =
  typeof newsletterSubscribers.$inferInsert;

// Online payment transactions (OPTGateway & CinetPay).
export const payments = sqliteTable(
  "payments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    orderId: integer("order_id").notNull(),
    provider: text("provider", { enum: ["cinetpay", "optgateway"] })
      .default("cinetpay")
      .notNull(),
    // Globally unique merchant reference sent to payment provider (<= 30 chars).
    merchantTransactionId: text("merchant_transaction_id").notNull().unique(),
    // Provider's canonical transaction_id returned at init / status check.
    providerTransactionId: text("provider_transaction_id"),
    // Opaque payment token returned by CinetPay.
    paymentToken: text("payment_token"),
    // Per-transaction notify_token verified timing-safe on webhook receipt.
    notifyToken: text("notify_token"),
    // Hosted checkout URL returned by CinetPay.
    paymentUrl: text("payment_url"),
    // Authoritative integer amount computed server-side from the plan catalog.
    amount: integer("amount").notNull(),
    currency: text("currency").default("USD").notNull(),
    status: text("status", {
      enum: [
        "initiated",
        "pending",
        "accepted",
        "refused",
        "expired",
        "cancelled",
      ],
    })
      .default("initiated")
      .notNull(),
    providerStatus: text("provider_status"),
    providerCode: integer("provider_code"),
    paidAt: integer("paid_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date()),
  },
  table => [
    index("payments_order_id_idx").on(table.orderId),
    index("payments_provider_tx_idx").on(table.providerTransactionId),
    index("payments_status_idx").on(table.status),
  ]
);

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = typeof payments.$inferInsert;

