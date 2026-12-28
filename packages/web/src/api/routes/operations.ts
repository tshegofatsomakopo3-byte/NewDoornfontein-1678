import { desc, eq, and, inArray, count } from "drizzle-orm";
import { z } from "zod";
import { ORPCError } from "@orpc/server";
import { db } from "../database";
import { businesses, records, payments, webhooks } from "../database/schema";
import { admin } from "../middleware/auth";
export const operations = {
  overview: admin.handler(async () => {
    const [[workspaces], tickets, billing, events] = await Promise.all([
      db.select({ n: count() }).from(businesses),
      db
        .select({
          id: records.id,
          title: records.title,
          detail: records.detail,
          kind: records.kind,
          status: records.status,
          date: records.date,
          business: businesses.name,
        })
        .from(records)
        .innerJoin(businesses, eq(businesses.id, records.businessId))
        .where(and(inArray(records.kind, ["support", "privacy"]), eq(records.status, "Open")))
        .orderBy(desc(records.created))
        .limit(50),
      db.select({ status: payments.status, n: count() }).from(payments).groupBy(payments.status),
      db.select().from(webhooks).orderBy(desc(webhooks.created)).limit(25),
    ]);
    return { workspaces: workspaces?.n ?? 0, tickets, billing, events };
  }),
  resolve: admin.input(z.object({ id: z.uuid() })).handler(async ({ input }) => {
    const updated = await db
      .update(records)
      .set({ status: "Resolved" })
      .where(and(eq(records.id, input.id), inArray(records.kind, ["support", "privacy"])))
      .returning({ id: records.id });
    if (!updated.length) throw new ORPCError("NOT_FOUND");
    return { ok: true };
  }),
};
