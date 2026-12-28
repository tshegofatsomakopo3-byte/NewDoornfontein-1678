import { z } from "zod";
import { and, desc, eq, gte, lte, sql, count } from "drizzle-orm";
import { db } from "../database";
import { payments, records } from "../database/schema";
import { authed } from "../middleware/auth";
import { cashScope, day, workspace } from "./workspace";
export const income = sql<number>`CASE WHEN (${records.kind} = 'sale' AND ${records.status} = 'Received') OR (${records.kind} = 'invoice' AND ${records.status} = 'Paid') THEN ${records.amount} ELSE 0 END`;
export const expense = sql<number>`CASE WHEN ${records.kind} = 'expense' AND ${records.status} = 'Paid' THEN ${records.amount} ELSE 0 END`;
export const daysBack = (n: number, anchor = day()) =>
  new Date(Date.parse(anchor + "T12:00:00Z") - n * 86400000).toISOString().slice(0, 10);
export async function snapshot(id: string, days = 30) {
  const today = day(),
    start = daysBack(days - 1, today),
    previous = daysBack(days * 2 - 1, today);
  const scope = eq(records.businessId, id);
  const [rows, [clients], [openInvoice], [upcoming], [orders], [expiry], activity] =
    await Promise.all([
      db
        .select({
          date: records.date,
          income: sql<number>`sum(${income})`,
          expense: sql<number>`sum(${expense})`,
        })
        .from(records)
        .where(and(scope, cashScope(), gte(records.date, previous), lte(records.date, today)))
        .groupBy(records.date)
        .orderBy(records.date),
      db
        .select({ n: count() })
        .from(records)
        .where(and(scope, eq(records.kind, "customer"))),
      db
        .select({ n: count(), total: sql<number>`coalesce(sum(${records.amount}),0)` })
        .from(records)
        .where(and(scope, eq(records.kind, "invoice"), eq(records.status, "Sent"))),
      db
        .select({ n: count() })
        .from(records)
        .where(
          and(
            scope,
            eq(records.kind, "booking"),
            gte(records.date, today),
            sql`${records.status} in ('Pending','Confirmed')`,
          ),
        ),
      db
        .select({ n: count() })
        .from(records)
        .where(and(scope, eq(records.kind, "order"), eq(records.status, "Received"))),
      db
        .select({ end: sql<number | null>`max(${payments.expiresAt})` })
        .from(payments)
        .where(
          and(
            eq(payments.businessId, id),
            eq(payments.mode, "live"),
            eq(payments.status, "paid"),
            gte(payments.expiresAt, Date.now()),
          ),
        ),
      db
        .select({
          kind: records.kind,
          title: records.title,
          status: records.status,
          amount: records.amount,
          date: records.date,
          id: records.id,
        })
        .from(records)
        .where(
          and(
            scope,
            sql`${records.kind} in ('sale','expense','invoice','booking','order','customer')`,
          ),
        )
        .orderBy(desc(records.created))
        .limit(6),
    ]);
  function total(past: boolean) {
    return rows
      .filter((r) => (past ? r.date < start : r.date >= start))
      .reduce((a, r) => ({ income: a.income + r.income, expense: a.expense + r.expense }), {
        income: 0,
        expense: 0,
      });
  }
  const totals = total(false);
  const series = Array.from({ length: days }, (_, i) => {
    const date = daysBack(days - 1 - i, today);
    return rows.find((r) => r.date === date) ?? { date, income: 0, expense: 0 };
  });
  return {
    totals,
    prior: total(true),
    series,
    customers: clients?.n ?? 0,
    openCount: openInvoice?.n ?? 0,
    openAmount: openInvoice?.total ?? 0,
    upcoming: upcoming?.n ?? 0,
    orders: orders?.n ?? 0,
    renewal: expiry?.end ?? null,
    activity,
  };
}
export const dashboard = {
  get: authed
    .input(z.object({ days: z.union([z.literal(7), z.literal(30), z.literal(90)]) }))
    .handler(async ({ input, context }) =>
      snapshot((await workspace(context.user.id)).id, input.days),
    ),
};
