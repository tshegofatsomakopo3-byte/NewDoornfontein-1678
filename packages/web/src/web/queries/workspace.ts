import { orpc } from "../lib/api";
import type { Kind } from "../../shared/catalog";
export const workspaceQuery = (enabled: boolean) => ({
  ...orpc.work.get.queryOptions(),
  enabled,
  retry: false,
});
export const dashboardQuery = (days: 7 | 30 | 90, enabled: boolean) => ({
  ...orpc.dashboard.get.queryOptions({ input: { days } }),
  enabled,
  retry: false,
});
export const recordQuery = (kind: Kind, search = "", page = 0) =>
  orpc.work.list.queryOptions({ input: { kind, search, page } });
export const billingQuery = () => orpc.billing.get.queryOptions();
export const storeQuery = (slug: string) => ({
  ...orpc.store.get.queryOptions({ input: { slug } }),
  retry: false,
});
export const operationsQuery = () => orpc.operations.overview.queryOptions();
export const auditQuery = () => orpc.work.audit.queryOptions();
