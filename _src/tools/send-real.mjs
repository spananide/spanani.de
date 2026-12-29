// One real request through the deployed worker: page from dist shown as https://spanani.de, real Turnstile, real Discord channel.
// Posts a message marked as a test. DIST=<abs path> SHOTS=<dir> node send-real.mjs [webkit|msedge]
import fs from "node:fs"; import path from "node:path"; import { webkit, chromium, devices } from "playwright";
const D = process.env.DIST, E = process.argv[2] || "webkit", b = E === "webkit" ? await webkit.launch() : await chromium.launch({ channel: "msedge" });
const c = await b.newContext({ ...(E === "webkit" ? devices["iPhone 15 Pro"] : {}), locale: "de-DE" }), p = await c.newPage(), log = [];
p.on("response", r => { if (r.url().startsWith("https://contact-api")) log.push(r.request().method() + " " + r.status()); });
await c.route("https://spanani.de/**", r => { let f = path.join(D, new URL(r.request().url()).pathname); if (f.endsWith(path.sep)) f += "index.html"; try { r.fulfill({ contentType: { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" }[path.extname(f)], body: fs.readFileSync(f) }); } catch { r.fulfill({ status: 404, body: "" }); } });
await p.goto("https://spanani.de/de/kontakt/"); const q = p.locator("#anfrage");
await q.locator("textarea").first().fill("Testanfrage von Klaus, bitte ignorieren"); await q.locator('input:not([name="website"])').first().fill("Test (" + E + ")"); await p.waitForTimeout(6000);
await q.getByRole("button", { name: /Abschicken/ }).click(); await p.waitForTimeout(11500);
const text = await q.innerText(); console.log(E, /Angekommen/.test(text) ? "PASS arrived" : "NOT SENT", log.join(", "), "|", text.replace(/\s+/g, " ").slice(-160)); await p.screenshot({ path: `${process.env.SHOTS}/real-${E}.png` }); await b.close();
