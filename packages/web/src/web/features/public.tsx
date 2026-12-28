import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  FileText,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
  Wallet,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { client } from "../lib/api";
import { storeQuery } from "../queries/workspace";
import { Brand, Empty, Field, Modal, err, money, today } from "./ui";
import { PlanCards, usePageTitle } from "./growth";
function PublicFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="public">
      <header className="public-nav">
        <Brand />
        <nav aria-label="Public pages">
          <Link href="/about">Product</Link>
          <Link href="/pricing">Pricing</Link>
        </nav>
        <Link className="btn primary" href="/">
          Open workspace <ArrowRight size={16} />
        </Link>
      </header>
      <main>{children}</main>
      <footer className="public-footer">
        <Brand />
        <span>Your business. Your customers. Your money.</span>
        <Link href="/privacy">Privacy</Link>
      </footer>
    </div>
  );
}
const highlights = [
  {
    Icon: Users,
    title: "Customers & CRM",
    copy: "Keep contact details, leads and opt-ins organised.",
  },
  {
    Icon: Wallet,
    title: "Sales & expenses",
    copy: "Track what comes in, what goes out, and what’s left.",
  },
  {
    Icon: FileText,
    title: "Invoices & quotes",
    copy: "Create clear, printable business documents.",
  },
  { Icon: CalendarDays, title: "Bookings", copy: "Accept requests and organise appointments." },
  {
    Icon: Store,
    title: "Digital storefront",
    copy: "Publish products and services with a shareable link.",
  },
  {
    Icon: Sparkles,
    title: "AI Marketing Studio",
    copy: "Draft offers, sales scripts and customer win-back campaigns.",
  },
];
export function About() {
  usePageTitle("Business growth for South Africa");
  return (
    <PublicFrame>
      <section className="public-hero">
        <div>
          <span className="pill glow">
            <i /> BUILT FOR SOUTH AFRICAN BUSINESS
          </span>
          <h1>
            Your business.
            <br />
            Your customers.
            <br />
            <em>Your money.</em>
          </h1>
          <p>
            One workspace to attract customers, increase sales and stay on top of cash flow. Built
            for the way small businesses work.
          </p>
          <div className="inline-actions">
            <Link className="btn primary" href="/?auth=signup">
              Start free <ArrowRight size={18} />
            </Link>
            <Link className="btn dark-secondary" href="/pricing">
              See pricing
            </Link>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="orbit" />
          <div className="hero-tile one">
            <span className="metric-icon mint">
              <Wallet size={21} />
            </span>
            <div>
              <b>Cash flow</b>
              <p>Know what’s coming in.</p>
            </div>
            <ArrowUpRight size={19} />
          </div>
          <div className="hero-tile two">
            <span className="metric-icon lavender">
              <ChartNoAxesCombined size={25} />
            </span>
            <div>
              <b>Business intelligence</b>
              <p>Make your next move with confidence.</p>
            </div>
          </div>
          <div className="hero-tile three">
            <span className="metric-icon blue">
              <Sparkles size={21} />
            </span>
            <div>
              <b>AI Marketing Studio</b>
              <p>Go from idea to campaign.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="public-body">
        <div className="eyebrow">
          <i /> THE WORKSPACE
        </div>
        <h2>Everything you need to run your business.</h2>
        <p>
          For barbers, salons, car washes, mechanics, freelancers, retailers and service providers.
        </p>
        <div className="highlight-grid">
          {highlights.map(({ Icon, title, copy }) => (
            <article className="panel feature-pad" key={title}>
              <span className="metric-icon mint">
                <Icon size={20} />
              </span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>
    </PublicFrame>
  );
}
export function Pricing() {
  usePageTitle("Pricing");
  const [, go] = useLocation();
  return (
    <PublicFrame>
      <section className="public-body">
        <span className="eyebrow">
          <i /> SIMPLE PREPAID PRICING
        </span>
        <h1>Start free. Grow at your pace.</h1>
        <p>
          No automatic debit. Paid plans are purchased through hosted Yoco checkout when enabled.
        </p>
        <PlanCards
          choose={(id) => go(id === "free" ? "/?auth=signup" : "/workspace/billing?auth=signin")}
        />
        <section className="panel feature-pad spacer">
          <h2>Need more flexibility?</h2>
          <p>
            Purchase extra AI credits, client retention templates or a 30-day growth playbook from
            your billing workspace.
          </p>
          <Link href="/workspace/billing" className="soft-link">
            Explore add-ons <ArrowUpRight size={15} />
          </Link>
        </section>
      </section>
    </PublicFrame>
  );
}
export function Privacy() {
  usePageTitle("Privacy");
  return (
    <PublicFrame>
      <article className="public-body policy">
        <span className="eyebrow">
          <i /> DATA & PRIVACY
        </span>
        <h1>Privacy notice</h1>
        <p>
          We use account and workspace information to operate CASHFLOW OS, and separate business
          data by workspace. Business owners control what they enter and who they collect it from.
        </p>
        <h2>Information used to run the service</h2>
        <p>
          We store profile information, CRM entries, business records, support messages and billing
          references. A published storefront displays only the business’s public profile and
          published listings. Storefront requests go to the seller so they can respond.
        </p>
        <h2>Payments and AI</h2>
        <p>
          Yoco hosts checkout and processes card data; this app stores transaction references and
          payment status, not card numbers. If you use the AI tools, your brief and relevant
          business totals are sent to the AI provider. Avoid sending personal information in AI
          prompts.
        </p>
        <h2>WhatsApp and service analytics</h2>
        <p>
          Opening WhatsApp takes you to an external service. Drafting a message does not send it.
          The platform uses service analytics to understand product usage and performance.
        </p>
        <h2>Access, correction and deletion</h2>
        <p>
          Export your workspace data in Settings. Submit access, correction or deletion requests
          there for review; some billing or legal records may need to be retained.
        </p>
        <Link href="/workspace/settings" className="btn primary">
          <ShieldCheck size={17} /> Privacy settings
        </Link>
      </article>
    </PublicFrame>
  );
}
export function Storefront({ slug }: { slug: string }) {
  const q = useQuery(storeQuery(slug));
  usePageTitle(q.data?.name ?? "Storefront");
  const [request, setRequest] = useState<{
      id: string;
      title: string;
      kind: "order" | "booking";
    }>(),
    [ref, setRef] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!request) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const r = await client.store.request({
        slug,
        product: request.id,
        kind: request.kind,
        name: String(f.get("name")),
        email: String(f.get("email")),
        notice: true,
        website: String(f.get("website") ?? ""),
        date: f.get("date") ? String(f.get("date")) : undefined,
        time: f.get("time") ? String(f.get("time")) : undefined,
      });
      setRef(r.reference);
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <PublicFrame>
      <section className="public-body">
        <span className="eyebrow">
          <i /> DIGITAL STOREFRONT
        </span>
        <h1>{q.data?.name ?? "Storefront"}</h1>
        {q.isPending ? (
          <p className="loading">Loading storefront…</p>
        ) : q.isError ? (
          <Empty title="Storefront unavailable">{err(q.error)}</Empty>
        ) : (
          <>
            <p>{q.data.industry} · South Africa</p>
            {q.data.whatsapp && (
              <a
                className="btn secondary"
                href={"https://wa.me/" + q.data.whatsapp.replace("+", "")}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={17} /> Contact on WhatsApp
              </a>
            )}
            {q.data.products.length ? (
              <div className="highlight-grid spacer">
                {q.data.products.map((p) => (
                  <article className="panel feature-pad public-product" key={p.id}>
                    <span className="metric-icon mint">
                      <ShoppingBag size={20} />
                    </span>
                    <h3>{p.title}</h3>
                    <p className="preserve">{p.description}</p>
                    <strong>{money(p.price, q.data.currency)}</strong>
                    <div className="inline-actions">
                      <button
                        className="btn primary"
                        onClick={() => {
                          setRequest({ id: p.id, kind: "order", title: p.title });
                          setRef("");
                          setError("");
                        }}
                      >
                        Request order
                      </button>
                      <button
                        className="btn secondary"
                        onClick={() => {
                          setRequest({ id: p.id, kind: "booking", title: p.title });
                          setRef("");
                          setError("");
                        }}
                      >
                        Book
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <Empty title="No listings yet">
                Check back after the business adds products or services.
              </Empty>
            )}
          </>
        )}
        {request && (
          <Modal
            title={
              ref
                ? "Request received"
                : request.kind === "order"
                  ? "Order request"
                  : "Booking request"
            }
            close={() => setRequest(undefined)}
          >
            {ref ? (
              <div className="form-stack">
                <p>
                  Reference <b>{ref}</b>. The business can now review your request. This is not a
                  confirmed purchase or appointment.
                </p>
                <button className="btn primary" onClick={() => setRequest(undefined)}>
                  Done
                </button>
              </div>
            ) : (
              <form className="form-stack" onSubmit={submit}>
                <p className="muted">
                  {request.title} · The business will review your request. No payment is collected
                  here.
                </p>
                <Field label="Name">
                  <input name="name" aria-label="Name" minLength={2} maxLength={80} required />
                </Field>
                <Field label="Email">
                  <input name="email" aria-label="Email" type="email" maxLength={200} required />
                </Field>
                {request.kind === "booking" && (
                  <div className="form-grid">
                    <Field label="Preferred date">
                      <input name="date" aria-label="Date" type="date" min={today()} required />
                    </Field>
                    <Field label="Preferred time (SAST)">
                      <input name="time" aria-label="Time" type="time" required />
                    </Field>
                  </div>
                )}
                <label className="check">
                  <input type="checkbox" aria-label="Agree to share details with the business" required /> I agree to share these details with the
                  business for this request.
                </label>
                {error && <p className="notice error">{error}</p>}
                <button className="btn primary" disabled={busy}>
                  {busy ? "Submitting…" : "Submit request"}
                </button>
              </form>
            )}
          </Modal>
        )}
      </section>
    </PublicFrame>
  );
}
