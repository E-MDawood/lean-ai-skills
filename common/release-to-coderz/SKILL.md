---
name: release-to-coderz
description: Release the current branch of any Lean project end to end in one go - commit and push, open a GitLab merge request to the default branch (source branch kept), auto-merge it once its pipeline passes, wait for the first two stages of the target branch's pipeline (package and quality), put the merge commit into the matching Coderz application(s) as a new spec version with a change log entry, deploy that version to Development (other environments only when named), verify it, and report the Coderz product and a table of the apps with their new versions. Works for any GitLab repo whose apps are in Coderz (frontend, api, workers, gateways, several apps from one repo). Use it when asked to "release", "ship to dev", "merge and deploy", "push, merge and update Coderz", "update the commit id on Coderz" or "deploy the latest commit".
---

# Release to Coderz

One command from a working branch to a running Development environment:

```
commit + push -> merge request -> MR pipeline -> merge -> target pipeline (package and quality stages)
  -> Coderz: new spec version with the merge commit -> deploy to Development -> verify -> report
```

Nothing here is specific to one project: the repo, the GitLab group, the Coderz product and its apps are all found from the repo's remote and from Coderz itself.

## Arguments (all optional)

| Argument | Default | Meaning |
|---|---|---|
| `--env development,testing,staging` | `development` | Environments to deploy the new version to. Testing and Staging only when named. Production is never deployed by this skill. |
| `--no-commit` | off | Release what is already pushed; stop if there are uncommitted changes. |
| `--no-deploy` | off | Save the new spec version on Coderz but deploy nothing. |
| `--target <branch>` | the project's default branch | Branch to merge into. |
| `--message "<text>"` | built from the commits | The Coderz change log description. |

Invoking the skill is the user's go-ahead for every step below (commit, push, merge request, merge, Coderz save, deploy to the named environments). Anything beyond that (another environment, another app, a force push) needs a new yes.

## Prerequisites (check first, stop with a clear message if one is missing)

- **Claude in Chrome** is connected, and the user is **signed in to GitLab and to Coderz** in that Chrome ("Login with GitLab" on Coderz). Never sign in, type a password or approve an access request for the user. If a page shows a sign-in screen, ask the user to sign in and say when done.
- `git` can push to the remote (the user's own credentials). There is no `glab` CLI; GitLab is driven through Chrome.
- The current branch is not the target branch. Never commit directly to `main` or `master`.
- Follow the project's own rules (its `CLAUDE.md`): commit message style, attribution lines, files never to commit, branch naming.

## Step 1: commit and push

1. `git status`. With uncommitted changes (and no `--no-commit`): review the diff, never stage secrets, `.env*` files, patient data or other files the project says never to commit, then commit in the project's style. Ask only if a file's status is unclear.
2. Push as its own command (`git push`, `-u origin <branch>` the first time). Never force push.
3. Read the remote: `git remote get-url origin` gives the GitLab host and the project path (`<group>/<repo>`, e.g. `pal/frontend`). URL-encode the path for API calls (`pal%2Ffrontend`).

## Step 2: merge request

Use a tab on the GitLab host. **Reads go through the REST API from that tab** (`fetch('/api/v4/...')` in `javascript_tool`: the user's session cookie authenticates it, no token needed). Writes go through the UI, which is the proven path.

1. Default branch: `GET /api/v4/projects/<id>` -> `default_branch` (unless `--target`).
2. Open MR already? `GET /api/v4/projects/<id>/merge_requests?state=opened&source_branch=<branch>&target_branch=<target>`. Reuse it if found.
3. Otherwise open `https://<host>/<group>/<repo>/-/merge_requests/new?merge_request[source_branch]=<branch>&merge_request[target_branch]=<target>`:
   - Title: the last commit's subject when the MR holds one commit, otherwise a Conventional Commits summary of all of them. Description: a short list of the commits. Add the attribution line only if the project allows it.
   - **Untick "Delete source branch when merge request is accepted"** (ticked by default). The source branch is always kept.
   - Leave squash as the project's default.
   - Create the merge request.
4. On the MR page, press **"Set to auto-merge"** (merges when the pipeline passes). If the button is "Merge" (pipeline already passed, or no pipeline), press it. Never merge with a failed required pipeline.
5. Watch the MR: `GET /api/v4/projects/<id>/merge_requests/<iid>` every 30 to 60 s (`state`, `merge_status`, `head_pipeline.status`, `merge_commit_sha`, `squash_commit_sha`). If the MR pipeline fails, stop: report the failed jobs (`GET /pipelines/<pid>/jobs`, name, stage, `allow_failure`) and do not merge.
6. Merged: the release commit is `merge_commit_sha` (or `squash_commit_sha`, or the head `sha` when the project fast-forwards). Its short form is **the first 8 characters**, the form Coderz uses.

## Step 3: wait for the first two stages (hard gate)

**Nothing is saved or deployed on Coderz until the first two stages of the merge commit's pipeline have finished** (the first two circles in GitLab):

| Circle | Stage on Lean projects | Jobs | Gate |
|---|---|---|---|
| 1 | `package` | Extract Content, Build and Publish | Must succeed: the image does not exist before that, so an earlier deploy points the environment at an image it cannot pull |
| 2 | `quality` | Sonar Scan, Validate Repo | Every job must be finished |
| 3 | `security` | Fortify, Trivy, Semgrep, Gitleaks and the other scans | Not waited for: report their state at the end |

A passed merge request pipeline does not count: it only builds, it does not publish.

1. Find the pipeline of the merge commit: `GET /api/v4/projects/<id>/pipelines?ref=<target>&sha=<full sha>`. It can take a minute to appear: look again, and never use another commit's pipeline instead.
2. Read its jobs with their `stage` (`GET /pipelines/<pid>/jobs?per_page=100`) and take the stages in the order they run. The API does not list jobs in stage order: when the names differ from the table, confirm the order from the circles on the pipeline or commit page. When the build and the publish are in different stages, wait for the publish stage and the stage after it.
3. Poll the jobs every 30 to 60 s. Keep waiting while any job of the first two stages is `created`, `pending`, `waiting_for_resource`, `preparing` or `running`, and tell the user now and then which job is still running. Build and Publish being `success` is not enough on its own.
4. The gate is passed when the build and publish job is `success` and every job of the first two stages is finished: `success`, or `failed` with `allow_failure: true`. An allowed failure does not block, but name it in the report and say whether it usually fails (check the last few target pipelines; Fortify in the third stage often does).
5. A build and publish job that is `failed`, `canceled`, `skipped` or `manual`, or a required job of the first two stages that fails, stops the release: report it and leave Coderz untouched. If the first two stages are not done after 30 minutes, or the stages cannot be identified, stop and ask the user.
6. **Read the jobs of both stages again right before saving on Coderz (step 5) and again right before pressing Deploy (step 6).** Never rely on the earlier check.

## Step 4: find the Coderz product and apps

Coderz is `https://coderz.devclan.io`. Its pages call a JSON API on the same host, readable from a Coderz tab with `fetch` (session cookie). Wait out the loading screen (up to about 20 s) before reading.

1. Product: `GET /api/product` returns every product (`metadata.name`, `spec.displayName`, `spec.gitlabGroupId`). Match the repo's GitLab group: `spec.gitlabGroupId` equals the group id (`GET /api/v4/groups/<group path>` on GitLab), or else `metadata.name` equals the group path. Ask the user if neither matches or several do.
2. Apps: `GET /api/chart/<product>` -> `applications[]` (`name`, `version`).
3. For each app read its spec: `GET /api/chart/<product>/application/<app>/<version>/compiled/development` -> `spec.repo` (e.g. `https://gitlab.leandevclan.com/pal/frontend.git`) and `spec.commitId`. **The apps to update are every app whose `spec.repo` is this repo** (one repo can feed several apps). None found: ask the user which app it is.
4. Never read or open the env, vault or secret parts of a spec or page; skip any key named like env, secret, vault, token, password or key, and never copy those values anywhere.

## Step 5: new spec version with the commit

Start only when step 3's gate is passed (both stages finished), checked again now.

For each app:

1. Open `https://coderz.devclan.io/uix/products/<product>/application/<app>/edit?version=<current version>`, tab **Definition**.
2. The **Commit Id** field is `input[name=field-commit-id]`. It is a laggy React input that ignores a scripted value and drops keys typed quickly: click it, press Cmd+A then Backspace, wait a second, type the new 8-character id **one character at a time with a one-second wait between them**, then confirm with `javascript_tool` that the focused input's `value` is exactly the new id (the `name` attribute can disappear after the edit). Change no other field.
3. Press **Save**. A "New Version Changes" panel opens:
   - Version Bump: **Patch** (unless the user asks for Minor or Major).
   - Change type, from the released commits: `fix` -> Fixed, `feat` -> Added, a mix or `refactor`/`chore` -> Updated, `perf` -> Performance, a security fix -> Security.
   - Description (`--message`, or one plain line built from the commit subjects, starting with the short commit id: "Frontend commit 4bf6c3a5: ..."). No long dash.
   - Link: the merge request URL.
   - Press **Save Changes**. The header shows the new version (old patch + 1).
4. Verify with `GET /api/chart/<product>/application/<app>/<new version>/compiled/development` -> `spec.commitId` is the new id.

## Step 6: deploy

Skip with `--no-deploy`. For each app and each requested environment:

1. Open `https://coderz.devclan.io/uix/products/<product>/application`. Each row has one cell per environment (Development, Testing, Staging, Production); "No Access" means the user cannot deploy there.
2. In the cell, the button with `title="Upgrade to <new version>"` (an up arrow) opens "Deploy Resource to <Environment>". **Click it with `javascript_tool` (`document.querySelector('button[title="Upgrade to <new version>"]').click()`), never by coordinates:** the "Downgrade to Previous Version" arrow sits right next to it. Then check that the dialog shows "New v<new version>" before going on; a dialog offering an older version is a rollback: close it.
3. Open **Compare Spec**: the only change must be `commitId` old -> new (plus the version annotations). To be sure, also diff the two compiled specs with `javascript_tool` (old and new version, same environment), listing changed paths and hiding the values of any env, secret, vault, token, password or key path. Anything else changed: close and ask the user.
4. A deployment-window notice may show. Development's window is not enforced; if another environment's window is closed, stop and tell the user rather than forcing it.
5. Check step 3's gate once more, then press **Deploy**. The cell shows the new version within a few seconds.
6. Verify: `GET /api/chart/<product>/application/<app>/<new version>/compiled/<environment>` -> `spec.commitId`, and the cell's version on the applications page.

## Step 7: report

Close the tabs the skill opened, then tell the user:

- **Coderz product:** its display name (and `metadata.name`).
- **Table of the apps updated:**

  | App | Old version | New version | Commit | Deployed to |
  |---|---|---|---|---|
  | frontend | 1.0.18 | 1.0.19 | 4bf6c3a5 | Development |

- The merge request (number and link, branch kept), the MR pipeline result, the target pipeline (number, the first two stages finished and at what time, security scans still running, allowed failures and whether they usually fail).
- What each environment now runs, including those not deployed (e.g. Testing and Staging still on 1.0.17).
- Anything skipped or stopped, and why.

## Rules

- The source branch is never deleted; never force push; never merge a failed required pipeline; never deploy to Production.
- Never save a commit on Coderz or deploy it before the first two stages of its pipeline finished (build and publish succeeded, quality done), even when asked to hurry: say which job is still running and wait.
- Only the Commit Id changes on Coderz; never edit other fields, delete a version or press Delete anywhere.
- Never print or save tokens, cookies or secrets; no sign-in on the user's behalf.
- One step fails twice in the same way: stop and report what was tried, do not loop.

## Lessons from the first run

| Issue | Handling |
|---|---|
| Chrome `wait` takes at most 10 s | Chain several waits, or poll with short `javascript_tool` calls |
| `location.reload()` inside `javascript_tool` ends the call with "target navigated" | Navigate with `navigate`, then read in a second call |
| Switching tabs between GitLab and Coderz asks to repeat the first `javascript_tool` call | Repeat it once, as asked |
| GitLab pipeline pages render with little text | Use the REST API from the tab instead of page text |
| Coderz applications page lists the spec version, not what runs | The environment cells show what runs; a saved spec is not deployed until "Upgrade to" is used |
