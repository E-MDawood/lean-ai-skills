# Uploading the scripts to SharePoint

Every `.sql` file the document lists (section 05, and the rollback scripts in section 08) gets uploaded to SharePoint and linked from its file name. Nobody uploads or shares anything by hand. The upload goes through the developer's own Chrome via the Claude in Chrome extension, which is normally already signed in to Microsoft 365.

**Every link must open for anyone at Lean.** Use a "People in Lean" link (organization view link), never a "specific people" or "anyone with the link" link. Someone at Lean who is forwarded the document can then open every script without asking for access, and nobody outside Lean can.

**On any failure, don't ask.** Mark that script's link `MISSING: share link` in the document, finish the document, and list what has to be added by hand at the end (see "Fallback").

## Where the files go

The developer's own OneDrive, which is where the existing script links point (`https://leansa-my.sharepoint.com/personal/...`):

```
Documents/Deployments/{ProjectName}/Sprint {N}/{script file name}
```

If the developer names a different SharePoint site or folder for the project, use that instead, with the same `{ProjectName}/Sprint {N}/` below it.

## Before uploading

- Upload only the scripts the document lists, from `docs/delivery/scripts/` (paths in the `sprint-planning` skill's `references/folder-layout.md`).
- Scan each script for anything that looks like a secret (a password, connection string, API key or token). If one has any, don't upload it: mark its link `MISSING: share link (script contains a secret)` and say so in the summary.

## Step 1: Check the extension and the sign-in

1. Load the Chrome tools in one `ToolSearch` call: `select:mcp__claude-in-chrome__tabs_context_mcp,mcp__claude-in-chrome__tabs_create_mcp,mcp__claude-in-chrome__navigate,mcp__claude-in-chrome__javascript_tool,mcp__claude-in-chrome__tabs_close_mcp`. Then call `tabs_context_mcp`. No tools or no connected browser means the fallback for every script.
2. Open a new tab (`tabs_create_mcp`; don't reuse the developer's tabs) and `navigate` to `https://leansa-my.sharepoint.com/`. Signed in, it redirects to the developer's OneDrive. A Microsoft login page means not signed in: fallback for every script.
3. With `javascript_tool`, read the site and get a request digest. Every write below needs the digest.
   ```js
   const h = { Accept: 'application/json;odata=nometadata' };
   const web = await (await fetch('/_api/web?$select=Url,ServerRelativeUrl', { headers: h })).json();
   const ctx = await (await fetch('/_api/contextinfo', { method: 'POST', headers: h })).json();
   window.__sp = { root: web.ServerRelativeUrl, digest: ctx.FormDigestValue };
   JSON.stringify(window.__sp);
   ```
   The document library is `{root}/Documents`. If that call fails, use the fallback for every script.

## Step 2: Make sure the folder exists

Create `Deployments`, then `{ProjectName}`, then `Sprint {N}`, one level at a time. Adding a folder that already exists is fine.

```js
const { root, digest } = window.__sp;
for (const path of ['Deployments', 'Deployments/<Project>', 'Deployments/<Project>/Sprint <N>']) {
  const r = await fetch(`/_api/web/folders/add('${root}/Documents/${path}')`, {
    method: 'POST', headers: { Accept: 'application/json;odata=nometadata', 'X-RequestDigest': digest } });
  if (!r.ok) throw new Error(path + ': HTTP ' + r.status);
}
```

## Step 3: Upload each script, one at a time

The browser can't read files on disk, so send the file's contents through `javascript_tool`:

1. Read the file locally and base64-encode it (`base64 -i <file>`).
2. Send it in pieces of up to about 200 KB, appending each to `window.__file` (start with `window.__file = ''`). A small script fits in one call.
3. Upload. `overwrite=true` replaces an earlier copy, so running the skill again keeps the SharePoint copy in step with the repo.
   ```js
   const { root, digest } = window.__sp;
   const bytes = Uint8Array.from(atob(window.__file), c => c.charCodeAt(0));
   const folder = `${root}/Documents/Deployments/<Project>/Sprint <N>`;
   const r = await fetch(`/_api/web/GetFolderByServerRelativeUrl('${folder}')/Files/add(url='<file name>',overwrite=true)`, {
     method: 'POST', headers: { Accept: 'application/json;odata=nometadata', 'X-RequestDigest': digest }, body: bytes });
   if (!r.ok) throw new Error('HTTP ' + r.status);
   const f = await r.json(); window.__file = '';
   f.ServerRelativeUrl;
   ```
4. Check the upload: the returned size (`Length`) must match the local file size. If it doesn't, count it as failed.

If the digest expires partway through (HTTP 403 with a digest error), get a new one as in Step 1 and retry that file once.

## Step 4: Create the "People in Lean" link

```js
const { digest } = window.__sp;
const r = await fetch(`/_api/web/GetFileByServerRelativeUrl('<ServerRelativeUrl from step 3>')/ListItemAllFields/ShareLink`, {
  method: 'POST',
  headers: { Accept: 'application/json;odata=nometadata', 'Content-Type': 'application/json;odata=nometadata', 'X-RequestDigest': digest },
  body: JSON.stringify({ request: { createLink: true, settings: { linkKind: 2, expiration: null } } }) });
if (!r.ok) throw new Error('HTTP ' + r.status);
const info = (await r.json()).sharingLinkInfo;
JSON.stringify({ url: info.Url, kind: info.LinkKind });
```

- `linkKind: 2` is an organization view link: anyone at Lean can open and read it, and nobody outside can.
- **Check `kind` is `2`.** If it's anything else (the tenant may not allow organization links), treat it as a failure. Never put a narrower or a public link in the document.
- Running this again for the same file returns the same link, so re-runs don't create duplicate links.

Put `info.Url` on the script's file name in section 05 (or the rollback task in section 08). Close the tab when all scripts are done.

## Fallback

When the extension isn't connected, Chrome isn't signed in, or any step fails for a script, don't stop and don't ask. For each script that failed:

- In the document, write the file name as plain text followed by `MISSING: share link`.
- Carry on with the other scripts and finish the document.

At the end, list the scripts to add by hand, with the reason:

```
Scripts to upload yourself (the upload didn't go through: {reason}):
- docs/delivery/scripts/schema-migrations/Sprint11_Schema.sql
Upload each one to Documents/Deployments/{ProjectName}/Sprint {N}/, share it with "People in Lean" (view),
and put the link on its file name in place of the MISSING marker.
```
