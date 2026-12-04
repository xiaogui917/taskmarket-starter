# CSV cleanup: Customer signups export, about 4,000 rows, mixed date formats.

Suggested reward: 1 OUSD (starter range 1-5; Starter suggestion for a single-file cleanup under ~10k rows. Edit freely: joins, enrichment, or fuzzy matching cost more.)
Tags: src-starter, csv-cleanup · Workers: tap:identity:verified · Suggested window: 48h

## What I need

- **What does the file contain, and roughly how many rows?** Customer signups export, about 4,000 rows, mixed date formats.
- **What counts as a duplicate, and which fields must be normalised?** Same email = duplicate, keep the newest. Dates to ISO, countries to two-letter codes.
- **What should come back: cleaned file only, or also a change log?** Cleaned CSV plus a change log listing every row removed or edited.

## Deliverable

The cleaned CSV in the same column order, plus a short change log (rows in, rows out, duplicates removed, fields normalised) so the poster can spot-check the work.

## Acceptance points

- Row counts in the change log match the delivered file.
- No rows are dropped for reasons outside the stated rules.
- Normalised fields follow the stated formats exactly.

## Notes for the worker

- Open to tap:identity:verified workers.
- If something above is ambiguous, state your reading in the delivery instead of guessing silently.
- Suggested window: about 48 hours. Say early if you need longer.

Posted with a Taskmarket starter — need the same work done? Post your own task: npx github:xiaogui917/taskmarket-starter

---

Next steps (posting is yours — this tool never posts or funds anything):
1. Read the draft above and edit anything that sounds off.
2. Post it on taskmarket.dev (or with the Taskmarket CLI), keeping the "src-starter" tag and the footer line so starter tasks stay countable.
3. Fund the escrow at the reward you chose. Workers deliver first; you review against the acceptance points before release.
