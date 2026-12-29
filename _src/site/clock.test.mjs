import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const digitsJson = fs.readFileSync(path.join(__dirname, "digits.json"), "utf8");
const digitsSrc = fs.readFileSync(path.join(__dirname, "src", "digits.js"), "utf8").replace("__DIGITS__", digitsJson);
const clockSrc = fs.readFileSync(path.join(__dirname, "src", "clock.js"), "utf8");

const digitsCtx = {
  window: {},
  console,
  Math,
  Number,
  String,
  Array
};
digitsCtx.globalThis = digitsCtx;
vm.runInNewContext(digitsSrc, digitsCtx);
const Digits = digitsCtx.window.Digits;

const clockCtx = {
  console,
  Intl,
  Math,
  Date,
  Buffer,
  Number,
  String,
  Array,
  Object,
  atob
};
clockCtx.globalThis = clockCtx;
vm.runInNewContext(clockSrc, clockCtx);
const ClockCore = clockCtx.ClockCore;

assert.ok(Digits && typeof Digits.layout === "function", "Digits.layout loaded");
assert.ok(ClockCore && typeof ClockCore.parseServerTime === "function", "ClockCore loaded");

// 1. parseServerTime
assert.equal(
  ClockCore.parseServerTime({ dateTime: "2026-12-26T09:05:54.1234567" }),
  Date.UTC(2026, 11, 26, 9, 5, 54, 123)
);
assert.equal(
  ClockCore.parseServerTime({ utc_datetime: "2026-12-26T09:05:54.987654+00:00" }),
  Date.UTC(2026, 11, 26, 9, 5, 54, 987)
);
assert.equal(
  ClockCore.parseServerTime({ date: "2026-12-26", time: "09:05:54.050000" }),
  Date.UTC(2026, 11, 26, 9, 5, 54, 50)
);
assert.ok(Number.isNaN(ClockCore.parseServerTime({ dateTime: "2026-12-26T09:05:54" })));
assert.ok(Number.isNaN(ClockCore.parseServerTime({})));
assert.ok(Number.isNaN(ClockCore.parseServerTime(null)));

// 2. driftParts thresholds
const plain = (o) => JSON.parse(JSON.stringify(o));
assert.deepEqual(plain(ClockCore.driftParts(0, 0)), { dir: "ok", n: "", unit: "" });
assert.deepEqual(plain(ClockCore.driftParts(5, 0)), { dir: "ok", n: "", unit: "" });
assert.deepEqual(plain(ClockCore.driftParts(-5, 0)), { dir: "ok", n: "", unit: "" });
assert.deepEqual(plain(ClockCore.driftParts(14, 15)), { dir: "ok", n: "", unit: "" });
assert.deepEqual(plain(ClockCore.driftParts(-15, 15)), { dir: "ok", n: "", unit: "" });

assert.deepEqual(plain(ClockCore.driftParts(326, 10)), { dir: "ahead", n: "326", unit: "ms" });
assert.deepEqual(plain(ClockCore.driftParts(-326, 10)), { dir: "behind", n: "326", unit: "ms" });

assert.deepEqual(plain(ClockCore.driftParts(1234, 10, "en")), { dir: "ahead", n: "1.23", unit: "s" });
assert.deepEqual(plain(ClockCore.driftParts(-1234, 10, "de")), { dir: "behind", n: "1,23", unit: "s" });

assert.deepEqual(plain(ClockCore.driftParts(12345, 10, "en")), { dir: "ahead", n: "12.3", unit: "s" });
assert.deepEqual(plain(ClockCore.driftParts(-12345, 10, "de")), { dir: "behind", n: "12,3", unit: "s" });

assert.deepEqual(plain(ClockCore.driftParts(134000, 10)), { dir: "ahead", n: "2 min 14 s", unit: "" });
assert.deepEqual(plain(ClockCore.driftParts(-134000, 10)), { dir: "behind", n: "2 min 14 s", unit: "" });

assert.deepEqual(plain(ClockCore.driftParts(3660000, 10)), { dir: "ahead", n: "1 h 1 min", unit: "" });
assert.deepEqual(plain(ClockCore.driftParts(-3660000, 10)), { dir: "behind", n: "1 h 1 min", unit: "" });

// 3. decodeLand
const landPts = ClockCore.decodeLand(ClockCore.LAND_BITS, ClockCore.LAND_STEP);
assert.equal(landPts.length, 3673);

function hasLandNear(pts, lat, lon, tol = 2.5) {
  return pts.some(([a, b]) => Math.abs(a - lat) <= tol && Math.abs(b - lon) <= tol);
}
assert.equal(hasLandNear(landPts, 23, 10), true, "land near (23, 10)");
assert.equal(hasLandNear(landPts, -10, -55), true, "land near (-10, -55)");
assert.equal(hasLandNear(landPts, 60, 100), true, "land near (60, 100)");
assert.equal(hasLandNear(landPts, 0, -150), false, "no land near (0, -150)");

// 4. Digits.layout across 00..59 and boxes 280x60 .. 1200x700
const boxes = [
  [280, 60],
  [280, 140],
  [280, 300],
  [320, 120],
  [375, 220],
  [500, 180],
  [600, 60],
  [600, 450],
  [900, 300],
  [1200, 60],
  [1200, 700]
];

for (let n = 0; n < 60; n += 1) {
  const text = String(n).padStart(2, "0");
  for (const [W, H] of boxes) {
    const L = Digits.layout(text, W, H);
    assert.equal(L.digits.length, 2, `digits length for ${text} at ${W}x${H}`);
    assert.ok(!Number.isNaN(L.h) && !Number.isNaN(L.sx) && !Number.isNaN(L.sy), `no NaN scale for ${text} at ${W}x${H}`);
    assert.ok(L.h > 0 && L.h <= H + 1e-9, `height <= H for ${text} at ${W}x${H}`);
    for (const d of L.digits) {
      assert.ok(!Number.isNaN(d.x) && !Number.isNaN(d.w) && !Number.isNaN(d.wd), `no NaN digit for ${text} at ${W}x${H}`);
      assert.ok(d.wd >= 50 && d.wd <= 150, `wd in [50,150] for ${text} at ${W}x${H}`);
      assert.ok(d.x >= 0, `d.x >= 0 for ${text} at ${W}x${H}`);
      assert.ok(d.w > 0, `d.w > 0 for ${text} at ${W}x${H}`);
      assert.ok(d.x + d.w <= W + 1e-9, `d.x + d.w <= W for ${text} at ${W}x${H}`);
    }
    const [d0, d1] = L.digits;
    assert.ok(d0.x + d0.w < d1.x, `no overlap for ${text} at ${W}x${H}`);
  }
}

// 5. The 3D digits: old digit until edge-on, new digit after, and the turn ends at the resting picture's neighbours.
const turn = Array.from({ length: 101 }, (_, i) => Digits.spin("3", "4", i / 100));
assert.deepEqual([{ ...turn[0] }, { ...turn[100] }], [{ digit: "3", frame: 8 }, { digit: "4", frame: 7 }]);
const swap = turn.findIndex((s) => s.digit === "4");
assert.equal(turn[swap - 1].frame, 12, "swaps edge-on");
assert.equal(turn[swap].frame, 0, "swaps edge-on");
assert.ok(turn.every((s, i) => s.digit === (i < swap ? "3" : "4")), "swaps once");

// 6. Sun: heights at noon on the longest and shortest day follow from the latitude alone.
const at = (iso) => Date.parse(iso);
const near = (a, b, d, msg) => assert.ok(Math.abs(a - b) <= d, `${msg}: ${a} should be ${b}`);
const berlin = [52.52, 13.4];
const topOf = (day, lat, lon) => Math.max(...Array.from({ length: 1440 }, (_, i) => ClockCore.sunAt(at(`${day}T00:00:00Z`) + i * 6e4, lat, lon).alt));
near(topOf("2026-06-21", ...berlin), 90 - 52.52 + 23.44, 0.1, "Berlin, longest day");
near(topOf("2026-12-21", ...berlin), 90 - 52.52 - 23.44, 0.1, "Berlin, shortest day");
near(topOf("2026-12-21", -33.87, 151.21), 90 - 33.87 + 23.44, 0.1, "Sydney, longest day");

// 7. Sunrise and sunset, checked against almanac times (to three minutes)
const minutes = (ts) => (ts / 6e4) % 1440;
const clockTime = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
for (const [name, noon, lat, lon, rise, set] of [
  ["Berlin in June", "2026-06-21T11:00:00Z", ...berlin, "02:43", "19:33"],
  ["Berlin in December", "2026-12-21T11:00:00Z", ...berlin, "07:15", "14:54"],
  ["Greenwich in March", "2026-03-20T12:00:00Z", 51.48, 0, "06:03", "18:13"]
]) {
  const t = ClockCore.sunTimes(at(noon), lat, lon);
  near(minutes(t.rise), clockTime(rise), 3, `${name}, rise`);
  near(minutes(t.set), clockTime(set), 3, `${name}, set`);
  near(ClockCore.sunAt(t.rise, lat, lon).way, 0, 0.002, `${name}, way at sunrise`);
  near(ClockCore.sunAt(t.set, lat, lon).way, 1, 0.002, `${name}, way at sunset`);
}
assert.equal(ClockCore.sunTimes(at("2026-06-21T12:00:00Z"), 78.2, 15.6), null, "midnight sun: no sunset");
assert.equal(ClockCore.sunTimes(at("2026-12-21T12:00:00Z"), 78.2, 15.6), null, "polar night: no sunrise");

// 8. Moon: the total solar eclipse of 12 August 2026 is a new moon, the eclipse of 28 August 2026 a full moon.
const phase = (iso) => ClockCore.moonAt(at(iso), ...berlin).phase;
near(Math.min(phase("2026-08-12T17:37:00Z"), 1 - phase("2026-08-12T17:37:00Z")), 0, 0.01, "new moon");
near(phase("2026-08-28T04:18:00Z"), 0.5, 0.01, "full moon");
// During the eclipse the moon stands in front of the sun.
const eclipse = [at("2026-08-12T17:46:00Z"), 65.2, -25.2];
near(ClockCore.moonAt(...eclipse).alt, ClockCore.sunAt(...eclipse).alt, 1.5, "moon in front of the sun");

// 9. Sky colours: always four, always valid, and darker the lower the sun
const light = (alt) => ClockCore.skyColors(alt).flat().reduce((a, b) => a + b);
for (let alt = -90; alt <= 90; alt += 1) {
  const c = ClockCore.skyColors(alt);
  assert.ok(c.length === 4 && c.flat().every((v) => v >= 0 && v <= 1), `colours at ${alt}`);
  assert.ok(light(alt) >= light(alt - 1) - 0.06, `no dark step at ${alt}`);
}
assert.equal(ClockCore.cssColor([0, 1, 0.5]), "rgb(0 255 186)");

console.log("PASS clock.test.mjs");
