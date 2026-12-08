# Reference — `pm-requirements.md` (what we're still waiting on from the PM)

One sprint-level file, `docs/plans/sprint-<N>/pm-requirements.md`, listing everything the team needs **from the PM** that hasn't arrived yet, so nothing slips while planning and development move on.

## What belongs here, and what doesn't

| Item | File |
|---|---|
| Something the PM has to **provide or do**: a missing design or attachment, the BRD, access to a system or environment, test accounts, third-party API docs or credentials, environment values for staging or production, a sign-off, a scope or priority decision on a whole story | `pm-requirements.md` |
| A question about **what a requirement means** (contradictory acceptance criteria, an undefined term, a field with no home) | `business-questions.md` (see `references/clarification-round.md`) |
| A decision the team made itself | `analysis-notes.md` |

If an open business question is waiting on the PM to chase someone, keep it in `business-questions.md` only. Don't list the same thing in both files.

## When to add items

Add items as soon as they come up, in any phase:

- **Phase 2**: an attachment the work needs but that couldn't be downloaded, or one a story mentions that isn't attached in Jira.
- **Phase 3**: a missing BRD or design, missing access, a story that can't be scoped until something is handed over.
- **Phases 4 to 6**: third-party docs or credentials, an endpoint owned by another team, a dependency on another team's delivery.
- **Phase 7 and the deployment requirements**: values only the PM or ops can supply (production URLs, secrets, DNS entries, external whitelisting). See `references/deployment-requirements.md`.

Create the file the first time there's something to put in it. A sprint with nothing pending doesn't need the file.

## Format

The PM reads this file, so the `business-questions.md` style rules apply: no checkboxes, no em dashes, no mention of internal files or paths, plain language.

```markdown
# Sprint <N>: Pending from PM

## Pending

| # | What we need | Story | Why it's needed / what it blocks | Requested on |
|---|---|---|---|---|
| 1 | Final design for the referral details screen | REDJ-463 | Frontend work on this screen can't start | 2026-12-07 |
| 2 | Production base URL for the TPA integration | REDJ-470 | Needed for the deployment document | 2026-12-09 |

## Received

| # | What we needed | Story | Received on | Notes |
|---|---|---|---|---|
| 3 | Test account with the "Approver" role | REDJ-465 | 2026-12-08 | Shared by email |
```

- Number items once and never reuse a number, so "item 4" means the same thing all sprint.
- When something arrives, move its row from **Pending** to **Received** with the date. Don't delete it: the history shows what the sprint waited on.
- If what arrived settles a decision, also record the decision in `analysis-notes.md`. If it's a file, save it in the right folder (`stories-attachments/<KEY>/`, `designs/`, or the sprint root for a BRD).

## Keeping it in front of the user

- The Step 0 phase announcement includes the number of pending PM items, and calls out any that block the phase being resumed.
- Before Phase 4 starts on a story, and before Phase 8 closes the sprint, list the pending items for that scope and ask whether any have arrived.
