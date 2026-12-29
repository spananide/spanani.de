import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");
const PREVIEW_DIR = path.join(ROOT, "dist-preview");

function stripScripts(html) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
}

function stripStylesAndScripts(html) {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
}

function extractInlineScripts(html) {
  const scripts = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  for (const m of html.matchAll(re)) {
    const attrs = m[1] || "";
    if (/\bsrc=/i.test(attrs) || /application\/ld\+json/i.test(attrs)) continue;
    scripts.push(m[2]);
  }
  return scripts;
}

function hasStaticId(htmlNoScripts, id) {
  const escId = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\bid=["']${escId}["']`).test(htmlNoScripts);
}

function hasDynamicId(scriptSrc, id) {
  const escId = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\bid=["'\`]${escId}["'\`]|\\.id\\s*=\\s*["']${escId}["']`).test(scriptSrc);
}

const APP_FILES = [
  "tennis/index.html",
  "pausenklau/index.html",
  "tiktok-wrapped/index.html"
];

for (const [label, baseDir] of [["dist", DIST_DIR], ["dist-preview", PREVIEW_DIR]]) {
  assert.ok(fs.existsSync(baseDir), `${label} directory should exist`);

  for (const rel of APP_FILES) {
    const fullPath = path.join(baseDir, rel);
    assert.ok(fs.existsSync(fullPath), `${label}/${rel} should exist`);
    const html = fs.readFileSync(fullPath, "utf8");
    const htmlNoScripts = stripScripts(html);
    const visibleHtml = stripStylesAndScripts(html);
    const scripts = extractInlineScripts(html);
    assert.ok(scripts.length >= 1, `${label}/${rel}: expected inline script`);

    for (const src of scripts) {
      assert.doesNotThrow(() => new Function(src), `${label}/${rel}: inline script must parse`);
    }

    const joinedScript = scripts.join("\n");

    // 1. Every $('#id') / getElementById('id') / querySelector('#id') must exist in static HTML or be created by script
    const idRe = /(?:document\.getElementById|\$|document\.querySelector)\(\s*['"]#([A-Za-z0-9_-]+)['"]\s*\)/g;
    for (const m of joinedScript.matchAll(idRe)) {
      const id = m[1];
      assert.ok(
        hasStaticId(htmlNoScripts, id) || hasDynamicId(joinedScript, id),
        `${label}/${rel}: id="#${id}" neither exists in HTML nor is created by script`
      );
    }

    // 2. No middle dot (U+00B7) or em dash (U+2014) in visible HTML or script output
    assert.ok(!visibleHtml.includes("\u00b7"), `${label}/${rel}: visible HTML must not contain middle dot`);
    assert.ok(!visibleHtml.includes("\u2014"), `${label}/${rel}: visible HTML must not contain em dash`);
    assert.ok(!joinedScript.includes("\u00b7"), `${label}/${rel}: script must not contain middle dot`);
    assert.ok(!joinedScript.includes("\u2014"), `${label}/${rel}: script must not contain em dash`);

    // 3. Forbidden design patterns in page style/markup
    const lowerHtml = htmlNoScripts.toLowerCase();
    for (const bad of ["backdrop-filter", "blur(", "gradient(", "infinite", "text-shadow"]) {
      assert.ok(!lowerHtml.includes(bad), `${label}/${rel}: must not contain "${bad}"`);
    }

    // 4. Language attribute
    assert.match(html, /<html\b[^>]*\blang=["']de["']/i, `${label}/${rel}: expected lang="de"`);
  }
}

// Check Tennis specifics
const liveTennis = fs.readFileSync(path.join(DIST_DIR, "tennis/index.html"), "utf8");
assert.ok(liveTennis.includes("tennis_app_v6"), "tennis must keep storage key tennis_app_v6");
assert.ok(!liveTennis.includes("#ff9500") && !liveTennis.includes("#b45309"), "tennis must remove orange");
assert.ok(!liveTennis.includes("btn-fab"), "tennis must remove floating plus button");

// Check Pausenklau live vs preview PWA links & service worker
const livePausenklau = fs.readFileSync(path.join(DIST_DIR, "pausenklau/index.html"), "utf8");
const previewPausenklau = fs.readFileSync(path.join(PREVIEW_DIR, "pausenklau/index.html"), "utf8");

assert.ok(livePausenklau.includes('href="/pausenklau/manifest.webmanifest"'), "dist/pausenklau: manifest link required");
assert.ok(livePausenklau.includes('href="/pausenklau/icon-180.png"'), "dist/pausenklau: apple-touch-icon link required");
assert.ok(livePausenklau.includes("navigator.serviceWorker.register('/pausenklau/sw.js')"), "dist/pausenklau: service worker registration required");

assert.ok(!previewPausenklau.includes("manifest.webmanifest"), "dist-preview/pausenklau: must omit manifest link");
assert.ok(!previewPausenklau.includes("icon-180.png"), "dist-preview/pausenklau: must omit apple-touch-icon link");
assert.ok(!previewPausenklau.includes("navigator.serviceWorker.register"), "dist-preview/pausenklau: must omit service worker registration");

// Verify exact extraction from pausenklau/check.mjs on dist/pausenklau/index.html
const EXTRACT_CONSTS = [
  "pad", "mmss", "sgn", "timeIn", "parseMmss", "toMin", "secOf",
  "MB_LEN", "pauseDiff", "netOf", "overOf", "earlyOf", "mbNote", "breakStop"
];
const EXTRACT_FNS = [
  "hasMidBreak", "mergeWeek", "plansAt", "dayNow", "breakBook", "heatCells"
];

function extractConst(src, name) {
  const rx = new RegExp(`^const ${name} = .*$`, "m");
  const m = src.match(rx);
  assert.ok(m, `const ${name} not found in dist/pausenklau/index.html in required form`);
  return m[0].replace(/\r$/, "");
}

function extractFn(src, name) {
  const rx = new RegExp(`^function ${name}\\([\\s\\S]*?^}\\r?$`, "m");
  const m = src.match(rx);
  assert.ok(m, `function ${name} not found in dist/pausenklau/index.html in required form`);
  return m[0].replace(/\r/g, "");
}

const extractedCode = [
  ...EXTRACT_CONSTS.map((n) => extractConst(livePausenklau, n)),
  ...EXTRACT_FNS.map((n) => extractFn(livePausenklau, n))
].join("\n");

const fns = new Function(`
${extractedCode}
return { pad, mmss, sgn, timeIn, parseMmss, mergeWeek, toMin, secOf, MB_LEN, MB_DOUBLE, MB_NOON, MB_GAP, hasMidBreak, pauseDiff, netOf, overOf, earlyOf, mbNote, breakStop, plansAt, dayNow, breakBook, heatCells };
`)();

assert.strictEqual(fns.sgn(312 / 60), "+5:12");
assert.strictEqual(fns.sgn(-0.5), "\u22120:30");
assert.strictEqual(fns.sgn(0), "\u00b10:00");
assert.strictEqual(fns.mmss(29 / 60), "0:29");
assert.strictEqual(fns.parseMmss("5:30"), 5.5);
assert.deepEqual(fns.breakStop({ mbs: 100 }, 300.9), { mb: 200 / 60, mbs: undefined });
assert.deepEqual(fns.heatCells([]), { rows: [], cells: {}, max: 0 });

console.log("apps.test.mjs: all assertions passed");
