(() => {
  const COLS = 8;
  const ROWS = 6;
  const TOTAL = COLS * ROWS;
  const TARGET_FRAME = 5;
  const INTRO_MS = 1400;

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

  class Logo3D extends HTMLElement {
    static get observedAttributes() {
      return ["size", "variant"];
    }

    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._framePos = TARGET_FRAME;
      this._sheetLoaded = false;
      this._rafId = 0;
      this._dragging = false;
      this._velocity = 0;
      this._lastX = 0;
      this._lastTime = 0;
      this._animMode = null;
      this._introStart = 0;
      this._lastStepTime = 0;
      this._turnStart = 0;
      this._turnDuration = 0;
      this._turnFrom = 0;
      this._turnDelta = 0;

      const style = document.createElement("style");
      style.textContent = `
        :host {
          display: inline-block;
          width: var(--logo-size, 280px);
          height: var(--logo-size, 280px);
          max-width: 100%;
          aspect-ratio: 1 / 1;
          touch-action: pan-y;
          user-select: none;
          cursor: grab;
          background-repeat: no-repeat;
          background-position: center;
          background-size: contain;
          background-image: url("${assetUrl("img/logo-white.webp")}");
        }
        :host(.is-dragging) {
          cursor: grabbing;
        }
        :host(:focus-visible) {
          outline: 3px solid currentColor;
          outline-offset: 4px;
        }
      `;
      this.shadowRoot.appendChild(style);
    }

    connectedCallback() {
      if (!this.hasAttribute("role")) {
        this.setAttribute("role", "img");
      }
      if (!this.hasAttribute("tabindex")) {
        this.setAttribute("tabindex", "0");
      }
      this._syncSize();
      this._syncVariant();
      this._bindEvents();
      this._loadSheet();
    }

    disconnectedCallback() {
      this._stopRaf();
    }

    attributeChangedCallback(name, oldVal, newVal) {
      if (name === "size") {
        this._syncSize();
      } else if (name === "variant" && oldVal !== newVal) {
        this._sheetLoaded = false;
        this._loadingStarted = false;
        this._stopRaf();
        this.style.backgroundSize = "";
        this.style.backgroundPosition = "";
        this._syncVariant();
        if (this.isConnected) {
          this._loadSheet();
        }
      }
    }

    _sheetSrc() {
      return assetUrl("img/logo-white-sheet.webp");
    }

    _fallbackSrc() {
      return assetUrl("img/logo-white.webp");
    }

    _syncVariant() {
      this.style.backgroundImage = `url("${this._sheetLoaded ? this._sheetSrc() : this._fallbackSrc()}")`;
    }

    _syncSize() {
      if (!this.hasAttribute("size")) {
        this.style.removeProperty("--logo-size");
        return;
      }
      const raw = Number(this.getAttribute("size"));
      if (Number.isFinite(raw) && raw > 0) {
        this.style.setProperty("--logo-size", `${raw}px`);
      } else {
        this.style.removeProperty("--logo-size");
      }
    }

    _reducedMotion() {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    _loadSheet() {
      if (this._loadingStarted) return;
      this._loadingStarted = true;
      const sheetUrl = this._sheetSrc();
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (sheetUrl !== this._sheetSrc()) return;
        this._sheetLoaded = true;
        this.style.backgroundImage = `url("${sheetUrl}")`;
        this.style.backgroundSize = `${COLS * 100}% ${ROWS * 100}%`;
        if (this._reducedMotion()) {
          this._setFrame(TARGET_FRAME);
        } else {
          this._startIntro();
        }
      };
      img.src = sheetUrl;
    }

    _setFrame(pos) {
      this._framePos = pos;
      if (!this._sheetLoaded) return;
      const idx = ((Math.round(pos) % TOTAL) + TOTAL) % TOTAL;
      const col = idx % COLS;
      const row = Math.floor(idx / COLS);
      const xPct = (col / (COLS - 1)) * 100;
      const yPct = (row / (ROWS - 1)) * 100;
      this.style.backgroundPosition = `${xPct}% ${yPct}%`;
    }

    turnBy(frames, ms = 850) {
      if (
        this._reducedMotion() ||
        !this._sheetLoaded ||
        this._dragging ||
        this._animMode === "intro" ||
        this._animMode === "coast"
      ) {
        return;
      }
      const dur = Number(ms);
      const delta = Number(frames);
      if (!Number.isFinite(dur) || dur <= 0 || !Number.isFinite(delta) || delta === 0) {
        return;
      }
      this._stopRaf();
      this._animMode = "turn";
      this._turnStart = performance.now();
      this._turnDuration = dur;
      this._turnFrom = this._framePos;
      this._turnDelta = delta;
      this._scheduleRaf();
    }

    _startIntro() {
      this._stopRaf();
      this._animMode = "intro";
      this._introStart = performance.now();
      this._setFrame(TARGET_FRAME);
      if (typeof this.animate === "function") {
        this.animate(
          [{ transform: "scale(0.7)" }, { transform: "scale(1)" }],
          {
            duration: INTRO_MS,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
            fill: "both"
          }
        );
      }
      this._scheduleRaf();
    }

    _startCoast() {
      if (this._reducedMotion() || Math.abs(this._velocity) < 0.002) {
        this._velocity = 0;
        return;
      }
      this._animMode = "coast";
      this._lastStepTime = performance.now();
      this._scheduleRaf();
    }

    _scheduleRaf() {
      if (this._rafId) return;
      this._rafId = requestAnimationFrame((now) => this._tick(now));
    }

    _stopRaf() {
      if (this._rafId) {
        cancelAnimationFrame(this._rafId);
        this._rafId = 0;
      }
      this._animMode = null;
    }

    _tick(now) {
      this._rafId = 0;
      if (this._animMode === "intro") {
        const elapsed = now - this._introStart;
        const t = Math.min(1, elapsed / INTRO_MS);
        const eased = 1 - Math.pow(1 - t, 3);
        this._setFrame(TARGET_FRAME + TOTAL * eased);
        if (t < 1) {
          this._scheduleRaf();
        } else {
          this._animMode = null;
          this._setFrame(TARGET_FRAME);
        }
        return;
      }

      if (this._animMode === "turn") {
        const elapsed = now - this._turnStart;
        const t = Math.min(1, elapsed / this._turnDuration);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        this._setFrame(this._turnFrom + this._turnDelta * eased);
        if (t < 1) {
          this._scheduleRaf();
        } else {
          this._animMode = null;
          this._setFrame(this._turnFrom + this._turnDelta);
        }
        return;
      }

      if (this._animMode === "coast") {
        const dt = Math.min(48, now - this._lastStepTime);
        this._lastStepTime = now;
        this._setFrame(this._framePos + this._velocity * dt);
        this._velocity *= Math.exp(-dt / 150);
        if (Math.abs(this._velocity) >= 0.002) {
          this._scheduleRaf();
        } else {
          this._velocity = 0;
          this._animMode = null;
        }
      }
    }

    _bindEvents() {
      if (this._eventsBound) return;
      this._eventsBound = true;

      this.addEventListener("pointerdown", (e) => {
        if (!this._sheetLoaded || e.button > 0) return;
        this._stopRaf();
        this._dragging = true;
        this._velocity = 0;
        this._lastX = e.clientX;
        this._lastTime = performance.now();
        this.classList.add("is-dragging");
        try {
          this.setPointerCapture(e.pointerId);
        } catch (_) {}
      });

      this.addEventListener("pointermove", (e) => {
        if (!this._dragging || !this._sheetLoaded) return;
        const now = performance.now();
        const dx = e.clientX - this._lastX;
        const dt = Math.max(1, now - this._lastTime);
        const width = Math.max(1, this.getBoundingClientRect().width);
        const dFrames = (dx / width) * TOTAL;
        this._setFrame(this._framePos + dFrames);
        const instVel = dFrames / dt;
        this._velocity = this._velocity * 0.5 + instVel * 0.5;
        this._lastX = e.clientX;
        this._lastTime = now;
      });

      const endDrag = (e) => {
        if (!this._dragging) return;
        this._dragging = false;
        this.classList.remove("is-dragging");
        try {
          if (this.hasPointerCapture(e.pointerId)) {
            this.releasePointerCapture(e.pointerId);
          }
        } catch (_) {}
        if (performance.now() - this._lastTime > 80) {
          this._velocity = 0;
        }
        this._startCoast();
      };

      this.addEventListener("pointerup", endDrag);
      this.addEventListener("pointercancel", endDrag);

      this.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        if (!this._sheetLoaded) return;
        this._stopRaf();
        const dir = e.key === "ArrowRight" ? 1 : -1;
        this._setFrame(Math.round(this._framePos) + dir);
      });
    }
  }

  customElements.define("logo-3d", Logo3D);
})();
