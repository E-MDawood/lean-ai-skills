// Copy to docs/demos/<demo>/parts/<NN>-<role>.mjs and replace the steps.
// Run: node docs/demos/<demo>/parts/<NN>-<role>.mjs <token file> temp/demos/<demo>/clips/<NN>-<role>.webm
import { card, caption, click, finish, go, loadConfig, openApp, pause, search, spot, start, step, type } from "../../../../.claude/skills/demo-video/scripts/lib.mjs";

const [tokenFile, out] = process.argv.slice(2);
const cfg = loadConfig();
const s = await start(cfg, "temp/demos/raw");
const p = s.page;
const dialog = () => p.getByRole("dialog").last();

await card(s, "Role name", "What this role does in the story, in one line", 4000, "section");
await openApp(s, tokenFile, "/some-route");

await step(s, "create", async () => {
  await caption(s, "Step 1: what the viewer is about to see", "Why it matters, in plain words");
  await click(s, p.getByRole("button", { name: "Add", exact: true }));
  await type(s, dialog().locator("input[name=name]"), "Realistic value");
  await click(s, dialog().getByRole("button", { name: "Save", exact: true }), 2000);
});

await step(s, "find", async () => {
  await go(s, "/some-route");
  await caption(s, "Step 2: the new record in the list");
  await search(s, p.locator("input[name=search]"), "Realistic value", "Search by name");
  await spot(s, p.locator("tbody tr").first(), "The new record");
  await pause(p, 1500);
});

await finish(s, out);
