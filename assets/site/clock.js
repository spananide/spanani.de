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
    cityOnlyLabel
  };
})();

if (typeof document === "undefined") {
  globalThis.ClockCore = ClockCore;
} else (() => {
  const {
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
    cityOnlyLabel
  } = ClockCore;

  const $ = (s, root = document) => root.querySelector(s);
  const pageDataEl = document.getElementById("page-data");
  const PAGE = pageDataEl ? JSON.parse(pageDataEl.textContent) : {};
  const LANG = PAGE.lang === "de" ? "de" : "en";
  const W = PAGE.clock || {};

  const CFG_KEY = "spanani-watch-cfg";
  const DEF = { h24: true, ms: true, mode: "digital", loc: { mode: "auto" } };
  let CFG = { ...DEF };
  try {
    const saved = localStorage.getItem(CFG_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      CFG = {
        h24: parsed.h24 !== undefined ? Boolean(parsed.h24) : true,
        ms: parsed.ms !== undefined ? Boolean(parsed.ms) : true,
        mode: parsed.mode === "analog" ? "analog" : "digital",
        loc: parsed.loc && typeof parsed.loc === "object" ? parsed.loc : { mode: "auto" }
      };
    }
  } catch (_) {}

  function saveConfig() {
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify(CFG));
    } catch (_) {}
  }

  const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---- Atomic time sync ----
  let anchorTs = null;
  let anchorPerf = null;
  let syncBound = 0;
  let syncHost = "";
  let syncFailed = false;
  let lastNtpSync = 0;

  function getAtomicTime() {
    if (anchorTs !== null) {
      return Math.round(anchorTs + (performance.now() - anchorPerf));
    }
    return Date.now();
  }

  const offsetCache = { zone: null, bucket: -1, ms: 0 };
  function getOffsetForTick(ts, zone) {
    if (!zone) return 0;
    const bucket = Math.floor(ts / 1000);
    if (offsetCache.zone !== zone || offsetCache.bucket !== bucket) {
      try {
        offsetCache.ms = zoneOffsetMs(bucket * 1000, zone);
      } catch (_) {
        offsetCache.ms = 0;
      }
      offsetCache.zone = zone;
      offsetCache.bucket = bucket;
    }
    return offsetCache.ms;
  }

  function getLocalParts(ts, zone) {
    const offMs = getOffsetForTick(ts, zone);
    const d = new Date(ts + offMs);
    return {
      d,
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

  function cityNameFor(city) {
    return (W.cities && W.cities[city.id]) || labelFromZone(city.tz);
  }

  function parseRgb(str) {
    const m = String(str).match(/\d+(?:\.\d+)?/g);
    if (!m || m.length < 3) return [255, 255, 255];
    return [Number(m[0]), Number(m[1]), Number(m[2])];
  }

  function bandColors(bandEl) {
    if (!bandEl) return { bg: "#2b0f52", ink: "#ffffff", rgb: [255, 255, 255] };
    const cs = getComputedStyle(bandEl);
    const bg = cs.backgroundColor || "#2b0f52";
    const ink = cs.color || "#ffffff";
    return { bg, ink, rgb: parseRgb(ink) };
  }

  // ---- Stage: 3D digits or the 3D dial in the hall ----
  const hallEl = $(".hall");
  const cubesEl = $("#cubes");
  const dialEl = $("#dial");
  const msEl = $("#ms");
  const ampmEl = $("#ampm");
  const dayBarEl = $("#daybar");
  const dayShareEl = $("#day-share");
  const placeBtn = $("#btn-place");
  const dateEl = $("#clock-date");
  const driftEl = $("#clock-drift");
  const btnHands = $("#btn-hands");
  const srTimeEl = $("#clock-sr-time");
  const cubes = cubesEl && window.Digits ? new window.Digits.Cubes(cubesEl) : null;

  // The hands turn on the compositor; only their position is set from the clock.
  const TURN = { hour: 432e5, minute: 36e5, second: 6e4 };
  const handAnims = dialEl
    ? [...dialEl.querySelectorAll("[data-hand]")].map((el) => {
      const period = TURN[el.dataset.hand];
      const anim = el.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], {
        duration: period,
        iterations: Infinity,
        easing: reducedMq.matches && el.dataset.hand === "second" ? "steps(60)" : "linear"
      });
      anim.pause();
      return { anim, period };
    })
    : [];

  function setDial() {
    const p = getLocalParts(getAtomicTime(), CFG.loc && CFG.loc.tz);
    const ms = ((p.h24 * 60 + p.m) * 60 + p.s) * 1000 + p.ms;
    for (const { anim, period } of handAnims) anim.currentTime = ms % period;
  }

  function syncHandsUi() {
    const isHands = CFG.mode === "analog";
    if (btnHands) {
      $(".dock-label", btnHands).textContent = isHands ? W.btnDigits : W.btnHands;
      btnHands.setAttribute("aria-pressed", String(isHands));
    }
    if (cubesEl) cubesEl.hidden = isHands;
    if (dialEl) dialEl.hidden = !isHands;
    syncPosterLoop();
  }

  function formatDecimal(numStr) {
    return LANG === "de" ? numStr.replace(".", ",") : numStr;
  }

  function paintDrift() {
    if (!driftEl) return;
    if (anchorTs === null) {
      driftEl.textContent = syncFailed ? W.drift.none : W.drift.waiting;
      const kindData = $("#kind-data");
      if (kindData) kindData.textContent = "";
      return;
    }
    const ms = Date.now() - getAtomicTime();
    const parts = driftParts(ms, syncBound, LANG);
    driftEl.textContent = "";
    if (parts.dir === "ok") {
      driftEl.append(W.drift.ok);
    } else {
      const amount = document.createElement("strong");
      amount.textContent = parts.unit ? `${parts.n} ${parts.unit}` : parts.n;
      const [before, after] = (parts.dir === "ahead" ? W.drift.ahead : W.drift.behind).split("{x}");
      driftEl.append(before, amount, after);
    }
    if (Math.abs(ms) >= 5000) driftEl.append(" " + W.drift.hint);

    const kindData = $("#kind-data");
    if (kindData) {
      kindData.textContent = `${W.data.plusMinus}${syncBound} ms`;
    }
  }

  let lastMinuteKey = "";
  let posterInView = true;
  let msRaf = 0;
  let secTimer = 0;

  function updateFootText(force = false, animate = false) {
    const ts = getAtomicTime();
    const loc = CFG.loc || {};
    const p = getLocalParts(ts, loc.tz);
    const dispH = CFG.h24 ? p.h24 : (p.h24 % 12 || 12);
    if (cubes) cubes.set(pad(dispH) + pad(p.m) + pad(p.s), animate);
    if (anchorTs !== null) paintDrift();

    const share = ((p.h24 * 60 + p.m) * 60 + p.s) / 864;
    if (dayBarEl) dayBarEl.style.setProperty("--day", `${share.toFixed(2)}%`);
    if (dayShareEl) dayShareEl.textContent = W.dayShare.replace("{x}", formatDecimal(share.toFixed(1)));

    const mKey = `${p.year}-${p.month}-${p.day}-${p.h24}-${p.m}-${CFG.h24}-${loc.label || ""}-${p.offMs}`;
    if (!force && mKey === lastMinuteKey) return;
    lastMinuteKey = mKey;
    const dayName = W.days ? W.days[p.dow] : "";
    const monthName = W.months ? W.months[p.month] : "";
    if (dateEl) {
      dateEl.textContent = LANG === "de"
        ? `${dayName}, ${p.day}. ${monthName} ${p.year}`
        : `${dayName}, ${p.day} ${monthName} ${p.year}`;
    }
    const city = cityOnlyLabel(loc.label);
    if (city) {
      $("#place-city").textContent = city;
      $("#place-zone").textContent = formatOffset(p.offMs);
    }

    const ampm = CFG.h24 ? "" : p.h24 >= 12 ? "PM" : "AM";
    if (ampmEl) ampmEl.textContent = ampm;
    const hhmm = `${pad(dispH)}:${pad(p.m)}${ampm && " " + ampm}`;
    if (srTimeEl) {
      srTimeEl.setAttribute("datetime", `${pad(p.h24)}:${pad(p.m)}`);
      srTimeEl.textContent = hhmm;
    }
    document.title = `${hhmm} - ${W.titleBase}`;
  }

  const msDigits = msEl ? [...msEl.querySelectorAll("b")] : [];

  function msLoop() {
    msRaf = 0;
    const text = pad(Math.floor(((getAtomicTime() % 1000) + 1000) % 1000), 3);
    msDigits.forEach((el, i) => {
      if (el.textContent !== text[i]) el.textContent = text[i];
    });
    msRaf = requestAnimationFrame(msLoop);
  }

  function onSecond() {
    updateFootText(false, true);
    secTimer = setTimeout(onSecond, 1003 - (((getAtomicTime() % 1000) + 1000) % 1000));
  }

  function syncPosterLoop() {
    cancelAnimationFrame(msRaf);
    clearTimeout(secTimer);
    const analog = CFG.mode === "analog";
    const live = posterInView && !document.hidden;
    if (msEl) msEl.hidden = !CFG.ms || reducedMq.matches;
    if (!live && cubes) cubes.stop();
    for (const { anim } of handAnims) {
      if (live && analog) anim.play();
      else anim.pause();
    }
    if (hallVideo) {
      if (live && !reducedMq.matches) hallVideo.play().catch(() => {});
      else hallVideo.pause();
    }
    if (!live) return;
    if (analog) setDial();
    updateFootText(true);
    secTimer = setTimeout(onSecond, 1003 - (((getAtomicTime() % 1000) + 1000) % 1000));
    if (!analog && CFG.ms && !reducedMq.matches) msRaf = requestAnimationFrame(msLoop);
  }

  // The hall starts as a picture. The film of the same view follows once the page is done, and only where it may.
  let hallVideo = null;
  function startHallVideo() {
    if (!hallEl || hallVideo || reducedMq.matches || (navigator.connection && navigator.connection.saveData)) return;
    const wide = window.matchMedia("(min-aspect-ratio: 1/1)");
    const video = document.createElement("video");
    video.className = "hall-video";
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute("aria-hidden", "true");
    const load = () => {
      video.classList.remove("is-on");
      video.src = wide.matches ? hallEl.dataset.wide : hallEl.dataset.tall;
      if (posterInView && !document.hidden) video.play().catch(() => {});
    };
    video.addEventListener("playing", () => video.classList.add("is-on"));
    wide.addEventListener("change", load);
    $(".hall-bg").after(video);
    hallVideo = video;
    load();
  }
  if (document.readyState === "complete") startHallVideo();
  else window.addEventListener("load", startHallVideo);

  // ---- Time server sync ----
  async function sampleTime(url) {
    const sep = url.includes("?") ? "&" : "?";
    const p0 = performance.now();
    const res = await fetch(url + sep + "_=" + Math.random(), {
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
    lastNtpSync = Date.now();
    paintDrift();
    if (CFG.mode === "analog") setDial();
    updateFootText();
    updateDataBand();
  }

  async function syncNTP() {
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
      updateDataBand();
    }
  }

  // ---- Location resolution ----
  function fetchJSON(url, ms) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    return fetch(url, { cache: "no-store", signal: ctrl.signal })
      .then((r) => r.json())
      .catch(() => null)
      .finally(() => clearTimeout(timer));
  }

  function getPositionAsync(opts) {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("no-geo"));
        return;
      }
      navigator.geolocation.getCurrentPosition(resolve, reject, opts);
    });
  }

  async function gpsPermissionGranted() {
    try {
      if (!navigator.permissions || !navigator.permissions.query) return false;
      const status = await navigator.permissions.query({ name: "geolocation" });
      return status.state === "granted";
    } catch (_) {
      return false;
    }
  }

  async function resolveLocation(opts = {}) {
    const explicit = Boolean(opts.allowPrompt);
    if (CFG.loc.mode === "manual" || CFG.loc.mode === "device") {
      applyLocation();
      return;
    }

    const deniedEl = $("#loc-denied");
    if (deniedEl) deniedEl.hidden = true;

    let resolved = null;
    if (explicit || (await gpsPermissionGranted())) {
      try {
        const pos = await getPositionAsync({
          enableHighAccuracy: false,
          timeout: 8000,
          maximumAge: 600000
        });
        const lat = +pos.coords.latitude.toFixed(2);
        const lon = +pos.coords.longitude.toFixed(2);
        const tzData = await fetchJSON(
          "https://timeapi.io/api/TimeZone/coordinate?latitude=" + lat + "&longitude=" + lon,
          4000
        );
        if (tzData && tzData.timeZone && isValidZone(tzData.timeZone)) {
          resolved = {
            mode: "auto",
            tz: tzData.timeZone,
            label: labelFromZone(tzData.timeZone),
            src: "gps",
            acc: Math.round(pos.coords.accuracy || 0),
            lat,
            lon,
            at: Date.now()
          };
        }
      } catch (e) {
        if (e && e.code === 1 && deniedEl) {
          deniedEl.hidden = false;
        }
      }
    }

    if (!resolved) {
      const ip = await fetchJSON(`https://ipwho.is/?lang=${LANG}`, 3500);
      if (ip && ip.success && ip.timezone && ip.timezone.id && isValidZone(ip.timezone.id)) {
        const label = ip.city ? String(ip.city) : labelFromZone(ip.timezone.id);
        resolved = {
          mode: "auto",
          tz: ip.timezone.id,
          label,
          src: "ip",
          lat: ip.latitude,
          lon: ip.longitude,
          at: Date.now()
        };
      }
    }

    if (!resolved) {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      resolved = {
        mode: "auto",
        tz,
        label: labelFromZone(tz),
        src: "device",
        at: Date.now()
      };
    }

    CFG.loc = resolved;
    saveConfig();
    applyLocation();
  }

  function applyLocation() {
    const loc = CFG.loc || {};
    const tz = loc.tz;
    const label = cityOnlyLabel(loc.label) || labelFromZone(tz);
    const src = loc.mode === "manual" ? "manual" : loc.mode === "device" ? "device" : loc.src || null;

    const placeText = label || W.place.locating;

    const locPlaceEl = $("#loc-place");
    if (locPlaceEl) locPlaceEl.textContent = placeText;

    const locZoneEl = $("#loc-zone");
    if (locZoneEl) {
      if (tz && isValidZone(tz)) {
        const off = getOffsetForTick(getAtomicTime(), tz);
        locZoneEl.textContent = `${tz}, ${formatOffset(off)}`;
      } else {
        locZoneEl.textContent = "";
      }
    }

    const locSrcEl = $("#loc-src");
    if (locSrcEl) {
      let srcLine = W.place.locating;
      if (src === "gps") {
        srcLine = loc.acc
          ? W.place.srcGpsAcc.replace("{acc}", String(loc.acc))
          : W.place.srcGps;
      } else if (src === "ip") {
        srcLine = W.place.srcIp;
      } else if (src === "device") {
        srcLine = W.place.srcDevice;
      } else if (src === "manual") {
        srcLine = W.place.srcManual;
      }
      locSrcEl.textContent = srcLine;
    }

    const btnGps = $("#btn-loc-gps");
    if (btnGps) btnGps.hidden = src === "gps";

    const sel = $("#loc-manual");
    if (sel) {
      if (loc.mode === "manual") sel.value = tz;
      else if (loc.mode === "device") sel.value = "device";
      else sel.value = "auto";
    }

    updateFootText(true);
    if (CFG.mode === "analog") setDial();
    updateDataBand();
    renderWorldList();
    if (globeCtrl && typeof loc.lat === "number" && typeof loc.lon === "number") {
      globeCtrl.setView(loc.lat, loc.lon);
    }
  }

  // ---- Multi-pair canvas helper (Stopwatch & Timer) ----
  function drawPairsCanvas(canvas, bandEl, pairs) {
    if (!canvas || !window.Digits) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w <= 0 || h <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bw = Math.round(w * dpr);
    const bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const { ink } = bandColors(bandEl);
    const n = pairs.length;
    const gap = Math.max(18, Math.round(w * 0.055));
    const pairW = Math.max(10, (w - gap * (n - 1)) / n);
    for (let i = 0; i < n; i += 1) {
      window.Digits.draw(ctx, pairs[i], i * (pairW + gap), 0, pairW, h, ink);
    }
  }

  function msToPairs(ms) {
    const totalCs = Math.max(0, Math.floor(ms / 10));
    const cs = totalCs % 100;
    const totalSec = Math.floor(totalCs / 100);
    const s = totalSec % 60;
    const totalMin = Math.floor(totalSec / 60);
    const m = totalMin % 60;
    const h = Math.floor(totalMin / 60);
    if (h > 0) return [pad(h), pad(m), pad(s), pad(cs)];
    return [pad(m), pad(s), pad(cs)];
  }

  function msToKindText(ms) {
    const totalCs = Math.max(0, Math.floor(ms / 10));
    const cs = totalCs % 100;
    const totalSec = Math.floor(totalCs / 100);
    const s = totalSec % 60;
    const totalMin = Math.floor(totalSec / 60);
    const m = totalMin % 60;
    const h = Math.floor(totalMin / 60);
    const dec = LANG === "de" ? "," : ".";
    if (h > 0) return `${pad(h)}:${pad(m)}:${pad(s)}${dec}${pad(cs)}`;
    return `${pad(m)}:${pad(s)}${dec}${pad(cs)}`;
  }

  function msToCountdownText(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const s = totalSec % 60;
    const totalMin = Math.floor(totalSec / 60);
    const m = totalMin % 60;
    const h = Math.floor(totalMin / 60);
    if (h > 0) return `${pad(h)}:${pad(m)}:${pad(s)}`;
    return `${pad(m)}:${pad(s)}`;
  }

  // ---- Stopwatch ----
  const swBand = $("#p-stopwatch");
  const swCanvas = $("#sw-canvas");
  const kindSw = $("#kind-stopwatch");
  const btnSwStart = $("#btn-sw-start");
  const btnSwLap = $("#btn-sw-lap");
  const btnSwReset = $("#btn-sw-reset");
  const swLapsEl = $("#sw-laps");

  let swRunning = false;
  let swStartTs = 0;
  let swElapsed = 0;
  let swLaps = [];
  let swRaf = 0;
  let swKindTimer = 0;

  function swCurrentMs() {
    return swRunning ? swElapsed + (Date.now() - swStartTs) : swElapsed;
  }

  function drawSw() {
    const cur = swCurrentMs();
    if (swBand && swBand.open) {
      drawPairsCanvas(swCanvas, swBand, msToPairs(cur));
    }
    if (kindSw) {
      kindSw.textContent = cur > 0 || swRunning ? msToKindText(cur) : "";
    }
  }

  function swLoop() {
    swRaf = 0;
    if (!swRunning || !swBand || !swBand.open || document.hidden) return;
    drawSw();
    swRaf = requestAnimationFrame(swLoop);
  }

  function syncSwLoops() {
    if (swRaf) {
      cancelAnimationFrame(swRaf);
      swRaf = 0;
    }
    if (swKindTimer) {
      clearInterval(swKindTimer);
      swKindTimer = 0;
    }
    drawSw();
    if (!swRunning || document.hidden) return;
    if (swBand && swBand.open) {
      swRaf = requestAnimationFrame(swLoop);
    } else {
      swKindTimer = setInterval(drawSw, 250);
    }
  }

  function renderSwLaps() {
    if (!swLapsEl) return;
    swLapsEl.textContent = "";
    if (swLaps.length === 0) return;
    const diffs = swLaps.map((t, i) => (i > 0 ? t - swLaps[i - 1] : t));
    for (let i = swLaps.length - 1; i >= 0; i -= 1) {
      const row = document.createElement("div");
      row.className = "cw-lap-row";
      const lbl = document.createElement("span");
      lbl.textContent = `${W.stopwatch.lapLabel} ${i + 1}`;
      const val = document.createElement("span");
      val.className = "cw-lap-val";
      val.textContent = msToKindText(diffs[i]);
      row.append(lbl, val);
      swLapsEl.appendChild(row);
    }
  }

  if (btnSwStart) {
    btnSwStart.addEventListener("click", () => {
      if (!swRunning) {
        swRunning = true;
        swStartTs = Date.now();
        btnSwStart.textContent = W.stopwatch.pause;
      } else {
        swElapsed += Date.now() - swStartTs;
        swRunning = false;
        btnSwStart.textContent = W.stopwatch.start;
      }
      syncSwLoops();
    });
  }

  if (btnSwLap) {
    btnSwLap.addEventListener("click", () => {
      if (!swRunning) return;
      swLaps.push(swCurrentMs());
      renderSwLaps();
    });
  }

  if (btnSwReset) {
    btnSwReset.addEventListener("click", () => {
      swRunning = false;
      swElapsed = 0;
      swLaps = [];
      if (btnSwStart) btnSwStart.textContent = W.stopwatch.start;
      renderSwLaps();
      syncSwLoops();
    });
  }

  // ---- Countdown Timer ----
  const timerBand = $("#p-timer");
  const timerInputs = $("#timer-inputs");
  const timerPresets = $("#timer-presets");
  const timerCanvasWrap = $("#timer-canvas-wrap");
  const timerCanvas = $("#timer-canvas");
  const timerDoneEl = $("#timer-done");
  const kindTimer = $("#kind-timer");
  const tiH = $("#ti-h");
  const tiM = $("#ti-m");
  const tiS = $("#ti-s");
  const btnTimerStart = $("#btn-timer-start");
  const btnTimerReset = $("#btn-timer-reset");

  let timerRunning = false;
  let timerFinished = false;
  let timerEndTs = 0;
  let timerRemMs = 0;
  let timerRaf = 0;
  let timerKindTimer = 0;

  function getTimerInputMs() {
    const h = Math.max(0, Number(tiH && tiH.value) || 0);
    const m = Math.max(0, Number(tiM && tiM.value) || 0);
    const s = Math.max(0, Number(tiS && tiS.value) || 0);
    return (h * 3600 + m * 60 + s) * 1000;
  }

  function playTimerTone() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const actx = new AC();
      const osc = actx.createOscillator();
      const gain = actx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, actx.currentTime);
      gain.gain.setValueAtTime(0.25, actx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.8);
      osc.connect(gain);
      gain.connect(actx.destination);
      osc.start();
      osc.stop(actx.currentTime + 0.8);
    } catch (_) {}
  }

  function timerRemainingMs() {
    if (timerRunning) return Math.max(0, timerEndTs - Date.now());
    if (timerFinished) return 0;
    if (timerRemMs > 0) return timerRemMs;
    return getTimerInputMs();
  }

  function finishTimer() {
    timerRunning = false;
    timerFinished = true;
    timerRemMs = 0;
    if (btnTimerStart) btnTimerStart.textContent = W.timer.start;
    if (timerDoneEl) timerDoneEl.hidden = false;
    if (kindTimer) kindTimer.textContent = W.timer.done;
    if (timerBand && timerBand.open) {
      drawPairsCanvas(timerCanvas, timerBand, ["00", "00", "00"]);
    }
    playTimerTone();
  }

  function drawTimer() {
    if (timerRunning && Date.now() >= timerEndTs) {
      finishTimer();
      syncTimerLoops();
      return;
    }
    const rem = timerRemainingMs();
    if (timerBand && timerBand.open) {
      drawPairsCanvas(timerCanvas, timerBand, msToPairs(rem));
    }
    if (kindTimer) {
      if (timerFinished) kindTimer.textContent = W.timer.done;
      else if (timerRunning || timerRemMs > 0) kindTimer.textContent = msToCountdownText(rem);
      else kindTimer.textContent = "";
    }
  }

  function timerLoop() {
    timerRaf = 0;
    if (!timerRunning || !timerBand || !timerBand.open || document.hidden) return;
    drawTimer();
    if (timerRunning) timerRaf = requestAnimationFrame(timerLoop);
  }

  function syncTimerLoops() {
    if (timerRaf) {
      cancelAnimationFrame(timerRaf);
      timerRaf = 0;
    }
    if (timerKindTimer) {
      clearInterval(timerKindTimer);
      timerKindTimer = 0;
    }
    drawTimer();
    if (!timerRunning || document.hidden) return;
    if (timerBand && timerBand.open) {
      timerRaf = requestAnimationFrame(timerLoop);
    } else {
      timerKindTimer = setInterval(drawTimer, 250);
    }
  }

  if (timerPresets) {
    timerPresets.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-mins]");
      if (!btn || timerRunning) return;
      const mins = Number(btn.dataset.mins) || 0;
      if (tiH) tiH.value = "0";
      if (tiM) tiM.value = String(mins);
      if (tiS) tiS.value = "0";
      timerRemMs = 0;
      timerFinished = false;
      if (timerDoneEl) timerDoneEl.hidden = true;
      drawTimer();
    });
  }

  for (const inp of [tiH, tiM, tiS]) {
    if (inp) {
      inp.addEventListener("input", () => {
        if (timerRunning) return;
        timerRemMs = 0;
        timerFinished = false;
        if (timerDoneEl) timerDoneEl.hidden = true;
        drawTimer();
      });
    }
  }

  if (btnTimerStart) {
    btnTimerStart.addEventListener("click", () => {
      if (!timerRunning) {
        const ms = timerRemMs > 0 ? timerRemMs : getTimerInputMs();
        if (ms <= 0) return;
        timerFinished = false;
        if (timerDoneEl) timerDoneEl.hidden = true;
        if (timerInputs) timerInputs.hidden = true;
        if (timerPresets) timerPresets.hidden = true;
        timerEndTs = Date.now() + ms;
        timerRunning = true;
        btnTimerStart.textContent = W.timer.pause;
      } else {
        timerRemMs = Math.max(0, timerEndTs - Date.now());
        timerRunning = false;
        btnTimerStart.textContent = W.timer.resume;
      }
      syncTimerLoops();
    });
  }

  if (btnTimerReset) {
    btnTimerReset.addEventListener("click", () => {
      timerRunning = false;
      timerFinished = false;
      timerRemMs = 0;
      if (timerDoneEl) timerDoneEl.hidden = true;
      if (timerInputs) timerInputs.hidden = false;
      if (timerPresets) timerPresets.hidden = false;
      if (btnTimerStart) btnTimerStart.textContent = W.timer.start;
      syncTimerLoops();
    });
  }

  // ---- World list ----
  const worldBand = $("#p-world");
  const worldListEl = $("#world-list");

  function formatCityTime(ts, tz) {
    const p = getLocalParts(ts, tz);
    if (CFG.h24) return `${pad(p.h24)}:${pad(p.m)}`;
    const h12 = p.h24 % 12 || 12;
    return `${pad(h12)}:${pad(p.m)} ${p.h24 >= 12 ? "PM" : "AM"}`;
  }

  function dayDiffLabel(ts, hereTz, targetTz) {
    const h = getLocalParts(ts, hereTz);
    const t = getLocalParts(ts, targetTz);
    const diff = Math.round((Date.UTC(t.year, t.month, t.day) - Date.UTC(h.year, h.month, h.day)) / 86400000);
    if (diff === -1) return W.world.yesterday;
    if (diff === 1) return W.world.tomorrow;
    return "";
  }

  function makeWorldRow(name, timeStr, dayDiff, isHere) {
    const row = document.createElement("div");
    row.className = isHere ? "cw-world-row cw-world-row--here" : "cw-world-row";

    const left = document.createElement("div");
    left.className = "cw-world-city";
    left.textContent = name;

    const right = document.createElement("div");
    right.className = "cw-world-right";
    if (dayDiff) {
      const diffEl = document.createElement("span");
      diffEl.className = "cw-world-day";
      diffEl.textContent = dayDiff;
      right.appendChild(diffEl);
    }
    const timeEl = document.createElement("span");
    timeEl.className = "cw-world-time";
    timeEl.textContent = timeStr;
    right.appendChild(timeEl);

    row.append(left, right);
    return row;
  }

  function renderWorldList() {
    if (!worldListEl) return;
    const ts = getAtomicTime();
    const loc = CFG.loc || {};
    const hereTz = loc.tz && isValidZone(loc.tz) ? loc.tz : null;
    worldListEl.textContent = "";

    if (hereTz) {
      const hereName = cityOnlyLabel(loc.label) || labelFromZone(hereTz);
      worldListEl.appendChild(makeWorldRow(hereName, formatCityTime(ts, hereTz), "", true));
    }

    for (const c of CITIES) {
      if (hereTz && c.tz === hereTz) continue;
      const diff = hereTz ? dayDiffLabel(ts, hereTz, c.tz) : "";
      worldListEl.appendChild(makeWorldRow(cityNameFor(c), formatCityTime(ts, c.tz), diff, false));
    }
  }

  let worldTimer = 0;
  function syncWorldLoop() {
    if (worldTimer) {
      clearInterval(worldTimer);
      worldTimer = 0;
    }
    if (worldBand && worldBand.open && !document.hidden) {
      renderWorldList();
      worldTimer = setInterval(renderWorldList, 1000);
    }
  }

  // ---- 3D Canvas Globe ----
  const globeBand = $("#p-globe");
  const globeWrap = $("#globe-wrap");
  const globeCanvas = $("#globe-canvas");

  let globeCtrl = null;
  if (globeCanvas && globeWrap && globeBand) {
    const gCtx = globeCanvas.getContext("2d");
    let rotY = 0.32;
    let rotX = 0.18;
    let velX = 0;
    let drag = false;
    let lx = 0;
    let ly = 0;
    let globeInView = true;
    let globeRaf = 0;

    function resizeGlobe() {
      const rect = globeWrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      globeCanvas.width = Math.round(rect.width * dpr);
      globeCanvas.height = Math.round(rect.height * dpr);
      gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (globeBand.open) drawGlobeOnce();
    }

    function ll2v(lat, lon) {
      const p = ((90 - lat) * Math.PI) / 180;
      const l = (lon * Math.PI) / 180;
      return [Math.sin(p) * Math.sin(l), Math.cos(p), Math.sin(p) * Math.cos(l)];
    }

    function rv([x, y, z]) {
      const cy = Math.cos(rotY), sy = Math.sin(rotY);
      const x2 = x * cy + z * sy;
      const z2 = -x * sy + z * cy;
      const cx = Math.cos(rotX), sx = Math.sin(rotX);
      return [x2, y * cx - z2 * sx, y * sx + z2 * cx];
    }

    const grat = [];
    for (let lon = -180; lon < 180; lon += 30) {
      const l = [];
      for (let lat = -90; lat <= 90; lat += 4) l.push(ll2v(lat, lon));
      grat.push(l);
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      const l = [];
      for (let lon = -180; lon <= 180; lon += 4) l.push(ll2v(lat, lon));
      grat.push(l);
    }

    const landPts = decodeLand(LAND_BITS, LAND_STEP).map(([lat, lon]) => ll2v(lat, lon));
    const pinTimes = new Map();
    let pinKey = "";
    function pinTime(tz, ts) {
      const key = Math.floor(ts / 60000) + "|" + CFG.h24;
      if (key !== pinKey) {
        pinKey = key;
        pinTimes.clear();
      }
      if (!pinTimes.has(tz)) {
        pinTimes.set(tz, formatCityTime(ts, tz));
      }
      return pinTimes.get(tz);
    }

    function drawGlobeOnce() {
      const Wpx = globeCanvas.offsetWidth;
      const Hpx = globeCanvas.offsetHeight;
      if (!Wpx || !Hpx) return;
      const cx = Wpx / 2;
      const cy = Hpx / 2;
      const GR = Math.min(Wpx, Hpx) * 0.46;
      const pal = bandColors(globeBand);
      const [ir, ig, ib] = pal.rgb;
      const reduced = reducedMq.matches;
      const pulseColor = "#cdb4f5";

      gCtx.clearRect(0, 0, Wpx, Hpx);

      gCtx.save();
      gCtx.beginPath();
      gCtx.arc(cx, cy, GR, 0, Math.PI * 2);
      gCtx.fillStyle = pal.bg;
      gCtx.fill();
      gCtx.clip();

      gCtx.strokeStyle = `rgba(${ir}, ${ig}, ${ib}, 0.16)`;
      gCtx.lineWidth = 0.8;
      for (const pts of grat) {
        gCtx.beginPath();
        let pv = false;
        for (const pt of pts) {
          const [rx, ry, rz] = rv(pt);
          if (rz > 0) {
            if (!pv) gCtx.moveTo(cx + rx * GR, cy - ry * GR);
            else gCtx.lineTo(cx + rx * GR, cy - ry * GR);
          }
          pv = rz > 0;
        }
        gCtx.stroke();
      }
      gCtx.restore();

      const r = GR * 0.0072;
      const near = new Path2D();
      const rim = new Path2D();
      for (const pt of landPts) {
        const [rx, ry, rz] = rv(pt);
        if (rz > 0.04) {
          const sx = cx + rx * GR;
          const sy = cy - ry * GR;
          const pth = rz > 0.35 ? near : rim;
          pth.moveTo(sx + r, sy);
          pth.arc(sx, sy, r, 0, Math.PI * 2);
        }
      }
      gCtx.fillStyle = `rgba(${ir}, ${ig}, ${ib}, 0.7)`;
      gCtx.fill(near);
      gCtx.fillStyle = `rgba(${ir}, ${ig}, ${ib}, 0.32)`;
      gCtx.fill(rim);

      gCtx.beginPath();
      gCtx.arc(cx, cy, GR, 0, Math.PI * 2);
      gCtx.strokeStyle = `rgba(${ir}, ${ig}, ${ib}, 0.45)`;
      gCtx.lineWidth = 1.5;
      gCtx.stroke();

      gCtx.fillStyle = pal.ink;
      for (const city of CITIES) {
        const [rx, ry, rz] = rv(ll2v(city.lat, city.lon));
        if (rz < 0.08) continue;
        gCtx.globalAlpha = Math.min(1, (rz - 0.08) * 6);
        gCtx.beginPath();
        gCtx.arc(cx + rx * GR, cy - ry * GR, 2.5, 0, Math.PI * 2);
        gCtx.fill();
      }
      gCtx.globalAlpha = 1;

      const loc = CFG.loc || {};
      const hasYou = typeof loc.lat === "number" && typeof loc.lon === "number";
      let youV = null;
      if (hasYou) {
        const [rx, ry, rz] = rv(ll2v(loc.lat, loc.lon));
        youV = { rx, ry, rz, sx: cx + rx * GR, sy: cy - ry * GR };
        if (rz > 0.02) {
          const alpha = Math.min(1, (rz - 0.02) * 6);
          if (reduced) {
            gCtx.beginPath();
            gCtx.arc(youV.sx, youV.sy, 9, 0, Math.PI * 2);
            gCtx.strokeStyle = pal.ink;
            gCtx.globalAlpha = 0.4;
            gCtx.lineWidth = 1.5;
            gCtx.stroke();
          } else {
            const cyc = (performance.now() % 1800) / 1800;
            gCtx.beginPath();
            gCtx.arc(youV.sx, youV.sy, 4 + cyc * 8, 0, Math.PI * 2);
            gCtx.strokeStyle = pal.ink;
            gCtx.globalAlpha = 0.55 * (1 - cyc);
            gCtx.lineWidth = 1.5;
            gCtx.stroke();
          }
          gCtx.globalAlpha = 0.95 * alpha;
          gCtx.beginPath();
          gCtx.arc(youV.sx, youV.sy, 4, 0, Math.PI * 2);
          gCtx.fillStyle = pulseColor;
          gCtx.fill();
          gCtx.globalAlpha = 1;
        }
      }

      gCtx.font = "600 12px 'Atkinson Hyperlegible Next', system-ui, sans-serif";
      const nowTs = getAtomicTime();
      const candidates = [];
      if (hasYou && youV && youV.rz > 0.25) {
        candidates.push({
          isYou: true,
          name: cityOnlyLabel(loc.label) || labelFromZone(loc.tz),
          tz: loc.tz,
          sx: youV.sx,
          sy: youV.sy,
          rz: youV.rz
        });
      }
      const cityCands = [];
      for (const city of CITIES) {
        if (hasYou && Math.abs(city.lat - loc.lat) <= 0.5 && Math.abs(city.lon - loc.lon) <= 0.5) continue;
        const [rx, ry, rz] = rv(ll2v(city.lat, city.lon));
        if (rz > 0.25) {
          cityCands.push({
            isYou: false,
            name: cityNameFor(city),
            tz: city.tz,
            sx: cx + rx * GR,
            sy: cy - ry * GR,
            rz
          });
        }
      }
      cityCands.sort((a, b) => b.rz - a.rz);
      candidates.push(...cityCands);

      const placed = [];
      for (const cand of candidates) {
        const text = `${cand.name}  ${pinTime(cand.tz, nowTs)}`;
        const w = gCtx.measureText(text).width + 14;
        const h = 22;
        const x = Math.max(2, Math.min(Wpx - 2 - w, cand.sx - w / 2));
        if (x < 2 || x + w > Wpx - 2) continue;

        const yOptions = [cand.sy - 8 - h, cand.sy + 8];
        let chosenY = null;
        for (const y of yOptions) {
          if (y < 2 || y + h > Hpx - 2) continue;
          const hit = placed.some(
            (b) => !(x + w + 3 <= b.x || b.x + b.w + 3 <= x || y + h + 3 <= b.y || b.y + b.h + 3 <= y)
          );
          if (!hit) {
            chosenY = y;
            break;
          }
        }
        if (chosenY === null) continue;
        placed.push({ x, y: chosenY, w, h });

        gCtx.fillStyle = pal.bg;
        gCtx.fillRect(x, chosenY, w, h);
        gCtx.strokeStyle = pal.ink;
        gCtx.lineWidth = cand.isYou ? 2 : 1;
        gCtx.strokeRect(x, chosenY, w, h);

        gCtx.fillStyle = pal.ink;
        gCtx.textBaseline = "middle";
        gCtx.textAlign = "left";
        gCtx.fillText(text, x + 7, chosenY + h / 2);
      }
    }

    function globeFrame() {
      globeRaf = 0;
      if (!globeBand.open || !globeInView || document.hidden) return;
      if (!drag && !reducedMq.matches) rotY += velX * 0.88;
      velX *= 0.88;
      drawGlobeOnce();
      if (!reducedMq.matches) {
        globeRaf = requestAnimationFrame(globeFrame);
      }
    }

    function syncGlobeLoop() {
      if (globeRaf) {
        cancelAnimationFrame(globeRaf);
        globeRaf = 0;
      }
      if (!globeBand.open || !globeInView || document.hidden) return;
      resizeGlobe();
      drawGlobeOnce();
      if (!reducedMq.matches) {
        globeRaf = requestAnimationFrame(globeFrame);
      }
    }

    globeCanvas.addEventListener("mousedown", (e) => {
      drag = true;
      lx = e.clientX;
      ly = e.clientY;
      velX = 0;
    });
    window.addEventListener("mousemove", (e) => {
      if (!drag) return;
      const dx = e.clientX - lx;
      rotY += dx * 0.005;
      rotX = Math.max(-1.05, Math.min(1.05, rotX + (e.clientY - ly) * 0.003));
      velX = dx * 0.005;
      lx = e.clientX;
      ly = e.clientY;
      if (reducedMq.matches) drawGlobeOnce();
    });
    window.addEventListener("mouseup", () => {
      drag = false;
    });

    globeCanvas.addEventListener(
      "touchstart",
      (e) => {
        drag = true;
        lx = e.touches[0].clientX;
        ly = e.touches[0].clientY;
        velX = 0;
      },
      { passive: true }
    );
    globeCanvas.addEventListener(
      "touchmove",
      (e) => {
        if (!drag) return;
        const dx = e.touches[0].clientX - lx;
        rotY += dx * 0.005;
        rotX = Math.max(-1.05, Math.min(1.05, rotX + (e.touches[0].clientY - ly) * 0.003));
        velX = dx * 0.005;
        lx = e.touches[0].clientX;
        ly = e.touches[0].clientY;
        if (reducedMq.matches) drawGlobeOnce();
      },
      { passive: true }
    );
    globeCanvas.addEventListener("touchend", () => {
      drag = false;
    });

    if (typeof ResizeObserver === "function") {
      new ResizeObserver(resizeGlobe).observe(globeWrap);
    } else {
      window.addEventListener("resize", resizeGlobe);
    }

    if (typeof IntersectionObserver === "function") {
      new IntersectionObserver(
        (entries) => {
          for (const entry of entries) globeInView = entry.isIntersecting;
          syncGlobeLoop();
        },
        { threshold: 0.01 }
      ).observe(globeWrap);
    }

    globeCtrl = {
      sync: syncGlobeLoop,
      redraw: drawGlobeOnce,
      setView(lat, lon) {
        rotY = (-lon * Math.PI) / 180;
        rotX = Math.max(-1.05, Math.min(1.05, ((lat * Math.PI) / 180) * 0.6));
        velX = 0;
        if (globeBand.open) drawGlobeOnce();
      }
    };
  }

  // ---- Data band ----
  const dataUtc = $("#data-utc");
  const dataEpoch = $("#data-epoch");
  const dataEpochBtn = $("#data-epoch-btn");
  const dataServer = $("#data-server");
  const dataAcc = $("#data-acc");
  const dataZone = $("#data-zone");
  const dataSource = $("#data-source");
  let dataTimer = 0;
  let copiedUntil = 0;

  function updateDataBand() {
    const ts = getAtomicTime();
    const utc = new Date(ts);
    if (dataUtc) {
      dataUtc.textContent = `${pad(utc.getUTCHours())}:${pad(utc.getUTCMinutes())}:${pad(utc.getUTCSeconds())} UTC`;
    }
    const epoch = Math.floor(ts / 1000);
    if (dataEpoch) {
      dataEpoch.textContent = Date.now() < copiedUntil ? W.data.copied : String(epoch);
    }
    if (dataEpochBtn) {
      dataEpochBtn.dataset.epoch = String(epoch);
    }
    if (dataServer) {
      dataServer.textContent = syncHost || (syncFailed ? W.data.none : W.data.waiting);
    }
    if (dataAcc) {
      dataAcc.textContent = anchorTs !== null
        ? `${W.data.plusMinus}${syncBound} ms`
        : (syncFailed ? W.data.unsynced : W.data.waiting);
    }
    const loc = CFG.loc || {};
    if (dataZone && loc.tz && isValidZone(loc.tz)) dataZone.textContent = `${loc.tz.replace(/_/g, " ")}, ${formatOffset(getOffsetForTick(ts, loc.tz))}`;
    if (dataSource) dataSource.textContent = W.data.sources[loc.mode === "manual" || loc.mode === "device" ? loc.mode : loc.src] || W.data.waiting;
  }

  function syncDataLoop() {
    if (dataTimer) {
      clearInterval(dataTimer);
      dataTimer = 0;
    }
    if (!document.hidden) {
      updateDataBand();
      dataTimer = setInterval(updateDataBand, 500);
    }
  }

  if (dataEpochBtn) {
    dataEpochBtn.addEventListener("click", () => {
      const val = dataEpochBtn.dataset.epoch || String(Math.floor(getAtomicTime() / 1000));
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).catch(() => {});
      }
      copiedUntil = Date.now() + 1500;
      if (dataEpoch) dataEpoch.textContent = W.data.copied;
      setTimeout(() => {
        if (Date.now() >= copiedUntil) updateDataBand();
      }, 1550);
    });
  }

  // ---- Place & Display controls ----
  const locCitiesGrp = $("#loc-manual-cities");
  if (locCitiesGrp) {
    locCitiesGrp.textContent = "";
    for (const c of CITIES) {
      const opt = document.createElement("option");
      opt.value = c.tz;
      opt.textContent = cityNameFor(c);
      locCitiesGrp.appendChild(opt);
    }
  }
  const locDeviceOpt = $("#loc-manual-device");
  if (locDeviceOpt) {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      locDeviceOpt.textContent = `${W.place.deviceOpt} (${tz})`;
    } catch (_) {}
  }

  const btnLocGps = $("#btn-loc-gps");
  if (btnLocGps) {
    btnLocGps.addEventListener("click", () => {
      CFG.loc.mode = "auto";
      resolveLocation({ allowPrompt: true });
    });
  }
  const btnLocRefresh = $("#btn-loc-refresh");
  if (btnLocRefresh) {
    btnLocRefresh.addEventListener("click", () => {
      resolveLocation({ allowPrompt: false });
    });
  }
  const locManual = $("#loc-manual");
  if (locManual) {
    locManual.addEventListener("change", (e) => {
      const v = e.target.value;
      if (v === "auto") {
        CFG.loc = { mode: "auto" };
        saveConfig();
        resolveLocation({ allowPrompt: false });
      } else if (v === "device") {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        CFG.loc = {
          mode: "device",
          tz,
          label: labelFromZone(tz),
          src: "device",
          at: Date.now()
        };
        saveConfig();
        applyLocation();
      } else {
        const city = CITIES.find((c) => c.tz === v);
        CFG.loc = {
          mode: "manual",
          tz: v,
          label: city ? cityNameFor(city) : labelFromZone(v),
          src: "manual",
          lat: city ? city.lat : undefined,
          lon: city ? city.lon : undefined,
          at: Date.now()
        };
        saveConfig();
        applyLocation();
      }
    });
  }

  const cfg24h = $("#cfg-24h");
  const cfgMs = $("#cfg-ms");
  const btnFullscreen = $("#btn-fullscreen");

  if (cfg24h) {
    cfg24h.checked = CFG.h24;
    cfg24h.addEventListener("change", (e) => {
      CFG.h24 = e.target.checked;
      saveConfig();
      updateFootText(true);
      renderWorldList();
      if (globeCtrl) globeCtrl.redraw();
    });
  }

  if (cfgMs) {
    cfgMs.checked = CFG.ms;
    cfgMs.addEventListener("change", (e) => {
      CFG.ms = e.target.checked;
      saveConfig();
      syncPosterLoop();
    });
  }

  function setHandsMode(handsOn) {
    CFG.mode = handsOn ? "analog" : "digital";
    saveConfig();
    syncHandsUi();
  }

  if (btnHands) {
    btnHands.addEventListener("click", () => {
      setHandsMode(CFG.mode !== "analog");
    });
  }

  function toggleFullscreen() {
    if (!document.documentElement.requestFullscreen) return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }

  if (btnFullscreen) {
    if (!document.documentElement.requestFullscreen) {
      btnFullscreen.hidden = true;
    } else {
      btnFullscreen.addEventListener("click", toggleFullscreen);
    }
  }

  // ---- Band toggle & ResizeObservers ----
  if (swBand) {
    swBand.addEventListener("toggle", syncSwLoops);
    if (typeof ResizeObserver === "function" && swCanvas) {
      new ResizeObserver(() => {
        if (swBand.open) drawSw();
      }).observe(swCanvas);
    }
  }
  if (timerBand) {
    timerBand.addEventListener("toggle", syncTimerLoops);
    if (typeof ResizeObserver === "function" && timerCanvas) {
      new ResizeObserver(() => {
        if (timerBand.open) drawTimer();
      }).observe(timerCanvas);
    }
  }
  if (worldBand) worldBand.addEventListener("toggle", syncWorldLoop);
  if (globeBand && globeCtrl) globeBand.addEventListener("toggle", globeCtrl.sync);

  // ---- Panels above the dock ----
  const tools = [...document.querySelectorAll("details.tool")];
  const closeTools = () => tools.forEach((t) => { t.open = false; });

  function openBandById(id) {
    const el = document.getElementById(id);
    if (el) el.open = !el.open;
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest(".tool-close")) {
      const tool = e.target.closest("details");
      tool.open = false;
      $("summary", tool).focus();
    } else if (placeBtn && placeBtn.contains(e.target)) {
      $("#p-place").open = true;
    } else if (!e.target.closest("#dock")) {
      closeTools();
    }
  });
  // Older browsers do not know that details with one name exclude each other.
  for (const t of tools) t.addEventListener("toggle", () => { if (t.open) tools.forEach((o) => { if (o !== t) o.open = false; }); });

  document.addEventListener("keydown", (e) => {
    const activeEl = document.activeElement;
    const tag = activeEl ? activeEl.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const k = e.key.toLowerCase();
    if (k === "f") {
      e.preventDefault();
      toggleFullscreen();
    } else if (k === "s") {
      openBandById("p-stopwatch");
    } else if (k === "t") {
      openBandById("p-timer");
    } else if (k === "g") {
      openBandById("p-globe");
    } else if (k === "w") {
      openBandById("p-world");
    } else if (k === "l") {
      openBandById("p-place");
    } else if (e.key === "Escape") {
      closeTools();
    }
  });

  // ---- Observers & Visibility ----
  if (hallEl && typeof IntersectionObserver === "function") {
    new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          posterInView = entry.isIntersecting;
        }
        syncPosterLoop();
      },
      { threshold: 0.01 }
    ).observe($("#hall-stage"));
  }

  reducedMq.addEventListener("change", () => {
    syncPosterLoop();
    if (globeCtrl) globeCtrl.sync();
  });

  document.addEventListener("visibilitychange", () => {
    syncPosterLoop();
    syncSwLoops();
    syncTimerLoops();
    syncWorldLoop();
    syncDataLoop();
    if (globeCtrl) globeCtrl.sync();

    if (document.visibilityState === "visible") {
      if (Date.now() - lastNtpSync > 60000) syncNTP();
      const locAge = Date.now() - (CFG.loc.at || 0);
      if (CFG.loc.mode === "auto" && locAge > 30 * 60 * 1000) {
        resolveLocation({ allowPrompt: false });
      }
    }
  });

  // ---- Boot ----
  syncHandsUi();
  applyLocation();
  syncDataLoop();
  syncNTP();
  setInterval(syncNTP, 180000);

  const locAgeAtBoot = Date.now() - (CFG.loc.at || 0);
  if (CFG.loc.mode === "auto" && (!CFG.loc.tz || locAgeAtBoot > 12 * 3600 * 1000)) {
    resolveLocation({ allowPrompt: false });
  }
})();
