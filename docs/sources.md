# Finding jobs

The [source list](../src/boards.ts) contains 33 employer boards and one multi-employer feed. Groups help you choose where to look. A company in Remote may still limit a role to specific countries, time zones or offices. Check the original posting before applying.

| Source | What to enter | Coverage |
| --- | --- | --- |
| Greenhouse | A board slug such as `figma` or a supported Greenhouse board URL | Public postings, descriptions, locations and application deadlines when supplied |
| Lever | A slug such as `binance` or a Lever board URL | Public postings including separate requirements lists and additional terms |
| Ashby | A slug such as `ramp` or an Ashby board URL | Listed roles including secondary locations |
| [Arbeitnow](https://www.arbeitnow.com/) | Select Arbeitnow in Europe | First page of the [public feed](https://www.arbeitnow.com/api/job-board-api), focused on Germany and including German and English listings |
| Public HTTPS page | A specific job URL | Structured JobPosting data when available, otherwise readable page text |

A provider board URL selects the whole company board, even when its path names a job. Use the single-page option for one posting. Pages that require sign-in or JavaScript may be unreadable. Paste the description manually in that case.

## Coverage and limits

On 2026-12-07 all 34 selected sources returned results in a live check. The scanner returned 4,020 company postings and 100 Arbeitnow entries before cross-source deduplication. Each had description text. One lacked a location. Counts change, and a returned posting can already be closed.

Each scan reads one response up to 8 MB and keeps up to 500 distinct postings in source order. Stripe reached that cap during the check. Larger responses fail explicitly. Each description is limited to 30,000 characters. Search only covers retrieved text. Visit the source for more results, missing details or current availability.

Scans use public HTTPS endpoints without account credentials. The provider sees the network request. Company board scans send the board identifier. Arbeitnow uses a fixed endpoint with no search terms and keeps the original Arbeitnow posting link for attribution under its [API terms](https://www.arbeitnow.com/terms/). No pagination links from the feed are followed.

## API

Send a JSON object such as `{"source":"arbeitnow","query":"latest"}` to `POST /api/v1/scan`. The response contains `jobs` and `truncated`. The flag indicates that another distinct posting exceeded the 500-job cap. It does not indicate whether the provider has more pages.

Jobs keep the provider, source URL and posting link. The scanner uses a provider posting identifier when available, including the Arbeitnow slug. Without an identifier it hashes the link and content, so edits may appear as separate jobs. Review the original links before merging or applying.
