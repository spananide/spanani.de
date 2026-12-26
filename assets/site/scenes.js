(() => {
  const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");

  function getPageData() {
    if (window.__SITE_DATA) return window.__SITE_DATA;
    const el = document.getElementById("page-data");
    window.__SITE_DATA = el ? JSON.parse(el.textContent) : {};
    return window.__SITE_DATA;
  }

  function cubicBezier(x1, y1, x2, y2, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let t = x;
    for (let i = 0; i < 14; i += 1) {
      const mt = 1 - t;
      const cx = 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t;
      if (cx < x) lo = t;
      else hi = t;
      t = (lo + hi) * 0.5;
    }
    const mt = 1 - t;
    return 3 * mt * mt * t * y1 + 3 * mt * t * t * y2 + t * t * t;
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function createController(host, builder) {
    let active = false;
    let started = false;
    let rafId = 0;
    let timers = new Set();
    let anims = new Set();

    const api = {
      isActive: () => active,
      after(ms, fn) {
        if (!active) return 0;
        const id = setTimeout(() => {
          timers.delete(id);
          if (active) fn();
        }, ms);
        timers.add(id);
        return id;
      },
      trackAnim(anim) {
        anims.add(anim);
        return anim;
      },
      raf(fn) {
        if (!active || rafId) return;
        rafId = requestAnimationFrame((now) => {
          rafId = 0;
          if (active) fn(now);
        });
      },
      clearAll() {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        for (const id of timers) clearTimeout(id);
        timers.clear();
        for (const a of anims) {
          try {
            a.cancel();
          } catch (_) {}
        }
        anims.clear();
      }
    };

    const hooks = builder(host, api) || {};

    return {
      setActive(next) {
        if (next === active) return;
        active = next;
        if (active) {
          if (!started) {
            started = true;
            if (hooks.start) hooks.start();
          } else if (hooks.resume) {
            hooks.resume();
          }
        } else {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
          for (const id of timers) clearTimeout(id);
          timers.clear();
          if (hooks.pause) hooks.pause();
        }
      },
      resize() {
        if (hooks.resize) hooks.resize();
      }
    };
  }

  // 1. Websites: responsive frame pulled between phone width and full width.
  function buildPageScene(host, api, scenesData) {
    const wordText = scenesData.page || "Your site";
    const [w0, w1] = scenesData.pageWidths || [2.8, 8.8];
    const minFrameW = 118;
    const chromeX = 22; // 3px border * 2 + 8px padding * 2
    const minInnerW = minFrameW - chromeX;
    const baseSize = minInnerW / w0;
    const REST_MS = 1500;
    const MOVE_MS = 1100;
    const CYCLE_MS = (REST_MS + MOVE_MS) * 2;

    const wrap = document.createElement("div");
    wrap.className = "sc-page";
    const frame = document.createElement("div");
    frame.className = "sc-page-frame";
    const bar = document.createElement("div");
    bar.className = "sc-page-bar";
    const content = document.createElement("div");
    content.className = "sc-page-content";

    const wordEl = document.createElement("span");
    wordEl.className = "sc-page-word";
    wordEl.textContent = wordText;

    const blocks = document.createElement("div");
    blocks.className = "sc-page-blocks";
    for (let i = 0; i < 3; i += 1) {
      const blk = document.createElement("div");
      blk.className = i === 1 ? "sc-page-blk sc-page-blk--cta" : "sc-page-blk";
      blocks.appendChild(blk);
    }

    content.append(wordEl, blocks);
    frame.append(bar, content);
    wrap.appendChild(frame);
    host.appendChild(wrap);

    let maxFrameW = Math.max(minFrameW, host.clientWidth || 300);
    let elapsedAtPause = REST_MS + MOVE_MS + Math.max(0, REST_MS - 900);
    let lastNow = 0;

    function applyFrameWidth(fw) {
      const clampedW = Math.max(minFrameW, Math.min(maxFrameW, fw));
      frame.style.width = `${clampedW.toFixed(1)}px`;
      const cw = Math.max(40, clampedW - chromeX);
      const maxAtBase = baseSize * w1;
      let size = baseSize;
      let wd;
      if (cw <= maxAtBase) {
        wd = Math.max(50, Math.min(150, 50 + (100 * (cw / baseSize - w0)) / (w1 - w0)));
      } else {
        wd = 150;
        size = cw / w1;
      }
      wordEl.style.fontSize = `${size.toFixed(2)}px`;
      wordEl.style.setProperty("--wd", wd.toFixed(2));
    }

    applyFrameWidth(maxFrameW);

    if (reducedMq.matches) {
      return {
        resize() {
          maxFrameW = Math.max(minFrameW, host.clientWidth || 300);
          applyFrameWidth(maxFrameW);
        }
      };
    }

    function tick(now) {
      if (!lastNow) lastNow = now;
      const dt = Math.min(50, now - lastNow);
      lastNow = now;
      elapsedAtPause = (elapsedAtPause + dt) % CYCLE_MS;

      let frac = 0;
      if (elapsedAtPause < REST_MS) {
        frac = 0;
      } else if (elapsedAtPause < REST_MS + MOVE_MS) {
        const t = (elapsedAtPause - REST_MS) / MOVE_MS;
        frac = cubicBezier(0.5, 0, 0.2, 1, t);
      } else if (elapsedAtPause < REST_MS * 2 + MOVE_MS) {
        frac = 1;
      } else {
        const t = (elapsedAtPause - REST_MS * 2 - MOVE_MS) / MOVE_MS;
        frac = 1 - cubicBezier(0.5, 0, 0.2, 1, t);
      }

      applyFrameWidth(minFrameW + (maxFrameW - minFrameW) * frac);
      api.raf(tick);
    }

    return {
      start() {
        lastNow = 0;
        api.raf(tick);
      },
      pause() {
        lastNow = 0;
      },
      resume() {
        lastNow = 0;
        api.raf(tick);
      },
      resize() {
        maxFrameW = Math.max(minFrameW, host.clientWidth || 300);
        if (!api.isActive()) {
          applyFrameWidth(maxFrameW);
        }
      }
    };
  }

  // 2. Discord bots: typing command, unrolling reply, progress bar on /level.
  function buildChatScene(host, api, scenesData) {
    const items = Array.isArray(scenesData.chat) && scenesData.chat.length > 0
      ? scenesData.chat
      : [["/ticket", "Ticket 12 is open."]];

    const wrap = document.createElement("div");
    wrap.className = "sc-chat";
    const stage = document.createElement("div");
    stage.className = "sc-chat-stage";
    const input = document.createElement("div");
    input.className = "sc-chat-input";
    const typedEl = document.createElement("span");
    const cursorEl = document.createElement("span");
    cursorEl.className = "sc-chat-cursor";
    input.append(typedEl, cursorEl);
    wrap.append(stage, input);
    host.appendChild(wrap);

    function renderMessage(cmd, reply, isInstant) {
      stage.textContent = "";
      const msg = document.createElement("div");
      msg.className = "sc-chat-msg";

      const cmdEl = document.createElement("div");
      cmdEl.className = "sc-chat-cmd";
      cmdEl.textContent = cmd;

      const replyEl = document.createElement("div");
      replyEl.className = "sc-chat-reply";
      replyEl.textContent = reply;

      let barEl = null;
      if (cmd.startsWith("/level")) {
        barEl = document.createElement("div");
        barEl.className = "sc-chat-bar";
        if (isInstant) {
          barEl.style.transform = "scaleX(0.78)";
        }
        replyEl.appendChild(barEl);
      }

      msg.append(cmdEl, replyEl);
      stage.appendChild(msg);
      return { msg, replyEl, barEl };
    }

    let initialMsg = renderMessage(items[0][0], items[0][1], true);

    if (reducedMq.matches) {
      return {};
    }

    let idx = 0;

    function slideOutAndAdvance(msgEl) {
      api.trackAnim(
        msgEl.animate(
          [{ translate: "0 0px" }, { translate: "0 -340px" }],
          { duration: 350, easing: "ease-in", fill: "forwards" }
        )
      );
      api.after(380, () => {
        idx = (idx + 1) % items.length;
        runNext();
      });
    }

    function runNext() {
      api.clearAll();
      stage.textContent = "";
      typedEl.textContent = "";
      cursorEl.style.visibility = "visible";

      const [cmd, reply] = items[idx];
      let charPos = 0;

      function typeChar() {
        if (charPos < cmd.length) {
          charPos += 1;
          typedEl.textContent = cmd.slice(0, charPos);
          api.after(55, typeChar);
          return;
        }
        api.after(350, postReply);
      }

      function postReply() {
        typedEl.textContent = "";
        const { msg, replyEl, barEl } = renderMessage(cmd, reply, false);

        api.trackAnim(
          replyEl.animate(
            [{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 -4px 0)" }],
            { duration: 300, easing: "ease-out" }
          )
        );

        if (barEl) {
          api.trackAnim(
            barEl.animate(
              [{ transform: "scaleX(0)" }, { transform: "scaleX(0.78)" }],
              { duration: 700, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "forwards" }
            )
          );
        }

        api.after(2600, () => slideOutAndAdvance(msg));
      }

      api.after(250, typeChar);
    }

    return {
      start() {
        api.after(900, () => {
          if (initialMsg) {
            const msgEl = initialMsg.msg;
            initialMsg = null;
            slideOutAndAdvance(msgEl);
          } else {
            runNext();
          }
        });
      },
      pause() {
        api.clearAll();
      },
      resume: runNext
    };
  }

  // 3. Minecraft mods: 4 chunky pixel-art ore blocks, cracks, particle shatter & counter.
  function buildMineScene(host, api) {
    const COUNT = 4;
    const BLOCK_SIZE = 16;
    const GAP = 2;
    const W = COUNT * BLOCK_SIZE + (COUNT - 1) * GAP; // 70 canvas px
    const X0 = 0;
    const Y0 = 0;
    const OUTLINE = "#160829";
    const STONE = ["#2b0f52", "#4a1b8c", "#6f2dc9"];
    const ORES = ["#ffcf5c", "#ffffff", "#cdb4f5", "#ffcf5c"];

    function mulberry32(seed) {
      let a = seed >>> 0;
      return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    const ORE_SHAPES = [
      [[0, 0], [1, 0], [0, 1]],
      [[0, 0], [1, 0], [1, 1]],
      [[0, 0], [0, 1]],
      [[0, 0], [1, 0]]
    ];

    function makeBlockSprite(blockIdx) {
      const rand = mulberry32(9137 + blockIdx * 1009);
      const cells = Array.from({ length: 8 }, () =>
        Array.from({ length: 8 }, () => {
          const r = rand();
          return STONE[r < 0.34 ? 0 : r < 0.7 ? 1 : 2];
        })
      );

      const oreColor = ORES[blockIdx % ORES.length];
      const anchors = [
        [1, 1],
        [4, 1],
        [1, 4],
        [4, 4]
      ];
      const clusterCount = 3 + (blockIdx % 2);
      for (let c = 0; c < clusterCount; c += 1) {
        const [ax, ay] = anchors[(c + blockIdx) % anchors.length];
        const ox = ax + Math.floor(rand() * 2);
        const oy = ay + Math.floor(rand() * 2);
        const shape = ORE_SHAPES[(c + blockIdx) % ORE_SHAPES.length];
        for (const [dx, dy] of shape) {
          const cx = Math.min(6, Math.max(1, ox + dx));
          const cy = Math.min(6, Math.max(1, oy + dy));
          cells[cy][cx] = oreColor;
        }
      }

      const grid = [];
      for (let y = 0; y < BLOCK_SIZE; y += 1) {
        const row = [];
        for (let x = 0; x < BLOCK_SIZE; x += 1) {
          if (x === 0 || y === 0 || x === BLOCK_SIZE - 1 || y === BLOCK_SIZE - 1) {
            row.push(OUTLINE);
          } else {
            row.push(cells[Math.floor(y / 2)][Math.floor(x / 2)]);
          }
        }
        grid.push(row);
      }

      return { grid, oreColor };
    }

    const CRACKS = [
      [[7, 7], [8, 7], [7, 8], [8, 8]],
      [[5, 5], [6, 6], [7, 7], [8, 7], [7, 8], [8, 8], [9, 9], [10, 9]],
      [[4, 4], [5, 5], [6, 6], [7, 7], [8, 7], [7, 8], [8, 8], [9, 9], [10, 10], [6, 9], [5, 10], [9, 6], [10, 5]],
      [[3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [8, 7], [7, 8], [8, 8], [9, 9], [10, 10], [11, 11], [6, 9], [5, 10], [4, 12], [9, 6], [10, 5], [12, 4]],
      [[2, 2], [3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [8, 7], [7, 8], [8, 8], [9, 9], [10, 10], [11, 11], [12, 12], [13, 13], [6, 9], [5, 10], [4, 12], [3, 13], [9, 6], [10, 5], [12, 4], [13, 3], [3, 9], [12, 8]]
    ];

    const wrap = document.createElement("div");
    wrap.className = "sc-mine";

    const canvas = document.createElement("canvas");
    canvas.className = "sc-mine-canvas";
    canvas.width = W;
    let H = 32;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const counterWrap = document.createElement("div");
    counterWrap.className = "sc-mine-counter";

    const itemCanvas = document.createElement("canvas");
    itemCanvas.className = "sc-mine-item";
    itemCanvas.width = 6;
    itemCanvas.height = 6;
    const itemCtx = itemCanvas.getContext("2d");

    const numEl = document.createElement("span");
    numEl.className = "sc-mine-num";
    let count = 12;
    numEl.textContent = String(count);

    counterWrap.append(itemCanvas, numEl);
    wrap.append(canvas, counterWrap);
    host.appendChild(wrap);

    function drawItemIcon(context, x, y, color) {
      context.fillStyle = OUTLINE;
      context.fillRect(x, y, 6, 6);
      context.fillStyle = color;
      context.fillRect(x + 1, y + 1, 4, 4);
      context.fillStyle = STONE[1];
      context.fillRect(x + 1, y + 1, 1, 1);
      context.fillRect(x + 4, y + 4, 1, 1);
    }

    const sprites = Array.from({ length: COUNT }, (_, i) => makeBlockSprite(i));
    drawItemIcon(itemCtx, 0, 0, ORES[0]);

    function drawBlock(i, crackStage, scaleY, shakeX) {
      if (scaleY <= 0) return;
      const bx = X0 + i * (BLOCK_SIZE + GAP) + shakeX;
      const { grid } = sprites[i];
      const drawnH = Math.max(1, Math.round(BLOCK_SIZE * scaleY));
      const topOffset = BLOCK_SIZE - drawnH;
      for (let row = 0; row < drawnH; row += 1) {
        const sy = Math.min(BLOCK_SIZE - 1, Math.floor((row / drawnH) * BLOCK_SIZE));
        for (let col = 0; col < BLOCK_SIZE; col += 1) {
          ctx.fillStyle = grid[sy][col];
          ctx.fillRect(bx + col, Y0 + topOffset + row, 1, 1);
        }
      }
      if (crackStage > 0) {
        ctx.fillStyle = OUTLINE;
        for (const [cx, cy] of CRACKS[crackStage - 1]) {
          ctx.fillRect(bx + cx, Y0 + cy, 1, 1);
        }
      }
    }

    let state = null;
    let lastTs = 0;

    function renderFrame() {
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < COUNT; i += 1) {
        const blk = state ? state.blocks[i] : { alive: true, scale: 1 };
        if (!blk.alive && blk.scale <= 0) continue;
        const cracking = state && state.mode === "mine" && i === state.activeIdx && state.crackStage > 0;
        const shakeX = cracking ? (state.crackStage % 2 === 0 ? 1 : -1) : 0;
        drawBlock(i, cracking ? state.crackStage : 0, blk.scale, shakeX);
      }

      if (state) {
        for (const pt of state.particles) {
          ctx.fillStyle = pt.color;
          ctx.fillRect(Math.round(pt.x), Math.round(pt.y), 2, 2);
        }

        if (state.dropItem) {
          drawItemIcon(ctx, Math.round(state.dropItem.x), Math.round(state.dropItem.y), state.dropItem.color);
        }
      }
    }

    function sizeCanvas() {
      const cw = host.clientWidth || 340;
      const ch = host.clientHeight || 220;
      const isWide = window.matchMedia("(min-width: 820px)").matches;
      const counterH = isWide ? 64 : 40;
      const availH = Math.max(80, ch - counterH - 8);
      const scale = Math.max(1, Math.min(Math.floor(cw / W), Math.floor(availH / 22)));
      const nextH = Math.max(22, Math.floor(availH / scale));
      if (nextH !== H) {
        H = nextH;
        canvas.height = H;
      }
      canvas.style.width = `${W * scale}px`;
      canvas.style.height = `${H * scale}px`;
      renderFrame();
    }

    function resetRun(initialRestMs) {
      state = {
        mode: "mine", // mine | regrow
        activeIdx: 0,
        crackStage: 0,
        crackTimer: -initialRestMs,
        blocks: Array.from({ length: COUNT }, () => ({ alive: true, scale: 1 })),
        particles: [],
        dropItem: null,
        regrowElapsed: 0
      };
    }

    resetRun(900);
    sizeCanvas();

    if (reducedMq.matches) {
      return { resize: sizeCanvas };
    }

    function shatterBlock(i) {
      state.blocks[i].alive = false;
      state.blocks[i].scale = 0;
      const bx = X0 + i * (BLOCK_SIZE + GAP);
      const { oreColor } = sprites[i];
      for (let p = 0; p < 8; p += 1) {
        const angle = -Math.PI + (p / 7) * Math.PI;
        const speed = 16 + (p % 3) * 10;
        state.particles.push({
          x: bx + 4 + (p % 4) * 2,
          y: Y0 + 4 + Math.floor(p / 4) * 4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 10,
          color: p % 3 === 0 ? oreColor : STONE[p % STONE.length]
        });
      }
      state.dropItem = {
        x: bx + 5,
        y: Y0 + 5,
        vy: -10,
        color: oreColor
      };
    }

    function bumpCounter(oreColor) {
      count += 1;
      numEl.textContent = String(count);
      drawItemIcon(itemCtx, 0, 0, oreColor);
      api.trackAnim(
        numEl.animate(
          [{ transform: "scaleY(1)" }, { transform: "scaleY(0.75)" }, { transform: "scaleY(1)" }],
          { duration: 180, easing: "ease-out" }
        )
      );
    }

    function stepFrame(now) {
      if (!lastTs) lastTs = now;
      const dtMs = Math.min(48, now - lastTs);
      const dt = dtMs / 1000;
      lastTs = now;

      if (state.mode === "mine") {
        const i = state.activeIdx;
        if (state.blocks[i] && state.blocks[i].alive) {
          state.crackTimer += dtMs;
          if (state.crackTimer >= 120) {
            state.crackTimer -= 120;
            state.crackStage += 1;
            if (state.crackStage > 5) {
              shatterBlock(i);
            }
          }
        }

        for (const pt of state.particles) {
          pt.vy += 110 * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
        }
        state.particles = state.particles.filter((pt) => pt.y < H + 2);

        if (state.dropItem) {
          state.dropItem.vy += 110 * dt;
          state.dropItem.y += state.dropItem.vy * dt;
          if (state.dropItem.y >= H - 2) {
            bumpCounter(state.dropItem.color);
            state.dropItem = null;
            state.activeIdx += 1;
            state.crackStage = 0;
            state.crackTimer = 0;
            if (state.activeIdx >= COUNT) {
              state.mode = "regrow";
              state.regrowElapsed = -220;
            }
          }
        }
      } else if (state.mode === "regrow") {
        state.regrowElapsed += dtMs;
        for (const pt of state.particles) {
          pt.vy += 110 * dt;
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
        }
        state.particles = state.particles.filter((pt) => pt.y < H + 2);

        let allDone = true;
        for (let i = 0; i < COUNT; i += 1) {
          const local = state.regrowElapsed - i * 60;
          if (local <= 0) {
            state.blocks[i].scale = 0;
            allDone = false;
          } else if (local < 220) {
            state.blocks[i].alive = true;
            state.blocks[i].scale = local / 220;
            allDone = false;
          } else {
            state.blocks[i].alive = true;
            state.blocks[i].scale = 1;
          }
        }
        if (allDone && state.regrowElapsed > (COUNT - 1) * 60 + 220 + 350) {
          state.mode = "mine";
          state.activeIdx = 0;
          state.crackStage = 0;
          state.crackTimer = 0;
        }
      }

      renderFrame();
      api.raf(stepFrame);
    }

    return {
      start() {
        lastTs = 0;
        api.raf(stepFrame);
      },
      pause() {
        lastTs = 0;
      },
      resume() {
        lastTs = 0;
        api.raf(stepFrame);
      },
      resize: sizeCanvas
    };
  }

  // 4. Server setup: messy channel list flattens drop rows and expands kept rows.
  function buildTidyScene(host, api, scenesData) {
    const ch = scenesData.channels || {
      keep: ["welcome", "news", "chat", "help"],
      drop: ["general-2", "memes-old", "test123", "news-new", "talk-talk", "asdf", "pics-2", "archive-3", "chat-chat", "do-not-delete"]
    };

    // Fixed mixed layout: 4 kept items spread across the 2x7 grid.
    const KEEP_SLOTS = new Set([1, 4, 9, 12]);
    const INDENTS = [0, 10, 16, 0, 8, 14, 0, 12, 0, 6, 16, 0, 10, 8];
    const mixed = [];
    let kIdx = 0;
    let dIdx = 0;
    for (let slot = 0; slot < 14; slot += 1) {
      if (KEEP_SLOTS.has(slot) && kIdx < ch.keep.length) {
        mixed.push({ type: "keep", keepIndex: kIdx, label: `#${ch.keep[kIdx]}`, indent: INDENTS[slot] });
        kIdx += 1;
      } else if (dIdx < ch.drop.length) {
        mixed.push({ type: "drop", dropIndex: dIdx, label: `#${ch.drop[dIdx]}`, indent: INDENTS[slot] });
        dIdx += 1;
      }
    }

    const wrap = document.createElement("div");
    wrap.className = "sc-tidy";

    const dropItems = [];
    const keepItems = [];

    mixed.forEach((item, slot) => {
      const col = slot < 7 ? 0 : 1;
      const row = slot % 7;

      if (item.type === "drop") {
        const el = document.createElement("div");
        el.className = "sc-tidy-row sc-tidy-drop";
        el.textContent = item.label;
        wrap.appendChild(el);
        dropItems.push({ el, col, row, indent: item.indent, dropIndex: item.dropIndex });
      } else {
        const el = document.createElement("div");
        el.className = "sc-tidy-row sc-tidy-keep";
        const small = document.createElement("span");
        small.className = "sc-tidy-small";
        small.textContent = item.label;
        const big = document.createElement("span");
        big.className = "sc-tidy-big";
        big.textContent = item.label;
        el.append(small, big);
        wrap.appendChild(el);
        keepItems.push({ el, small, big, col, row, indent: item.indent, keepIndex: item.keepIndex });
      }
    });

    host.appendChild(wrap);

    let boxW = host.clientWidth || 300;
    let boxH = host.clientHeight || 220;
    let isClean = reducedMq.matches;

    function metrics() {
      const colW = boxW / 2;
      const messyRowH = boxH / 7;
      const cleanRowH = boxH / 4;
      const bigSize = cleanRowH * 0.8;
      return { colW, messyRowH, cleanRowH, bigSize };
    }

    function applyStaticLayout() {
      const { colW, messyRowH, cleanRowH, bigSize } = metrics();
      for (const d of dropItems) {
        const x = d.col * colW + d.indent;
        const y = d.row * messyRowH;
        d.el.style.width = `${Math.max(40, colW - d.indent - 6)}px`;
        d.el.style.height = `${messyRowH}px`;
        d.el.style.transform = `translate(${x}px, ${y}px) scaleY(${isClean ? 0 : 1})`;
      }
      for (const k of keepItems) {
        k.big.style.fontSize = `${bigSize}px`;
        k.el.style.height = `${cleanRowH}px`;
        if (isClean) {
          k.small.style.visibility = "hidden";
          k.big.style.visibility = "visible";
          k.el.style.transform = `translate(0px, ${k.keepIndex * cleanRowH}px) scale(1)`;
        } else {
          const x = k.col * colW + k.indent;
          const y = k.row * messyRowH + messyRowH / 2 - cleanRowH / 2;
          k.small.style.visibility = "visible";
          k.big.style.visibility = "hidden";
          k.el.style.transform = `translate(${x}px, ${y}px) scale(1)`;
        }
      }
    }

    applyStaticLayout();
    if (reducedMq.matches) {
      return {
        resize() {
          boxW = host.clientWidth || 300;
          boxH = host.clientHeight || 220;
          applyStaticLayout();
        }
      };
    }

    function runCycle() {
      api.clearAll();
      isClean = false;
      applyStaticLayout();

      api.after(900, () => {
        const { colW, messyRowH, cleanRowH, bigSize } = metrics();
        const smallScale = 15 / bigSize;

        // Flatten drop rows one after another, 45ms apart, 260ms each.
        for (const d of dropItems) {
          const x = d.col * colW + d.indent;
          const y = d.row * messyRowH;
          api.after(d.dropIndex * 45, () => {
            api.trackAnim(
              d.el.animate(
                [
                  { transform: `translate(${x}px, ${y}px) scaleY(1)` },
                  { transform: `translate(${x}px, ${y}px) scaleY(0)` }
                ],
                { duration: 260, easing: "ease-in", fill: "forwards" }
              )
            );
          });
        }

        // Expand kept rows after drop rows begin clearing.
        const expandAt = (dropItems.length - 1) * 45 + 160;
        api.after(expandAt, () => {
          isClean = true;
          for (const k of keepItems) {
            const mx = k.col * colW + k.indent;
            const my = k.row * messyRowH + messyRowH / 2 - cleanRowH / 2;
            const cy = k.keepIndex * cleanRowH;
            k.small.style.visibility = "hidden";
            k.big.style.visibility = "visible";
            api.trackAnim(
              k.el.animate(
                [
                  { transform: `translate(${mx}px, ${my}px) scale(${smallScale})` },
                  { transform: `translate(0px, ${cy}px) scale(1)` }
                ],
                { duration: 420, easing: "cubic-bezier(0.2, 1.2, 0.3, 1)", fill: "forwards" }
              )
            );
          }

          // Rest 2400ms, then return to messy state over 500ms.
          api.after(420 + 2400, () => {
            const { colW: cw2, messyRowH: mr2, cleanRowH: cr2, bigSize: bs2 } = metrics();
            const ss2 = 15 / bs2;
            for (const k of keepItems) {
              const mx = k.col * cw2 + k.indent;
              const my = k.row * mr2 + mr2 / 2 - cr2 / 2;
              const cy = k.keepIndex * cr2;
              api.trackAnim(
                k.el.animate(
                  [
                    { transform: `translate(0px, ${cy}px) scale(1)` },
                    { transform: `translate(${mx}px, ${my}px) scale(${ss2})` }
                  ],
                  { duration: 500, easing: "ease-in-out", fill: "forwards" }
                )
              );
            }
            for (const d of dropItems) {
              const x = d.col * cw2 + d.indent;
              const y = d.row * mr2;
              api.trackAnim(
                d.el.animate(
                  [
                    { transform: `translate(${x}px, ${y}px) scaleY(0)` },
                    { transform: `translate(${x}px, ${y}px) scaleY(1)` }
                  ],
                  { duration: 500, easing: "ease-out", fill: "forwards" }
                )
              );
            }

            api.after(520, runCycle);
          });
        });
      });
    }

    return {
      start: runCycle,
      pause() {
        api.clearAll();
      },
      resume: runCycle,
      resize() {
        boxW = host.clientWidth || 300;
        boxH = host.clientHeight || 220;
        applyStaticLayout();
      }
    };
  }

  // 5. Custom tools: night clock running 02:00 -> 07:00 with stamped log lines.
  function buildNightScene(host, api, scenesData) {
    const entries = Array.isArray(scenesData.night) && scenesData.night.length > 0
      ? scenesData.night
      : [["02:00", "Backup done"], ["07:00", "Report sent"]];

    function parseMin(hhmm) {
      const [h, m] = hhmm.split(":").map(Number);
      return (h || 0) * 60 + (m || 0);
    }

    function fmtMin(totalMin) {
      const m = Math.round(totalMin);
      const hh = String(Math.floor(m / 60) % 24).padStart(2, "0");
      const mm = String(m % 60).padStart(2, "0");
      return `${hh}:${mm}`;
    }

    const stops = entries.map(([time, text]) => ({
      time,
      min: parseMin(time),
      text
    }));

    const wrap = document.createElement("div");
    wrap.className = "sc-night";

    const clockEl = document.createElement("div");
    clockEl.className = "sc-night-clock";
    const cells = [0, 1, 2, 3, 4].map((idx) => {
      const span = document.createElement("span");
      span.className = idx === 2 ? "sc-night-colon" : "sc-night-cell";
      clockEl.appendChild(span);
      return span;
    });

    const logEl = document.createElement("div");
    logEl.className = "sc-night-log";
    const lineEls = stops.map((s) => {
      const p = document.createElement("p");
      p.className = "sc-night-line";
      p.textContent = s.text;
      logEl.appendChild(p);
      return p;
    });

    wrap.append(clockEl, logEl);
    host.appendChild(wrap);

    let lastClockStr = "";
    function setClock(str) {
      if (str === lastClockStr) return;
      lastClockStr = str;
      for (let i = 0; i < 5; i += 1) {
        cells[i].textContent = str[i] || "";
      }
    }

    setClock(stops[stops.length - 1].time);
    for (const line of lineEls) {
      line.style.transform = "scaleY(1)";
    }

    if (reducedMq.matches) {
      return {};
    }

    const totalDelta = Math.max(1, stops[stops.length - 1].min - stops[0].min);
    const TOTAL_RUN_MS = 4200;

    function flattenAndRestart() {
      for (const l of lineEls) {
        api.trackAnim(
          l.animate(
            [{ transform: "scaleY(1)" }, { transform: "scaleY(0)" }],
            { duration: 260, easing: "ease-in", fill: "forwards" }
          )
        );
      }
      api.after(320, runCycle);
    }

    function runCycle() {
      api.clearAll();
      setClock(stops[0].time);
      for (const line of lineEls) {
        line.style.transform = "scaleY(0)";
      }

      let stopIdx = 0;

      function doStop() {
        setClock(stops[stopIdx].time);
        const line = lineEls[stopIdx];
        api.trackAnim(
          line.animate(
            [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }],
            { duration: 280, easing: "cubic-bezier(0.2, 1.5, 0.3, 1)", fill: "forwards" }
          )
        );

        api.after(500, () => {
          if (stopIdx >= stops.length - 1) {
            api.after(2500, flattenAndRestart);
            return;
          }

          const fromMin = stops[stopIdx].min;
          const toMin = stops[stopIdx + 1].min;
          const dur = Math.max(400, (TOTAL_RUN_MS * (toMin - fromMin)) / totalDelta);
          let startTs = 0;
          stopIdx += 1;

          function tickClock(now) {
            if (!startTs) startTs = now;
            const t = Math.min(1, (now - startTs) / dur);
            const curMin = fromMin + (toMin - fromMin) * easeInOut(t);
            setClock(fmtMin(curMin));
            if (t < 1) {
              api.raf(tickClock);
            } else {
              doStop();
            }
          }

          api.raf(tickClock);
        });
      }

      api.after(250, doStop);
    }

    return {
      start() {
        api.after(900, flattenAndRestart);
      },
      pause() {
        api.clearAll();
      },
      resume: runCycle
    };
  }

  const BUILDERS = {
    page: buildPageScene,
    chat: buildChatScene,
    mine: buildMineScene,
    tidy: buildTidyScene,
    night: buildNightScene
  };

  const sceneEls = Array.from(document.querySelectorAll("[data-scene]"));
  if (sceneEls.length === 0) return;

  const data = getPageData();
  const scenesData = data.scenes || {};
  const entries = new Map();

  for (const el of sceneEls) {
    const kind = el.dataset.scene;
    const fn = BUILDERS[kind];
    if (!fn) continue;
    const ctrl = createController(el, (host, api) => fn(host, api, scenesData));
    entries.set(el, { ctrl, inView: false });
  }

  function syncVisibility() {
    const docVisible = !document.hidden;
    for (const item of entries.values()) {
      item.ctrl.setActive(docVisible && item.inView);
    }
  }

  if (typeof IntersectionObserver === "function") {
    const io = new IntersectionObserver(
      (records) => {
        for (const r of records) {
          const item = entries.get(r.target);
          if (!item) continue;
          item.inView = r.isIntersecting && r.intersectionRatio >= 0.35;
        }
        syncVisibility();
      },
      { threshold: [0, 0.35, 0.5] }
    );
    for (const el of entries.keys()) io.observe(el);
  } else {
    for (const item of entries.values()) item.inView = true;
    syncVisibility();
  }

  document.addEventListener("visibilitychange", syncVisibility);

  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => {
      for (const item of entries.values()) item.ctrl.resize();
    });
    for (const el of entries.keys()) ro.observe(el);
  } else {
    window.addEventListener("resize", () => {
      for (const item of entries.values()) item.ctrl.resize();
    });
  }
})();
