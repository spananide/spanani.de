(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  let camSeq = 0;

  function getPageData() {
    if (window.__SITE_DATA) return window.__SITE_DATA;
    const el = document.getElementById("page-data");
    window.__SITE_DATA = el ? JSON.parse(el.textContent) : {};
    return window.__SITE_DATA;
  }

  function assetUrl(rel) {
    const d = getPageData();
    const base = d.assets || "assets/site/";
    const v = d.v && d.v[rel] ? `?v=${d.v[rel]}` : "";
    return `${base}${rel}${v}`;
  }

  const FLAGS = [
    {
      name: { de: "Deutschland", en: "Germany" },
      ratio: [300, 180],
      draw: () => [
        { tag: "rect", x: 0, y: 0, width: 300, height: 60, fill: "#000000" },
        { tag: "rect", x: 0, y: 60, width: 300, height: 60, fill: "#DD0000" },
        { tag: "rect", x: 0, y: 120, width: 300, height: 60, fill: "#FFCC00" }
      ]
    },
    {
      name: { de: "Frankreich", en: "France" },
      ratio: [300, 200],
      draw: () => [
        { tag: "rect", x: 0, y: 0, width: 100, height: 200, fill: "#002654" },
        { tag: "rect", x: 100, y: 0, width: 100, height: 200, fill: "#FFFFFF" },
        { tag: "rect", x: 200, y: 0, width: 100, height: 200, fill: "#CE1126" }
      ]
    },
    {
      name: { de: "Italien", en: "Italy" },
      ratio: [300, 200],
      draw: () => [
        { tag: "rect", x: 0, y: 0, width: 100, height: 200, fill: "#009246" },
        { tag: "rect", x: 100, y: 0, width: 100, height: 200, fill: "#FFFFFF" },
        { tag: "rect", x: 200, y: 0, width: 100, height: 200, fill: "#CE2B37" }
      ]
    },
    {
      name: { de: "Japan", en: "Japan" },
      ratio: [300, 200],
      draw: () => [
        { tag: "rect", x: 0, y: 0, width: 300, height: 200, fill: "#FFFFFF" },
        { tag: "circle", cx: 150, cy: 100, r: 60, fill: "#BC002D" }
      ]
    },
    {
      name: { de: "Österreich", en: "Austria" },
      ratio: [300, 200],
      draw: () => [
        { tag: "rect", x: 0, y: 0, width: 300, height: 67, fill: "#ED2939" },
        { tag: "rect", x: 0, y: 67, width: 300, height: 66, fill: "#FFFFFF" },
        { tag: "rect", x: 0, y: 133, width: 300, height: 67, fill: "#ED2939" }
      ]
    },
    {
      name: { de: "Polen", en: "Poland" },
      ratio: [320, 200],
      draw: () => [
        { tag: "rect", x: 0, y: 0, width: 320, height: 100, fill: "#FFFFFF" },
        { tag: "rect", x: 0, y: 100, width: 320, height: 100, fill: "#DC143C" }
      ]
    },
    {
      name: { de: "Ukraine", en: "Ukraine" },
      ratio: [300, 200],
      draw: () => [
        { tag: "rect", x: 0, y: 0, width: 300, height: 100, fill: "#0057B7" },
        { tag: "rect", x: 0, y: 100, width: 300, height: 100, fill: "#FFD700" }
      ]
    },
    {
      name: { de: "Schweden", en: "Sweden" },
      ratio: [320, 200],
      draw: () => [
        { tag: "rect", x: 0, y: 0, width: 320, height: 200, fill: "#006AA7" },
        { tag: "rect", x: 100, y: 0, width: 40, height: 200, fill: "#FECC00" },
        { tag: "rect", x: 0, y: 80, width: 320, height: 40, fill: "#FECC00" }
      ]
    },
    {
      name: { de: "Irland", en: "Ireland" },
      ratio: [320, 160],
      draw: () => [
        { tag: "rect", x: 0, y: 0, width: 107, height: 160, fill: "#169B62" },
        { tag: "rect", x: 107, y: 0, width: 106, height: 160, fill: "#FFFFFF" },
        { tag: "rect", x: 213, y: 0, width: 107, height: 160, fill: "#FF883E" }
      ]
    },
    {
      name: { de: "Belgien", en: "Belgium" },
      ratio: [300, 260],
      draw: () => [
        { tag: "rect", x: 0, y: 0, width: 100, height: 260, fill: "#000000" },
        { tag: "rect", x: 100, y: 0, width: 100, height: 260, fill: "#FDDA24" },
        { tag: "rect", x: 200, y: 0, width: 100, height: 260, fill: "#EF3340" }
      ]
    }
  ];

  function createSvgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function clock(el) {
    const data = getPageData();
    const dt = data.demoText || {};

    el.textContent = "";
    const root = document.createElement("div");
    root.className = "dm-root dm-clock";

    const canvas = document.createElement("canvas");
    canvas.className = "dm-clock-canvas";
    canvas.setAttribute("aria-hidden", "true");

    const note = document.createElement("p");
    note.className = "dm-clock-note";
    note.textContent = dt.clockNote || "";

    root.append(canvas, note);
    el.appendChild(root);

    if (!window.Digits || !window.Digits.PosterClock) {
      return { pause() {}, resume() {} };
    }

    const poster = new window.Digits.PosterClock(canvas, {
      getTime() {
        const now = new Date();
        const h = now.getHours();
        const m = now.getMinutes();
        const s = now.getSeconds();
        return {
          h,
          m,
          s,
          ms: now.getMilliseconds(),
          text: [pad2(h), pad2(m), pad2(s)]
        };
      },
      top: 0,
      hands: false
    });
    poster.start();

    return {
      pause() {
        poster.stop();
      },
      resume() {
        poster.start();
      }
    };
  }

  function flags(el) {
    const data = getPageData();
    const lang = data.lang === "en" ? "en" : "de";
    const dt = data.demoText || {};

    el.textContent = "";
    const root = document.createElement("div");
    root.className = "dm-root dm-flags";

    const head = document.createElement("div");
    head.className = "dm-flags-head";

    const prompt = document.createElement("span");
    prompt.textContent = dt.flagAsk || "";

    const streakEl = document.createElement("span");
    streakEl.className = "dm-flags-streak";
    streakEl.textContent = `${dt.streak || "Streak"}: 0`;

    head.append(prompt, streakEl);

    const svgWrap = document.createElement("div");
    svgWrap.className = "dm-flags-svg-wrap";

    const optionsEl = document.createElement("div");
    optionsEl.className = "dm-flags-options";

    const feedbackRow = document.createElement("div");
    feedbackRow.className = "dm-flags-feedback-row";

    const feedbackEl = document.createElement("p");
    feedbackEl.className = "dm-flags-feedback";
    feedbackEl.setAttribute("aria-live", "polite");

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "dm-flags-next";
    nextBtn.textContent = dt.flagNext || "";
    nextBtn.hidden = true;

    feedbackRow.append(feedbackEl, nextBtn);
    root.append(head, svgWrap, optionsEl, feedbackRow);
    el.appendChild(root);

    let currentIdx = -1;
    let streak = 0;
    let answered = false;

    function loadNext() {
      answered = false;
      feedbackEl.textContent = "";
      nextBtn.hidden = true;

      let nextIdx = Math.floor(Math.random() * FLAGS.length);
      if (nextIdx === currentIdx) {
        nextIdx = (nextIdx + 1) % FLAGS.length;
      }
      currentIdx = nextIdx;
      const flag = FLAGS[currentIdx];
      const rightName = flag.name[lang];

      svgWrap.textContent = "";
      const svg = createSvgEl("svg", {
        class: "dm-flags-svg",
        viewBox: `0 0 ${flag.ratio[0]} ${flag.ratio[1]}`,
        role: "img",
        "aria-label": dt.flagAlt || ""
      });
      for (const shape of flag.draw()) {
        const { tag, ...attrs } = shape;
        svg.appendChild(createSvgEl(tag, attrs));
      }
      svgWrap.appendChild(svg);

      const others = shuffle(FLAGS.filter((_, idx) => idx !== currentIdx)).slice(0, 3);
      const choices = shuffle([flag, ...others]);

      optionsEl.textContent = "";
      for (const choice of choices) {
        const choiceName = choice.name[lang];
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dm-flag-opt";
        btn.textContent = choiceName;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          if (choiceName === rightName) {
            streak += 1;
            btn.classList.add("is-right");
            feedbackEl.textContent = `${dt.right} ${rightName}`;
          } else {
            streak = 0;
            btn.classList.add("is-wrong");
            for (const sibling of optionsEl.children) {
              if (sibling.textContent === rightName) {
                sibling.classList.add("is-right");
              }
            }
            feedbackEl.textContent = `${dt.wrong} ${rightName}.`;
          }
          streakEl.textContent = `${dt.streak}: ${streak}`;
          nextBtn.hidden = false;
        });
        optionsEl.appendChild(btn);
      }
    }

    nextBtn.addEventListener("click", loadNext);
    loadNext();
    return {};
  }

  function meta(el) {
    const data = getPageData();
    const dt = data.demoText || {};
    const photos = Array.isArray(data.metaPhotos) ? data.metaPhotos : [];
    if (photos.length === 0) return {};

    el.textContent = "";
    const root = document.createElement("div");
    root.className = "dm-root dm-meta";

    const head = document.createElement("div");
    head.className = "dm-flags-head";

    const prompt = document.createElement("span");
    prompt.textContent = dt.metaAsk || "";

    const streakEl = document.createElement("span");
    streakEl.className = "dm-flags-streak";
    streakEl.textContent = `${dt.streak || "Streak"}: 0`;

    head.append(prompt, streakEl);

    const frame = document.createElement("div");
    frame.className = "dm-meta-frame";

    const img = document.createElement("img");
    img.className = "dm-meta-img";
    img.alt = dt.metaAlt || "";
    img.decoding = "async";

    const clueBox = document.createElement("div");
    clueBox.className = "dm-meta-clue";
    clueBox.setAttribute("aria-hidden", "true");

    frame.append(img, clueBox);

    const creditEl = document.createElement("p");
    creditEl.className = "dm-meta-credit";

    const optionsEl = document.createElement("div");
    optionsEl.className = "dm-meta-options";

    const feedbackRow = document.createElement("div");
    feedbackRow.className = "dm-meta-feedback-row";
    feedbackRow.hidden = true;

    const feedbackEl = document.createElement("p");
    feedbackEl.className = "dm-flags-feedback";
    feedbackEl.setAttribute("aria-live", "polite");

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "dm-flags-next";
    nextBtn.textContent = dt.metaNext || "";

    feedbackRow.append(feedbackEl, nextBtn);
    root.append(head, frame, creditEl, optionsEl, feedbackRow);
    el.appendChild(root);

    let streak = 0;
    let answered = false;
    let currentItem = null;
    let queue = [];

    const jpFirst = photos.find((p) => p.id === "jp") || photos[0];
    const rest = shuffle(photos.filter((p) => p.id !== jpFirst.id));
    queue = [jpFirst, ...rest];

    function ensureQueue() {
      if (queue.length > 0) return;
      const nextRound = shuffle(photos);
      if (currentItem && nextRound.length > 1 && nextRound[0].id === currentItem.id) {
        [nextRound[0], nextRound[1]] = [nextRound[1], nextRound[0]];
      }
      queue = nextRound;
    }

    function renderCredit(item) {
      creditEl.textContent = "";
      creditEl.appendChild(document.createTextNode(`${dt.photo || "Photo"}: `));

      const mapLink = document.createElement("a");
      mapLink.href = `https://www.mapillary.com/app/?pKey=${encodeURIComponent(item.key)}`;
      mapLink.target = "_blank";
      mapLink.rel = "noopener";
      mapLink.textContent = `${item.by}, Mapillary`;

      const ccLink = document.createElement("a");
      ccLink.href = "https://creativecommons.org/licenses/by-sa/4.0/";
      ccLink.target = "_blank";
      ccLink.rel = "noopener";
      ccLink.textContent = "CC BY-SA 4.0";

      creditEl.append(mapLink, document.createTextNode(", "), ccLink);
    }

    function preloadNext() {
      ensureQueue();
      const upcoming = queue[0];
      if (!upcoming) return;
      const pre = new Image();
      pre.src = assetUrl(`img/meta/${upcoming.id}.webp`);
    }

    function loadNext(moveFocus) {
      ensureQueue();
      answered = false;
      currentItem = queue.shift();

      feedbackEl.textContent = "";
      feedbackRow.hidden = true;
      feedbackRow.style.minHeight = "";
      optionsEl.hidden = false;
      clueBox.classList.remove("is-shown");

      const [x1, y1, x2, y2] = currentItem.clue;
      clueBox.style.left = `${(x1 * 100).toFixed(2)}%`;
      clueBox.style.top = `${(y1 * 100).toFixed(2)}%`;
      clueBox.style.width = `${((x2 - x1) * 100).toFixed(2)}%`;
      clueBox.style.height = `${((y2 - y1) * 100).toFixed(2)}%`;

      img.src = assetUrl(`img/meta/${currentItem.id}.webp`);
      renderCredit(currentItem);

      const others = shuffle(photos.filter((p) => p.id !== currentItem.id)).slice(0, 2);
      const choices = shuffle([currentItem, ...others]);

      optionsEl.textContent = "";
      for (const choice of choices) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dm-flag-opt";
        btn.textContent = choice.name;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          const hadFocus = optionsEl.contains(document.activeElement);
          if (choice.id === currentItem.id) {
            streak += 1;
            feedbackEl.textContent = `${dt.right} ${currentItem.name}. ${currentItem.why}`;
          } else {
            streak = 0;
            feedbackEl.textContent = `${dt.wrong} ${currentItem.name}. ${currentItem.why}`;
          }
          streakEl.textContent = `${dt.streak}: ${streak}`;
          clueBox.classList.add("is-shown");
          const optHeight = optionsEl.offsetHeight;
          if (optHeight > 0) {
            feedbackRow.style.minHeight = `${optHeight}px`;
          }
          optionsEl.hidden = true;
          feedbackRow.hidden = false;
          if (hadFocus) {
            nextBtn.focus();
          }
          preloadNext();
        });
        optionsEl.appendChild(btn);
      }
      if (moveFocus && optionsEl.firstElementChild) {
        optionsEl.firstElementChild.focus();
      }
    }

    nextBtn.addEventListener("click", () => {
      loadNext(document.activeElement === nextBtn);
    });
    loadNext(false);
    return {};
  }

  function cam(el) {
    const data = getPageData();
    const lang = data.lang === "en" ? "en" : "de";
    const dt = data.demoText || {};
    const names = Array.isArray(data.camNames) ? data.camNames : [];

    camSeq += 1;
    const sliderId = `dm-cam-range-${camSeq}`;

    el.textContent = "";
    const root = document.createElement("div");
    root.className = "dm-root dm-cam";

    const list = document.createElement("div");
    list.className = "dm-cam-list";

    const rows = names.map((name, idx) => {
      const row = document.createElement("div");
      row.className = "dm-cam-row";
      row.style.transform = `translateY(${idx * 54}px)`;

      const rowHead = document.createElement("div");
      rowHead.className = "dm-cam-row-head";

      const nameEl = document.createElement("span");
      nameEl.textContent = name;

      const valEl = document.createElement("span");
      valEl.className = "dm-cam-val";
      valEl.textContent = `0 ${dt.camHours || "h"}`;

      rowHead.append(nameEl, valEl);

      const track = document.createElement("div");
      track.className = "dm-cam-track";

      const bar = document.createElement("div");
      bar.className = "dm-cam-bar";

      track.appendChild(bar);
      row.append(rowHead, track);
      list.appendChild(row);
      return { idx, row, valEl, bar };
    });

    const ctrl = document.createElement("div");
    ctrl.className = "dm-cam-ctrl";

    const ctrlHead = document.createElement("div");
    ctrlHead.className = "dm-cam-ctrl-head";

    const label = document.createElement("label");
    label.className = "dm-cam-label";
    label.htmlFor = sliderId;
    label.textContent = dt.camAsk || "";

    const dateEl = document.createElement("span");
    dateEl.className = "dm-cam-date";

    ctrlHead.append(label, dateEl);

    const slider = document.createElement("input");
    slider.type = "range";
    slider.className = "dm-cam-slider";
    slider.id = sliderId;
    slider.min = "0";
    slider.max = "0";
    slider.value = "0";

    ctrl.append(ctrlHead, slider);
    root.append(list, ctrl);
    el.appendChild(root);

    const dateFmt = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" });

    let days = [];
    let rafId = 0;
    let paused = false;
    let userTouched = false;
    let finished = false;
    let animStart = 0;
    const DURATION_MS = 2600;

    function formatLocalDate(iso) {
      const parts = String(iso).split("-").map(Number);
      if (parts.length !== 3) return iso;
      return dateFmt.format(new Date(parts[0], parts[1] - 1, parts[2]));
    }

    function applyDay(idx) {
      if (days.length === 0) return;
      const clamped = Math.max(0, Math.min(days.length - 1, idx));
      const entry = days[clamped];
      const dateText = formatLocalDate(entry[0]);
      dateEl.textContent = clamped === days.length - 1
        ? `${dt.camNote} ${dateText}`
        : dateText;
      slider.value = String(clamped);

      const vals = names.map((_, i) => Number(entry[i + 1]) || 0);
      const maxVal = Math.max(1, ...vals);
      const sorted = vals
        .map((v, i) => ({ v, i }))
        .sort((a, b) => (b.v - a.v) || (a.i - b.i));

      sorted.forEach((item, rank) => {
        const r = rows[item.i];
        r.row.style.transform = `translateY(${rank * 54}px)`;
        r.valEl.textContent = `${item.v} ${dt.camHours || "h"}`;
        r.bar.style.transform = `scaleX(${(item.v / maxVal).toFixed(4)})`;
      });
    }

    function stopAnim() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function tick(now) {
      rafId = 0;
      if (paused || userTouched || finished || !root.isConnected || days.length < 2) return;
      const t = Math.min(1, (now - animStart) / DURATION_MS);
      const dayIdx = Math.round(t * (days.length - 1));
      applyDay(dayIdx);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        finished = true;
      }
    }

    function startAnim() {
      if (paused || userTouched || finished || days.length < 2) return;
      if (reducedMq.matches) {
        finished = true;
        applyDay(days.length - 1);
        return;
      }
      animStart = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    const stopByUser = () => {
      userTouched = true;
      stopAnim();
    };
    slider.addEventListener("pointerdown", stopByUser);
    slider.addEventListener("keydown", stopByUser);
    slider.addEventListener("input", () => {
      stopByUser();
      applyDay(Number(slider.value));
    });

    fetch(assetUrl("cam-days.json"))
      .then((res) => (res.ok ? res.json() : []))
      .then((loaded) => {
        if (!Array.isArray(loaded) || loaded.length === 0) return;
        days = loaded;
        slider.max = String(days.length - 1);
        if (reducedMq.matches) {
          finished = true;
          applyDay(days.length - 1);
        } else {
          applyDay(0);
          startAnim();
        }
      })
      .catch(() => {});

    return {
      pause() {
        paused = true;
        stopAnim();
      },
      resume() {
        paused = false;
        if (!userTouched && !finished && days.length > 0) {
          startAnim();
        }
      }
    };
  }

  function bot(el) {
    const data = getPageData();
    const dt = data.demoText || {};
    const services = Array.isArray(data.services) ? data.services : [];

    const byId = new Map(services.map((s) => [s.id, s]));
    const BUTTONS = [
      { label: "Website", id: "websites" },
      { label: "Bot", id: "discord-bots" },
      { label: "Mod", id: "minecraft-mods" }
    ];

    el.textContent = "";
    const root = document.createElement("div");
    root.className = "dm-root dm-bot";

    const log = document.createElement("div");
    log.className = "dm-bot-log";
    log.setAttribute("aria-live", "polite");

    const choicesEl = document.createElement("div");
    choicesEl.className = "dm-bot-choices";

    root.append(log, choicesEl);
    el.appendChild(root);

    let timerId = 0;

    function appendMsg(text, kind) {
      const div = document.createElement("div");
      div.className = `dm-chat-msg dm-chat-msg--${kind}`;
      div.textContent = text;
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
    }

    function renderInitialChoices() {
      choicesEl.textContent = "";
      for (const item of BUTTONS) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dm-bot-btn";
        btn.dataset.choiceId = item.id;
        btn.dataset.choiceLabel = item.label;
        btn.textContent = item.label;
        choicesEl.appendChild(btn);
      }
    }

    appendMsg(dt.botHello || "", "bot");
    renderInitialChoices();

    choicesEl.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-choice-id]");
      if (!btn) return;
      const serviceId = btn.dataset.choiceId;
      const svc = byId.get(serviceId);
      if (!svc) return;

      clearTimeout(timerId);
      appendMsg(btn.dataset.choiceLabel, "user");

      for (const b of choicesEl.querySelectorAll("button")) {
        b.disabled = true;
      }

      const showReply = () => {
        appendMsg(`${svc.name}: ${svc.short}`, "bot");
        choicesEl.textContent = "";

        const reqLink = document.createElement("a");
        reqLink.className = "dm-bot-btn dm-bot-btn--accent";
        reqLink.href = "#anfrage";
        reqLink.dataset.preselect = serviceId;
        reqLink.textContent = dt.botAsk || "";

        const resetBtn = document.createElement("button");
        resetBtn.type = "button";
        resetBtn.className = "dm-bot-btn";
        resetBtn.textContent = dt.botReset || "";
        resetBtn.addEventListener("click", () => {
          log.textContent = "";
          appendMsg(dt.botHello || "", "bot");
          renderInitialChoices();
        });

        choicesEl.append(reqLink, resetBtn);
      };

      if (reducedMq.matches) {
        showReply();
      } else {
        timerId = setTimeout(showReply, 500);
      }
    });

    return {
      pause() {
        clearTimeout(timerId);
      },
      resume() {}
    };
  }

  window.DEMOS = { meta, cam, bot, flags, clock };
})();
