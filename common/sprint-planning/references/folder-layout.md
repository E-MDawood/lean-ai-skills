# Folder layout — the single source of truth for where planning files live

This file defines where sprint planning puts every file. **Other skills point here instead of copying the layout** (bug-fixer, business-primer, seha-auth, coverlet-tests, deployment-doc, and any skill added later), so a change to the layout is made in this file only. If you change a path here, check the rest of this skill's `SKILL.md` and `references/` for the same path. Other skills don't need checking: they only point here.

How other skills should refer to it: "the `sprint-planning` skill's `references/folder-layout.md`". Installed skills sit side by side in `.claude/skills/`, so it's at `.claude/skills/sprint-planning/references/folder-layout.md`. If the sprint-planning skill isn't installed, search `docs/plans/` for the files a skill needs, and ask the user when they can't be found.

## The sprint folder

```
docs/plans/
  README.md                       (optional) index of sprints
  sprint-<N>/
    codebase.md                   map of the relevant code, endpoints and patterns at planning time (Phase 1)
    stories.md                    each Jira story exactly as written, plus its attachment list (Phase 2)
    analysis-notes.md             resolved scope decisions and the reasoning behind them (Phase 3)
    business-questions.md         open questions for the business, shareable outside the team (Phase 3)
    pm-requirements.md            what's still pending from the PM, and what was received (any phase)
    sprint-scope.md               Yes/No table of the sprint's kinds of change, for the PM (Phase 4 on)
    open-bugs.md                  every bug in this sprint's work not yet fixed, frontend and backend (any phase)
    brd.pdf                       the sprint's Business Requirements Document, when there is one
    stories-attachments/
      <STORY-KEY>/                each story's Jira attachments, original file names (Phase 2)
    designs/                      frontend designs and mockups for this sprint
    stories-plan.md               the development plan per story (Phase 4)
    <feature>-plan.md             feature or domain plan, used instead of stories-plan.md when grouped that way
    frontend-to-backend-api-changes.md   API contract proposed by the frontend (Phase 5)
    backend-to-frontend-api-changes.md   API contract proposed by the backend (Phase 5)
    api-changes-inconsistencies.md       mismatches between the two proposals and how they were resolved (Phase 5)
    tasks.md                      the dependency-ordered checklist followed during implementation (Phase 6)
    deployment-requirements.md    env vars, migrations, integrations, URLs, manual steps and rollback notes,
                                  built up from Phase 4 on; read by the deployment-doc skill
    batches/                      only when delivery is batched
      batch-<M>/
        stories-plan.md, tasks.md, and contract files when that batch needs them
```

- **Finding the sprint folder.** The standard place is `docs/plans/sprint-<N>/`. Some repos group sprints under a domain or project folder instead, `docs/plans/<domain>/sprint-<N>/`. Look for a `sprint-<N>` folder one or two levels under `docs/plans/`. If several match, pick by Jira key, story title or feature, then by most recently modified, and ask when it's still unclear.
- **Batched sprints.** When `batches/` exists, the sprint-root `stories-plan.md` and `tasks.md` are cross-batch overviews; the real plan and tasks are per batch. Everything else (`stories.md`, `analysis-notes.md`, `business-questions.md`, `pm-requirements.md`, `sprint-scope.md`, `open-bugs.md`, `deployment-requirements.md`, `stories-attachments/`, `designs/`) stays at the sprint root. See `references/batching.md`.
- Not every file exists in every sprint or every repo. A backend repo has no frontend-only content, a sprint with no contract change has no contract files, and `pm-requirements.md` only exists once something is pending. Treat each file as optional.

## Stories that aren't in a sprint yet

When story material has to be saved before the story is planned into a sprint (for example while onboarding to a project), put its attachments in `docs/plans/unassigned/stories-attachments/<STORY-KEY>/` and designs in `docs/plans/unassigned/designs/`. When the story is planned, move its folder into that sprint's folder.

## Other `docs/` folders this skill uses

```
docs/
  browser-check/<STORY-KEY>/<surface>.png   one screenshot per UI surface from UI validation (frontend, Phase 8)
  diagrams/                                 architecture diagrams (backend)
  api/swagger.json                          the API contract reference
```

Folders owned by other skills (`docs/delivery/` for deployment-doc, `docs/seha-auth/` for seha-auth, `docs/brd/` for business-primer, `docs/estimations/` for estimation) are defined by those skills, not here.

## Git

Attachment, design and screenshot folders (`stories-attachments/`, `designs/`, `docs/browser-check/`) are binary and are usually gitignored. Follow the repo's existing `.gitignore`. Don't add or remove rules without asking.

## Older repos (before this layout)

Repos planned before this layout keep story attachments in `docs/stories/<STORY-KEY>/` (sometimes a key range, `docs/stories/<KEY1>-<KEY2>/`) and designs in `docs/designs/`. Every skill that looks for attachments or designs should check those as a fallback after the locations above. Don't move them to the new layout without asking the user.
