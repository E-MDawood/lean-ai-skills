# Reference — `open-bugs.md` (every bug that's still open)

One file per sprint, at the sprint folder's root (`references/folder-layout.md`), listing **every bug in that sprint's work that hasn't been fixed yet**, frontend and backend. It's the one place to look to see what's still broken, so it only ever holds open bugs. **When a bug is fixed and its fix is confirmed, delete its entry.**

## What goes in

Add a bug as soon as it's known and not fixed in the same step:

- **Test runs**: issues `frontend-testing` or `backend-testing` report that weren't fixed during the run. That includes frontend issues left waiting for the user's confirmation, and every backend issue found from a frontend repo.
- **Jira bugs** (QA, staging, production) that `bug-fixer` diagnoses but doesn't fix now: the fix is postponed, it's waiting on a business decision, or it belongs to the other side's repo.
- **Anything else found while working**, like a bug noticed during implementation or review that's out of the current task's scope.

Leave out:
- A bug fixed in the same step it was found. The test report or the commit already records it.
- A **disagreement in the contract itself** (the two sides' proposals differ, or the contract is ambiguous). That goes in `api-changes-inconsistencies.md`. When the contract is agreed and the API doesn't do what it says, that *is* a bug and belongs here.
- Blocked test scenarios that aren't caused by a bug (missing data, unsafe to proceed). The test report lists those.

## Which sprint's file

Use the sprint the affected story was planned in. If it can't be traced to a sprint (an old feature, a production bug with no story), use the current sprint's file. A batched sprint keeps one file at the sprint root, with each bug's batch noted.

## Format

```markdown
# Sprint <N>: Open Bugs

Next ID: BUG-7

## Backend

### BUG-3: Referral list returns closed referrals for the "Open" filter
- **Story:** REDJ-463 · **Jira:** REDJ-480 · **Batch:** batch-1
- **Found:** 2026-12-07 by backend-testing (contract check, dev backend)
- **Status:** Open
- **What happens:** `GET /api/referrals?status=Open` includes referrals with status `Closed`.
- **Expected:** only `Open` referrals, as the contract's filter section says.
- **Where:** `GET /api/referrals`. Request and response: <example>

## Frontend

### BUG-5: Approve button visible to the read-only role
- **Story:** REDJ-465 · **Jira:** (none) · **Batch:** batch-2
- **Found:** 2026-12-08 by frontend-testing (real backend)
- **Status:** Waiting for business: whether supervisors count as read-only (business question added)
- **What happens:** ...
- **Expected:** ...
- **Where:** `src/features/referrals/ReferralDetail/ActionsBar.tsx`, referral details screen
```

- Group bugs under `## Backend` and `## Frontend`, by the side that has to fix them, not the side that found them. Leave out a group that's empty.
- IDs are `BUG-<n>` and are never reused, even after an entry is deleted. `Next ID` at the top says which number comes next. Bump it every time you add one.
- **Status** is one of:
  - `Open`: not started.
  - `In progress`: someone is fixing it now.
  - `Fixed, awaiting retest`: the fix is in, and the test or check that found it hasn't been run again yet.
  - `Postponed`: plus the reason and until when, if known (for example "until after the batch-2 release").
  - `Waiting for business`: plus the question, also added to `business-questions.md`. If it's something the PM has to provide, add it to `pm-requirements.md`.
  - `Waiting for backend` or `Waiting for frontend`: found here, fixed in the other side's repo.
- Write what happens, what's expected, and where, so someone who didn't find it can reproduce it: the endpoint and an example request and response for backend bugs, the screen, role, language and file for frontend bugs.

## Removing a bug

Delete the whole entry once the bug is fixed **and confirmed**: the test that found it passes again, or for a Jira bug, the fix is verified. Before that, set it to `Fixed, awaiting retest`. If the bug turns out not to be a bug (intended behavior, a misunderstanding), delete it too, and record why in `analysis-notes.md`. Don't keep a history of fixed bugs here: the commits and test reports are the record.

## Keeping it in front of the user

- The Step 0 phase announcement includes the number of open bugs per side, and how many are postponed or waiting on someone.
- When a test is re-run, start from the open bugs for that batch or story: retest those first, then remove the confirmed ones.
- The quality gate doesn't call a story or the sprint done while it has bugs in `Open`, `In progress` or `Fixed, awaiting retest`. Bugs that are `Postponed` or waiting on someone can stay open past the gate, but list them for the user when closing.
