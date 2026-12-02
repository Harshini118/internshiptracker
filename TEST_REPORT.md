# v5 verification

Executed locally December 1, 2026: 66 Node tests and 8 Python tests passed. SQL reference queries ran on two datasets each (64 executions), plus incorrect, edge-case-specific, equivalent-CTE and multiple-statement queries. Test commands are in README and CI.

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
