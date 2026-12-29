// Frame times of the moving parts, one after the other so they don't disturb each other. node smooth.mjs <dist-preview>
import { webkit, chromium, devices } from "playwright"; import { serve } from "./serve.mjs"; const B = await serve(process.argv[2]); let bad = 0;
for (const [n, b] of [["safari engine", await webkit.launch()], ["edge, 4x slower cpu", await chromium.launch({ channel: "msedge" })]]) {
  for (const [what, u, ms, scroll] of [["poster moving", "de/index.html", 6500, 0], ["scroll start page", "de/index.html", 3200, 1], ["scroll projects", "de/projekte/index.html", 2600, 1], ["scroll services", "de/leistungen/index.html", 5000, 1]]) {
    const c = await b.newContext({ ...(b.browserType().name() === "webkit" ? devices["iPhone 15 Pro"] : { viewport: { width: 393, height: 659 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), locale: "de-DE" }), p = await c.newPage(); if (/edge/.test(n)) await (await c.newCDPSession(p)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await p.goto(B + u); await p.waitForTimeout(2400);
    const f = await p.evaluate(([ms, scroll]) => new Promise(ok => { const d = [], t0 = performance.now(); let l = t0; const end = document.documentElement.scrollHeight - innerHeight; const step = t => { d.push(t - l); l = t; if (scroll) scrollTo(0, end * Math.min(1, (t - t0) / ms)); t - t0 < ms ? requestAnimationFrame(step) : ok(d.slice(2)); }; requestAnimationFrame(step); }), [ms, scroll]);
    f.sort((a, z) => a - z); const over = f.filter(x => x > 50).length, ok = over <= 3 && f[Math.floor(f.length * .95)] < 34; ok || bad++; console.log(ok ? "PASS" : "FAIL", n.padEnd(20), what.padEnd(18), "median", f[f.length >> 1].toFixed(1), "95%", f[Math.floor(f.length * .95)].toFixed(1), "max", f.at(-1).toFixed(0), "over 50 ms:", over, "of", f.length); await c.close(); }
  await b.close(); }
console.log(bad ? bad + " FAIL" : "ALL PASS"); process.exit(bad ? 1 : 0);
