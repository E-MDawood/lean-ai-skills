# <Demo name> storyboard

- **Audience:** who will watch (for example higher management, QA, the client).
- **Environment and language:** dev, Arabic screens.
- **Length target:** about N minutes.
- **Source:** the happy-scenarios doc or stories it follows.
- **Output:** `docs/plans/sprint-<n>/sprint-<n>-demo-video.mp4`

## Data prepared before recording

| What | Value | How | Restore |
| --- | --- | --- | --- |
| Provider used | Jeddah First, organization ID `...` | already on dev | - |
| New claim IDs | `JFH-CL-<date>-<n>` | sent in part 1 | not needed (new records) |

## Parts

### 0. Cover card

- Heading: "...". Line: "...".

### 1. <Role> (<Seha user>, shares sign-in with: none)

| # | Screen and action | Caption (main / small line) | Highlight |
| --- | --- | --- | --- |
| 1 | Opens <screen>, clicks Add | "Step 1: ..." / "..." | Add button |
| 2 | Searches `<identifier>` | "..." | the search field, then the row |

### 9. Closing card

- Heading: "...". Line: "...".

## Left out, and why

| Step | Why |
| --- | --- |
| Status check with the mock licence | cannot pass on dev |

## Checks before recording

- [ ] Every step passed in a dry run (no recording) for each role.
- [ ] No value on screen looks like a bug (raw codes, test URLs, mismatched codes, repeats).
- [ ] Captions say who really sent each message.
- [ ] One record carries the whole story.
