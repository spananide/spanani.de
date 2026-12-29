export const CLOCK_CHECKS = [
  { file: "clock/index.html", lang: "en", pair: "de/uhr/index.html" },
  { file: "de/uhr/index.html", lang: "de", pair: "clock/index.html" }
];

const W = {
  de: {
    metaTitle: "Atomuhr: die genaue Uhrzeit",
    metaDescription: "Die genaue Uhrzeit von Zeitservern, für deinen Ort. Zeigt dir auch, wie weit dein Gerät daneben liegt. Mit Stoppuhr, Timer, Weltzeit und Globus.",
    titleBase: "Atomuhr",
    h1: "Atomuhr",
    noscript: "Diese Uhr braucht JavaScript, um sich mit den Zeitservern abzugleichen und die Uhrzeit zu zeigen.",
    fallbackDate: "Gerätezeit",
    dayShare: "{x} % vom Tag vorbei",
    close: "Schließen",
    dockLabel: "Werkzeuge",
    btnHands: "Zeiger",
    btnDigits: "Ziffern",
    drift: {
      ahead: "Dein Gerät geht {x} vor.",
      behind: "Dein Gerät geht {x} nach.",
      ok: "Dein Gerät geht genau.",
      waiting: "Ich frage die Zeitserver.",
      none: "Kein Zeitserver erreichbar. Das ist die Zeit deines Geräts.",
      hint: "Stell die automatische Uhrzeit an."
    },
    days: ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"],
    months: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
    stopwatch: {
      name: "Stoppuhr",
      start: "Start",
      pause: "Pause",
      lap: "Runde",
      reset: "Zurücksetzen",
      lapLabel: "Runde"
    },
    timer: {
      name: "Timer",
      start: "Start",
      pause: "Pause",
      resume: "Weiter",
      reset: "Zurücksetzen",
      done: "Fertig",
      hoursLabel: "Stunden",
      minutesLabel: "Minuten",
      secondsLabel: "Sekunden",
      unitH: "h",
      unitM: "min",
      unitS: "s",
      presets: ["1 min", "5 min", "15 min", "25 min"]
    },
    world: {
      name: "Weltzeit",
      yesterday: "gestern",
      tomorrow: "morgen"
    },
    globe: {
      name: "Globus",
      ariaLabel: "Globus mit Städten und ihren aktuellen Uhrzeiten. Alle Zeiten stehen auch unter Weltzeit."
    },
    place: {
      name: "Ort",
      locating: "Suche deinen Ort",
      srcGps: "Über GPS bestimmt",
      srcGpsAcc: "Über GPS bestimmt, auf {acc} m genau",
      srcIp: "Über deine IP-Adresse bestimmt",
      srcDevice: "Zeitzone deines Geräts",
      srcManual: "Von Hand gewählt",
      denied: "Standortzugriff ist im Browser blockiert. Erlaube ihn in den Seiteneinstellungen und drück auf Neu suchen.",
      btnGps: "GPS benutzen",
      btnRefresh: "Neu suchen",
      manualLabel: "Ort wählen",
      autoOpt: "Automatisch erkennen",
      citiesGroup: "Stadt wählen",
      deviceOpt: "Zeitzone des Geräts"
    },
    display: {
      name: "Anzeige",
      h24: "24 Stunden",
      ms: "Millisekunden",
      fullscreen: "Vollbild"
    },
    data: {
      name: "Daten",
      utc: "UTC",
      unix: "Unix-Zeit",
      server: "Zeitserver",
      accuracy: "Genauigkeit",
      zone: "Zeitzone",
      source: "Ort bestimmt über",
      sources: { gps: "GPS", ip: "IP-Adresse", device: "Gerät", manual: "deine Auswahl" },
      copied: "Kopiert",
      waiting: "Warte auf Antwort",
      none: "Kein Server erreichbar",
      unsynced: "Nicht abgeglichen",
      plusMinus: "±"
    },
    cities: {
      berlin: "Berlin",
      london: "London",
      newyork: "New York",
      sf: "San Francisco",
      tokyo: "Tokio",
      sydney: "Sydney",
      zurich: "Zürich",
      singapore: "Singapur",
      reykjavik: "Reykjavík",
      saopaulo: "São Paulo"
    }
  },
  en: {
    metaTitle: "Atomic clock: the exact time",
    metaDescription: "The exact time from time servers, for where you are. Also shows how far off your device is. With stopwatch, timer, world time and globe.",
    titleBase: "Atomic clock",
    h1: "Atomic clock",
    noscript: "This clock needs JavaScript to sync with the time servers and show the time.",
    fallbackDate: "Device clock",
    dayShare: "{x}% of the day gone",
    close: "Close",
    dockLabel: "Tools",
    btnHands: "Hands",
    btnDigits: "Digits",
    drift: {
      ahead: "Your device is {x} ahead.",
      behind: "Your device is {x} behind.",
      ok: "Your device is right on time.",
      waiting: "Asking the time servers.",
      none: "No time server answered. This is your device's own time.",
      hint: "Turn on automatic time."
    },
    days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    stopwatch: {
      name: "Stopwatch",
      start: "Start",
      pause: "Pause",
      lap: "Lap",
      reset: "Reset",
      lapLabel: "Lap"
    },
    timer: {
      name: "Timer",
      start: "Start",
      pause: "Pause",
      resume: "Resume",
      reset: "Reset",
      done: "Done",
      hoursLabel: "Hours",
      minutesLabel: "Minutes",
      secondsLabel: "Seconds",
      unitH: "h",
      unitM: "min",
      unitS: "s",
      presets: ["1 min", "5 min", "15 min", "25 min"]
    },
    world: {
      name: "World time",
      yesterday: "yesterday",
      tomorrow: "tomorrow"
    },
    globe: {
      name: "Globe",
      ariaLabel: "Globe with cities and their current times. All times are also listed under World time."
    },
    place: {
      name: "Place",
      locating: "Looking for your place",
      srcGps: "Found via GPS",
      srcGpsAcc: "Found via GPS, within {acc} m",
      srcIp: "Found via IP address",
      srcDevice: "Your device's timezone",
      srcManual: "Chosen by hand",
      denied: "Location access is blocked in your browser. Allow it in your site settings and press Refresh.",
      btnGps: "Use GPS",
      btnRefresh: "Refresh",
      manualLabel: "Choose a place",
      autoOpt: "Detect automatically",
      citiesGroup: "Pick a city",
      deviceOpt: "Device timezone"
    },
    display: {
      name: "Display",
      h24: "24 hours",
      ms: "Milliseconds",
      fullscreen: "Fullscreen"
    },
    data: {
      name: "Data",
      utc: "UTC",
      unix: "Unix time",
      server: "Time server",
      accuracy: "Accuracy",
      zone: "Time zone",
      source: "Place found via",
      sources: { gps: "GPS", ip: "IP address", device: "Device", manual: "your choice" },
      copied: "Copied",
      waiting: "Waiting for reply",
      none: "No server reachable",
      unsynced: "Not synced",
      plusMinus: "±"
    },
    cities: {
      berlin: "Berlin",
      london: "London",
      newyork: "New York",
      sf: "San Francisco",
      tokyo: "Tokyo",
      sydney: "Sydney",
      zurich: "Zurich",
      singapore: "Singapore",
      reykjavik: "Reykjavik",
      saopaulo: "São Paulo"
    }
  }
};

// Square-cornered line icons, 24 x 24.
const ICONS = {
  hands: '<path d="M4 4h16v16H4zM12 7.5V12l3.5 2.5"/>',
  stopwatch: '<path d="M9 2h6M12 2v4"/><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4"/>',
  timer: '<path d="M5 3h14M5 21h14M7.5 3v4l9 10v4M16.5 3v4l-9 10v4"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="4" ry="8.5"/><path d="M3.5 12h17"/>',
  world: '<path d="M3 6h9M16 6h5M3 12h9M16 12h5M3 18h9M16 18h5"/>',
  place: '<path d="M12 21.5C8 17.5 5 14 5 9.5a7 7 0 0 1 14 0c0 4.5-3 8-7 12zM10.5 8h3v3h-3z"/>',
  display: '<path d="M3 7h9M17 7h4M12 4.5h5v5h-5zM3 17h4M12 17h9M7 14.5h5v5H7z"/>',
  fullscreen: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'
};
const icon = (id) => `<svg class="dock-icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg>`;

function renderTool(id, name, contentHtml, w, esc) {
  return `<details name="tool" class="tool" id="p-${esc(id)}">
        <summary class="dock-item">${icon(id)}${id === "stopwatch" || id === "timer" ? `<span class="dock-kind" id="kind-${esc(id)}"></span>` : ""}<span class="dock-label">${esc(name)}</span></summary>
        <div class="tool-panel">
          <div class="tool-head"><h2 class="tool-name">${esc(name)}</h2><button type="button" class="tool-close">${esc(w.close)}</button></div>
          ${contentHtml}
        </div>
      </details>`;
}

function buildClockPage(kit, lang) {
  const file = lang === "en" ? "clock/index.html" : "de/uhr/index.html";
  const helpers = kit.makeHelpers(kit.mode, file, kit.hashes);
  const w = W[lang];
  const esc = kit.esc;
  const t = kit.T[lang];

  const head = kit.buildHead({
    mode: kit.mode,
    pageId: "clock",
    lang,
    title: w.metaTitle,
    description: w.metaDescription,
    canonicalPath: kit.LIVE_PATHS.clock[lang],
    paired: true,
    hasFit: true,
    extraCss: ["clock.css"],
    extraScripts: ["digits.js", "clock.js"],
    ogImage: "https://spanani.de/assets/img/og/clock.jpg"
  }, helpers).replace(/<meta name="theme-color"[^>]*>\s*<meta name="theme-color"[^>]*>/, '<meta name="theme-color" content="#16052e">');

  const stopwatchHtml = `
    <div class="cw-canvas-wrap" style="height:clamp(84px,16vw,160px);width:100%">
      <canvas id="sw-canvas" class="cw-digits-canvas" aria-hidden="true"></canvas>
    </div>
    <div class="cw-actions">
      <button type="button" class="btn band-open-btn" id="btn-sw-start">${esc(w.stopwatch.start)}</button>
      <button type="button" class="btn cw-btn-sec" id="btn-sw-lap">${esc(w.stopwatch.lap)}</button>
      <button type="button" class="btn cw-btn-sec" id="btn-sw-reset">${esc(w.stopwatch.reset)}</button>
    </div>
    <div class="cw-laps" id="sw-laps"></div>`;

  const presetMins = [1, 5, 15, 25];
  const presetsHtml = presetMins
    .map((m, i) => `<button type="button" class="btn cw-btn-sec" data-mins="${m}">${esc(w.timer.presets[i])}</button>`)
    .join("\n      ");

  const timerHtml = `
    <div class="cw-timer-inputs" id="timer-inputs">
      <label class="cw-ti-group">
        <input type="number" class="cw-ti-input" id="ti-h" min="0" max="23" value="0" aria-label="${esc(w.timer.hoursLabel)}">
        <span>${esc(w.timer.unitH)}</span>
      </label>
      <label class="cw-ti-group">
        <input type="number" class="cw-ti-input" id="ti-m" min="0" max="59" value="5" aria-label="${esc(w.timer.minutesLabel)}">
        <span>${esc(w.timer.unitM)}</span>
      </label>
      <label class="cw-ti-group">
        <input type="number" class="cw-ti-input" id="ti-s" min="0" max="59" value="0" aria-label="${esc(w.timer.secondsLabel)}">
        <span>${esc(w.timer.unitS)}</span>
      </label>
    </div>
    <div class="cw-presets" id="timer-presets">
      ${presetsHtml}
    </div>
    <div class="cw-canvas-wrap" id="timer-canvas-wrap" style="height:clamp(84px,16vw,160px);width:100%">
      <canvas id="timer-canvas" class="cw-digits-canvas" aria-hidden="true"></canvas>
    </div>
    <p class="cw-timer-done" id="timer-done" hidden>${esc(w.timer.done)}</p>
    <div class="cw-actions">
      <button type="button" class="btn band-open-btn" id="btn-timer-start">${esc(w.timer.start)}</button>
      <button type="button" class="btn cw-btn-sec" id="btn-timer-reset">${esc(w.timer.reset)}</button>
    </div>`;

  const worldHtml = `<div class="cw-world-list" id="world-list"></div>`;

  const globeHtml = `
    <div class="cw-globe-wrap" id="globe-wrap" style="width:100%;max-width:640px;aspect-ratio:1/1">
      <canvas id="globe-canvas" class="cw-globe-canvas" role="img" aria-label="${esc(w.globe.ariaLabel)}"></canvas>
    </div>`;

  const placeHtml = `
    <div class="cw-place-info">
      <p class="cw-place-name" id="loc-place">${esc(w.place.locating)}</p>
      <p class="cw-place-zone" id="loc-zone"></p>
      <p class="cw-place-src" id="loc-src"></p>
      <p class="cw-place-hint" id="loc-denied" hidden>${esc(w.place.denied)}</p>
    </div>
    <div class="cw-actions">
      <button type="button" class="btn band-open-btn" id="btn-loc-gps">${esc(w.place.btnGps)}</button>
      <button type="button" class="btn cw-btn-sec" id="btn-loc-refresh">${esc(w.place.btnRefresh)}</button>
    </div>
    <div class="cw-place-select">
      <label class="cw-field-label" for="loc-manual">${esc(w.place.manualLabel)}</label>
      <select id="loc-manual" class="cw-select">
        <option value="auto">${esc(w.place.autoOpt)}</option>
        <optgroup label="${esc(w.place.citiesGroup)}" id="loc-manual-cities"></optgroup>
        <option value="device" id="loc-manual-device">${esc(w.place.deviceOpt)}</option>
      </select>
    </div>`;

  const displayHtml = `
    <div class="cw-checks">
      <label class="cw-check"><input type="checkbox" id="cfg-24h" checked><span>${esc(w.display.h24)}</span></label>
      <label class="cw-check"><input type="checkbox" id="cfg-ms" checked><span>${esc(w.display.ms)}</span></label>
    </div>`;

  const dataHtml = [
    [w.data.zone, `<span id="data-zone">${esc(w.data.waiting)}</span>`],
    [w.data.utc, `<span id="data-utc">--:--:-- UTC</span>`],
    [w.data.unix, `<button type="button" class="cw-copy-btn" id="data-epoch-btn"><span id="data-epoch">--</span></button>`],
    [w.data.server, `<span id="data-server">${esc(w.data.waiting)}</span>`],
    [w.data.accuracy, `<span id="data-acc">${esc(w.data.waiting)}</span>`],
    [w.data.source, `<span id="data-source">${esc(w.data.waiting)}</span>`]
  ].map(([name, value]) => `<div class="hall-fact"><dt>${esc(name)}</dt><dd>${value}</dd></div>`).join("\n      ");

  const img = (name) => esc(helpers.asset(`img/clock/${name}`));
  const pair = `<i class="cube"></i><i class="cube"></i>`;
  const hand = (name) => `<span class="dial-shadow dial-shadow--${name}"><img src="${img(`${name}-shadow.webp`)}" data-hand="${name}" alt=""></span><img src="${img(`${name}.webp`)}" data-hand="${name}" alt="">`;

  const body = `<body>
  <a class="skip-link" href="#main">${esc(t.skip)}</a>

  <main id="main" class="hall" data-wide="${img("hall-wide.mp4")}" data-tall="${img("hall-tall.mp4")}">
    <picture class="hall-bg"><source media="(min-aspect-ratio: 1/1)" srcset="${img("hall-wide.webp")}"><img src="${img("hall-tall.webp")}" alt="" fetchpriority="high"></picture>
    ${kit.renderTopbar({ pageId: "clock", lang, hasRequestSection: false }, helpers).replace('class="topbar"', 'class="topbar hall-topbar"')}
    <section class="hall-stage" id="hall-stage" aria-label="${esc(w.h1)}">
      <h1 class="sr-only">${esc(w.h1)}</h1>
      <time class="sr-only" id="clock-sr-time"></time>
      <noscript><p>${esc(w.noscript)}</p></noscript>
      <div class="face">
      <button type="button" class="hall-place" id="btn-place"><b id="place-city">${esc(w.place.name)}</b> <span id="place-zone"></span></button>
      <div class="cubes" id="cubes" aria-hidden="true">
        <div class="cubes-h">${pair}</div>
        <div class="cubes-m">${pair}</div>
        <div class="cubes-s">
          <p class="cubes-side"><span id="ampm"></span><span id="ms"><b>0</b><b>0</b><b>0</b></span></p>
          ${pair}
        </div>
      </div>
      <div class="dial" id="dial" aria-hidden="true" hidden><img src="${img("dial.webp")}" alt="">${["hour", "minute", "second"].map(hand).join("")}</div>
      </div>
      <p class="hall-date" id="clock-date">${esc(w.fallbackDate)}</p>
      <div class="hall-day">
        <div class="daybar" id="daybar" aria-hidden="true"></div>
        <p><span aria-hidden="true">00:00</span><span id="day-share"></span><span aria-hidden="true">24:00</span></p>
      </div>
      <p class="hall-drift" id="clock-drift">${esc(w.drift.waiting)}</p>
    </section>

    <dl class="hall-facts" id="p-data" aria-label="${esc(w.data.name)}">
      ${dataHtml}
    </dl>

    <div class="dock" id="dock" role="group" aria-label="${esc(w.dockLabel)}">
      <button type="button" class="dock-item" id="btn-hands" aria-pressed="false">${icon("hands")}<span class="dock-label">${esc(w.btnHands)}</span></button>
      ${renderTool("stopwatch", w.stopwatch.name, stopwatchHtml, w, esc)}
      ${renderTool("timer", w.timer.name, timerHtml, w, esc)}
      ${renderTool("globe", w.globe.name, globeHtml, w, esc)}
      ${renderTool("world", w.world.name, worldHtml, w, esc)}
      ${renderTool("place", w.place.name, placeHtml, w, esc)}
      ${renderTool("display", w.display.name, displayHtml, w, esc)}
      <button type="button" class="dock-item" id="btn-fullscreen">${icon("fullscreen")}<span class="dock-label">${esc(w.display.fullscreen)}</span></button>
    </div>
  </main>

  <section class="field legal-footer-sec hall-footer">
    ${kit.renderFooter({ pageId: "clock", lang }, helpers)}
  </section>

  ${kit.jsonScript({ lang, clock: w })}
</body>`;

  return { file, html: `<!DOCTYPE html>\n<html lang="${lang}">\n${head}\n${body}\n</html>\n` };
}

export function buildClockPages(kit) {
  return [
    buildClockPage(kit, "en"),
    buildClockPage(kit, "de")
  ];
}
