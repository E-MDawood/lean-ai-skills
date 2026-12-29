# deployment-doc Skill

Generates the official **Lean Product Release Specification** Word document (`.docx`) used to hand off a sprint release to the project manager for staging and production deployment.

The development team does not have direct access to staging/production environments. This document is the formal delivery package sent to the PM.

---

## How to Use

Type this in any Claude Code session inside the repo:

```
/deployment-doc
```

Claude will:
1. Ask for the sprint number
2. Auto-detect everything it can from the repo
3. Ask one consolidated set of questions for what it could not detect
4. Generate the migration SQL script if needed
5. Produce the `.docx` file in `docs/delivery/deployment-documents/`

---

## What It Auto-Detects

| What | Where it looks |
|---|---|
| Project name | `.csproj` filename |
| New env vars & deployment notes | The sprint's `deployment-requirements.md` (location: `sprint-planning` skill's `references/folder-layout.md`) |
| DB migration scripts | `docs/delivery/scripts/schema-migrations/` |
| Data scripts | `docs/delivery/scripts/data-migrations/` |
| EF Core migrations | `Migrations/` folder |
| Jira tickets | Atlassian MCP → the sprint's story attachments folders → git log |

---

## What It Will Ask You

After auto-detection, Claude asks one set of questions, all at once:

| Field | Notes |
|---|---|
| Release version | e.g. `1.0.0` |
| Backend tag | ⚠ Required, e.g. `0.0.282` |
| Frontend tag | ⚠ Required, enter `N/A` if backend-only |
| Jira sprint board URL | Only if MCP and the story attachments folders are unavailable |
| DB script name | Only if not found in the scripts folder |
| New env vars | Only if `deployment-requirements.md` is missing |
| New DNS / integrations | Confirm or provide |

---

## Output

```
docs/delivery/deployment-documents/{ProjectName}-Sprint{N}-Deploy-{YYYY-MM-DD}.docx
```

Example: `IADataEnquiry-Sprint1-Deploy-2026-06-22.docx`

The document follows the reference in `references/deployment-document-reference.docx` (PDF copy alongside): a Lean-branded cover, then nine numbered sections:

1. **Scope**: the release's user stories, linked to Jira
2. **Release Tags**: the frontend and backend application versions
3. **DNS**: new DNS entries
4. **Integrations Required**: base URLs, services and endpoints (the shared Apigee base URLs are filled in automatically)
5. **Database Scripts**: SQL files to run on Staging and Production
6. **Environment Variables**: new, updated and removed keys, per application and environment
7. **Deployment Plan**: ordered tasks with owners
8. **Rollback Plan**: steps to revert if deployment fails
9. **APIs to Publish**: new or updated APIs for Staging and Production

Empty sections stay in the document, marked "None in this release".

---

## DB Migration Script Generation

If new EF Core migrations exist with no corresponding SQL script, the skill runs:

```powershell
dotnet ef migrations script {FromMigration} -o "docs\delivery\scripts\schema-migrations\Sprint{N}-{YYYY-MM-DD}.sql"
```

- For the **first deployment**: uses `0` as the from-migration (full schema from scratch)
- For **subsequent deployments**: uses the last deployed migration name as the starting point
- A rollback file is also generated: `Sprint{N}-{YYYY-MM-DD}-rollback.sql`

Always verify the generated `.sql` before sending the document.

---

## Folder Structure

```
docs/delivery/
├── deployment-documents/     ← generated .docx files go here
└── scripts/
    ├── schema-migrations/    ← EF Core SQL scripts
    └── data-migrations/      ← manual data seed/update scripts
```

The sprint's planning files, including `deployment-requirements.md`, live where the `sprint-planning` skill's `references/folder-layout.md` says.

---

## Skill Files

```
.claude/skills/deployment-doc/
├── SKILL.md                         ← skill instructions (Claude reads this)
├── README.md                        ← this file
└── references/
    ├── deployment-document-reference.docx   ← the styled, filled-in example to match
    ├── deployment-document-reference.pdf    ← the same, as a PDF
    ├── sharepoint-upload.md         ← uploads the scripts and makes "People in Lean" links
    ├── dropdowns.py                 ← adds the Word dropdowns (status, type, environments, owner, action)
    ├── assets/                      ← lean-logo.png, lean-mark.png, lean-lines.png
    └── source/                      ← scripts that rebuild the reference document (see source/README.md)
```

---

## Template and Logo

Nothing needs setting up. The Lean logo, header mark and cover lines ship with the skill in `references/assets/`, and the styling comes from the reference document.

Script links are automatic: with the Claude in Chrome extension connected and Chrome signed in to Microsoft 365, the skill uploads each script to your OneDrive (`Deployments/{Project}/Sprint {N}/`) and links it with a "People in Lean" link. Without that, the links show `MISSING: share link` and the skill lists the scripts to upload yourself.

- To use a different logo, place it at `docs/delivery/lean-logo.png`.
- To use a project-specific Word template, place it at `docs/delivery/lean-template.docx`. The skill uses it as the base and fills in the sections.

## Notes

- The skill reads `deployment-requirements.md` from the sprint plans folder. The `sprint-planning` skill builds it up during the sprint (from the dev plan through implementation), so the env vars, integrations and deployment plan sections fill in automatically
- Backend and Frontend tags are the most critical fields. Always confirm them before the document is sent
- The `.docx` is generated using `python-docx`, so no extra skill or installation needed, Python is sufficient
- The `docx` skill (if available) provides additional Word API guidance but is **not required**. The skill works without it
- If the Atlassian MCP server is connected in the session, Jira tickets are fetched automatically