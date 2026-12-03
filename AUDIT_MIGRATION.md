# v5 data audit and recovery

Audit baseline: `77f0c67233a7566deebd8a388086e5756d2d9601` (main was scanned again independently during development). Inspected index.html, cloud.js, job-finder.js, scan_jobs.py, notify_matches.py, workflow, feed and README. No applicant records or production Supabase rows were downloaded or modified.

## Existing storage contract

- `nextoffer_private_v1`: anonymous/legacy browser state. Existing field names and record shapes remain unchanged.
- `nextoffer_private_v1:user:<id>`: per-account cache; `:pending:<id>` tracks unsynced edits; `:imported:<id>` records the legacy-import choice.
- Supabase `nextoffer_progress`, primary key `user_id`: complete state JSON and `updated_at`. Existing public publishable key, sign-in redirect, optimistic edit sequencing and pending-edit recovery remain intact. No SQL migration or destructive rewrite.
- Existing applications, bulk counts, Simplify records/mappings, checks, quizAttempts, mocks, notes, projects, jobFinder statuses/JDs/profiles and unknown extension fields survive hydration through object spreading.

## Additive fields and fixes

- `prep`: SQL attempts (result, hint/solution use, review date, track), drafts, concept attempts, project evidence and role-specific spoken practice. No prior history is converted into an earned SQL pass.
- `jobFinder.evidence` / `snapshots`: supplied official evidence and retained public job metadata for saved/reviewed jobs; deduplication aliases retain prior status/JD references. Saved jobs absent from later feeds remain archived with recheck warnings. Old saved IDs with no surviving metadata cannot be reconstructed automatically; their private status/JD entries remain in backups.
- `nextoffer_auth_private_v1:<account-or-local>`: private, separate device-only profile. No personal immigration value is prefilled. Future paths are ignored when establishing current permission; countries are evaluated separately. This key is not exported, synchronized, included in feeds or sent in telemetry.
- Signed-out initialization now restores the anonymous/legacy state instead of displaying a fresh default over existing browser progress.
- Explicit backup import writes the current state to `nextoffer_private_v1:before-import:<timestamp>` before replacement. Explicit legacy-to-existing-cloud replacement retains `...:user:<id>:before-legacy-import:<timestamp>`. No replacement occurs without the existing user confirmation.

## Recovery

1. Use Settings & Backup to export JSON before imports/device changes. Keep it private.
2. If cloud sync fails, retain the browser; per-account pending data stays cached. Retry Sync now when online. A newer pending cache takes precedence over an older cloud timestamp.
3. Import an exported backup only after reviewing the replacement prompt. The preceding state remains in the browser recovery key above; an experienced user can copy that JSON through browser storage tools into a private JSON file and import it. Never paste it in a public issue.
4. Do not clear storage or sign out with unsynced changes unless you accept the existing warning. A rollback of app code does not remove unknown JSON fields or local storage keys.

## Verification and limits

Automated fixture tests load realistic legacy application/history/import/review/study state, save/reload it, and simulate Supabase hydration and signed-out initialization. They assert preserved values rather than using a live account. Browser QA confirms SQLite execution, draft/attempt persistence and navigation. This is not verification of production Supabase row-level-security policy, delivery credentials, or a real user's current records; those were intentionally left untouched.

Resume follow-up: `nextoffer_resume_private_v1:<account-or-local>` stores base text, prompt template and job-specific tailored versions only on this device. The device cache is separate from the legacy state key. For signed-in users, a normalized `resumeBase` field is added to their existing private Supabase state and ordinary private backups; no database schema change is needed. The explicit device-to-account import copies only resume settings; private backup restore retains a before-import recovery copy and clears approvals. No resume content or signed Simplify download URL is committed or added to a feed.

Account persistence follow-up: only base text/source/revision synchronize. Templates, tailored draft text and authorization preferences are not copied into `resumeBase`. The current account is fully loaded before automatic migration; an existing cloud base wins, and only a missing base can be filled from its device cache or an unclaimed pre-sign-in copy. The latter is bound to the first account. A failed cloud load cannot trigger resume migration or replace application progress. Device/cloud conflicts retain a local copy and offer an explicit device-version action.
