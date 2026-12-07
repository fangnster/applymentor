# Finding jobs

The [source list](../src/boards.ts) contains 33 employer boards, one multi-employer feed and one Chinese developer forum feed. Groups help you choose where to look. A company in Remote may still limit a role to specific countries, time zones or offices. Check the original posting before applying.

| Source | What to enter | Coverage |
| --- | --- | --- |
| [V2EX 酷工作](https://www.v2ex.com/go/jobs) | Select Chinese developer posts | Latest public [Atom feed](https://www.v2ex.com/feed/jobs.xml). Each result is a thread. The title supplies tentative location hints. Verify the employer and exact role after saving. Original posts remain with their authors |
| Greenhouse | A board slug such as `figma` or a supported Greenhouse board URL | Public postings, descriptions, locations and application deadlines when supplied |
| Lever | A slug such as `binance` or a Lever board URL | Public postings including separate requirements lists and additional terms |
| Ashby | A slug such as `ramp` or an Ashby board URL | Listed roles including secondary locations |
| [Arbeitnow](https://www.arbeitnow.com/) | Select Arbeitnow in Europe | First page of the [public feed](https://www.arbeitnow.com/api/job-board-api), focused on Germany and including German and English listings |
| Public HTTPS page | A specific job URL | Structured JobPosting data when available, otherwise readable page text |

A provider board URL selects the whole company board, even when its path names a job. Use the single-page option for one posting. Pages that require sign-in or JavaScript may be unreadable. Paste the description manually in that case.

## Coverage and limits

On 2026-12-07 the original 34 sources returned 4,121 records before cross-source deduplication, including 100 Arbeitnow records. The separate V2EX feed returned 50 threads, 28 with recognizable location hints in their titles. A thread can mention multiple jobs, referrals or no opening. The V2EX shortlist matched five titles for 后端 and six records for 远程. Results vary by date, network and language. Verify freshness on the original site. External shortcuts do not index BOSS, Liepin, Eleduck, LinkedIn or Remote OK.

### Developer search spot check

On the same 4,121 records, default search for 后端开发 went from 2 hits to 81, matching the count for backend engineer. 前端开发 went from 1 to 21. Go went from 1,264 to 405 after filtering ordinary uses such as go-to-market. For a manual check, sort each result set by the SHA-256 hex digest of the string `independent-check-2` followed by its posting ID. Inspect the first 30 in each set. Eight older hits and 30 revised hits mentioned the programming language. Samples can overlap. This measures language mentions in a small sample. It cannot establish recall, job suitability or general accuracy. Full postings are not redistributed.

Try double quotes for a literal phrase. In the default scope, common role terms must appear in the title. Broaden to full descriptions for multi-role threads. A country filter recognizes selected mainland city names. It cannot establish where a team can legally employ you. Verify contract type, work authorization, time zone and working language separately.

Each scan reads one response up to 8 MB and keeps up to 500 distinct postings in source order. Stripe reached that cap during the check. Larger responses fail explicitly. Each description is limited to 30,000 characters. Search only covers retrieved text. Visit the source for more results, missing details or current availability.

Scans use public HTTPS endpoints without account credentials. The provider sees the network request. Company board scans send the board identifier. Arbeitnow uses a fixed endpoint with no search terms and keeps the original Arbeitnow posting link for attribution under its [API terms](https://www.arbeitnow.com/terms/). No pagination links from the feed are followed.

## API

Send a JSON object such as `{"source":"arbeitnow","query":"latest"}` to `POST /api/v1/scan`. The response contains `jobs` and `truncated`. The flag indicates that another distinct posting exceeded the 500-job cap. It does not indicate whether the provider has more pages.

Jobs keep the provider, source URL and posting link. The scanner uses a provider posting identifier when available, including the Arbeitnow slug. Without an identifier it hashes the link and content, so edits may appear as separate jobs. Review the original links before merging or applying.
