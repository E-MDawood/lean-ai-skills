import path from "node:path";

import { card, finish, loadConfig, start } from "./lib.mjs";

const [out, heading, sub = "", ms = "4000", variant = "cover"] = process.argv.slice(2);
if (!out || !heading || !["cover", "section", "closing"].includes(variant)) {
  console.error('usage: node cards.mjs <out.webm> "<heading>" ["<sub>"] [ms] [cover|section|closing]');
  process.exit(1);
}
const cfg = loadConfig();
const s = await start(cfg, path.join(path.dirname(out), "raw"));
await card(s, heading, sub, Number(ms), variant);
await finish(s, out);
