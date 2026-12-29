import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TOOL_TITLES } from "./content.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PAGES_DIR = path.join(__dirname, "pages");
const DEFAULT_OG_IMAGE = "https://spanani.de/assets/img/og/default.jpg";

const PAUSENKLAU_META_HEAD = `
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="Pausenklau">`;

const PAUSENKLAU_PWA_LINKS = `
  <link rel="manifest" href="/pausenklau/manifest.webmanifest">
  <link rel="apple-touch-icon" href="/pausenklau/icon-180.png">`;

// The visitor's data export must not leave the browser, so the browser itself refuses every request a script could make.
const WRAPPED_CSP = `
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'none'; form-action 'none'; base-uri 'none'">`;

const RUST_JSON_LD = `
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "Rust Raid Calculator",
    "url": "https://spanani.de/rust/",
    "description": "Calculate the cheapest explosives, sulfur and gunpowder needed to raid walls, doors and deployables in the game Rust.",
    "applicationCategory": "GameApplication",
    "operatingSystem": "Any",
    "offers": { "@type": "Offer", "price": "0" },
    "author": { "@type": "Person", "name": "spanani" }
  }
  </script>`;

const PAGES = [
  {
    id: "rust",
    file: "rust/index.html",
    lang: "en",
    title: "Rust Raid Calculator 2026 - Sulfur, C4, Rockets & Explo - spanani",
    description: "Rust raid calculator: pick walls, doors and deployables, choose your explosives, and get the cheapest raid path with C4, rocket, satchel, explosive ammo and beancan counts, sulfur, gunpowder and every raw material. Values marked ≈ are estimates.",
    lead: "Pick what you're raiding and what you can use, and get the cheapest way in. Vanilla values; anything marked ≈ is an estimate.",
    ogImage: "https://spanani.de/assets/img/og/rust.jpg",
    extraHead: RUST_JSON_LD,
    fragment: "rust.html"
  },
  {
    id: "tools",
    file: "tools/index.html",
    lang: "en",
    title: "Free tools for Discord and Minecraft - spanani",
    description: "Free browser tools for server owners: a Discord timestamp generator, a permissions calculator with invite links, an embed builder with webhook sending and a Minecraft MOTD generator.",
    lead: "Small tools for the things server owners do every week. They run in your browser, and nothing you type is sent to me.",
    ogImage: DEFAULT_OG_IMAGE,
    fragment: "tools.html"
  },
  {
    id: "timestamp",
    file: "tools/discord-timestamp/index.html",
    lang: "en",
    title: "Discord timestamp generator - spanani",
    description: "Pick a date and time and copy the Discord timestamp code for every format. Discord shows each one in the reader's own time zone.",
    lead: "Pick a date and time and copy the code. Discord shows it in each reader's own time zone and language, so \"8 pm\" means 8 pm for everyone who reads it.",
    ogImage: DEFAULT_OG_IMAGE,
    fragment: "timestamp.html"
  },
  {
    id: "permissions",
    file: "tools/discord-permissions/index.html",
    lang: "en",
    title: "Discord permissions calculator - spanani",
    description: "Tick the permissions your Discord bot needs and get the permissions integer and an invite link. Paste a number to see which permissions it contains.",
    lead: "Tick what your bot needs and get the permissions number and an invite link. Paste a number to see which permissions it contains.",
    ogImage: DEFAULT_OG_IMAGE,
    fragment: "permissions.html"
  },
  {
    id: "embed",
    file: "tools/discord-embed/index.html",
    lang: "en",
    title: "Discord embed builder - spanani",
    description: "Build a Discord embed with a live preview, copy the webhook JSON or send it straight to a channel. Runs in your browser.",
    lead: "Fill in what you need and watch the preview. Copy the JSON for your bot, or send the message straight to a channel through a webhook.",
    ogImage: DEFAULT_OG_IMAGE,
    fragment: "embed.html"
  },
  {
    id: "motd",
    file: "tools/minecraft-motd/index.html",
    lang: "en",
    title: "Minecraft MOTD generator - spanani",
    description: "Write your Minecraft server list message with color and format codes, see a preview and copy a ready server.properties line.",
    lead: "Write the message your server shows in the multiplayer list. Use & codes or the buttons, check the preview and copy the line for server.properties.",
    ogImage: DEFAULT_OG_IMAGE,
    fragment: "motd.html"
  },
  {
    id: "changelog",
    file: "changelog/index.html",
    lang: "en",
    title: "Changelog - spanani",
    description: "What changed on spanani.de since December 2025, from the first portfolio page to the clock, the Rust raid calculator, Pausenklau, the free tools and a party game.",
    lead: "Everything in this site's repository since the first upload in December 2025, newest first. I grouped the commits into changes you can see; experiments I deleted the same day and pure housekeeping are left out. Big visual changes come with a screenshot of how the site looked at the time.",
    ogImage: DEFAULT_OG_IMAGE,
    fragment: "changelog.html"
  },
  {
    id: "botPrivacy",
    file: "bot/privacy/index.html",
    lang: "en",
    title: "Privacy Policy - Spanani Bot",
    description: "Privacy Policy for Spanani Bot, detailing minimal data collection, GDPR compliance, and right to erasure.",
    lead: "Spanani Bot, last updated October 28, 2026, version 2.1.",
    ogImage: DEFAULT_OG_IMAGE,
    mainClass: "legal-body",
    fragment: "bot-privacy.html"
  },
  {
    id: "botTerms",
    file: "bot/terms/index.html",
    lang: "en",
    title: "Terms of Service - Spanani Bot",
    description: "Terms of Service for Spanani Bot, the official community and project management bot of spanani.de.",
    lead: "Spanani Bot, last updated October 28, 2026, effective immediately.",
    ogImage: DEFAULT_OG_IMAGE,
    mainClass: "legal-body",
    fragment: "bot-terms.html"
  },
  {
    id: "tennis",
    file: "tennis/index.html",
    lang: "de",
    title: "Tennis - spanani",
    description: "Zählt am Platz jeden Punkt mit, auch ohne Internet: Sätze, Spiele, Asse, Doppelfehler und Statistiken direkt auf dem Handy.",
    lead: "Zählt am Platz jeden Punkt mit, auch ohne Internet.",
    ogImage: "https://spanani.de/assets/img/og/tennis.jpg",
    fragment: "tennis.html"
  },
  {
    id: "pausenklau",
    file: "pausenklau/index.html",
    lang: "de",
    title: "Pausenklau - spanani",
    description: "Stundenplan hochladen und mitzählen, wie viel deine Lehrer überziehen oder früher Schluss machen: Live-Countdown, A/B-Wochen, Ferien je Bundesland und Rangliste.",
    lead: "Zähl mit, wie viel deine Lehrer überziehen oder früher Schluss machen. Mit Live-Countdown bis zur Klingel und Rangliste.",
    ogImage: "https://spanani.de/assets/img/og/pausenklau.jpg",
    extraHead: PAUSENKLAU_META_HEAD,
    liveExtraHead: PAUSENKLAU_PWA_LINKS,
    fragment: "pausenklau.html"
  },
  {
    id: "wrapped",
    file: "tiktok-wrapped/index.html",
    lang: "de",
    title: "TikTok Wrapped - spanani",
    description: "Dein TikTok-Jahr als Story: Datenexport auswählen und sehen, wie viele Videos, Stunden und Nächte es waren. Die Datei bleibt auf deinem Gerät.",
    lead: "Dein TikTok-Jahr in großen Zahlen. Wähl deinen Datenexport aus und schau dir die Story an. Die Datei bleibt auf deinem Gerät.",
    ogImage: "https://spanani.de/assets/img/og/wrapped.jpg",
    liveExtraHead: WRAPPED_CSP,
    extraScripts: ["wrapped.js"],
    fragment: "wrapped.html"
  }
];

export const TOOL_CHECKS = PAGES.map((p) => ({
  file: p.file,
  lang: p.lang,
  pair: null
}));

function parseFragment(raw) {
  const markers = ["style", "head", "main", "after", "script"];
  const parts = { style: "", head: "", main: "", after: "", script: "" };
  const re = /<!--@(style|head|main|after|script)-->/g;
  const hits = [...raw.matchAll(re)];

  if (hits.length === 0) {
    parts.main = raw.trim();
    return parts;
  }

  for (let i = 0; i < hits.length; i++) {
    const name = hits[i][1];
    const start = hits[i].index + hits[i][0].length;
    const end = i + 1 < hits.length ? hits[i + 1].index : raw.length;
    if (markers.includes(name)) {
      parts[name] = raw.slice(start, end).trim();
    }
  }
  return parts;
}

function copyDirFiles(srcDir, destDir, writeFileEnsureDir) {
  if (!fs.existsSync(srcDir)) return;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirFiles(srcPath, destPath, writeFileEnsureDir);
    } else {
      writeFileEnsureDir(destPath, fs.readFileSync(srcPath));
    }
  }
}

function buildPathMap(LIVE_PATHS, helpers) {
  const map = new Map();
  for (const [pageId, entry] of Object.entries(LIVE_PATHS)) {
    if (typeof entry === "string") {
      map.set(entry, helpers.href(pageId, "en"));
    } else {
      if (entry.en) map.set(entry.en, helpers.href(pageId, "en"));
      if (entry.de) map.set(entry.de, helpers.href(pageId, "de"));
    }
  }
  return map;
}

function rewriteHtmlRefs(html, { mode, id, fromDir, pathMap }) {
  let out = html;

  if (mode === "live" && id === "changelog") {
    out = out.replace(/<a\b[^>]*\bhref=["']\/party\/[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi, "$1");
  }

  if (mode !== "preview") return out;

  return out.replace(/\b(href|src)=["'](\/[^"']*)["']/gi, (full, attr, url) => {
    const hashIdx = url.indexOf("#");
    const rawPath = hashIdx === -1 ? url : url.slice(0, hashIdx);
    const hash = hashIdx === -1 ? "" : url.slice(hashIdx);

    if (pathMap.has(rawPath)) {
      return `${attr}="${pathMap.get(rawPath)}${hash}"`;
    }

    if (rawPath.startsWith("/rust/images/") || rawPath.startsWith("/assets/img/changelog/")) {
      const rel = path.posix.relative(fromDir, rawPath.slice(1));
      return `${attr}="${rel}${hash}"`;
    }

    return `${attr}="https://spanani.de${url}"`;
  });
}

function rewriteScriptRefs(scriptHtml, { mode, id, fromDir }) {
  if (mode !== "preview" || !scriptHtml) return scriptHtml;
  let out = scriptHtml;
  if (id === "pausenklau") {
    out = out.replace(/^.*navigator\.serviceWorker\.register.*\r?\n?/m, "");
  }
  const relRustImg = `${path.posix.relative(fromDir, "rust/images")}/`;
  return out.replace(/(['"])\/rust\/images\/\1/g, `$1${relRustImg}$1`);
}

export function buildToolPages(kit) {
  const { mode, outDir, ROOT, LIVE_PATHS, makeHelpers, buildHead, renderTopbar, renderFooter, fitAttrs, wdthForEm, writeFileEnsureDir, esc, T } = kit;

  copyDirFiles(
    path.join(ROOT, "assets", "pages", "rust", "images"),
    path.join(outDir, "rust", "images"),
    writeFileEnsureDir
  );
  copyDirFiles(
    path.join(ROOT, "assets", "pages", "changelog"),
    path.join(outDir, "assets", "img", "changelog"),
    writeFileEnsureDir
  );

  return PAGES.map((p) => {
    const helpers = makeHelpers(mode, p.file, kit.hashes);
    const fromDir = path.posix.dirname(p.file);
    const pathMap = buildPathMap(LIVE_PATHS, helpers);

    const rawFrag = fs.readFileSync(path.join(PAGES_DIR, p.fragment), "utf8");
    const parts = parseFragment(rawFrag);

    const styleExtra = parts.style ? `\n  ${parts.style}` : "";
    const liveExtra = mode === "live" && p.liveExtraHead ? p.liveExtraHead : "";
    const extraHead = `${p.extraHead || ""}${liveExtra}${styleExtra}`;

    const head = buildHead({
      mode,
      pageId: p.id,
      lang: p.lang,
      title: p.title,
      description: p.description,
      canonicalPath: LIVE_PATHS[p.id],
      paired: false,
      hasFit: true,
      extraCss: ["tools.css"],
      extraScripts: ["tools.js", ...(p.extraScripts || [])],
      extraHead,
      ogImage: p.ogImage
    }, helpers);

    const lines = TOOL_TITLES[p.id];
    const titleHtml = lines
      .map((line, i) => `<span class="fit-line" ${fitAttrs(line, wdthForEm(line, 5.5), i)}>${esc(line)}</span>`)
      .join("\n        ");

    const refCtx = { mode, id: p.id, fromDir, pathMap };
    const headPart = rewriteHtmlRefs(parts.head, refCtx);
    const mainPart = rewriteHtmlRefs(parts.main, refCtx);
    const afterPart = rewriteHtmlRefs(parts.after, refCtx);
    const scriptPart = rewriteScriptRefs(parts.script, refCtx);

    const mainClassAttr = p.mainClass ? ` class="${esc(p.mainClass)}"` : "";

    const body = `<body class="tool-page tool-${esc(p.id)}">
  <a class="skip-link" href="#main">${esc(T[p.lang].skip)}</a>

  <section class="field page-head tool-head">
    ${renderTopbar({ pageId: p.id, lang: p.lang, hasRequestSection: false, showLangSwitch: false }, helpers)}
    <div class="head-fit" id="poster-fit">
      <h1 class="poster-h1" id="poster-h1">
        ${titleHtml}
      </h1>
    </div>
    <p class="page-lead">${esc(p.lead)}</p>${headPart ? `\n    ${headPart}` : ""}
  </section>

  <main id="main"${mainClassAttr}>
    ${mainPart}
  </main>

  <section class="field legal-footer-sec">
    ${renderFooter({ pageId: p.id, lang: p.lang, showLangSwitch: false }, helpers)}
  </section>
${afterPart ? `\n  ${afterPart}` : ""}${scriptPart ? `\n  ${scriptPart}` : ""}
</body>`;

    return {
      file: p.file,
      html: `<!DOCTYPE html>\n<html lang="${p.lang}">\n${head}\n${body}\n</html>\n`
    };
  });
}
