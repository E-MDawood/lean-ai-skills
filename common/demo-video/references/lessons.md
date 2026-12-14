# Rules from earlier demo rounds

Each rule below cost at least one review round when it was missed. Check the storyboard and every clip against them.

## Only what works, only what is true

- **Show successes only.** A step that fails once is recorded again; a step that cannot pass is left out of the video and reported in chat. Never show an error, an empty result that looks like a failure, or anything a viewer could take for a bug.
- **Anything that looks like a bug is a bug for the demo**, even when it is not: a raw code (`M`, `PUBLICPOL`), a test URL (`http://tpa.example/...`), a diagnosis code whose text does not match, the same file name listed six times. Keep it out of the frame by choosing the data, not by editing the video.
- **Captions tell the truth about who did what.** If a message was sent from Postman in the name of a party, say so ("sent from Postman in the name of the hospital"); never imply an external system is connected when it is not.
- **An empty result needs a reason on screen** or it reads as a failure. Prefer data that returns rows; if that is impossible, show the search form with a caption explaining why, rather than an empty table.

## Data

- **Realistic and consistent.** Real-looking names, IDs and licences in the project's real formats (14-digit organization IDs, not internal codes). Medical codes must match their texts. One record carries the whole story: the same claim, GSS, COC and clearance numbers from the first screen to the last.
- **Prepare data before recording**, through the app or the API, with a snapshot first (`db-test-setup`) when the database changes outside the app. Restore afterwards where it is safe.
- **Required sets are filled once each.** When a form needs one file per category, pick each category once; do not repeat the first option.
- **A take that wrote data cannot be "cut out".** If a failed take saved records (extra files, a second request), those records show in later screens. Fix the data or re-record the chain, then record again.

## Picture

- **Fix at the source, never in post.** No blur, no zoom-in to hide something, no text painted over the platform's screens. These were tried and looked worse than the problem. Re-record the part instead.
- **Captions never cover what the step is about.** `spot()` moves the caption to the top when the highlight is near the bottom; check sheets for any covered value anyway.
- **Highlight every search field** that holds an identifier, so the viewer sees why the list shows one row (`search()` does this).
- **No caption lingers into the next page** (`go()` clears it).
- **No flashes or blank frames**: `build.py` cuts blank runs; `check.py` reports flashes. Never join two takes in the middle of a highlight.
- **The video opens on its cover card**, not a white frame.

## Process

- **Cloudflare or any bot check: stop and tell the user.** Do not switch tools, routes or URLs to get around it.
- **Shared sign-ins run one after another.** Roles behind the same Seha account invalidate each other's tokens; record them in sequence with a fresh token each.
- **Ask before re-recording a whole chain**: give the time and what changes (new record numbers). Partial re-records that change IDs mid-video look staged.
- **Keep the scripts in the repo** (`docs/demos/<demo>/`), not only in a temporary folder, so one part can be redone later.
