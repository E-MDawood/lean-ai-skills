# Reference: `sprint-scope.md` (the sprint's scope of changes, for the PM)

At the start of a sprint the PM asks for a quick view of what kind of changes it brings. `docs/plans/sprint-<N>/sprint-scope.md` answers that with one table of Yes/No answers, so it can be read at a glance and sent to the PM as it is.

## Format

```markdown
# Sprint <N> Scope

| Change | Answer |
|---|---|
| Database changes | Yes |
| New APIs for other services | No |
| New external integration | No |
| New permissions or roles | No |
| New Kafka topic | No |
| Backend changes | Yes |
| Frontend changes | Yes |
```

- Always these seven rows, in this order, with these labels.
- The answer is only `Yes` or `No`. No notes, story keys or explanations: the PM wants the overview, and the detail is in the plan.
- While planning is still early and a row can't be decided yet, write `To be confirmed`. Replace it with `Yes` or `No` as soon as the plan settles it.
- The PM reads this file, so: no em or en dashes, no internal file names or paths, no team shorthand.

## What each row means

| Row | Yes when the sprint... |
|---|---|
| Database changes | adds or changes tables, columns, indexes, constraints or seed/reference data, or needs a data fix script |
| New APIs for other services | adds an API that **another service** will call. A new endpoint used only by this service's own frontend doesn't count |
| New external integration | starts calling a service or system this service didn't call before (another internal service or a third party) |
| New permissions or roles | adds a role, a permission, a claim or a policy, or changes who can do what |
| New Kafka topic | adds a Kafka topic, whether produced or consumed. Producing to or consuming from an existing topic doesn't count |
| Backend changes | changes any backend code |
| Frontend changes | changes any frontend code |

Answer for the whole product, not just the repo you're in. If this is a backend repo and a story clearly needs frontend work too (or the reverse), the answer is `Yes`. If it's unclear whether the other side changes, write `To be confirmed` and ask the user.

## Where the answers come from

- The development plan (`stories-plan.md` or the feature plans): DB, permissions, backend and frontend changes.
- `deployment-requirements.md`: migrations, integrations, Kafka topics.
- The API contract files from Phase 5: new APIs and who calls them.
- `codebase.md`: whether an integration, topic or role already exists, so it isn't counted as new.

## When to write it

- **End of Phase 4**, once the development plan exists: write the file.
- **Phase 5**: update it if the contracts add or remove a new API or integration.
- **Later phases**: if a change in scope flips an answer, update the row the same day. Tell the user which answer changed, because the PM may already have the earlier version.
- **When the user asks for the sprint scope** before Phase 4: write what's already known and put `To be confirmed` on the rest. Then show the table in the chat as well.
