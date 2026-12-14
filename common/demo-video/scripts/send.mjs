import fs from "node:fs";

/**
 * Sends one real API request and returns what the Postman-style page needs.
 * Header values written as "$ENV_NAME" are read from the environment, so secrets never sit in a scenario file.
 */
export async function send({ url, method = "POST", headers = {}, body, timeoutMs = 60000 }) {
  const resolved = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k, typeof v === "string" && v.startsWith("$") ? process.env[v.slice(1)] ?? "" : v]),
  );
  const t0 = Date.now();
  const res = await fetch(url, {
    method,
    headers: resolved,
    body: typeof body === "string" ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await res.text();
  if (/just a moment|cf-chl|attention required/i.test(text.slice(0, 2000))) {
    throw new Error("Cloudflare or bot check on the API. Stop and tell the user; never work around it.");
  }
  return { status: res.status, seconds: (Date.now() - t0) / 1000, body: text };
}

export function saveExchange(file, request, exchange) {
  fs.writeFileSync(file, JSON.stringify({ request, exchange }, null, 2));
}

export function loadExchange(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
