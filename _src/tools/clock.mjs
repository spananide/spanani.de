// Plays through everything the clock can do, with faked time servers. node _src/tools/clock.mjs (after publish.mjs or build.mjs)
import { createRequire } from "node:module";
import path from "node:path";
import { serve } from "./serve.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const base = await serve(path.resolve(import.meta.dirname, "../dist"));
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
let failed = 0;
function ok(cond, name, extra = "") {
  if (!cond) failed += 1;
  console.log(cond ? "PASS" : "FAIL", name, cond ? "" : extra);
}

// 23:30 in Berlin: Tokyo is already in tomorrow.
const START = new Date("2026-12-28T22:30:10Z");

async function open({ url = "de/uhr/index.html", ahead = 0, sync = true, ip = true, cfg, start = START, noSky = false, ...options } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: "de-DE", timezoneId: "Europe/Berlin", permissions: ["clipboard-read", "clipboard-write"], ...options });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/Failed to load|ERR_FAILED/.test(m.text()) && page.errors.push(m.text()));
  await page.clock.install({ time: start });
  const json = (o) => ({ status: 200, headers: { "access-control-allow-origin": "*" }, contentType: "application/json", body: JSON.stringify(o) });
  await page.route((u) => !u.href.startsWith(base), async (r) => {
    const u = r.request().url();
    if (sync && u.includes("timeapi.io/api/Time/")) {
      const t = await page.evaluate(() => Date.now());
      return r.fulfill(json({ dateTime: new Date(t + ahead).toISOString().slice(0, 23) }));
    }
    if (u.includes("TimeZone/coordinate")) return r.fulfill(json({ timeZone: "Asia/Tokyo" }));
    if (ip && u.includes("ipwho.is")) return r.fulfill(json({ success: true, city: "Hamburg", latitude: 53.55, longitude: 10, timezone: { id: "Europe/Berlin" } }));
    return r.abort();
  });
  if (cfg) await page.addInitScript((c) => { if (!localStorage.getItem("spanani-watch-cfg")) localStorage.setItem("spanani-watch-cfg", JSON.stringify(c)); }, cfg);
  if (noSky) await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, { apply: (f, self, args) => (args[0] === "webgl" ? null : Reflect.apply(f, self, args)) }); });
  await page.goto(base + url);
  for (let i = 0; i < 60 && /\.\.\.|…/.test(await page.locator("#data-server").textContent()); i += 1) await page.waitForTimeout(50);
  await page.waitForTimeout(200);
  // From here on time only moves when a test moves it, however busy the computer is.
  await page.clock.pauseAt(new Date(+start + 20000));
  return page;
}
const text = (page, sel) => page.locator(sel).innerText();
const mode = (page) => page.getAttribute("#stage", "data-mode");
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("spanani-watch-cfg")));
// The digits on the face, without one that is just fading out
const face = (page) => page.evaluate(() => [...document.querySelectorAll("#time i")].map((i) => i.classList.contains("colon") ? ":" : i.firstChild.textContent).join(""));
const visible = (page) => page.locator(".stage").screenshot({ mask: [page.locator(".drift")] }).then((b) => b.toString("base64"));

async function layout(sizes) {
  await Promise.all(sizes.map(async ([width, height]) => {
    for (const url of ["de/uhr/index.html", "clock/index.html"]) {
      const p = await open({ url, viewport: { width, height }, cfg: { h24: false, ms: true, mode: "digital", loc: { mode: "auto" } } });
      const bad = [];
      for (const m of ["clock", "stopwatch", "timer", "world", "globe"]) {
        await p.click(`.mode[data-mode="${m}"]`);
        if (m === "stopwatch") { await p.click("#btn-sw-start"); for (let i = 0; i < 6; i += 1) await p.click("#btn-sw-lap"); await p.clock.fastForward(36e5); await p.clock.runFor(50); }
        bad.push(...await p.evaluate((m) => {
          const out = [];
          const stage = document.getElementById("stage").getBoundingClientRect();
          if (document.documentElement.scrollWidth > innerWidth) out.push(`${m}: scrolls sideways`);
          const seen = [...document.querySelectorAll("#stage button, #stage input, #stage a, .where, .drift, .city, .time i")].filter((e) => e.offsetParent && !e.closest(".sr-only"));
          for (const e of seen) {
            const r = e.getBoundingClientRect();
            if (r.left < -1 || r.right > innerWidth + 1 || r.top < stage.top - 1 || r.bottom > stage.bottom + 1) out.push(`${m}: ${e.id || e.className || e.textContent} is cut off`);
          }
          const face = document.querySelector({ globe: "#globe", world: "#world-list" }[m] || "#time").getBoundingClientRect();
          if (face.height < 80) out.push(`${m}: face only ${Math.round(face.height)} high`);
          const parts = [".topbar", ".where", ".time", ".world", ".globe", ".panel", ".foot"].flatMap((s) => [...document.querySelectorAll("#stage " + s)]).filter((e) => e.offsetParent).map((e) => [e.className, e.getBoundingClientRect()]);
          parts.forEach(([a, r], i) => { const n = parts[i + 1]; if (n && r.bottom > n[1].top + 1) out.push(`${m}: ${a} overlaps ${n[0]}`); });
          return out;
        }, m));
      }
      ok(!bad.length && !p.errors.length, `${width}x${height} ${url.slice(0, 2) === "de" ? "de" : "en"}`, [...new Set(bad)].join("; ") + p.errors.join());
      await p.context().close();
    }
  }));
}

const tests = {
  async clock() {
    const p = await open({ ahead: 1400 });
    const drift = Number((await text(p, "#clock-drift")).match(/geht (\d,\d\d) s nach/)?.[1].replace(",", "."));
    const accuracy = Number((await text(p, "#data-acc")).match(/\d+/)?.[0]) / 1000;
    ok(Math.abs(drift - 1.4) <= accuracy + 0.01, "drift against the server, as exact as it says", `${drift} ± ${accuracy}`);
    ok((await p.title()) === "23:30 - Uhr" || /^23:30 - /.test(await p.title()), "time in the title", await p.title());
    ok((await p.locator("#clock-sr-time").textContent()) === "23:30", "time for screen readers");
    ok((await p.locator("[aria-live], [role=timer][aria-live]").count()) === 0, "nothing is read out every second");
    ok((await text(p, "#btn-place")) === "Hamburg" && (await text(p, "#data-zone")) === "Europe/Berlin, UTC+01:00", "place and offset", await text(p, "#data-zone"));
    ok(/^23:303[0-2]$/.test(await face(p)), "digits", await face(p));
    ok((await text(p, "#day-rise")) === "Sonnenaufgang 08:37" && (await text(p, "#day-set")) === "Sonnenuntergang 16:07", "sunrise and sunset", await text(p, ".day-words"));
    ok((await text(p, "#how-title")).replace(/\s+/g, " ") === "Der Himmel über Hamburg", "title below");
    ok((await text(p, "#clock-date")) === "Montag, 28. Dezember 2026", "date", await text(p, "#clock-date"));
    ok((await text(p, "#data-server")) === "timeapi.io" && /^±\d+ ms$/.test(await text(p, "#data-acc")), "server and accuracy");
    ok(/^22:30:3[0-2] UTC$/.test(await text(p, "#data-utc")), "UTC", await text(p, "#data-utc"));
    ok(/^98,0 % vom Tag vorbei$/.test(await text(p, "#day-share")), "share of the day", await text(p, "#day-share"));
    ok((await text(p, "#data-source")) === "IP-Adresse", "source of the place");
    const slots = () => p.evaluate(() => [...document.querySelectorAll("#time i")].map((i) => i.getBoundingClientRect().x).join());
    const a = [await face(p), await slots()]; await p.clock.runFor(1100);
    ok(a[0] !== await face(p) && a[1] === await slots(), "seconds run, the slots stay");
    const night = await p.getAttribute('meta[name="theme-color"]', "content");
    await p.clock.fastForward(1800000);
    ok(/^Dienstag, 29/.test(await text(p, "#clock-date")), "date changes at midnight", await text(p, "#clock-date"));
    await p.clock.fastForward(12.5 * 36e5); await p.clock.runFor(1100);
    ok(night !== await p.getAttribute('meta[name="theme-color"]', "content"), "at noon the browser's bar has another colour");
    await p.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
    const title = await p.title(); await p.clock.fastForward(61000);
    ok(title !== await p.title(), "the title goes on in a background tab", title);
    await p.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event("visibilitychange")); });
    await p.click("#data-epoch-btn");
    ok(/^\d{10}$/.test(await p.evaluate(() => navigator.clipboard.readText())) && (await text(p, "#data-epoch")) !== "", "Unix time is copied");
    ok(!p.errors.length, "no console errors", p.errors.join());
  },
  async options() {
    const p = await open();
    ok(/^23:30\d\d$/.test(await face(p)), "new visitors get no milliseconds", await face(p));
    await p.click("#btn-display");
    ok(await p.evaluate(() => document.getElementById("p-display").open), "the display opens");
    await p.check("#opt-ms"); await p.clock.runFor(50);
    ok(/^23:30\d{5}$/.test(await face(p)), "milliseconds", await face(p));
    await p.uncheck("#opt-24h"); await p.clock.runFor(50);
    ok(/^11:30/.test(await face(p)) && (await p.locator(".side-half").innerText()) === "PM", "12 hours", await face(p));
    await p.check("#opt-hands");
    ok((await p.locator("#dial").isVisible()) && !(await p.isVisible("#time")) && !(await p.isVisible("#opt-ms")), "hands");
    ok((await p.getAttribute("#hand-minute", "transform")).startsWith("rotate(18"), "the minute hand points down at half past", await p.getAttribute("#hand-minute", "transform"));
    const c = await saved(p);
    ok(c.h24 === false && c.ms === true && c.mode === "analog", "switches are saved", JSON.stringify(c));
    ok(/^11:30 PM - /.test(await p.title()), "12 hours in the title", await p.title());
    await p.reload(); await p.waitForTimeout(200);
    ok((await p.isChecked("#opt-hands")) && !(await p.isChecked("#opt-24h")), "switches survive a reload");
    await p.click("#btn-display"); await p.check("#opt-fullscreen", { force: true }); await p.waitForTimeout(300);
    ok(await p.evaluate(() => Boolean(document.fullscreenElement)), "fullscreen on");
    await p.click("#p-display [data-close]"); await p.keyboard.press("f"); await p.waitForTimeout(300);
    ok(!(await p.evaluate(() => Boolean(document.fullscreenElement))), "fullscreen off with F");
  },
  async stopwatch() {
    const p = await open();
    await p.keyboard.press("s");
    ok((await mode(p)) === "stopwatch", "S opens the stopwatch");
    ok((await text(p, "#clock-now")) === "23:30", "the time stays in sight");
    await p.click("#btn-sw-start"); await p.clock.fastForward(5000); await p.click("#btn-sw-lap");
    await p.clock.runFor(2000); await p.click("#btn-sw-lap");
    const laps = await p.locator(".lap").allInnerTexts();
    ok(laps.length === 2 && /Runde 2\s+00:02,00/.test(laps[0]) && /Runde 1\s+00:05,00/.test(laps[1]), "laps", laps.join("|"));
    await p.click('.mode[data-mode="clock"]'); await p.clock.runFor(1000);
    ok(/^00:0[78]$/.test((await text(p, "#live-stopwatch")).trim()), "runs on and shows on its button", await text(p, "#live-stopwatch"));
    await p.keyboard.press("s"); await p.click("#btn-sw-start");
    const still = await p.locator("#sw-sr").textContent(); await p.clock.fastForward(3000);
    ok(still === await p.locator("#sw-sr").textContent(), "pause holds");
    await p.click("#btn-sw-start"); await p.clock.fastForward(3700000);
    ok(/^01:01:/.test(await p.locator("#sw-sr").textContent()), "more than an hour", await p.locator("#sw-sr").textContent());
    await p.click("#btn-sw-reset");
    ok((await p.locator("#sw-sr").textContent()) === "00:00" && (await p.locator(".lap").count()) === 0, "reset");
    ok(!p.errors.length, "no console errors", p.errors.join());
  },
  async timer() {
    const p = await open();
    await p.addInitScript(() => {});
    await p.evaluate(() => { window.tones = 0; const make = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { window.tones += 1; return make.call(this); }; });
    await p.keyboard.press("t");
    await p.click('[data-mins="15"]');
    ok((await p.inputValue("#ti-m")) === "15", "preset");
    await p.fill("#ti-m", "1"); await p.fill("#ti-s", "30");
    ok((await mode(p)) === "timer", "typing digits does not switch the view");
    await p.click("#btn-timer-start"); await p.clock.fastForward(10000);
    ok(!(await p.isVisible("#timer-setup")), "inputs make room while it runs");
    await p.click("#btn-timer-start");
    ok((await text(p, "#btn-timer-start")) === "Weiter", "pause", await text(p, "#btn-timer-start"));
    await p.clock.fastForward(5000); await p.click("#btn-timer-start");
    await p.click('.mode[data-mode="world"]'); await p.clock.runFor(1000);
    ok(/^01:(19|20)$/.test((await text(p, "#live-timer")).trim()), "shows on its button", await text(p, "#live-timer"));
    await p.clock.fastForward(80000);
    ok((await text(p, "#live-timer")).trim() === "Fertig" && (await p.evaluate(() => window.tones)) === 1, "rings once, also from another view", await p.evaluate(() => window.tones));
    await p.click('.mode[data-mode="timer"]');
    ok((await text(p, "#timer-done")) === "Fertig" && (await face(p)) === "00:0000", "done", await face(p));
    await p.click("#btn-timer-reset");
    ok(!(await p.isVisible("#timer-done")) && (await p.isVisible("#timer-setup")), "reset");
    for (const id of ["#ti-h", "#ti-m", "#ti-s"]) await p.fill(id, "0");
    await p.click("#btn-timer-start");
    ok((await text(p, "#btn-timer-start")) === "Start", "nothing starts at zero");
    ok(!p.errors.length, "no console errors", p.errors.join());
  },
  async worldAndGlobe() {
    const p = await open();
    await p.keyboard.press("w");
    const rows = (await p.locator(".city").allInnerTexts()).map((r) => r.replace(/\s+/g, " "));
    ok(rows.length === 10 && rows[0].startsWith("San Francisco") && rows.includes("Hamburg 23:30") && rows.some((r) => /^Tokio (morgen )?07:30/.test(r) && r.includes("morgen")) && rows.includes("New York 17:30"), "world time from west to east", rows.join("|"));
    await p.keyboard.press("g");
    ok((await mode(p)) === "globe", "G opens the globe");
    const globe = () => p.evaluate(() => document.getElementById("globe-canvas").toDataURL());
    const a = await globe();
    await p.mouse.move(640, 400); await p.mouse.down(); await p.mouse.move(500, 380, { steps: 4 }); await p.mouse.up(); await p.clock.runFor(100);
    ok(a !== await globe(), "the globe turns by hand");
    await p.keyboard.press("Escape");
    ok((await mode(p)) === "clock", "Esc leads back to the clock");
    await p.keyboard.press("Control+f"); await p.keyboard.press("Control+s");
    ok((await mode(p)) === "clock" && !(await p.evaluate(() => Boolean(document.fullscreenElement))), "browser shortcuts stay with the browser");
    ok(!p.errors.length, "no console errors", p.errors.join());
  },
  async place() {
    const p = await open({ permissions: ["geolocation"], geolocation: { latitude: 35.68, longitude: 139.69 }, cfg: { h24: true, ms: true, mode: "digital", loc: { mode: "manual", tz: "America/New_York", label: "New York", src: "manual", lat: 40.7, lon: -74, at: START.getTime() } } });
    ok((await text(p, "#btn-place")) === "New York" && /^17:30/.test(await p.title()), "a saved place from the old clock still works");
    await p.keyboard.press("l");
    ok(await p.evaluate(() => document.getElementById("p-place").open), "L opens the place");
    await p.selectOption("#loc-manual", "Australia/Sydney");
    ok((await text(p, "#loc-place")) === "Sydney" && (await saved(p)).loc.mode === "manual", "place by hand");
    await p.click("#btn-loc-gps"); await p.waitForTimeout(400);
    ok((await text(p, "#data-source")) === "GPS" && (await saved(p)).loc.tz === "Asia/Tokyo", "place by GPS", JSON.stringify(await saved(p)));
    await p.selectOption("#loc-manual", "device");
    ok((await saved(p)).loc.tz === "Europe/Berlin", "place from the device");
    await p.selectOption("#loc-manual", "auto"); await p.waitForTimeout(300);
    ok((await saved(p)).loc.mode === "auto", "back to automatic");
    await p.keyboard.press("Escape"); await p.waitForTimeout(50);
    ok(!(await p.evaluate(() => document.getElementById("p-place").open)), "Esc closes it");
    const q = await open({ permissions: [], ip: false });
    ok((await text(q, "#btn-place")) === "Berlin" && (await text(q, "#data-source")) === "Gerät", "no network lookup: place of the device", await text(q, "#data-source"));
    await q.click("#btn-place"); await q.click("#btn-loc-gps"); await q.waitForTimeout(400);
    ok(await q.isVisible("#loc-denied"), "blocked GPS is explained");
    ok(!p.errors.length && !q.errors.length, "no console errors", [...p.errors, ...q.errors].join());
  },
  async offlineCalmEnglish() {
    const p = await open({ sync: false });
    ok(/Kein Zeitserver/.test(await text(p, "#clock-drift")), "no server: says so", await text(p, "#clock-drift"));
    const c = await open({ url: "clock/index.html", reducedMotion: "reduce" });
    ok(/^Monday, 28 December 2026$/.test(await text(c, "#clock-date")), "English", await text(c, "#clock-date"));
    const second = await face(c);
    for (let i = 0; i < 40 && second === await face(c); i += 1) await c.clock.runFor(50);
    const a = await visible(c); await c.clock.runFor(300); const b = await visible(c); await c.clock.runFor(1000);
    ok(a === b && b !== await visible(c), "less motion: nothing moves but the seconds");
    await c.click("#btn-display");
    ok(!(await c.isVisible("#opt-ms")) && (await c.evaluate(() => document.getAnimations().length)) === 0, "less motion: no milliseconds, no animation");
    const n = await open({ noSky: true });
    ok(/^23:30/.test(await face(n)) && /gradient/.test(await n.evaluate(() => document.getElementById("stage").style.background)) && !n.errors.length, "without WebGL the sky is a plain gradient", n.errors.join());
    ok(!p.errors.length && !c.errors.length, "no console errors", [...p.errors, ...c.errors].join());
  },
  layoutUpright: () => layout([[320, 568], [360, 740], [390, 844], [768, 1024]]),
  layoutWide: () => layout([[1024, 768], [1440, 900], [3440, 1440]]),
  layoutPhoneOnItsSide: () => layout([[667, 375], [844, 390]]),
  async noShift() {
    const p = await open();
    await p.evaluate(() => { window.shift = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.shift += e.value; }).observe({ type: "layout-shift", buffered: true }); });
    for (let i = 0; i < 8; i += 1) { await p.clock.fastForward(30000); await p.waitForTimeout(30); }
    const shift = await p.evaluate(() => window.shift);
    ok(shift < 0.01, "nothing jumps while the digits change", shift);
  }
};

const only = process.argv.slice(2);
await Promise.all(Object.entries(tests).filter(([n]) => !only.length || only.includes(n)).map(async ([name, run]) => {
  try { await run(); } catch (e) { ok(false, name, String(e).slice(0, 400)); }
}));
await browser.close();
console.log(failed ? `${failed} FAILED` : "ALL PASS");
process.exit(failed ? 1 : 0);
