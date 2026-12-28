import { createHash } from "node:crypto";
import { z } from "zod";
import { and, desc, eq, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { db } from "../database";
import { businesses, publicLimits, records } from "../database/schema";
import { day, problem } from "./workspace";
const slug = z.string().regex(/^[a-z0-9-]{1,64}$/);
async function storefront(s: string) {
  const [store] = await db
    .select({
      id: businesses.id,
      name: businesses.name,
      industry: businesses.industry,
      whatsapp: businesses.whatsapp,
      currency: businesses.currency,
    })
    .from(businesses)
    .where(and(eq(businesses.slug, s), eq(businesses.storefront, true)));
  if (!store) throw new ORPCError("NOT_FOUND", { message: "This storefront is not published." });
  return store;
}
export const publicStore = {
  get: base.input(z.object({ slug })).handler(async ({ input }) => {
    const b = await storefront(input.slug);
    return {
      name: b.name,
      industry: b.industry,
      whatsapp: b.whatsapp,
      currency: b.currency,
      products: await db
        .select({
          id: records.id,
          title: records.title,
          price: records.amount,
          description: records.detail,
        })
        .from(records)
        .where(
          and(
            eq(records.businessId, b.id),
            eq(records.kind, "product"),
            eq(records.status, "Published"),
          ),
        )
        .orderBy(desc(records.created))
        .limit(100),
    };
  }),
  request: base
    .input(
      z.object({
        slug,
        product: z.uuid(),
        kind: z.enum(["order", "booking"]),
        name: z.string().trim().min(2).max(80),
        email: z.email().max(200),
        date: z.iso.date().optional(),
        time: z
          .string()
          .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
          .optional(),
        notice: z.literal(true),
        website: z.string().max(0).default(""),
      }),
    )
    .handler(async ({ input }) => {
      const b = await storefront(input.slug);
      if (input.kind === "booking" && (!input.date || input.date < day() || !input.time))
        throw problem("Choose a future booking time.");
      const key =
        "store:" +
        b.id +
        ":" +
        createHash("sha256").update(input.email.toLowerCase()).digest("hex");
      return db.transaction(async (tx) => {
        const now = Date.now();
        const [cap] = await tx
          .insert(publicLimits)
          .values({ id: key, count: 1, expires: now + 3600000 })
          .onConflictDoUpdate({
            target: publicLimits.id,
            set: {
              count: sql`case when ${publicLimits.expires}<${now} then 1 else ${publicLimits.count}+1 end`,
              expires: sql`case when ${publicLimits.expires}<${now} then ${now + 3600000} else ${publicLimits.expires} end`,
            },
          })
          .returning();
        if (cap && cap.count > 5) throw new ORPCError("TOO_MANY_REQUESTS");
        const [item] = await tx
          .select({ title: records.title, amount: records.amount })
          .from(records)
          .where(
            and(
              eq(records.businessId, b.id),
              eq(records.kind, "product"),
              eq(records.id, input.product),
              eq(records.status, "Published"),
            ),
          );
        if (!item) throw new ORPCError("NOT_FOUND");
        const [row] = await tx
          .insert(records)
          .values({
            businessId: b.id,
            kind: input.kind,
            title: item.title + " · " + input.name,
            status: input.kind === "order" ? "Received" : "Pending",
            date: input.kind === "order" ? day() : input.date!,
            email: input.email,
            amount: item.amount,
            detail:
              input.kind === "booking"
                ? "Requested time: " + input.time + " SAST"
                : "Storefront order request; no payment collected.",
          })
          .returning({ id: records.id });
        return { reference: row!.id.slice(0, 8).toUpperCase() };
      });
    }),
};
