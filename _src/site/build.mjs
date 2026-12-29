import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONTACT, DEMO_TEXT, FAQ, LINKS, META_PHOTOS, PROCESS, PROJECTS, REQUEST, SCENES, SERVICES, T } from "./content.mjs";
import { buildClockPages } from "./clock.mjs";
import { buildToolPages } from "./pages.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC_DIR = path.join(__dirname, "src");
const LEGAL_DIR = path.join(__dirname, "legal");
const ASSETS_SRC = path.join(ROOT, "assets");

const SRC_FILES = ["site.css", "site.js", "motion.js", "scenes.js", "scenes.css", "demos.js", "demos.css", "request.js", "logo3d.js", "digits.js", "sky.js", "clock.js", "clock.css", "tools.js", "tools.css", "wrapped.js"];
// Old page addresses stay, so existing links keep working. The clock is the only tool with a German twin.
const WIDTHS = JSON.parse(fs.readFileSync(path.join(__dirname, "widths.json"), "utf8"));
const GOOGLE_FONTS_URL = "https://fonts.googleapis.com/css2?family=Anybody:wdth,wght@50..150,100..900&family=Atkinson+Hyperlegible+Next:wght@400..700&display=swap";
const OG_IMAGE = "https://spanani.de/assets/img/og/default.jpg";

const LIVE_PATHS = {
  home: { en: "/", de: "/de/" },
  projects: { en: "/projects/", de: "/de/projekte/" },
  services: { en: "/services/", de: "/de/leistungen/" },
  contact: { en: "/contact/", de: "/de/kontakt/" },
  impressum: "/impressum/",
  datenschutz: "/datenschutz/",
  tools: "/tools/",
  changelog: "/changelog/",
  clock: { en: "/clock/", de: "/de/uhr/" },
  rust: "/rust/",
  tennis: "/tennis/",
  pausenklau: "/pausenklau/",
  wrapped: "/tiktok-wrapped/",
  timestamp: "/tools/discord-timestamp/",
  permissions: "/tools/discord-permissions/",
  embed: "/tools/discord-embed/",
  motd: "/tools/minecraft-motd/",
  botPrivacy: "/bot/privacy/",
  botTerms: "/bot/terms/"
};

const PREVIEW_FILES = {
  home: { en: "en.html", de: "de/index.html" },
  projects: { en: "projects/index.html", de: "de/projekte/index.html" },
  services: { en: "services/index.html", de: "de/leistungen/index.html" },
  contact: { en: "contact/index.html", de: "de/kontakt/index.html" },
  clock: { en: "clock/index.html", de: "de/uhr/index.html" }
};

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function jsonScript(data) {
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return `<script type="application/json" id="page-data">${json}</script>`;
}

function sha256Short(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex").slice(0, 8);
}

function writeFileEnsureDir(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
}

function wordEnds(word) {
  const row = WIDTHS[word];
  if (!Array.isArray(row) || row.length < 2) {
    throw new Error(`No width for ${word}, run tools/measure.mjs`);
  }
  return [row[0], row[row.length - 1]];
}

function emAt(word, wdth) {
  const [w0, w1] = wordEnds(word);
  return w0 + ((w1 - w0) * (wdth - 50)) / 100;
}

function wdthForEm(word, em) {
  const [w0, w1] = wordEnds(word);
  const wd = 50 + (100 * (em - w0)) / (w1 - w0);
  return Math.max(50, Math.min(150, wd));
}

function fitAttrs(word, wdth, i = 0, hero = true) {
  const [w0, w1] = wordEnds(word);
  const em = w0 + ((w1 - w0) * (wdth - 50)) / 100;
  const prefix = hero ? `data-hero-line data-w0="${w0}" data-w1="${w1}" ` : "";
  return `${prefix}style="--em:${em.toFixed(4)};--wd:${wdth.toFixed(2)};--i:${i}"`;
}

function copyAssets(outDir) {
  const siteAssetsDir = path.join(outDir, "assets", "site");
  const hashes = {};

  function copyItem(srcPath, relDest) {
    const destPath = path.join(siteAssetsDir, relDest);
    const buf = fs.readFileSync(srcPath);
    writeFileEnsureDir(destPath, buf);
    hashes[relDest.replace(/\\/g, "/")] = sha256Short(buf);
  }

  const posterFontB64 = fs.readFileSync(path.join(ASSETS_SRC, "fonts", "anybody-poster.woff2")).toString("base64");

  for (const file of SRC_FILES) {
    const srcPath = path.join(SRC_DIR, file);
    if (file === "digits.js") {
      const buf = Buffer.from(fs.readFileSync(srcPath, "utf8").replace("__DIGITS__", fs.readFileSync(path.join(__dirname, "digits.json"), "utf8")), "utf8");
      writeFileEnsureDir(path.join(siteAssetsDir, file), buf);
      hashes[file] = sha256Short(buf);
    } else if (file === "site.css") {
      const css = fs.readFileSync(srcPath, "utf8").replace("__POSTER_FONT__", posterFontB64);
      const buf = Buffer.from(css, "utf8");
      writeFileEnsureDir(path.join(siteAssetsDir, file), buf);
      hashes[file] = sha256Short(buf);
    } else {
      copyItem(srcPath, file);
    }
  }

  const fontsDir = path.join(ASSETS_SRC, "fonts");
  for (const file of fs.readdirSync(fontsDir)) {
    if (file.endsWith(".woff2") && file !== "anybody-poster.woff2") {
      copyItem(path.join(fontsDir, file), `fonts/${file}`);
    }
  }

  for (const p of PROJECTS) {
    if (p.img) {
      const file = `${p.img[0]}.webp`;
      copyItem(path.join(ASSETS_SRC, "projects", file), `img/projects/${file}`);
    }
  }

  for (const m of META_PHOTOS) {
    const file = `${m.id}.webp`;
    copyItem(path.join(ASSETS_SRC, "meta", file), `img/meta/${file}`);
  }

  for (const file of fs.readdirSync(path.join(ASSETS_SRC, "clock"))) copyItem(path.join(ASSETS_SRC, "clock", file), `img/clock/${file}`);
  copyItem(path.join(ASSETS_SRC, "logo-white.webp"), "img/logo-white.webp");
  copyItem(path.join(ASSETS_SRC, "logo-white-sheet.webp"), "img/logo-white-sheet.webp");
  copyItem(path.join(ASSETS_SRC, "mark.svg"), "img/mark.svg");

  return hashes;
}

function makeHelpers(mode, currentFile, hashes) {
  const fromDir = path.posix.dirname(currentFile);

  function href(pageId, lang) {
    if (mode === "live") {
      const entry = LIVE_PATHS[pageId];
      return typeof entry === "string" ? entry : entry[lang];
    }
    const targetFile = PREVIEW_FILES[pageId]?.[lang] || `${LIVE_PATHS[pageId].slice(1)}index.html`;
    return path.posix.relative(fromDir, targetFile);
  }

  function asset(name) {
    if (mode === "live") {
      const h = hashes[name];
      return h ? `/assets/site/${name}?v=${h}` : `/assets/site/${name}`;
    }
    return path.posix.relative(fromDir, `assets/site/${name}`);
  }

  function assetsBase() {
    if (mode === "live") return "/assets/site/";
    return `${path.posix.relative(fromDir, "assets/site")}/`;
  }

  return { href, asset, assetsBase };
}

function renderMarkSvg() {
  return `<svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><g transform="translate(3.4,3.7) scale(0.065)"><path fill="currentColor" fill-rule="evenodd" d="M 1 85.550 L 1 170.099 45.414 214.800 C 69.842 239.385, 90.098 259.768, 90.427 260.096 C 90.756 260.424, 81.124 270.774, 69.022 283.096 L 47.018 305.500 47.009 280.992 L 47 256.484 24 233.500 L 1 210.516 1 294.758 L 1 379 19.307 379 L 37.614 379 151.751 264.689 L 265.888 150.377 301.150 185.650 C 320.544 205.049, 336.206 221.134, 335.956 221.392 C 326.956 230.678, 284.700 273.491, 245.042 313.506 C 216.694 342.109, 190.474 368.659, 186.775 372.506 L 180.050 379.500 267.275 379.273 C 315.249 379.148, 362.038 379.035, 371.250 379.023 L 388 379 388 293.837 L 388 208.674 343.422 163.821 C 318.904 139.152, 298.992 118.563, 299.172 118.068 C 299.585 116.936, 340.785 75, 341.485 75 C 341.768 75, 342 85.628, 342 98.618 L 342 122.236 364.154 144.868 C 376.339 157.316, 386.689 167.650, 387.154 167.833 C 387.619 168.017, 388 130.554, 388 84.583 L 388 1 317.242 1 L 246.484 1 223.500 24 L 200.516 47 252.770 47 L 305.025 47 214.262 137.469 L 123.500 227.937 88.250 192.724 C 68.862 173.357, 53 157.237, 53 156.902 C 53 156.567, 86.862 122.187, 128.250 80.501 C 169.637 38.816, 204.088 3.875, 204.807 2.855 C 206.077 1.052, 203.240 1, 103.557 1 L 1 1 1 85.550 M 47.005 72.750 L 47.010 98.500 64.518 81 C 74.148 71.375, 85.430 59.788, 89.589 55.250 L 97.151 47 72.075 47 L 47 47 47.005 72.750 M 156.027 91.750 C 149.844 98.213, 132.798 115.538, 118.148 130.252 L 91.511 157.003 107.525 173.018 L 123.540 189.032 177.520 134.966 C 207.209 105.229, 231.687 80.697, 231.917 80.450 C 232.146 80.202, 217.694 80, 199.802 80 L 167.270 80 156.027 91.750 M 210.855 244.332 L 157.210 298.500 188.855 298.791 L 220.500 299.081 258.680 260.291 L 296.859 221.500 281.191 205.750 C 272.574 197.088, 265.293 190.037, 265.012 190.082 C 264.730 190.127, 240.360 214.539, 210.855 244.332 M 337.500 284.478 C 335.850 286.259, 324.379 297.905, 312.008 310.358 L 289.517 333 315.758 333 L 342 333 342 307 C 342 292.700, 341.663 281.054, 341.250 281.120 C 340.837 281.186, 339.150 282.697, 337.500 284.478 M 100.242 355.258 C 87.459 368.050, 77 378.737, 76.999 379.008 C 76.999 379.279, 91.511 379.383, 109.249 379.240 L 141.500 378.980 164.500 355.487 L 187.500 331.994 155.492 331.997 L 123.484 332 100.242 355.258" /></g></svg>`;
}

function renderTopbar({ pageId, lang, hasRequestSection, showLangSwitch = true }, { href }) {
  const t = T[lang];
  const other = t.other;
  const reqHref = hasRequestSection ? "#anfrage" : `${href("contact", lang)}#anfrage`;
  const navLabel = lang === "de" ? "Navigation" : "Navigation";

  return `<header class="topbar">
      <a class="brand" href="${esc(href("home", lang))}"${pageId === "home" ? ' aria-current="page"' : ""}>
        ${renderMarkSvg()}
        <span>spanani</span>
      </a>
      <nav class="top-nav" aria-label="${navLabel}">
        <a class="top-link" href="${esc(href("projects", lang))}"${pageId === "projects" ? ' aria-current="page"' : ""}>${esc(t.navProjects)}</a>
        <a class="top-link top-link--services" href="${esc(href("services", lang))}"${pageId === "services" ? ' aria-current="page"' : ""}>${esc(t.navServices)}</a>
        <a class="top-link" href="${esc(reqHref)}"${pageId === "contact" ? ' aria-current="page"' : ""}>${esc(t.navRequest)}</a>
        ${showLangSwitch ? `<a class="top-link top-link--lang" href="${esc(href(pageId, other))}" hreflang="${other}" lang="${other}" data-set-lang aria-label="${esc(t.otherName)}"><span class="lang-short" aria-hidden="true">${other.toUpperCase()}</span><span class="lang-full">${esc(t.otherName)}</span></a>` : ""}
      </nav>
    </header>`;
}

function renderFooter({ pageId, lang, showLangSwitch = true }, { href }) {
  const t = T[lang];
  const other = t.other;
  return `<footer class="footer">
      <a class="footer-link" href="${esc(href("impressum", lang))}">${esc(t.footer.imprint)}</a>
      <a class="footer-link" href="${esc(href("datenschutz", lang))}">${esc(t.footer.privacy)}</a>
      <a class="footer-link" href="${esc(href("clock", lang))}">${esc(t.footer.clock)}</a>
      <a class="footer-link" href="${esc(href("tools", lang))}">${esc(t.footer.tools)}</a>
      <a class="footer-link" href="${esc(href("changelog", lang))}">${esc(t.footer.changelog)}</a>
      <a class="footer-link" href="${esc(LINKS.github)}" target="_blank" rel="noopener">GitHub</a>
      <a class="footer-link" href="mailto:${esc(LINKS.mail)}">${esc(LINKS.mail)}</a>
      ${showLangSwitch ? `<a class="footer-link" href="${esc(href(pageId, other))}" hreflang="${other}" lang="${other}" data-set-lang>${esc(t.otherName)}</a>` : ""}
    </footer>`;
}

function renderBands(projects, lang, { asset, href }) {
  const t = T[lang];
  return projects
    .map((p) => {
      const rightLabel = p.kind[lang];
      let mediaHtml = "";

      if (p.demo) {
        mediaHtml = `<div class="band-demo" data-demo="${esc(p.demo)}"></div>`;
      } else if (p.img) {
        const [imgName, w, h] = p.img;
        const isWide = w / h > 1.7;
        const cls = isWide ? "band-img band-img--wide" : "band-img";
        mediaHtml = `<img class="${cls}" src="${esc(asset(`img/projects/${imgName}.webp`))}" alt="${esc(`${t.preview} ${p.name[lang]}`)}" width="${w}" height="${h}" decoding="async" loading="lazy">`;
      }

      const openHtml = p.page
        ? `<a class="btn band-open-btn" href="${esc(href(p.page, lang))}">${esc(t.open)}</a>`
        : p.url
          ? `<a class="btn band-open-btn" href="${esc(p.url)}" target="_blank" rel="noopener">${esc(t.open)}</a>`
          : "";

      return `<details name="p" class="band" id="p-${esc(p.id)}">
      <summary class="band-summary">
        <span class="band-name">${esc(p.name[lang])}</span>
        <span class="band-kind">${esc(rightLabel)}</span>
      </summary>
      <div class="band-content">
        ${mediaHtml}
        <div class="band-copy">
          <p class="band-line">${esc(p.line[lang])}</p>
          ${openHtml}
        </div>
      </div>
    </details>`;
    })
    .join("\n    ");
}

function buildHead({
  mode,
  pageId,
  lang,
  title,
  description,
  canonicalPath,
  paired = true,
  noindex = false,
  hasDemos = false,
  hasScenes = false,
  hasLogo3d = false,
  hasRequest = false,
  hasFit = true,
  isLiveEnHome = false,
  jsonLd = null,
  extraCss = [],
  extraScripts = [],
  extraHead = "",
  ogImage = OG_IMAGE
}, { asset }) {
  const faviconHref = mode === "live" ? "/favicon.svg" : asset("img/mark.svg");
  const canonicalUrl = `https://spanani.de${canonicalPath}`;

  let langRedirect = "";
  if (isLiveEnHome) {
    langRedirect = `<script>try{var l=localStorage.getItem("lang"),want=l==="de"||l==="en"?l:(navigator.language||"").toLowerCase().startsWith("de")?"de":"en",same=false;if(document.referrer){try{same=new URL(document.referrer).origin===location.origin}catch(e){}}if(want==="de"&&!same)location.replace("/de/"+location.hash)}catch(e){}</script>\n  `;
  }

  let alternates = "";
  if (paired) {
    const enUrl = `https://spanani.de${LIVE_PATHS[pageId].en}`;
    const deUrl = `https://spanani.de${LIVE_PATHS[pageId].de}`;
    alternates = `
  <link rel="alternate" hreflang="en" href="${esc(enUrl)}">
  <link rel="alternate" hreflang="de" href="${esc(deUrl)}">
  <link rel="alternate" hreflang="x-default" href="${esc(enUrl)}">`;
  }

  const robotsMeta = (mode === "preview" || noindex)
    ? '\n  <meta name="robots" content="noindex">'
    : "";

  const googleFonts = mode === "preview"
    ? `\n  <link rel="stylesheet" href="${esc(GOOGLE_FONTS_URL)}">`
    : "";

  const demosCss = hasDemos
    ? `\n  <link rel="stylesheet" href="${esc(asset("demos.css"))}">`
    : "";

  const scenesCss = hasScenes
    ? `\n  <link rel="stylesheet" href="${esc(asset("scenes.css"))}">`
    : "";

  const ldJson = jsonLd
    ? `\n  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
    : "";

  const scripts = [];
  if (hasLogo3d) scripts.push(`<script defer src="${esc(asset("logo3d.js"))}"></script>`);
  if (hasDemos) {
    scripts.push(`<script defer src="${esc(asset("digits.js"))}"></script>`);
    scripts.push(`<script defer src="${esc(asset("demos.js"))}"></script>`);
  }
  if (hasScenes) scripts.push(`<script defer src="${esc(asset("scenes.js"))}"></script>`);
  if (hasRequest) scripts.push(`<script defer src="${esc(asset("request.js"))}"></script>`);
  if (hasFit || hasDemos || hasScenes || hasRequest || paired) {
    scripts.push(`<script defer src="${esc(asset("site.js"))}"></script>`);
    scripts.push(`<script defer src="${esc(asset("motion.js"))}"></script>`);
  }

  for (const name of extraScripts) scripts.push(`<script defer src="${esc(asset(name))}"></script>`);
  const moreCss = extraCss.map((name) => `\n  <link rel="stylesheet" href="${esc(asset(name))}">`).join("");

  const canonicalTag = noindex && pageId === "404"
    ? ""
    : `\n  <link rel="canonical" href="${esc(canonicalUrl)}">`;

  return `<head>
  <meta charset="utf-8">
  ${langRedirect}<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#8a3fe0" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#2b0f52" media="(prefers-color-scheme: dark)">${robotsMeta}
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="icon" href="${esc(faviconHref)}" type="image/svg+xml">${canonicalTag}${alternates}
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonicalUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:image" content="${esc(ogImage)}">
  <link rel="preload" href="${esc(asset("fonts/anybody-var.woff2"))}" as="font" type="font/woff2" crossorigin>${googleFonts}
  <link rel="stylesheet" href="${esc(asset("site.css"))}">${demosCss}${scenesCss}${moreCss}${ldJson}${extraHead}
  ${scripts.join("\n  ")}
</head>`;
}

function buildPageData({ mode, lang, hashes, hasDemos = false, hasScenes = false, hasLogo3d = false, hasRequest = false }, helpers) {
  if (!hasDemos && !hasScenes && !hasLogo3d && !hasRequest) return "";

  const payload = {
    lang,
    assets: helpers.assetsBase()
  };

  if (mode === "live") {
    const v = {};
    if (hasLogo3d) {
      v["img/logo-white.webp"] = hashes["img/logo-white.webp"];
      v["img/logo-white-sheet.webp"] = hashes["img/logo-white-sheet.webp"];
    }
    if (hasDemos) {
      for (const m of META_PHOTOS) {
        v[`img/meta/${m.id}.webp`] = hashes[`img/meta/${m.id}.webp`];
      }
    }
    if (Object.keys(v).length > 0) payload.v = v;
  }

  if (hasDemos) {
    payload.demoText = DEMO_TEXT[lang];
    payload.metaPhotos = META_PHOTOS.map((m) => ({
      id: m.id,
      key: m.key,
      by: m.by,
      clue: m.clue,
      name: m.name[lang],
      why: m.why[lang]
    }));
  }

  if (hasScenes) {
    payload.scenes = {
      ...SCENES[lang],
      pageWidths: wordEnds(SCENES[lang].page)
    };
  }

  if (hasRequest) {
    payload.request = REQUEST[lang];
    // The Turnstile key only works on spanani.de, so the preview keeps the copy button.
    payload.contact = mode === "live" ? CONTACT : { ...CONTACT, siteKey: "" };
    payload.links = LINKS;
    payload.privacyHref = helpers.href("datenschutz", lang);
  }

  if (hasDemos || hasRequest) {
    payload.services = SERVICES.map((s) => ({
      id: s.id,
      name: s.name[lang],
      short: s.short[lang],
      ask: s.ask[lang]
    }));
  }

  return jsonScript(payload);
}

function buildHomePage(mode, lang, hashes) {
  const file = mode === "live" ? (lang === "en" ? "index.html" : "de/index.html") : PREVIEW_FILES.home[lang];
  const helpers = makeHelpers(mode, file, hashes);
  const { href } = helpers;
  const t = T[lang];
  const homeProjects = PROJECTS.filter((p) => p.home);
  const svcAnchors = ["websites", "discord-bots", "minecraft-mods"];

  const head = buildHead({
    mode,
    pageId: "home",
    lang,
    title: t.metaHome[0],
    description: t.metaHome[1],
    canonicalPath: LIVE_PATHS.home[lang],
    paired: true,
    hasDemos: true,
    hasLogo3d: true,
    hasRequest: true,
    hasFit: true,
    isLiveEnHome: mode === "live" && lang === "en",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Person",
      name: "spanani",
      url: "https://spanani.de/",
      sameAs: [LINKS.github]
    }
  }, helpers);

  const firstEm = emAt(t.words[0], 52);
  const wordsHtml = t.words
    .map((word, i) => {
      const wd = i === 0 ? 52 : wdthForEm(word, firstEm / 1.45);
      return `<span class="word-scroll"><span class="word-live"><span class="word-press"><a class="fit-line word-link" ${fitAttrs(word, wd, i)} href="${esc(href("services", lang))}#${svcAnchors[i]}">${esc(word)}</a></span></span></span>`;
    })
    .join("\n        ");

  const servicesHtml = SERVICES
    .map((s, i) => `<a class="services-link" href="${esc(href("services", lang))}#${esc(s.id)}"><strong>${esc(s.name[lang])}</strong></a>: ${esc(s.short[lang])}${i < SERVICES.length - 1 ? " " : ""}`)
    .join("");

  const body = `<body>
  <a class="skip-link" href="#main">${esc(t.skip)}</a>

  <section class="field poster" aria-label="spanani">
    ${renderTopbar({ pageId: "home", lang, hasRequestSection: true }, helpers)}

    <main id="main" class="poster-main">
      <div class="poster-fit" id="poster-fit">
        <h1 class="poster-h1" id="poster-h1">
          ${wordsHtml}
        </h1>
      </div>

      <div class="poster-foot">
        <div class="actions">
          <a class="btn btn-field-primary" href="#anfrage">${esc(t.ctaRequest)}</a>
          <a class="field-link" href="${esc(LINKS.discord)}" target="_blank" rel="noopener">${esc(t.ctaDiscord)}</a>
        </div>
        <logo-3d class="poster-logo" variant="white" aria-label="${esc(t.logoLabel)}"></logo-3d>
      </div>
    </main>
  </section>

  <section class="statement-sec" aria-label="spanani">
    <p class="statement">${esc(t.statement)}</p>
  </section>

  <section class="bands" aria-label="${esc(t.projectsTitle)}">
    ${renderBands(homeProjects, lang, helpers)}
    <a class="band band-more" href="${esc(href("projects", lang))}">
      <span class="band-summary">
        <span class="band-name">${esc(t.allProjects)}</span>
      </span>
    </a>
  </section>

  <section class="services-sec" aria-labelledby="services-heading">
    <h2 class="sr-only" id="services-heading">${esc(t.servicesTitle)}</h2>
    <p class="services-run">${servicesHtml}</p>
    <p class="services-price">${esc(t.price)}</p>
    <a class="services-all" href="${esc(href("services", lang))}">${esc(t.allServices)}</a>
  </section>

  <section class="field request-sec" id="anfrage" aria-label="${esc(t.contactTitle)}">
    <div class="request-mount" id="request-mount"></div>
    ${renderFooter({ pageId: "home", lang }, helpers)}
  </section>

  ${buildPageData({ mode, lang, hashes, hasDemos: true, hasLogo3d: true, hasRequest: true }, helpers)}
</body>`;

  return { file, html: `<!DOCTYPE html>\n<html lang="${lang}">\n${head}\n${body}\n</html>\n` };
}

function buildProjectsPage(mode, lang, hashes) {
  const file = mode === "live" ? (lang === "en" ? "projects/index.html" : "de/projekte/index.html") : PREVIEW_FILES.projects[lang];
  const helpers = makeHelpers(mode, file, hashes);
  const t = T[lang];

  const head = buildHead({
    mode,
    pageId: "projects",
    lang,
    title: t.metaProjects[0],
    description: t.metaProjects[1],
    canonicalPath: LIVE_PATHS.projects[lang],
    paired: true,
    hasDemos: true,
    hasRequest: true,
    hasFit: true
  }, helpers);

  const body = `<body>
  <a class="skip-link" href="#main">${esc(t.skip)}</a>

  <section class="field page-head">
    ${renderTopbar({ pageId: "projects", lang, hasRequestSection: true }, helpers)}
    <div class="head-fit" id="poster-fit">
      <h1 class="poster-h1" id="poster-h1">
        <span class="fit-line" ${fitAttrs(t.projectsTitle, wdthForEm(t.projectsTitle, 5.5))}>${esc(t.projectsTitle)}</span>
      </h1>
    </div>
    <p class="page-lead">${esc(t.projectsLead)}</p>
  </section>

  <main id="main">
    <section class="bands" aria-label="${esc(t.projectsTitle)}">
      ${renderBands(PROJECTS, lang, helpers)}
    </section>
  </main>

  <section class="field request-sec" id="anfrage" aria-label="${esc(t.contactTitle)}">
    <div class="request-mount" id="request-mount"></div>
    ${renderFooter({ pageId: "projects", lang }, helpers)}
  </section>

  ${buildPageData({ mode, lang, hashes, hasDemos: true, hasRequest: true }, helpers)}
</body>`;

  return { file, html: `<!DOCTYPE html>\n<html lang="${lang}">\n${head}\n${body}\n</html>\n` };
}

function buildServicesPage(mode, lang, hashes) {
  const file = mode === "live" ? (lang === "en" ? "services/index.html" : "de/leistungen/index.html") : PREVIEW_FILES.services[lang];
  const helpers = makeHelpers(mode, file, hashes);
  const { href } = helpers;
  const t = T[lang];
  const projectsById = new Map(PROJECTS.map((p) => [p.id, p]));

  const head = buildHead({
    mode,
    pageId: "services",
    lang,
    title: t.metaServices[0],
    description: t.metaServices[1],
    canonicalPath: LIVE_PATHS.services[lang],
    paired: true,
    hasScenes: true,
    hasRequest: true,
    hasFit: true
  }, helpers);

  const servicesHtml = SERVICES
    .map((s) => {
      const name = s.name[lang];
      const proofLinks = s.proof.map((id) => {
        if (id === "server") {
          return `<a href="${esc(LINKS.server)}" target="_blank" rel="noopener">${esc(t.ownServer)}</a>`;
        }
        const p = projectsById.get(id);
        if (!p) throw new Error(`Unknown proof project id "${id}" in service "${s.id}"`);
        return `<a href="${esc(href("projects", lang))}#p-${esc(p.id)}">${esc(p.name[lang])}</a>`;
      });
      return `<section class="svc-band" id="${esc(s.id)}">
      <div class="svc-head"><h2 class="svc-name"><span class="fit-line" ${fitAttrs(name, wdthForEm(name, 5.5), 0, false)}>${esc(name)}</span></h2></div>
      <div class="scene" data-scene="${esc(s.scene)}" aria-hidden="true" style="height:var(--scene-h,220px);overflow:hidden;position:relative"></div>
      <div class="svc-body">
        <p class="svc-long">${esc(s.long[lang])}</p>
        <p class="svc-proof">${esc(t.proof)} ${proofLinks.join(", ")}</p>
        <a class="btn band-open-btn" href="#anfrage" data-preselect="${esc(s.id)}">${esc(s.cta[lang])}</a>
      </div>
    </section>`;
    })
    .join("\n    ");

  const faqHtml = FAQ[lang]
    .map(([q, a]) => `<div class="faq-item"><h3 class="faq-q">${esc(q)}</h3><p class="faq-a">${esc(a)}</p></div>`)
    .join("\n        ");

  const body = `<body>
  <a class="skip-link" href="#main">${esc(t.skip)}</a>

  <section class="field page-head">
    ${renderTopbar({ pageId: "services", lang, hasRequestSection: true }, helpers)}
    <div class="head-fit" id="poster-fit">
      <h1 class="poster-h1" id="poster-h1">
        <span class="fit-line" ${fitAttrs(t.servicesTitle, wdthForEm(t.servicesTitle, 5.5))}>${esc(t.servicesTitle)}</span>
      </h1>
    </div>
    <p class="page-lead">${esc(t.servicesLead)}</p>
  </section>

  <main id="main">
    <div class="bands">
      ${servicesHtml}
    </div>

    <section class="process-sec" aria-labelledby="steps-heading">
      <h2 class="sec-h2" id="steps-heading">${esc(t.stepsTitle)}</h2>
      <p class="process">${esc(PROCESS[lang])}</p>
    </section>

    <section class="faq-sec" aria-labelledby="faq-heading">
      <h2 class="sec-h2" id="faq-heading">${esc(t.faqTitle)}</h2>
      <div class="faq-list">
        ${faqHtml}
      </div>
    </section>
  </main>

  <section class="field request-sec" id="anfrage" aria-label="${esc(t.contactTitle)}">
    <div class="request-mount" id="request-mount"></div>
    ${renderFooter({ pageId: "services", lang }, helpers)}
  </section>

  ${buildPageData({ mode, lang, hashes, hasScenes: true, hasRequest: true }, helpers)}
</body>`;

  return { file, html: `<!DOCTYPE html>\n<html lang="${lang}">\n${head}\n${body}\n</html>\n` };
}

function buildContactPage(mode, lang, hashes) {
  const file = mode === "live" ? (lang === "en" ? "contact/index.html" : "de/kontakt/index.html") : PREVIEW_FILES.contact[lang];
  const helpers = makeHelpers(mode, file, hashes);
  const t = T[lang];

  const head = buildHead({
    mode,
    pageId: "contact",
    lang,
    title: t.metaContact[0],
    description: t.metaContact[1],
    canonicalPath: LIVE_PATHS.contact[lang],
    paired: true,
    hasRequest: true,
    hasFit: true
  }, helpers);

  const body = `<body>
  <a class="skip-link" href="#main">${esc(t.skip)}</a>

  <section class="field page-head page-head--compact">
    ${renderTopbar({ pageId: "contact", lang, hasRequestSection: true }, helpers)}
    <div class="head-fit" id="poster-fit">
      <h1 class="poster-h1" id="poster-h1">
        <span class="fit-line" ${fitAttrs(t.contactTitle, wdthForEm(t.contactTitle, 5.5))}>${esc(t.contactTitle)}</span>
      </h1>
    </div>
  </section>

  <main id="main">
    <section class="field request-sec" id="anfrage" aria-label="${esc(t.contactTitle)}">
      <div class="request-mount" id="request-mount"></div>
      ${renderFooter({ pageId: "contact", lang }, helpers)}
    </section>
  </main>

  ${buildPageData({ mode, lang, hashes, hasRequest: true }, helpers)}
</body>`;

  return { file, html: `<!DOCTYPE html>\n<html lang="${lang}">\n${head}\n${body}\n</html>\n` };
}

function buildLegalPage(mode, pageId, fragmentName, hashes) {
  const file = `${pageId}/index.html`;
  const helpers = makeHelpers(mode, file, hashes);
  const raw = fs.readFileSync(path.join(LEGAL_DIR, fragmentName), "utf8");
  const h1Match = raw.match(/<h1>([\s\S]*?)<\/h1>/i);
  const h1Text = h1Match ? h1Match[1].trim() : pageId;
  const restHtml = h1Match ? raw.replace(h1Match[0], "").trim() : raw.trim();
  const title = `${h1Text} - spanani`;
  const description = pageId === "impressum"
    ? "Impressum von spanani.de."
    : "Datenschutzerklärung von spanani.de.";

  const head = buildHead({
    mode,
    pageId,
    lang: "de",
    title,
    description,
    canonicalPath: LIVE_PATHS[pageId],
    paired: false,
    hasFit: true
  }, helpers);

  const body = `<body>
  <a class="skip-link" href="#main">${esc(T.de.skip)}</a>

  <section class="field page-head page-head--compact">
    ${renderTopbar({ pageId, lang: "de", hasRequestSection: false, showLangSwitch: false }, helpers)}
    <div class="head-fit" id="poster-fit">
      <h1 class="poster-h1" id="poster-h1">
        <span class="fit-line" ${fitAttrs(h1Text, wdthForEm(h1Text, 5.5))}>${esc(h1Text)}</span>
      </h1>
    </div>
  </section>

  <main id="main" class="legal-body">
    ${restHtml}
  </main>

  <section class="field legal-footer-sec">
    ${renderFooter({ pageId, lang: "de", showLangSwitch: false }, helpers)}
  </section>
</body>`;

  return { file, html: `<!DOCTYPE html>\n<html lang="de">\n${head}\n${body}\n</html>\n` };
}

function build404Page(hashes) {
  const file = "404.html";
  const helpers = makeHelpers("live", file, hashes);
  const tDe = T.de;
  const tEn = T.en;

  const head = buildHead({
    mode: "live",
    pageId: "404",
    lang: "de",
    title: tDe.meta404[0],
    description: tDe.meta404[1],
    canonicalPath: "/404.html",
    paired: false,
    noindex: true,
    hasFit: true
  }, helpers);

  const body = `<body>
  <a class="skip-link" href="#main">${esc(tDe.skip)}</a>

  <section class="field nf-poster">
    ${renderTopbar({ pageId: "home", lang: "de", hasRequestSection: false, showLangSwitch: true }, helpers)}
    <main id="main" class="poster-main">
      <div class="poster-fit" id="poster-fit">
        <h1 class="poster-h1" id="poster-h1">
          <span class="fit-line" ${fitAttrs(tDe.nfTitle, 60)}>${esc(tDe.nfTitle)}</span>
        </h1>
      </div>
      <div class="nf-foot">
        <p class="page-lead">${esc(tDe.nfLead)} <span lang="en">${esc(tEn.nfLead)}</span></p>
        <div class="nf-actions">
          <a class="btn btn-field-primary" href="/de/">${esc(tDe.nfHome)}</a>
          <a class="btn btn-field-secondary" href="/" lang="en">${esc(tEn.nfHome)}</a>
        </div>
        ${renderFooter({ pageId: "home", lang: "de", showLangSwitch: true }, helpers)}
      </div>
    </main>
  </section>
</body>`;

  return { file, html: `<!DOCTYPE html>\n<html lang="de">\n${head}\n${body}\n</html>\n` };
}

function buildPreviewWrapper() {
  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>spanani.de Vorschau</title>
  <meta name="claude:search" content="Preview of a personal website for someone who builds websites, Discord bots and Minecraft mods. Poster type fills the first screen, projects open as colored bands and run live inside the page, and a fill-in sentence asks for a project. In German and English.">
  <style>
    html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; }
    iframe { display: block; width: 100%; height: 100%; border: 0; }
  </style>
</head>
<body>
  <iframe src="de/index.html" title="spanani.de Vorschau"></iframe>
</body>
</html>
`;
}

function buildMode(mode, outDir) {
  // Empty the folder instead of deleting it: Windows refuses that while any program has it open.
  fs.mkdirSync(outDir, { recursive: true });
  for (const name of fs.readdirSync(outDir)) fs.rmSync(path.join(outDir, name), { recursive: true, force: true });

  const hashes = copyAssets(outDir);
  const pages = [];

  for (const lang of ["en", "de"]) {
    pages.push(buildHomePage(mode, lang, hashes));
    pages.push(buildProjectsPage(mode, lang, hashes));
    pages.push(buildServicesPage(mode, lang, hashes));
    pages.push(buildContactPage(mode, lang, hashes));
  }

  pages.push(buildLegalPage(mode, "impressum", "impressum.html", hashes));
  pages.push(buildLegalPage(mode, "datenschutz", "datenschutz.html", hashes));
  // Everything a page module needs. Each returns [{ file, html }] and may copy its own extra files into outDir.
  const kit = { mode, outDir, hashes, ROOT, LIVE_PATHS, makeHelpers, buildHead, renderTopbar, renderFooter, fitAttrs, wdthForEm, wordEnds, jsonScript, writeFileEnsureDir, esc, T, LINKS };
  pages.push(...buildClockPages(kit), ...buildToolPages(kit));

  if (mode === "live") {
    pages.push(build404Page(hashes));
    // The flag quiz is its own small app and lives in /flags. It is copied only so check.mjs can follow links to it.
    fs.cpSync(path.join(ROOT, "..", "flags"), path.join(outDir, "flags"), { recursive: true });
    fs.cpSync(path.join(ROOT, "assets", "og"), path.join(outDir, "assets", "img", "og"), { recursive: true });
  } else {
    pages.push({ file: "index.html", html: buildPreviewWrapper() });
  }

  for (const { file, html } of pages) {
    writeFileEnsureDir(path.join(outDir, file), html);
  }
}

buildMode("live", path.join(ROOT, "dist"));
buildMode("preview", path.join(ROOT, "dist-preview"));
console.log("Built dist/ and dist-preview/");
