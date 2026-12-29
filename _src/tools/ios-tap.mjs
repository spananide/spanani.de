// Safari engine: tap through E and F like a visitor, small and large iPhone, then desktop
import { webkit, devices } from "playwright";
const b = await webkit.launch(); const jobs = [];
for (const p of ["e", "f"]) for (const d of ["iPhone SE (3rd gen)", "iPhone 15 Pro Max", "desktop"]) jobs.push((async () => {
  const c = await b.newContext(d === "desktop" ? { viewport: { width: 1440, height: 860 } } : { ...devices[d] });
  const page = await c.newPage(), errs = [], n = d.replace(/\W/g, "").slice(0, 9) + "-" + p; page.on("pageerror", e => errs.push(e.message));
  await page.goto(`http://127.0.0.1:8931/${p}.html`); await page.waitForTimeout(2200);
  await page.screenshot({ path: `${process.env.SHOTS ?? "."}/ios2-${n}-top.png` });
  const hit = async l => d === "desktop" ? l.click() : l.tap();
  if (p === "e") for (const i of [1, 2, 3]) { await hit(page.locator("summary").nth(i)); await page.waitForTimeout(250); }
  const r = {};
  if (p === "e") await hit(page.locator("summary").nth(1));
  await hit(page.locator(".dm-flag-opt").first()); r.flag = (await page.locator(".dm-flags-feedback").first().textContent()).slice(0, 12);
  if (p === "e") await hit(page.locator("summary").nth(3));
  await hit(page.locator(".dm-bot-btn", { hasText: "Mod" }).first()); await page.waitForTimeout(800); r.bot = await page.locator(".dm-chat-msg").count();
  await page.locator("#anfrage select").first().selectOption({ index: 2 }); await page.locator("#anfrage textarea").first().fill("einen Mod für unseren Server, der nachts leuchtet");
  await page.locator("#anfrage").scrollIntoViewIfNeeded(); await page.evaluate(() => document.querySelector("#anfrage").scrollIntoView()); await page.waitForTimeout(300);
  await page.screenshot({ path: `${process.env.SHOTS ?? "."}/ios2-${n}-end.png` });
  r.scroll = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  console.log(!errs.length && r.scroll <= 0 && r.bot === 3 && r.flag ? "PASS" : "FAIL", d, p, JSON.stringify(r), errs.join(" | ")); await c.close();
})().catch(e => console.log("FAIL", d, p, e.message.slice(0, 300))));
await Promise.all(jobs); await b.close();
