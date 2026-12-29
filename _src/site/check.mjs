import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { META_PHOTOS, PROJECTS } from "./content.mjs";
import { CLOCK_CHECKS } from "./clock.mjs";
import { TOOL_CHECKS } from "./pages.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC_DIR = path.join(__dirname, "src");
const DIST_DIR = path.join(ROOT, "dist");
const PREVIEW_DIR = path.join(ROOT, "dist-preview");

const FORBIDDEN_SRC = [
  "backdrop-filter",
  "blur(",
  "gradient(",
  "infinite",
  "text-shadow",
  "\u2014"
];

const LIVE_PAGES = [
  { file: "index.html", lang: "en", pair: "de/index.html" },
  { file: "de/index.html", lang: "de", pair: "index.html" },
  { file: "projects/index.html", lang: "en", pair: "de/projekte/index.html" },
  { file: "de/projekte/index.html", lang: "de", pair: "projects/index.html" },
  { file: "services/index.html", lang: "en", pair: "de/leistungen/index.html" },
  { file: "de/leistungen/index.html", lang: "de", pair: "services/index.html" },
  { file: "contact/index.html", lang: "en", pair: "de/kontakt/index.html" },
  { file: "de/kontakt/index.html", lang: "de", pair: "contact/index.html" },
  { file: "impressum/index.html", lang: "de", pair: null, legal: true },
  { file: "datenschutz/index.html", lang: "de", pair: null, legal: true },
  { file: "404.html", lang: "de", pair: null, is404: true },
  ...CLOCK_CHECKS,
  ...TOOL_CHECKS
];

const PREVIEW_PAGES = [
  { file: "en.html", lang: "en", pair: "de/index.html" },
  { file: "de/index.html", lang: "de", pair: "en.html" },
  { file: "projects/index.html", lang: "en", pair: "de/projekte/index.html" },
  { file: "de/projekte/index.html", lang: "de", pair: "projects/index.html" },
  { file: "services/index.html", lang: "en", pair: "de/leistungen/index.html" },
  { file: "de/leistungen/index.html", lang: "de", pair: "services/index.html" },
  { file: "contact/index.html", lang: "en", pair: "de/kontakt/index.html" },
  { file: "de/kontakt/index.html", lang: "de", pair: "contact/index.html" },
  { file: "impressum/index.html", lang: "de", pair: null, legal: true },
  { file: "datenschutz/index.html", lang: "de", pair: null, legal: true },
  ...CLOCK_CHECKS,
  ...TOOL_CHECKS
];

const ALLOWED_OUTSIDE_PREFIXES = ["/tools/"];
const ALLOWED_OUTSIDE_EXACT = new Set([
  "/changelog/",
  "/favicon.svg",
  "/pausenklau/manifest.webmanifest",
  "/pausenklau/icon-180.png",
  "/assets/img/og/default.jpg"
]);
const ALLOWED_LEGAL_EXTERNAL = new Set([
  "/clock/",
  "/flags/",
  "/rust/",
  "/tennis/",
  "/pausenklau/"
]);

const failures = [];

function fail(msg) {
  failures.push(msg);
}

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

// 1. Check site/src against FORBIDDEN_SRC and Daumenduell.
if (!fs.existsSync(SRC_DIR)) {
  fail("site/src directory is missing");
} else {
  for (const file of fs.readdirSync(SRC_DIR)) {
    const text = fs.readFileSync(path.join(SRC_DIR, file), "utf8");
    const lower = text.toLowerCase();
    for (const needle of FORBIDDEN_SRC) {
      // The clock's hall needs one to keep text readable over the picture, and one for the bar of 24 hours.
      if (file === "clock.css" && needle === "gradient(") continue;
      if (lower.includes(needle.toLowerCase())) {
        fail(`site/src/${file}: contains forbidden pattern "${needle}"`);
      }
    }
    if (lower.includes("daumenduell")) {
      fail(`site/src/${file}: contains "Daumenduell"`);
    }
  }
}

// 2. Helper to resolve internal URLs to a file inside baseDir.
function resolveInternal(baseDir, currentFile, rawRef) {
  const [withoutHash, hash] = rawRef.split("#");
  const cleanPath = withoutHash.split("?")[0];

  let targetRel;
  if (cleanPath === "" || cleanPath === undefined) {
    targetRel = currentFile;
  } else if (cleanPath.startsWith("/")) {
    const stripped = cleanPath.slice(1);
    if (stripped === "") {
      targetRel = "index.html";
    } else if (cleanPath.endsWith("/")) {
      targetRel = `${stripped}index.html`;
    } else {
      targetRel = stripped;
    }
  } else {
    const fromDir = path.posix.dirname(currentFile);
    targetRel = path.posix.normalize(path.posix.join(fromDir, cleanPath));
    if (cleanPath.endsWith("/")) {
      targetRel = path.posix.join(targetRel, "index.html");
    }
  }

  return {
    cleanPath,
    hash: hash || "",
    targetRel,
    fullPath: path.join(baseDir, targetRel)
  };
}

function isAllowedOutside(cleanPath, isLegal) {
  if (ALLOWED_OUTSIDE_EXACT.has(cleanPath)) return true;
  if (ALLOWED_OUTSIDE_PREFIXES.some((p) => cleanPath.startsWith(p))) return true;
  if (isLegal && ALLOWED_LEGAL_EXTERNAL.has(cleanPath)) return true;
  return false;
}

function checkOutput(label, baseDir, pages, { isPreview }) {
  if (!fs.existsSync(baseDir)) {
    fail(`${label}: directory missing`);
    return;
  }

  // Verify dynamic JS assets exist.
  const requiredAssets = [
    "assets/site/img/logo-white.webp",
    "assets/site/img/logo-white-sheet.webp",
    "assets/site/img/mark.svg",
    "assets/site/fonts/anybody-var.woff2",
    "assets/site/fonts/atkinson-next-var.woff2",
    ...META_PHOTOS.map((m) => `assets/site/img/meta/${m.id}.webp`),
    ...PROJECTS.filter((p) => p.img).map((p) => `assets/site/img/projects/${p.img[0]}.webp`)
  ];
  for (const rel of requiredAssets) {
    if (!fs.existsSync(path.join(baseDir, rel))) {
      fail(`${label}: missing asset ${rel}`);
    }
  }

  // Check all text files in output for Daumenduell and Google Fonts in live.
  for (const full of walkFiles(baseDir)) {
    if (!/\.(html|css|js|json|svg)$/i.test(full)) continue;
    const rel = path.relative(baseDir, full).replace(/\\/g, "/");
    const text = fs.readFileSync(full, "utf8");
    const lower = text.toLowerCase();

    if (lower.includes("daumenduell")) {
      fail(`${label}/${rel}: contains "Daumenduell"`);
    }

    if (!isPreview && (lower.includes("fonts.googleapis.com") || lower.includes("fonts.gstatic.com"))) {
      fail(`${label}/${rel}: contains Google Fonts URL in live build`);
    }

    if (rel.endsWith(".html")) {
      if (/\bundefined\b|\[object|\bNaN\b/.test(text.replace(/<script[\s\S]*?<\/script>/g, ""))) {
        fail(`${label}/${rel}: contains undefined, [object, or NaN`);
      }
      const isLegal = rel === "impressum/index.html" || rel === "datenschutz/index.html";
      if (!isLegal && text.includes("\u2014")) {
        fail(`${label}/${rel}: contains em dash`);
      }
    }
  }

  if (isPreview) {
    const wrapperPath = path.join(baseDir, "index.html");
    if (!fs.existsSync(wrapperPath)) {
      fail(`${label}/index.html: missing preview wrapper`);
    } else {
      const wrapper = fs.readFileSync(wrapperPath, "utf8");
      if (!wrapper.startsWith("<!DOCTYPE html>")) {
        fail(`${label}/index.html: must start with <!DOCTYPE html>`);
      }
      if (!/<title>spanani\.de Vorschau<\/title>/i.test(wrapper)) {
        fail(`${label}/index.html: missing preview title`);
      }
      if (!/<meta[^>]+name=["']claude:search["']/i.test(wrapper)) {
        fail(`${label}/index.html: missing claude:search meta`);
      }
      if (!/<iframe[^>]+src=["']de\/index\.html["']/i.test(wrapper)) {
        fail(`${label}/index.html: missing iframe src="de/index.html"`);
      }
    }
  }

  const htmlCache = new Map();
  function readHtml(fullPath) {
    if (!htmlCache.has(fullPath)) {
      htmlCache.set(fullPath, fs.readFileSync(fullPath, "utf8"));
    }
    return htmlCache.get(fullPath);
  }

  for (const page of pages) {
    const pagePath = path.join(baseDir, page.file);
    if (!fs.existsSync(pagePath)) {
      fail(`${label}/${page.file}: missing page`);
      continue;
    }

    const html = readHtml(pagePath);

    if (!html.startsWith("<!DOCTYPE html>")) {
      fail(`${label}/${page.file}: must start with <!DOCTYPE html>`);
    }

    const htmlTagMatch = html.match(/<html\b[^>]*\blang=["']([^"']+)["']/i);
    if (!htmlTagMatch || htmlTagMatch[1] !== page.lang) {
      fail(`${label}/${page.file}: expected lang="${page.lang}", got "${htmlTagMatch ? htmlTagMatch[1] : "none"}"`);
    }

    const h1Matches = html.match(/<h1\b/gi) || [];
    if (h1Matches.length !== 1) {
      fail(`${label}/${page.file}: expected 1 <h1>, found ${h1Matches.length}`);
    }

    if (!/<title>[^<]+<\/title>/i.test(html)) {
      fail(`${label}/${page.file}: missing <title>`);
    }

    if (!/<meta[^>]+name=["']description["'][^>]+content=["'][^"']+["']/i.test(html)) {
      fail(`${label}/${page.file}: missing meta description`);
    }

    if (isPreview || page.is404) {
      if (!/<meta[^>]+name=["']robots["'][^>]+content=["']noindex["']/i.test(html)) {
        fail(`${label}/${page.file}: missing noindex meta`);
      }
    }

    // Check every href and src (outside <script> / <style> bodies).
    const strippedScripts = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    const attrRe = /\b(?:src|href)=["']([^"']+)["']/gi;
    const linkedFiles = new Set();

    for (const m of strippedScripts.matchAll(attrRe)) {
      const ref = m[1];
      if (
        ref.startsWith("http://") ||
        ref.startsWith("https://") ||
        ref.startsWith("mailto:") ||
        ref.startsWith("data:")
      ) {
        continue;
      }

      const resolved = resolveInternal(baseDir, page.file, ref);
      if (isAllowedOutside(resolved.cleanPath, Boolean(page.legal))) {
        continue;
      }

      if (!fs.existsSync(resolved.fullPath)) {
        fail(`${label}/${page.file}: broken reference "${ref}" -> ${resolved.targetRel}`);
        continue;
      }

      linkedFiles.add(resolved.targetRel);

      if (resolved.hash) {
        const targetHtml = readHtml(resolved.fullPath);
        const idEscaped = resolved.hash.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const idRe = new RegExp(`\\bid=["']${idEscaped}["']`, "i");
        if (!idRe.test(targetHtml)) {
          fail(`${label}/${page.file}: missing anchor #${resolved.hash} in ${resolved.targetRel}`);
        }
      }
    }

    if (page.pair && !linkedFiles.has(page.pair)) {
      fail(`${label}/${page.file}: does not link to paired page ${page.pair}`);
    }
  }
}

checkOutput("dist", DIST_DIR, LIVE_PAGES, { isPreview: false });
checkOutput("dist-preview", PREVIEW_DIR, PREVIEW_PAGES, { isPreview: true });

if (failures.length > 0) {
  for (const f of failures) {
    console.error("FAIL:", f);
  }
  process.exit(1);
}

console.log("PASS");
