import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownToLine,
  ExternalLink,
  FileText,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { client } from "../lib/api";
import { recordQuery } from "../queries/workspace";
import { statuses, type Kind } from "../../shared/catalog";
import {
  Empty,
  Field,
  Headline,
  Modal,
  Select,
  SoftLink,
  dateLabel,
  err,
  money,
  today,
} from "./ui";
import type { NavItem } from "./navigation";
type Row = Awaited<ReturnType<typeof client.work.list>>["rows"][number];
export type Business = NonNullable<Awaited<ReturnType<typeof client.work.get>>["business"]>;
const meta: Partial<Record<Kind, [string, string]>> = {
  customer: ["customer", "Manage contact details, leads and marketing preferences."],
  sale: ["sale", "Track money received and sales still pending."],
  expense: ["expense", "Keep track of operating costs and outstanding expenses."],
  invoice: ["invoice", "Create, print and track professional invoices."],
  quote: ["quotation", "Prepare clear estimates and track customer decisions."],
  booking: ["booking", "Organise appointments and review online booking requests."],
  product: ["listing", "Publish products or services to your digital storefront."],
  order: ["order", "Review requests submitted through your storefront."],
  campaign: ["campaign", "Draft opt-in WhatsApp messages and keep a history of prepared messages."],
  support: ["ticket", "Ask for help and track the status of your requests."],
};
const hasAmount = ["sale", "expense", "invoice", "quote", "product", "order"];
const withContact = ["customer", "booking", "invoice", "quote"];
export function RecordsPage({
  item,
  business,
  openNew,
}: {
  item: NavItem;
  business: Business;
  openNew: boolean;
}) {
  const kind = item.kind!,
    [noun, desc] = meta[kind] ?? ["record", ""];
  const [search, setSearch] = useState(""),
    [page, setPage] = useState(0),
    [editing, setEditing] = useState<Row | null | undefined>(
      openNew && !["order", "campaign"].includes(kind) ? null : undefined,
    ),
    [print, setPrint] = useState<Row>(),
    [wa, setWa] = useState(false),
    [loc, go] = useLocation();
  const q = useQuery(recordQuery(kind, search, page));
  const rows = q.data?.rows ?? [];
  const close = () => {
    setEditing(undefined);
    if (openNew) go(loc, { replace: true });
  };
  const canCreate = !["order", "campaign"].includes(kind);
  const action =
    kind === "campaign" ? (
      <button className="btn primary" onClick={() => setWa(true)}>
        <MessageCircle size={17} /> Compose message
      </button>
    ) : canCreate ? (
      <button className="btn primary" onClick={() => setEditing(null)}>
        <Plus size={17} /> {kind === "support" ? "Submit a ticket" : "New " + noun}
      </button>
    ) : undefined;
  return (
    <>
      <Headline
        tag={
          kind === "support"
            ? "CUSTOMER CARE"
            : kind === "product" || kind === "campaign"
              ? "GROWTH TOOLS"
              : "WORKSPACE"
        }
        title={item.name}
        subtitle={desc}
        action={action}
      />
      {kind === "product" && (
        <div className="notice store-note">
          <div>
            <b>
              {business.storefront ? "Your storefront is published" : "Your storefront is private"}
            </b>
            <p>Listings set to Published appear on your public storefront once it’s enabled.</p>
          </div>
          {business.storefront ? (
            <SoftLink href={"/store/" + business.slug}>Open storefront</SoftLink>
          ) : (
            <SoftLink href="/workspace/settings">Publish in Settings</SoftLink>
          )}
        </div>
      )}
      {kind === "campaign" && (
        <div className="notice">
          Only opted-in contacts with a valid international number can be selected. Opening WhatsApp
          does not send the message.
        </div>
      )}
      <section className="panel records-panel">
        <header className="section-title">
          <div>
            <h2>{kind === "campaign" ? "Campaign history" : "All " + item.name.toLowerCase()}</h2>
            <p>
              {rows.length} {rows.length === 1 ? "result" : "results"} on this page
            </p>
          </div>
          <label className="search-input">
            <Search size={17} />
            <input
              aria-label={"Search " + item.name.toLowerCase()}
              placeholder={"Search " + item.name.toLowerCase()}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          </label>
        </header>
        {q.isPending ? (
          <p className="loading">Loading {item.name.toLowerCase()}…</p>
        ) : q.isError ? (
          <p className="notice error">
            {err(q.error)}{" "}
            <button className="text-btn" onClick={() => q.refetch()}>
              Retry
            </button>
          </p>
        ) : rows.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{kind === "customer" ? "Customer" : "Name"}</th>
                  <th>Status</th>
                  <th>Date</th>
                  {hasAmount.includes(kind) && <th>Amount</th>}
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.title}</strong>
                      {r.email && <small>{r.email}</small>}
                      {["support", "campaign"].includes(kind) && (
                        <small className="wrap-detail">{r.detail}</small>
                      )}
                    </td>
                    <td>
                      <span
                        className={
                          "status " +
                          ([
                            "Paid",
                            "Active",
                            "Received",
                            "Published",
                            "Confirmed",
                            "Accepted",
                            "Resolved",
                          ].includes(r.status)
                            ? "positive"
                            : "")
                        }
                      >
                        {r.status}
                      </span>
                    </td>
                    <td>{dateLabel(r.date)}</td>
                    {hasAmount.includes(kind) && <td>{money(r.amount, business.currency)}</td>}
                    <td>
                      <div className="row-actions">
                        {["invoice", "quote"].includes(kind) && (
                          <button
                            className="icon-btn"
                            aria-label={"Print " + r.title}
                            title="View / print"
                            onClick={() => setPrint(r)}
                          >
                            <FileText size={16} />
                          </button>
                        )}
                        {!["campaign", "support"].includes(kind) && (
                          <button
                            className="icon-btn"
                            aria-label={"Edit " + r.title}
                            title="Edit"
                            onClick={() => setEditing(r)}
                          >
                            <Pencil size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title={search ? "No matching results" : `No ${item.name.toLowerCase()} yet`}>
            {search
              ? "Try a different search term."
              : canCreate
                ? `Create your first ${noun} to get started.`
                : kind === "order"
                  ? "Order requests will appear here when customers submit them."
                  : "Prepare a message to record it here."}
          </Empty>
        )}
        {(page > 0 || q.data?.more) && (
          <div className="pagination">
            <button
              className="btn secondary"
              onClick={() => setPage((p) => p - 1)}
              disabled={page === 0}
            >
              Previous
            </button>
            <span>Page {page + 1}</span>
            <button
              className="btn secondary"
              onClick={() => setPage((p) => p + 1)}
              disabled={!q.data?.more}
            >
              Next
            </button>
          </div>
        )}
      </section>
      {editing !== undefined && (
        <Editor
          kind={kind as Exclude<Kind, "ai" | "privacy">}
          noun={noun}
          row={editing}
          close={close}
        />
      )}
      {wa && <WhatsApp close={() => setWa(false)} />}
      {print && <Document row={print} business={business} close={() => setPrint(undefined)} />}
    </>
  );
}
function Editor({
  kind,
  noun,
  row,
  close,
}: {
  kind: Exclude<Kind, "ai" | "privacy">;
  noun: string;
  row: Row | null;
  close: () => void;
}) {
  const qc = useQueryClient(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [deleting, setDeleting] = useState(false);
  const lock = kind === "order";
  const contacts = useQuery({
    ...recordQuery("customer"),
    enabled: ["sale", "invoice", "quote", "booking"].includes(kind),
  });
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const get = (name: string) => String(f.get(name) ?? "");
    setBusy(true);
    setError("");
    try {
      await client.work.save({
        id: row?.id,
        kind,
        title: lock ? row!.title : get("title"),
        status: get("status"),
        amount: lock ? row!.amount : Math.round(Number(get("amount")) * 100),
        date: lock ? row!.date : get("date") || today(),
        email: get("email"),
        phone: get("phone"),
        detail: get("detail"),
        consent: f.has("consent"),
        related: get("related") || null,
      });
      await qc.invalidateQueries();
      close();
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!row) return;
    setBusy(true);
    try {
      await client.work.remove({ id: row.id });
      await qc.invalidateQueries();
      close();
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={(row ? "Edit " : "New ") + noun} close={close}>
      <form onSubmit={save} className="form-stack">
        {lock ? (
          <p>
            {row?.title} · {money(row?.amount ?? 0)}
          </p>
        ) : (
          <Field
            label={
              kind === "customer"
                ? "Full name"
                : kind === "support"
                  ? "Subject"
                  : "Name / description"
            }
          >
            <input
              name="title"
              aria-label="Name or description"
              maxLength={140}
              defaultValue={row?.title}
              required
            />
          </Field>
        )}
        <div className="form-grid">
          <Field label="Status">
            <Select name="status" defaultValue={row?.status ?? statuses[kind][0]}>
              {statuses[kind].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </Select>
          </Field>
          {!lock && (
            <Field
              label={
                kind === "invoice" ? "Issue date" : kind === "booking" ? "Appointment date" : "Date"
              }
            >
              <input
                type="date"
                name="date"
                aria-label="Date"
                defaultValue={row?.date ?? today()}
                required
              />
            </Field>
          )}
        </div>
        {!lock && hasAmount.includes(kind) && (
          <Field label="Amount (ZAR)">
            <input
              name="amount"
              aria-label="Amount"
              type="number"
              min="0.01"
              max="10000000"
              step=".01"
              defaultValue={row ? row.amount / 100 : undefined}
              required
            />
          </Field>
        )}
        {!lock && contacts.isSuccess && contacts.data.rows.length > 0 && (
          <Field label="Linked customer (optional)">
            <Select name="related" defaultValue={row?.related ?? ""}>
              <option value="">None</option>
              {contacts.data.rows.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
              {row?.related && !contacts.data.rows.some((c) => c.id === row.related) && (
                <option value={row.related}>Keep linked customer</option>
              )}
            </Select>
          </Field>
        )}
        {!lock && withContact.includes(kind) && (
          <div className="form-grid">
            <Field label="Email (optional)">
              <input name="email" aria-label="Email" type="email" defaultValue={row?.email} />
            </Field>
            <Field label="Phone (optional)">
              <input
                type="tel"
                name="phone"
                aria-label="Phone"
                placeholder="+27…"
                maxLength={25}
                defaultValue={row?.phone}
              />
            </Field>
          </div>
        )}
        {!lock && (
          <Field
            label={
              kind === "product"
                ? "Public description"
                : kind === "support"
                  ? "How can we help?"
                  : kind === "booking"
                    ? "Time and appointment notes"
                    : "Notes / details"
            }
          >
            <textarea
              rows={4}
              name="detail"
              aria-label="Details"
              maxLength={5000}
              required={kind === "support"}
              defaultValue={row?.detail}
            />
          </Field>
        )}
        {kind === "customer" && (
          <label className="check">
            <input type="checkbox" aria-label="Customer opted in to WhatsApp marketing" name="consent" defaultChecked={row?.consent} /> Customer has
            opted in to WhatsApp marketing.
          </label>
        )}
        {kind === "invoice" && (
          <p className="muted tiny">
            Paid invoices count as cash inflow on the date entered. Don’t record the same payment as
            a separate sale.
          </p>
        )}
        {error && (
          <p role="alert" className="notice error">
            {error}
          </p>
        )}
        {deleting && <p className="notice">Permanently delete this {noun}?</p>}
        <div className="form-footer">
          {row &&
            !lock &&
            kind !== "support" &&
            (deleting ? (
              <button type="button" className="btn danger" disabled={busy} onClick={remove}>
                Confirm delete
              </button>
            ) : (
              <button
                type="button"
                className="icon-btn"
                aria-label="Delete record"
                onClick={() => setDeleting(true)}
              >
                <Trash2 size={17} />
              </button>
            ))}
          <button type="button" className="btn secondary" onClick={close}>
            Cancel
          </button>
          <button className="btn primary" disabled={busy}>
            {busy ? "Saving…" : "Save " + noun}
          </button>
        </div>
      </form>
    </Modal>
  );
}
function WhatsApp({ close }: { close: () => void }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [url, setUrl] = useState(""),
    [search, setSearch] = useState("");
  const qc = useQueryClient();
  const q = useQuery(recordQuery("customer", search));
  const contacts = q.data?.rows.filter((c) => c.consent && /^\+[1-9]\d{7,14}$/.test(c.phone)) ?? [];
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const r = await client.work.whatsApp({
        customer: String(f.get("customer")),
        message: String(f.get("message")),
      });
      setUrl(r.url);
      await qc.invalidateQueries();
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title="Compose WhatsApp message" close={close}>
      {url ? (
        <div className="form-stack">
          <p>Review and send the message in WhatsApp. CASHFLOW OS does not send it for you.</p>
          <a className="btn primary" href={url} target="_blank" rel="noopener noreferrer">
            Continue to WhatsApp <ExternalLink size={16} />
          </a>
        </div>
      ) : (
        <form className="form-stack" onSubmit={submit}>
          <Field label="Find an opted-in customer">
            <input
              aria-label="Find an opted-in customer"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name"
            />
          </Field>
          <Field label="Recipient">
            <Select name="customer" required defaultValue="">
              <option value="" disabled>
                Choose customer
              </option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </Select>
          </Field>
          {!contacts.length && (
            <p className="muted tiny">
              No matching opted-in contacts.{" "}
              <Link href="/workspace/customers" onClick={close}>
                Manage contacts
              </Link>
              .
            </p>
          )}
          <Field label="Message">
            <textarea
              name="message"
              aria-label="Message"
              rows={6}
              minLength={3}
              maxLength={2400}
              required
              placeholder="Hi … Reply STOP if you no longer want updates."
            />
          </Field>
          {error && <p className="notice error">{error}</p>}
          <button className="btn primary" disabled={busy || !contacts.length}>
            {busy ? "Preparing…" : "Prepare message"}
          </button>
        </form>
      )}
    </Modal>
  );
}
function Document({ row, business, close }: { row: Row; business: Business; close: () => void }) {
  const kind = row.kind === "invoice" ? "INVOICE" : "QUOTATION",
    ref = row.id.slice(0, 8).toUpperCase();
  return (
    <Modal title={"Preview " + kind.toLowerCase()} close={close}>
      <div className="document" id="print-document">
        <div className="doc-head">
          <div>
            <span className="eyebrow">{kind}</span>
            <h2>{business.name}</h2>
          </div>
          <div>
            <b>#{ref}</b>
            <p>{dateLabel(row.date)}</p>
          </div>
        </div>
        <div className="doc-meta">
          <p>
            <b>Status:</b> {row.status}
          </p>
          {row.email && (
            <p>
              <b>Prepared for:</b> {row.email}
            </p>
          )}
        </div>
        <div className="doc-line">
          <b>{row.title}</b>
          <b>{money(row.amount)}</b>
        </div>
        <p className="preserve">{row.detail}</p>
        <div className="doc-line doc-total">
          <span>Total</span>
          <strong>{money(row.amount)}</strong>
        </div>
      </div>
      <button onClick={() => window.print()} className="btn primary full">
        <ArrowDownToLine size={17} /> Print / save as PDF
      </button>
    </Modal>
  );
}
