// node ios.mjs <tag> : every draft in the Safari engine as an iPhone, inside the switcher, with slow fonts
import { webkit, devices } from "playwright";
const tag = process.argv[2], out = (process.env.SHOTS ?? ".") + "/";
const b = await webkit.launch();
const jobs = [];
for (const p of ["e", "f", "b", "d"]) for (const scheme of ["dark", "light"]) jobs.push((async () => {
  const c = await b.newContext({ ...devices["iPhone 15 Pro"], colorScheme: scheme });
  await c.route(/fonts\.gstatic/, async r => { await new Promise(x => setTimeout(x, scheme === "dark" ? 900 : 0)); r.continue(); });
  const page = await c.newPage(); const errs = [];
  page.on("pageerror", e => errs.push(e.message));
  await page.goto(`http://127.0.0.1:8931/index.html#${p}`); await page.waitForTimeout(3500);
  const f = page.frames().find(x => x.url().includes(`/${p}.html`));
  const r = await f.evaluate(() => {
    const w = innerWidth, wide = [...document.querySelectorAll("body *")].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > w + 1 && !e.closest(".stage-scroller"); }).map(e => e.className || e.tagName);
    return { w, scroll: document.documentElement.scrollWidth, lines: [...document.querySelectorAll("[data-hero-line]")].map(e => Math.round(e.getBoundingClientRect().width)), wide: [...new Set(wide)].slice(0, 6) };
  });
  await page.screenshot({ path: `${out}ios-${tag}-${p}-${scheme}.png` });
  const ok = !errs.length && r.scroll <= r.w && !r.wide.length;
  console.log(ok ? "PASS" : "FAIL", p, scheme, JSON.stringify(r), errs.join(" | "));
  await c.close();
})());
await Promise.all(jobs); await b.close();
