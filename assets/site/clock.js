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

  // ---- Geometry of the face. All sizes in a digit row are shares of the digit height. ----
  const GAP = 0.06;
  const COLON = 0.13;
  const AIR = 0.09;
  const SMALL = 0.4;
  const MIN_RATIO = 0.56;
  const MAX_RATIO = 0.8;
  const clampRatio = (r) => Math.max(MIN_RATIO, Math.min(MAX_RATIO, r));

  // Fixed slots for the big digit groups, the small pair behind them and the milliseconds, as large as the box allows:
  // everything in one row, or one group per row. A slot never depends on the digit in it, so nothing moves on a change.
  function timeLayout(groups, small, W, H) {
    const count = groups.reduce((a, b) => a + b, 0);
    const inner = groups.reduce((a, b) => a + (b - 1), 0) * GAP;
    const tail = small ? AIR + (small - 1) * GAP * SMALL : 0;

    const rowFixed = inner + (groups.length - 1) * (COLON + 2 * AIR) + tail;
    const rowDigits = count + small * SMALL;
    const rowRatio = clampRatio((W / H - rowFixed) / rowDigits);
    const rowH = Math.min(H, W / (rowFixed + rowDigits * rowRatio));

    const longest = Math.max(...groups);
    const stackUnits = groups.length + (groups.length - 1) * GAP + (small ? GAP + SMALL : 0);
    const stackFixed = (longest - 1) * GAP;
    const stackRatio = clampRatio(((W / H) * stackUnits - stackFixed) / longest);
    const stackH = Math.min(H / stackUnits, W / (stackFixed + longest * stackRatio));

    const stacked = groups.length > 1 && stackH * stackH * stackRatio > rowH * rowH * rowRatio;
    const h = stacked ? stackH : rowH;
    const w = h * (stacked ? stackRatio : rowRatio);
    const slots = [];
    const colons = [];
    const sh = h * SMALL;
    const sw = w * SMALL;
    const width = stacked ? h * stackFixed + longest * w : h * rowFixed + rowDigits * w;
    const height = stacked ? h * stackUnits : h;
    let x = (W - width) / 2;
    let y = (H - height) / 2;
    const left = x;

    groups.forEach((len, g) => {
      if (g && stacked) {
        x = left;
        y += h * (1 + GAP);
      } else if (g) {
        const size = h * COLON;
        x += h * AIR;
        colons.push({ x, y: y + h * 0.24, size }, { x, y: y + h * 0.63, size });
        x += size + h * AIR;
      }
      for (let i = 0; i < len; i += 1) {
        slots.push({ x, y, w, h, small: false });
        x += w + (i < len - 1 ? h * GAP : 0);
      }
    });

    if (stacked) {
      x = left;
      y += h * (1 + GAP);
    } else {
      x += h * AIR;
    }
    const sx = x;
    for (let i = 0; i < small; i += 1) {
      slots.push({ x, y, w: sw, h: sh, small: true });
      x += sw + (i < small - 1 ? sh * GAP : 0);
    }

    // Milliseconds and AM or PM: under the small pair in a row, beside it in a stack.
    const mh = h * 0.15;
    const mw = mh * 0.64;
    const mx = stacked ? x + h * AIR : sx;
    const my = stacked ? y + sh - mh : y + sh + h * AIR;
    const ms = [0, 1, 2].map((i) => ({ x: mx + i * (mw + mh * 0.12), y: my, w: mw, h: mh }));
    const ampm = { x: mx, y: stacked ? y : my + mh + h * AIR, size: mh * 1.25 };
    return { stacked, h, w, slots, colons, ms, ampm, box: { x: left, y: (H - height) / 2, w: width, h: height } };
  }

  // Where a line from (cx, cy) at each of the 60 seconds meets the edge of the W x H window.
  function rimPoints(W, H, cx, cy) {
    return Array.from({ length: 60 }, (_, i) => {
      const a = (i * Math.PI) / 30;
      const dx = Math.sin(a);
      const dy = -Math.cos(a);
      const tx = Math.abs(dx) < 1e-9 ? Number.POSITIVE_INFINITY : (dx > 0 ? W - cx : cx) / Math.abs(dx);
      const ty = Math.abs(dy) < 1e-9 ? Number.POSITIVE_INFINITY : (dy > 0 ? H - cy : cy) / Math.abs(dy);
      const t = Math.min(tx, ty);
      const edge = tx < ty ? (dx > 0 ? "right" : "left") : dy > 0 ? "bottom" : "top";
      return { x: cx + dx * t, y: cy + dy * t, edge };
    });
  }

  // The area an outline sweeps when it is pushed by (vx, vy): one four-cornered piece per edge, all turning the same
  // way, so that a nonzero fill joins them without seams or holes. Together with the shape itself that is its shadow.
  function sweep(contours, vx, vy, piece) {
    for (const pts of contours) {
      for (let i = 0, n = pts.length; i < n; i += 1) {
        let a = pts[i];
        let b = pts[(i + 1) % n];
        const turn = (b[0] - a[0]) * vy - (b[1] - a[1]) * vx;
        if (turn === 0) continue;
        if (turn < 0) [a, b] = [b, a];
        piece(a[0], a[1], b[0], b[1], b[0] + vx, b[1] + vy, a[0] + vx, a[1] + vy);
      }
    }
  }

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
    timeLayout,
    rimPoints,
    sweep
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
    timeLayout,
    rimPoints,
    sweep
  } = ClockCore;

  const $ = (s, root = document) => root.querySelector(s);
  const PAGE = JSON.parse(document.getElementById("page-data").textContent);
  const LANG = PAGE.lang === "de" ? "de" : "en";
  const W = PAGE.clock;

  const CFG_KEY = "spanani-watch-cfg";
  let CFG = { h24: true, ms: true, mode: "digital", loc: { mode: "auto" } };
  try {
    const saved = JSON.parse(localStorage.getItem(CFG_KEY));
    if (saved) {
      CFG = {
        h24: saved.h24 !== undefined ? Boolean(saved.h24) : true,
        ms: saved.ms !== undefined ? Boolean(saved.ms) : true,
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

  const offsetCache = { zone: null, second: -1, ms: 0 };
  function offsetAt(ts, zone) {
    if (!zone) return 0;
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

  // ---- The face: digits, dial and globe stand on the ground and throw the same shadow ----
  const sunEl = $("#sun");
  const boxEl = $("#sun-box");
  const canvas = $("#sun-canvas");
  const ctx = canvas.getContext("2d");
  const globeWrap = $("#globe-wrap");
  const FULL = Math.PI * 2;
  const RISE_MS = 620;
  let view = "clock";
  let inView = true;
  let raf = 0;
  let calmTimer = 0;
  let lastFrame = 0;
  let size = { w: 0, h: 0, scale: 1 };
  let colors = { ground: "#1b0a33", shade: "#8a3fe0", ink: "#ffffff" };
  let rim = [];
  let face = null;
  let faceKey = "";
  let shown = [];
  let risen = [];

  function readColors() {
    const cs = getComputedStyle(sunEl);
    colors = { ground: cs.backgroundColor, ink: cs.color, shade: getComputedStyle(canvas).color };
  }

  // digits.js draws onto a canvas; this stand-in for one keeps the outline instead.
  const outlines = new Map();
  function outline(digit, w, h) {
    const key = `${digit}|${w.toFixed(1)}|${h.toFixed(1)}`;
    let shape = outlines.get(key);
    if (shape) return shape;
    shape = [];
    let pts = null;
    const add = (x, y) => pts.push([x, y]);
    window.Digits.draw({
      beginPath() {},
      closePath() {},
      fill() {},
      moveTo(x, y) {
        pts = [];
        shape.push(pts);
        add(x, y);
      },
      lineTo: add,
      quadraticCurveTo(cx, cy, x, y) {
        const [x0, y0] = pts[pts.length - 1];
        for (let i = 1; i <= 16; i += 1) {
          const t = i / 16;
          const u = 1 - t;
          add(u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y);
        }
      }
    }, digit, 0, 0, w, h);
    const right = Math.max(...shape.flat().map((p) => p[0]));
    for (const p of shape.flat()) p[0] += (w - right) / 2;
    if (outlines.size > 60) outlines.clear();
    outlines.set(key, shape);
    return shape;
  }

  const moved = (shape, x, y) => shape.map((pts) => pts.map((p) => [p[0] + x, p[1] + y]));
  const block = (x, y, w, h) => [[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]];

  // A bar from r0 to r1 on the ray at angle a, w wide.
  function bar(cx, cy, a, r0, r1, w) {
    const s = Math.sin(a);
    const c = Math.cos(a);
    return [[[-w / 2, r0], [w / 2, r0], [w / 2, r1], [-w / 2, r1]].map(([u, r]) => [cx + u * c + r * s, cy + u * s - r * c])];
  }

  function resize() {
    const rect = sunEl.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    if (!w || !h) return;
    // Very large windows get fewer pixels than the screen has, or the shadow would stutter there.
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(9e6 / (w * h)));
    if (size.w !== w || size.h !== h || size.scale !== scale) {
      size = { w, h, scale };
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      outlines.clear();
    }
    faceKey = "";
    draw();
  }

  // Slots only change with the window, the view or the number of digits.
  function placeFace(groups) {
    const key = `${view}|${groups}`;
    if (key === faceKey) return;
    faceKey = key;
    const outer = sunEl.getBoundingClientRect();
    const box = (view === "globe" ? globeWrap : boxEl).getBoundingClientRect();
    const x = box.left - outer.left;
    const y = box.top - outer.top;
    face = { x, y, w: box.width, h: box.height, cx: x + box.width / 2, cy: y + box.height / 2 };
    if (groups) face.slots = timeLayout(groups, 2, box.width, box.height);
    rim = rimPoints(size.w, size.h, face.cx, face.cy);
    shown = [];
    risen = [];
  }

  // What the current view shows: digits, and the point in its minute that the shadow points to.
  function reading() {
    if (view === "stopwatch" || view === "timer") {
      const ms = view === "stopwatch" ? swMs() : timerMs();
      return { ms, digits: msToPairs(ms) };
    }
    const p = localParts(now(), CFG.loc.tz);
    const ms = ((p.h24 * 60 + p.m) * 60 + p.s) * 1000 + p.ms;
    if (view === "globe" || (view === "clock" && CFG.mode === "analog")) return { ms, digits: null };
    return { ms, digits: [pad(shownHour(p.h24)), pad(p.m), pad(p.s)], thousandths: view === "clock" && CFG.ms && !calm.matches ? pad(p.ms, 3) : "", half: half(p.h24) };
  }

  function press(i) {
    risen[i] = { at: performance.now(), from: shown[i] };
    wake();
  }

  function draw() {
    if (!size.w) return;
    const r = reading();
    const groups = r.digits && r.digits.slice(0, -1).map((d) => d.length);
    placeFace(groups);
    const { w, h, scale } = size;
    const t = performance.now();
    const solids = [];

    if (r.digits) {
      const text = r.digits.join("");
      face.slots.slots.forEach((slot, i) => {
        const digit = text[i];
        // Hours and minutes sink into the ground and rise as the next digit. The small pair changes on the spot.
        if (shown[i] !== undefined && shown[i] !== digit && !slot.small && view === "clock" && !calm.matches) risen[i] = { at: t, from: shown[i] };
        shown[i] = digit;
        let lift = 1;
        let seen = digit;
        if (risen[i]) {
          const k = (t - risen[i].at) / RISE_MS;
          if (k >= 1) risen[i] = null;
          else if (k < 0.35) {
            lift = 1 - k / 0.35;
            seen = risen[i].from;
          } else lift = ((k - 0.35) / 0.65) ** 3;
        }
        solids.push({ shape: moved(outline(seen, slot.w, slot.h), face.x + slot.x, face.y + slot.y), lift });
      });
      for (const c of face.slots.colons) solids.push({ shape: block(face.x + c.x, face.y + c.y, c.size, c.size), lift: 1 });
    } else if (view === "clock") {
      const R = Math.min(face.w, face.h) / 2;
      for (let i = 0; i < 12; i += 1) {
        const big = i % 3 === 0;
        solids.push({ shape: bar(face.cx, face.cy, (i * FULL) / 12, R * (big ? 0.88 : 0.93), R, R * (big ? 0.12 : 0.06)), lift: 1 });
      }
      solids.push({ shape: bar(face.cx, face.cy, ((r.ms % 432e5) / 432e5) * FULL, R * -0.09, R * 0.5, R * 0.12), lift: 1 });
      solids.push({ shape: bar(face.cx, face.cy, ((r.ms % 36e5) / 36e5) * FULL, R * -0.09, R * 0.84, R * 0.06), lift: 1 });
    } else {
      const R = globeRadius(face.w, face.h);
      solids.push({ shape: [Array.from({ length: 72 }, (_, i) => [face.cx + Math.sin((i * FULL) / 72) * R, face.cy - Math.cos((i * FULL) / 72) * R])], lift: 1 });
    }

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const angle = calm.matches ? ((Math.floor(r.ms / 6e4) % 60) * FULL) / 60 : ((r.ms % 6e4) / 6e4) * FULL;
    const reach = w + h;
    // fill() closes open outlines by itself. closePath() here costs more than all the rest together.
    ctx.beginPath();
    for (const { shape, lift } of solids) {
      sweep(shape, Math.sin(angle) * reach * lift, -Math.cos(angle) * reach * lift, (x1, y1, x2, y2, x3, y3, x4, y4) => {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.lineTo(x4, y4);
      });
    }
    ctx.fillStyle = colors.shade;
    ctx.fill("nonzero");

    ctx.fillStyle = colors.ink;
    for (const { shape } of solids) {
      ctx.beginPath();
      for (const pts of shape) pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.fill("nonzero");
    }
    if (r.thousandths) face.slots.ms.forEach((s, i) => window.Digits.draw(ctx, r.thousandths[i], face.x + s.x, face.y + s.y, s.w, s.h));
    if (r.half) {
      const { x, y, size: px } = face.slots.ampm;
      ctx.font = `800 ${px}px Anybody, system-ui, sans-serif`;
      ctx.textBaseline = "alphabetic";
      const lone = !r.thousandths && !face.slots.stacked;
      ctx.fillText(r.half, face.x + x, face.y + (lone ? face.slots.ms[0].y : y) + px * 0.72);
    }

    // The edge of the window is the dial: 60 marks, the past ones full, the current one long.
    const second = Math.floor(r.ms / 1000) % 60;
    // On a phone the digits stand close to the edge: there the current mark lies flat, or it would read as a minus.
    const flat = w < 600;
    rim.forEach((p, i) => {
      const long = i === second ? (flat ? 5 : 18) : flat ? (i % 5 ? 4 : 7) : i % 5 ? 6 : 11;
      const thick = i === second ? (flat ? 26 : 8) : 3;
      ctx.globalAlpha = i <= second ? 1 : 0.4;
      if (p.edge === "left" || p.edge === "right") ctx.fillRect(p.edge === "left" ? 0 : w - long, p.y - thick / 2, long, thick);
      else ctx.fillRect(p.x - thick / 2, p.edge === "top" ? 0 : h - long, thick, long);
    });
    ctx.globalAlpha = 1;
  }

  // Does the picture change by itself right now?
  function moving() {
    if (view === "stopwatch") return swRunning;
    if (view === "timer") return timerRunning;
    return true;
  }

  function frame(t) {
    raf = 0;
    if (t - lastFrame > 12) {
      lastFrame = t;
      draw();
      if (view === "globe") drawGlobe();
    }
    if (moving() || risen.some(Boolean)) raf = requestAnimationFrame(frame);
  }

  function wake() {
    cancelAnimationFrame(raf);
    raf = 0;
    clearTimeout(calmTimer);
    if (document.hidden || !inView) return;
    draw();
    if (view === "globe") drawGlobe();
    if (!moving() && !risen.some(Boolean)) return;
    if (calm.matches && view !== "stopwatch" && view !== "timer") {
      calmTimer = setTimeout(wake, 1003 - (now() % 1000));
    } else {
      raf = requestAnimationFrame(frame);
    }
  }

  boxEl.addEventListener("click", (e) => {
    if (!face || !face.slots || calm.matches) return;
    const rect = boxEl.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const i = face.slots.slots.findIndex((s) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h);
    if (i >= 0) press(i);
  });

  // ---- Words around the face, once a second ----
  const dateEl = $("#clock-date");
  const nowEl = $("#clock-now");
  const driftEl = $("#clock-drift");
  const srTimeEl = $("#clock-sr-time");
  const hourEls = [...document.querySelectorAll("#day-hours i")];
  let minuteKey = "";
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

  function paintWords(force = false) {
    const loc = CFG.loc;
    const p = localParts(now(), loc.tz);
    if (view === "clock") paintDrift();

    const hours = p.h24 + (p.m * 60 + p.s) / 3600;
    hourEls.forEach((el, i) => el.style.setProperty("--f", Math.max(0, Math.min(1, hours - i)).toFixed(3)));
    setText($("#day-share"), W.dayShare.replace("{x}", decimal((hours / 0.24).toFixed(1))));

    const key = `${p.year}-${p.month}-${p.day}-${p.h24}-${p.m}-${CFG.h24}-${loc.label || ""}-${p.offMs}-${view}`;
    if (!force && key === minuteKey) return;
    minuteKey = key;
    dateEl.textContent = `${W.days[p.dow]}, ${p.day}${LANG === "de" ? "." : ""} ${W.months[p.month]} ${p.year}`;
    const city = cityOnlyLabel(loc.label);
    if (city) {
      $("#place-city").textContent = city;
      $("#place-zone").textContent = formatOffset(p.offMs);
    }
    const hhmm = cityTime(now(), loc.tz);
    nowEl.textContent = view === "world" || (view === "clock" && CFG.mode === "digital") ? "" : hhmm;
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
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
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
  $("#loc-manual-device").textContent = `${W.place.deviceOpt} (${Intl.DateTimeFormat().resolvedOptions().timeZone})`;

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
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      CFG.loc = { mode: "device", tz, label: labelFromZone(tz), src: "device", at: Date.now() };
    } else {
      const city = CITIES.find((c) => c.tz === v);
      CFG.loc = { mode: "manual", tz: v, label: cityName(city), src: "manual", lat: city.lat, lon: city.lon, at: Date.now() };
    }
    saveConfig();
    applyLocation();
  });

  function togglePlace() {
    if (placeDialog.open) placeDialog.close();
    else placeDialog.showModal();
  }
  $("#btn-place").addEventListener("click", togglePlace);
  $("#btn-place-close").addEventListener("click", togglePlace);
  placeDialog.addEventListener("click", (e) => {
    if (e.target !== placeDialog) return;
    const r = placeDialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) placeDialog.close();
  });

  // ---- Durations ----
  function splitMs(ms) {
    const cs = Math.max(0, Math.floor(ms / 10));
    const s = Math.floor(cs / 100);
    return { h: Math.floor(s / 3600), m: Math.floor(s / 60) % 60, s: s % 60, cs: cs % 100 };
  }

  function msToPairs(ms) {
    const { h, m, s, cs } = splitMs(ms);
    return [...(h ? [pad(h)] : []), pad(m), pad(s), pad(cs)];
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
      row.className = "sun-lap";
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
    paintLive();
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

  // ---- World time ----
  const worldEl = $("#world-list");

  function dayWord(ts, here, there) {
    const a = localParts(ts, here);
    const b = localParts(ts, there);
    const diff = Math.round((Date.UTC(b.year, b.month, b.day) - Date.UTC(a.year, a.month, a.day)) / 864e5);
    return diff === -1 ? W.world.yesterday : diff === 1 ? W.world.tomorrow : "";
  }

  function worldRow(name, time, day, here) {
    const row = document.createElement("div");
    row.className = here ? "sun-city sun-city--here" : "sun-city";
    const label = document.createElement("span");
    label.textContent = name;
    const clock = document.createElement("b");
    clock.textContent = time;
    row.append(label);
    if (day) {
      const word = document.createElement("small");
      word.textContent = day;
      row.append(word);
    }
    row.append(clock);
    return row;
  }

  function renderWorld() {
    const ts = now();
    const loc = CFG.loc;
    const here = isValidZone(loc.tz) ? loc.tz : null;
    const rows = here ? [worldRow(cityOnlyLabel(loc.label) || labelFromZone(here), cityTime(ts, here), "", true)] : [];
    for (const c of CITIES) {
      if (c.tz !== here) rows.push(worldRow(cityName(c), cityTime(ts, c.tz), here ? dayWord(ts, here, c.tz) : "", false));
    }
    worldEl.replaceChildren(...rows);
  }

  // ---- Globe ----
  const globeCanvas = $("#globe-canvas");
  const g = globeCanvas.getContext("2d");
  let rotY = 0.32;
  let rotX = 0.18;
  let spin = 0;
  let drag = null;

  const globeRadius = (w, h) => Math.max(1, Math.min(w, h) / 2 - 4);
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

  function drawGlobe() {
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
    const R = globeRadius(w, h);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);

    // The ball itself is drawn like the digits; here only land, places and labels.
    const dot = R * 0.0085;
    const near = new Path2D();
    const far = new Path2D();
    for (const pt of landPts) {
      const [x, y, z] = turned(pt);
      if (z <= 0.04) continue;
      (z > 0.35 ? near : far).rect(cx + x * R - dot, cy - y * R - dot, dot * 2, dot * 2);
    }
    g.fillStyle = colors.ground;
    g.globalAlpha = 0.45;
    g.fill(far);
    g.globalAlpha = 0.85;
    g.fill(near);
    g.globalAlpha = 1;

    const loc = CFG.loc;
    const ts = now();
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
      const s = m.you ? 7 : 4;
      const x = cx + m.at[0] * R;
      const y = cy - m.at[1] * R;
      g.fillStyle = colors.ink;
      g.fillRect(x - s - 2, y - s - 2, s * 2 + 4, s * 2 + 4);
      g.fillStyle = m.you ? colors.shade : colors.ground;
      g.fillRect(x - s, y - s, s * 2, s * 2);
    }

    g.font = "600 15px 'Atkinson Hyperlegible Next', system-ui, sans-serif";
    g.textBaseline = "middle";
    const placed = [];
    for (const m of marks) {
      if (m.at[2] < 0.25) continue;
      const text = `${m.name}  ${cityTime(ts, m.tz)}`;
      const bw = g.measureText(text).width + 16;
      const bh = 26;
      const x = Math.max(0, Math.min(w - bw, cx + m.at[0] * R - bw / 2));
      const py = cy - m.at[1] * R;
      const y = [py - 12 - bh, py + 12].find((top) => top >= 0 && top + bh <= h
        && !placed.some((b) => x < b.x + b.w + 3 && b.x < x + bw + 3 && top < b.y + bh + 3 && b.y < top + bh + 3));
      if (y === undefined) continue;
      placed.push({ x, y, w: bw });
      g.fillStyle = colors.ground;
      g.fillRect(x, y, bw, bh);
      g.fillStyle = colors.ink;
      g.fillText(text, x + 8, y + bh / 2 + 1);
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
    if (calm.matches) drawGlobe();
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

  // ---- Views and switches ----
  const modeBtns = [...document.querySelectorAll(".sun-mode")];
  const optionBtns = { h24: $("#btn-24h"), ms: $("#btn-ms"), hands: $("#btn-hands"), full: $("#btn-fullscreen") };

  function showView(next) {
    view = next;
    sunEl.dataset.mode = view;
    paintOptions();
    for (const b of modeBtns) b.setAttribute("aria-pressed", String(b.dataset.mode === view));
    sunEl.toggleAttribute("data-done", view === "timer" && timerFinished);
    readColors();
    faceKey = "";
    paintWords(true);
    paintLive();
    wake();
  }

  function paintOptions() {
    optionBtns.h24.setAttribute("aria-pressed", String(CFG.h24));
    optionBtns.ms.setAttribute("aria-pressed", String(CFG.ms));
    optionBtns.hands.setAttribute("aria-pressed", String(CFG.mode === "analog"));
    // Only offer what does something in the current view.
    const digits = view === "clock" && CFG.mode === "digital";
    optionBtns.h24.hidden = view === "stopwatch" || view === "timer";
    optionBtns.ms.hidden = !digits || calm.matches;
    optionBtns.hands.hidden = view !== "clock";
    optionBtns.full.setAttribute("aria-pressed", String(Boolean(document.fullscreenElement)));
  }

  function setOption(change) {
    Object.assign(CFG, change);
    saveConfig();
    paintOptions();
    faceKey = "";
    paintWords(true);
    wake();
  }

  function toggleFullscreen() {
    if (!document.documentElement.requestFullscreen) return;
    (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  }

  for (const b of modeBtns) b.addEventListener("click", () => showView(b.dataset.mode));
  optionBtns.h24.addEventListener("click", () => setOption({ h24: !CFG.h24 }));
  optionBtns.ms.addEventListener("click", () => setOption({ ms: !CFG.ms }));
  optionBtns.hands.addEventListener("click", () => setOption({ mode: CFG.mode === "analog" ? "digital" : "analog" }));
  optionBtns.full.addEventListener("click", toggleFullscreen);
  optionBtns.full.hidden = !document.documentElement.requestFullscreen;
  document.addEventListener("fullscreenchange", paintOptions);

  const KEYS = { s: "stopwatch", t: "timer", g: "globe", w: "world" };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === "l") togglePlace();
    else if (placeDialog.open) return;
    else if (k === "f") toggleFullscreen();
    else if (KEYS[k]) showView(view === KEYS[k] ? "clock" : KEYS[k]);
    else if (k === "escape") showView("clock");
  });

  // ---- Start, and what wakes or rests the page ----
  new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].isIntersecting;
    wake();
  }).observe(sunEl);
  const watch = new ResizeObserver(resize);
  watch.observe(sunEl);
  watch.observe(boxEl);
  watch.observe(globeWrap);

  calm.addEventListener("change", () => showView(view));
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    readColors();
    wake();
  });
  if (document.fonts) document.fonts.load("800 20px Anybody").then(wake, () => {});

  const placeIsOld = (ms) => CFG.loc.mode === "auto" && Date.now() - (CFG.loc.at || 0) > ms;
  document.addEventListener("visibilitychange", () => {
    everySecond();
    wake();
    if (document.hidden) return;
    if (Date.now() - lastSync > 60000) syncTime();
    if (placeIsOld(30 * 60 * 1000)) resolveLocation();
  });

  paintOptions();
  readColors();
  applyLocation();
  showView("clock");
  resize();
  everySecond();
  syncTime();
  setInterval(syncTime, 180000);
  if (!CFG.loc.tz || placeIsOld(12 * 3600 * 1000)) resolveLocation();
})();
