# Survey setup (Supabase)

The survey is plain HTML, CSS and JavaScript with no server code. The only build step copies your Supabase credentials from `.env` into the site. Supabase stores the answers, and row level security decides who can read them.

## Files

| File | What it does |
|---|---|
| `compliance-survey.html` | The survey people fill in. Share this link. |
| `admin.html` | Private admin dashboard: summaries, go / no-go checks, charts, comparisons, leads, CSV export, delete on request. |
| `.env` | Your Supabase URL and anon key. **You create this.** Ignored by git. |
| `.env.example` | Template for `.env`. Committed, holds no real values. |
| `assets/env.js` | Generated from `.env` by `npm run build`. Ignored by git. |
| `scripts/build-env.mjs` | The build step. Refuses to run with a service_role or secret key. |
| `assets/config.js` | Survey settings (table name, contact-field message). No credentials. |
| `assets/questions.js` | Questions, options and the README section 8 thresholds. |
| `assets/analysis.js` | The calculations behind the dashboard (counts, medians, comparisons, summaries). |
| `assets/survey.js`, `assets/admin.js` | Page logic. |
| `assets/styles.css`, `assets/survey.css`, `assets/admin.css` | Styling: shared base, survey look, admin dashboard look. |
| `supabase/schema.sql` | Table, security policies and admin list. Run once in Supabase. |

## 1. Create the Supabase project

1. Sign in at [supabase.com](https://supabase.com) and create a project. For POPIA comfort, pick the region closest to South Africa that you are happy with (open question 5 in the README).
2. Wait for the project to finish provisioning.

## 2. Create the table and security rules

1. Open **SQL Editor > New query**.
2. Paste the whole of `supabase/schema.sql` and press **Run**. It is safe to run again later.

What it sets up:

- `survey_responses`: one row per response. Visitors can **insert** only. They cannot read, edit or delete anything, including their own answer.
- `survey_admins`: the list of accounts that may open the admin dashboard. It is not reachable from the browser.
- Policies so only admins can read and delete responses.

## 3. Connect the pages

Credentials go in a `.env` file that git ignores, so they are never pushed to GitHub.

1. In Supabase open **Project Settings > API** (or the **Connect** button).
2. Copy `.env.example` to `.env` and fill in the **Project URL** and the **anon / publishable** key:

```bash
cp .env.example .env
```

```
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

3. Generate `assets/env.js` (needs Node 18 or later):

```bash
npm run build
```

Run it again whenever you change `.env`.

**Never** use the `service_role` or secret key. The build stops with an error if you try.

### What stays private and what does not

- **Kept out of GitHub:** `.env` and `assets/env.js`. Check with `git status` before your first push; neither file should be listed.
- **Still visible on the live site:** the URL and anon key are sent to every visitor's browser, because the browser talks to Supabase directly. That is how Supabase is designed. The anon key can only do what the row level security in `schema.sql` allows: submit a response. It cannot read, change or delete responses.

## 4. Create your admin login

1. In Supabase open **Authentication > Users > Add user > Create new user**. Enter your email and a strong password, and tick **Auto confirm user**.
2. In **SQL Editor**, run (with your email):

```sql
insert into public.survey_admins (user_id)
select id from auth.users where email = 'you@example.com';
```

3. Recommended: turn off public sign-ups in **Authentication > Sign In / Providers > Allow new users to sign up**. Admins are added by hand, so nobody needs to sign up.

To remove an admin: `delete from public.survey_admins where user_id = (select id from auth.users where email = 'them@example.com');`

## 5. Test locally

```bash
npm run dev
# builds assets/env.js, then serves the folder
# open http://localhost:8000/compliance-survey.html
```

Submit a test response, then open `admin.html`, sign in, and check it appears. Delete the test row from the dashboard (**Responses** tab) before you send the link out.

If the page shows "Setup needed", `assets/env.js` is missing. Fill in `.env` and run `npm run build`.

## 6. Publish

Because `.env` is not in GitHub, give the host the two values as environment variables and let it run the build.

**Vercel** (import the GitHub repo):
1. **Settings > Environment Variables**: add `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
2. Framework preset: **Other**. Build command: `npm run build`. Output directory: `.` (the project root).
3. Deploy. Redeploy after changing a variable.

**Netlify** (import the GitHub repo):
1. **Site configuration > Environment variables**: add `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
2. Build command: `npm run build`. Publish directory: `.`.
3. Deploy.

**GitHub Pages** has no build step with secrets by default, so use Vercel or Netlify instead.

Your links will be `https://your-site/compliance-survey.html` and `https://your-site/admin.html`. The dashboard is safe to host publicly because it shows nothing without an admin login.

## Using the admin dashboard

Open `admin.html` and sign in with your admin account.

**Filters** at the top (date range, source, practice size, pilot interest) apply to every tab, so you can for example look only at practices with 31 to 75 clients, or only at people who came from a WhatsApp link.

| Tab | What it shows |
|---|---|
| **Overview** | Headline numbers, the go / no-go scorecard from README section 8, plain-language key findings, responses per day, pilot interest, biggest stress points and the latest written answers. |
| **Questions** | A chart for every question with counts, percentages and (for practice size, hours and price) the median answer. All written answers to "What would have prevented it?". |
| **Compare** | Cross one question against another, for example practice size against fair price, as counts or row percentages. |
| **Leads** | Everyone who left contact details, most interested first. Emails open your mail app; phone numbers open a WhatsApp chat. Download as CSV. |
| **Responses** | Search every response, open the full answers, download as CSV, or delete a response. |

The tab you are on is kept in the address (for example `admin.html#leads`), so you can bookmark it.

## Tracking where responses come from

Add `?src=` to the link you send. It is saved in the `source` column and shown on the leads table and in the CSV.

```
https://your-site/compliance-survey.html?src=whatsapp
https://your-site/compliance-survey.html?src=email
https://your-site/compliance-survey.html?src=prospect-07
```

Only letters, numbers, `-`, `_` and `.` are kept, up to 60 characters.

## How it behaves

- **Progress is saved on the device.** If someone closes the page mid-way, they continue where they left off when they reopen the link.
- **No duplicates on retry.** Each response gets an id in the browser. If sending fails and the person presses Send again, the same id is reused, so the row is saved once.
- **Spam.** A hidden honeypot field silently drops simple bots. If you see heavy spam, add [Cloudflare Turnstile](https://supabase.com/docs/guides/auth/auth-captcha) or move inserts behind an Edge Function with rate limiting.
- **Validation.** Required questions, the "pick up to 2" limit, and the contact details for yes or maybe pilot answers are checked in the browser. The database also limits text lengths and list sizes.

## Changing questions

- Rewording a question or option: edit `assets/questions.js`. No database change is needed. Older responses keep the old wording, and the dashboard still counts them under that label.
- Adding a question: add it to `assets/questions.js` with a new `id`, then add a column with the same name, for example:

```sql
alter table public.survey_responses add column referral text check (char_length(referral) <= 100);
```

  Then add the field to `toRow()` in `assets/survey.js` and to `CSV_COLUMNS` in `assets/analysis.js`. Give it a `short` label so it shows nicely on the dashboard.
- Changing go / no-go thresholds: edit `SURVEY_THRESHOLDS` at the bottom of `assets/questions.js`.

## POPIA notes

- The consent tick is required, and the database rejects any row without it.
- The survey stores only the answers and the optional name, firm and contact. These pages save no IP address or device data in the table. Supabase's own API logs may keep request details for a short period.
- When someone asks for their data to be removed, find them on the dashboard (**Responses** tab, search by name or firm) and press **Delete**.
- Export the CSV to a secure place only, since it contains contact details.
