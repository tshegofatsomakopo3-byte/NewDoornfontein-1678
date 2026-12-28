import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  ChevronDown,
  ChevronRight,
  Globe2,
  LogOut,
  Menu,
  Search,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import { authClient } from "../lib/auth";
import { client } from "../lib/api";
import { dashboardQuery, workspaceQuery } from "../queries/workspace";
import { Brand, Empty, Field, Headline, Modal, Select, err } from "./ui";
import { href, nav, navItems } from "./navigation";
import { Dashboard, quickActions, recommendations } from "./dashboard";
import { RecordsPage } from "./records";
import { Billing, Studio, usePageTitle } from "./growth";
import { AdminPage, SettingsPage } from "./settings";
export function Auth({
  mode,
  onDone,
  close,
}: {
  mode: "signin" | "signup";
  onDone: () => void;
  close: () => void;
}) {
  const [signup, setSignup] = useState(mode === "signup"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")),
      password = String(f.get("password"));
    setBusy(true);
    setError("");
    try {
      const r = signup
        ? await authClient.signUp.email({ name: String(f.get("name")), email, password })
        : await authClient.signIn.email({ email, password });
      if (r.error) throw Error(r.error.message);
      onDone();
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy(false);
    }
  }
  async function google() {
    setBusy(true);
    setError("");
    try {
      const r = await authClient.managedAuth.signIn({ provider: "google" });
      if (r.error && r.error.code !== "POPUP_CLOSED") throw Error(r.error.message);
      if (!r.error) onDone();
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={signup ? "Create your account" : "Sign in to CASHFLOW OS"} close={close}>
      <p className="muted">
        {signup ? "Start free. No card required." : "Your workspace is ready when you are."}
      </p>
      <button className="btn secondary full google-button" onClick={google} disabled={busy}>
        <b aria-hidden="true">G</b> Continue with Google
      </button>
      <div className="form-divider">or use email</div>
      <form onSubmit={submit} className="form-stack">
        {signup && (
          <Field label="Full name">
            <input
              name="name"
              aria-label="Name"
              autoComplete="name"
              maxLength={80}
              required
            />
          </Field>
        )}
        <Field label="Email address">
          <input
            type="email"
            name="email"
            aria-label="Email"
            autoComplete="email"
            maxLength={200}
            required
          />
        </Field>
        <Field label="Password">
          <input
            type="password"
            name="password"
            aria-label="Password"
            autoComplete={signup ? "new-password" : "current-password"}
            minLength={10}
            maxLength={128}
            required
            placeholder="At least 10 characters"
          />
        </Field>
        {error && (
          <p role="alert" className="notice error">
            {error}
          </p>
        )}
        <button className="btn primary full" disabled={busy}>
          {busy ? "Please wait…" : signup ? "Create account" : "Sign in"} <ArrowRight size={16} />
        </button>
      </form>
      <div className="auth-links">
        <button
          className="text-btn"
          onClick={() => {
            setSignup(!signup);
            setError("");
          }}
        >
          {signup ? "Already registered? Sign in" : "New here? Create an account"}
        </button>
        <Link href="/privacy" onClick={close}>
          Privacy notice
        </Link>
      </div>
    </Modal>
  );
}
const industries = [
  "Services",
  "Barbershop",
  "Beauty & salon",
  "Car wash",
  "Automotive & mechanics",
  "Freelancer",
  "Retail",
  "Other",
];
function Onboarding() {
  const qc = useQueryClient(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function start(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await client.work.create({
        name: String(f.get("name")),
        industry: String(f.get("industry")),
      });
      await qc.invalidateQueries();
    } catch (e) {
      setError(err(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Headline
        tag="GET STARTED"
        title="Set up your business"
        subtitle="Give your workspace a name and tell us what you do."
      />
      <section className="panel feature-pad setup">
        <span className="metric-icon mint">
          <Building2 size={20} />
        </span>
        <form className="form-stack spacer" onSubmit={start}>
          <Field label="Business name">
            <input
              name="name"
              aria-label="Name"
              maxLength={140}
              placeholder="e.g. Coastline Studio"
              required
            />
          </Field>
          <Field label="Industry">
            <Select name="industry">
              {industries.map((i) => (
                <option key={i}>{i}</option>
              ))}
            </Select>
          </Field>
          <div className="notice">South Africa · ZAR · South Africa Standard Time</div>
          {error && (
            <p role="alert" className="notice error">
              {error}
            </p>
          )}
          <button className="btn primary" disabled={busy}>
            {busy ? "Creating…" : "Create workspace"}
            <ArrowRight size={16} />
          </button>
        </form>
      </section>
    </>
  );
}
export function Workspace({ page = "overview" }: { page?: string }) {
  const session = authClient.useSession();
  const user = session.data?.user;
  const q = useQuery(workspaceQuery(!!user));
  const business = user ? q.data?.business : null;
  const [, go] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const initial = params.get("auth");
  const [modal, setModal] = useState<
      "signin" | "signup" | "search" | "bell" | "quick" | "account" | null
    >(initial === "signup" || initial === "signin" ? initial : null),
    [drawer, setDrawer] = useState(false),
    [term, setTerm] = useState(""),
    [logoutError, setLogoutError] = useState("");
  const qc = useQueryClient();
  const activeItem = navItems.find((n) => n.id === page);
  const admin = !!q.data?.admin;
  usePageTitle(activeItem?.name ?? "Workspace");
  useEffect(() => {
    setDrawer(false);
    window.scrollTo(0, 0);
  }, [page]);
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setModal("search");
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  useEffect(() => {
    if ((initial === "signin" || initial === "signup") && !session.isPending && !user)
      setModal(initial);
  }, [initial, session.isPending, user]);
  const live = !!business;
  const dash = useQuery(dashboardQuery(30, live && modal === "bell"));
  const initials = (user?.name ?? "Guest")
    .split(" ")
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
  function close() {
    setModal(null);
    setTerm("");
    if (initial) go(href(page) === "/" ? "/" : href(page), { replace: true });
  }
  function done() {
    setModal(null);
    if (initial) go(href(page), { replace: true });
    void qc.invalidateQueries();
  }
  async function signOut() {
    setLogoutError("");
    try {
      const result = await authClient.signOut();
      if (result.error) throw Error(result.error.message);
      qc.clear();
      setModal(null);
      go("/");
    } catch (e) {
      setLogoutError(err(e));
    }
  }
  const blocked = page !== "overview" && page !== "analytics" && !live;
  return (
    <div className="shell">
      <button
        className={"scrim " + (drawer ? "visible" : "")}
        onClick={() => setDrawer(false)}
        aria-label="Close navigation"
        tabIndex={drawer ? 0 : -1}
      />
      <aside className={"sidebar " + (drawer ? "open" : "")}>
        <div className="sidebar-brand">
          <Brand dark />
          <button
            className="icon-btn close-nav"
            aria-label="Close navigation"
            onClick={() => setDrawer(false)}
          >
            <X size={20} />
          </button>
        </div>
        <button className="workspace-switch" onClick={() => setModal("account")}>
          <span className="switch-icon">
            <Building2 size={17} />
          </span>
          <span>
            <b>{business?.name ?? "My business"}</b>
            <small>{live ? business.industry : "Business workspace"}</small>
          </span>
          <ChevronDown size={14} />
        </button>
        <nav className="side-nav" aria-label="Workspace navigation">
          {nav.map((g) => (
            <div className="nav-group" key={g.label}>
              <p>{g.label}</p>
              {g.items
                .filter((n) => n.id !== "admin" || admin)
                .map((n) => (
                  <Link
                    key={n.id}
                    href={href(n.id)}
                    aria-current={page === n.id ? "page" : undefined}
                    className={"nav-item " + (page === n.id ? "selected" : "")}
                    onClick={() => setDrawer(false)}
                  >
                    <n.icon size={17} />
                    <span>{n.name}</span>
                    {n.id === "studio" && <span className="nav-ai">AI</span>}
                  </Link>
                ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <Link href="/about" className="nav-item">
            <Globe2 size={17} /> About CASHFLOW OS <ArrowRight size={14} />
          </Link>
          <div className="country">
            <span /> SOUTH AFRICA <span className="country-divider" /> ZAR
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="crumb">
            <button
              className="icon-btn menu-btn"
              onClick={() => setDrawer(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </button>
            <Link href="/" className="crumb-root">
              Workspace
            </Link>
            <ChevronRight size={14} />
            <strong>{activeItem?.name ?? "Workspace"}</strong>
          </div>
          <div className="utilities">
            <button
              onClick={() => setModal("search")}
              className="command"
              aria-label="Search workspace tools"
            >
              <Search size={16} />
              <span>Search anything…</span>
              <kbd>⌘ K</kbd>
            </button>
            <button
              className="icon-btn bell"
              aria-label="Notifications"
              onClick={() => setModal("bell")}
            >
              <Bell size={19} />
              {(dash.data?.openCount ?? 0) > 0 && <i />}
            </button>
            <div className="utility-divider" />
            {user ? (
              <button className="avatar" aria-label="Account" onClick={() => setModal("account")}>
                {initials}
              </button>
            ) : (
              <button className="mini-sign" onClick={() => setModal("signin")}>
                Sign in <ArrowRight size={15} />
              </button>
            )}
          </div>
        </header>
        <main className="main-content">
          {q.isError ? (
            <div className="notice error">
              {err(q.error)}{" "}
              <button className="text-btn" onClick={() => q.refetch()}>
                Retry
              </button>
            </div>
          ) : user && q.isPending ? (
            <p className="loading">Loading your workspace…</p>
          ) : user && q.data && !business ? (
            <Onboarding />
          ) : blocked ? (
            <>
              <Headline
                tag="CASHFLOW WORKSPACE"
                title={activeItem?.name ?? "Workspace"}
                subtitle="Your business information is private to your account."
              />
              <section className="panel feature-pad">
                <Empty
                  title="Sign in to use this tool"
                  action={
                    <div className="inline-actions">
                      <button className="btn primary" onClick={() => setModal("signup")}>
                        Create free account <ArrowRight size={16} />
                      </button>
                      <button className="btn secondary" onClick={() => setModal("signin")}>
                        Sign in
                      </button>
                    </div>
                  }
                >
                  Create a workspace to securely save and manage real business data.
                </Empty>
              </section>
              <Link className="soft-link spacer" href="/">
                <ArrowLeft size={15} /> Back to overview
              </Link>
            </>
          ) : page === "overview" || page === "analytics" ? (
            <Dashboard
              live={live}
              name={user?.name}
              analytics={page === "analytics"}
              onAdd={() => setModal(live ? "quick" : "signup")}
            />
          ) : business && activeItem?.kind ? (
            <RecordsPage
              key={page + search}
              item={activeItem}
              business={business}
              openNew={params.get("new") === "1"}
            />
          ) : page === "billing" ? (
            <Billing />
          ) : page === "studio" || page === "assistant" ? (
            <Studio key={page} assistant={page === "assistant"} />
          ) : page === "settings" && business ? (
            <SettingsPage business={business} />
          ) : page === "admin" && admin ? (
            <AdminPage />
          ) : (
            <Empty
              title="Page not available"
              action={
                <Link className="btn secondary" href="/">
                  Back to workspace
                </Link>
              }
            >
              This page doesn’t exist or your account can’t access it.
            </Empty>
          )}
        </main>
        <footer className="workspace-footer">
          <span>
            CASHFLOW OS <i /> Built for South African business
          </span>
          <div>
            <Link href="/pricing">Pricing</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/about">About</Link>
          </div>
        </footer>
      </div>
      {(modal === "signin" || modal === "signup") && !user && (
        <Auth mode={modal} close={close} onDone={done} />
      )}
      {modal === "quick" && (
        <Modal title="Quick add" close={close}>
          <div className="modal-stack">
            {quickActions.map(({ name, id, Icon }) => (
              <Link
                key={id}
                className="quick-row"
                href={href(id) + "?new=1"}
                onClick={() => setModal(null)}
              >
                <span className="metric-icon mint">
                  <Icon size={18} />
                </span>
                {name}
                <ChevronRight size={17} />
              </Link>
            ))}
          </div>
        </Modal>
      )}
      {modal === "search" && (
        <Modal title="Find a workspace tool" close={close}>
          <label className="search-input full">
            <Search size={17} />
            <input
              aria-label="Search tools"
              placeholder="Search tools…"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </label>
          <div className="search-results">
            {navItems
              .filter(
                (n) =>
                  (n.id !== "admin" || admin) &&
                  n.name.toLowerCase().includes(term.trim().toLowerCase()),
              )
              .map((n) => (
                <Link key={n.id} className="quick-row" href={href(n.id)} onClick={close}>
                  <span className="metric-icon mint">
                    <n.icon size={16} />
                  </span>
                  {n.name}
                  <ChevronRight size={16} />
                </Link>
              ))}
            {!navItems.some(
              (n) =>
                (n.id !== "admin" || admin) &&
                n.name.toLowerCase().includes(term.trim().toLowerCase()),
            ) && <p className="muted">No matching tools.</p>}
          </div>
        </Modal>
      )}
      {modal === "bell" && (
        <Modal title="Notifications" close={close}>
          {!live ? (
            <Empty title="You’re all caught up">
              Sign in and add business activity to receive workspace reminders.
            </Empty>
          ) : dash.data ? (
            <div>
              {recommendations(dash.data).map((r) => (
                <Link key={r.title} href={href(r.route)} className="recommend-row" onClick={close}>
                  <div>
                    <b>{r.title}</b>
                    <p>{r.detail}</p>
                  </div>
                  <ChevronRight size={17} />
                </Link>
              ))}
            </div>
          ) : (
            <p className="loading">
              {dash.isError ? "Could not load notifications." : "Checking your workspace…"}
            </p>
          )}
        </Modal>
      )}
      {modal === "account" && (
        <Modal title={user ? "Your account" : "Your business workspace"} close={close}>
          {user ? (
            <div className="form-stack">
              <div className="recommend-row">
                <span className="avatar">{initials}</span>
                <div>
                  <b>{user.name}</b>
                  <p>{user.email}</p>
                </div>
              </div>
              {live && (
                <Link href="/workspace/settings" className="btn secondary" onClick={close}>
                  <Settings size={16} /> Workspace settings
                </Link>
              )}
              {logoutError && <p className="notice error">{logoutError}</p>}
              <button className="btn secondary" onClick={signOut}>
                <LogOut size={16} /> Sign out
              </button>
            </div>
          ) : (
            <div className="form-stack">
              <p className="muted">
                Create a free account to start saving your sales, expenses and customer details.
              </p>
              <button className="btn primary" onClick={() => setModal("signup")}>
                <Sparkles size={16} /> Create account
              </button>
              <button className="btn secondary" onClick={() => setModal("signin")}>
                Sign in
              </button>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
