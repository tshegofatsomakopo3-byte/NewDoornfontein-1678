import {
  LayoutGrid,
  Users,
  ShoppingBag,
  ReceiptText,
  FileText,
  ClipboardList,
  CalendarDays,
  Store,
  MessageCircle,
  Sparkles,
  Bot,
  Wallet,
  Settings,
  LifeBuoy,
  ShieldCheck,
  ChartNoAxesCombined,
  Package,
} from "lucide-react";
import type { Kind } from "../../shared/catalog";
export const base = "/workspace";
export const nav = [
  {
    label: "WORKSPACE",
    items: [
      { id: "overview", name: "Overview", icon: LayoutGrid },
      { id: "customers", name: "Customers", icon: Users, kind: "customer" },
      { id: "sales", name: "Sales", icon: ShoppingBag, kind: "sale" },
      { id: "expenses", name: "Expenses", icon: ReceiptText, kind: "expense" },
      { id: "invoices", name: "Invoices", icon: FileText, kind: "invoice" },
      { id: "quotes", name: "Quotations", icon: ClipboardList, kind: "quote" },
      { id: "bookings", name: "Bookings", icon: CalendarDays, kind: "booking" },
    ],
  },
  {
    label: "GROWTH",
    items: [
      { id: "storefront", name: "Storefront", icon: Store, kind: "product" },
      { id: "orders", name: "Orders", icon: Package, kind: "order" },
      { id: "studio", name: "AI Marketing Studio", icon: Sparkles },
      { id: "assistant", name: "AI Assistant", icon: Bot },
      { id: "whatsapp", name: "WhatsApp", icon: MessageCircle, kind: "campaign" },
      { id: "analytics", name: "Analytics", icon: ChartNoAxesCombined },
    ],
  },
  {
    label: "MANAGE",
    items: [
      { id: "billing", name: "Plans & billing", icon: Wallet },
      { id: "settings", name: "Settings", icon: Settings },
      { id: "support", name: "Help & support", icon: LifeBuoy, kind: "support" },
      { id: "admin", name: "Administration", icon: ShieldCheck },
    ],
  },
] as const;
export type NavItem = { id: string; name: string; icon: typeof LayoutGrid; kind?: Kind };
export const navItems: NavItem[] = nav.flatMap((g) => [...g.items] as NavItem[]);
export const href = (id: string) => (id === "overview" ? "/" : base + "/" + id);
