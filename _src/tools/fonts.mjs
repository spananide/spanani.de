// The poster must fit however the fonts arrive (late, blocked, from the second source, never), without site.js,
// and when the browser reports wrong text widths, as an iPhone did on 2026-12-26. Safari engine, iPhone.
// Needs the repo folder served on :8931 and playwright. SHOTS=<dir> node fonts.mjs
import { webkit, devices } from "playwright";
const B = "http://127.0.0.1:8931/", b = await webkit.launch(), wait = ms => new Promise(r => setTimeout(r, ms)); let bad = 0;
const own = /assets\/site\/fonts\//, google = /fonts\.gstatic\.com/, gcss = /fonts\.googleapis\.com/;
const CASES = {
  "everything fast": [], "own fonts late": [[own, 1800]], "own fonts very late": [[own, 4000], [google, -1]], "own blocked": [[own, -1]],
  "own blocked, google late": [[own, -1], [google, 1800]], "own blocked, google css late": [[own, -1], [gcss, 1500], [google, 900]], "own blocked slowly, google later": [[own, -1, 600], [google, 2600]], "no font at all": [[own, -1], [google, -1]],
  "site.js blocked": [[/site\.js/, -1]], "wrong text widths": "lie"
};
await Promise.all(Object.entries(CASES).flatMap(([name, rules]) => ["dist-preview/index.html", "dist-preview/de/projekte/index.html"].map(async url => {
  const c = await b.newContext({ ...devices["iPhone 15 Pro"], locale: "de-DE", colorScheme: "dark" }), p = await c.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message));
  await c.addInitScript(() => { window.__rect = Element.prototype.getBoundingClientRect; });
  if (rules === "lie") await c.addInitScript(() => { Element.prototype.getBoundingClientRect = function () { const q = window.__rect.call(this); return this.matches("[data-hero-line]") ? new DOMRect(q.x, q.y, 1531, q.height) : q; }; });
  else for (const [re, ms, before = 0] of rules) await c.route(re, async r => { await wait(ms < 0 ? before : ms); ms < 0 ? r.abort() : r.continue(); });
  await p.goto(B + url, { waitUntil: "commit" }); await wait(7000);
  const f = p.frames().at(-1), r = await f.evaluate(() => { const rect = e => window.__rect.call(e), box = rect(document.querySelector("#poster-fit")); return { box: Math.round(box.width), lines: [...document.querySelectorAll("[data-hero-line]")].map(e => Math.round(rect(e).width)), size: [...document.querySelectorAll("[data-hero-line]")].map(e => Math.round(parseFloat(getComputedStyle(e).fontSize)) + "/" + getComputedStyle(e).fontVariationSettings.replace(/[^\d.]/g, "").slice(0, 5)), seen: getComputedStyle(document.querySelector("#poster-h1")).visibility, fields: [...document.querySelectorAll("#anfrage select, #anfrage input:not([name=website])")].map(e => e.scrollWidth - e.clientWidth), over: document.documentElement.scrollWidth - innerWidth }; });
  const ok = r.lines.every(w => w > r.box * 0.9 && w <= r.box + 2) && r.seen === "visible" && r.fields.every(x => x <= 1) && r.over <= 0 && !errs.length; if (!ok) bad++;
  console.log(ok ? "PASS" : "FAIL", name.padEnd(34), url.includes("projekte") ? "projects" : "home    ", JSON.stringify(r), errs.join(" | "));
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/font-${name.replace(/\W+/g, "-")}-${url.includes("projekte") ? "p" : "h"}.png` }); await c.close();
})));
await b.close(); console.log(bad ? bad + " FAIL" : "ALL PASS"); process.exit(bad ? 1 : 0);
