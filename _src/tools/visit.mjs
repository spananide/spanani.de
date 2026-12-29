// Walks through the built site like a visitor: Safari engine and Edge, small and large phone, desktop.
// usage: node site/build.mjs, then DIST=<abs path of dist> SHOTS=<dir> node visit.mjs   (copy it into a folder that has playwright)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { webkit, chromium, devices } from "playwright";
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = http.createServer((q, r) => {
  let f = path.join(process.env.DIST, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (f.endsWith(path.sep)) f += "index.html";
  fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(f)] ?? "text/plain" }); r.end(b); });
}).listen(0, "127.0.0.1");
await new Promise(x => server.on("listening", x));
const BASE = `http://127.0.0.1:${server.address().port}`, OUT = process.env.SHOTS ?? ".";
const PAGES = ["/", "/de/", "/projects/", "/de/projekte/", "/services/", "/de/leistungen/", "/contact/", "/de/kontakt/", "/impressum/", "/datenschutz/", "/404.html"];
const VIEWS = { se: { ...devices["iPhone SE (3rd gen)"], colorScheme: "dark" }, pro: { ...devices["iPhone 15 Pro"], colorScheme: "light" }, tiny: { ...devices["iPhone SE (3rd gen)"], viewport: { width: 360, height: 640 }, colorScheme: "light" }, pc: { viewport: { width: 1440, height: 860 }, colorScheme: "light" } };
let bad = 0;
const say = (ok, ...a) => { if (!ok) bad++; if (!ok || process.env.ALL) console.log(ok ? "PASS" : "FAIL", ...a); };
const slug = p => p.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home";
let free = 10; const queue = []; // at most 10 pages at once, so the measurements stay honest
const slot = () => free > 0 ? (free--, Promise.resolve()) : new Promise(x => queue.push(x)), done = () => queue.length ? queue.shift()() : free++;
async function open(b, view, path, extra = {}) {
  await slot();
  const c = await b.newContext({ ...VIEWS[view], locale: "en-US", ...extra }), p = await c.newPage(), errs = [];
  p.on("pageerror", e => errs.push(e.message)); p.on("console", m => m.type() === "error" && !/favicon/.test(m.location().url) && errs.push(m.text()));
  p.on("requestfailed", r => errs.push("failed " + r.url())); p.on("response", r => r.status() >= 400 && !r.url().endsWith("favicon.svg") && errs.push(r.status() + " " + r.url()));
  p.on("request", r => { const h = new URL(r.url()).host; if (h && h !== new URL(BASE).host && h !== "challenges.cloudflare.com" && !r.url().startsWith("data:")) errs.push("third party " + h); });
  // The spam protection may load only after a visitor has gone into a field of the form (that is what /datenschutz says).
  await p.addInitScript(() => addEventListener("focusin", e => { if (e.target.closest("#anfrage") && e.target.matches("select, input, textarea")) window.__inForm = true; }, true));
  await p.route("https://challenges.cloudflare.com/**", async q => { if (!(await p.evaluate(() => window.__inForm).catch(() => true))) errs.push("spam protection loaded before the form was used"); q.fulfill({ contentType: "text/javascript", body: "" }); });
  await p.goto(BASE + path); await p.waitForTimeout(1900); p.setDefaultTimeout(6000); return { c, p, errs: () => errs.filter(e => !/favicon/.test(e)) };
}
const wide = p => p.evaluate(() => { const w = document.documentElement.clientWidth; return { over: document.documentElement.scrollWidth - w, who: [...new Set([...document.querySelectorAll("body *")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 1 && r.right > w + 1 && getComputedStyle(e).visibility !== "hidden" && !/hp|skip|sr/.test(e.className); }).map(e => e.className || e.tagName))].slice(0, 5) }; });
const small = p => p.evaluate(() => [...document.querySelectorAll("a,button,select,summary,input[type=range]")].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height < 43 && !e.closest("p,li,address,.prose,.services-run,.rq-sentence,.dm-credit") && getComputedStyle(e).position !== "absolute"; }).map(e => (e.className || e.tagName) + ":" + Math.round(e.getBoundingClientRect().height)).slice(0, 6));
async function layout(name, b, view) {
  await Promise.all(PAGES.map(async path => {
    const { c, p, errs } = await open(b, view, path), o = await wide(p), s = view === "pc" ? [] : await small(p), e = errs();
    say(!e.length && o.over <= 0 && !o.who.length && !s.length, name, view, path, JSON.stringify(o), "small:", s.join(" "), e.join(" | "));
    await p.screenshot({ path: `${OUT}/v-${name}-${view}-${slug(path)}.png` }); (await c.close(), done());
  }));
}
async function play(name, b, view) {
  const { c, p, errs } = await open(b, view, "/de/"), hit = l => view === "pc" ? l.click() : l.tap(), r = {};
  const band = async id => { const d = p.locator(`#p-${id}`); if (!(await d.evaluate(e => e.open))) await hit(d.locator("summary")); await p.waitForTimeout(300); return d; };
  const meta = await band("meta"); r.metaTop = await p.evaluate(() => document.documentElement.scrollHeight);
  await hit(meta.getByRole("button", { name: "Japan" })); r.meta = await meta.getByText(/Richtig!/).count(); await p.waitForTimeout(350); await p.screenshot({ path: `${OUT}/v-${name}-${view}-play-meta.png` });
  r.jump = (await p.evaluate(() => document.documentElement.scrollHeight)) - r.metaTop; await hit(meta.getByRole("button", { name: "Weiter" })); await p.waitForTimeout(400); r.next = await meta.locator("img").first().evaluate(i => i.naturalWidth > 0 && !i.src.includes("jp.webp"));
  const flags = await band("flags"); await hit(flags.locator("button").first()); r.flags = await flags.getByText(/Richtig!|Falsch/).count();
  const bot = await band("bot"); await hit(bot.getByRole("button", { name: "Mod" })); await p.waitForTimeout(900); await hit(bot.getByText("Projekt anfragen")); await p.waitForTimeout(500);
  const sel = p.locator("#anfrage select").first(); r.pre = await sel.evaluate(s => s.options[s.selectedIndex].text);
  await p.locator("#anfrage textarea").first().fill("eine Mod <b>für</b> unseren Server, die nachts leuchtet und Schafe zählt"); await p.locator("#anfrage input:not([type=hidden])").first().fill("beispielname");
  r.html = await p.locator("#anfrage b").count(); r.mailto = await p.locator('#anfrage a[href^="mailto:"], #anfrage button').count(); await p.evaluate(() => document.querySelector("#anfrage").scrollIntoView()); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/v-${name}-${view}-request.png` });
  const o = await wide(p), e = errs();
  say(r.meta === 1 && Math.abs(r.jump) < 40 && r.next && r.flags === 1 && /Minecraft/.test(r.pre) && !r.html && o.over <= 0 && !e.length, name, view, "play", JSON.stringify(r), JSON.stringify(o), e.join(" | ")); (await c.close(), done());
}
async function links(name, b) {
  const lang = async (locale, path) => { const { c, p } = await open(b, "pro", path, { locale }); const u = new URL(p.url()).pathname; return { c, p, u }; };
  let x = await lang("de-DE", "/"); say(x.u === "/de/", name, "german browser lands on", x.u);
  await x.p.locator('header a[hreflang="en"], a[hreflang="en"]').first().tap(); await x.p.waitForTimeout(700); say(new URL(x.p.url()).pathname === "/", name, "switch to English stays:", x.p.url()); await x.p.goto(BASE + "/"); await x.p.waitForTimeout(500); say(new URL(x.p.url()).pathname === "/", name, "choice is remembered:", x.p.url()); (await x.c.close(), done());
  x = await lang("en-US", "/"); say(x.u === "/", name, "english browser lands on", x.u); (await x.c.close(), done());
  x = await lang("de-DE", "/de/leistungen/"); await x.p.locator("#discord-bots").getByText("Bot anfragen").tap(); await x.p.waitForTimeout(500); const k = await x.p.locator("#anfrage select").first().evaluate(s => s.options[s.selectedIndex].text); say(/Discord-Bot/.test(k), name, "service preselects:", k); (await x.c.close(), done());
  x = await lang("de-DE", "/de/projekte/#p-rust"); say(await x.p.locator("#p-rust").evaluate(e => e.open), name, "hash opens band"); (await x.c.close(), done());
}
const [w, e] = await Promise.all([webkit.launch(), chromium.launch({ channel: "msedge" })]);
await Promise.all([...["se", "pro", "tiny", "pc"].map(v => layout("safari", w, v)), layout("edge", e, "pro"), layout("edge", e, "pc"), play("safari", w, "se"), play("safari", w, "pro"), play("safari", w, "pc"), play("edge", e, "pc"), links("safari", w)].map(p => p.catch(x => say(false, x.message.slice(0, 400)))));
await Promise.all([w.close(), e.close()]);
console.log(bad ? `${bad} FAIL` : "ALL PASS"); process.exit(bad ? 1 : 0);
