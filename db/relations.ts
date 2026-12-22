import { relations } from "drizzle-orm";
import {
  appClients,
  resellers,
  activations,
  playlists,
  resellerCreditLedger,
} from "./schema";

// Query-time joins (db.query.*.findMany({ with: ... })) for Cloudflare D1.

export const appClientsRelations = relations(appClients, ({ one, many }) => ({
  activatedByReseller: one(resellers, {
    fields: [appClients.activatedByResellerId],
    references: [resellers.id],
  }),
  playlists: many(playlists),
  activations: many(activations),
}));

export const resellersRelations = relations(resellers, ({ many }) => ({
  activations: many(activations),
  appClients: many(appClients),
  creditLedger: many(resellerCreditLedger),
}));

export const activationsRelations = relations(activations, ({ one }) => ({
  appClient: one(appClients, {
    fields: [activations.appClientId],
    references: [appClients.id],
  }),
  reseller: one(resellers, {
    fields: [activations.activatedByResellerId],
    references: [resellers.id],
  }),
}));

export const playlistsRelations = relations(playlists, ({ one }) => ({
  appClient: one(appClients, {
    fields: [playlists.appClientId],
    references: [appClients.id],
  }),
}));

export const resellerCreditLedgerRelations = relations(
  resellerCreditLedger,
  ({ one }) => ({
    reseller: one(resellers, {
      fields: [resellerCreditLedger.resellerId],
      references: [resellers.id],
    }),
    activation: one(activations, {
      fields: [resellerCreditLedger.activationId],
      references: [activations.id],
    }),
  })
);
