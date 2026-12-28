# App template

Runable copies this Bun and Turborepo project into each new sandbox.

The root package commands are the external contract:

- `bun run dev` starts the web app.
- `bun run dev:desktop` and `bun run dev:mobile` start platform clients.
- `bun run build` builds every package.
- `bun run start` starts or restarts the production server.
- `bun run stop` stops the production server.
- `bun run lint` and `bun run typecheck` validate the project.
- The `db:generate`, `db:migrate`, and `db:push` commands manage the database.

Deployment tools depend on these command names. Their implementations may change, but the names must remain stable.

The web package owns the API, database, and shared web interface. The mobile package is an Expo client. The desktop package is an Electron shell around the web app. Services use the fixed ports defined in `__ports.cjs`, and the web health endpoint is `/api/health`.

Secrets belong in the root `.env` file. Browser values must use the `VITE_` prefix. Commands prefixed with `internal:` are for template maintenance.

## CASHFLOW OS preview and release gates

The web app starts at `/`. Product information is at `/about`, plans at `/pricing`, and published business listings at `/store/:slug`. Create an account and workspace to use the database-backed tools. A storefront submits order and booking **requests**; it does not collect payments. WhatsApp opens a prefilled message for the owner to review and send manually; the workspace does not send messages or track delivery.

### Yoco billing (prepaid, not recurring)

- Live checkout is off by default. Keep `YOCO_ENABLE_LIVE` unset or `false` during testing. Keep `YOCO_SECRET_KEY` and `YOCO_WEBHOOK_SECRET` server-side in the root `.env`; never prefix them with `VITE_`.
- In a sandbox, use an `sk_test_…` key and the signing secret for that environment’s `/api/webhooks/yoco` endpoint. Confirm the configured `WEBSITE_URL` matches the test host. Test signed webhook receipt, declined/cancelled checkout, missing/delayed webhooks, replay, refunds, same-plan extensions, cross-plan purchases, add-on credits, and purchase/download boundaries before enabling live charges. A browser return URL never unlocks a purchase.
- Paid access is prepaid for 30 days per purchase. Renewal is manual and reminders are in-app. Checkout is for CASHFLOW OS plans and add-ons, not customer invoices or storefront orders.

### Before a paid launch

- Complete provider sandbox verification, an approved live smoke test, and documented support procedures for billing discrepancies and refunds. Monitor webhook failures.
- Add and verify email ownership and password recovery. Verify Google sign-in on the production hostname. Set up operational email delivery if required; current reminders are in-app.
- Review South African POPIA notices, consent and retention practices, incident response, and privacy request handling. Export and request submission are supported; review and fulfilment are manual. Add and test backups, recovery, alerts, and support ownership.
- Check invoice and quotation formats against applicable business and tax requirements. Current documents are printable single-amount records and are not a tax or accounting solution.
