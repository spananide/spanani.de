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

// 6. The face: digits stay inside the box, never overlap, and a slot does not depend on the digit in it.
const FACES = [[328, 520], [700, 700], [1344, 600], [3300, 1100], [780, 180], [560, 120]];
for (const groups of [[2, 2], [2, 2, 2], [3, 2, 2]]) {
  for (const [W, H] of FACES) {
    const L = ClockCore.timeLayout(groups, 2, W, H);
    const name = `${groups} in ${W}x${H}`;
    assert.equal(L.slots.length, groups.reduce((a, b) => a + b, 0) + 2, `slots for ${name}`);
    for (const s of [...L.slots, ...L.ms]) {
      assert.ok(s.x >= -1e-6 && s.y >= -1e-6 && s.x + s.w <= W + 1e-6 && s.y + s.h <= H + 1e-6, `slot inside ${name}`);
    }
    L.slots.forEach((a, i) => L.slots.slice(i + 1).forEach((b) => {
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `no overlap in ${name}`);
    }));
    assert.ok(L.ampm.y + L.ampm.size <= H + 1e-6, `AM/PM inside ${name}`);
  }
}
assert.equal(ClockCore.timeLayout([2, 2], 2, 328, 520).stacked, true, "upright phone: hours over minutes");
assert.equal(ClockCore.timeLayout([2, 2], 2, 1344, 600).stacked, false, "desktop: one row");

// 7. The edge of the window as a dial
const rim = ClockCore.rimPoints(400, 200, 200, 100);
assert.deepEqual([0, 15, 30, 45].map((i) => rim[i].edge), ["top", "right", "bottom", "left"]);
assert.deepEqual([Math.round(rim[0].x), Math.round(rim[0].y), Math.round(rim[15].x), Math.round(rim[15].y)], [200, 0, 400, 100]);
for (const p of rim) assert.ok(p.x > -1e-6 && p.x < 400 + 1e-6 && p.y > -1e-6 && p.y < 200 + 1e-6, "mark on the edge");

// 8. Shadow of a 10 x 10 square pushed 30 to the right: all pieces turn the same way and cover x from 0 to 40.
const pieces = [];
ClockCore.sweep([[[0, 0], [10, 0], [10, 10], [0, 10]]], 30, 0, (...q) => pieces.push(q));
assert.equal(pieces.length, 2, "edges along the light have no shadow of their own");
const area = (q) => q.reduce((sum, _, i) => (i % 2 ? sum : sum + q[i] * q[(i + 3) % 8] - q[(i + 2) % 8] * q[i + 1]), 0) / 2;
assert.ok(pieces.every((q) => Math.sign(area(q)) === Math.sign(area(pieces[0]))), "same turn");
assert.equal(Math.max(...pieces.flatMap((q) => q.filter((_, i) => i % 2 === 0))), 40);

console.log("PASS clock.test.mjs");
