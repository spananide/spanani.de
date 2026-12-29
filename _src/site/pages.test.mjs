import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TOOL_CHECKS } from "./pages.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT, "dist");
const PREVIEW_DIR = path.join(ROOT, "dist-preview");

const ORIGINAL_TOOL_HOOKS = {
  "tools/discord-timestamp/index.html": [
    "data-ts-date",
    "data-ts-zone",
    "data-ts-now",
    "data-ts-unix",
    "data-ts-rows"
  ],
  "tools/discord-permissions/index.html": [
    "data-perm-number",
    "data-perm-unknown",
    "data-perm-copy-number",
    "data-perm-clear",
    "data-perm-client",
    "data-perm-commands",
    "data-perm-invite",
    "data-perm-copy-invite",
    "data-perm-open",
    "data-perm-admin",
    "data-perm-groups"
  ],
  "tools/discord-embed/index.html": [
    "data-embed-form",
    "data-embed-fields",
    "data-embed-add",
    "data-embed-preview",
    "data-embed-count",
    "data-embed-json",
    "data-embed-copy",
    "data-embed-hook",
    "data-embed-send",
    "data-embed-status"
  ],
  "tools/minecraft-motd/index.html": [
    "data-motd-input",
    "data-motd-colors",
    "data-motd-formats",
    "data-motd-preview",
    "data-motd-warn",
    "data-motd-props",
    "data-motd-copy-props",
    "data-motd-raw",
    "data-motd-copy-raw"
  ]
};

function stripScripts(html) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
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

function hasId(htmlNoScripts, id) {
  const escId = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\bid=["']${escId}["']`).test(htmlNoScripts);
}

function hasDataAttr(htmlNoScripts, attrName) {
  const escAttr = attrName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escAttr}(?:=|\\s|>)`).test(htmlNoScripts);
}

for (const [label, baseDir] of [["dist", DIST_DIR], ["dist-preview", PREVIEW_DIR]]) {
  assert.ok(fs.existsSync(baseDir), `${label} directory should exist`);

  for (const { file } of TOOL_CHECKS) {
    const fullPath = path.join(baseDir, file);
    assert.ok(fs.existsSync(fullPath), `${label}/${file} should exist`);
    const html = fs.readFileSync(fullPath, "utf8");
    const htmlNoScripts = stripScripts(html);
    const scripts = extractInlineScripts(html);

    // Every inline script must parse cleanly.
    for (const src of scripts) {
      assert.doesNotThrow(() => new Function(src), `${label}/${file}: inline script must parse`);
    }

    const joinedScript = scripts.join("\n");

    // 1. Check every getElementById('...') and $('#...') / document.querySelector('#...')
    const idRe = /(?:document\.getElementById|\$|document\.querySelector)\(\s*['"]#([A-Za-z0-9_-]+)['"]\s*\)/g;
    // Tennis and Pausenklau create some of their ids in the script; apps.test.mjs covers those.
    for (const m of /tennis|pausenklau/.test(file) ? [] : joinedScript.matchAll(idRe)) {
      const id = m[1];
      assert.ok(hasId(htmlNoScripts, id), `${label}/${file}: missing id="#${id}" referenced by script`);
    }

    // 2. Check every data-mirror="#..." in HTML
    for (const m of htmlNoScripts.matchAll(/\bdata-mirror=["']#([A-Za-z0-9_-]+)["']/g)) {
      const id = m[1];
      assert.ok(hasId(htmlNoScripts, id), `${label}/${file}: missing id="#${id}" referenced by data-mirror`);
    }

    // 3. Check every document.querySelector('[data-…]') / querySelectorAll('[data-…]')
    const dataSelRe = /document\.querySelector(?:All)?\(\s*['"]\[(data-[a-z0-9-]+)(?:=[^\]]+)?\]['"]\s*\)/gi;
    for (const m of joinedScript.matchAll(dataSelRe)) {
      const attr = m[1];
      assert.ok(hasDataAttr(htmlNoScripts, attr), `${label}/${file}: missing [${attr}] referenced by script`);
    }

    // 4. Check all original data-* hooks of the four small tools
    if (ORIGINAL_TOOL_HOOKS[file]) {
      for (const hook of ORIGINAL_TOOL_HOOKS[file]) {
        assert.ok(hasDataAttr(htmlNoScripts, hook), `${label}/${file}: missing original hook ${hook}`);
      }
    }
  }

  // Verify copied tool assets exist
  assert.ok(fs.existsSync(path.join(baseDir, "rust", "images", "c4.png")), `${label}: missing rust/images/c4.png`);
  assert.ok(fs.existsSync(path.join(baseDir, "assets", "img", "changelog", "clock-2026-11-17.webp")), `${label}: missing changelog screenshot`);
}

// Verify preview mode link rewriting
const previewRust = fs.readFileSync(path.join(PREVIEW_DIR, "rust", "index.html"), "utf8");
assert.ok(previewRust.includes("const IMG = 'images/';"), "dist-preview/rust: IMG should be rewritten to 'images/'");
assert.ok(!previewRust.includes("const IMG = '/rust/images/';"), "dist-preview/rust: live IMG path must not remain");

const previewTs = fs.readFileSync(path.join(PREVIEW_DIR, "tools", "discord-timestamp", "index.html"), "utf8");
assert.ok(previewTs.includes('../../services/index.html#discord-bots'), "dist-preview/tools/discord-timestamp: services link should be relative with #hash");

const previewChangelog = fs.readFileSync(path.join(PREVIEW_DIR, "changelog", "index.html"), "utf8");
assert.ok(previewChangelog.includes('href="https://spanani.de/flags/"'), "dist-preview/changelog: /flags/ should become absolute https://spanani.de/flags/");
assert.ok(previewChangelog.includes('src="../assets/img/changelog/'), "dist-preview/changelog: changelog screenshots should be relative");

const liveChangelog = fs.readFileSync(path.join(DIST_DIR, "changelog", "index.html"), "utf8");
assert.ok(liveChangelog.includes('href="/flags/"'), "dist/changelog: /flags/ link should stay in live mode");
assert.ok(!liveChangelog.includes('href="/party/'), "dist/changelog: /party/ links should not exist");

console.log("pages.test.mjs: all assertions passed");
