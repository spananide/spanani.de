// Walks through every card of /tiktok-wrapped/ in Safari's engine and in Edge. node tools/wrapped.mjs <dist> [export file]
// SHOTS=<folder> saves a picture of every card. The export file is only read here, nothing of it is written anywhere else.
import { chromium, webkit } from "playwright";
import { serve } from "./serve.mjs";
import zlib from "node:zlib";

const [dist, real] = process.argv.slice(2), base = await serve(dist), url = base + "tiktok-wrapped/index.html", shots = process.env.SHOTS;
let bad = 0;
const ok = (good, what, more = "") => { good || bad++; console.log(good ? "PASS" : "FAIL", what, more); };

async function open(browser, options) {
  const page = await (await browser.newContext({ locale: "de-DE", timezoneId: "Europe/Berlin", ...options })).newPage();
  page.problems = [];
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => page.problems.push(String(e)));
  page.on("console", (m) => m.type() === "error" && !m.location().url.endsWith("/favicon.svg") && page.problems.push(m.text()));
  await page.goto(url);
  return page;
}
const seen = (page) => page.evaluate(() => [...document.querySelectorAll(".st-card")].findIndex((c) => c.classList.contains("is-on")));

// Everything that sticks out of the card, or text that lies on other text.
const layout = () => {
  const deck = document.getElementById("stDeck").getBoundingClientRect(), out = [];
  const cards = [...document.querySelectorAll(".st-card:not([hidden])")];
  if (cards.length !== 1) out.push(`${cards.length} cards visible`);
  const parts = [...cards[0].querySelectorAll(".st-label, .st-big, .st-unit, .st-text, .st-note, .st-btn, .st-shot, .st-rank div, .st-bar b, .st-day span, .st-emoji span")].filter((e) => e.getClientRects().length);
  for (const el of parts) {
    const r = el.getBoundingClientRect();
    if (r.left < deck.left - 1 || r.right > deck.right + 1 || r.top < deck.top + 60 || r.bottom > deck.bottom + 1) out.push(`outside: ${el.className} "${el.textContent.slice(0, 30)}" ${[r.left - deck.left, deck.right - r.right, deck.bottom - r.bottom].map(Math.round)}`);
    if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth && !el.matches(".st-name, .st-big")) out.push(`too wide: ${el.className} "${el.textContent.slice(0, 30)}"`);
  }
  const boxes = parts.filter((e) => !e.matches(".st-rank *")).map((e) => [e.className || e.tagName, e.getBoundingClientRect()]);
  boxes.forEach(([a, r], i) => boxes.slice(i + 1).forEach(([b, q]) => { if (Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 3 && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 3) out.push(`overlap: ${a} / ${b}`); }));
  return out;
};

async function walk(page, name) {
  await page.waitForSelector("#story[open]");
  await page.keyboard.press("Space");
  const n = await page.locator(".st-card").count(), wrong = [];
  for (let i = 0; i < n; i++) {
    await page.waitForTimeout(shots ? 1500 : 1000);
    if ((await seen(page)) !== i) wrong.push(`card ${i + 1} not shown`);
    wrong.push(...(await page.evaluate(layout)).map((t) => `card ${i + 1} ${t}`));
    if (shots) await page.screenshot({ path: `${shots}/${name}-${String(i + 1).padStart(2, "0")}.png` });
    await page.keyboard.press("ArrowRight");
  }
  ok(!wrong.length, `${name}: ${n} cards`, wrong.join(" | "));
  const size = await page.locator("#stShot").evaluate((i) => `${i.naturalWidth}x${i.naturalHeight}`);
  ok(size === "1080x1920", `${name}: picture`, size);
  ok(!page.problems.length, `${name}: no errors`, page.problems.join(" | "));
  return n;
}

const SCREENS = [[393, 852, "light", true], [1280, 800, "dark", false], [320, 568, "light", true]];
const edge = await chromium.launch({ channel: "msedge" }), safari = await webkit.launch();

async function screen(engine, browser, [width, height, colorScheme, hasTouch], file) {
  const name = `${file ? "real-" : ""}${engine}-${width}`, page = await open(browser, { viewport: { width, height }, colorScheme, hasTouch });
  if (file) await page.setInputFiles("#wrFile", file);
  else {
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    ok(wide <= 0, `${name}: page fits`, wide);
    await page.waitForTimeout(1200);
    if (shots) await page.screenshot({ path: `${shots}/${name}-page.png`, fullPage: true });
    await page.click("#wrDemo");
  }
  const n = await walk(page, name);
  if (!file) ok(n === 16, `${name}: 16 cards in the example`);
  else if (await page.locator("[data-year=all]").count()) {
    await page.click("[data-year=all]");
    await walk(page, `${name}-all`);
  }
  await page.context().close();
}

async function behaviour() {
  const page = await open(edge, { viewport: { width: 393, height: 852 }, hasTouch: true });
  const zip = (name, body) => { const n = Buffer.from(name), d = zlib.deflateRawSync(body), l = Buffer.alloc(30), c = Buffer.alloc(46), e = Buffer.alloc(22); l.writeUInt32LE(0x04034b50); l.writeUInt16LE(8, 8); l.writeUInt16LE(n.length, 26); c.writeUInt32LE(0x02014b50); c.writeUInt16LE(8, 10); c.writeUInt32LE(d.length, 20); c.writeUInt16LE(n.length, 28); e.writeUInt32LE(0x06054b50); e.writeUInt16LE(1, 10); e.writeUInt32LE(46 + n.length, 12); e.writeUInt32LE(30 + n.length + d.length, 16); return Buffer.concat([l, n, d, c, n, e]); };
  for (const [name, buffer, want] of [["a.zip", zip("Watch History.txt", "x"), "als TXT"], ["a.zip", zip("a.jpg", "x"), "keine JSON-Datei"], ["a.json", Buffer.from("hallo"), "kein TikTok-Export"], ["a.json", Buffer.from('{"Your Activity":{}}'), "keine Aktivität"]]) {
    await page.setInputFiles("#wrFile", { name, mimeType: "application/octet-stream", buffer });
    const hit = await page.waitForFunction((w) => document.getElementById("wrStatus").textContent.includes(w), want, { timeout: 3000 }).then(() => true, () => false);
    ok(hit, `message: ${want}`, hit ? "" : await page.locator("#wrStatus").innerText());
}

const requests = [];
page.on("request", (r) => r.url().startsWith("blob:") || requests.push(r.url()));
await page.setInputFiles("#wrFile", { name: "x.zip", mimeType: "application/zip", buffer: zip("user_data_tiktok.json", JSON.stringify(await page.evaluate(() => window.TikTokWrapped.demo()))) });
await page.waitForSelector("#story[open]");
await page.waitForTimeout(600);
await page.touchscreen.tap(300, 500); await page.waitForTimeout(600);
ok((await seen(page)) === 1, "tap on the right goes on");
await page.touchscreen.tap(40, 500); await page.waitForTimeout(600);
ok((await seen(page)) === 0, "tap on the left goes back");
await page.waitForTimeout(7300);
ok((await seen(page)) === 1, "goes on by itself after 7 seconds");
await page.mouse.move(300, 500); await page.mouse.down(); await page.waitForTimeout(8000);
const during = await seen(page); await page.mouse.up(); await page.waitForTimeout(200);
ok(during === 1 && (await seen(page)) === 1, "holding stops the story");
await page.mouse.move(300, 500); await page.mouse.down(); await page.mouse.move(200, 500); await page.mouse.up(); await page.waitForTimeout(600);
ok((await seen(page)) === 2, "swipe goes on by one card", await seen(page));
ok(!requests.length, "no request after the file was chosen", requests.join());
ok(await page.evaluate(() => fetch("/favicon.svg").then(() => false, () => true)), "the browser refuses requests by scripts");

const two = JSON.stringify(await page.evaluate(() => { const d = window.TikTokWrapped.demo(); d["Your Activity"]["Watch History"].VideoList.push({ Date: "2025-11-30 12:00:00", Link: "x" }); return d; }));
await page.setInputFiles("#wrFile", { name: "two.json", mimeType: "application/json", buffer: Buffer.from(two) });
await page.waitForFunction(() => document.querySelector("[data-year=all]"));
for (let i = 0; i < 15; i++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(60); }
await page.waitForTimeout(600);
await page.click("[data-year=all]"); await page.waitForTimeout(600);
ok((await page.locator("#stTitle").innerText()).startsWith("Alles") && (await seen(page)) === 0, "another year starts the story again");
await page.keyboard.press("ArrowRight"); await page.waitForTimeout(600);
ok((await seen(page)) === 1, "arrow keys still work after that");
await page.keyboard.press("Escape");
ok(!(await page.locator("#story").evaluate((d) => d.open)) && (await page.locator("#wrAgain").isVisible()), "Escape closes, the story can be opened again");

}

async function reduced() {
  const calm = await open(edge, { viewport: { width: 393, height: 852 }, reducedMotion: "reduce" });
  await calm.click("#wrDemo"); await calm.waitForSelector("#story[open]"); await calm.waitForTimeout(8000);
  ok((await seen(calm)) === 0, "reduced motion: nothing moves on by itself");
}

// All at once: the waiting is what takes the time.
await Promise.all([behaviour(), reduced(), ...[["edge", edge], ["safari", safari]].flatMap(([n, b]) => SCREENS.flatMap((s) => [screen(n, b, s), ...(real ? [screen(n, b, s, real)] : [])]))]);

console.log(bad ? `${bad} FAIL` : "ALL PASS");
process.exit(bad ? 1 : 0);
