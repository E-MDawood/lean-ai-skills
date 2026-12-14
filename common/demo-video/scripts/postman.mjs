import { caption, overlay, pause } from "./lib.mjs";

const esc = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

function pretty(body) {
  if (typeof body !== "string") return JSON.stringify(body, null, 2);
  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
}

function render(body, marks = []) {
  return pretty(body)
    .split("\n")
    .map((line, i) => {
      const hit = marks.some((m) => m && line.includes(m));
      const html = esc(line)
        .replace(/"([^"]+)"(\s*:)/, '<span class="k">"$1"</span>$2')
        .replace(/:\s*"([^"]*)"/, ': <span class="s">"$1"</span>');
      return `<div class="ln${hit ? " hit" : ""}"><span class="no">${i + 1}</span><span class="tx">${html}</span></div>`;
    })
    .join("");
}

/**
 * Shows a real API exchange on a Postman-style page: the request with its key lines highlighted,
 * the Send click, then the real response. `exchange` must come from a request that was really sent
 * (status, seconds, body); this page only displays it.
 */
export async function postman(s, opts) {
  const { collection = "API", title, sender, method = "POST", url, headers = [], highlightHeaders = [], request, reqMarks = [], exchange, respMarks = [], explain, explainResponse, during } = opts;
  const p = s.page;
  const hdrs = headers
    .map(([k, v]) => `<span class="${highlightHeaders.includes(k) ? "hl" : ""}">${esc(k)}: ${esc(v)}</span>`)
    .join("");
  await p.setContent(`<html dir="ltr"><head><style>
  *{box-sizing:border-box}body{margin:0;font-family:Inter,'Segoe UI',Arial,sans-serif;background:#f6f6f6;color:#212121;font-size:14px}
  .bar{height:46px;background:#fff;border-bottom:1px solid #e6e6e6;display:flex;align-items:center;padding:0 16px;gap:12px}
  .logo{width:26px;height:26px;border-radius:50%;background:#ff6c37;color:#fff;display:grid;place-items:center;font-weight:800}
  .tab{background:#fff;border:1px solid #e6e6e6;border-bottom:none;padding:8px 14px;border-radius:6px 6px 0 0;margin:10px 16px 0;display:inline-block;font-weight:600}
  .tab b{color:#a76600;margin-right:6px}.who{margin-left:14px;color:#6b6b6b;font-weight:500}
  .main{background:#fff;margin:0 16px;border:1px solid #e6e6e6;padding:14px}
  .url{display:flex;gap:8px}.method{border:1px solid #e6e6e6;padding:9px 12px;font-weight:700;color:#a76600;border-radius:4px}
  .addr{flex:1;border:1px solid #e6e6e6;padding:9px 12px;border-radius:4px;font-family:Menlo,monospace;font-size:13px}
  .send{background:#097bed;color:#fff;border:none;padding:0 26px;border-radius:4px;font-weight:700;font-size:15px}
  .send.go{background:#0565c7;box-shadow:0 0 0 4px rgba(9,123,237,.25)}
  .subtabs{display:flex;gap:18px;margin:12px 0 6px;color:#6b6b6b;font-weight:600}.subtabs .on{color:#212121;border-bottom:2px solid #ff6c37;padding-bottom:4px}
  .hdrs{font-family:Menlo,monospace;font-size:12.5px;color:#444;margin-bottom:6px}.hdrs span{display:inline-block;background:#f3f3f3;border-radius:4px;padding:3px 8px;margin:2px 6px 2px 0}
  .hdrs .hl{background:#fff3cd;outline:2px solid #f59e0b}
  .code{height:250px;overflow:hidden;border:1px solid #eee;border-radius:4px;font-family:Menlo,monospace;font-size:12.5px;line-height:19px;background:#fbfbfb;position:relative}
  .code .inner{position:absolute;left:0;right:0;transition:top .8s ease}
  .ln{display:flex;white-space:pre}.no{width:42px;text-align:right;padding-right:10px;color:#aaa;flex:none}.k{color:#a31515}.s{color:#0451a5}
  .ln.hit{background:#fff3cd;outline:2px solid #f59e0b;outline-offset:-2px}
  .resp{margin:10px 16px;background:#fff;border:1px solid #e6e6e6;padding:10px 14px}
  .rh{display:flex;justify-content:space-between;color:#6b6b6b;font-weight:600}.st{color:#007f31;font-weight:700}.st.bad{color:#b42318}
  .wait{color:#6b6b6b;padding:30px;text-align:center}
  </style></head><body>
  <div class="bar"><div class="logo">P</div><b>Postman</b><span style="color:#6b6b6b">${esc(collection)}</span></div>
  <div class="tab"><b>${esc(method)}</b>${esc(title)}${sender ? `<span class="who">· <bdi>${esc(sender)}</bdi></span>` : ""}</div>
  <div class="main">
   <div class="url"><span class="method">${esc(method)}</span><span class="addr">${esc(url)}</span><button class="send" id="send">Send</button></div>
   <div class="subtabs"><span>Params</span><span>Headers (${headers.length})</span><span class="on">Body</span><span>Tests</span></div>
   <div class="hdrs">${hdrs}</div>
   <div class="code" id="req"><div class="inner" id="reqi">${render(request, reqMarks)}</div></div>
  </div>
  <div class="resp"><div class="rh"><span>Response · Body</span><span id="meta"></span></div><div class="code" id="res" style="height:210px"><div class="inner" id="resi"><div class="wait">Click Send to get a response</div></div></div></div>
  </body></html>`);
  await overlay(s);
  const center = (box, inner) =>
    p.evaluate(
      ({ box, inner }) => {
        const b = document.getElementById(box);
        const i = document.getElementById(inner);
        const h = i.querySelector(".hit");
        if (!h) return;
        i.style.top = -Math.max(0, h.offsetTop - b.clientHeight / 2 + 10) + "px";
      },
      { box, inner },
    );
  await caption(s, explain[0], explain[1] || "");
  await pause(p, 1800);
  await center("req", "reqi");
  await pause(p, 3200);
  const btn = await p.locator("#send").boundingBox();
  await p.mouse.move(btn.x + btn.width / 2, btn.y + btn.height / 2, { steps: 12 });
  await pause(p, 500);
  await p.evaluate(() => {
    const b = document.getElementById("send");
    b.classList.add("go");
    b.textContent = "Sending…";
  });
  if (during) await caption(s, during[0], during[1] || "");
  await pause(p, Math.min(exchange.seconds * 1000, during ? 5000 : 3000));
  const ok = exchange.status >= 200 && exchange.status < 300;
  await p.evaluate(
    ({ html, meta }) => {
      const b = document.getElementById("send");
      b.classList.remove("go");
      b.textContent = "Send";
      document.getElementById("resi").innerHTML = html;
      document.getElementById("meta").innerHTML = meta;
    },
    {
      html: render(exchange.body || "{}", respMarks),
      meta: `<span class="st${ok ? "" : " bad"}">${exchange.status}${exchange.status === 200 ? " OK" : ""}</span> · ${exchange.seconds.toFixed(1)} s`,
    },
  );
  await caption(s, explainResponse[0], explainResponse[1] || "");
  await pause(p, 900);
  await center("res", "resi");
  await pause(p, 3800);
}
