import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { newsletterSubscribers } from "@db/schema";
import { isDuplicateKeyError } from "./lib/db-errors";
import { sendNewsletterSubscriberAlert } from "./lib/notifications";

const subscribeSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Adresse e-mail invalide.")
    .max(320, "Adresse e-mail trop longue.")
    .transform(value => value.toLowerCase()),
});

export const newsletterRouter = createRouter({
  subscribe: publicQuery.input(subscribeSchema).mutation(async ({ input }) => {
    try {
      await getDb().insert(newsletterSubscribers).values({
        email: input.email,
      });
      await sendNewsletterSubscriberAlert(input.email);
      return { subscribed: true, alreadySubscribed: false };
    } catch (error: unknown) {
      if (isDuplicateKeyError(error)) {
        return { subscribed: true, alreadySubscribed: true };
      }
      throw error;
    }
  }),
});
