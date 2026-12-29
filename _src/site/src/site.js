(() => {
  function getPageData() {
    if (window.__SITE_DATA) return window.__SITE_DATA;
    const el = document.getElementById("page-data");
    window.__SITE_DATA = el ? JSON.parse(el.textContent) : {};
    return window.__SITE_DATA;
  }

  // Persist explicit language choice when switching pages.
  document.addEventListener("click", (e) => {
    const langLink = e.target.closest("a[data-set-lang]");
    if (langLink) {
      const lang = langLink.getAttribute("lang");
      if (lang === "de" || lang === "en") {
        try {
          localStorage.setItem("lang", lang);
        } catch (_) {}
      }
      return;
    }

    const preLink = e.target.closest("a[data-preselect]");
    if (preLink && typeof window.preselectKind === "function") {
      window.preselectKind(preLink.dataset.preselect);
    }
  });

  // Band demos: mount on first open, pause when closed, open band matching location hash.
  const demoControllers = new WeakMap();

  function syncBandDemo(band) {
    const host = band.querySelector(".band-demo[data-demo]");
    if (!host) return;
    const demoId = host.dataset.demo;
    let ctrl = demoControllers.get(band);

    if (band.open) {
      if (!ctrl && window.DEMOS && typeof window.DEMOS[demoId] === "function") {
        ctrl = window.DEMOS[demoId](host) || {};
        demoControllers.set(band, ctrl);
      } else if (ctrl && typeof ctrl.resume === "function") {
        ctrl.resume();
      }
    } else if (ctrl && typeof ctrl.pause === "function") {
      ctrl.pause();
    }
  }

  function openHashBand() {
    const hash = location.hash;
    if (!hash || !hash.startsWith("#p-")) return;
    const target = document.getElementById(hash.slice(1));
    if (target && target.tagName === "DETAILS") {
      target.open = true;
    }
  }

  const bands = Array.from(document.querySelectorAll("details.band"));
  if (bands.length > 0) {
    openHashBand();
    for (const band of bands) {
      syncBandDemo(band);
      band.addEventListener("toggle", () => syncBandDemo(band));
    }
    window.addEventListener("hashchange", openHashBand);
  }

  // Request mount.
  const reqMount = document.getElementById("request-mount");
  if (reqMount && typeof window.mountRequest === "function") {
    window.mountRequest(reqMount, getPageData());
  }

  // Poster and page header fitting.
  const posterFit = document.getElementById("poster-fit");
  const posterH1 = document.getElementById("poster-h1");
  const heroLines = Array.from(document.querySelectorAll("[data-hero-line]"));

  if (posterFit && posterH1 && heroLines.length > 0) {
    const isPoster = Boolean(posterFit.closest(".poster"));
    const lines = heroLines.map((el) => ({
      el,
      w0: Number(el.dataset.w0),
      w1: Number(el.dataset.w1),
      chars: Math.max(1, el.textContent.trim().length),
      wd: el.style.getPropertyValue("--wd").trim()
    }));

    let lastBoxW = 0;
    let lastBoxH = 0;

    function fit() {
      const W = posterFit.clientWidth;
      const H = posterFit.clientHeight;
      lastBoxW = W;
      lastBoxH = H;

      // Phones: page headers keep the CSS size, because their box height follows the type.
      const refine = isPoster || window.matchMedia("(min-width: 901px)").matches;
      if (!refine || W < 50 || H < 50) {
        for (const l of lines) {
          l.el.style.fontSize = "";
          l.el.style.letterSpacing = "";
          l.el.style.transform = "";
          if (l.wd) l.el.style.setProperty("--wd", l.wd);
        }
        document.dispatchEvent(new CustomEvent("posterfit"));
        return;
      }

      const LH = 0.82;
      const n = lines.length;
      const maxW0 = Math.max(...lines.map((l) => l.w0));
      let base = Math.min(H / (n * LH), (0.98 * W) / maxW0);

      const sizes = lines.map((l) => (base * l.w1 < 0.96 * W ? (0.98 * W) / l.w1 : base));
      const total = sizes.reduce((sum, s) => sum + s * LH, 0);
      if (total > H) {
        const scale = (H / total) * 0.98;
        for (let i = 0; i < n; i += 1) sizes[i] *= scale;
      }

      if (n > 1) {
        const rest = (H - sizes[0] * LH) / (n - 1) / LH;
        for (let i = 1; i < n; i += 1) {
          sizes[i] = Math.max(sizes[i], Math.min(rest * 0.97, (0.98 * W) / lines[i].w0));
        }
      }

      for (let i = 0; i < n; i += 1) {
        const l = lines[i];
        const size = sizes[i];
        const wd = Math.max(50, Math.min(150, 50 + (100 * (W / size - l.w0)) / (l.w1 - l.w0)));
        const width = size * (l.w0 + ((l.w1 - l.w0) * (wd - 50)) / 100);
        const gap = W - width;
        const ls = gap > 0.5 ? Math.min(0.04 * size, gap / l.chars) : 0;
        const stretch = Math.min(1.22, W / (width + ls * l.chars));

        l.el.style.fontSize = `${size}px`;
        l.el.style.setProperty("--wd", wd.toFixed(2));
        l.el.style.letterSpacing = `${ls.toFixed(3)}px`;
        l.el.style.transform = stretch > 1.005 ? `scaleX(${stretch})` : "none";
      }

      document.dispatchEvent(new CustomEvent("posterfit"));
    }

    if (isPoster) {
      for (const pressWrap of posterH1.querySelectorAll(".word-press")) {
        let pressTimer = 0;
        const release = () => {
          clearTimeout(pressTimer);
          pressTimer = setTimeout(() => pressWrap.classList.remove("is-pressed"), 120);
        };
        pressWrap.addEventListener("pointerdown", () => {
          clearTimeout(pressTimer);
          pressWrap.classList.add("is-pressed");
        });
        pressWrap.addEventListener("pointerup", release);
        pressWrap.addEventListener("pointercancel", release);
        pressWrap.addEventListener("pointerleave", release);
      }
    }

    fit();
    // If a web view freezes the opening animation, the words still end at full width.
    setTimeout(() => posterH1.classList.add("is-settled"), 2500);

    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(() => requestAnimationFrame(() => {
        if (posterFit.clientWidth !== lastBoxW || posterFit.clientHeight !== lastBoxH) {
          fit();
        }
      }));
      ro.observe(posterFit);
    }

    let resizeRaf = 0;
    window.addEventListener("resize", () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        if (posterFit.clientWidth !== lastBoxW || posterFit.clientHeight !== lastBoxH) {
          fit();
        }
      });
    });
  }
})();
