# v5 verification

Executed locally December 1, 2026: 72 Node tests and 11 Python tests passed. SQL reference queries ran on two datasets each (64 executions), plus incorrect, edge-case-specific, equivalent-CTE and multiple-statement queries. Test commands are in README and CI.

| Requested regression | Evidence |
| --- | --- |
| Summer default / Spring separate | Node navigation wiring + browser selected Summer tab and separate Spring queue |
| Master's-only / PhD-only excluded; bachelor's-or-master's retained | Shared policy fixtures executed in JavaScript and Python |
| June 2028 windows / month boundaries | Shared inclusive and excluding window fixtures |
| January-only / March queue / June summer dates | Shared term fixtures |
| International inclusion / country-specific permission | Shared GB role and independent-country fixtures |
| Unknown sponsorship / possible future status | Shared evidence and current-authorization fixtures |
| Incompatible cannot urgent-alert | JS gate and Python notifier fixtures |
| Source errors visible / duplicates | Simulated failed source + merged employer URL, asserted feed health |
| SQL executes and validates | Actual bundled SQLite/WASM runner tests and browser execution |
| Study persists | Seeded state save/reload and browser SQL attempt after refresh |
| Applications / Supabase / reviews intact | Seeded legacy save/reload, simulated cloud hydration, signed-out recovery |
| Notification success cannot be invented | Rejected API response and request exception both return false |
| Sensitive profile not public | Public-file privacy checks; device-only profile separate from exported/synced state |

Manual QA: SQL execution and attempt/draft persistence after refresh; saved-job review; separate Summer/Spring queues; adaptive concept review; desktop and 390px mobile layout (390px scroll width); no console errors observed. Screenshot review also caught and corrected a decorative overlay over dashboard controls. GitHub CLI authentication is now available for publication. PR CI and GitHub Pages deployment results are recorded in the release PR and workflow runs. Telegram delivery is verified separately through redacted runtime status and workflow evidence. Tests validate the implemented conservative rules, not all natural-language job descriptions. Unknown fields remain unverified. No production applicant data was used. Telegram delivery and project-source verification must be reported separately from test results.

Release follow-up: the private Telegram test was API-confirmed in workflow 46807303820, and Pages deployment 46807320948 succeeded. Dispatching the test and scanner together exposed a stale-checkout push race; both now check out current main and use bounded, non-forced publication retries. A local two-checkout Git integration test verifies conflict recovery preserves unrelated upstream changes and produces a fast-forward remote result.

Live-site verification also caught a cached pre-v5 finder script being combined with the new preparation script. Versioned local script/data/worker URLs prevent that mix; the dashboard handles unavailable legacy helper methods without crashing. A regression test loads the prep UI with the older finder interface.

Resume follow-up regressions cover the exact three-step prompt structure, selected-job JD isolation, missing-input guards, exclusion of private authorization/profile fields, account-scoped/escaped document storage, and invalidation of approval after editing a draft or changing the JD/base. Every job card exposes copying; no automatic application submission is introduced.

Browser resume QA used a clearly labeled synthetic candidate in localhost: saved the private base, saved a full test JD, verified both were inserted into the generated prompt, copied successfully, saved/approved a draft, rejected approval of unsaved edits, cleared approval after an edit was saved, and confirmed base persistence after refresh. No browser console errors were observed. The actual applicant base was extracted privately from the user-authorized signed-in Simplify preview and was not used in public screenshots or test fixtures.

Base-resume account persistence regressions simulate two separate browsers against the existing Supabase state contract: first-sign-in migration preserves every application/import/review/study field; the second browser restores the base without re-entry; existing cloud bases win migration; other accounts cannot silently adopt the first owner’s anonymous base; authorization/draft data is excluded from the base payload; and failed cloud loads cannot auto-overwrite unknown progress.


## December 2 source coverage and account persistence update

- 79 JavaScript and 11 Python tests pass. New regressions cover HTML Terms/section preservation, non-obvious PM titles, closed rows, header mapping, escaped pipes, inherited companies, partial snapshots, over-3,000 feeds, mixed Winter/Spring terms and graduation months that are not start dates.
- Full public scan: 3,520 unique listings, 18 enabled feeds, zero active source errors; upstream partial snapshots are explicitly marked. Counts change as boards update.
- Exact Simplify Off-Season PM reconciliation: all 21 active source records retained, represented by 20 deduplicated jobs. Two BMO URLs describe the same company/title/location. 247 PM archive rows without application links are counted as closed/missing application, rather than live jobs. Six formerly omitted non-keyword PM rows are imported using the board section.
- Browser QA: source selector + Product/PM + All indexed shows 20 jobs, including Payments Intern and Product Test Engineering Co-op. Default score filter is now No minimum. All indexed explicitly includes eligibility exclusions with reasons; alerts still apply the conservative policy.
- Account persistence is tested against a mocked Supabase SDK/database for two browsers and different users. Live account sync is NOT verified: the configured Supabase hostname does not resolve and the user's email request returned Failed to fetch. Existing browser resume remains saved; no private data is published. No SMTP delivery or new account session is claimed.
- Core finder/practice/resume scripts load before the optional external account SDK so account connectivity cannot block the local dashboard.
