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
    btnHands: "Zeiger",
    how: {
      title: "Der Schatten ist der Zeiger.",
      motion: "Er wandert einmal pro Minute ums Fenster, und die 60 Striche am Rand sind die Sekunden. Bei Stoppuhr und Timer zeigt er deren Sekunden.",
      calm: "Dein Gerät will weniger Bewegung, deshalb zeigt er hier nur die Minute. Die Sekunden laufen als Strich am Rand.",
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
      h24: "24 h",
      ms: "ms",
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
    btnHands: "Hands",
    how: {
      title: "The shadow is the hand.",
      motion: "It moves around the window once a minute, and the 60 marks on the edge are the seconds. In the stopwatch and the timer it shows their seconds.",
      calm: "Your device asks for less motion, so here it only shows the minute. The seconds run as a mark on the edge.",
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
      h24: "24 h",
      ms: "ms",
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
  }, helpers)
    .replace('content="#8a3fe0" media', 'content="#cdb4f5" media')
    .replace('content="#2b0f52" media', 'content="#1b0a33" media');

  const MODES = [["clock", w.clock], ["stopwatch", w.stopwatch.name], ["timer", w.timer.name], ["world", w.world.name], ["globe", w.globe.name]];
  const modesHtml = MODES
    .map(([id, name]) => `<button type="button" class="sun-mode" data-mode="${id}" aria-pressed="${id === "clock"}"><span class="sun-mode-name">${esc(name)}</span><span class="sun-mode-live" id="live-${id}"></span></button>`)
    .join("\n          ");
  const OPTIONS = [["btn-24h", w.display.h24], ["btn-ms", w.display.ms], ["btn-hands", w.btnHands], ["btn-fullscreen", w.display.fullscreen]];
  const optionsHtml = OPTIONS
    .map(([id, name]) => `<button type="button" class="sun-option" id="${id}" aria-pressed="false">${esc(name)}</button>`)
    .join("\n          ");

  const presetsHtml = [1, 5, 15, 25]
    .map((m, i) => `<button type="button" class="btn sun-btn" data-mins="${m}">${esc(w.timer.presets[i])}</button>`)
    .join("\n            ");
  const timerInput = (id, max, value, label, unit) =>
    `<label class="sun-unit"><input type="number" inputmode="numeric" id="${id}" min="0" max="${max}" value="${value}" aria-label="${esc(label)}"><span>${esc(unit)}</span></label>`;

  const factsHtml = [
    [w.data.zone, `<span id="data-zone">${esc(w.data.waiting)}</span>`],
    [w.data.utc, `<span id="data-utc">--:--:-- UTC</span>`],
    [w.data.unix, `<button type="button" class="sun-copy" id="data-epoch-btn"><span id="data-epoch">--</span></button>`],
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
    <section class="sun" id="sun" data-mode="clock" aria-label="${esc(w.h1)}">
      <canvas class="sun-canvas" id="sun-canvas" aria-hidden="true"></canvas>
      ${kit.renderTopbar({ pageId: "clock", lang, hasRequestSection: false }, helpers)}
      <h1 class="sr-only">${esc(w.h1)}</h1>
      <time class="sr-only" id="clock-sr-time"></time>
      <div class="sun-head">
        <button type="button" class="sun-place" id="btn-place" aria-haspopup="dialog"><b id="place-city">${esc(w.place.name)}</b><span id="place-zone"></span></button>
        <p class="sun-date"><b id="clock-now"></b><span id="clock-date">${esc(w.fallbackDate)}</span></p>
      </div>

      <div class="sun-face">
        <noscript><p>${esc(w.noscript)}</p></noscript>
        <div class="sun-box" id="sun-box"></div>
        <div class="sun-laps" id="sw-laps"></div>
        <div class="sun-world" id="world-list"></div>
        <div class="sun-globe" id="globe-wrap"><canvas id="globe-canvas" role="img" aria-label="${esc(w.globe.ariaLabel)}"></canvas></div>
      </div>

      <div class="sun-panel" id="p-stopwatch">
        <p class="sr-only" role="timer" id="sw-sr"></p>
        <div class="sun-actions">
          <button type="button" class="btn sun-btn sun-btn--main" id="btn-sw-start">${esc(w.stopwatch.start)}</button>
          <button type="button" class="btn sun-btn" id="btn-sw-lap">${esc(w.stopwatch.lap)}</button>
          <button type="button" class="btn sun-btn" id="btn-sw-reset">${esc(w.stopwatch.reset)}</button>
        </div>
      </div>

      <div class="sun-panel" id="p-timer">
        <p class="sr-only" role="timer" id="timer-sr"></p>
        <p class="sun-done" id="timer-done" role="status"></p>
        <div class="sun-actions" id="timer-setup">
          <div class="sun-units">
            ${timerInput("ti-h", 23, 0, w.timer.hoursLabel, w.timer.unitH)}
            ${timerInput("ti-m", 59, 5, w.timer.minutesLabel, w.timer.unitM)}
            ${timerInput("ti-s", 59, 0, w.timer.secondsLabel, w.timer.unitS)}
          </div>
          <div class="sun-presets" id="timer-presets">
            ${presetsHtml}
          </div>
        </div>
        <div class="sun-actions">
          <button type="button" class="btn sun-btn sun-btn--main" id="btn-timer-start">${esc(w.timer.start)}</button>
          <button type="button" class="btn sun-btn" id="btn-timer-reset">${esc(w.timer.reset)}</button>
        </div>
      </div>

      <p class="sun-drift" id="clock-drift">${esc(w.drift.waiting)}</p>

      <div class="sun-bar">
        <div class="sun-options" role="group" aria-label="${esc(w.display.name)}">
          ${optionsHtml}
        </div>
        <div class="sun-modes" role="group" aria-label="${esc(w.views)}">
          ${modesHtml}
        </div>
      </div>
    </section>

    <section class="sun-more">
      <div class="sun-how">
        <h2>${esc(w.how.title)}</h2>
        <p class="if-motion">${esc(w.how.motion)}</p>
        <p class="if-calm">${esc(w.how.calm)}</p>
        <p class="sun-keys"><b>${esc(w.how.keys)}</b> ${keysHtml}</p>
      </div>
      <div class="sun-day">
        <div class="sun-hours" id="day-hours" aria-hidden="true">${"<i></i>".repeat(24)}</div>
        <p><span aria-hidden="true">00:00</span><b id="day-share"></b><span aria-hidden="true">24:00</span></p>
      </div>
      <dl class="sun-facts" aria-label="${esc(w.data.name)}">
        ${factsHtml}
      </dl>
    </section>
  </main>

  <dialog class="sun-dialog" id="p-place" aria-labelledby="loc-place">
    <div class="sun-dialog-head">
      <h2 id="loc-place">${esc(w.place.locating)}</h2>
      <button type="button" class="sun-close" id="btn-place-close">${esc(w.close)}</button>
    </div>
    <p id="loc-zone"></p>
    <p id="loc-src"></p>
    <p id="loc-denied" hidden>${esc(w.place.denied)}</p>
    <label for="loc-manual">${esc(w.place.manualLabel)}</label>
    <select id="loc-manual">
      <option value="auto">${esc(w.place.autoOpt)}</option>
      <optgroup label="${esc(w.place.citiesGroup)}" id="loc-manual-cities"></optgroup>
      <option value="device" id="loc-manual-device">${esc(w.place.deviceOpt)}</option>
    </select>
    <div class="sun-actions">
      <button type="button" class="btn sun-btn sun-btn--main" id="btn-loc-gps">${esc(w.place.btnGps)}</button>
      <button type="button" class="btn sun-btn" id="btn-loc-refresh">${esc(w.place.btnRefresh)}</button>
    </div>
  </dialog>

  <section class="legal-footer-sec sun-footer">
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
