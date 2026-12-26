// TikTok Wrapped: reads a TikTok data export and counts it. No DOM and no requests in here, the page is site/pages/wrapped.html.
(function () {
  'use strict';

  const fail = (code) => Object.assign(new Error(code), { code });

  /* Reading the file */

  const KNOWN = ['your activity', 'activity', 'likes and favorites', 'profile and settings', 'profile', 'direct message', 'tiktok live', 'comment'];

  async function readExport(file) {
    const buf = await file.arrayBuffer();
    const isZip = buf.byteLength > 4 && new DataView(buf).getUint32(0, true) === 0x04034b50;
    const text = isZip ? await jsonFromZip(buf) : new TextDecoder().decode(buf);
    let data;
    try {
      data = JSON.parse(text.replace(/^\uFEFF/, ''));
    } catch (e) {
      throw fail('badjson');
    }
    if (!data || typeof data !== 'object' || !Object.keys(data).some((k) => KNOWN.includes(k.trim().toLowerCase()))) throw fail('notiktok');
    return data;
  }

  async function jsonFromZip(buf) {
    const view = new DataView(buf);
    let entry;
    let bytes;
    try {
      entry = findJson(view);
      const at = entry.offset;
      if (view.getUint32(at, true) !== 0x04034b50) throw fail('badzip');
      // The local header may hold zeros as sizes, so only the name and extra lengths come from it.
      const start = at + 30 + view.getUint16(at + 26, true) + view.getUint16(at + 28, true);
      if (start + entry.size > buf.byteLength) throw fail('badzip');
      bytes = new Uint8Array(buf, start, entry.size);
    } catch (e) {
      throw e.code ? e : fail('badzip'); // a RangeError from the DataView
    }
    if (entry.method === 0) return new TextDecoder().decode(bytes);
    if (typeof DecompressionStream === 'undefined') throw fail('old');
    try {
      return await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    } catch (e) {
      throw fail('badzip');
    }
  }

  function findJson(view) {
    let end = view.byteLength - 22;
    const stop = Math.max(0, end - 65535);
    while (end >= stop && view.getUint32(end, true) !== 0x06054b50) end--;
    if (end < stop) throw fail('badzip');

    let at = view.getUint32(end + 16, true);
    let otherFormat = false;
    for (let i = view.getUint16(end + 10, true); i > 0; i--) {
      if (view.getUint32(at, true) !== 0x02014b50) throw fail('badzip');
      const nameLength = view.getUint16(at + 28, true);
      const name = new TextDecoder().decode(new Uint8Array(view.buffer, at + 46, nameLength)).toLowerCase();
      if (name.endsWith('.json') && !name.startsWith('__macosx/')) {
        const method = view.getUint16(at + 10, true);
        const size = view.getUint32(at + 20, true);
        const offset = view.getUint32(at + 42, true);
        const encrypted = view.getUint16(at + 8, true) & 1;
        if (encrypted || (method !== 0 && method !== 8) || size === 0xffffffff || offset === 0xffffffff) throw fail('badzip');
        return { method, size, offset };
      }
      if (/\.(txt|html)$/.test(name)) otherFormat = true;
      at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
    }
    throw fail(otherFormat ? 'txt' : 'nojson');
  }

  /* Finding things in it: older exports use other names and letter cases */

  const ACT = ['Your Activity', 'Activity'];
  const LIKES = ['Likes and Favorites', ...ACT];

  const keyOf = (obj, name) => Object.keys(obj).find((k) => k.trim().toLowerCase() === name.toLowerCase());

  function dig(obj, ...steps) {
    if (!steps.length) return obj;
    if (!obj || typeof obj !== 'object') return undefined;
    for (const name of [].concat(steps[0])) {
      const key = keyOf(obj, name);
      const hit = key === undefined ? undefined : dig(obj[key], ...steps.slice(1));
      if (hit !== undefined && hit !== null) return hit;
    }
    return undefined;
  }

  const DATE = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d)/;

  // Dates are UTC without saying so. Safari cannot read them with new Date(string).
  function parse(s) {
    const m = DATE.exec(s);
    return m && +m[1] >= 2016 ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]) : NaN;
  }

  // [{ t, v }] with the time in ms and the text of one field. The real key names come from the first item.
  function events(list, dateName, valueName) {
    if (!Array.isArray(list) || !list.length) return [];
    const dateKey = keyOf(list[0] || {}, dateName);
    const valueKey = valueName && keyOf(list[0] || {}, valueName);
    const out = [];
    for (const item of list) {
      const t = item ? parse(item[dateKey]) : NaN;
      if (t !== t) continue;
      const v = valueKey ? item[valueKey] : '';
      out.push({ t, v: v === null || v === undefined || v === 'N/A' ? '' : String(v) });
    }
    return out;
  }

  const watched = (d) => events(dig(d, ACT, ['Watch History', 'Video Browsing History'], 'VideoList'), 'Date', 'Link');
  const searched = (d) => events(dig(d, ACT, ['Searches', 'Search History'], 'SearchList'), 'Date', 'SearchTerm');
  const liked = (d) => events(dig(d, LIKES, 'Like List', 'ItemFavoriteList'), 'Date');
  const saved = (d) => events(dig(d, LIKES, 'Favorite Videos', 'FavoriteVideoList'), 'Date');
  const commented = (d) => events(dig(d, 'Comment', 'Comments', 'CommentsList'), 'Date', 'Comment');
  const gifted = (d) => events(dig(d, ACT, 'Purchases', 'SendGifts', 'SendGifts'), 'Date');

  function chats(d) {
    return Object.entries(dig(d, ['Direct Message', 'Direct Messages'], ['Direct Messages', 'Chat History'], 'ChatHistory') || {})
      .map(([key, list]) => ({ name: key.replace(/^chat history with\s*/i, '').replace(/:\s*$/, ''), list: events(list, 'Date', 'Content') }));
  }

  const streams = (d) => Object.values(dig(d, 'TikTok Live', 'Watch Live History', 'WatchLiveMap') || {}).filter(Boolean);

  /* Local calendar */

  const two = (n) => String(n).padStart(2, '0');
  const dayKey = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  const monthKey = (d) => dayKey(d).slice(0, 7);
  const midnight = (d, plus = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + plus);

  const count = (map, key) => map.set(key, (map.get(key) || 0) + 1);

  // [key, n] of the biggest entry; the first one wins a tie.
  function top(map) {
    let best = null;
    for (const e of map) if (!best || e[1] > best[1]) best = e;
    return best;
  }

  function years(data) {
    let list = watched(data);
    if (!list.length) list = [...liked(data), ...searched(data), ...commented(data)];
    const map = new Map();
    for (const e of list) count(map, new Date(e.t).getFullYear());
    return [...map].map(([year, n]) => ({ year, n })).sort((a, b) => b.year - a.year);
  }

  const NOISE = /[\u200B-\u200F\u202A-\u202E\uFEFF]/g;
  const EMOJI = /\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*/gu;
  const TIKTOK_LINK = /https?:\/\/[^\s]*tiktok/i;

  function stats(data, year) {
    const watch = watched(data).filter((e) => year === 'all' || new Date(e.t).getFullYear() === year).sort((a, b) => a.t - b.t);
    // Likes reach back years, watched videos only about one. "all" means the time with videos, or the two would not compare.
    const since = watch.length ? midnight(new Date(watch[0].t)).getTime() : 0;
    const inRange = (e) => (year === 'all' ? e.t >= since : new Date(e.t).getFullYear() === year);
    const search = searched(data).filter(inRange);
    const likes = liked(data).filter(inRange);
    const comments = commented(data).filter(inRange);
    const favorites = saved(data).filter(inRange).length;
    const videos = watch.length;

    const span = videos ? watch : [...likes, ...search, ...comments].sort((a, b) => a.t - b.t);
    const from = span.length ? span[0].t : null;
    const to = span.length ? span[span.length - 1].t : null;

    /* Videos: one pass over the sorted list */
    const perDayMap = new Map();
    const links = new Map();
    const nightDays = new Set();
    const byHour = new Array(24).fill(0);
    let seconds = 0;
    let gaps = 0;
    let skipped = 0;
    let session = null;
    let start = 0;

    for (let i = 0; i < videos; i++) {
      const { t, v } = watch[i];
      const d = new Date(t);
      const h = d.getHours();
      byHour[h]++;
      count(perDayMap, dayKey(d));
      if (v) count(links, v);
      if (h >= 1 && h < 5) nightDays.add(dayKey(d));

      const gap = i + 1 < videos ? (watch[i + 1].t - t) / 1000 : Infinity;
      // TikTok does not store how long a video ran. Up to three minutes the gap counts, after that the phone was put away.
      seconds += gap <= 180 ? gap : 15;
      if (gap <= 600) {
        gaps++;
        if (gap <= 2) skipped++;
      } else {
        const length = t - watch[start].t;
        if (!session || length > session.length) session = { length, start: watch[start].t, minutes: Math.round(length / 60000), videos: i - start + 1 };
        start = i + 1;
      }
    }

    /* Days and months, also the empty ones */
    const byDay = [];
    const monthMap = new Map();
    let streak = null;
    let run = 0;
    if (videos) {
      const last = dayKey(new Date(to));
      for (let i = 0, first = new Date(from), key = ''; key !== last; i++) {
        const d = midnight(first, i);
        key = dayKey(d);
        const n = perDayMap.get(key) || 0;
        byDay.push({ day: key, n });
        monthMap.set(monthKey(d), (monthMap.get(monthKey(d)) || 0) + n);
        run = n ? run + 1 : 0;
        if (run && (!streak || run > streak.days)) streak = { days: run, from: byDay[i - run + 1].day, to: key };
      }
    }

    const activeDays = perDayMap.size;
    const perDay = activeDays ? Math.round(videos / activeDays) : 0;
    const record = top(perDayMap);
    const topMonth = top(monthMap);
    const rewatch = top(links);
    const peak = byHour.indexOf(byHour.reduce((a, b) => Math.max(a, b), 0));
    const nightShare = videos ? (byHour[23] + byHour[0] + byHour[1] + byHour[2] + byHour[3] + byHour[4]) / videos : 0;
    const skipShare = gaps ? skipped / gaps : 0;

    /* Words */
    const terms = new Map();
    for (const e of search) {
      const term = e.v.normalize('NFC').replace(NOISE, '').replace(/\s+/g, ' ').trim().toLowerCase();
      if (term) count(terms, term);
    }
    const emojis = new Map();
    for (const e of comments) {
      // Once per comment, or a single row of hearts would win the year.
      for (const char of new Set(e.v.match(EMOJI) || [])) if (!/[©®™]/.test(char)) count(emojis, char);
    }
    const emoji = top(emojis);

    /* People */
    let chat = null;
    let shared = 0;
    let messages = 0;
    for (const c of chats(data)) {
      const list = c.list.filter(inRange);
      const links2 = list.filter((e) => TIKTOK_LINK.test(e.v)).length;
      messages += list.length;
      shared += links2;
      if (list.length && (!chat || list.length > chat.n)) chat = { name: c.name, n: list.length, shared: links2 };
    }
    const live = { streams: 0, comments: 0, gifts: gifted(data).filter(inRange).length };
    for (const s of streams(data)) {
      live.streams += events([s], 'WatchTime').filter(inRange).length;
      live.comments += events(dig(s, 'Comments'), 'CommentTime', 'CommentContent').filter((e) => e.v.trim() && inRange(e)).length;
    }

    /* The type: how far above a usual value is each habit? The furthest one wins. */
    let type = null;
    if (videos) {
      type = [
        ['nachteule', nightShare, 0.2],
        ['speedscroller', skipShare, 0.25],
        ['sammler', (likes.length + favorites) / videos, 0.06],
        ['quasselstrippe', (comments.length + live.comments + messages) / videos, 0.03],
        ['dauergast', perDay, 250]
      ].map(([id, value, usual]) => ({ id, value, score: value / usual })).reduce((a, b) => (b.score > a.score ? b : a));
    }

    return {
      year, from, to,
      days: byDay.length,
      videos, activeDays, perDay,
      hours: seconds / 3600,
      skipShare,
      months: [...monthMap].map(([key, n]) => ({ key, n })),
      topMonth: topMonth && { key: topMonth[0], n: topMonth[1] },
      record: record && { day: record[0], n: record[1] },
      byDay, byHour,
      peakHour: videos ? peak : null,
      nights: nightDays.size,
      nightShare,
      session: session && { start: session.start, minutes: session.minutes, videos: session.videos },
      streak,
      zeroDays: byDay.length - activeDays,
      rewatch: rewatch && rewatch[1] > 1 ? { link: rewatch[0], n: rewatch[1] } : null,
      searches: { total: search.length, top: [...terms].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([term, n]) => ({ term, n })) },
      likes: likes.length,
      favorites,
      comments: comments.length,
      emoji: emoji && { char: emoji[0], n: emoji[1] },
      chat, shared, messages, live,
      type: type && { id: type.id, value: type.value }
    };
  }

  /* Invented data in the shape of a real export, the same every time */

  function demo() {
    let seed = 20260102;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    const stamp = (ms) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
    const FIRST = Date.UTC(2026, 0, 2);
    const DAYS = 353;
    const any = () => stamp(FIRST + int(0, DAYS - 1) * 864e5 + int(9, 21) * 36e5 + int(0, 3599) * 1000);
    const many = (n, make) => Array.from({ length: n }, (_, i) => make(i));
    const link = (id) => `https://www.tiktokv.com/share/video/${1000000000000000000n + BigInt(id)}/`;

    const VideoList = [];
    const off = new Set([47, 48, 101, 166, 230, 291]);
    for (let day = 0; day < DAYS; day++) {
      if (off.has(day)) continue;
      const month = new Date(FIRST + day * 864e5).getUTCMonth();
      const summer = month === 6 || month === 7;
      const record = day === 134;
      const hours = [pick([6, 11, 12]), 15, pick([16, 17]), pick([18, 19, 20])];
      if (rnd() < (summer ? 0.4 : 0.12)) hours.push(int(22, 24));
      for (const h of hours) {
        let t = FIRST + day * 864e5 + h * 36e5 + int(0, 1500) * 1000;
        const n = record ? 120 : int(5, summer ? 32 : 26);
        for (let i = 0; i < n; i++) {
          VideoList.push({ Date: stamp(t), Link: link(VideoList.length % 1400 === 7 ? 1 : VideoList.length + 10) });
          t += (rnd() < 0.26 ? int(1, 2) : int(3, 60)) * 1000;
        }
      }
    }

    const favourites = ['pasta rezept', 'katzen', 'minecraft haus', 'tanz tutorial', 'zimmer deko'];
    const other = ['song', 'frisur', 'fussball', 'kuchen', 'witz', 'gitarre', 'berge', 'hund', 'lego', 'zug'];
    const SearchList = favourites.flatMap((SearchTerm, i) => many(19 - i * 3, () => ({ Date: any(), SearchTerm })))
      .concat(many(635, (i) => ({ Date: any(), SearchTerm: `${other[i % 10]} ${i}` })));
    const talk = (name, n) => many(n, () => ({ Date: any(), From: name, Content: rnd() < 0.55 ? link(int(1, 9000)) : 'haha' }));

    return {
      demo: true,
      Comment: { Comments: { CommentsList: many(140, () => ({ date: `${any()} UTC`, comment: pick(['stark', 'wie geht das', '😂', 'so gut 😂😂', '🔥', 'erster', '❤️']) })) } },
      'Direct Message': { 'Direct Messages': { ChatHistory: {
        'Chat History with lena.beispiel:': talk('lena.beispiel', 212),
        'Chat History with tim.beispiel:': talk('tim.beispiel', 64),
        'Chat History with mia.beispiel:': talk('mia.beispiel', 31)
      } } },
      'Likes and Favorites': {
        'Favorite Videos': { FavoriteVideoList: many(260, (i) => ({ Date: any(), Link: link(i) })) },
        'Like List': { ItemFavoriteList: many(900, (i) => ({ date: any(), link: link(i) })) }
      },
      'TikTok Live': { 'Watch Live History': { WatchLiveMap: Object.fromEntries(many(90, (i) => {
        const WatchTime = any();
        return [String(7000 + i), { WatchTime, Link: '', Comments: i % 4 ? null : [{ CommentTime: WatchTime, CommentContent: 'hallo' }] }];
      })) } },
      'Your Activity': {
        Purchases: { SendGifts: { SendGifts: many(12, () => ({ Date: any(), GiftAmount: '1', UserName: 'mia.beispiel' })) } },
        Searches: { SearchList },
        'Watch History': { VideoList }
      }
    };
  }

  window.TikTokWrapped = { readExport, years, stats, demo };
})();
