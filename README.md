# Tenora AI

A business workspace for managing customers, services and sandbox invoices.

## Open the demo

Extract the ZIP and open dist/index.html or Start-Windows.bat. No installation is required. Use sample data only. Demo profiles, role simulations and records live in this browser. Switching devices does not sync them. Use the profile menu to sign out, register a sample workspace, or return via Try demo.

1. In Evergreen Studio select Customer. Add Luna Atelier with hello@luna.example.
2. In Products add Packaging design at 450 USD. Create an invoice for Luna with quantity 2. The total should be $900.
3. Record a sandbox payment. Check Payments and Activity, then click the current month in Revenue overview.
4. Ask Tenora for overdue invoices. Compare the result against Review overdue.
5. Use the company switcher to open Willow Co. It has a separate customer list.
6. Team assigns roles by account email. Employees can add customers and invoices. Managers also add products and mark invoices paid. Admins manage members and simulated plans. No messages or real charges are sent.

## Server edition

Use Node 24. Run node server.cjs from this folder, then open http://localhost:3000 and register. This version starts empty and uses SQLite by default. Set ORIGIN to the exact browser origin when using a different hostname or port. Accounts and demo data do not transfer between modes. Server authorization, optimistic revisions, scrypt password hashes, session cookies and server-sent refresh events operate here. Use a single server process. Records are stored as one versioned document per company. This is a small-scale prototype. Password accounts have no email verification. Use test identities and no sensitive records.

Run node test.cjs for isolated SQLite API checks. The assistant test uses a stub for model tool selection. Set TEST_MYSQL_URL to a disposable MySQL database after npm ci for a separate MySQL test. It creates tables and test accounts.

### Optional services

- MySQL 8.4. Run npm ci and set MYSQL_URL to the database connection URI. Alternatively set TENORA_PASSWORD to a new long alphanumeric value and run docker compose up --build. Visit http://localhost:3000.
- GitHub OAuth. Use a separate database and configure GITHUB_ID and GITHUB_SECRET with callback URL ORIGIN/api/callback. This replaces password sign-in and requires a verified primary GitHub email.
- Local AI. Set OLLAMA_MODEL to an installed tool-capable model. OLLAMA_URL defaults to http://localhost:11434. The question goes to the configured endpoint. An allowlisted read-only tool calculates the answer for the authenticated workspace. Without this setting the assistant uses keyword matching.
- Payment webhook. Set WEBHOOK_SECRET. POST JSON to /api/webhook with integer space, invoice id and timestamp in Unix milliseconds. Send the hexadecimal HMAC-SHA256 of the exact request bytes in X-Signature. Use only with the sandbox. See test.cjs for a working example.
- Local Kubernetes. Build tenora:local and load it into the cluster. Create the tenora-config secret with MYSQL_URL and ORIGIN. Apply kubernetes.yaml and run kubectl port-forward service/tenora 3000:80. Use a reachable database.
- GitHub Actions. Push and pull requests run checks. Manual dispatch from main also targets Cloudflare Pages for the browser demo. Configure the pages-demo environment with review protection, CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, plus a Pages project named tenora-demo before enabling publication. For a domain you control, register the custom subdomain in Pages and use its supplied DNS target. No custom domain is attached by this package.

The hosted preview is the browser demo. The external integrations require configuration. The Docker, MySQL, Kubernetes, external OAuth, real Ollama, Actions and Cloudflare paths have not been run against live services here.

DM Sans and Lucide notices are included in dist.
