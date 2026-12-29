// The request form against the real worker code, with Turnstile and Discord faked. Nothing leaves this PC.
// DIST=<abs path> WORKER=<file url of contact-api/src/index.js> SHOTS=<dir> node send.mjs (needs playwright)
import fs from "node:fs"; import path from "node:path"; import { webkit, devices } from "playwright";
const worker = (await import(process.env.WORKER)).default, D = process.env.DIST, posts = [];
let human = true, discordUp = true;
const env = { TURNSTILE_SECRET: "x", DISCORD_WEBHOOK: "https://discord.com/api/webhooks/fake" };
globalThis.fetch = async (u, o) => String(u.url ?? u).includes("siteverify") ? Response.json({ success: human, hostname: "spanani.de" }) : (posts.push(JSON.parse(o.body)), new Response(null, { status: discordUp ? 204 : 500 }));
const b = await webkit.launch(); let bad = 0; const say = (ok, ...a) => { ok || bad++; console.log(ok ? "PASS" : "FAIL", ...a); };
async function run(name, { token = "tok", delay = 600, fill = true, bot = false, click = 1 } = {}) {
  const c = await b.newContext({ ...devices["iPhone 15 Pro"], locale: "de-DE" }), p = await c.newPage(), errs = [], third = []; p.on("pageerror", e => errs.push(e.message)); p.setDefaultTimeout(8000);
  await c.route("**/*", async r => {
    const u = new URL(r.request().url());
    if (u.host === "challenges.cloudflare.com") { third.push(u.host); return r.fulfill({ contentType: "text/javascript", body: `window.turnstile={render(e,o){this.o=o;this.t="";setTimeout(()=>{this.t=${JSON.stringify(token)};this.t&&o.callback(this.t)},${delay});return "w"},getResponse(){return this.t},reset(){this.t=""}}` }); }
    if (u.host.startsWith("contact-api")) { const q = r.request(), res = await worker.fetch(new Request(q.url(), { method: q.method(), headers: { ...q.headers(), origin: "https://spanani.de", "cf-connecting-ip": "192.0.2.1" }, body: q.method() === "POST" ? q.postData() : undefined }), env, {}); return r.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: await res.text() }); }
    let f = path.join(D, u.pathname); if (f.endsWith(path.sep)) f += "index.html"; let body; try { body = fs.readFileSync(f); } catch { return r.fulfill({ status: 404, body: "" }); }
    if (f.endsWith(".html")) body = String(body).replace(/"siteKey":"[^"]*"/, '"siteKey":"test"');
    r.fulfill({ contentType: { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" }[path.extname(f)], body });
  });
  await p.goto("https://spanani.de/de/kontakt/"); await p.waitForTimeout(700); const early = third.length, before = posts.length, q = p.locator("#anfrage");
  if (fill) { await q.locator("textarea").first().fill("Ein Bot für unseren Server @everyone, der Tickets sortiert"); await q.locator('input:not([name="website"])').first().fill("beispielname"); }
  if (bot) await p.evaluate(() => { document.querySelector('[name="website"]').value = "spam"; });
  for (let i = 0; i < click; i++) await q.getByRole("button", { name: /Abschicken|Wird/ }).tap({ force: true });
  await p.waitForTimeout(token ? 1800 : 10800); const text = await q.innerText(); await p.screenshot({ path: `${process.env.SHOTS}/send-${name}.png` }); const kept = await q.locator("textarea").first().inputValue().catch(() => null);
  await c.close(); return { text, sent: posts.length - before, last: posts.at(-1), early, errs, kept };
}
let r = await run("ok"); say(/Angekommen.*beispielname/.test(r.text) && r.sent === 1 && !r.early && !r.errs.length, "sends once, thanks, no third party before typing", r.errs.join()); console.log("     Discord gets:", JSON.stringify(r.last).slice(0, 420));
r = await run("double", { click: 2 }); say(r.sent === 1, "double tap sends once:", r.sent);
r = await run("empty", { fill: false }); say(/worum es geht/.test(r.text) && !r.sent, "empty form asks for the idea");
r = await run("bot", { bot: true }); say(!r.sent, "honeypot drops spam");
human = false; r = await run("nothuman"); say(/nicht geklappt/.test(r.text) && !r.sent && /Ticket/.test(r.kept), "refused by Turnstile: message, text kept"); human = true;
discordUp = false; r = await run("down"); say(/nicht geklappt/.test(r.text) && /Ticket/.test(r.kept), "Discord down: message, text kept"); discordUp = true;
r = await run("notoken", { token: "" }); say(/nicht geklappt/.test(r.text) && !r.sent, "no token after 10 s: message, nothing sent");
await b.close(); console.log(bad ? bad + " FAIL" : "ALL PASS"); process.exit(bad ? 1 : 0);
