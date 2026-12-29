const ClockCore = (() => {
  const LAND_STEP = 1.8;
  const LAND_BITS = "////7///8+f/H/7k/z/4j///f+B/4P//PwDyAf///wMAgAH/3/8/AAAQAP7//38AAMAAAPDz/w8AAAAAAAAP/x8AAACAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAHAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAAAAACAAAAAAAOAAAAAAAAAAAAAAAGAAAAAAAMABAAAAAAAAAAAAAAEEAAAAAAD4AAAAAAAAAAAAAAAAEAAAAAAA8AMAAAAAAAAAAAAACAABAAAAAAD+AQAAAAAAAAAAAAAfAAAAAAAAAPgDAAAAAAAAAAAAAPwBAAAAAAAAAP8BAAAAPAAAAACAB/8AAAAAAAAAAP4DAAAA+AEAAAAA/v8HAAAAAAAAAOB/AAAAgD8AAAAAgP//AQAAAAAAAADwfwAAAMB/AAAAAID//wMAAAAAAAAAwP8BAAAA/wEAAAAA/P8/AAAAAAAAAAD8PwAAAOD/MAAAAID//wcAAAAAAAAAAP7/AAAA4P8wAAAAAP//BwAAAAAAAAAA+P8DAADA/8MBAAAA4P8fAAAAAAAAAACA/38AAAD8PxgAAAAA+P8AAAAAAAAAAAD4/x8AAAD/Pw4AAAAA/H8AAAAAAAAAAAD+/x8AAAD/fxgAAAAA8GMAAAAAAAAAAAD8/z8AAAD8/yEAAAAAAI4AAAAAAAAAAADw//8DAADA/w8AAAAAAEAIAAAAAAAAAAAA//9/AAAA/P8AAAAAAFAACAAAAAAAAAAA8P//HwAAgP8/AAAAAGAAcIEAAAAAAAAAAPz//wcAAOD/DwAAAAACAPgQAAAAAAAAAAD+//8BAADw/wcAAADAAAI+AgAAAAAAAAAA//8PAAAA+P8HAAAA4LzBDgAAAAAAAAAABP//BwAAAPz/DwAAAGC8YwEAAAAAAAAAAAD+/wEAAAD8/x8AAAAwfAMAAAAAAAAAAAAA/P8BAAAA/P9/AAAAeDgAAAAAAAAAAAAAAPz/AAAAAf//fwAAADYwAAAAAAAAAAAAAAD+DwAAwN///38AAAEIEAEAAAAAAAAAAACg/wEAAPj///8fAEAAAeAAAAAAAAAAAAAAwj4AAAD/////BwAGIAIcAAAAAAAAAAAAIBAAAADw////hwBgQHJAAAAAAAAAAAAAgAMAAADA/////wCAA/ADAgAAAAAAAAAAgA8AAACA////vw8AB+AHAgAAAAAAAAAA+AMAAAAA////nz+AD/gBAQAAAAAAAAAAjwADAADA////8x/gBz9BAAAAAAAAAADwEAQAAAD8//+//wH//AMAAAAAAAAAAMADCgAAAPD//3/+B///fwQAAAAAAAAAwAcAAAAA8P//vz/B////AgAAAAAAAAD8AAEAAAD8///7w////x8AAAAAAAAA6A8IAAAA4P//7+f///9/AAAAAAAAAOi/CAAAAMD////7////PwAAAAAAAAD9/wEAAAD4fw7//////yEAAAAAAAD8/w8AAADgPwD+/////yAAAAAAAID//wcAAAD4B8L/////Dx0AAAAAAPz/PwAAAGBQ8H////8/YwAAAAAA/v8fAAAAPID85////zEAAAAAAPj//wEAAPDA89////93CAAAAAD4//8BAAB8yIHz////jwAAAADA//8PAACA1wf3////PwIAAADA//8fAADg//X8////BwAAAAD//z8FAOD///////8HAAAA4P//RwAA/P//////fwAAAMD//z8AAPb//////wcAAAD8//sDAJT//////x8CAAD+//4AACP+////fzAABPj/8AAAgv7///8fGADC/4cLAAD3////fxDA9//BgADg/f///z8B/v8PhQHg/f////8D//9lHAbu/////9///zmHge3///8///8zD4DP////47uM+AEO+v//AXAdPwDI/h8AuIYPAPEXAACMHwDwAAB0fwCAAAD0hwAAAOwhAAC4AQAAAAAAAAAA";

  const CITIES = [
    { id: "berlin", tz: "Europe/Berlin", lat: 52.52, lon: 13.4 },
    { id: "london", tz: "Europe/London", lat: 51.51, lon: -0.13 },
    { id: "newyork", tz: "America/New_York", lat: 40.71, lon: -74.01 },
    { id: "sf", tz: "America/Los_Angeles", lat: 37.77, lon: -122.42 },
    { id: "tokyo", tz: "Asia/Tokyo", lat: 35.68, lon: 139.69 },
    { id: "sydney", tz: "Australia/Sydney", lat: -33.87, lon: 151.21 },
    { id: "zurich", tz: "Europe/Zurich", lat: 47.38, lon: 8.54 },
    { id: "singapore", tz: "Asia/Singapore", lat: 1.35, lon: 103.82 },
    { id: "reykjavik", tz: "Atlantic/Reykjavik", lat: 64.15, lon: -21.94 },
    { id: "saopaulo", tz: "America/Sao_Paulo", lat: -23.55, lon: -46.63 }
  ];

  function pad(n, d = 2) {
    return String(n).padStart(d, "0");
  }

  // Only fractional stamps: whole-second fields can be up to 999 ms late.
  function parseServerTime(d) {
    if (!d || typeof d !== "object") return NaN;
    let iso = "";
    if (typeof d.dateTime === "string" && d.dateTime) {
      iso = d.dateTime.endsWith("Z") || /[+-]\d{2}:?\d{2}$/.test(d.dateTime)
        ? d.dateTime
        : d.dateTime + "Z";
    } else if (typeof d.utc_datetime === "string" && d.utc_datetime) {
      iso = d.utc_datetime;
    } else if (typeof d.date === "string" && d.date && typeof d.time === "string" && d.time) {
      iso = d.date + "T" + d.time + "Z";
    }
    if (!iso.includes(".")) return NaN;
    return Date.parse(iso.replace(/(\.\d{3})\d+/, "$1"));
  }

  function driftParts(ms, bound, lang = "en") {
    const abs = Math.abs(ms);
    if (abs <= Math.max(bound || 0, 5)) {
      return { dir: "ok", n: "", unit: "" };
    }
    const dir = ms > 0 ? "ahead" : "behind";
    if (abs < 1000) {
      return { dir, n: String(Math.round(abs)), unit: "ms" };
    }
    if (abs < 60000) {
      let n = (abs / 1000).toFixed(abs < 10000 ? 2 : 1);
      if (lang === "de") n = n.replace(".", ",");
      return { dir, n, unit: "s" };
    }
    if (abs < 3600000) {
      const m = Math.floor(abs / 60000);
      const s = Math.floor((abs % 60000) / 1000);
      return { dir, n: `${m} min ${s} s`, unit: "" };
    }
    const h = Math.floor(abs / 3600000);
    const m = Math.floor((abs % 3600000) / 60000);
    return { dir, n: `${h} h ${m} min`, unit: "" };
  }

  function decodeBase64(b64) {
    if (typeof atob === "function") return atob(b64);
    return Buffer.from(b64, "base64").toString("binary");
  }

  function decodeLand(b64 = LAND_BITS, step = LAND_STEP) {
    const bytes = decodeBase64(b64);
    const pts = [];
    const rows = Math.round(180 / step);
    let i = 0;
    for (let r = 0; r < rows; r += 1) {
      const lat = -90 + (r + 0.5) * step;
      const n = Math.max(1, Math.round((360 / step) * Math.cos((lat * Math.PI) / 180)));
      for (let k = 0; k < n; k += 1, i += 1) {
        if ((bytes.charCodeAt(i >> 3) >> (i & 7)) & 1) {
          pts.push([lat, -180 + ((k + 0.5) * 360) / n]);
        }
      }
    }
    return pts;
  }

  function isValidZone(z) {
    if (!z || typeof z !== "string") return false;
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: z });
      return true;
    } catch (_) {
      return false;
    }
  }

  function labelFromZone(z) {
    if (!z) return "";
    const seg = String(z).split("/").pop() || String(z);
    return seg.replace(/_/g, " ");
  }

  function formatOffset(ms) {
    const totalMin = Math.round(ms / 60000);
    const sign = totalMin >= 0 ? "+" : "-";
    const abs = Math.abs(totalMin);
    return "UTC" + sign + pad(Math.floor(abs / 60)) + ":" + pad(abs % 60);
  }

  function zoneOffsetMs(ts, zone) {
    const secTs = Math.trunc(ts / 1000) * 1000;
    const dtf = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
    const map = {};
    for (const p of dtf.formatToParts(new Date(secTs))) {
      if (p.type !== "literal") map[p.type] = p.value;
    }
    const asUTC = Date.UTC(+map.year, +map.month - 1, +map.day, +map.hour, +map.minute, +map.second);
    return asUTC - secTs;
  }

  function cityOnlyLabel(label) {
    if (!label) return "";
    return String(label).split(",")[0].trim();
  }

  // ---- Sun, moon and the colours of the sky ----
  const RAD = Math.PI / 180;
  const TILT = 23.4397 * RAD;
  const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180;
  const j2000 = (ts) => ts / 864e5 - 10957.5;

  // Short formulas (Astronomical Almanac): good to a fraction of a degree, a minute or two for sunrise.
  function sunSpot(d) {
    const m = (357.5291 + 0.98560028 * d) * RAD;
    const l = m + (1.9148 * Math.sin(m) + 0.02 * Math.sin(2 * m) + 0.0003 * Math.sin(3 * m) + 282.9372) * RAD;
    return { l: l / RAD, dec: Math.asin(Math.sin(TILT) * Math.sin(l)), ra: Math.atan2(Math.sin(l) * Math.cos(TILT), Math.cos(l)) / RAD };
  }

  function moonSpot(d) {
    const l = (218.316 + 13.176396 * d + 6.289 * Math.sin((134.963 + 13.064993 * d) * RAD)) * RAD;
    const b = 5.128 * Math.sin((93.272 + 13.22935 * d) * RAD) * RAD;
    return {
      l: l / RAD,
      dec: Math.asin(Math.sin(b) * Math.cos(TILT) + Math.cos(b) * Math.sin(TILT) * Math.sin(l)),
      ra: Math.atan2(Math.sin(l) * Math.cos(TILT) - Math.tan(b) * Math.sin(TILT), Math.cos(l)) / RAD
    };
  }

  // alt: degrees over the horizon. way: 0 when it rises, 0.5 at its highest, 1 when it sets.
  function seenFrom(spot, d, lat, lon) {
    const h = wrap(280.16 + 360.9856235 * d + lon - spot.ra);
    const up = Math.sin(lat * RAD) * Math.sin(spot.dec);
    const side = Math.cos(lat * RAD) * Math.cos(spot.dec);
    const alt = Math.asin(up + side * Math.cos(h * RAD)) / RAD;
    const edge = (Math.sin(-0.833 * RAD) - up) / side;
    const half = edge <= -1 ? 180 : edge >= 1 ? 0 : Math.acos(edge) / RAD;
    return { alt, h, half, way: 0.5 + h / (2 * (half || 60)) };
  }

  const sunAt = (ts, lat, lon) => seenFrom(sunSpot(j2000(ts)), j2000(ts), lat, lon);

  // phase: 0 new moon, 0.25 first quarter, 0.5 full moon.
  function moonAt(ts, lat, lon) {
    const d = j2000(ts);
    const moon = moonSpot(d);
    return { ...seenFrom(moon, d, lat, lon), phase: ((wrap(moon.l - sunSpot(d).l) + 360) % 360) / 360 };
  }

  // Sunrise and sunset around a local noon, or null where the sun stays up or down all day.
  function sunTimes(noon, lat, lon) {
    const top = noon - sunAt(noon, lat, lon).h * 239345;
    const edge = (side) => {
      let t = top;
      for (let i = 0; i < 3; i += 1) {
        const s = sunAt(t, lat, lon);
        if (s.half === 0 || s.half === 180) return null;
        t -= wrap(s.h - side * s.half) * 239345;
      }
      return t;
    };
    const rise = edge(-1);
    const set = edge(1);
    return rise && set ? { rise, set } : null;
  }

  // Sky colours by height of the sun: top, middle, low, horizon.
  const SKY = [
    [-18, "080319", "150843", "2a1470", "47249a"],
    [-9, "0f0533", "280f6b", "5a28b0", "9a46c4"],
    [-4, "1b0a42", "4322a0", "a04fc4", "ff9486"],
    [0, "25106a", "5f27bd", "d865bd", "ffb27c"],
    [7, "3b1ca6", "7440dc", "cf86e6", "ffd3bd"],
    [22, "4a25c6", "7a4eea", "b48ff9", "f0e2ff"],
    [62, "4f2ad4", "7d52ee", "b795fa", "efe4ff"]
  ].map(([alt, ...colors]) => [alt, colors.map((c) => [0, 2, 4].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2))]);

  // Four colours in linear light, 0 to 1.
  function skyColors(alt) {
    let i = 0;
    while (i < SKY.length - 2 && alt > SKY[i + 1][0]) i += 1;
    const f = Math.max(0, Math.min(1, (alt - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0])));
    return SKY[i][1].map((c, n) => c.map((v, k) => v + (SKY[i + 1][1][n][k] - v) * f));
  }

  const cssColor = (c) => `rgb(${c.map((v) => Math.round(Math.max(0, Math.min(1, v)) ** (1 / 2.2) * 255)).join(" ")})`;

  return {
    LAND_STEP,
    LAND_BITS,
    CITIES,
    pad,
    parseServerTime,
    driftParts,
    decodeLand,
    isValidZone,
    labelFromZone,
    formatOffset,
    zoneOffsetMs,
    cityOnlyLabel,
    sunAt,
    moonAt,
    sunSpot,
    sunTimes,
    skyColors,
    cssColor
  };
})();

if (typeof document === "undefined") {
  globalThis.ClockCore = ClockCore;
} else (() => {
  const {
    CITIES,
    pad,
    parseServerTime,
    driftParts,
    decodeLand,
    isValidZone,
    labelFromZone,
    formatOffset,
    zoneOffsetMs,
    cityOnlyLabel,
    sunAt,
    moonAt,
    sunSpot,
    sunTimes,
    skyColors,
    cssColor
  } = ClockCore;

  const $ = (s, root = document) => root.querySelector(s);
  const PAGE = JSON.parse(document.getElementById("page-data").textContent);
  const LANG = PAGE.lang === "de" ? "de" : "en";
  const W = PAGE.clock;

  const CFG_KEY = "spanani-watch-cfg";
  let CFG = { h24: true, ms: false, mode: "digital", loc: { mode: "auto" } };
  try {
    const saved = JSON.parse(localStorage.getItem(CFG_KEY));
    if (saved) {
      CFG = {
        h24: saved.h24 !== undefined ? Boolean(saved.h24) : true,
        ms: Boolean(saved.ms),
        mode: saved.mode === "analog" ? "analog" : "digital",
        loc: saved.loc && typeof saved.loc === "object" ? saved.loc : { mode: "auto" }
      };
    }
  } catch (_) {}

  function saveConfig() {
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify(CFG));
    } catch (_) {}
  }

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const setText = (el, text) => {
    if (el.textContent !== text) el.textContent = text;
  };

  // ---- Time ----
  let anchorTs = null;
  let anchorPerf = null;
  let syncBound = 0;
  let syncHost = "";
  let syncFailed = false;
  let lastSync = 0;

  // Server time plus what has passed since; without a server the clock of the device.
  function now() {
    if (anchorTs !== null) return Math.round(anchorTs + (performance.now() - anchorPerf));
    return Date.now();
  }

  // Until the place is known, the zone of the device counts.
  const DEVICE_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const offsetCache = { zone: null, second: -1, ms: 0 };
  function offsetAt(ts, zone = DEVICE_TZ) {
    const second = Math.floor(ts / 1000);
    if (offsetCache.zone !== zone || offsetCache.second !== second) {
      try {
        offsetCache.ms = zoneOffsetMs(second * 1000, zone);
      } catch (_) {
        offsetCache.ms = 0;
      }
      offsetCache.zone = zone;
      offsetCache.second = second;
    }
    return offsetCache.ms;
  }

  function localParts(ts, zone) {
    const offMs = offsetAt(ts, zone);
    const d = new Date(ts + offMs);
    return {
      offMs,
      year: d.getUTCFullYear(),
      month: d.getUTCMonth(),
      day: d.getUTCDate(),
      dow: d.getUTCDay(),
      h24: d.getUTCHours(),
      m: d.getUTCMinutes(),
      s: d.getUTCSeconds(),
      ms: d.getUTCMilliseconds()
    };
  }

  const cityName = (city) => W.cities[city.id] || labelFromZone(city.tz);
  const shownHour = (h) => (CFG.h24 ? h : h % 12 || 12);
  const half = (h) => (CFG.h24 ? "" : h >= 12 ? "PM" : "AM");

  function cityTime(ts, tz) {
    const p = localParts(ts, tz);
    return `${pad(shownHour(p.h24))}:${pad(p.m)}${half(p.h24) && ` ${half(p.h24)}`}`;
  }

  // ---- The picture ----
  const stage = $("#stage");
  const skyCanvas = $("#sky");
  const faceEl = $("#face");
  const worldEl = $("#world-list");
  const themeMeta = $('meta[name="theme-color"]');
  const SPOTS = { "Europe/Vienna": [48.21, 16.37], "Europe/Brussels": [50.85, 4.35], "Europe/Paris": [48.86, 2.35], "Europe/Istanbul": [41.01, 28.98] };
  const mix = (a, b, f) => a + (b - a) * f;
  const soft = (from, to, x) => {
    const f = Math.max(0, Math.min(1, (x - from) / (to - from)));
    return f * f * (3 - 2 * f);
  };
  let sky = null;
  let view = "clock";
  let size = { w: 1, h: 1 };
  let world = { rows: true, band: [0, 1], quiet: 0.55, cities: [] };
  let scene = null; // what is on screen
  let leaving = null; // what was there before the view changed
  let leftAt = 0;
  const CHANGE_MS = 1400;

  // Where the sky is seen from. Without coordinates the time zone gives a rough place.
  function standpoint() {
    const { tz = DEVICE_TZ, ...loc } = CFG.loc;
    if (typeof loc.lat === "number" && typeof loc.lon === "number") return { lat: loc.lat, lon: loc.lon, exact: true };
    const city = CITIES.find((c) => c.tz === tz);
    if (city) return { lat: city.lat, lon: city.lon, exact: true };
    if (SPOTS[tz]) return { lat: SPOTS[tz][0], lon: SPOTS[tz][1], exact: true };
    return { lat: 45, lon: offsetAt(now(), tz) / 24e4, exact: false };
  }

  function sceneNow() {
    const aspect = size.w / size.h;
    const across = (way) => mix(0.1, 0.9, way) * aspect;
    const room = aspect < 0.7 || size.h < 480 ? 0.7 : 1; // on phones the digits reach further down
    const ts = now();
    const { lat, lon } = standpoint();
    let { alt, way } = sunAt(ts, lat, lon);
    const moon = moonAt(ts, lat, lon);
    let moonOn = soft(-1, 3, moon.alt);
    if (view === "timer") {
      // High at the start, on the horizon at the end, night when the time is up.
      const left = timerFinished ? 0 : timerRunning || timerLeft ? timerMs() / (timerWhole || 1) : 1;
      alt = timerFinished ? -16 : mix(-5, 30, left);
      way = mix(1.02, 0.36, left);
      moonOn = 0;
    }
    if (view === "globe") {
      alt = -30;
      moonOn = 0;
    }
    return {
      alt,
      colors: skyColors(alt),
      sun: [across(way), 0.345 + (1 - Math.exp(-Math.max(alt, -9) / 12)) * 0.145 * room],
      moon: [across(moon.way), 0.365 + (1 - Math.exp(-Math.max(moon.alt, -3) / 14)) * 0.125 * room],
      moonOn,
      phase: moon.phase,
      drop: view === "globe" ? 1 : 0,
      mixed: view === "world" ? 1 : 0
    };
  }

  // The height at which the digits end
  function measureFace() {
    const box = (CFG.mode === "analog" && view === "clock" ? $("#dial") : timeEl).getBoundingClientRect();
    if (box.height) world.quiet = 1 - (box.bottom - stage.getBoundingClientRect().top) / size.h;
  }

  function between(a, b, f) {
    const out = { ...b };
    for (const k of ["alt", "moonOn", "drop", "mixed"]) out[k] = mix(a[k], b[k], f);
    for (const k of ["sun", "moon"]) out[k] = b[k].map((v, i) => mix(a[k][i], v, f));
    out.colors = skyColors(out.alt);
    return out;
  }

  function paintSky(t) {
    scene = sceneNow();
    if (leaving) {
      const f = calm.matches ? 1 : (t - leftAt) / CHANGE_MS;
      if (f >= 1) leaving = null;
      else scene = between(leaving, scene, soft(0, 1, f));
    }
    if (sky) sky.draw({ ...scene, ...world, time: calm.matches ? 60 : 60 + t / 1000 });
  }

  function paintBars() {
    const top = cssColor(scene.colors[0]);
    if (themeMeta.content !== top) themeMeta.content = top;
    if (!sky) stage.style.background = `linear-gradient(${cssColor(scene.colors[0])}, ${cssColor(scene.colors[1])} 45%, ${cssColor(scene.colors[2])} 66%, #150843 66%, #0f0533)`;
  }

  // ---- The digits ----
  const timeEl = $("#time");
  const hands = { hour: $("#hand-hour"), minute: $("#hand-minute"), second: $("#hand-second") };
  let timeKey = "";
  let slots = [];

  function slot(host, name) {
    const box = document.createElement("i");
    if (name) box.className = name;
    const text = document.createElement("u");
    box.append(text);
    host.append(box);
    return box;
  }

  // Builds the slots only when their number changes. After that only the text in them does.
  function layTime({ main, small, tiny = "", half: noon = "" }) {
    const key = `${main.map((g) => g.length)}|${small.length}|${tiny.length}|${noon}`;
    if (key === timeKey) return;
    timeKey = key;
    slots = [];
    const side = document.createElement("span");
    side.className = "side";
    timeEl.replaceChildren();
    main.forEach((group, g) => {
      if (g) slot(timeEl, "colon");
      for (let i = 0; i < group.length; i += 1) slots.push(slot(timeEl));
    });
    for (const [text, name] of [[small, "side-small"], [tiny, "side-tiny"]]) {
      if (!text) continue;
      const row = document.createElement("span");
      row.className = name;
      for (let i = 0; i < text.length; i += 1) slots.push(slot(row));
      side.append(row);
    }
    if (noon) {
      const row = document.createElement("span");
      row.className = "side-half";
      row.textContent = noon;
      side.append(row);
    }
    const first = document.createElement("span");
    first.className = "main";
    first.append(...timeEl.childNodes);
    timeEl.append(first, side);
    timeEl.style.setProperty("--digits", main.join("").length);
    timeEl.style.setProperty("--colons", main.length - 1);
  }

  // The old digit rises and fades, the new one follows.
  function roll(box, digit) {
    const [text, ...rest] = box.children;
    for (const r of rest) r.remove();
    const old = document.createElement("u");
    old.textContent = text.textContent;
    text.textContent = digit;
    box.append(old);
    const ease = "cubic-bezier(0.22, 0.8, 0.3, 1)";
    text.animate([{ opacity: 0, transform: "translateY(0.16em)" }, { opacity: 1, transform: "none" }], { duration: 620, easing: ease });
    old.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-0.16em)" }], { duration: 420, easing: ease }).finished.then(() => old.remove(), () => old.remove());
  }

  function faceNow() {
    if (view === "stopwatch") return msToFace(swMs());
    if (view === "timer") return msToFace(timerMs());
    const p = localParts(now(), CFG.loc.tz);
    return { main: [pad(shownHour(p.h24)), pad(p.m)], small: pad(p.s), tiny: CFG.ms && !calm.matches ? pad(p.ms, 3) : "", half: half(p.h24) };
  }

  function paintFace() {
    if (view === "world" || view === "globe") return;
    if (view === "clock" && CFG.mode === "analog") {
      const p = localParts(now(), CFG.loc.tz);
      const s = p.s + (calm.matches ? 0 : p.ms / 1000);
      hands.second.setAttribute("transform", `rotate(${(s * 6).toFixed(2)})`);
      hands.minute.setAttribute("transform", `rotate(${((p.m + s / 60) * 6).toFixed(2)})`);
      hands.hour.setAttribute("transform", `rotate(${(((p.h24 % 12) + p.m / 60 + s / 3600) * 30).toFixed(2)})`);
      return;
    }
    const face = faceNow();
    const fresh = timeKey;
    layTime(face);
    const text = [...face.main, face.small, face.tiny || ""].join("");
    const big = face.main.join("").length;
    slots.forEach((box, i) => {
      const old = box.firstChild.textContent;
      if (old === text[i]) return;
      if (i < big && view === "clock" && fresh === timeKey && old && !calm.matches) roll(box, text[i]);
      else box.firstChild.textContent = text[i];
    });
  }

  timeEl.addEventListener("click", (e) => {
    const box = e.target.closest("i");
    if (box && slots.includes(box) && !calm.matches) roll(box, box.firstChild.textContent);
  });

  // ---- The loop: digits every frame, the slow sky about twenty times a second ----
  let inView = true;
  let raf = 0;
  let calmTimer = 0;
  let skyAt = 0;

  function frame(t) {
    raf = requestAnimationFrame(frame);
    paintFace();
    if (leaving || t - skyAt > 45) {
      skyAt = t;
      paintSky(t);
    }
    if (view === "globe") paintGlobe();
  }

  function wake() {
    cancelAnimationFrame(raf);
    clearTimeout(calmTimer);
    if (document.hidden || !inView) return;
    paintFace();
    paintSky(performance.now());
    paintBars();
    if (view === "globe") paintGlobe();
    if (!calm.matches || (view === "stopwatch" && swRunning)) raf = requestAnimationFrame(frame);
    else calmTimer = setTimeout(wake, 1003 - (((now() % 1000) + 1000) % 1000));
  }

  // ---- Words around the face, once a second ----
  const dateEl = $("#clock-date");
  const nowEl = $("#clock-now");
  const driftEl = $("#clock-drift");
  const srTimeEl = $("#clock-sr-time");
  let minuteKey = "";
  let dayKey = "";
  let secondTimer = 0;

  const decimal = (text) => (LANG === "de" ? text.replace(".", ",") : text);

  function paintDrift() {
    if (anchorTs === null) {
      setText(driftEl, syncFailed ? W.drift.none : W.drift.waiting);
      return;
    }
    const ms = Date.now() - now();
    const parts = driftParts(ms, syncBound, LANG);
    if (parts.dir === "ok") {
      setText(driftEl, W.drift.ok);
      return;
    }
    const amount = document.createElement("strong");
    amount.textContent = parts.unit ? `${parts.n} ${parts.unit}` : parts.n;
    const [before, after] = W.drift[parts.dir].split("{x}");
    driftEl.replaceChildren(before, amount, after);
    if (Math.abs(ms) >= 5000) driftEl.append(` ${W.drift.hint}`);
  }

  // The whole day as a strip of its own skies, from midnight to midnight.
  function paintDay(p, place) {
    const spot = standpoint();
    const key = `${p.year}-${p.month}-${p.day}-${p.offMs}-${spot.lat}-${spot.lon}-${CFG.h24}-${place}`;
    if (key === dayKey) return;
    dayKey = key;
    const midnight = Date.UTC(p.year, p.month, p.day) - p.offMs;
    const stops = Array.from({ length: 97 }, (_, i) => {
      const c = skyColors(sunAt(midnight + i * 9e5, spot.lat, spot.lon).alt);
      return cssColor(c[1].map((v, k) => mix(v, c[2][k], 0.45)));
    });
    $("#day-strip").style.background = `linear-gradient(to right, ${stops.join(", ")})`;
    const times = spot.exact ? sunTimes(midnight + 432e5, spot.lat, spot.lon) : null;
    setText($("#day-rise"), times ? `${W.how.rise} ${cityTime(times.rise + 3e4, CFG.loc.tz)}` : "");
    setText($("#day-set"), times ? `${W.how.set} ${cityTime(times.set + 3e4, CFG.loc.tz)}` : "");
    setText($("#how-title"), place && spot.exact ? W.how.title.replace("{place}", place) : W.how.titleNoPlace);
  }

  function paintWords(force = false) {
    const loc = CFG.loc;
    const p = localParts(now(), loc.tz);
    paintDrift();
    const share = (p.h24 * 3600 + p.m * 60 + p.s) / 864;
    setText($("#day-share"), W.dayShare.replace("{x}", decimal(share.toFixed(1))));
    $("#day-now").style.left = `${share.toFixed(2)}%`;

    const key = `${p.year}-${p.month}-${p.day}-${p.h24}-${p.m}-${CFG.h24}-${loc.label || ""}-${p.offMs}-${view}-${CFG.mode}`;
    if (!force && key === minuteKey) return;
    minuteKey = key;
    dateEl.textContent = `${W.days[p.dow]}, ${p.day}${LANG === "de" ? "." : ""} ${W.months[p.month]} ${p.year}`;
    const city = cityOnlyLabel(loc.label);
    if (city) $("#btn-place").textContent = city;
    paintDay(p, city);
    const hhmm = cityTime(now(), loc.tz);
    nowEl.textContent = view === "clock" && CFG.mode === "digital" ? "" : hhmm;
    srTimeEl.setAttribute("datetime", `${pad(p.h24)}:${pad(p.m)}`);
    srTimeEl.textContent = hhmm;
    document.title = `${hhmm} - ${W.titleBase}`;
    if (view === "world") renderWorld();
  }

  function everySecond() {
    clearTimeout(secondTimer);
    // In a background tab only the title is in sight, and it changes once a minute.
    if (document.hidden) {
      paintWords();
      secondTimer = setTimeout(everySecond, 60003 - (now() % 60000));
      return;
    }
    paintWords();
    paintData();
    paintLive();
    if (scene) paintBars();
    secondTimer = setTimeout(everySecond, 1003 - (((now() % 1000) + 1000) % 1000));
  }

  // ---- Time servers ----
  async function sampleTime(url) {
    const p0 = performance.now();
    const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}_=${Math.random()}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000)
    });
    const ts = parseServerTime(await res.json());
    if (!Number.isFinite(ts)) throw new Error("bad time reply");
    const rtt = performance.now() - p0;
    return { url, ts, perf: p0 + rtt / 2, rtt };
  }

  function applySync(s) {
    anchorTs = s.ts;
    anchorPerf = s.perf;
    syncBound = Math.max(1, Math.round(s.rtt / 2));
    syncHost = new URL(s.url).hostname;
    syncFailed = false;
    lastSync = Date.now();
    everySecond();
    wake();
  }

  async function syncTime() {
    const urls = [
      "https://timeapi.io/api/Time/current/zone?timeZone=UTC",
      "https://gettimeapi.dev/v1/time?timezone=UTC",
      "https://worldtimeapi.org/api/timezone/Etc/UTC"
    ];
    let best = null;
    await Promise.allSettled(
      urls.map(async (url) => {
        for (let i = 0; i < 3; i += 1) {
          const s = await sampleTime(url);
          if (!best || s.rtt < best.rtt) {
            best = s;
            applySync(s);
          }
        }
      })
    );
    if (!best && anchorTs === null) {
      syncFailed = true;
      paintDrift();
      paintData();
    }
  }

  // ---- Place ----
  const deniedEl = $("#loc-denied");
  const manualEl = $("#loc-manual");
  const gpsBtn = $("#btn-loc-gps");
  const placeDialog = $("#p-place");

  function fetchJSON(url, ms) {
    return fetch(url, { cache: "no-store", signal: AbortSignal.timeout(ms) })
      .then((r) => r.json())
      .catch(() => null);
  }

  function getPosition(opts) {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) reject(new Error("no-geo"));
      else navigator.geolocation.getCurrentPosition(resolve, reject, opts);
    });
  }

  async function gpsAllowed() {
    try {
      return (await navigator.permissions.query({ name: "geolocation" })).state === "granted";
    } catch (_) {
      return false;
    }
  }

  async function resolveLocation({ allowPrompt = false } = {}) {
    if (CFG.loc.mode === "manual" || CFG.loc.mode === "device") {
      applyLocation();
      return;
    }
    deniedEl.hidden = true;

    let found = null;
    if (allowPrompt || (await gpsAllowed())) {
      try {
        const pos = await getPosition({ enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 });
        const lat = +pos.coords.latitude.toFixed(2);
        const lon = +pos.coords.longitude.toFixed(2);
        const data = await fetchJSON(`https://timeapi.io/api/TimeZone/coordinate?latitude=${lat}&longitude=${lon}`, 4000);
        if (data && isValidZone(data.timeZone)) {
          found = { mode: "auto", tz: data.timeZone, label: labelFromZone(data.timeZone), src: "gps", acc: Math.round(pos.coords.accuracy || 0), lat, lon, at: Date.now() };
        }
      } catch (e) {
        if (e && e.code === 1) deniedEl.hidden = false;
      }
    }
    if (!found) {
      const ip = await fetchJSON(`https://ipwho.is/?lang=${LANG}`, 3500);
      if (ip && ip.success && ip.timezone && isValidZone(ip.timezone.id)) {
        found = { mode: "auto", tz: ip.timezone.id, label: ip.city ? String(ip.city) : labelFromZone(ip.timezone.id), src: "ip", lat: ip.latitude, lon: ip.longitude, at: Date.now() };
      }
    }
    if (!found) {
      const tz = DEVICE_TZ;
      found = { mode: "auto", tz, label: labelFromZone(tz), src: "device", at: Date.now() };
    }
    CFG.loc = found;
    saveConfig();
    applyLocation();
  }

  const placeSource = () => (CFG.loc.mode === "manual" || CFG.loc.mode === "device" ? CFG.loc.mode : CFG.loc.src);

  function applyLocation() {
    const loc = CFG.loc;
    const src = placeSource();
    const label = cityOnlyLabel(loc.label) || labelFromZone(loc.tz);
    $("#loc-place").textContent = label || W.place.locating;
    $("#loc-zone").textContent = isValidZone(loc.tz) ? `${loc.tz}, ${formatOffset(offsetAt(now(), loc.tz))}` : "";
    $("#loc-src").textContent = {
      gps: loc.acc ? W.place.srcGpsAcc.replace("{acc}", String(loc.acc)) : W.place.srcGps,
      ip: W.place.srcIp,
      device: W.place.srcDevice,
      manual: W.place.srcManual
    }[src] || W.place.locating;
    gpsBtn.hidden = src === "gps";
    manualEl.value = loc.mode === "manual" ? loc.tz : loc.mode === "device" ? "device" : "auto";
    if (typeof loc.lat === "number" && typeof loc.lon === "number") turnGlobe(loc.lat, loc.lon);
    paintWords(true);
    paintData();
    wake();
  }

  for (const c of CITIES) $("#loc-manual-cities").append(new Option(cityName(c), c.tz));
  $("#loc-manual-device").textContent = `${W.place.deviceOpt} (${DEVICE_TZ})`;

  gpsBtn.addEventListener("click", () => {
    CFG.loc.mode = "auto";
    resolveLocation({ allowPrompt: true });
  });
  $("#btn-loc-refresh").addEventListener("click", () => resolveLocation());
  manualEl.addEventListener("change", () => {
    const v = manualEl.value;
    if (v === "auto") {
      CFG.loc = { mode: "auto" };
      saveConfig();
      resolveLocation();
      return;
    }
    if (v === "device") {
      const tz = DEVICE_TZ;
      CFG.loc = { mode: "device", tz, label: labelFromZone(tz), src: "device", at: Date.now() };
    } else {
      const city = CITIES.find((c) => c.tz === v);
      CFG.loc = { mode: "manual", tz: v, label: cityName(city), src: "manual", lat: city.lat, lon: city.lon, at: Date.now() };
    }
    saveConfig();
    applyLocation();
  });

  // ---- Durations ----
  function splitMs(ms) {
    const cs = Math.max(0, Math.floor(ms / 10));
    const s = Math.floor(cs / 100);
    return { h: Math.floor(s / 3600), m: Math.floor(s / 60) % 60, s: s % 60, cs: cs % 100 };
  }

  function msToFace(ms) {
    const { h, m, s, cs } = splitMs(ms);
    return { main: [...(h ? [pad(h)] : []), pad(m), pad(s)], small: pad(cs) };
  }

  function msToText(ms, fine) {
    const { h, m, s, cs } = splitMs(ms);
    return `${h ? `${pad(h)}:` : ""}${pad(m)}:${pad(s)}${fine ? decimal(`.${pad(cs)}`) : ""}`;
  }

  // ---- Stopwatch ----
  const swStartBtn = $("#btn-sw-start");
  const swLapsEl = $("#sw-laps");
  let swRunning = false;
  let swStart = 0;
  let swElapsed = 0;
  let swLaps = [];

  const swMs = () => (swRunning ? swElapsed + (Date.now() - swStart) : swElapsed);

  function renderLaps() {
    swLapsEl.replaceChildren(...swLaps.map((t, i) => {
      const row = document.createElement("div");
      row.className = "lap";
      const time = document.createElement("b");
      time.textContent = msToText(i ? t - swLaps[i - 1] : t, true);
      row.append(`${W.stopwatch.lapLabel} ${i + 1}`, time);
      return row;
    }).reverse());
    swLapsEl.scrollTop = 0;
    if (swLaps.length) swLapsEl.tabIndex = 0;
    else swLapsEl.removeAttribute("tabindex");
  }

  swStartBtn.addEventListener("click", () => {
    if (swRunning) swElapsed += Date.now() - swStart;
    else swStart = Date.now();
    swRunning = !swRunning;
    swStartBtn.textContent = swRunning ? W.stopwatch.pause : W.stopwatch.start;
    paintLive();
    wake();
  });

  $("#btn-sw-lap").addEventListener("click", () => {
    if (!swRunning) return;
    swLaps.push(swMs());
    renderLaps();
  });

  $("#btn-sw-reset").addEventListener("click", () => {
    swRunning = false;
    swElapsed = 0;
    swLaps = [];
    swStartBtn.textContent = W.stopwatch.start;
    renderLaps();
    paintLive();
    wake();
  });

  // ---- Timer ----
  const timerStartBtn = $("#btn-timer-start");
  const timerDoneEl = $("#timer-done");
  const timerSetup = $("#timer-setup");
  const timerInputs = ["#ti-h", "#ti-m", "#ti-s"].map((id) => $(id));
  let timerRunning = false;
  let timerFinished = false;
  let timerEnd = 0;
  let timerLeft = 0;
  let timerWhole = 0;
  let timerAlarm = 0;
  let audio = null;

  function timerInputMs() {
    const [h, m, s] = timerInputs.map((el) => Math.max(0, Math.min(Number(el.max), Math.floor(Number(el.value)) || 0)));
    return ((h * 60 + m) * 60 + s) * 1000;
  }

  function timerMs() {
    if (timerRunning) return Math.max(0, timerEnd - Date.now());
    if (timerFinished) return 0;
    return timerLeft || timerInputMs();
  }

  function playTone() {
    if (!audio) return;
    try {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, audio.currentTime);
      gain.gain.setValueAtTime(0.25, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + 0.8);
    } catch (_) {}
  }

  function setTimer(state) {
    clearTimeout(timerAlarm);
    timerRunning = state === "running";
    timerFinished = state === "done";
    timerDoneEl.textContent = timerFinished ? W.timer.done : "";
    timerSetup.hidden = state !== "idle";
    timerStartBtn.textContent = timerRunning ? W.timer.pause : state === "paused" ? W.timer.resume : W.timer.start;
    // The alarm has its own timeout, so that it also rings while the page is in the background.
    if (timerRunning) timerAlarm = setTimeout(checkTimer, Math.max(0, timerEnd - Date.now()));
    showView(view);
  }

  function checkTimer() {
    if (!timerRunning) return;
    if (Date.now() < timerEnd) {
      timerAlarm = setTimeout(checkTimer, timerEnd - Date.now());
      return;
    }
    timerLeft = 0;
    setTimer("done");
    playTone();
  }

  timerStartBtn.addEventListener("click", () => {
    if (timerRunning) {
      timerLeft = timerMs();
      setTimer("paused");
      return;
    }
    const ms = timerLeft || timerInputMs();
    if (ms <= 0) return;
    if (!timerLeft) timerWhole = ms;
    // Browsers only allow sound that a press has started.
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
    } catch (_) {}
    timerEnd = Date.now() + ms;
    setTimer("running");
  });

  $("#btn-timer-reset").addEventListener("click", () => {
    timerLeft = 0;
    setTimer("idle");
  });

  $("#timer-presets").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-mins]");
    if (!btn) return;
    ["0", btn.dataset.mins, "0"].forEach((v, i) => { timerInputs[i].value = v; });
    wake();
  });
  for (const el of timerInputs) el.addEventListener("input", wake);

  // A running stopwatch or timer shows its time on its own button while another view is open.
  function paintLive() {
    const sw = swMs();
    const timer = timerMs();
    const timerOn = timerRunning || timerLeft > 0;
    setText($("#live-stopwatch"), view !== "stopwatch" && sw > 0 ? msToText(sw) : "");
    setText($("#live-timer"), view === "timer" ? "" : timerFinished ? W.timer.done : timerOn ? msToText(Math.ceil(timer / 1000) * 1000) : "");
    setText($("#sw-sr"), msToText(sw));
    setText($("#timer-sr"), msToText(Math.ceil(timer / 1000) * 1000));
  }

  // ---- World time: one sky per city, from west to east ----
  function dayWord(ts, here, there) {
    const a = localParts(ts, here);
    const b = localParts(ts, there);
    const diff = Math.round((Date.UTC(b.year, b.month, b.day) - Date.UTC(a.year, a.month, a.day)) / 864e5);
    return diff === -1 ? W.world.yesterday : diff === 1 ? W.world.tomorrow : "";
  }

  function renderWorld() {
    const ts = now();
    const loc = CFG.loc;
    const spot = standpoint();
    const here = isValidZone(loc.tz) ? loc.tz : null;
    const cities = CITIES.filter((c) => c.tz !== here).map((c) => ({ name: cityName(c), tz: c.tz, lat: c.lat, lon: c.lon }));
    if (here) cities.push({ name: cityOnlyLabel(loc.label) || labelFromZone(here), tz: here, lat: spot.lat, lon: spot.lon, here: true });
    cities.sort((a, b) => zoneOffsetMs(ts, a.tz) - zoneOffsetMs(ts, b.tz) || a.lon - b.lon);
    worldEl.replaceChildren(...cities.map((c) => {
      const row = document.createElement("div");
      row.className = c.here ? "city city--here" : "city";
      const name = document.createElement("span");
      name.textContent = c.name;
      const time = document.createElement("b");
      const [clock, noon] = cityTime(ts, c.tz).split(" ");
      time.textContent = clock;
      if (noon) {
        const small = document.createElement("small");
        small.textContent = ` ${noon}`;
        time.append(small);
      }
      const word = document.createElement("small");
      word.textContent = here ? dayWord(ts, here, c.tz) : "";
      row.append(name, ...(word.textContent ? [word] : []), time);
      return row;
    }));
    world.cities = cities.map((c) => skyColors(sunAt(ts, c.lat, c.lon).alt));
    measureWorld();
  }

  function measureWorld() {
    const box = worldEl.getBoundingClientRect();
    if (!box.height) return;
    const top = stage.getBoundingClientRect().top;
    world.rows = getComputedStyle(worldEl).gridAutoFlow !== "column";
    world.band = [1 - (box.bottom - top) / size.h, 1 - (box.top - top) / size.h];
  }

  // ---- Globe: hangs in space, lit from where the sun really stands ----
  const globeCanvas = $("#globe-canvas");
  const g = globeCanvas.getContext("2d");
  let rotY = 0.32;
  let rotX = 0.18;
  let spin = 0;
  let drag = null;

  const clampTilt = (x) => Math.max(-1.05, Math.min(1.05, x));

  function onSphere(lat, lon) {
    const p = ((90 - lat) * Math.PI) / 180;
    const l = (lon * Math.PI) / 180;
    return [Math.sin(p) * Math.sin(l), Math.cos(p), Math.sin(p) * Math.cos(l)];
  }

  function turned([x, y, z]) {
    const cy = Math.cos(rotY);
    const sy = Math.sin(rotY);
    const x2 = x * cy + z * sy;
    const z2 = -x * sy + z * cy;
    const cx = Math.cos(rotX);
    const sx = Math.sin(rotX);
    return [x2, y * cx - z2 * sx, y * sx + z2 * cx];
  }

  function turnGlobe(lat, lon) {
    rotY = (-lon * Math.PI) / 180;
    rotX = clampTilt(((lat * Math.PI) / 180) * 0.6);
    spin = 0;
  }

  const landPts = decodeLand().map(([lat, lon]) => onSphere(lat, lon));

  // The point on earth the sun stands right above
  function sunPoint(ts) {
    const { dec, h } = { ...sunSpot(ts / 864e5 - 10957.5), ...sunAt(ts, 0, 0) };
    return onSphere((dec * 180) / Math.PI, -h);
  }

  function paintGlobe() {
    const w = globeCanvas.clientWidth;
    const h = globeCanvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (globeCanvas.width !== Math.round(w * dpr) || globeCanvas.height !== Math.round(h * dpr)) {
      globeCanvas.width = Math.round(w * dpr);
      globeCanvas.height = Math.round(h * dpr);
    }
    if (!drag && !calm.matches) rotY += spin;
    spin *= 0.92;

    const cx = w / 2;
    const cy = h / 2;
    const R = Math.max(1, Math.min(w, h) / 2 - 14);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);

    const ts = now();
    const point = sunPoint(ts);
    const lamp = turned(point);
    // A thin shine around the lit side, then the ball
    const air = g.createRadialGradient(cx + lamp[0] * R * 0.05, cy - lamp[1] * R * 0.05, R * 0.96, cx + lamp[0] * R * 0.05, cy - lamp[1] * R * 0.05, R * 1.07);
    air.addColorStop(0, "rgb(180 143 249 / 0.75)");
    air.addColorStop(1, "rgb(138 63 224 / 0)");
    g.fillStyle = air;
    g.beginPath();
    g.arc(cx, cy, R * 1.12, 0, Math.PI * 2);
    g.fill();
    const lit = lamp[2] > -0.35 ? 1 : 0.35;
    const ball = g.createRadialGradient(cx + lamp[0] * R * 0.85, cy - lamp[1] * R * 0.85, 0, cx + lamp[0] * R * 0.6, cy - lamp[1] * R * 0.6, R * 1.75);
    ball.addColorStop(0, lit === 1 ? "#6a3fd8" : "#241056");
    ball.addColorStop(0.45, lit === 1 ? "#4a25a8" : "#1c0b47");
    ball.addColorStop(1, "#12062f");
    g.fillStyle = ball;
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.fill();

    const dot = Math.max(0.8, R * 0.0082);
    const day = new Path2D();
    const dusk = new Path2D();
    const night = new Path2D();
    for (const pt of landPts) {
      const [x, y, z] = turned(pt);
      if (z <= 0.03) continue;
      const sun = pt[0] * point[0] + pt[1] * point[1] + pt[2] * point[2];
      const s = dot * (0.55 + 0.45 * z);
      const path = sun > 0.12 ? day : sun > -0.1 ? dusk : night;
      path.moveTo(cx + x * R + s, cy - y * R);
      path.arc(cx + x * R, cy - y * R, s, 0, Math.PI * 2);
    }
    g.fillStyle = "#6f45c9";
    g.fill(night);
    g.fillStyle = "#e58fd0";
    g.fill(dusk);
    g.fillStyle = "#f3eaff";
    g.fill(day);

    const loc = CFG.loc;
    const marks = [];
    const hasYou = typeof loc.lat === "number" && typeof loc.lon === "number";
    if (hasYou) marks.push({ you: true, name: cityOnlyLabel(loc.label) || labelFromZone(loc.tz), tz: loc.tz, at: turned(onSphere(loc.lat, loc.lon)) });
    const others = CITIES
      .filter((c) => !hasYou || Math.abs(c.lat - loc.lat) > 0.5 || Math.abs(c.lon - loc.lon) > 0.5)
      .map((c) => ({ you: false, name: cityName(c), tz: c.tz, at: turned(onSphere(c.lat, c.lon)) }))
      .sort((a, b) => b.at[2] - a.at[2]);
    marks.push(...others);

    // The own place comes last, on top of its neighbours.
    for (const m of [...others, ...marks.filter((x) => x.you)]) {
      if (m.at[2] < 0.05) continue;
      const r = m.you ? 6 : 3.5;
      g.beginPath();
      g.arc(cx + m.at[0] * R, cy - m.at[1] * R, r + 2, 0, Math.PI * 2);
      g.fillStyle = "#12062f";
      g.fill();
      g.beginPath();
      g.arc(cx + m.at[0] * R, cy - m.at[1] * R, r, 0, Math.PI * 2);
      g.fillStyle = m.you ? "#ffb27c" : "#ffffff";
      g.fill();
    }

    g.textBaseline = "middle";
    // Labels keep clear of each other and of the cities next door.
    const placed = marks.filter((m) => m.at[2] >= 0.05).map((m) => ({ x: cx + m.at[0] * R - 5, y: cy - m.at[1] * R - 5, w: 10, h: 10 }));
    for (const m of marks) {
      if (m.at[2] < 0.25) continue;
      g.font = `${m.you ? 700 : 500} 15px 'Atkinson Hyperlegible Next', system-ui, sans-serif`;
      const text = `${m.name}  ${cityTime(ts, m.tz)}`;
      const bw = g.measureText(text).width + 18;
      const bh = 26;
      const x = Math.max(0, Math.min(w - bw, cx + m.at[0] * R - bw / 2));
      const py = cy - m.at[1] * R;
      const y = [py - 14 - bh, py + 14].find((top) => top >= 0 && top + bh <= h
        && (m.you || !placed.some((b) => x < b.x + b.w + 4 && b.x < x + bw + 4 && top < b.y + b.h + 4 && b.y < top + bh + 4)));
      if (y === undefined) continue;
      placed.push({ x, y, w: bw, h: bh });
      g.fillStyle = "rgb(18 6 45 / 0.82)";
      g.fillRect(x, y, bw, bh);
      g.fillStyle = "#ffffff";
      g.fillText(text, x + 9, y + bh / 2 + 1);
    }
  }

  globeCanvas.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, y: e.clientY };
    spin = 0;
    globeCanvas.setPointerCapture(e.pointerId);
  });
  globeCanvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    spin = (e.clientX - drag.x) * 0.005;
    rotY += spin;
    rotX = clampTilt(rotX + (e.clientY - drag.y) * 0.003);
    drag = { x: e.clientX, y: e.clientY };
    if (calm.matches) paintGlobe();
  });
  for (const type of ["pointerup", "pointercancel"]) globeCanvas.addEventListener(type, () => { drag = null; });

  // ---- Live facts ----
  const epochBtn = $("#data-epoch-btn");
  let copiedUntil = 0;

  function paintData() {
    const ts = now();
    const loc = CFG.loc;
    setText($("#data-utc"), `${new Date(ts).toISOString().slice(11, 19)} UTC`);
    setText($("#data-epoch"), Date.now() < copiedUntil ? W.data.copied : String(Math.floor(ts / 1000)));
    setText($("#data-server"), syncHost || (syncFailed ? W.data.none : W.data.waiting));
    setText($("#data-acc"), anchorTs !== null ? `${W.data.plusMinus}${syncBound} ms` : syncFailed ? W.data.unsynced : W.data.waiting);
    if (isValidZone(loc.tz)) setText($("#data-zone"), `${loc.tz.replace(/_/g, " ")}, ${formatOffset(offsetAt(ts, loc.tz))}`);
    setText($("#data-source"), W.data.sources[placeSource()] || W.data.waiting);
  }

  epochBtn.addEventListener("click", () => {
    if (navigator.clipboard) navigator.clipboard.writeText(String(Math.floor(now() / 1000))).catch(() => {});
    copiedUntil = Date.now() + 1500;
    paintData();
    setTimeout(paintData, 1550);
  });

  // ---- Views, display and keys ----
  const modeBtns = [...document.querySelectorAll(".mode")];
  const displayDialog = $("#p-display");
  const options = { h24: $("#opt-24h"), ms: $("#opt-ms"), hands: $("#opt-hands"), full: $("#opt-fullscreen") };

  function showView(next) {
    if (next !== view && scene) {
      leaving = scene;
      leftAt = performance.now();
    }
    view = next;
    stage.dataset.mode = view;
    stage.toggleAttribute("data-hands", CFG.mode === "analog");
    for (const b of modeBtns) b.setAttribute("aria-pressed", String(b.dataset.mode === view));
    paintWords(true);
    paintLive();
    paintFace();
    measureFace();
    wake();
  }

  function paintOptions() {
    options.h24.checked = CFG.h24;
    options.ms.checked = CFG.ms;
    options.ms.closest(".option").hidden = calm.matches || CFG.mode === "analog";
    options.hands.checked = CFG.mode === "analog";
    options.full.checked = Boolean(document.fullscreenElement);
  }

  function setOption(change) {
    Object.assign(CFG, change);
    saveConfig();
    paintOptions();
    showView(view);
  }

  function toggleFullscreen() {
    if (!document.documentElement.requestFullscreen) return;
    (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}).finally(paintOptions);
  }

  const toggle = (dialog) => (dialog.open ? dialog.close() : dialog.showModal());
  for (const [button, dialog] of [["#btn-place", placeDialog], ["#btn-display", displayDialog]]) {
    $(button).addEventListener("click", () => toggle(dialog));
    $("[data-close]", dialog).addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
  }

  for (const b of modeBtns) b.addEventListener("click", () => showView(b.dataset.mode));
  options.h24.addEventListener("change", () => setOption({ h24: options.h24.checked }));
  options.ms.addEventListener("change", () => setOption({ ms: options.ms.checked }));
  options.hands.addEventListener("change", () => setOption({ mode: options.hands.checked ? "analog" : "digital" }));
  options.full.addEventListener("change", toggleFullscreen);
  options.full.closest(".option").hidden = !document.documentElement.requestFullscreen;
  document.addEventListener("fullscreenchange", paintOptions);

  const KEYS = { s: "stopwatch", t: "timer", g: "globe", w: "world" };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== "checkbox")) return;
    const k = e.key.toLowerCase();
    if (k === "l" && !displayDialog.open) toggle(placeDialog);
    else if (placeDialog.open || displayDialog.open) return;
    else if (k === "f") toggleFullscreen();
    else if (KEYS[k]) showView(view === KEYS[k] ? "clock" : KEYS[k]);
    else if (k === "escape") showView("clock");
  });

  // ---- Start, and what wakes or rests the page ----
  function resize() {
    const box = stage.getBoundingClientRect();
    if (!box.width || !box.height || (box.width === size.w && box.height === size.h)) return;
    size = { w: box.width, h: box.height };
    if (sky) sky.resize(size.w, size.h, window.devicePixelRatio || 1);
    if (view === "world") measureWorld();
    measureFace();
    wake();
  }

  sky = window.Sky ? window.Sky(skyCanvas) : null;
  if (sky) {
    skyCanvas.classList.add("is-on");
    skyCanvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
    skyCanvas.addEventListener("webglcontextrestored", () => {
      if (!sky.restart()) return;
      sky.resize(size.w, size.h, window.devicePixelRatio || 1);
      wake();
    });
  }

  new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].isIntersecting;
    wake();
  }).observe(stage);
  const watch = new ResizeObserver(resize);
  watch.observe(stage);
  watch.observe(worldEl);
  calm.addEventListener("change", () => {
    paintOptions();
    showView(view);
  });

  const placeIsOld = (ms) => CFG.loc.mode === "auto" && Date.now() - (CFG.loc.at || 0) > ms;
  document.addEventListener("visibilitychange", () => {
    everySecond();
    wake();
    if (document.hidden) return;
    if (Date.now() - lastSync > 60000) syncTime();
    if (placeIsOld(30 * 60 * 1000)) resolveLocation();
  });

  paintOptions();
  resize();
  applyLocation();
  showView("clock");
  everySecond();
  syncTime();
  setInterval(syncTime, 180000);
  if (!CFG.loc.tz || placeIsOld(12 * 3600 * 1000)) resolveLocation();
})();
