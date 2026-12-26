<div align="center">

# Tenora AI.

[![Live Demo](https://img.shields.io/badge/%E2%96%B6%20Live%20Demo-087F80?style=for-the-badge)](https://tenora-ai-ruddy.vercel.app/)

### One workspace for the business behind your business.

Customers • Invoicing • Payments • Intelligence

[Product Tour](#product-tour) · [Engineering](#engineering-decisions) · [Installation](#installation)

</div>

---

![Tenora Business Workspace](tenora.jpg)

## Meet Tenora

Running a service business means keeping track of customers,
pricing, invoices, payments, employees and outstanding balances.

Tenora brings these operations together in a multi-company
business management application with an integrated assistant.

Built for freelancers, creative studios and small teams.

## Product tour

### Meet Evergreen Studio

Imagine running a creative agency with multiple clients.

A new customer, Luna Atelier, requests two packaging design
services priced at $450 each.

Here's how Tenora handles the transaction.

| Step | Action | Business outcome |
|---|---|---|
| 01 | Register Luna Atelier | Customer profile created |
| 02 | Add packaging design | Service catalog updated |
| 03 | Create invoice | $900 outstanding |
| 04 | Record sandbox payment | Invoice marked paid |
| 05 | Open analytics | Revenue updated |
| 06 | Check activity | Transaction recorded |

Switch to another company workspace and verify that its
customer records remain separate.

---

## Built around everyday business operations

### Customer relationships

Organize customers, maintain contact details and connect
business records with individual clients.

### Revenue management

Create invoices, calculate service totals, monitor outstanding
balances and record simulated payments.

### Business intelligence

Explore revenue trends, investigate overdue invoices and
review recent business activity.

### Integrated assistant

Ask business-related questions and explore structured
information through optional AI-assisted tool selection.

### Team administration

Assign responsibilities through workspace-specific user roles.

## Who can do what?

| Capability | Employee | Manager | Admin |
|---|:---:|:---:|:---:|
| Add customers | ✓ | ✓ | ✓ |
| Create invoices | ✓ | ✓ | ✓ |
| Manage products | | ✓ | ✓ |
| Record payments | | ✓ | ✓ |
| Manage members | | | ✓ |
| Manage plans | | | ✓ |

## Engineering decisions

<details>
<summary><b>How are companies isolated?</b></summary>

Each company maintains its own versioned workspace records.
The server checks membership and permissions before allowing
protected operations.

</details>

<details>
<summary><b>How are concurrent updates handled?</b></summary>

Optimistic revision checks detect stale writes, helping prevent
one session from silently overwriting newer changes.

</details>

<details>
<summary><b>How does authentication work?</b></summary>

The server edition uses scrypt password hashing, session
cookies and server-side authorization.

</details>

<details>
<summary><b>How do connected clients receive updates?</b></summary>

Server-Sent Events notify connected clients when workspace
data needs to be refreshed.

</details>

## Under the hood

| Application layer | Implementation |
|---|---|
| Client | JavaScript, HTML, CSS |
| Application server | Node.js 24 |
| Persistence | SQLite, optional MySQL |
| Authorization | Role-based access control |
| Synchronization | Server-Sent Events |
| AI integration | Optional Ollama |
| Containers | Docker |
| Orchestration resources | Kubernetes |
| Automation | GitHub Actions |

## Installation

### Option A — Explore the product

Open `dist/index.html` and choose **Try demo**.

The browser edition includes sample business records.

### Option B — Run the backend

```bash
node server.cjs
```

Visit http://localhost:3000 and register a test account.

The server starts with an independent SQLite database.

## Quality assurance

```bash
node test.cjs
```

The automated suite checks:

- Session management
- Workspace isolation
- Role enforcement
- Invoice calculations
- Stale-write protection
- Webhook signatures
- Replay handling
- Mock AI tool selection

## Deployment resources

[Dockerfile](Dockerfile) · [Docker Compose](compose.yaml) · [Kubernetes configuration](kubernetes.yaml)

> Tenora is a SaaS prototype. Billing, subscriptions and payments
> are simulated. Use fictional customer information for testing.

---

**Product engineering by Arooj Khan**

[View developer portfolio →](https://arooj-portfolio-ivory.vercel.app/)
