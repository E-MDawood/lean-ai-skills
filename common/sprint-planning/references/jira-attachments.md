# Phase 2 reference — Downloading Jira attachments

Story attachments (screenshots, mockups, flow diagrams, spec documents, sample files) often answer questions the story text leaves open. Phase 3 checks them before raising a business question, so they need to be on disk before Phase 3 starts.

## Where they go

Each story's attachments go in `stories-attachments/<STORY-KEY>/` inside the sprint folder, and designs go in the sprint's `designs/` folder. Exact paths are in `references/folder-layout.md`.

- Keep each file's original name from Jira. If two attachments on the same story share a name, add the attachment id before the extension (`flow-10234.png`).
- An attachment that is clearly a UI design (a mockup or an exported design frame) still goes in the story's own `stories-attachments/<KEY>/` folder, because it belongs to that story. `designs/` holds designs that cover several stories, or that the user hands over outside Jira.

## Step 1 — List what each story has

The `getJiraIssue` call from story capture (`fields: ["*all"]`) already returns each story's `attachment` array: `id`, `filename`, `mimeType`, `size`, and `content` (the download URL, `https://<site>/rest/api/3/attachment/content/<id>`). Collect this per story. Don't fetch the stories again.

Skip any attachment whose file already exists in the target folder with the same size, so a re-run downloads only what's new.

If no story has an attachment, say so in one line and move on.

## Step 2 — Check the extension, then download right away

Don't ask the user anything before trying. The Atlassian MCP tools return attachment metadata, not file contents, so the download goes through the user's own Chrome, which is normally already signed in to Jira. Check that this works, and if it does, download everything without stopping. The user is only asked when something fails (Step 3).

1. **Extension connected?** Load the Chrome tools in one `ToolSearch` call (`select:mcp__claude-in-chrome__tabs_context_mcp,mcp__claude-in-chrome__tabs_create_mcp,mcp__claude-in-chrome__navigate,mcp__claude-in-chrome__javascript_tool,mcp__claude-in-chrome__tabs_close_mcp`), then call `tabs_context_mcp`. If the tools don't exist, or no browser is connected, go to Step 3.
2. **Signed in to Jira?** Open a new tab (`tabs_create_mcp`; don't reuse the user's tabs) and `navigate` to the first story's issue page. Then run this with `javascript_tool`: `(await fetch('/rest/api/3/myself', { credentials: 'include' })).status`. Anything other than `200` (or a login page in the tab) means Chrome isn't signed in, so go to Step 3.
3. **Download one file at a time.** Chrome blocks a page that starts several downloads at once, either silently or with an "Allow multiple downloads?" prompt that you can't answer. So never start a second download until the first one has finished:
   1. Start the download from the Jira tab with `javascript_tool`. Fetch with the session cookies, then save the result under the original name:
      ```js
      const res = await fetch('<content URL>', { credentials: 'include' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement('a'), { href: url, download: '<filename>' });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      ```
      If the fetch fails (a CORS error from the media redirect, or 401/403), try once more by using `navigate` to open the content URL in the tab. Chrome downloads most file types that way. If it shows the file in the tab instead (PDFs, images), count it as failed and go back to the issue page.
   2. Wait until the file is in Chrome's download folder (`~/Downloads` by default) with its final name and no `.crdownload` file left beside it. Check with `ls` until it's there. If nothing shows up after about 30 seconds, count it as failed.
   3. Move it into the story's attachments folder (`references/folder-layout.md`), removing any ` (1)` suffix Chrome added.
   4. Only then start the next file.

   Don't stop to ask when one file fails. Note it and carry on with the rest.
4. Close the tab you opened, then report in one line: how many were downloaded, and which failed, if any.

## Step 3 — Only when it fails: ask the user

Ask with `AskUserQuestion` only when Step 2 couldn't download everything: the extension isn't there or not connected, Chrome isn't signed in to Jira, or some files failed. Ask **once** for all the files still missing, not once per file. Say what went wrong and how many files across how many stories are missing, then offer:

- **Fix the connection and retry**: install Claude in Chrome from the Chrome Web Store if it's missing, switch it on and connect it to this session, or sign in to Jira in Chrome. When the user says it's done, run Step 2 again for the missing files only.
- **I'll download them myself**: go to Step 4.
- **Skip attachments for now**: record the missing ones as not downloaded and continue. Phase 3 then works from the story text alone, and has to say so wherever an attachment might have settled a question.

Leave out "Fix the connection and retry" when the connection was fine and only a few files failed on their own (for example, PDFs Chrome opened in the tab). Offer "Retry the failed files" instead.

## Step 4 — Manual download

Give the user one block per story: the Jira link, each missing file's name, and the exact folder to save it in. Create the empty folders first so they can drop files straight in. Mention that Chrome may block all but the first download if they download several from the same page, unless they allow multiple downloads. Wait for them to say it's done, then check the folders and list anything still missing.

## Step 5 — Record the result

- In `stories.md`, add an `### Attachments` list at the end of each story section: each file name and its local path, or `(not downloaded)`. This is part of the raw record, not commentary.
- An attachment that couldn't be downloaded and that the work actually needs goes into `pm-requirements.md` as an item pending from the PM (see `references/pm-requirements.md`). Don't add it if it's only nice to have.

## Older repos

Repos planned before this layout keep attachments and designs in older folders; see "Older repos" in `references/folder-layout.md`. When planning a new sprint in such a repo, ask once whether to move that sprint's story folders into the new location. Don't move or delete anything without that answer.
