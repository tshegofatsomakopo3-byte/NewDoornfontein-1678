import { useEffect, useRef, type ReactNode } from "react";
import { ArrowUpRight, ChevronDown, CircleHelp, X } from "lucide-react";
import { Link } from "wouter";
export const money = (n: number, currency = "ZAR") =>
  new Intl.NumberFormat("en-ZA", { style: "currency", currency, minimumFractionDigits: 2 })
    .format(n / 100)
    .replace(/\s/g, " ");
export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export const dateLabel = (s: string | number) =>
  new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Johannesburg",
  }).format(new Date(typeof s === "string" ? s + "T12:00:00Z" : s));
export const err = (e: unknown) =>
  e instanceof Error ? e.message : "Something went wrong. Please try again.";
export function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className={"brand " + (dark ? "dark" : "")}>
      <img src="/cashflow.svg" alt="" width="34" height="34" />
      <span>
        CASHFLOW<span className="brand-os"> OS</span>
        <small>BUSINESS WORKSPACE</small>
      </span>
    </Link>
  );
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="modal-inner">
        <header>
          <h2>{title}</h2>
          <button className="icon-btn" onClick={close} aria-label="Close dialog">
            <X size={19} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <CircleHelp size={22} />
      </div>
      <strong>{title}</strong>
      <p>{children}</p>
      {action}
    </div>
  );
}
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Select({ children, ...p }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="select-wrap">
      <select {...p}>{children}</select>
      <ChevronDown size={14} />
    </span>
  );
}
export function Download(name: string, text: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
export function Headline({
  tag,
  title,
  subtitle,
  action,
}: {
  tag: string;
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">
          <i />
          {tag}
        </div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}
export function SoftLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className="soft-link" href={href}>
      {children}
      <ArrowUpRight size={14} />
    </Link>
  );
}
