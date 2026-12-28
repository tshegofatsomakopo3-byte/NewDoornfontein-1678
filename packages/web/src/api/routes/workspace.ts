import { z } from "zod";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { db } from "../database";
import { audit, businesses, payments, records } from "../database/schema";
import { authed } from "../middleware/auth";
import { kinds, statuses } from "../../shared/catalog";

export const problem = (message: string) => new ORPCError("BAD_REQUEST", { message });
export const day = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export async function workspace(owner: string) {
  const [b] = await db.select().from(businesses).where(eq(businesses.owner, owner));
  if (!b) throw new ORPCError("NOT_FOUND", { message: "Create your workspace first." });
  return b;
}
const title = z.string().trim().min(1).max(140);
const date = z.iso.date();
const form = z.object({
  id: z.uuid().optional(),
  kind: z.enum(kinds).exclude(["ai", "privacy"]),
  title,
  status: z.string().max(30),
  amount: z.number().int().min(0).max(1000000000).default(0),
  date,
  email: z.union([z.email(), z.literal("")]).default(""),
  phone: z.string().trim().max(25).default(""),
  detail: z.string().trim().max(5000).default(""),
  related: z.uuid().nullish(),
  consent: z.boolean().default(false),
});
const settings = z.object({
  name: title,
  industry: z.string().trim().min(2).max(60),
  whatsapp: z.string().regex(/^$|^\+[1-9]\d{7,14}$/),
  storefront: z.boolean(),
});
export const work = {
  get: authed.handler(async ({ context }) => {
    const [b] = await db.select().from(businesses).where(eq(businesses.owner, context.user.id));
    return { business: b ?? null, admin: context.user.role === "admin" };
  }),
  create: authed
    .input(settings.pick({ name: true, industry: true }))
    .handler(async ({ input, context }) => {
      const id = crypto.randomUUID();
      await db
        .insert(businesses)
        .values({
          id,
          name: input.name,
          industry: input.industry,
          owner: context.user.id,
          slug:
            (input.name
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "")
              .slice(0, 42) || "store") +
            "-" +
            id.slice(0, 8),
        })
        .onConflictDoNothing();
      return workspace(context.user.id);
    }),
  settings: authed.input(settings).handler(async ({ input, context }) => {
    const b = await workspace(context.user.id);
    await db.update(businesses).set(input).where(eq(businesses.id, b.id));
    return { ok: true };
  }),
  list: authed
    .input(
      z.object({
        kind: z.enum(kinds),
        page: z.number().int().min(0).max(10000).default(0),
        search: z.string().trim().max(100).default(""),
      }),
    )
    .handler(async ({ input, context }) => {
      const b = await workspace(context.user.id);
      const scope = and(
        eq(records.businessId, b.id),
        eq(records.kind, input.kind),
        input.search
          ? sql`instr(lower(${records.title} || ' ' || ${records.status}), lower(${input.search})) > 0`
          : undefined,
      );
      const rows = await db
        .select()
        .from(records)
        .where(scope)
        .orderBy(desc(records.date), desc(records.created))
        .limit(51)
        .offset(input.page * 50);
      return { rows: rows.slice(0, 50), more: rows.length > 50 };
    }),
  save: authed.input(form).handler(async ({ input, context }) => {
    const b = await workspace(context.user.id);
    const { id, kind, related, ...fields } = input;
    if (!statuses[kind].includes(fields.status)) throw problem("Choose a valid status.");
    if (["sale", "expense", "invoice", "quote", "product"].includes(kind) && fields.amount < 1)
      throw problem("Enter an amount greater than zero.");
    if (related) {
      const [customer] = await db
        .select()
        .from(records)
        .where(
          and(eq(records.id, related), eq(records.businessId, b.id), eq(records.kind, "customer")),
        );
      if (!customer) throw problem("Customer not found in this workspace.");
    }
    return db.transaction(async (tx) => {
      const rowId = id ?? crypto.randomUUID();
      const scope = and(
        eq(records.id, rowId),
        eq(records.businessId, b.id),
        eq(records.kind, kind),
      );
      if (id) {
        const [old] = await tx.select().from(records).where(scope);
        if (!old) throw new ORPCError("NOT_FOUND");
        if (kind === "support") throw new ORPCError("FORBIDDEN");
        await tx
          .update(records)
          .set({
            ...fields,
            ...(kind === "order"
              ? {
                  title: old.title,
                  amount: old.amount,
                  date: old.date,
                  email: old.email,
                  phone: old.phone,
                  detail: old.detail,
                }
              : { related: related ?? null }),
          })
          .where(scope);
      } else {
        if (kind === "order") throw new ORPCError("FORBIDDEN");
        if (kind === "support" && fields.status !== "Open")
          throw problem("New tickets must be open.");
        await tx
          .insert(records)
          .values({ id: rowId, businessId: b.id, kind, related: related ?? null, ...fields });
      }
      await tx
        .insert(audit)
        .values({ businessId: b.id, action: (id ? "update:" : "create:") + kind, target: rowId });
      return { id: rowId };
    });
  }),
  remove: authed.input(z.object({ id: z.uuid() })).handler(async ({ input, context }) => {
    const b = await workspace(context.user.id);
    return db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(records)
        .where(and(eq(records.id, input.id), eq(records.businessId, b.id)));
      if (!row || ["order", "support", "privacy"].includes(row.kind))
        throw new ORPCError("NOT_FOUND");
      if (row.kind === "customer") {
        await tx
          .update(records)
          .set({ related: null })
          .where(and(eq(records.businessId, b.id), eq(records.related, input.id)));
      }
      await tx.delete(records).where(and(eq(records.id, input.id), eq(records.businessId, b.id)));
      await tx
        .insert(audit)
        .values({ businessId: b.id, action: "delete:" + row.kind, target: row.id });
      return { ok: true };
    });
  }),
  export: authed.handler(async ({ context }) => {
    const b = await workspace(context.user.id);
    return {
      profile: { name: context.user.name, email: context.user.email },
      business: b,
      records: await db.select().from(records).where(eq(records.businessId, b.id)),
      billing: await db
        .select({
          id: payments.id,
          product: payments.product,
          amount: payments.amount,
          status: payments.status,
          mode: payments.mode,
          created: payments.created,
        })
        .from(payments)
        .where(eq(payments.businessId, b.id)),
    };
  }),
  privacy: authed
    .input(
      z.object({
        type: z.enum(["Correction", "Deletion", "Access"]),
        detail: z.string().trim().min(8).max(2000),
      }),
    )
    .handler(async ({ input, context }) => {
      const b = await workspace(context.user.id);
      await db
        .insert(records)
        .values({
          businessId: b.id,
          kind: "privacy",
          title: input.type + " request",
          status: "Open",
          date: day(),
          detail: input.detail,
        });
      return { ok: true };
    }),
  audit: authed.handler(async ({ context }) => {
    const b = await workspace(context.user.id);
    return db
      .select()
      .from(audit)
      .where(eq(audit.businessId, b.id))
      .orderBy(desc(audit.created))
      .limit(60);
  }),
  whatsApp: authed
    .input(z.object({ customer: z.uuid(), message: z.string().trim().min(3).max(2400) }))
    .handler(async ({ input, context }) => {
      const b = await workspace(context.user.id);
      const [c] = await db
        .select()
        .from(records)
        .where(
          and(
            eq(records.id, input.customer),
            eq(records.businessId, b.id),
            eq(records.kind, "customer"),
          ),
        );
      if (!c?.consent || !/^\+[1-9]\d{7,14}$/.test(c.phone))
        throw problem(
          "Save an international phone number and record marketing opt-in for this customer first.",
        );
      await db
        .insert(records)
        .values({
          businessId: b.id,
          kind: "campaign",
          title: "WhatsApp · " + c.title,
          date: day(),
          status: "Prepared",
          related: c.id,
          detail: input.message,
        });
      return { url: `https://wa.me/${c.phone.slice(1)}?text=${encodeURIComponent(input.message)}` };
    }),
};
export function cashScope() {
  return inArray(records.kind, ["sale", "expense", "invoice"]);
}
