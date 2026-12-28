import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownToLine, ExternalLink, Save, ShieldCheck } from "lucide-react";
import { Link } from "wouter";
import { client } from "../lib/api";
import { auditQuery, operationsQuery, recordQuery } from "../queries/workspace";
import type { Business } from "./records";
import { Download, Empty, Field, Headline, Select, dateLabel, err } from "./ui";
export function SettingsPage({ business }: { business: Business }) {
  const qc = useQueryClient(),
    events = useQuery(auditQuery()),
    requests = useQuery(recordQuery("privacy"));
  const [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function run(fn: () => Promise<unknown>, notice: string) {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await fn();
      await qc.invalidateQueries();
      setMessage(notice);
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy(false);
    }
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void run(
      () =>
        client.work.settings({
          name: String(f.get("name")),
          industry: String(f.get("industry")),
          whatsapp: String(f.get("whatsapp")),
          storefront: f.has("storefront"),
        }),
      "Workspace settings saved.",
    );
  }
  function request(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      f = new FormData(form);
    void run(async () => {
      await client.work.privacy({
        type: f.get("type") as "Correction" | "Deletion" | "Access",
        detail: String(f.get("detail")),
      });
      form.reset();
    }, "Privacy request submitted.");
  }
  return (
    <>
      <Headline
        tag="MANAGE WORKSPACE"
        title="Settings"
        subtitle="Update your business details, storefront and data preferences."
      />
      {message && <output className="notice">{message}</output>}
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      <div className="work-split">
        <section className="panel feature-pad">
          <header className="section-title">
            <div>
              <h2>Business profile</h2>
              <p>
                {business.country} · {business.currency} · {business.locale}
              </p>
            </div>
          </header>
          <form className="form-stack" onSubmit={save}>
            <Field label="Business name">
              <input
                name="name"
                aria-label="Name"
                defaultValue={business.name}
                required
                maxLength={140}
              />
            </Field>
            <Field label="Industry">
              <input
                name="industry"
                aria-label="Industry"
                defaultValue={business.industry}
                required
                maxLength={60}
              />
            </Field>
            <Field label="Business WhatsApp number">
              <input
                type="tel"
                name="whatsapp"
                aria-label="Business WhatsApp number"
                placeholder="+27…"
                defaultValue={business.whatsapp}
                pattern="\+[1-9][0-9]{7,14}"
              />
            </Field>
            <label className="check">
              <input type="checkbox" aria-label="Publish storefront to the web" name="storefront" defaultChecked={business.storefront} />{" "}
              Publish storefront to the web
            </label>
            <div className="form-footer">
              {business.storefront && (
                <Link className="btn secondary" href={"/store/" + business.slug}>
                  View storefront <ExternalLink size={15} />
                </Link>
              )}
              <button className="btn primary" disabled={busy}>
                <Save size={16} /> Save settings
              </button>
            </div>
          </form>
        </section>
        <section className="panel feature-pad">
          <header className="section-title">
            <div>
              <h2>Privacy & your data</h2>
              <p>Export or submit a request about your data.</p>
            </div>
            <span className="metric-icon mint">
              <ShieldCheck size={19} />
            </span>
          </header>
          <button
            className="btn secondary"
            disabled={busy}
            onClick={() =>
              run(
                async () =>
                  Download(
                    "cashflow-workspace.json",
                    JSON.stringify(await client.work.export(), null, 2),
                    "application/json",
                  ),
                "Workspace data exported.",
              )
            }
          >
            <ArrowDownToLine size={16} /> Export workspace data
          </button>
          <form className="form-stack spacer" onSubmit={request}>
            <Field label="Privacy request">
              <Select name="type">
                <option>Access</option>
                <option>Correction</option>
                <option>Deletion</option>
              </Select>
            </Field>
            <Field label="Request details">
              <textarea
                name="detail"
                aria-label="Details"
                minLength={8}
                maxLength={2000}
                rows={3}
                required
              />
            </Field>
            <button className="btn primary" disabled={busy}>
              Submit request
            </button>
          </form>
          {requests.data?.rows.map((r) => (
            <p key={r.id} className="recommend-row">
              {r.title}
              <span className="status">{r.status}</span>
            </p>
          ))}
          <Link href="/privacy" className="soft-link spacer">
            Read the privacy notice
          </Link>
        </section>
      </div>
      <section className="panel feature-pad spacer">
        <header className="section-title">
          <div>
            <h2>Workspace audit log</h2>
            <p>Recent changes to records in your workspace.</p>
          </div>
        </header>
        {events.isError ? (
          <p className="notice error">{err(events.error)}</p>
        ) : events.data?.length ? (
          events.data.map((e) => (
            <div className="recommend-row" key={e.id}>
              <b>{e.action.replace(":", " · ")}</b>
              <span className="muted">{dateLabel(e.created)}</span>
            </div>
          ))
        ) : (
          <Empty title="No record changes">Changes to business records will show here.</Empty>
        )}
      </section>
    </>
  );
}
export function AdminPage() {
  const q = useQuery(operationsQuery());
  const [error, setError] = useState(""),
    [busy, setBusy] = useState("");
  async function resolve(id: string) {
    setBusy(id);
    setError("");
    try {
      await client.operations.resolve({ id });
      await q.refetch();
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy("");
    }
  }
  return (
    <>
      <Headline
        tag="PLATFORM OPERATIONS"
        title="Administration"
        subtitle="Review open cases, payment states and webhook reconciliation."
      />
      {(error || q.isError) && <p className="notice error">{error || err(q.error)}</p>}
      {q.data && (
        <>
          <div className="notice">
            {q.data.workspaces} registered workspaces ·{" "}
            {q.data.billing.map((r) => `${r.n} ${r.status}`).join(" · ") || "No payment activity"}
          </div>
          <section className="panel feature-pad">
            <h2>Open cases</h2>
            {q.data.tickets.length ? (
              q.data.tickets.map((t) => (
                <div className="recommend-row" key={t.id}>
                  <div>
                    <b>
                      {t.title} · {t.business}
                    </b>
                    <p className="preserve">{t.detail}</p>
                  </div>
                  <button className="btn secondary" disabled={!!busy} onClick={() => resolve(t.id)}>
                    Mark resolved
                  </button>
                </div>
              ))
            ) : (
              <p className="muted">No open cases.</p>
            )}
          </section>
          <section className="panel feature-pad spacer">
            <h2>Latest webhook events</h2>
            {q.data.events.length ? (
              q.data.events.map((e) => (
                <div key={e.id} className="recommend-row">
                  <div>
                    <b>{e.type}</b>
                    <p>{e.transactionId ?? e.id}</p>
                  </div>
                  <span className="status">{e.outcome}</span>
                </div>
              ))
            ) : (
              <p className="muted">No events received.</p>
            )}
          </section>
        </>
      )}
    </>
  );
}
