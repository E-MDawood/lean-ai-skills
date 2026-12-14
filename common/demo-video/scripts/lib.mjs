import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const SKILLS = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");

async function loadChromium() {
  const candidates = [
    process.env.DEMO_PLAYWRIGHT,
    path.join(SKILLS, "seha-auth/scripts/node_modules/playwright/index.mjs"),
    path.join(SKILLS, "demo-video/scripts/node_modules/playwright/index.mjs"),
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return (await import(pathToFileURL(c).href)).chromium;
  }
  const req = createRequire(import.meta.url);
  return (await import(pathToFileURL(req.resolve("playwright")).href)).chromium;
}

// The theme comes from the lean-brand skill next to this one (brand.json and its logos); this skill does not define a look of
// its own. Without lean-brand, neutral colours and the system font are used and loadConfig warns.
const BRAND_DIR = process.env.DEMO_BRAND_DIR || path.join(SKILLS, "lean-brand");

function loadBrand() {
  const file = path.join(BRAND_DIR, "brand.json");
  if (!fs.existsSync(file)) {
    console.warn(`WARN lean-brand not found at ${BRAND_DIR}: neutral theme`);
    return { primary: "#1E3A8A", navy: "#111827", grey: "#F3F4F6", magenta: "#EF4444", logoOnDark: "", logoOnLight: "", fontUrl: "", fontStack: "'Segoe UI',Tahoma,sans-serif" };
  }
  const b = JSON.parse(fs.readFileSync(file, "utf8"));
  const logo = (rel) => (rel ? path.join(BRAND_DIR, rel) : "");
  return {
    primary: b.colors.primary,
    navy: b.colors.navy,
    grey: b.colors.grey,
    magenta: b.colors.magenta,
    logoOnDark: logo(b.logos.onDark),
    logoOnLight: logo(b.logos.onLight),
    fontUrl: b.fonts.webUrl,
    fontStack: b.fonts.stack,
  };
}

export function loadConfig(file = process.env.DEMO_CONFIG || "docs/demos/demo.config.json") {
  const cfg = JSON.parse(fs.readFileSync(file, "utf8"));
  const brand = { ...loadBrand(), ...cfg.brand };
  return {
    viewport: [1440, 900],
    locale: "ar-SA",
    dir: "rtl",
    ackButtons: [],
    fontFamily: brand.fontStack,
    ...cfg,
    brand,
  };
}

function logoDataUri(file) {
  if (!file || !fs.existsSync(file)) return "";
  return `data:image/svg+xml;base64,${fs.readFileSync(file).toString("base64")}`;
}

// The overlay over the app: navy glass captions and a magenta cursor in Lean's colours; the
// highlights (spot) stay amber, the user's choice of 13 Dec 2026, so they stand out on any screen.
const OVERLAY = ({ dir, font, brand }) => {
  const mk = () => {
    if (document.getElementById("__cap")) return;
    const s = document.createElement("style");
    s.textContent = `${brand.fontUrl ? `@import url("${brand.fontUrl}");` : ""}
#__cap{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);max-width:1100px;z-index:2147483647;background:${brand.navy}e6;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#fff;font:600 22px/1.55 ${font};padding:14px 30px;border-radius:16px;border:1px solid rgba(255,255,255,.08);direction:${dir};text-align:center;box-shadow:0 14px 36px rgba(0,0,59,.28);pointer-events:none;transition:bottom .3s,top .3s;animation:__capIn .28s ease-out}
@keyframes __capIn{from{opacity:0;transform:translate(-50%,8px)}to{opacity:1;transform:translate(-50%,0)}}
#__cap.top{bottom:auto;top:28px}
#__cap:empty{display:none}#__cap small{display:block;font-weight:400;font-size:16px;color:rgba(255,255,255,.82);margin-top:2px}
#__cur{position:fixed;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:${brand.magenta}b3;border:2px solid #fff;box-shadow:0 0 0 6px ${brand.magenta}2e,0 4px 10px rgba(0,0,59,.25);z-index:2147483647;pointer-events:none;transition:left .25s,top .25s}`;
    document.documentElement.appendChild(s);
    const c = document.createElement("div");
    c.id = "__cap";
    try {
      c.innerHTML = sessionStorage.getItem("__cap") || "";
      if (sessionStorage.getItem("__capTop") === "1") c.classList.add("top");
    } catch {
      c.innerHTML = "";
    }
    document.documentElement.appendChild(c);
    const k = document.createElement("div");
    k.id = "__cur";
    k.style.left = "-50px";
    document.documentElement.appendChild(k);
    addEventListener(
      "mousemove",
      (e) => {
        k.style.left = e.clientX + "px";
        k.style.top = e.clientY + "px";
      },
      true,
    );
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", mk);
  else mk();
};

export async function start(cfg, clipDir) {
  fs.mkdirSync(clipDir, { recursive: true });
  const chromium = await loadChromium();
  const [width, height] = cfg.viewport;
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({
    viewport: { width, height },
    recordVideo: { dir: clipDir, size: { width, height } },
    locale: cfg.locale,
  });
  await ctx.addInitScript(OVERLAY, { dir: cfg.dir, font: cfg.fontFamily, brand: cfg.brand });
  const page = await ctx.newPage();
  return { browser, ctx, page, cfg, failures: [], clipDir };
}

export const pause = (p, ms = 1200) => p.waitForTimeout(ms);

export async function overlay(s) {
  await s.page.evaluate(OVERLAY, { dir: s.cfg.dir, font: s.cfg.fontFamily, brand: s.cfg.brand });
}

export async function caption(s, main, sub = "", { top = false } = {}) {
  const html = main ? `${main}${sub ? `<small>${sub}</small>` : ""}` : "";
  await s.page
    .evaluate(
      ({ h, top }) => {
        try {
          sessionStorage.setItem("__cap", h);
          sessionStorage.setItem("__capTop", top ? "1" : "0");
        } catch {
          /* storage may be blocked on about:blank */
        }
        const c = document.getElementById("__cap");
        if (c) {
          c.innerHTML = h;
          c.classList.toggle("top", top);
        }
      },
      { h: html, top },
    )
    .catch(() => {});
}

// Title cards in Lean's template: "cover" (brand blue, white logo, title at the bottom on the start side, as the template's
// first slide), "section" (white, colour logo, blue title, as its second slide) and "closing" (brand blue, centred, as its
// "Thank you" slide). The brand line sits above the title; nothing else from the app is on a card.
export async function card(s, heading, sub = "", ms = 4000, variant = "cover") {
  const { cfg, page } = s;
  const b = cfg.brand;
  const esc = (t) => String(t).replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  const dark = variant !== "section";
  const logo = logoDataUri(dark ? b.logoOnDark : b.logoOnLight);
  const bg = dark ? b.primary : "#FFFFFF";
  const ink = dark ? "#FFFFFF" : b.primary;
  const subInk = dark ? "rgba(255,255,255,.88)" : b.navy;
  const line = cfg.brandLine
    ? `<div style="font-size:24px;font-weight:600;color:${subInk};margin-bottom:10px">${esc(cfg.brandLine)}</div>`
    : "";
  const title = `<div style="font-size:${variant === "closing" ? 76 : 64}px;font-weight:800;line-height:1.25;color:${ink}">${esc(heading)}</div>`;
  const subLine = sub ? `<div style="font-size:28px;font-weight:600;margin-top:14px;line-height:1.5;color:${subInk}">${esc(sub)}</div>` : "";
  const body =
    variant === "closing"
      ? `<div style="height:100%;display:grid;place-items:center;text-align:center"><div>${title}${subLine}</div></div>
         ${logo ? `<img src="${logo}" style="position:absolute;bottom:56px;left:50%;transform:translateX(-50%);height:96px">` : ""}`
      : `${logo ? `<img src="${logo}" style="position:absolute;top:56px;inset-inline-end:72px;height:120px">` : ""}
         <div style="position:absolute;inset-inline-start:96px;bottom:120px;max-width:1080px;text-align:start">${line}${title}${subLine}</div>
         <div style="position:absolute;inset-inline-start:96px;bottom:96px;width:96px;height:6px;border-radius:3px;background:${dark ? "#FFFFFF" : b.primary}"></div>`;
  await page.setContent(
    `<html dir="${cfg.dir}"><head>${b.fontUrl ? `<link rel="stylesheet" href="${b.fontUrl}">` : ""}</head><body style="margin:0;height:100vh;position:relative;overflow:hidden;background:${cfg.cardBackground || bg};font-family:${cfg.fontFamily}">${body}</body></html>`,
    { waitUntil: "networkidle" },
  );
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await pause(page, ms);
}

export async function openApp(s, tokenFile, route = "/") {
  const { cfg, page } = s;
  const token = fs.readFileSync(tokenFile, "utf8").trim();
  const url = cfg.loginUrl.replace("{appUrl}", cfg.appUrl).replace("{token}", encodeURIComponent(token));
  await page.goto(url, { waitUntil: "networkidle", timeout: 90000 });
  await checkBlocked(s);
  if (route === "/") await pause(page, 1500);
  else await go(s, route);
}

export async function go(s, route) {
  await caption(s, "");
  await s.page.goto(s.cfg.appUrl + route, { waitUntil: "networkidle", timeout: 90000 });
  await checkBlocked(s);
  await pause(s.page, 1500);
}

export async function checkBlocked(s) {
  const title = await s.page.title().catch(() => "");
  const body = await s.page.locator("body").innerText().catch(() => "");
  if (/just a moment|attention required|cloudflare/i.test(title + " " + body.slice(0, 400))) {
    throw new BlockedError("The site shows a Cloudflare or bot check. Stop and tell the user; never work around it.");
  }
}

export class BlockedError extends Error {}

async function moveTo(p, loc) {
  await loc.scrollIntoViewIfNeeded().catch(() => {});
  const b = await loc.boundingBox();
  if (b) {
    await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 });
    await pause(p, 350);
  }
}

export async function ack(s) {
  for (const name of s.cfg.ackButtons) {
    const ok = s.page.getByRole("button", { name, exact: true });
    if (await ok.isVisible().catch(() => false)) {
      await pause(s.page, 1200);
      await moveTo(s.page, ok);
      await ok.click();
      await pause(s.page, 900);
    }
  }
}

export async function click(s, loc, wait = 1300) {
  await moveTo(s.page, loc);
  await loc.click();
  await pause(s.page, wait);
  await ack(s);
}

export async function type(s, loc, text) {
  await click(s, loc, 300);
  await loc.fill("");
  await loc.pressSequentially(text, { delay: 60 });
  await pause(s.page, 600);
}

export async function spot(s, loc, label, ms = 2600) {
  const p = s.page;
  await loc.scrollIntoViewIfNeeded().catch(() => {});
  const b = await loc.boundingBox();
  if (!b) throw new Error(`spot target not visible: ${label}`);
  const [, vh] = s.cfg.viewport;
  const coversCaption = b.y + b.height > vh - 140;
  if (coversCaption) {
    await p.evaluate(() => document.getElementById("__cap")?.classList.add("top"));
  }
  await p.evaluate(
    ({ b, label, font, dir }) => {
      const d = document.createElement("div");
      d.className = "__spot";
      d.style.cssText = `position:fixed;left:${b.x - 6}px;top:${b.y - 6}px;width:${b.width + 12}px;height:${b.height + 12}px;border:3px solid #f59e0b;border-radius:10px;box-shadow:0 0 0 9999px rgba(0,0,0,.18);z-index:2147483646;pointer-events:none`;
      const t = document.createElement("div");
      t.className = "__spot";
      t.textContent = label;
      const above = b.y > 60;
      t.style.cssText = `position:fixed;left:${Math.max(8, b.x)}px;top:${above ? b.y - 44 : b.y + b.height + 12}px;background:#f59e0b;color:#111;font:700 17px ${font};padding:5px 12px;border-radius:8px;direction:${dir};z-index:2147483647;pointer-events:none;white-space:nowrap`;
      document.documentElement.append(d, t);
    },
    { b, label, font: s.cfg.fontFamily, dir: s.cfg.dir },
  );
  await pause(p, ms);
  await p.evaluate(() => {
    document.querySelectorAll(".__spot").forEach((e) => e.remove());
  });
  if (coversCaption) {
    await p.evaluate(() => {
      const c = document.getElementById("__cap");
      let pinned = false;
      try {
        pinned = sessionStorage.getItem("__capTop") === "1";
      } catch {
        pinned = false;
      }
      if (c && !pinned) c.classList.remove("top");
    });
  }
}

export async function search(s, loc, value, label) {
  await type(s, loc, value);
  await pause(s.page, 1500);
  await spot(s, loc, label, 2200);
}

export async function step(s, name, fn) {
  try {
    await fn();
    console.log("OK", name);
  } catch (e) {
    if (e instanceof BlockedError) throw e;
    const msg = String(e).split("\n")[0].slice(0, 200);
    s.failures.push({ name, msg });
    console.log("FAIL", name, msg);
    await s.page
      .screenshot({ path: path.join(s.clipDir, `fail-${name.replace(/\W+/g, "_")}.png`) })
      .catch(() => {});
    await s.page.keyboard.press("Escape").catch(() => {});
  }
}

export async function finish(s, outFile) {
  await caption(s, "");
  await pause(s.page, 800);
  const v = s.page.video();
  await s.ctx.close();
  await s.browser.close();
  const src = await v.path();
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.renameSync(src, outFile);
  console.log("CLIP", outFile);
  if (s.failures.length) {
    console.log("FAILED_STEPS", JSON.stringify(s.failures));
    process.exitCode = 2;
  }
}
