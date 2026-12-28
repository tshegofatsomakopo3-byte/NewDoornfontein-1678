import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  CirclePlus,
  FileText,
  MoveUpRight,
  Plus,
  Sparkles,
  Users,
  Wallet,
  ChartNoAxesCombined,
  Activity,
  ShoppingBag,
  ReceiptText,
} from "lucide-react";
import { Link } from "wouter";
import type { client } from "../lib/api";
import { dashboardQuery } from "../queries/workspace";
import { Empty, Headline, Select, money, dateLabel } from "./ui";
import { href } from "./navigation";
export type Snapshot = Awaited<ReturnType<typeof client.dashboard.get>>;
export function recommendations(s?: Snapshot) {
  if (!s)
    return [
      {
        title: "Put your first sale on the books",
        detail:
          "Start tracking the money coming in so your workspace can surface useful next steps.",
        route: "sales",
      },
    ];
  const next = [];
  if (s.openCount)
    next.push({
      title: `Follow up on ${s.openCount} open invoice${s.openCount === 1 ? "" : "s"}`,
      detail: `${money(s.openAmount)} is marked as sent and not yet paid. Start with your oldest invoice.`,
      route: "invoices",
    });
  if (s.orders)
    next.push({
      title: `Review ${s.orders} new storefront ${s.orders === 1 ? "request" : "requests"}`,
      detail: "Confirm stock, collection and payment terms directly with the customer.",
      route: "orders",
    });
  if (s.totals.expense > s.totals.income)
    next.push({
      title: "Review your cash outflow",
      detail: `Recorded cash outflow exceeds inflow by ${money(s.totals.expense - s.totals.income)} this period. Check your biggest costs.`,
      route: "expenses",
    });
  if (s.upcoming)
    next.push({
      title: `Check your ${s.upcoming} upcoming booking${s.upcoming === 1 ? "" : "s"}`,
      detail: "Confirm requests and check that the diary is up to date.",
      route: "bookings",
    });
  if (s.renewal && s.renewal - Date.now() < 5 * 86400000)
    next.push({
      title: "Your prepaid plan ends soon",
      detail: `Renew by ${dateLabel(s.renewal)}. There is no automatic debit.`,
      route: "billing",
    });
  if (!s.customers)
    next.push({
      title: "Add your first customer",
      detail: "Keep contact details and marketing opt-ins in one place.",
      route: "customers",
    });
  if (!s.totals.income)
    next.push({
      title: "Record money coming in",
      detail: "Log a received sale or mark an invoice as paid to see it in your cash flow.",
      route: "sales",
    });
  return next.length
    ? next
    : [
        {
          title: "Check what brought in cash",
          detail: `You recorded ${money(s.totals.income)} in cash inflow. Review your latest sales for work worth repeating.`,
          route: "sales",
        },
      ];
}
export function Dashboard({
  live,
  name,
  analytics = false,
  onAdd,
}: {
  live: boolean;
  name?: string;
  analytics?: boolean;
  onAdd: () => void;
}) {
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const q = useQuery(dashboardQuery(days, live));
  const s = q.data;
  const rec = recommendations(s)[0]!;
  const totals = s?.totals ?? { income: 0, expense: 0 };
  const metrics = [
    {
      label: "Total revenue",
      value: money(totals.income),
      sub: "Money received",
      icon: Wallet,
      tint: "mint",
      to: "sales",
    },
    {
      label: "Total expenses",
      value: money(totals.expense),
      sub: "Money paid out",
      icon: ArrowDownLeft,
      tint: "peach",
      to: "expenses",
    },
    {
      label: "Net cash flow",
      value: money(totals.income - totals.expense),
      sub: "Income less expenses",
      icon: ChartNoAxesCombined,
      tint: "lavender",
      to: "analytics",
    },
    {
      label: "Active invoices",
      value: String(s?.openCount ?? 0).padStart(2, "0"),
      sub: `${money(s?.openAmount ?? 0)} outstanding`,
      icon: FileText,
      tint: "blue",
      to: "invoices",
    },
  ];
  return (
    <>
      <Headline
        tag={analytics ? "BUSINESS INTELLIGENCE" : "BUSINESS OVERVIEW"}
        title={
          analytics
            ? "Cash flow analytics"
            : name
              ? `Welcome back, ${name.split(" ")[0]}.`
              : "Business overview"
        }
        subtitle={
          analytics
            ? "Track how money moves through your business."
            : "Here’s what’s happening with your business today."
        }
        action={
          <div className="head-actions">
            <Select
              aria-label="Reporting period"
              value={days}
              onChange={(e) => setDays(Number(e.target.value) as 7 | 30 | 90)}
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </Select>
            <button className="btn primary" onClick={onAdd}>
              <Plus size={17} /> Quick add
            </button>
          </div>
        }
      />
      {q.isError && (
        <p className="notice error">
          We couldn’t load your business figures.{" "}
          <button className="text-btn" onClick={() => q.refetch()}>
            Retry
          </button>
        </p>
      )}
      <div className="metrics">
        {metrics.map(({ label, value, sub, icon: Icon, tint, to }) => (
          <Link className="metric panel" href={href(to)} key={label}>
            <div className="metric-top">
              <span className={"metric-icon " + tint}>
                <Icon size={19} />
              </span>
              <ArrowUpRight size={16} className="metric-arrow" />
            </div>
            <div className="metric-label">{label}</div>
            <div className="metric-value">{live && !s ? "—" : value}</div>
            <div className="metric-sub">
              <span />
              {sub}
            </div>
          </Link>
        ))}
      </div>
      <div className={"middle " + (analytics ? "wide" : "")}>
        <CashChart data={s} days={days} />
        {!analytics && (
          <section className="insight">
            <div className="orbit" aria-hidden="true" />
            <div className="insight-top">
              <span className="insight-icon">
                <Sparkles size={20} />
              </span>
              <span className="pill glow">
                <i /> AT A GLANCE
              </span>
            </div>
            <p className="insight-kicker">CASHFLOW INTELLIGENCE</p>
            <h2>Your next best move.</h2>
            <p className="insight-copy">
              Practical recommendations for a healthier business, grounded in your numbers.
            </p>
            <Link href={href(rec.route)} className="insight-task">
              <span className="task-dot" />
              <span>{rec.title}</span>
              <ChevronRight size={17} />
            </Link>
            <Link href={href("assistant")} className="insight-link">
              Open AI Assistant <MoveUpRight size={14} />
            </Link>
          </section>
        )}
      </div>
      <div className="bottom-grid">
        <section className="panel activity">
          <header className="section-title">
            <div>
              <h2>Recent activity</h2>
              <p>The latest updates from your workspace.</p>
            </div>
            <Link className="soft-link" href={href(live ? "settings" : "sales")}>
              View details <ArrowUpRight size={13} />
            </Link>
          </header>
          {s?.activity.length ? (
            <div className="activity-list">
              {s.activity.map((a) => (
                <div className="activity-row" key={a.id}>
                  <span className="metric-icon mint">
                    <Activity size={16} />
                  </span>
                  <div>
                    <strong>{a.title}</strong>
                    <small>
                      {dateLabel(a.date)} · {a.status}
                    </small>
                  </div>
                  {a.amount > 0 && <b>{money(a.amount)}</b>}
                </div>
              ))}
            </div>
          ) : (
            <Empty title="No activity yet">
              New sales, invoices and bookings will appear here.
            </Empty>
          )}
        </section>
        <section className="panel quick">
          <header className="section-title">
            <div>
              <h2>Quick actions</h2>
              <p>Get everyday work done faster.</p>
            </div>
          </header>
          {[
            { title: "Record a sale", to: "sales", Icon: ShoppingBag },
            { title: "Create an invoice", to: "invoices", Icon: FileText },
            { title: "Add a customer", to: "customers", Icon: Users },
          ].map(({ title, to, Icon }) => (
            <Link key={to} className="quick-row" href={href(to) + "?new=1"}>
              <span className="metric-icon mint">
                <Icon size={17} />
              </span>
              {title}
              <ChevronRight size={16} />
            </Link>
          ))}
        </section>
      </div>
    </>
  );
}
function CashChart({ data, days }: { data?: Snapshot; days: number }) {
  const [active, setActive] = useState<number | null>(null);
  const top = 15,
    bottom = 142,
    w = 600;
  const series =
    data?.series ??
    Array.from({ length: days }, (_, idx) => ({
      date: new Date(Date.now() - (days - 1 - idx) * 86400000).toISOString().slice(0, 10),
      income: 0,
      expense: 0,
    }));
  const max = Math.max(0, ...series.map((d) => Math.max(d.income, d.expense)));
  const magnitude = max ? Math.pow(10, Math.floor(Math.log10(max))) : 100;
  const limit = max ? Math.ceil(max / magnitude) * magnitude : 400;
  const line = (key: "income" | "expense") =>
    series
      .map(
        (p, i) =>
          `${i ? "L" : "M"}${(i * w) / (series.length - 1)},${bottom - (p[key] / limit) * (bottom - top)}`,
      )
      .join(" ");
  const indexes = Array.from({ length: 6 }, (_, i) => Math.round((i * (series.length - 1)) / 5));
  const point = active === null ? null : series[Math.min(active, series.length - 1)];
  return (
    <section className="panel chart-panel">
      <header className="section-title">
        <div>
          <h2>Cash flow</h2>
          <p>Money in and out over time</p>
        </div>
        <div className="legend">
          <span>
            <i /> Income
          </span>
          <span>
            <i /> Expenses
          </span>
        </div>
      </header>
      <div className="chart-area">
        <div className="axis-y">
          {[4, 3, 2, 1, 0].map((i) => (
            <span key={i}>
              {new Intl.NumberFormat("en-ZA", {
                notation: max > 100000 ? "compact" : "standard",
                maximumFractionDigits: 1,
              })
                .format((i * limit) / 400)
                .replace(/^/, "R")}
            </span>
          ))}
        </div>
        <div className="graph">
          <svg
            viewBox="0 0 600 157"
            preserveAspectRatio="none"
            aria-label={max ? "Cash flow line chart" : "Cash flow is zero in this period"}
            className="cash-graphic"
            onPointerLeave={() => setActive(null)}
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              setActive(
                Math.max(
                  0,
                  Math.min(
                    series.length - 1,
                    Math.round(((e.clientX - box.left) / box.width) * (series.length - 1)),
                  ),
                ),
              );
            }}
          >
            <defs>
              <linearGradient
                id="cash-fill"
                x1="0"
                x2="0"
                y1="0"
                y2="1"
                gradientUnits="objectBoundingBox"
              >
                <stop stopColor="#2dcf9b" stopOpacity=".23" />
                <stop offset="1" stopColor="#2dcf9b" stopOpacity=".02" />
              </linearGradient>
            </defs>
            {[0, 1, 2, 3, 4].map((i) => (
              <line
                key={i}
                x1="0"
                x2="600"
                y1={top + (i * (bottom - top)) / 4}
                y2={top + (i * (bottom - top)) / 4}
                stroke="#e6ebf0"
                strokeDasharray="4 5"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {max > 0 && (
              <path d={line("income") + ` L600,${bottom} L0,${bottom} Z`} fill="url(#cash-fill)" />
            )}
            <path
              d={line("income")}
              fill="none"
              stroke="#07a779"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={line("expense")}
              fill="none"
              stroke="#8d9db7"
              strokeDasharray="4 6"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
            {max > 0 && active !== null && (
              <line
                x1={(active * w) / (series.length - 1)}
                x2={(active * w) / (series.length - 1)}
                y1={top}
                y2={bottom}
                stroke="#62728b"
                strokeDasharray="3 4"
              />
            )}
          </svg>
          {max === 0 && (
            <div className="chart-empty">
              <span>
                <Activity size={16} />
              </span>
              <b>No cash flow recorded yet</b>
              <small>Record a sale or expense to see it here.</small>
            </div>
          )}
          {max > 0 && point && (
            <div className="chart-tooltip">
              {dateLabel(point.date)} · {money(point.income)} in · {money(point.expense)} out
            </div>
          )}
          <div className="axis-x">
            {indexes.map((i) => (
              <span key={i}>
                {new Intl.DateTimeFormat("en-ZA", {
                  day: "numeric",
                  month: "short",
                  timeZone: "UTC",
                }).format(new Date(series[i]!.date))}
              </span>
            ))}
          </div>
        </div>
      </div>
      {data && max > 0 && (
        <div className="chart-summary">
          <span>
            Previous period in: <b>{money(data.prior.income)}</b>
          </span>
          <span>
            Previous period out: <b>{money(data.prior.expense)}</b>
          </span>
        </div>
      )}
    </section>
  );
}
export const quickActions = [
  { id: "sales", name: "Record a sale", Icon: CirclePlus },
  { id: "expenses", name: "Log an expense", Icon: ReceiptText },
  { id: "invoices", name: "Create an invoice", Icon: FileText },
  { id: "customers", name: "Add a customer", Icon: Users },
  { id: "bookings", name: "Add a booking", Icon: CalendarDays },
];
