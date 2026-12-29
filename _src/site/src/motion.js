(() => {
  const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMq.matches || typeof IntersectionObserver !== "function") return;

  document.documentElement.classList.add("motion");

  // 1. Springs on headings/band names and wipes on request fields.
  const pendingTargets = new Set();

  function armTarget(target) {
    if (target.classList.contains("rq-sentence")) {
      const fields = target.querySelectorAll(".rq-field");
      fields.forEach((field, idx) => {
        field.classList.add("wipe");
        field.style.setProperty("--d", String(idx));
      });
    } else {
      target.classList.add("spring");
    }
  }

  function revealTarget(target, delayIdx) {
    if (!pendingTargets.has(target)) return;
    pendingTargets.delete(target);

    if (target.classList.contains("rq-sentence")) {
      const fields = target.querySelectorAll(".rq-field");
      fields.forEach((field, idx) => {
        field.classList.add("wipe", "is-in");
        field.style.setProperty("--d", String(idx));
      });
      return;
    }

    target.style.setProperty("--d", String(Math.min(8, delayIdx)));
    target.classList.add("spring", "is-in");
  }

  const revealObserver = new IntersectionObserver(
    (entries) => {
      let batchIdx = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) {
          if (pendingTargets.has(entry.target)) {
            armTarget(entry.target);
          }
          continue;
        }
        revealObserver.unobserve(entry.target);
        revealTarget(entry.target, batchIdx);
        if (!entry.target.classList.contains("rq-sentence")) {
          batchIdx += 1;
        }
      }
    },
    { rootMargin: "0px 0px -7% 0px", threshold: 0.4 }
  );

  for (const el of document.querySelectorAll(".band-name, .svc-name .fit-line, .sec-h2")) {
    const band = el.closest(".band");
    if (band && band.open) continue;
    el.addEventListener("animationend", (e) => {
      if (e.animationName === "widen") {
        el.classList.remove("spring", "is-in");
        el.style.removeProperty("--d");
      }
    });
    pendingTargets.add(el);
    revealObserver.observe(el);
  }

  for (const sentence of document.querySelectorAll(".rq-sentence")) {
    const fields = sentence.querySelectorAll(".rq-field");
    if (fields.length === 0) continue;
    pendingTargets.add(sentence);
    revealObserver.observe(sentence);
  }

  function pageTop(el) {
    let y = 0;
    for (let cur = el; cur; cur = cur.offsetParent) {
      y += cur.offsetTop;
    }
    return y;
  }

  let safetyTimer = 0;
  function runSafetyCheck() {
    safetyTimer = 0;
    if (pendingTargets.size === 0) return;
    const viewportBottom = window.scrollY + window.innerHeight;
    let batchIdx = 0;
    for (const target of Array.from(pendingTargets)) {
      if (pageTop(target) < viewportBottom) {
        revealObserver.unobserve(target);
        revealTarget(target, batchIdx);
        if (!target.classList.contains("rq-sentence")) {
          batchIdx += 1;
        }
      }
    }
  }

  function scheduleSafety() {
    if (pendingTargets.size === 0) return;
    clearTimeout(safetyTimer);
    safetyTimer = setTimeout(runSafetyCheck, 1500);
  }

  window.addEventListener("scroll", scheduleSafety, { passive: true });
  scheduleSafety();

  // 2. Living poster: three words trade vertical height continuously.
  const poster = document.querySelector(".poster");
  if (!poster) return;

  const liveWraps = Array.from(poster.querySelectorAll(".word-live"));
  const fitLines = liveWraps.map((w) => w.querySelector(".fit-line"));
  if (liveWraps.length !== 3 || fitLines.some((el) => !el)) return;

  const logo = poster.querySelector("logo-3d");
  const INITIAL_DELAY_MS = 2600;
  const MOVE_MS = 850;
  const REST_MS = 1900;
  const STEP_MS = MOVE_MS + REST_MS;
  const CYCLE_MS = STEP_MS * 3;
  const MOVE_EASE = "cubic-bezier(0.3, 1.25, 0.4, 1)";
  const MIN_FACTOR = 0.72;
  const MAX_SCALE = 1.5;

  let posterInView = true;
  let active = !document.hidden;
  let phase = "idle"; // idle | delay | oneshot | cycle
  let timerId = 0;
  let timerRemaining = 0;
  let timerStartedAt = 0;
  let timerCallback = null;
  let oneShotAnims = [];
  let cycleAnims = [];
  let stepStates = null;

  function computeSteps() {
    const heights = fitLines.map((el) => {
      const fs = parseFloat(el.style.fontSize) || parseFloat(getComputedStyle(el).fontSize) || 0;
      return fs * 0.82;
    });
    const totalH = heights[0] + heights[1] + heights[2];
    if (!totalH || heights.some((h) => h <= 0)) return null;

    const steps = [];
    for (let k = 0; k < 3; k += 1) {
      const hk = heights[k];
      const othersH = totalH - hk;
      const room = 1 + (1 - MIN_FACTOR) * (othersH / hk);
      const sk = Math.min(MAX_SCALE, room);
      const rk = (totalH - sk * hk) / othersH;

      const scales = [0, 1, 2].map((i) => (i === k ? sk : rk));
      const ys = [];
      let scaledBefore = 0;
      let unscaledBefore = 0;
      for (let i = 0; i < 3; i += 1) {
        ys.push(scaledBefore - unscaledBefore);
        scaledBefore += scales[i] * heights[i];
        unscaledBefore += heights[i];
      }
      steps.push(scales.map((s, i) => ({ s, y: ys[i] })));
    }
    return steps;
  }

  function clearTimer() {
    if (timerId) {
      clearTimeout(timerId);
      timerId = 0;
    }
  }

  function startTimer(ms, fn) {
    clearTimer();
    timerRemaining = Math.max(0, ms);
    timerCallback = fn;
    if (!active) return;
    timerStartedAt = performance.now();
    timerId = setTimeout(() => {
      timerId = 0;
      timerRemaining = 0;
      const cb = timerCallback;
      timerCallback = null;
      if (cb) cb();
    }, timerRemaining);
  }

  function pauseTimer() {
    if (!timerId) return;
    clearTimeout(timerId);
    timerId = 0;
    timerRemaining = Math.max(0, timerRemaining - (performance.now() - timerStartedAt));
  }

  function resumeTimer() {
    if (timerId || !timerCallback) return;
    timerStartedAt = performance.now();
    timerId = setTimeout(() => {
      timerId = 0;
      timerRemaining = 0;
      const cb = timerCallback;
      timerCallback = null;
      if (cb) cb();
    }, timerRemaining);
  }

  function cancelPosterAnims() {
    clearTimer();
    timerCallback = null;
    timerRemaining = 0;
    for (const a of oneShotAnims) a.cancel();
    for (const a of cycleAnims) a.cancel();
    oneShotAnims = [];
    cycleAnims = [];
    phase = "idle";
  }

  function turnLogo() {
    if (logo && typeof logo.turnBy === "function") {
      logo.turnBy(48, 1100);
    }
  }

  function scheduleNextCycleTurn() {
    const ref = cycleAnims[0];
    if (!ref) return;
    const t = ((Number(ref.currentTime) || 0) % CYCLE_MS + CYCLE_MS) % CYCLE_MS;
    const turnPoints = [REST_MS, REST_MS + STEP_MS, REST_MS + STEP_MS * 2];
    let wait = CYCLE_MS - t + REST_MS;
    for (const pt of turnPoints) {
      if (pt > t + 10) {
        wait = pt - t;
        break;
      }
    }
    startTimer(wait, () => {
      if (!active || phase !== "cycle") return;
      turnLogo();
      scheduleNextCycleTurn();
    });
  }

  function startCycle() {
    if (!stepStates) return;
    for (const a of oneShotAnims) a.cancel();
    oneShotAnims = [];

    phase = "cycle";
    const o1 = REST_MS / CYCLE_MS;
    const o2 = STEP_MS / CYCLE_MS;
    const o3 = (STEP_MS + REST_MS) / CYCLE_MS;
    const o4 = (STEP_MS * 2) / CYCLE_MS;
    const o5 = (STEP_MS * 2 + REST_MS) / CYCLE_MS;

    cycleAnims = liveWraps.map((wrap, i) => {
      const s0 = stepStates[0][i];
      const s1 = stepStates[1][i];
      const s2 = stepStates[2][i];
      const k0 = { scale: `1 ${s0.s.toFixed(5)}`, translate: `0 ${s0.y.toFixed(2)}px` };
      const k1 = { scale: `1 ${s1.s.toFixed(5)}`, translate: `0 ${s1.y.toFixed(2)}px` };
      const k2 = { scale: `1 ${s2.s.toFixed(5)}`, translate: `0 ${s2.y.toFixed(2)}px` };

      const anim = wrap.animate(
        [
          { ...k0, offset: 0 },
          { ...k0, offset: o1, easing: MOVE_EASE },
          { ...k1, offset: o2 },
          { ...k1, offset: o3, easing: MOVE_EASE },
          { ...k2, offset: o4 },
          { ...k2, offset: o5, easing: MOVE_EASE },
          { ...k0, offset: 1 }
        ],
        { duration: CYCLE_MS, iterations: Infinity }
      );
      if (!active) anim.pause();
      return anim;
    });

    scheduleNextCycleTurn();
  }

  function startOneShot() {
    stepStates = computeSteps();
    if (!stepStates) return;
    phase = "oneshot";
    turnLogo();

    oneShotAnims = liveWraps.map((wrap, i) => {
      const target = stepStates[0][i];
      const anim = wrap.animate(
        [
          { scale: "1 1", translate: "0 0px" },
          { scale: `1 ${target.s.toFixed(5)}`, translate: `0 ${target.y.toFixed(2)}px` }
        ],
        { duration: MOVE_MS, easing: MOVE_EASE, fill: "forwards" }
      );
      if (!active) anim.pause();
      return anim;
    });

    startTimer(MOVE_MS, startCycle);
  }

  function startLivingPoster() {
    cancelPosterAnims();
    stepStates = computeSteps();
    if (!stepStates) return;
    phase = "delay";
    startTimer(INITIAL_DELAY_MS, startOneShot);
  }

  function syncPosterActive() {
    const nextActive = posterInView && !document.hidden;
    if (nextActive === active) return;
    active = nextActive;
    if (active) {
      for (const a of oneShotAnims) a.play();
      for (const a of cycleAnims) a.play();
      if (phase === "cycle") {
        scheduleNextCycleTurn();
      } else {
        resumeTimer();
      }
    } else {
      pauseTimer();
      for (const a of oneShotAnims) a.pause();
      for (const a of cycleAnims) a.pause();
    }
  }

  const posterObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        posterInView = entry.isIntersecting;
      }
      syncPosterActive();
    },
    { threshold: 0.05 }
  );
  posterObserver.observe(poster);

  document.addEventListener("visibilitychange", syncPosterActive);
  document.addEventListener("posterfit", startLivingPoster);

  startLivingPoster();
})();
