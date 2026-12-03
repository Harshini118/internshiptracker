# Additional internship source audit

Checked December 2, 2026 (Pacific). GitHub API UTC timestamps are preserved; December 3 UTC is still December 2 Pacific. This is an audit of 15 additional candidate repositories beyond the registry list supplied for this task, plus a focused Simplify recheck. It is not a claim of complete GitHub or employer coverage.

## Actionable additions

Seven candidate repositories have an inspected MIT license and parseable source files. Add attribution/license notices, source health, per-row term and degree checks, provenance and deduplication before ingestion. The other eight are maintained and useful as linked source catalogs, but no affirmative reuse license was verified from API/root files; keep automatic ingestion disabled unless permission/terms are clarified. Public visibility is not itself an affirmative reuse license. No employer eligibility was established by this source audit.

| [dreamworkhq/Tech-Internships-2027](https://github.com/dreamworkhq/Tech-Internships-2027) | main | 2026-12-02T16:03:13Z | MIT | enable with dedupe |
| [dreamworkhq/Open-Tech-Internships-2027](https://github.com/dreamworkhq/Open-Tech-Internships-2027) | main | 2026-12-02T15:44:13Z | MIT | enable preferred |
| [vanshb03/Summer2027-Internships](https://github.com/vanshb03/Summer2027-Internships) | dev | 2026-12-03T03:10:47Z | MIT | enable summer only |
| [zshah101/Automated-List-Of-Summer-2027-and-Fall-2026-Tech-Internships](https://github.com/zshah101/Automated-List-Of-Summer-2027-and-Fall-2026-Tech-Internships) | main | 2026-12-02T06:07:54Z | MIT | enable preferred |
| [DereC4/internships-and-newgrad](https://github.com/DereC4/internships-and-newgrad) | main | 2026-12-03T03:23:13Z | MIT | enable DATA direct urls |
| [jobbie-bot/Summer-2027-Tech-Internships](https://github.com/jobbie-bot/Summer-2027-Tech-Internships) | main | 2026-12-02T03:11:56Z | MIT | enable direct Link column |
| [resumax/tech-internships](https://github.com/resumax/tech-internships) | main | 2026-11-18T22:41:48Z | MIT | enable with stale warning |
| [negarprh/Canadian-Tech-Internships-2027](https://github.com/negarprh/Canadian-Tech-Internships-2027) | main | 2026-12-02T22:04:52Z | not verified | manual catalog reuse unverified |
| [Bobwillrule/Canadian-Internship-List](https://github.com/Bobwillrule/Canadian-Internship-List) | main | 2026-12-02T13:14:34Z | not verified | manual catalog reuse unverified |
| [speedyapply/2027-AI-College-Jobs](https://github.com/speedyapply/2027-AI-College-Jobs) | main | 2026-12-02T10:31:57Z | not verified | manual catalog reuse unverified |
| [WonOfAKind/New-Grad-And-Internships-2027](https://github.com/WonOfAKind/New-Grad-And-Internships-2027) | main | 2026-11-27T22:46:54Z | not verified | manual catalog reuse unverified |
| [notify-careers/summer-2027-data-science-internships-us](https://github.com/notify-careers/summer-2027-data-science-internships-us) | main | 2026-12-01T05:14:04Z | not verified | manual catalog reuse unverified |
| [notify-careers/summer-2027-tech-internships-international](https://github.com/notify-careers/summer-2027-tech-internships-international) | main | 2026-12-01T05:14:22Z | not verified | manual catalog reuse unverified |
| [notify-careers/off-season-2027-internships-international](https://github.com/notify-careers/off-season-2027-internships-international) | main | 2026-12-01T05:14:28Z | not verified | manual catalog reuse unverified |
| [notify-careers/summer-2027-business-finance-internships-international](https://github.com/notify-careers/summer-2027-business-finance-internships-international) | main | 2026-12-01T05:14:24Z | not verified | manual catalog reuse unverified |

Exact paths, schemas, raw URLs, source limitations, license evidence and categories are in [findings.json](findings.json). Recommended order:

1. Dreamwork Open-Tech `main/data/listings.json`: identical envelope to existing Dreamwork feeds, direct employer URLs. Tech feed is useful fallback but substantially duplicates it. Both snapshots report `partial: true` and `count: 1965`; make this limitation visible.
2. Zshah `main/data/internships.csv`: structured open snapshot with explicit term, inferred-term flag, date-source precision, board discovery timestamp and direct URL. `data/jobs.json` has closed history; do not ingest it blindly. Ignore historic H-1B approval counts as personal eligibility evidence.
3. Vansh `dev/README.md`: current summer list with US/Canada roles. `OFFSEASON_README.md` exists but still describes Spring/Fall 2025/2026, so reject it as a Spring2027 source.
4. DereC4 `main/tracks/internships/DATA.md`: narrower 491-row advertised data/analytics view. Role cells hold links. Root README also includes newgrad content; links mix direct ATS and upstream redirects.
5. Jobbie `main/README.md`: six-column table; use `Link` (direct employer job), never `Apply with Jobbie` (registration). Mixed seasons and degrees need filters.
6. Resumax `main/README.md`: use `Apply`, not `Tailor`; source is materially older than its daily-update prose implies. Relative 0d ages are snapshot ages and cannot establish current freshness.

MIT texts for these seven repos were inspected; copyright holders are Dreamwork, Vansh Bataviya, Shah Zain, Derek Chen, Jobbie and ResuMax. Notices are saved alongside this audit for review/copying.

## Exact Simplify off-season PM coverage

The default branch is `dev`. [README-Off-Season.md](https://github.com/SimplifyJobs/Summer2027-Internships/blob/dev/README-Off-Season.md) uses HTML tables embedded in Markdown, not Markdown pipe tables. Headers are **Company, Role, Location, Terms, Application, Age**. It has a distinct **Product Management Internship Roles** section with **21 visible rows** before the closed archive in `<details>` at retrieval. Preserve section context, inherited company markers, Terms and official application URL. Closed rows without an application link are counted in the audit and excluded from active imports.

Spring2027 examples include Veradigm Product Management Intern, JPMorgan Payments Intern and SharkNinja Product Test Engineering Co-op. Those latter titles illustrate why a PM section cannot be discarded solely for lacking the phrase “Product Management.” These are board classifications, not proof of exact March start or undergraduate eligibility. Winter-only and mandatory January starts stay outside the confirmed March queue. Exact factual PM-row metadata and direct URLs are in [simplify-pm-audit.json](simplify-pm-audit.json); re-fetch in production rather than depending on this research snapshot.

## Parsing and date hazards

- Many feeds contain `↳` to inherit company; Markdown cells can contain HTML links/images, escaped pipes, line breaks, salary and degree symbols. Column selection by header is safer than fixed global indices.
- A repo called 2027 may include 2026, newgrad, graduate-only and long co-op roles. Use row terms and official employer descriptions; unknown data stays uncertain.
- `Age`, “Added”, `firstIndexedAt` and NextOffer retrieval are discovery/listing metadata. Notify's Date Posted omits year/time; midnight date-only timestamps are not hour precision. GitHub push/update times measure source health, not job freshness.
- Keep source provenance when merging duplicates; prefer direct employer URLs and richer evidence. Don't treat a title or board's graduation field as official verification.
- No paid Notify/Jobbie/Resumax feature is necessary for public metadata access. Notify advertises weekly public updates; that cannot support 20-minute employer freshness.

## Other discovery results retained as exclusions

- [minh-pham-dev/australia-nz-internships](https://github.com/minh-pham-dev/australia-nz-internships): MIT, main, last push 2026-12-01T06:57:46Z; `data/listings.yml` exists and README table is Company/Role/Location/Duration/Applications (2027/28)/International students?/Links. Southern-hemisphere 2027/28 vacation season should not be silently labeled US Summer2027. YAML source needs a supported parser; README can be a separately verified fallback.
- [simonesiega/european-tech-opportunities-2027](https://github.com/simonesiega/european-tech-opportunities-2027): main, MIT code/docs, push 2026-12-02T11:15:26Z. README offers small Company/Title/Location/Listing tables and says external listings retain their own terms. Export/API instructions require further inspection; no full GitHub data feed verified.
- [ctsc/southeast-tech-internships-2026-2027](https://github.com/ctsc/southeast-tech-internships-2026-2027): MIT but README is explicitly full-time/newgrad, last push October2. Exclude for internship finder despite repository name.
- [MaxonT/top-summer-2027-internships](https://github.com/MaxonT/top-summer-2027-internships): CC0 directory of other repositories, not a jobs feed. Useful discovery only.
- [sndsh404/summer-2027-internships](https://github.com/sndsh404/summer-2027-internships): MIT, last push August3 despite recent repository updated timestamp. Too stale to count as newly maintained coverage.
- Northwestern quantitative repo: July30 last push and limited analyst relevance. Likhie business repo: July23 last push and sparse tables. Neither should improve claimed live source coverage.

No other personal project source was accessed and no app files were edited.



## Implemented reconciliation

18 feed paths enabled. Dec 2 scan: 3,520 unique target-track listings, no active source failures, no feed truncation. All 21 active Simplify off-season PM records are retained as 20 deduplicated jobs. Source sections admit non-obvious PM titles, while closed/missing-link rows remain audit counts. Degree and schedule checks remain separate from retrieval, with an All indexed view for inspection. Source provenance retains all original URLs and board terms even where sources disagree.
