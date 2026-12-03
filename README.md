# NextOffer v5

A $0, GitHub Pages command center for Summer 2027 internships first and Spring/off-cycle opportunities second. Open the [live app](https://harshini118.github.io/internshiptracker/). Serve locally with `python3 -m http.server 8765` (WASM/worker loading needs HTTP).

- Today: 180-minute daily plan or 85-minute busy plan, application count, measured SQL weaknesses, adaptive 14-day schedule.
- SQL: 32 original SQLite problems, bundled sql.js/WASM, sample and edge-case execution, hints, reference solutions, drafts, retakes, review dates and timed mocks. A result match is evidence on these datasets, not proof of equivalence for every database. Column order and requested row order matter; aliases may differ.
- Analytics / Python / ML: 25 practical concept checks with explanations, written reasoning, SQL follow-ups and free resources. Python itself and spoken answers are not automatically executed/graded.
- Project Defense: six private evidence workbooks and timed explanation frameworks. No other project repository was authorized or inspected for this release. User notes are not automatically verified source analysis.
- Finder: Summer default, separate Spring, saved/applied and verification queues; conservative degree/graduation/date rules; employer-evidence links; private authorization settings; JD-based 2–5-day preparation plans. Fit scores are heuristics, not ATS predictions.

## Accounts, applications and recovery

Supabase sign-in and synchronization, existing application records, Simplify CSV imports, job descriptions/reviews, quizzes, spoken-mock history and legacy backups remain supported. New study data is an additive `prep` field in the existing account state; no database schema change is required. See [AUDIT_MIGRATION.md](AUDIT_MIGRATION.md).

Export **Settings & Backup → Download backup JSON** before changing devices. Backups include private application/JD/study notes: keep them private. Authorization settings remain separate, browser-local and excluded from exports and cloud sync. A signed-in base resume is included in private account progress and its backups. They are scoped to the signed-in account on this device. Re-enter them on another device. Browser storage is not protection from someone with access to that browser.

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

## Per-job resume prompts

Every job card has **Copy resume prompt**. Settings & Backup begins with a private base-resume and editable-template editor. Save plain resume text or an original Overleaf `.tex` source once; the prompt includes it with the selected job, official URL and saved full JD. If a full JD is missing, the prompt asks an assistant with browsing to retrieve the official posting, or asks you to paste it. Board summaries never impersonate complete descriptions.

The supplied three-step format analyzes grouped keywords, rewrites with at most three bullets per role and evidence-backed XYZ outcomes, and rescores/iterates at most three times. Scores are disclosed heuristic estimates, never employer ATS measurements. Missing evidence triggers targeted questions instead of invented metrics or releases. Exact Overleaf formatting needs the original `.tex`; text extracted from a PDF cannot recreate the source template automatically.

Base resumes retain a device cache in `nextoffer_resume_private_v1:<account-or-local>`. When signed in, the base also lives in the existing private account state as `resumeBase`, so another browser restores it automatically. Customized prompt templates and tailored drafts remain device-scoped. The base is included in ordinary private account backups; it never enters public source, feeds or telemetry. The editor offers a private JSON backup/restore; restoration keeps a recovery copy and clears draft approvals. On first sign-in, a browser-saved base is carried into an account only when that account has no base. An existing account version wins during migration; unrelated application/history fields are never replaced. The pre-sign-in copy is bound to its first account to prevent silent adoption by another account on a shared device. Failed account loads retain device data without auto-uploading over unknown cloud progress. Editing a draft or changing its base/JD invalidates the relevant approval. Resume approval never submits an application.

At the $0 budget, use the copied prompt in your chosen assistant, approve the revised document, and use [free Simplify Copilot autofill](https://help.simplify.jobs/en/articles/2415391-use-copilot-to-autofill-applications), reviewing answers and clicking final Submit yourself. [Simplify Autopilot](https://help.simplify.jobs/help/articles/1784339-get-started-with-autopilot) is a separate paid, supported-job service that submits without a later review step; it is not integrated or enabled here.

The registry also records zero2sudo's Instagram Stories as evaluated but **not ingested**: the public lookup was rate-limited, and no authorized dependable Story feed was established. No Stories coverage is claimed.


### Expanded discovery and source audit

The scanner now checks 18 registered feeds, including both Simplify Summer and Off-Season files and eight additional feed paths: Dreamwork Tech, Dreamwork Open Tech, Vansh summer, zshah CSV, DereC4 DATA and AI/ML, Jobbie and Resumax. See SOURCE_COVERAGE.md and jobs/source-licenses for the audit and notices. Some boards publish only partial snapshots; no complete-GitHub coverage is promised. Source health includes parsed counts, skips, duplicates and sections. The feed retains every indexed match with UI pagination, without the old 3,000-record cap.

In Internship Finder, choose Source and Track, or use All indexed / Source audit to see jobs outside recommended eligibility queues. No minimum score is the default. Source audit links open the original board and show closed/archive counts. Every merged job keeps its original board records and Terms for inspection. Query parameters source, track and term open a corresponding finder view.

Live account sign-in currently needs backend recovery: the configured Supabase hostname failed DNS resolution during December 2 checks. Resume account persistence is implemented and regression-tested but cannot sync across browsers until the existing project is reachable and sign-in succeeds. Browser saving works without account sign-in.
