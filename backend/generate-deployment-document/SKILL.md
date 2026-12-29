---
name: deployment-doc
description: Generates the official Lean deployment document (Product Release Specification .docx) for staging and production deployments. Auto-detects migration scripts, env vars, Jira tickets, and sprint plans, then collects remaining info from the developer before producing the Word file.
whenToUse: Activate when the user says "create deployment doc", "generate deployment document", "prepare release doc", "deployment document for sprint", or any variation. Also activate at the end of a sprint when the developer needs to send a delivery package to the project manager.
---

# Deployment Document Generator

> You are generating the official **Product Release Specification** Word document (.docx) that gets sent to the project manager for staging and production deployments.
> The developer does NOT have access to deploy to staging/production, this document is the handoff package.
> Output must be a `.docx` file. Never produce markdown or PDF.

---

## Folder Structure Reference

Sprint planning files, including the sprint's `deployment-requirements.md`, `pm-requirements.md` and story attachments, live where the `sprint-planning` skill's folder layout (`.claude/skills/sprint-planning/references/folder-layout.md`) says. Read that file to find them; don't assume paths. If the sprint-planning skill isn't installed, search `docs/plans/` for the sprint folder.

This skill owns `docs/delivery/`:

```
docs/delivery/
├── README.md
├── HLD/
├── deployment-documents/                 ← OUTPUT: .docx goes here
└── scripts/
    ├── schema-migrations/                ← EF Core SQL scripts (.sql)
    └── data-migrations/                  ← manual data scripts (.sql)
```

If `docs/delivery/` or any subfolder does not exist, create it before proceeding.

---

## Phase 1: Ask Sprint Number First

Before any auto-detection, ask one question:

```
What is the sprint number for this deployment?
```

This is needed to find the sprint's `deployment-requirements.md` (see the folder layout above) and to name the output file.

---

## Phase 2: Auto-Detect (run silently after getting sprint number)

### 2a. Deployment requirements
- Read the sprint's `deployment-requirements.md` (path from the folder layout above). Sprint planning builds it up during the sprint, and its format is defined in the sprint-planning skill's `references/deployment-requirements.md`.
- Extract: new environment variables, DNS entries, new integrations, config, manual steps, deployment order, rollback notes
- If its status line isn't `Ready for deployment document`, or rows are still `Planned`, tell the developer which items are open before going on
- Read the sprint's `sprint-scope.md` too, if it exists, and compare it with what you detect. If they disagree (it says no database changes but there are scripts, no new integration but section 04 has one), tell the developer, because the PM was told the other answer. Don't change `sprint-scope.md` yourself.
- Read the sprint's `pm-requirements.md` too, if it exists: values still pending from the PM (production URLs, secrets, DNS) can't be filled in yet, so list them for the developer. Any that are still unknown when the document is generated go in as `MISSING:` markers (see "Missing values" in Phase 5)
- If the file does not exist: note it as missing, will ask developer

### 2b. DB scripts
- List all `.sql` files in `docs/delivery/scripts/schema-migrations/`
- List all `.sql` files in `docs/delivery/scripts/data-migrations/`
- If no files found: note that scripts may need to be generated (see Phase 3)
- For each script, work out which environments it runs on: Staging and Production (the default), Production only, or Staging only. Hints: a file name or folder containing `prod`/`production` or `stg`/`staging`, a comment at the top of the script, or the sprint's `deployment-requirements.md`. Anything not clearly shared by both environments goes in the Round B question below; never guess "Production only"

### 2c. EF Core migrations
- Read all files in `Migrations/` folder
- List migration names in chronological order (filename prefix = timestamp)
- Last migration = most recent = "to" target for script generation
- Note if any migration has no corresponding `.sql` in schema-migrations

### 2d. Jira tickets: always ask the developer for the board URL

Always ask for the sprint board URL, never assume MCP or git log results represent the correct scope.
The developer decides what is in scope; not every ticket assigned to them belongs to this release and vice versa.

Use MCP / git log / the sprint's story attachments folder only as **reference hints** to show alongside the question, not as the final answer.

If Atlassian MCP is available, fetch candidates silently and present them as suggestions:
```
mcp__atlassian__searchJiraIssuesUsingJql
JQL: issueKey in (extracted-keys) ORDER BY created ASC
```
Show the suggestions but always require the developer to confirm or provide the correct board URL.

### 2e. Project name and version
- Read `.csproj`, use `<AssemblyName>` or filename as project name
- Read `<Version>` tag if present
- Read `appsettings.json` for any version hints

---

## Phase 3: Collect Remaining Info (interactive questions)

Ask questions in two rounds. Use `AskUserQuestion` for choice-based questions. Ask free-text questions (URLs, tag values, env var keys) directly in chat, never use "notes field" for these.

### Round A: Use AskUserQuestion (choice-based, up to 4 at a time)

Ask these together in one AskUserQuestion call:

1. **Release version**: options: `1.0.0`, `1.0.1`, `1.1.0`, `Other (type in chat)`
2. **Frontend tag**: options: `N/A (backend only)`, `Same as backend`, `Other (type in chat)`
3. **Jira scope**: options: `Board URL (I'll ask in chat)`, `Use {candidates} from git`, `Other (type in chat)`
4. **New env vars?**: options: `None`, `Yes (I'll provide in chat)`
5. **DNS / Integrations?**: options: `None`, `New DNS (type in chat)`, `New integration (type in chat)`, `Both (type in chat)`
6. **DB script name**: options: `Sprint{N}-{YYYY-MM-DD}.sql`, `Other (type in chat)`

### Round B: Ask in chat (free-text, one message)

After Round A, ask in a single chat message for everything that needs free text:

```
Please provide the following (reply with each value on a new line):

Backend tag   : (e.g. 0.0.20)
Product       : product name for the cover and section 02 (e.g. Eligibility Engine)   ← skip if already known
Backend apps  : application name(s) as deployed, one per line with its tag if more than one (e.g. Provider-api 0.0.208, backend 0.0.95)   ← skip if already known
Database      : database name the scripts run on (e.g. EligibilityEngine)              ← only if there are DB scripts
[Script envs  : for each script not obviously shared, "{file}: both | prod only | staging only"]   ← only if any script's environment is unclear
[Board URL    : paste Jira sprint board URL]      ← only if "Board URL" was chosen
[Frontend tag : type the exact tag]               ← only if "Other" was chosen
[Env vars     : KEY=value, one per line, grouped under
                 "{Application} / {Staging|Production} / {new|updated|removed}"
                 (say "same as Staging" when Production matches)]   ← only if "Yes" was chosen
[DNS          : the DNS entry]                    ← only if DNS was chosen
[Integration  : the service name and path]        ← only if Integration was chosen (base URLs are known, see section 04)
[Script name  : your preferred file name]         ← only if "Other" was chosen
```

Only include lines that are actually needed based on Round A answers.
Wait for the developer's reply before proceeding to Phase 4.

---

## Phase 4: Generate Migration Script (if needed)

If new EF Core migrations exist but no `.sql` file is in `docs/delivery/scripts/schema-migrations/`:

```powershell
# Create folder if missing
New-Item -ItemType Directory -Force "docs\delivery\scripts\schema-migrations"

# Generate migration script
dotnet ef migrations script {FromMigration} -o "docs\delivery\scripts\schema-migrations\Sprint{N}-{YYYY-MM-DD}.sql"
```

- `{FromMigration}` = last deployed migration name. Use `0` if this is the first deployment (generates full schema).
- For rollback script: save as `Sprint{N}-{YYYY-MM-DD}-rollback.sql` in the same folder.
- Tell the developer: **"Please verify the generated SQL file before I continue."**

If the developer provides a script file name that already exists in the folder, use it as-is, do not regenerate.

---

## Phase 4b: Upload the Scripts to SharePoint (automatic)

Once the scripts are final (after the developer has checked any generated SQL), upload every script the document lists, including rollback scripts, and link each file name to its SharePoint copy. Follow `references/sharepoint-upload.md`. Don't ask before starting, and don't ask on failure.

- Upload through the Claude in Chrome extension, using the developer's own Microsoft 365 sign-in, to `Documents/Deployments/{ProjectName}/Sprint {N}/` in their OneDrive (or the project's own SharePoint folder if the developer names one).
- **Every link is a "People in Lean" (organization view) link**, so anyone at Lean who gets the document can open every script, and nobody outside Lean can. Check the link kind that comes back. Never use a specific-people or public link.
- Re-running replaces the uploaded copy and returns the same link, so the SharePoint copy always matches the repo.
- **Fallback:** if the extension isn't connected, Chrome isn't signed in, or a script's upload or link fails, write that file name as plain text followed by `MISSING: share link`, finish the document, and at the end list the scripts the developer must upload and share by hand.

---

## Phase 5: Generate the Word Document

### Output file name
```
docs/delivery/deployment-documents/{ProjectName}-Sprint{N}-Deploy-{YYYY-MM-DD}.docx
```
- `{ProjectName}` = the project name detected from `.csproj` (e.g. `IADataEnquiry`)
- `{N}` = sprint number
- `{YYYY-MM-DD}` = today's date

Example: `IADataEnquiry-Sprint1-Deploy-2026-06-22.docx`

---

### Reference document

**`references/deployment-document-reference.docx` is the model to follow.** It's a real, filled-in deployment document (Provider Portal, Sprint 11) in the official styling. `references/deployment-document-reference.pdf` is the same document as a PDF, so you can look at it. Read the PDF before generating, and match its look, section order, table columns and wording. The sections below describe each part. When this text and the reference disagree, follow the reference.

Brand images are in `references/assets/`:
- `lean-logo.png`: the full logo, for the cover.
- `lean-mark.png`: the small mark, for the page header.
- `lean-lines.png`: the decorative lines, for the bottom of the cover.

A logo the project provides at `docs/delivery/lean-logo.png` overrides `lean-logo.png`. If `docs/delivery/lean-template.docx` exists, the project has its own template: use it as the base, and use the reference only for section content.

---

### Word generation

Use `python-docx` (Python) to generate the file. It needs no extra skill. The `docx` skill, if available in this session, gives more detailed API guidance and a way to render the result to check it, but it isn't required.

Write the script to the scratchpad directory and run it with `python`.

**Dropdown fields.** Every cell whose value comes from a fixed list is a Word dropdown (a content control), so whoever edits the document picks a value instead of typing it and can't misspell it. Use `references/dropdowns.py` (`add_dropdown(paragraph, kind, value)`). It holds the lists:

| Kind | Where | Choices |
|---|---|---|
| `status` | Status in sections 03 and 04 | New, Updated, Removed |
| `scriptType` | Type in section 05 | Schema, Seed Data, Data Fix |
| `env` | Environments in sections 05 and 09 | Staging only, Production only, Staging and Production |
| `owner` | Owner in sections 07 and 08 | Integration, DBA, SRE, Operation |
| `apiAction` | Action in section 09 | New, Update |

- Any new column with a fixed set of values is a dropdown too. Add its list to `dropdowns.py`, never type the value as plain text.
- Dropdown cells share one neutral style: centered, navy text, no colored fill. Word won't restyle a cell when its choice changes, so a color tied to one value would become wrong.
- A value that is unknown is a `MISSING:` marker instead of a dropdown. If you can render the output (the `docx` skill's LibreOffice route), compare it page by page with the reference PDF before handing it over.

---

### Styling (from the reference)

| Element | Style |
|---|---|
| Page | A4. Left and right margins 2 cm. Top margin 2.6 cm and bottom 2.5 cm, with the header and footer 1 cm from the page edge, so there is clear space between the header rule and the content. |
| Font | Arial throughout, body 10 pt, ink `#1F2433`. Code values (env var lines, versions, paths, database names) in Courier New, 8.5 pt. |
| Brand colors | Navy `#111C4E` (headings, table headers), blue `#244392` (section numbers, cover accents, sub-headings, links, env var table headers), muted gray `#6B7085` (notes, header/footer text). Never use the secondary brand colors (magenta/pink `#A12D88`, purple `#5E388D`). Never use em or en dashes anywhere in the document; use commas, colons or parentheses instead. |
| Section heading | Two-digit number in blue, then the title in navy, both 13 pt bold, e.g. `01   Scope`. Navy rule underneath (4 pt gap between the title and the rule). Optional one-line italic gray subtitle below it, with about 5 pt of space above it so it never touches the rule and 9 pt below. Keep the heading with what follows (never last on a page). |
| Sub-heading | 10.5 pt bold blue (e.g. "Base URLs", "Staging"). |
| Env var blocks | See section 06: one block per environment, colored label rows, one code cell per group. |
| Tables | Full width. Header row navy fill with white bold 9 pt text, repeated on each page. Body rows alternate white and `#F5F6FA`. Light grid `#D7DBE8`. Cell padding about 0.15 cm. Rows don't split across pages. Keep a table of up to 15 rows in one piece (keep-with-next on the header row and every row but the last), and keep the heading above it with the table, so a header row never sits alone at the bottom of a page. That would make it repeat on the next page, and some viewers show it twice. Longer tables may split, keeping at least the header and two rows together. The `No.` column is narrow and centered. |
| Status cells | A `status` dropdown (New, Updated, Removed), bold navy, centered, no fill (see "Dropdown fields"). |
| Callout | Single shaded cell (`#EEF1F8`) with a thick blue left bar, used for instructions such as "Run these scripts on Staging and Production". |
| Empty section | Keep the section, with one row (empty number cell) and an italic gray note ("No DNS changes in this release", "None in this release"). Never leave blank rows. |
| Header (page 2 on) | A borderless two-cell table, full width: `lean-mark.png` in the left cell; `Deployment Document · {Project} · Sprint {N}` in 8 pt gray in the right cell, right aligned. Thin rule below (bottom border on the cells). Don't use tab stops to push text right: Word's built-in Header/Footer styles have their own tab stops, so a tab can land mid-page. |
| Footer (page 2 on) | Same two-cell table: `Lean Business Services` in the left cell, `Page X of Y` (auto fields) right aligned in the right cell, 8 pt gray, thin rule above (top border on the cells). |
| Highlighting | No yellow or green highlighter anywhere, except changed values in "Updated parameters" (section 06), which are highlighted yellow by rule, and missing values (see below), which are highlighted orange. |
| Missing values | Any value that is unknown or not yet provided, in any section (a tag, URL, service, path, endpoint, env var value, script, owner), is written as `MISSING: {what is needed}` in bold dark orange `#7A3300` on an orange highlight `#FFD9A8` (run shading, with a space either side). In section 06 keep the key and put the marker after `=`, e.g. `EMAILOUTBOX__LEASEMINUTES=` + `MISSING: Production value`, using the mono font. Never guess a value, leave a cell blank, or write `TBD`, `?` or `N/A` for something that is only unknown. |

---

### Cover page (no header or footer)

- `lean-logo.png` top left, about 3.2 cm wide.
- Small blue label `DEPLOYMENT DOCUMENT`, then the title **Product Release Specification** in 30 pt bold navy over two lines, then a short thick blue rule.
- A borderless info table with a thin rule under each row: `PROJECT` {Project name}, `PRODUCT` {Product name}, `VERSION` Sprint {N} (or Release {Version}).
- At the bottom: `lean-lines.png` aligned right, and below it `Lean Business Services · www.lean.sa`.

---

### Sections (page 2 onward, in this order)

All nine sections always appear, numbered `01` to `09`, even when empty (see "Empty section" above).

#### 01 Scope
Subtitle: "The user stories included in this release."

| Story | User Story |
|---|---|
| {JIRA-KEY}, bold blue, linked to the Jira issue | {Story title}, also linked to the Jira issue |

One row per story. If only a sprint board URL is available, use one row with the board link.

#### 02 Release Tags
Subtitle: "Product: {Product name}".

| Application | Version |
|---|---|
| frontend | {FrontendTag} |
| {Backend application name, e.g. Provider-api} | {BackendTag} |

When the release ships more than one backend application, add one row per application with its own tag, in the same order used in section 06.

Leave out the frontend row if the frontend tag is N/A.

#### 03 DNS

| No. | DNS | Status |
|---|---|---|

One row per DNS entry, with its status dropdown (New, Updated, Removed).

#### 04 Integrations Required
Subtitle: "New access to an API or a service." Three parts, each with a blue sub-heading:
- **Base URLs**: `Environment | Base URL`, with one row each for Staging and Production.
  All services Lean's backends call go through Apigee and share the same base URLs, so fill these in without asking and don't mark them `MISSING`:

  | Environment | Base URL |
  |---|---|
  | Development (for reference, not in the document) | `https://internal-api.devclan.io` |
  | Staging | `https://internal-api.leanstg.io` |
  | Production | `https://internal-api.lean.sa` |

  - Use them even when a service's integration guide lists another host (such as `api.leanstg.io` / `api.lean.sa`) or the partner's own host. Tell the developer about the difference so they can confirm it; don't change the document for it.
  - Use another base URL only when the developer gives one, or the sprint's `deployment-requirements.md` says that service is an exception. Then add a `Service` column to the table.
  - Only the base URL is shared. The service path, key and secret belong to each service: when unknown they stay `MISSING`.
  - In section 06, a service on the shared base URL needs no base URL key of its own. If you can't see the application's shared value (e.g. `INTEGRATIONCONFIG__BASEURL`) for Staging or Production, add a line to the application callout asking to confirm it matches section 04.
- **Services**: `No. | Service | Service Path | Status`.
- **Endpoints**: `No. | Endpoint | Status`.

#### 05 Database Scripts
A callout first: "Run the scripts in the order listed, **only on the environments shown** for each one." Then:

| No. | File Name | Type | Database | Environments |
|---|---|---|---|---|

- List schema scripts first, then data scripts. Within that, keep the real run order; scripts for one environment stay in their place in the order, they don't move to the end.
- `Type` is `Schema`, `Seed Data` or `Data Fix`. Don't put the environment in `Type`; it has its own column.
- `Type` is a `scriptType` dropdown and `Environments` an `env` dropdown (Staging only, Production only, Staging and Production). Both centered.
- Every script has a value in `Environments`. If it isn't known, use the `MISSING: environments` marker.
- `File Name` links to the script's SharePoint copy ("People in Lean" link from Phase 4b). If the upload failed, the plain file name followed by `MISSING: share link`.
- The rollback script name in section 08 links the same way.
- Rollback scripts that apply to one environment only: say so in the section 08 task, e.g. "Run Sprint11_Rollback_Seed.sql (Production only)".

#### 06 Environment Variables
Subtitle: "Only new, changed or removed keys for this release, per application and environment." For each application, start with a callout (`Application: {name} · Product: {product}`). Then give **one block per environment**, Staging first, then Production. Each block is a single-column table that stays on one page:

| Row | Style |
|---|---|
| Environment title (`Staging` / `Production`) | Navy fill, white bold text |
| `New parameters` | Green label row (`#E6F4EA` fill, `#1E7B3C` text, thick green left bar) |
| *(code cell)* | All new keys, `KEY=value`, one per line |
| `Updated parameters` (no note) | Amber label row (`#FFF4D6` / `#8A5A00`) |
| *(code cell)* | All updated keys, `KEY=value`, with the new value highlighted yellow (the generator applies it; don't add a note asking for it) |
| `Removed parameters` | Red label row (`#FBE9EB` / `#A3242F`) |
| *(code cell)* | All removed keys, one per line |

- **Each group goes in one cell, one `KEY=value` per line (a paragraph each)**, not one table row per key. That way the whole group copies and pastes in one go, and editing doesn't mean adding rows.
- Each code cell uses a lighter tint of its own group color (green `#F3FAF5`, amber `#FFFBEE`, red `#FDF4F5`) and the same colored left bar as its label, so the label and its values read as one group. Text is near-black (`#1F2430`) Courier New, 8.5 pt. No blue fill. An empty group gets a white cell with an italic gray "None in this release".
- Write keys exactly as the deployment platform expects them (e.g. `EMAILOUTBOX__BATCHSIZE=20`). Never put real secrets in the document. Write `KEY=<provided separately by {owner}>` instead.

**More than one application.** The reference document shows the usual case, one application. When several applications change config in the same release (for example `Provider-api` and `backend`), repeat the same unit for each application. Don't make a different layout:

```
06  Environment Variables
    [callout] Application: Provider-api · Product: Eligibility Engine
    [block]   Provider-api · Staging      (New / Updated / Removed)
    [block]   Provider-api · Production   (New / Updated / Removed)
    [callout] Application: backend · Product: Eligibility Engine
    [block]   backend · Staging
    [block]   backend · Production
```

- Group by application first, then environment (Staging, then Production). Whoever applies the config works one application at a time, so everything for an application sits together.
- With more than one application, the block title row names both: `{Application} · {Environment}`, so a block still makes sense when it's read or copied on its own. With one application, the title is just the environment, as in the reference.
- Order applications as in section 02. Leave out an application with no config changes at all.
- If an application changes in one environment only, still show both blocks, with "None in this release" in the other, so the PM can see it wasn't forgotten.
- Start each application after the first on a new page only if its blocks would otherwise split; the blocks keep their own keep-together rule.

#### 07 Deployment Plan
Subtitle: "Steps in order. Each step is done by its owner before the next one starts."

| No. | Task | Owner |
|---|---|---|
| 1 | Stop current services | Integration |
| 2 | Run the scripts in section 05 (Database Scripts), each on its listed environments | DBA |
| 3 | Update Coderz versions (section 02) | SRE |
| 4 | Publish APIs to Staging and Production, if any (section 09) | Integration |
| 5 | Start services again | Integration |
| 6 | Test integration | Operation |

- Remove a row that doesn't apply (no DB scripts: no row 2; no APIs to publish: no row 4), and renumber.
- Add the sprint's manual steps from `deployment-requirements.md` where they belong in the order.

#### 08 Rollback Plan

| No. | Task | Owner |
|---|---|---|
| 1 | Revert Coderz versions | SRE |
| 2 | Run {Sprint{N}-{YYYY-MM-DD}-rollback.sql} | DBA |

- Remove row 2 if there are no DB scripts.
- Add any rollback notes from `deployment-requirements.md` that a version revert wouldn't undo.

#### 09 APIs to Publish
Subtitle: "New APIs to publish to Staging and Production, or existing APIs to update."

| No. | API | Environments | Action |
|---|---|---|---|

`Environments` is an `env` dropdown and `Action` an `apiAction` dropdown (New, Update).

### Where each section's content comes from

| Section | Source |
|---|---|
| 01 Scope | Jira (MCP), the sprint's `stories.md`, or the board URL the developer gives |
| 02 Release Tags | Developer (Round A/B) |
| 03 DNS, 04 Integrations, 09 APIs to Publish | The sprint's `deployment-requirements.md`: "DNS, URLs and Routing" and "Integrations and External Services" |
| 05 Database Scripts | `.sql` files in `docs/delivery/scripts/`, and "Database" in `deployment-requirements.md` |
| 06 Environment Variables | "Environment Variables" in `deployment-requirements.md`, split by application and environment |
| 07 Deployment Plan, 08 Rollback Plan | Reference defaults above, plus "Manual Steps", "Deployment Order" and "Rollback Notes" in `deployment-requirements.md` |

---

## Edge Cases

| Situation | Behavior |
|---|---|
| No migrations exist | Section 05 shows "None in this release"; remove the DB rows from sections 07 and 08 |
| Script file already exists in schema-migrations/ | Use existing file, do not regenerate |
| No deployment-requirements.md | Ask developer for env vars, DNS, integrations directly |
| No story attachments folder or MCP unavailable | Ask for sprint board URL or ticket list |
| Frontend tag = N/A | Omit the frontend row from section 02 |
| Several backend applications | One row per application in section 02. In section 06, one callout plus Staging and Production blocks per application, with titles `{Application} · {Environment}` (see "More than one application") |
| First deployment (no prior migration) | Use `0` as FromMigration in script command |
| Multiple schema script files | List all in DB Scripts table, numbered sequentially |
| A value is unknown and the developer can't provide it | Keep the row and mark the value `MISSING: {what is needed}` (see "Missing values"). Also add it to the sprint's `pm-requirements.md` if the PM is the one who must provide it. |

---

## Output Checklist

Before saving:
- [ ] File saved to `docs/delivery/deployment-documents/{ProjectName}-Sprint{N}-Deploy-{YYYY-MM-DD}.docx`
- [ ] All 9 sections present, numbered 01 to 09, empty ones marked "None in this release"
- [ ] Cover and styling match `references/deployment-document-reference.pdf` (logo, colors, table style, header/footer)
- [ ] Backend tag and Frontend tag filled (most critical fields)
- [ ] DB Scripts lists all `.sql` files from `docs/delivery/scripts/`
- [ ] Env vars section has only NEW/CHANGED keys for this sprint
- [ ] Rollback plan references the correct rollback SQL file name
- [ ] Every script name links to its SharePoint copy with a "People in Lean" link, or shows `MISSING: share link` and is in the list of scripts to upload by hand
- [ ] No missing-values banner or count anywhere; the `MISSING:` markers alone show what's missing
- [ ] Page headers and footers on every page after the cover; `Page X of Y` uses auto fields
- [ ] No real secrets in section 06
- [ ] Section 04 uses the shared Apigee base URLs, unless the developer named an exception
- [ ] Every fixed-choice cell (status, script type, environments, owner, API action) is a dropdown from `references/dropdowns.py`
- [ ] Story numbers and titles in section 01 link to Jira
- [ ] Every unknown value is marked `MISSING: ...` in orange, none left blank or guessed