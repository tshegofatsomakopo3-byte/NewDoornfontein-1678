import { sqliteTable, text, integer, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "./auth-schema";
export * from "./auth-schema";
export const businesses = sqliteTable(
  "businesses",
  {
    id: text()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    owner: text()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text().notNull(),
    industry: text().notNull().default("Services"),
    country: text().notNull().default("ZA"),
    currency: text().notNull().default("ZAR"),
    locale: text().notNull().default("en-ZA"),
    slug: text().unique(),
    storefront: integer({ mode: "boolean" }).notNull().default(false),
    whatsapp: text().notNull().default(""),
    created: integer().notNull().$defaultFn(Date.now),
  },
  (t) => [uniqueIndex("workspace_owner").on(t.owner)],
);
export const records = sqliteTable(
  "records",
  {
    id: text()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    businessId: text()
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    kind: text().notNull(),
    title: text().notNull(),
    status: text().notNull(),
    amount: integer().notNull().default(0),
    date: text().notNull(),
    related: text(),
    email: text().notNull().default(""),
    phone: text().notNull().default(""),
    detail: text().notNull().default(""),
    consent: integer({ mode: "boolean" }).notNull().default(false),
    created: integer().notNull().$defaultFn(Date.now),
  },
  (t) => [index("records_scope").on(t.businessId, t.kind, t.date)],
);
export const payments = sqliteTable(
  "payments",
  {
    id: text().primaryKey(),
    businessId: text()
      .notNull()
      .references(() => businesses.id),
    product: text().notNull(),
    amount: integer().notNull(),
    currency: text().notNull().default("ZAR"),
    mode: text().notNull(),
    status: text().notNull().default("creating"),
    checkoutId: text().unique(),
    paymentId: text().unique(),
    checkoutUrl: text(),
    created: integer().notNull().$defaultFn(Date.now),
    paidAt: integer(),
    expiresAt: integer(),
    refunded: integer().notNull().default(0),
  },
  (t) => [index("payments_scope").on(t.businessId, t.created)],
);
export const webhooks = sqliteTable("webhooks", {
  id: text().primaryKey(),
  type: text().notNull(),
  transactionId: text(),
  outcome: text().notNull(),
  created: integer().notNull().$defaultFn(Date.now),
});
export const aiUsage = sqliteTable(
  "ai_usage",
  {
    id: text().primaryKey(),
    businessId: text()
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    state: text().notNull(),
    created: integer().notNull().$defaultFn(Date.now),
  },
  (t) => [index("ai_usage_workspace").on(t.businessId, t.created)],
);
export const audit = sqliteTable(
  "audit",
  {
    id: text()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    businessId: text()
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    action: text().notNull(),
    target: text(),
    created: integer().notNull().$defaultFn(Date.now),
  },
  (t) => [index("audit_scope").on(t.businessId, t.created)],
);
export const publicLimits = sqliteTable("public_limits", {
  id: text().primaryKey(),
  count: integer().notNull(),
  expires: integer().notNull(),
});
