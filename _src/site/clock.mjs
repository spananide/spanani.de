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
    views: "Ansicht",
    clock: "Uhr",
    how: {
      title: "Der Himmel über {place}",
      titleNoPlace: "Der Himmel zu deiner Uhrzeit",
      text: "Sonne und Mond gehen hier auf und unter wie draußen, und der Himmel hat die Farbe, die zur Uhrzeit passt. Den Mond siehst du nur, wenn er wirklich aufgegangen ist, und in seiner echten Phase. Nur die Wolken sind erfunden, das Wetter kennt die Uhr nicht.",
      timer: "Beim Timer geht die Sonne unter, bis die Zeit um ist.",
      rise: "Sonnenaufgang",
      set: "Sonnenuntergang",
      keys: "Tasten",
      back: "zurück zur Uhr"
    },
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
      hands: "Zeiger statt Ziffern",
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
    views: "View",
    clock: "Clock",
    how: {
      title: "The sky over {place}",
      titleNoPlace: "The sky at your time of day",
      text: "Sun and moon rise and set here when they do outside, and the sky has the colour of the hour. You only see the moon when it has really risen, and in its real phase. Only the clouds are made up, the clock does not know the weather.",
      timer: "In the timer the sun goes down until the time is up.",
      rise: "Sunrise",
      set: "Sunset",
      keys: "Keys",
      back: "back to the clock"
    },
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
      hands: "Hands instead of digits",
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

// The dial for people who like hands better: 60 marks and three lines.
const DIAL = `<svg class="dial" id="dial" viewBox="-100 -100 200 200" aria-hidden="true">
          <g class="dial-marks">${Array.from({ length: 60 }, (_, i) => `<path d="M0-98V-${i % 5 ? 95 : 86}" transform="rotate(${i * 6})"${i % 5 ? "" : ' class="big"'}/>`).join("")}</g>
          <path class="dial-hour" id="hand-hour" d="M0 0V-52"/>
          <path class="dial-minute" id="hand-minute" d="M0 0V-80"/>
          <path class="dial-second" id="hand-second" d="M0 18V-92"/>
          <circle r="3.2"/>
        </svg>`;

function buildClockPage(kit, lang) {
  const file = lang === "en" ? "clock/index.html" : "de/uhr/index.html";
  const helpers = kit.makeHelpers(kit.mode, file, kit.hashes);
  const w = W[lang];
  const esc = kit.esc;
  const t = kit.T[lang];

  // The browser's own bars take the colour of the sky, so there is one theme colour and clock.js keeps it up to date.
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
    extraScripts: ["sky.js", "clock.js"],
    ogImage: "https://spanani.de/assets/img/og/clock.jpg"
  }, helpers)
    .replace(/\s*<meta name="theme-color"[^>]*dark\)">/, "")
    .replace(/<meta name="theme-color"[^>]*>/, '<meta name="theme-color" content="#2a1470">');

  const modesHtml = [["clock", w.clock], ["stopwatch", w.stopwatch.name], ["timer", w.timer.name], ["world", w.world.name], ["globe", w.globe.name]]
    .map(([id, name]) => `<button type="button" class="mode" data-mode="${id}" aria-pressed="${id === "clock"}"><span class="mode-name">${esc(name)}</span><span class="mode-live" id="live-${id}"></span></button>`)
    .join("\n          ");
  const presetsHtml = [1, 5, 15, 25]
    .map((m, i) => `<button type="button" class="btn sky-btn" data-mins="${m}">${esc(w.timer.presets[i])}</button>`)
    .join("\n            ");
  const timerInput = (id, max, value, label, unit) =>
    `<label class="unit"><input type="number" inputmode="numeric" id="${id}" min="0" max="${max}" value="${value}" aria-label="${esc(label)}"><span>${esc(unit)}</span></label>`;
  const option = (id, name) => `<label class="option"><input type="checkbox" id="${id}"><span>${esc(name)}</span></label>`;

  const factsHtml = [
    [w.data.zone, `<span id="data-zone">${esc(w.data.waiting)}</span>`],
    [w.data.utc, `<span id="data-utc">--:--:-- UTC</span>`],
    [w.data.unix, `<button type="button" class="copy" id="data-epoch-btn"><span id="data-epoch">--</span></button>`],
    [w.data.server, `<span id="data-server">${esc(w.data.waiting)}</span>`],
    [w.data.accuracy, `<span id="data-acc">${esc(w.data.waiting)}</span>`],
    [w.data.source, `<span id="data-source">${esc(w.data.waiting)}</span>`]
  ].map(([name, value]) => `<div><dt>${esc(name)}</dt><dd>${value}</dd></div>`).join("\n        ");
  const keysHtml = [["S", w.stopwatch.name], ["T", w.timer.name], ["W", w.world.name], ["G", w.globe.name], ["L", w.place.name], ["F", w.display.fullscreen], ["Esc", w.how.back]]
    .map(([key, name]) => `<span><kbd>${key}</kbd> ${esc(name)}</span>`)
    .join(" ");

  const body = `<body>
  <a class="skip-link" href="#main">${esc(t.skip)}</a>

  <main id="main">
    <section class="stage" id="stage" data-mode="clock" aria-label="${esc(w.h1)}">
      <canvas class="sky" id="sky" aria-hidden="true"></canvas>
      ${kit.renderTopbar({ pageId: "clock", lang, hasRequestSection: false }, helpers)}
      <h1 class="sr-only">${esc(w.h1)}</h1>
      <time class="sr-only" id="clock-sr-time"></time>

      <div class="face" id="face">
        <p class="where"><button type="button" class="where-place" id="btn-place" aria-haspopup="dialog">${esc(w.place.name)}</button><b id="clock-now"></b><span id="clock-date">${esc(w.fallbackDate)}</span></p>
        <noscript><p>${esc(w.noscript)}</p></noscript>
        <div class="time" id="time" aria-hidden="true"></div>
        ${DIAL}
        <div class="globe" id="globe"><canvas id="globe-canvas" role="img" aria-label="${esc(w.globe.ariaLabel)}"></canvas></div>
      </div>
      <div class="world" id="world-list"></div>

      <div class="low">
        <div class="panel" id="p-stopwatch">
          <p class="sr-only" role="timer" id="sw-sr"></p>
          <div class="buttons">
            <button type="button" class="btn sky-btn sky-btn--main" id="btn-sw-start">${esc(w.stopwatch.start)}</button>
            <button type="button" class="btn sky-btn" id="btn-sw-lap">${esc(w.stopwatch.lap)}</button>
            <button type="button" class="btn sky-btn" id="btn-sw-reset">${esc(w.stopwatch.reset)}</button>
          </div>
          <div class="laps" id="sw-laps"></div>
        </div>
        <div class="panel" id="p-timer">
          <p class="sr-only" role="timer" id="timer-sr"></p>
          <p class="done" id="timer-done" role="status"></p>
          <div class="buttons" id="timer-setup">
            <div class="units">
              ${timerInput("ti-h", 23, 0, w.timer.hoursLabel, w.timer.unitH)}
              ${timerInput("ti-m", 59, 5, w.timer.minutesLabel, w.timer.unitM)}
              ${timerInput("ti-s", 59, 0, w.timer.secondsLabel, w.timer.unitS)}
            </div>
            <div class="presets" id="timer-presets">
              ${presetsHtml}
            </div>
          </div>
          <div class="buttons">
            <button type="button" class="btn sky-btn sky-btn--main" id="btn-timer-start">${esc(w.timer.start)}</button>
            <button type="button" class="btn sky-btn" id="btn-timer-reset">${esc(w.timer.reset)}</button>
          </div>
        </div>
      </div>

      <div class="foot">
        <p class="drift" id="clock-drift">${esc(w.drift.waiting)}</p>
        <div class="modes" role="group" aria-label="${esc(w.views)}">
          ${modesHtml}
        </div>
        <button type="button" class="display-btn" id="btn-display" aria-haspopup="dialog">${esc(w.display.name)}</button>
      </div>
    </section>

    <section class="more">
      <div class="how">
        <h2 id="how-title">${esc(w.how.titleNoPlace)}</h2>
        <p>${esc(w.how.text)}</p>
        <p>${esc(w.how.timer)}</p>
      </div>
      <div class="day">
        <div class="day-strip" id="day-strip" aria-hidden="true"><i id="day-now"></i></div>
        <p class="day-words"><span id="day-rise"></span><b id="day-share"></b><span id="day-set"></span></p>
      </div>
      <dl class="facts" aria-label="${esc(w.data.name)}">
        ${factsHtml}
      </dl>
      <p class="keys"><b>${esc(w.how.keys)}</b> ${keysHtml}</p>
    </section>
  </main>

  <dialog class="sheet" id="p-place" aria-labelledby="loc-place">
    <div class="sheet-head">
      <h2 id="loc-place">${esc(w.place.locating)}</h2>
      <button type="button" class="close" data-close>${esc(w.close)}</button>
    </div>
    <p id="loc-zone"></p>
    <p id="loc-src"></p>
    <p id="loc-denied" hidden>${esc(w.place.denied)}</p>
    <label class="sheet-label" for="loc-manual">${esc(w.place.manualLabel)}</label>
    <select id="loc-manual">
      <option value="auto">${esc(w.place.autoOpt)}</option>
      <optgroup label="${esc(w.place.citiesGroup)}" id="loc-manual-cities"></optgroup>
      <option value="device" id="loc-manual-device">${esc(w.place.deviceOpt)}</option>
    </select>
    <div class="sheet-actions">
      <button type="button" class="btn sheet-btn sheet-btn--main" id="btn-loc-gps">${esc(w.place.btnGps)}</button>
      <button type="button" class="btn sheet-btn" id="btn-loc-refresh">${esc(w.place.btnRefresh)}</button>
    </div>
  </dialog>

  <dialog class="sheet" id="p-display" aria-labelledby="display-title">
    <div class="sheet-head">
      <h2 id="display-title">${esc(w.display.name)}</h2>
      <button type="button" class="close" data-close>${esc(w.close)}</button>
    </div>
    ${option("opt-24h", w.display.h24)}
    ${option("opt-ms", w.display.ms)}
    ${option("opt-hands", w.display.hands)}
    ${option("opt-fullscreen", w.display.fullscreen)}
  </dialog>

  <section class="legal-footer-sec clock-footer">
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
