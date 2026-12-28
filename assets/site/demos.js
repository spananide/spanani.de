(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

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

    const face = document.createElement("div");
    face.className = "dm-clock-face";
    face.setAttribute("aria-hidden", "true");
    face.innerHTML = '<div><i class="cube"></i><i class="cube"></i></div>'.repeat(3);

    const note = document.createElement("p");
    note.className = "dm-clock-note";
    note.textContent = dt.clockNote || "";

    root.append(face, note);
    el.appendChild(root);

    if (!window.Digits || !window.Digits.Cubes) {
      return { pause() {}, resume() {} };
    }

    const cubes = new window.Digits.Cubes(face);
    let timer = 0;
    const tick = () => {
      const now = new Date();
      cubes.set(pad2(now.getHours()) + pad2(now.getMinutes()) + pad2(now.getSeconds()));
      timer = setTimeout(tick, 1003 - now.getMilliseconds());
    };
    tick();

    return {
      pause() {
        clearTimeout(timer);
        cubes.stop();
      },
      resume() {
        clearTimeout(timer);
        tick();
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

  window.DEMOS = { meta, bot, flags, clock };
})();
