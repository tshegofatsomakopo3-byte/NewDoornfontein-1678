import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownToLine,
  ArrowUpRight,
  Bot,
  Check,
  Copy,
  RefreshCw,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";
import { Link } from "wouter";
import { client } from "../lib/api";
import { billingQuery, dashboardQuery, recordQuery } from "../queries/workspace";
import { plans, products } from "../../shared/catalog";
import { Download, Empty, Field, Headline, Select, dateLabel, err, money } from "./ui";
import { recommendations } from "./dashboard";
import { href } from "./navigation";
const formats = [
  "Promotion",
  "Sales script",
  "Social post",
  "Customer recovery",
  "Business assistant",
] as const;
export function Studio({ assistant = false }: { assistant?: boolean }) {
  const [format, setFormat] = useState<(typeof formats)[number]>(
      assistant ? "Business assistant" : "Promotion",
    ),
    [prompt, setPrompt] = useState(""),
    [text, setText] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [copied, setCopied] = useState(false);
  const qc = useQueryClient();
  const q = useQuery(recordQuery("ai"));
  const dash = useQuery(dashboardQuery(30, assistant));
  async function generate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setCopied(false);
    try {
      const r = await client.studio.generate({ format, prompt });
      setText(r.text);
      await qc.invalidateQueries();
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setError("Clipboard unavailable. Select and copy the text manually.");
    }
  }
  return (
    <>
      <Headline
        tag="CASHFLOW INTELLIGENCE"
        title={assistant ? "AI Business Assistant" : "AI Marketing Studio"}
        subtitle={
          assistant
            ? "Get advice guided by your workspace figures, not guesses."
            : "Create content customers want to read, in minutes."
        }
      />
      {assistant && (
        <section className="panel reco-panel">
          <header className="section-title">
            <div>
              <h2>Daily recommendations</h2>
              <p>Based on your current workspace and the last 30 days.</p>
            </div>
            <span className="metric-icon mint">
              <Sparkles size={19} />
            </span>
          </header>
          {dash.data ? (
            recommendations(dash.data).map((r) => (
              <Link href={href(r.route)} className="recommend-row" key={r.title}>
                <div>
                  <b>{r.title}</b>
                  <p>{r.detail}</p>
                </div>
                <ArrowUpRight size={17} />
              </Link>
            ))
          ) : (
            <p className="loading">
              {dash.isError ? "Could not load recommendations." : "Checking your numbers…"}
            </p>
          )}
        </section>
      )}
      <div className="work-split">
        <section className="panel feature-pad">
          <header className="section-title">
            <div>
              <h2>{assistant ? "Ask a business question" : "Create a draft"}</h2>
              <p>One successful generation uses one AI credit.</p>
            </div>
            <span className="metric-icon mint">
              {assistant ? <Bot size={20} /> : <Sparkles size={20} />}
            </span>
          </header>
          <form className="form-stack" onSubmit={generate}>
            {!assistant && (
              <Field label="Content type">
                <Select value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
                  {formats.slice(0, 4).map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </Select>
              </Field>
            )}
            <Field label={assistant ? "Your question" : "Your brief"}>
              <textarea
                aria-label={assistant ? "Your question" : "Your brief"}
                rows={7}
                minLength={8}
                maxLength={1800}
                required
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  assistant
                    ? "What should I focus on this week to improve cash flow?"
                    : "I run a barbershop in Durban. Write a short post to fill my Friday afternoon slots."
                }
              />
            </Field>
            <p className="tiny muted">
              Don’t include customer names, email addresses or other personal information. Review AI
              output before using it.
            </p>
            {error && (
              <p role="alert" className="notice error">
                {error}
              </p>
            )}
            <button className="btn primary" disabled={busy}>
              <Sparkles size={17} />
              {busy ? "Generating…" : assistant ? "Ask assistant" : "Generate draft"}
            </button>
          </form>
        </section>
        <section className="panel feature-pad">
          <header className="section-title">
            <div>
              <h2>{assistant ? "Assistant response" : "Your content"}</h2>
              <p>Successful generations are saved below.</p>
            </div>
            {text && (
              <button className="btn secondary" onClick={copy}>
                <Copy size={16} />
                {copied ? "Copied" : "Copy"}
              </button>
            )}
          </header>
          {text ? (
            <div className="preserve output">{text}</div>
          ) : (
            <Empty title="Nothing generated yet">Submit your brief or open a saved result.</Empty>
          )}
        </section>
      </div>
      <section className="panel feature-pad spacer">
        <header className="section-title">
          <div>
            <h2>Saved generations</h2>
            <p>The latest 50 results in your workspace.</p>
          </div>
        </header>
        {q.isError ? (
          <p className="notice error">{err(q.error)}</p>
        ) : q.data?.rows.length ? (
          q.data.rows.map((r) => (
            <button
              className="recommend-row"
              onClick={() => {
                setText(r.detail);
                setCopied(false);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              key={r.id}
            >
              <div>
                <b>{r.title}</b>
                <p>
                  {dateLabel(r.date)} · {r.detail.slice(0, 90)}
                </p>
              </div>
              <ArrowUpRight size={16} />
            </button>
          ))
        ) : (
          <p className="muted">No saved results yet.</p>
        )}
      </section>
    </>
  );
}
export function PlanCards({
  choose,
  current,
  busy,
}: {
  choose: (id: string) => void;
  current?: string;
  busy?: string;
}) {
  return (
    <div className="plan-grid">
      {plans.map((p) => (
        <article
          className={"panel plan-card " + (p.id === "business" ? "featured" : "")}
          key={p.id}
        >
          <div className="plan-name">
            <h2>{p.name}</h2>
            {p.id === "business" && <span className="status positive">POPULAR</span>}
          </div>
          <p>{p.note}</p>
          <div className="plan-price">
            R{p.price / 100}
            <span>/ month</span>
          </div>
          <ul>
            <li>
              <Check size={16} /> Business workspace
            </li>
            <li>
              <Check size={16} /> CRM, sales and invoices
            </li>
            <li>
              <Check size={16} /> {p.credits} AI credits / month
            </li>
          </ul>
          <button
            className={"btn " + (p.id === "business" ? "primary" : "secondary")}
            disabled={!!busy || (p.id === "free" && !!current)}
            onClick={() => choose(p.id)}
          >
            {busy === p.id
              ? "Opening…"
              : current === p.id
                ? p.id === "free"
                  ? "Current plan"
                  : "Renew " + p.name
                : p.id === "free"
                  ? "Get started free"
                  : "Choose " + p.name}
          </button>
        </article>
      ))}
    </div>
  );
}
export function Billing() {
  const q = useQuery({
    ...billingQuery(),
    refetchInterval: () =>
      new URLSearchParams(location.search).get("checkout") === "returned" ? 3500 : false,
  });
  const [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const response = new URLSearchParams(location.search).get("checkout");
  async function choose(product: string) {
    setError("");
    setMessage("");
    if (!q.data?.available) {
      setError("Yoco checkout is not enabled. No payment has been taken.");
      return;
    }
    setBusy(product);
    try {
      const checkout = await client.billing.checkout({ product, attempt: crypto.randomUUID() });
      window.location.assign(checkout.url);
    } catch (e) {
      setError(err(e));
      setBusy("");
    }
  }
  async function reconcile(id: string) {
    setBusy(id);
    setError("");
    try {
      const status = await client.billing.reconcile({ id });
      setMessage(
        `Recorded: ${status.recorded}. Yoco checkout: ${status.provider}. Access changes only on verified payment.`,
      );
      await q.refetch();
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy("");
    }
  }
  async function download(product: "templates" | "playbook") {
    setError("");
    try {
      Download(product + ".txt", await client.billing.download({ product }));
    } catch (e) {
      setError(err(e));
    }
  }
  return (
    <>
      <Headline
        tag="SUBSCRIPTIONS & PURCHASES"
        title="Plans & billing"
        subtitle="Prepay in South African rand. No automatic debit, no lock-in."
        action={
          <button className="btn secondary" onClick={() => q.refetch()}>
            <RefreshCw size={16} /> Refresh status
          </button>
        }
      />
      {q.isError && <p className="notice error">{err(q.error)}</p>}
      {q.data && !q.data.available && (
        <p className="notice">
          Yoco checkout is not enabled on this deployment. No purchase can be charged.
        </p>
      )}
      {q.data?.available && q.data.mode === "test" && (
        <p className="notice">
          Yoco test mode · sandbox access and purchases are kept separate from live billing.
        </p>
      )}
      {response && (
        <p className="notice">
          {response === "returned"
            ? "Returned from Yoco. Your purchase is unlocked only after a verified payment event appears in your history."
            : response === "cancelled"
              ? "Checkout was cancelled. No access was granted by this redirect."
              : "Checkout did not complete. Check your billing history for the verified status."}
        </p>
      )}
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {message && <output className="notice">{message}</output>}
      {q.data && (
        <div className="panel billing-summary">
          <span className="metric-icon mint">
            <Wallet size={21} />
          </span>
          <div>
            <b>{plans.find((p) => p.id === q.data.entitlement.plan)?.name} plan</b>
            <p>
              {q.data.entitlement.expiry
                ? "Access through " + dateLabel(q.data.entitlement.expiry)
                : "Your free workspace is active."}
            </p>
          </div>
        </div>
      )}
      <PlanCards choose={choose} current={q.data?.entitlement.plan} busy={busy} />
      <h2 className="subhead">Add-ons & growth products</h2>
      <div className="addon-grid">
        {products.map((p) => (
          <article key={p.id} className="panel plan-card">
            <span className="metric-icon mint">
              <Zap size={18} />
            </span>
            <h2>{p.name}</h2>
            <p>{p.note}</p>
            <button className="btn secondary" disabled={!!busy} onClick={() => choose(p.id)}>
              {busy === p.id ? "Opening…" : `Buy · ${money(p.price)}`}
            </button>
            {p.id !== "credits" && q.data?.entitlement.downloads.includes(p.id) && (
              <button
                className="btn primary"
                onClick={() => download(p.id as "templates" | "playbook")}
              >
                <ArrowDownToLine size={16} /> Download
              </button>
            )}
          </article>
        ))}
      </div>
      <section className="panel records-panel spacer">
        <header className="section-title">
          <div>
            <h2>Billing history</h2>
            <p>Payments and attempts associated with this workspace.</p>
          </div>
        </header>
        {q.data?.history.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Status</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {q.data.history.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>
                        {[...plans, ...products].find((p) => p.id === r.product)?.name ?? r.product}
                      </strong>
                      <small>
                        {r.mode.toUpperCase()} · {r.id.slice(0, 8)}
                      </small>
                    </td>
                    <td>
                      <span className={"status " + (r.status === "paid" ? "positive" : "")}>
                        {r.status}
                      </span>
                      {r.refunded > 0 && <small>{money(r.refunded)} refunded</small>}
                    </td>
                    <td>{money(r.amount)}</td>
                    <td>{dateLabel(r.created)}</td>
                    <td>
                      <button
                        className="btn secondary"
                        disabled={!!busy}
                        onClick={() => reconcile(r.id)}
                      >
                        {busy === r.id ? "Checking…" : "Check with Yoco"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No payments yet">
            Your transactions will appear here when you start checkout.
          </Empty>
        )}
      </section>
    </>
  );
}
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title + " | CASHFLOW OS";
  }, [title]);
}
