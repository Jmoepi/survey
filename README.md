# ComplyDesk (working title)

**A deadline and client-document tracker for small South African accountancy and bookkeeping practices.**

Built by [Koeneng Hub](https://github.com/) (Johannesburg). This README is the project blueprint: what we are building, why, for whom, how we will prove it works, and how it will be built. Where something is a hypothesis and not a fact, it says so.

> **Working title.** Replace "ComplyDesk" everywhere once a name is chosen and checked for trademark and domain availability.

---

## 1. Status

| Item | State |
|---|---|
| Stage | Pre-validation. No code for the product yet. |
| Done | Market scan, target-segment choice, list of 20 prospect practices (Gauteng and Free State), customer survey form |
| Next | Send the survey, run 10 or more conversations, sign 3 to 5 paid pilots |
| Decision rule | Build the MVP only if the validation thresholds in section 8 are met |

---

## 2. The problem

Small practices (1 to 5 people) manage compliance for dozens of small business clients. The work repeats every month and every client has its own calendar:

- **Recurring filings:** EMP201 and payroll submissions, VAT, UIF declarations, plus annual items such as provisional tax, CIPC annual returns and COIDA Return of Earnings.
- **Document chasing:** the practice needs bank statements, invoices and payroll inputs from clients before it can file. It asks over WhatsApp and email, waits, then asks again.
- **No single view:** deadlines live in spreadsheets, diaries, WhatsApp threads and the owner's memory. Nobody can see at a glance which clients are late, which documents are missing, or what is due this week.

**Cost of the problem (to be confirmed by research):** hours lost to chasing, late-filing penalties and interest, strained client relationships, and owner time spent on admin instead of advisory work.

---

## 3. Who it is for

| | |
|---|---|
| **Buyer** | The practice owner or principal. In a small practice this is one person who decides alone. |
| **Daily user** | Bookkeepers and junior staff who chase clients and prepare filings. |
| **End contact** | The practice's SME clients, who only receive reminders and upload documents. They never log in to a complex product. |
| **Launch market** | Small accountancy and bookkeeping practices in **Gauteng and the Free State** (1 to 5 staff, roughly 10 to 150 clients). |
| **Not for (yet)** | Large firms, payroll bureaus at scale, in-house finance teams, and individual taxpayers. |

**Why practices first, not contractors or end clients:** practices already budget for software, feel the pain monthly, and one sale brings many client accounts onto the platform. Contractors feel the pain episodically and are harder to reach.

---

## 4. The solution

A tracker that sits **beside** Xero, Sage or QuickBooks, not in place of them.

```mermaid
flowchart LR
  A[Practice adds client and services] --> B[System builds the deadline calendar]
  B --> C[Reminders and document requests sent over WhatsApp and email]
  C --> D[Client uploads or replies]
  D --> E[Checklist updates: received, missing, late]
  E --> F[Owner sees the weekly at-risk view]
  F --> C
```

### Core workflow

1. **Set up a client** once: entity type, services (payroll, VAT, CIPC and so on), financial year-end, contact person and preferred channel.
2. **Generate deadlines automatically** from rules tied to those services.
3. **Send requests and reminders** to the client on a schedule before each deadline.
4. **Collect documents** through a simple upload link or a WhatsApp reply, tagged to the client and the deadline.
5. **Show status** per client and across the practice: due soon, waiting on client, ready to file, filed, overdue.
6. **Escalate** to the staff member or owner when a deadline is at risk.

---

## 5. MVP scope

**In the MVP**

- Practice accounts with staff users and basic roles (owner, staff)
- Client records with services and contact details
- Deadline engine for a short, verified list of obligations (start with EMP201, VAT201, UIF declarations, CIPC annual returns)
- Automated reminders by email and WhatsApp
- Document request links with client upload and a received/missing checklist
- Dashboard: this week, overdue, waiting on client
- Manual "mark as filed" with a date and reference note
- CSV import of clients

**Not in the MVP (deliberately)**

- Submitting returns to SARS or CIPC. This carries liability and competes with incumbents. The product reminds and organizes; it does not file.
- Full payroll or bookkeeping.
- Integrations with Xero or Sage (planned after pilots ask for them).
- A client-facing app. Clients get links and messages only.
- Mobile apps. A responsive web app is enough at first.

---

## 6. Principles

1. **Reduce chasing first.** Hours saved on reminders and documents is the headline value.
2. **Rules are data, not code.** Deadline rules sit in a table that can be edited and versioned, so a SARS or CIPC change is a data update, not a release.
3. **Clients do almost nothing.** One link, one tap, no password.
4. **Reminders, not advice.** The product tells a practice what is due and what is missing. It does not give tax or legal advice.
5. **Small and cheap to run.** One developer must be able to operate this.

---

## 7. Business model (hypotheses)

All numbers below are starting points to test in pilots, not facts.

| Item | Starting hypothesis |
|---|---|
| Pricing | Monthly per practice, with a tier by number of active clients. Test a range of roughly R500 to R3,000 per month |
| Pilot | Paid one-month pilot at roughly R500 to R1,000, cancel anytime, to prove willingness to pay |
| Collection | Debit order or card on file from day one |
| Currency | Rands |
| Expansion | White-label or referral packs for practices that bring their own clients; later, a client-side paid tier |

---

## 8. Validation plan

The point of this stage is to learn whether the pain is real and whether people will pay, before writing much code.

**Steps**

1. Send the survey (`/validation/compliance-survey.html`) to the prospect list.
2. Hold 10 or more short conversations. Ask about the last deadline that went wrong.
3. Offer a paid pilot to everyone who says yes or maybe.
4. Run a manual or thin-version pilot (spreadsheet plus WhatsApp reminders) to confirm the workflow before automating it.

**Go / no-go thresholds (my suggestions; adjust before you start)**

| Signal | Proceed if |
|---|---|
| Pain | About 40 percent or more of respondents report a missed or near-missed deadline in the last 3 months |
| Time cost | The most common answer for hours spent chasing is 16 or more per month |
| Price | The most common answer for fair monthly price is R700 or higher |
| Demand | At least 4 or 5 practices agree to a paid pilot |

---

## 9. Go-to-market

- **First 20 targets:** the prospect list of small practices in Gauteng and the Free State (`/validation/accountant_outreach_gauteng_free_state.xlsx`). Contact details are still to be completed from each firm's own page.
- **Channel:** personal WhatsApp or email to the owner, then a 15-minute demo.
- **Hook:** a free deadline calendar and a summary of survey results, then a paid pilot.
- **Referral loop:** practices talk to each other. Ask every pilot for two introductions.
- **Content:** short, practical pieces on filing deadlines and client chasing, aimed at practice owners.

---

## 10. Market and competition

| Category | Examples | Where we differ |
|---|---|---|
| Accounting software | Xero, Sage, QuickBooks | They keep the books. We manage deadlines and client documents around them |
| Payroll and tax tools | SimplePay, PaySpace, Sage payroll | They compute and file. We chase the inputs and track the due dates |
| Practice management | Generic workflow and CRM tools | Generic, not built around South African filing calendars and WhatsApp-first clients |
| Spreadsheets and WhatsApp | What most small practices use today | The real competitor. Free and familiar, but with no visibility or automation |

**Open task:** build a proper competitor sheet (pricing, features, gaps) before pricing is finalized.

---

## 11. Technical architecture (proposed)

This is a proposal. Confirm the stack against what the team is fastest in.

### Suggested stack

| Layer | Choice | Why |
|---|---|---|
| Web app | Next.js and TypeScript | Full-stack in one codebase, fast to ship |
| Hosting | Vercel | Already familiar from other Koeneng Hub work |
| Database | PostgreSQL (for example Supabase or Neon) | Relational data and row-level security |
| Auth | Email magic link or a hosted auth service | No password handling for a small team |
| File storage | S3-compatible bucket | Client documents, private by default |
| Jobs | Scheduled functions or a queue | Reminders and deadline generation |
| Messaging | WhatsApp Business Platform (Cloud API) and a transactional email service | Clients live on WhatsApp |
| Observability | Error tracking and structured logs | Needed from day one |

### Modules

- **Tenancy:** each practice is an isolated tenant.
- **Clients:** entities, services, contacts and channel preferences.
- **Deadline engine:** turns services and rules into dated obligations per client.
- **Requests:** document requests, reminder schedules, upload links.
- **Messaging:** outbound templates, delivery status, opt-in records, inbound replies.
- **Dashboard:** views over obligations and requests.
- **Admin:** rule maintenance and audit log.

### Core data model (draft)

| Table | Key fields |
|---|---|
| `practice` | id, name, plan, created_at |
| `user` | id, practice_id, name, email, role |
| `client` | id, practice_id, legal_name, entity_type, year_end, contact_name, contact_channel, contact_value, opted_in_at |
| `client_service` | client_id, service_code (for example `EMP201`, `VAT`, `CIPC_AR`) |
| `rule` | service_code, frequency, due_date_logic, effective_from, effective_to, source_note |
| `obligation` | id, client_id, service_code, period, due_date, status (`upcoming`, `waiting_client`, `ready`, `filed`, `overdue`), filed_on, reference |
| `request` | id, obligation_id, items, sent_at, due_at, status |
| `document` | id, request_id, file_key, uploaded_at, uploaded_by |
| `message_log` | id, client_id, channel, template, status, sent_at |
| `audit_log` | id, practice_id, actor, action, at |

### Integrations roadmap

1. WhatsApp Business Platform and email (MVP).
2. Xero API (OAuth 2) to import clients and flag late-supplied documents (after pilots).
3. Sage and QuickBooks only if pilots ask for them.
4. No SARS or CIPC submission integration in the foreseeable plan.

---

## 12. Security, privacy and legal

- **POPIA:** the practice is the responsible party for its clients' personal information, and we act as an operator. Prepare an operator agreement, a privacy notice and a data-retention policy before the first pilot.
- **Consent for messaging:** record opt-in for each client contact. WhatsApp business-initiated messages need pre-approved templates and opt-in, so design templates early and expect an approval step.
- **Document storage:** private buckets, short-lived signed links, encryption in transit and at rest, and per-practice isolation of data.
- **Access control:** role-based access, audit log for downloads and status changes.
- **Liability:** the product reminds and organizes. Terms of service must say it is not tax or legal advice and that the practice remains responsible for filing.
- **Deadline accuracy:** every rule must cite its source (SARS, CIPC, Department of Employment and Labour) and be reviewed on a schedule. **Verify every due date and rule against the official source before it goes into the rules table; this README does not hold authoritative dates.**
- **Do not store** unnecessary identity numbers or banking details. Ask legal counsel before holding anything sensitive.

---

## 13. Roadmap

Timelines are proposals for a single developer and will move with validation results.

| Phase | Goal | Outcome |
|---|---|---|
| **0. Validate** (weeks 1 to 3) | Survey, interviews, pilot offers | Go or no-go decision |
| **1. Manual pilot** (weeks 3 to 6) | Run the workflow by hand with 3 to 5 practices | Confirmed workflow, real pricing signal |
| **2. MVP** (weeks 6 to 12) | Build the scope in section 5 | Pilot practices running on the product |
| **3. Early customers** (months 3 to 6) | Fix gaps, add Xero import, onboard the next 20 practices | Repeatable onboarding, first recurring revenue |
| **4. Expand** (months 6 to 12) | More obligations, more provinces, referral and white-label packs | Growth channel proven |

---

## 14. Success metrics

- **Validation:** survey completion rate, number of conversations held, number of paid pilots signed.
- **Product:** hours of chasing saved per practice per month, share of obligations marked ready before the due date, late filings avoided.
- **Business:** monthly recurring revenue, pilot-to-paid conversion, churn, and customer acquisition by referral.
- **Quality:** reminder delivery rate, document upload completion rate, time to onboard a practice.

---

## 15. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Practices already cope with spreadsheets and WhatsApp | Prove the hours saved in a pilot; keep setup very fast |
| Incumbents add similar features | Stay narrow on small practices and WhatsApp-first workflows |
| Wrong deadline data causes harm | Rules table with sources, review schedule, clear disclaimers, human-confirmed obligations |
| WhatsApp template approval or cost issues | Start with email, apply for templates early, price messaging into plans |
| POPIA or data breach | Minimal data, encryption, isolation, operator agreement, incident plan |
| Founder time is limited | Keep the MVP small; run manual pilots before automating |
| Low willingness to pay | Use paid pilots as the test; adjust pricing and packaging |

---

## 16. Open questions

1. Final product name and domain.
2. Exact obligations and rule sources for version 1.
3. Pricing structure: per practice, per client, or tiered.
4. WhatsApp-first or email-first for the pilot.
5. Which hosting region and database provider to use for POPIA comfort.
6. Whether to white-label for larger accounting bodies later.

---

## 17. Repository layout (proposed)

```
/
├── README.md                  this blueprint
├── /docs                      research notes, interview notes, competitor sheet
├── /validation
│   ├── compliance-survey.html          the survey form (Supabase setup in SETUP.md)
│   ├── admin.html                      private admin dashboard (results and analysis)
│   └── accountant_outreach_gauteng_free_state.xlsx   prospect tracker
├── /app                       the web app (once validated)
├── /rules                     deadline rules as data, with sources
└── /infra                     environment and deployment notes
```

### Getting started (once the app exists)

```bash
git clone <repo-url>
cd <repo>
cp .env.example .env     # add database, storage and messaging keys
npm install
npm run dev
```

---

## 18. Contributing and ownership

Currently a solo build by Koeneng Hub. Decisions that change scope, pricing or the rules data should be recorded in `/docs/decisions.md` with a date and a reason.

---

*Last updated: December 2026.*
# survey
