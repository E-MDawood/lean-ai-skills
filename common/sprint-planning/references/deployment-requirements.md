# Reference — `deployment-requirements.md` (built up during the sprint)

`docs/plans/sprint-<N>/deployment-requirements.md` collects everything the sprint's deployment needs **while the work is being planned and built**, so the deployment document can be generated as soon as development ends, without anyone having to work out after the fact what changed.

The `deployment-doc` skill reads this exact file from this exact path to fill in the env vars, integrations and deployment plan sections of the Product Release Specification. Keep the file name and location as they are.

## Lifecycle

| Phase | What happens to the file |
|---|---|
| **4 — Dev plan** | Create the file. Every story section in the plan gets a `### Deployment Impact` subsection (see `references/dev-plan-format.md`). Copy each expected item into this file marked `Planned`. |
| **5 — API contract** | Add new external endpoints, callbacks, or integration partners the contract introduces. |
| **6 — Tasks** | Any task that adds a deployment item names it in its description, so updating this file is part of that task (see `references/task-breakdown-format.md`). |
| **7 — Implementation** | In the same step as the code change, add or update the item and set it to `Done`, with the real names (the actual env var key, the actual migration name). Never leave it for later. |
| **8 — Quality gate** | Run the deployment readiness check (see `references/quality-gate.md`), then offer to generate the deployment document. |

If the sprint turns out to have no deployment impact beyond a normal deploy, the file still exists and says so in one line under Notes. That tells the deployment skill this was checked, not forgotten.

## What to capture

**Both repo types**
- **Environment variables**: new or changed keys only (frontend keys need the `VITE_` prefix). For each one: purpose, the dev value or where it comes from, and whether the staging and production values are known. Never write real secrets here. Write `secret, provided by <who>` instead.
- **Integrations and external services**: new third-party systems, endpoints we call or that call us, callback URLs, whitelisting or firewall needs, certificates. For each one, note the base URL per environment, the service path and each endpoint, and whether it's new or updated. Also list any API that has to be **published** to Staging and Production (new or updated). The deployment document has separate tables for services, endpoints and APIs to publish.
- **DNS, URLs and routing**: new domains, subdomains, base paths, redirects, CORS origins.
- **Config and feature flags**: new settings, flags, and which value each environment needs.
- **Deployment order and dependencies**: for example, the backend must be deployed before the frontend, or this depends on another team's release.
- **Manual steps**: anything someone has to do by hand before or after the deploy (seed a lookup, upload a template, set up a scheduled job).
- **Rollback notes**: anything a plain "redeploy the previous version" wouldn't undo.

**Backend repos**
- **Schema migrations**: each EF Core migration this sprint adds, by name, and the database it runs on. The `deployment-doc` skill generates the SQL script into `docs/delivery/scripts/schema-migrations/`, so only list the names here.
- **Data migrations**: any data fix or seed script, saved in `docs/delivery/scripts/data-migrations/` and referenced here by file name.
- **Infrastructure**: new storage, queues, scheduled jobs, background services.

**Frontend repos**
- New static resources or templates that have to be on the server, new routes that need server-side config, and the backend release this deploy depends on.

## Format

```markdown
# Sprint <N>: Deployment Requirements

Status: In progress (or: Ready for deployment document)

## Environment Variables
| Key | Purpose | Dev value / source | Staging | Production | Story | Status |
|---|---|---|---|---|---|---|
| TPA_BASE_URL | Base URL of the TPA integration | https://tpa-dev.example | known | pending PM (item 2) | REDJ-470 | Done |

## Database
| Type | Name / file | Story | Status |
|---|---|---|---|
| Schema migration | AddExternalReferralFields | REDJ-463 | Done |

## Integrations and External Services
## DNS, URLs and Routing
## Config and Feature Flags
## Deployment Order and Dependencies
## Manual Steps
| # | Step | Before/after deploy | Owner | Story |
## Rollback Notes
## Notes
```

Leave out a section that has nothing in it. Don't keep empty headings.

- `Status` values: `Planned` (from the plan, not built yet), `Done` (in the code), `Dropped` (planned, then not needed; keep the row with a one-line reason).
- A value only the PM or ops can supply goes into `pm-requirements.md` as well, and this file points to it by item number (`pending PM (item 2)`).
- **If the sprint is batched**, keep this one file at the sprint root and add a `Batch` column, because the deployment skill looks for it there. If batches go out as separate deployments, put a `## Batch <M>` heading above each batch's tables instead.
- When every row is `Done` or `Dropped` and nothing it depends on is still pending from the PM, set the top line to `Status: Ready for deployment document`.
