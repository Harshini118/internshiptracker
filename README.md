# NextOffer v5

A $0, GitHub Pages command center for Summer 2027 internships first and Spring/off-cycle opportunities second. Open the [live app](https://harshini118.github.io/internshiptracker/). Serve locally with `python3 -m http.server 8765` (WASM/worker loading needs HTTP).

- Today: 180-minute daily plan or 85-minute busy plan, application count, measured SQL weaknesses, adaptive 14-day schedule.
- SQL: 32 original SQLite problems, bundled sql.js/WASM, sample and edge-case execution, hints, reference solutions, drafts, retakes, review dates and timed mocks. A result match is evidence on these datasets, not proof of equivalence for every database. Column order and requested row order matter; aliases may differ.
- Analytics / Python / ML: 25 practical concept checks with explanations, written reasoning, SQL follow-ups and free resources. Python itself and spoken answers are not automatically executed/graded.
- Project Defense: six private evidence workbooks and timed explanation frameworks. No other project repository was authorized or inspected for this release. User notes are not automatically verified source analysis.
- Finder: Summer default, separate Spring, saved/applied and verification queues; conservative degree/graduation/date rules; employer-evidence links; private authorization settings; JD-based 2–5-day preparation plans. Fit scores are heuristics, not ATS predictions.

## Accounts, applications and recovery

Supabase sign-in and synchronization, existing application records, Simplify CSV imports, job descriptions/reviews, quizzes, spoken-mock history and legacy backups remain supported. New study data is an additive `prep` field in the existing account state; no database schema change is required. See [AUDIT_MIGRATION.md](AUDIT_MIGRATION.md).

Export **Settings & Backup → Download backup JSON** before changing devices. Backups include private application/JD/study notes: keep them private. Authorization settings are separate, browser-local and excluded from these exports and cloud sync. They are scoped to the signed-in account on this device. Re-enter them on another device. Browser storage is not protection from someone with access to that browser.

Simplify import remains manual: export your Job Tracker CSV, open Applications, select/match columns and confirm actual submission dates/statuses. Saved/draft rows do not count as submissions. On dates covered by imported submissions, the CSV count replaces the manual count to prevent double counting; on other dates, manual records remain the fallback. Never automatically submit applications.

## Scanner and actual coverage

`jobs/sources.json` is the maintained registry. It supports JSON, Markdown/HTML tables and CSV (canonical columns: company, title, location, url/listingUrl, season/term, education, description). The scanner preserves public metadata, source attribution, first discovery, aliases and source health, preferring direct employer URLs. Explicitly ineligible records remain public metadata for audit but are excluded from active browser queues and notifications.

The registry lists exactly what is ingested and why evaluated sources are disabled. ApplyGuy is attributed under CC BY 4.0; its data is normalized/filtered. Zapply ML was evaluated but is link-only because its published terms prohibit republication to third-party aggregators/feeds. Additional discovered repositories remain disabled pending reuse/parser verification. Existing boards do not cover every employer or international destination.

Dates from third-party boards are **board-reported/listed**, including precise-looking ISO strings. Only `date_basis: employer-posted` with precise employer evidence can produce an employer freshness alert. `first_seen` means discovery by NextOffer. Relative board ages are estimates, not employer timestamps. Source health exposes retrieval failures, last success, matched rows, duplicate counts, and upstream update times where supplied.

## Telegram

The scheduled scanner retains `7,27,47 * * * *` (aim: 20 minutes; GitHub and boards can be late). Existing Actions secret names are unchanged:

- `NEXTOFFER_TELEGRAM_BOT_TOKEN`
- `NEXTOFFER_TELEGRAM_CHAT_ID`

Start the bot privately, then manually dispatch **NextOffer private Telegram test** on `main`. Inspect the workflow result and your chat. `jobs/notification-status.json` contains redacted status only. Delivery is recorded only when Telegram responds `ok: true` with a message ID; API acceptance is not proof the recipient read it. Failures make the workflow fail after committing redacted health.

Optional `NEXTOFFER_AUTH_PROFILE` is private JSON in Actions secrets, never a repository file. It uses `countries` (country-code → `unknown`, `none`, `confirmed`), `confirmedUntil`, `employerVerified` (specific job ID), and optional `usCitizen`. A future path never authorizes work. Without a confirmed employer-specific current path, notices remain non-urgent, explicitly unverified discovery notices. The public scanner cannot read your device-only profile. Do not enter a real private profile into workflow inputs or public issue comments.

Summer notifications sort first. Urgency thresholds are 80+ within 1h, 82+ within 24h and 90+ within 72h, requiring precise employer dates and confirmed compatibility; unknown/board dates get a distinct discovery category. Ineligible/stale/incompatible records cannot alert.

## Tests and deployment

Run `node --test tests/*.test.cjs` and `python3 -m unittest discover -s tests -p 'test_*.py'`. No npm installation is required. sql.js 1.13.0 and its license are vendored for a stable free runner. The test workflow runs on PRs and main. Deploy through the repository's existing GitHub Pages workflow/source; no paid host or new backend is introduced.

[PREP_RESEARCH.md](PREP_RESEARCH.md) records official employer requirements, interview-guidance limits and free/premium resource boundaries. Recheck requirements and obtain individual enrollment/work-authorization guidance before employment. Job-board sponsorship labels never establish personal eligibility.
