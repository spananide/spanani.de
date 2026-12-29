(() => {
  const GLYPHS = __DIGITS__;
  const GAP = 90;
  const MAXSX = 1.3;
  const MAXSY = 1.45;

  const lerp = (a, b, t) => a + (b - a) * t;

  const wAt = (d, wd) => {
    const g = GLYPHS[d];
    if (!g) return 0;
    return wd < 100
      ? lerp(g.w[0], g.w[1], (wd - 50) / 50)
      : lerp(g.w[1], g.w[2], (wd - 100) / 50);
  };

  function glyph(ctx, d, wd, X, Y, sx, sy) {
    const g = GLYPHS[d];
    if (!g || !(sx > 0) || !(sy > 0)) return;
    const lo = wd < 100 ? 0 : 1;
    const t = wd < 100 ? (wd - 50) / 50 : (wd - 100) / 50;
    const a = g.p[lo];
    const b = g.p[lo + 1];
    let i = 0;
    const P = () => {
      const px = X + lerp(a[i], b[i], t) * sx;
      const py = Y + lerp(a[i + 1], b[i + 1], t) * sy;
      i += 2;
      return [px, py];
    };
    ctx.beginPath();
    for (const k of g.c) {
      if (k === "M") ctx.moveTo(...P());
      else if (k === "L") ctx.lineTo(...P());
      else if (k === "Q") ctx.quadraticCurveTo(...P(), ...P());
      else ctx.closePath();
    }
    ctx.fill("nonzero");
  }

  function layout(text, W, H) {
    const s = String(text ?? "");
    const n = s.length;
    if (n === 0 || !(W > 0) || !(H > 0)) {
      return { digits: [], h: 0, sx: 0, sy: 0 };
    }
    const chars = [...s];
    for (const d of chars) {
      if (!GLYPHS[d]) return { digits: [], h: 0, sx: 0, sy: 0 };
    }
    const nat = (wd) => chars.reduce((q, d) => q + wAt(d, wd), 0) + GAP * (n - 1);
    const nat50 = nat(50);
    if (!(nat50 > 0)) return { digits: [], h: 0, sx: 0, sy: 0 };

    const h = Math.min(H, (W / nat50) * GLYPHS.h * MAXSY);
    const sy = h / GLYPHS.h;
    const target = W / sy;
    let lo = 50;
    let hi = 150;
    for (let i = 0; i < 20; i += 1) {
      const m = (lo + hi) / 2;
      if (nat(m) < target) lo = m;
      else hi = m;
    }
    const wd = lo;
    const natWd = nat(wd);
    let sx = Math.min(W / natWd, sy * MAXSX);
    if (natWd * sx > W) {
      sx = W / natWd;
    }

    const digits = [];
    let px = 0;
    for (const d of chars) {
      const w = wAt(d, wd) * sx;
      digits.push({ d, x: px, w, wd });
      px += (wAt(d, wd) + GAP) * sx;
    }
    return { digits, h, sx, sy };
  }

  function draw(ctx, text, X, Y, W, H, color) {
    const L = layout(text, W, H);
    if (L.digits.length === 0) return;
    if (color) ctx.fillStyle = color;
    const y0 = Y + H - L.h;
    for (const item of L.digits) {
      glyph(ctx, item.d, item.wd, X + item.x, y0, L.sx, L.sy);
    }
  }

  // 3D digits, rendered by blender/clock.py. The spin sheet shows a digit in 13 pictures from -90 to 90 degrees;
  // at rest it stands at 20. It turns away, swaps while edge-on and turns in again.
  const STEPS = [8, 9, 10, 11, 12, 0, 1, 2, 3, 4, 5, 6, 7];
  const SPIN_MS = 560;

  function spin(from, to, t) {
    const i = Math.min(12, Math.floor(t * t * (3 - 2 * t) * 13));
    return { digit: i < 5 ? from : to, frame: STEPS[i] };
  }

  class Cubes {
    constructor(root) {
      this.els = [...root.querySelectorAll(".cube")];
      this.shown = this.els.map(() => "");
      this.turning = new Map();
      this.raf = 0;
      this.calm = window.matchMedia("(prefers-reduced-motion: reduce)");
      this.els.forEach((el, i) => el.addEventListener("click", () => this._turn(el, this.shown[i], this.shown[i], 0)));
    }

    _cell(el, name, col, cols, row, rows) {
      el.style.setProperty(`--${name}x`, `${(col / (cols - 1)) * 100}%`);
      el.style.setProperty(`--${name}y`, `${(row / (rows - 1)) * 100}%`);
    }

    _rest(el, d) {
      this._cell(el, "r", d % 5, 5, Math.floor(d / 5), 2);
      el.classList.remove("is-turning");
    }

    _turn(el, from, to, wait) {
      if (this.calm.matches) {
        this._rest(el, Number(to));
        return;
      }
      this.turning.set(el, { from, to, start: performance.now() + wait });
      if (!this.raf) this.raf = requestAnimationFrame((t) => this._frame(t));
    }

    _frame(now) {
      this.raf = 0;
      for (const [el, s] of this.turning) {
        const p = (now - s.start) / SPIN_MS;
        if (p >= 1) {
          this._rest(el, Number(s.to));
          this.turning.delete(el);
        } else if (p >= 0) {
          const f = spin(s.from, s.to, p);
          this._cell(el, "s", f.frame, 13, Number(f.digit), 10);
          el.classList.add("is-turning");
        }
      }
      if (this.turning.size) this.raf = requestAnimationFrame((t) => this._frame(t));
    }

    // Changed digits turn one after the other, from right to left.
    set(text, animate = true) {
      let n = 0;
      for (let i = this.els.length - 1; i >= 0; i -= 1) {
        const d = text[i];
        if (d === this.shown[i]) continue;
        if (animate && this.shown[i]) this._turn(this.els[i], this.shown[i], d, n++ * 55);
        else {
          this.turning.delete(this.els[i]);
          this._rest(this.els[i], Number(d));
        }
        this.shown[i] = d;
      }
    }

    stop() {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      for (const [el, s] of this.turning) this._rest(el, Number(s.to));
      this.turning.clear();
    }
  }

  const root = typeof window !== "undefined" ? window : globalThis;
  root.Digits = { layout, draw, spin, Cubes };
})();
