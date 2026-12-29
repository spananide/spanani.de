// The counting behind /tiktok-wrapped/: node --test site/wrapped.test.mjs
process.env.TZ = "Europe/Berlin";
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import zlib from "node:zlib";

const w = {};
new Function("window", fs.readFileSync(new URL("./src/wrapped.js", import.meta.url), "utf8"))(w);
const { readExport, years, stats, demo } = w.TikTokWrapped;

function zip(files, { method = 8, zeroLocalSizes = false } = {}) {
  const locals = [], centrals = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = Buffer.from(name), data = method === 8 ? zlib.deflateRawSync(text) : Buffer.from(text);
    const local = Buffer.alloc(30), central = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(zeroLocalSizes ? 8 : 0, 6);
    local.writeUInt16LE(method, 8);
    if (!zeroLocalSizes) local.writeUInt32LE(data.length, 18);
    local.writeUInt16LE(n.length, 26);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(method, 10);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt16LE(n.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, n, data);
    centrals.push(central, n);
    offset += 30 + n.length + data.length;
  }
  const dir = Buffer.concat(centrals), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dir, end]);
}

const read = (...parts) => readExport(new Blob(parts));
const code = (c) => (e) => e.code === c;
const small = { "Your Activity": { "Watch History": { VideoList: [] } } };
const json = JSON.stringify(small);

test("reads the ZIP in every form TikTok or a phone may produce", async () => {
  assert.deepEqual(await read(zip({ "user_data_tiktok.json": json })), small);
  assert.deepEqual(await read(zip({ "a/user_data.json": json }, { method: 0 })), small);
  assert.deepEqual(await read(zip({ "__MACOSX/x.json": "no", "x.json": json }, { zeroLocalSizes: true })), small);
  assert.deepEqual(await read(json), small);
  assert.deepEqual(await read("\uFEFF" + json), small);
});

test("says what is wrong with a file", async () => {
  await assert.rejects(read(zip({ "Watch History.txt": "x" })), code("txt"));
  await assert.rejects(read(zip({ "photo.jpg": "x" })), code("nojson"));
  await assert.rejects(read(zip({ "x.json": json }).subarray(0, 60)), code("badzip"));
  await assert.rejects(read(zip({ "x.json": json }, { method: 12 })), code("badzip"));
  const broken = zip({ "x.json": json });
  broken.fill(0xff, 36, 46);
  await assert.rejects(read(broken), code("badzip"));
  await assert.rejects(read("hello"), code("badjson"));
  await assert.rejects(read(""), code("badjson"));
  await assert.rejects(read(zip({ "x.json": "{" })), code("badjson"));
  await assert.rejects(read('{"a":1}'), code("notiktok"));
  await assert.rejects(read("null"), code("notiktok"));
});

const watch = (...items) => ({ "Your Activity": { "Watch History": { VideoList: items.map(([Date, Link = "a"]) => ({ Date, Link })) } } });

test("time, skipped videos and sessions", () => {
  // Gaps: 1, 2, 60, 600 (same session), 601 (new one). Listed newest first, like TikTok does.
  const s = stats(watch(["2026-05-05 10:21:04"], ["2026-05-05 10:11:03"], ["2026-05-05 10:01:03"], ["2026-05-05 10:00:03"], ["2026-05-05 10:00:01"], ["2026-05-05 10:00:00"]), 2026);
  assert.equal(s.videos, 6);
  assert.equal(Math.round(s.hours * 3600), 1 + 2 + 60 + 15 + 15 + 15);
  assert.equal(s.skipShare, 2 / 4);
  assert.deepEqual(s.session, { start: Date.UTC(2026, 4, 5, 10), minutes: 11, videos: 5 });
  assert.equal(s.peakHour, 12);
  assert.deepEqual(s.rewatch, { link: "a", n: 6 });
});

test("days, months and streaks, also over the change to summer time", () => {
  const s = stats(watch(["2026-01-10 12:00:00", "a"], ["2026-03-28 12:00:00", "b"], ["2026-03-29 12:00:00", "c"], ["2026-03-29 12:05:00", "d"], ["2026-03-30 12:00:00", "e"]), 2026);
  assert.deepEqual(s.months, [{ key: "2026-01", n: 1 }, { key: "2026-02", n: 0 }, { key: "2026-03", n: 4 }]);
  assert.deepEqual(s.topMonth, { key: "2026-03", n: 4 });
  assert.deepEqual(s.record, { day: "2026-03-29", n: 2 });
  assert.deepEqual(s.streak, { days: 3, from: "2026-03-28", to: "2026-03-30" });
  assert.equal(s.days, 80);
  assert.equal(s.byDay.length, 80);
  assert.deepEqual(s.byDay.at(-2), { day: "2026-03-29", n: 2 });
  assert.equal(s.zeroDays, 76);
  assert.equal(s.rewatch, null);
});

test("local time decides about year and night", () => {
  const d = watch(["2025-12-31 23:30:00"], ["2025-12-31 22:30:00"], ["2026-01-02 00:10:00"], ["2026-01-02 03:59:59"], ["2026-01-02 04:00:00"], ["1969-12-31 23:59:59"], ["N/A"]);
  assert.deepEqual(years(d), [{ year: 2026, n: 4 }, { year: 2025, n: 1 }]);
  const s = stats(d, 2026);
  assert.equal(s.videos, 4);
  assert.equal(s.nights, 1);
  assert.equal(s.nightShare, 3 / 4);
  assert.equal(stats(d, "all").videos, 5);
});

test("searches, comments, chats, LIVE and gifts", () => {
  const Date = "2026-06-01 10:00:00";
  const s = stats({
    Comment: { Comments: { CommentsList: [{ date: Date + " UTC", comment: "❤️❤️❤️ 1 ©" }, { date: Date + " UTC", comment: "😂" }, { date: Date + " UTC", comment: "gut 😂" }, { date: "2025-06-01 10:00:00 UTC", comment: "❤️" }] } },
    "Direct Message": {
      "Direct Messages": { ChatHistory: {
        "Chat History with a.b:": [{ Date, From: "a.b", Content: "https://www.tiktokv.com/share/video/1/" }, { Date, From: "me", Content: "tiktok ist toll" }],
        "Chat History with c:": [{ Date, From: "c", Content: "https://vm.tiktok.com/x" }]
      } },
      "Group Chat": { GroupChat: { "Group Chat with g:": [{ Date, From: "x", Content: "x" }, { Date, From: "x", Content: "x" }, { Date, From: "x", Content: "x" }] } }
    },
    "Likes and Favorites": { "Like List": { ItemFavoriteList: [{ date: Date, link: "x" }] }, "Favorite Videos": { FavoriteVideoList: [{ Date, Link: "x" }, { Date, Link: "y" }] } },
    "TikTok Live": { "Watch Live History": { WatchLiveMap: { 1: { WatchTime: Date, Link: "", Comments: [{ CommentTime: Date, CommentContent: "hi" }, { CommentTime: Date, CommentContent: "" }] }, 2: { WatchTime: "", Comments: null } } } },
    "Your Activity": {
      Purchases: { SendGifts: { SendGifts: [{ Date, GiftAmount: "1", UserName: "x" }] } },
      Searches: { SearchList: [{ Date, SearchTerm: "Zug" }, { Date, SearchTerm: "\u200FKatzen " }, { Date, SearchTerm: "katzen" }, { Date, SearchTerm: "ka  tzen" }, { Date, SearchTerm: "N/A" }] }
    }
  }, 2026);
  assert.deepEqual(s.searches, { total: 5, top: [{ term: "katzen", n: 2 }, { term: "zug", n: 1 }, { term: "ka tzen", n: 1 }] });
  assert.deepEqual(s.emoji, { char: "😂", n: 2 });
  assert.deepEqual([s.likes, s.favorites, s.comments], [1, 2, 3]);
  assert.deepEqual(s.chat, { name: "a.b", n: 2, shared: 1 });
  assert.deepEqual([s.messages, s.shared], [3, 2]);
  assert.deepEqual(s.live, { streams: 1, comments: 1, gifts: 1 });
  assert.deepEqual([s.videos, s.hours, s.type, s.record, s.session, s.streak, s.peakHour], [0, 0, null, null, null, null, null]);
  assert.equal(s.from, globalThis.Date.UTC(2026, 5, 1, 10));
});

test("older key names, empty and missing lists", () => {
  const s = stats({ Activity: { "Video Browsing History": { VideoList: [{ date: "2024-02-02 10:00:00", link: "x" }] }, "Like List": { ItemFavoriteList: [{ Date: "2024-02-02 10:00:00", Link: "x" }] }, "Search History": { SearchList: null } }, "Direct Message": null }, 2024);
  assert.deepEqual([s.videos, s.likes, s.searches.total, s.chat], [1, 1, 0, null]);
  const empty = stats({ "Your Activity": { "Watch History": { VideoList: null } } }, "all");
  assert.deepEqual([empty.videos, empty.from, empty.type, empty.byDay.length], [0, null, null, 0]);
  assert.deepEqual(years({}), []);
});

test("all years: old likes stay out when there are no videos from that time", () => {
  const d = watch(["2026-01-05 12:00:00"], ["2025-11-05 12:00:00"]);
  d["Likes and Favorites"] = { "Like List": { ItemFavoriteList: [{ date: "2022-01-01 10:00:00" }, { date: "2025-11-05 08:00:00" }, { date: "2026-01-06 10:00:00" }] } };
  assert.equal(stats(d, "all").likes, 2);
});

test("the example fills every card and never changes", () => {
  const d = demo(), s = stats(d, 2026);
  assert.deepEqual(d, demo());
  assert.deepEqual(years(d).map((y) => y.year), [2026]);
  for (const k of ["record", "topMonth", "session", "streak", "rewatch", "emoji", "chat", "type"]) assert.ok(s[k], k);
  assert.deepEqual(s.searches.top.map((t) => t.term), ["pasta rezept", "katzen", "minecraft haus", "tanz tutorial", "zimmer deko"]);
  assert.ok(s.videos > 18000 && s.videos < 32000, `videos ${s.videos}`);
  assert.ok(s.live.streams && s.live.comments && s.live.gifts && s.nights && s.zeroDays && s.favorites);
});

test("150,000 videos in under two seconds", () => {
  const start = Date.UTC(2026, 0, 2);
  const VideoList = Array.from({ length: 150000 }, (_, i) => ({ Date: new Date(start + i * 180000).toISOString().slice(0, 19).replace("T", " "), Link: "l" + (i % 9000) }));
  const d = { "Your Activity": { "Watch History": { VideoList } } };
  const t = performance.now();
  assert.equal(stats(d, 2026).videos, 150000);
  assert.ok(performance.now() - t < 2000, `${performance.now() - t} ms`);
});
