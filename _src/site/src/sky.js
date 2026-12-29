// The picture behind the clock: sky, sun, moon, stars, clouds and hills in one WebGL pass.
// window.Sky(canvas) gives { resize, draw(state) }, or null where WebGL is missing: then the CSS colours stay.
(() => {
  const LAYERS = 5;
  const SLICES = 16;

  const VERTEX = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";
  const FRAGMENT = `
precision highp float;
uniform vec2 R;          // size in pixels
uniform float T;         // seconds, moves the clouds
uniform float A;         // height of the sun in degrees
uniform vec2 sun;        // place in the picture, in picture heights
uniform vec2 moon;
uniform float moonOn;
uniform vec3 moonLight;  // direction the moon is lit from
uniform float quiet;     // from this height up the white digits need a darker sky
uniform float drop;      // how far the hills have sunk, 0 to 1
uniform vec3 c0, c1, c2, c3;
uniform sampler2D hills; // outline of each layer, 16 bit
uniform float W;
uniform sampler2D slices; // colours of the cities, one column each
uniform float N, mixed, rows;
uniform vec2 band;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 17.3; a *= 0.5; } return s; }
float level(float x, float k) { vec4 t = texture2D(hills, vec2((x + 0.5) / W, (k + 0.5) / ${LAYERS}.0)); return (t.r * 255.0 * 256.0 + t.g * 255.0) / 65535.0; }
float hill(float k) { float x = gl_FragCoord.x / R.x * W - 0.5, i = floor(x); return mix(level(i, k), level(i + 1.0, k), x - i) * 0.6; }
vec3 slice(float i, float k) { return pow(texture2D(slices, vec2((i + 0.5) / ${SLICES}.0, (k + 0.5) / 4.0)).rgb, vec3(2.2)); }

void main() {
  vec2 p = gl_FragCoord.xy / R.y;
  float y = p.y;
  float u = clamp((y - 0.30) / 0.70, 0.0, 1.0);
  vec3 s0 = c0, s1 = c1, s2 = c2, s3 = c3;
  float inRows = 0.0;
  if (mixed > 0.0) {
    float at = rows > 0.5 ? (band.y - y) / (band.y - band.x) * N : gl_FragCoord.x / R.x * N;
    float i = clamp(floor(at), 0.0, N - 1.0);
    inRows = rows * mixed;
    // In rows each city gets a small sky of its own. The pale horizon is left out, the words stand there.
    u = mix(u, 0.34 + 0.62 * (1.0 - clamp(at - i, 0.0, 1.0)), inRows);
    s0 = mix(c0, slice(i, 0.0), mixed); s1 = mix(c1, slice(i, 1.0), mixed); s2 = mix(c2, slice(i, 2.0), mixed); s3 = mix(c3, slice(i, 3.0), mixed);
  }
  vec3 s = mix(s3, s2, smoothstep(0.0, 0.20, u));
  s = mix(s, s1, smoothstep(0.10, 0.44, u));
  s = mix(s, s0, smoothstep(0.38, 1.0, u));

  float solo = 1.0 - mixed;
  float up = smoothstep(-9.0, 1.0, A) * solo;
  float night = 1.0 - smoothstep(-12.0, -3.0, A);
  float d = distance(p, sun);
  float glow = length((p - sun) * vec2(1.0, 1.0 + 0.9 * step(sun.y, y))); // lies flat on the horizon
  vec3 warm = mix(vec3(1.0, 0.42, 0.25), vec3(1.0, 0.93, 0.98), smoothstep(-2.0, 14.0, A));
  float high = smoothstep(5.0, 30.0, A);
  s += up * mix(1.0, 0.45, high) * (warm * 0.52 * exp(-glow * 6.0) + mix(warm, s2, 0.6) * 0.20 * exp(-glow * 2.4) * (1.0 - 0.85 * smoothstep(0.2, 0.75, u)));

  vec2 cp = vec2(p.x * 1.1 + T * 0.004, y * 4.2);
  float cloud = fbm(cp * 1.6 + fbm(cp * 1.1) * 1.2);
  cloud = smoothstep(0.52, 0.86, cloud) * smoothstep(0.02, 0.2, u) * (1.0 - smoothstep(0.35, 0.85, u)) * (1.0 - drop) * solo;
  s = mix(s, mix(s2, s3, 0.65) * 1.05 + warm * up * 0.25 * exp(-d * 2.5), cloud * 0.55);

  if (night > 0.0 && solo > 0.0) {
    vec2 g = p * 46.0, cell = floor(g);
    float b = hash(cell + 3.1), k = fract(b * 37.0);
    vec2 o = vec2(hash(cell), hash(cell + 7.7));
    float star = smoothstep(0.014 + 0.055 * k * k * k * k * k, 0.0, distance(fract(g), 0.15 + 0.7 * o)) * step(0.5, b);
    star *= (0.3 + 0.7 * k) * (0.82 + 0.18 * sin(T * (0.6 + b) + b * 40.0)) * mix(smoothstep(0.02, 0.45, u), 1.0, drop) * mix(1.0, smoothstep(0.030, 0.034, distance(p, moon)), moonOn);
    s += night * solo * star * vec3(0.95, 0.9, 1.0);
  }

  // Keeps white text readable: whatever sun and clouds do, light above the cap turns into violet there.
  vec3 weights = vec3(0.2126, 0.7152, 0.0722);
  float light = dot(s, weights), deep = dot(s1, weights);
  float cap = mix(mix(1.0, 0.25, smoothstep(quiet - 0.16, quiet, y)), 0.16, inRows);
  float excess = light - light * pow(1.0 + pow(light / cap, 4.0), -0.25);
  s = mix(s, s1, clamp(excess / max(light - deep, 0.001), 0.0, 1.0));

  float px = 1.2 / R.y;
  float r = 0.034;
  s = mix(s, mix(vec3(1.0, 0.70, 0.48), vec3(1.0, 0.985, 0.95), smoothstep(-1.0, 10.0, A)), smoothstep(r + px, r - px, d) * up);

  if (moonOn > 0.0) {
    vec2 m = (p - moon) / 0.030;
    float q = dot(m, m);
    float show = moonOn * solo;
    s += vec3(0.38, 0.22, 0.95) * show * night * (0.16 * exp(-length(p - moon) * 9.0) + 0.05 * exp(-length(p - moon) * 3.0));
    if (q < 1.1) {
      vec3 n = vec3(m, sqrt(max(0.0, 1.0 - q)));
      float lit = smoothstep(-0.06, 0.22, dot(n, moonLight));
      lit *= 1.02 - 0.24 * smoothstep(0.42, 0.72, fbm(m * 1.5 + 6.0));
      float disc = smoothstep(1.0 + px / 0.015, 1.0 - px / 0.015, q);
      s = mix(s, mix(s + vec3(0.02, 0.012, 0.05), vec3(0.94, 0.89, 1.0), lit), disc * show * mix(0.55, 1.0, night));
    }
  }

  vec3 near = mix(vec3(0.0042, 0.0006, 0.021), vec3(0.0085, 0.0010, 0.036), smoothstep(-8.0, 20.0, A));
  near = mix(vec3(0.0046, 0.0005, 0.0180), near, smoothstep(0.0, 0.13, y)); // ends in the dark ground of the page below
  vec3 haze = mix(s3, s2, 0.62);
  vec3 middle = mix(s1, s2, 0.35) * mix(0.42, 0.62, smoothstep(-6.0, 18.0, A));
  for (int k = 0; k < ${LAYERS}; k++) {
    float f = float(k) / ${LAYERS - 1}.0;
    float top = hill(float(k)) - drop * 0.62 - (k < ${LAYERS - 1} ? inRows * 0.7 : 0.0);
    float low = clamp((top - y) / 0.16, 0.0, 1.0);
    vec3 h = f < 0.5 ? mix(haze, middle, f * 1.7 + 0.12) : mix(middle, near, f * 2.0 - 1.0);
    h = mix(h, haze, low * 0.55 * (1.0 - f) * (1.0 - f));
    h += warm * up * 0.16 * (1.0 - f) * (1.0 - f) * exp(-d * 3.2);
    s = mix(s, h, smoothstep(top + px, top - px, y));
  }

  s = pow(max(s, 0.0), vec3(1.0 / 2.2));
  s += (hash(gl_FragCoord.xy) - 0.5) / 128.0; // without a grain of noise the soft colours show steps
  gl_FragColor = vec4(s, 1.0);
}`;

  // The hills are the same on every device: made here from fixed numbers instead of noise on the graphics chip.
  const rand = (n) => {
    const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return x - Math.floor(x);
  };
  function wave(x) {
    const i = Math.floor(x);
    const f = x - i;
    return rand(i) + (rand(i + 1) - rand(i)) * f * f * (3 - 2 * f);
  }
  function ridge(x, shift, sharp) {
    let a = 1;
    let sum = 0;
    let all = 0;
    for (let i = 0; i < 7; i += 1) {
      const n = wave(x);
      sum += a * (n + (1 - Math.abs(n * 2 - 1) - n) * sharp);
      all += a;
      x = x * 2.07 + shift;
      a *= 0.47;
    }
    return sum / all;
  }

  function outline(width, aspect) {
    const data = new Uint8Array(width * LAYERS * 4);
    const zoom = aspect < 1 ? 1.6 : 1;
    for (let k = 0; k < LAYERS; k += 1) {
      const f = k / (LAYERS - 1);
      const top = Array.from({ length: width }, (_, i) => {
        const x = (i / width) * aspect * zoom;
        const swing = (0.105 + (0.075 - 0.105) * f) * (0.75 + 0.25 * f);
        return 0.36 + (0.15 - 0.36) * f + swing * 2 * (ridge(x * (2.1 + (1.25 - 2.1) * f) + k * 23.7, 3.1 + f * 5, 0.95 - 0.6 * f) - 0.5);
      });
      // Firs on the two nearest hills
      if (k >= LAYERS - 2) {
        const size = k === LAYERS - 1 ? 1 : 0.42;
        const count = Math.round((aspect * 230) / size);
        const ground = top.slice();
        for (let n = 0; n < count; n += 1) {
          const x = rand(n * 3 + k * 1000) * aspect;
          // Forests thin out towards their edges, and a fir is a thin tip on a wide foot.
          const thick = (wave(x * 5.5 + k * 9) - 0.4) * 2.2;
          if (thick <= 0) continue;
          const tall = (0.008 + 0.024 * rand(n * 3 + 1 + k * 1000) ** 1.4) * size * Math.min(1, 0.35 + thick);
          const wide = tall * 0.3;
          const from = Math.max(0, Math.floor(((x - wide) / aspect) * width));
          const to = Math.min(width - 1, Math.ceil(((x + wide) / aspect) * width));
          for (let i = from; i <= to; i += 1) {
            const off = 1 - Math.abs((i / width) * aspect - x) / wide;
            if (off > 0) top[i] = Math.max(top[i], ground[i] + tall * off ** 1.7);
          }
        }
      }
      top.forEach((v, i) => {
        const n = Math.round((Math.max(0, Math.min(0.6, v)) / 0.6) * 65535);
        data[(k * width + i) * 4] = n >> 8;
        data[(k * width + i) * 4 + 1] = n & 255;
      });
    }
    return data;
  }

  window.Sky = (canvas) => {
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) return null;
    let where = {};
    let width = 0;

    function texture(unit) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [name, value] of [["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"], ["MIN_FILTER", "NEAREST"], ["MAG_FILTER", "NEAREST"]]) {
        gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${name}`], gl[value]);
      }
    }

    function start() {
      const program = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const corner = gl.getAttribLocation(program, "a");
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      where = {};
      for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i += 1) {
        const { name } = gl.getActiveUniform(program, i);
        where[name] = gl.getUniformLocation(program, name);
      }
      texture(0);
      texture(1);
      gl.uniform1i(where.hills, 0);
      gl.uniform1i(where.slices, 1);
      width = 0;
      return true;
    }

    function resize(w, h, dpr) {
      // Soft colours do not need every pixel of a sharp screen. The digits are text and stay sharp.
      const scale = Math.min(dpr, 2, Math.max(1, Math.sqrt(2.6e6 / (w * h))), Math.sqrt(5.2e6 / (w * h)));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      width = Math.min(canvas.width, 2048);
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, LAYERS, 0, gl.RGBA, gl.UNSIGNED_BYTE, outline(width, w / h));
    }

    function draw(s) {
      if (!width || gl.isContextLost()) return;
      const angle = s.phase * 2 * Math.PI;
      gl.uniform2f(where.R, canvas.width, canvas.height);
      gl.uniform1f(where.T, s.time);
      gl.uniform1f(where.A, s.alt);
      gl.uniform2f(where.sun, ...s.sun);
      gl.uniform2f(where.moon, ...s.moon);
      gl.uniform1f(where.moonOn, s.moonOn);
      gl.uniform3f(where.moonLight, Math.sin(angle) * 0.94, Math.sin(angle) * 0.34, -Math.cos(angle));
      gl.uniform1f(where.quiet, s.quiet);
      gl.uniform1f(where.drop, s.drop);
      gl.uniform1f(where.W, width);
      s.colors.forEach((c, i) => gl.uniform3f(where[`c${i}`], ...c));
      gl.uniform1f(where.mixed, s.mixed);
      gl.uniform1f(where.rows, s.rows ? 1 : 0);
      gl.uniform1f(where.N, Math.max(1, s.cities.length));
      gl.uniform2f(where.band, ...s.band);
      if (s.mixed > 0) {
        const data = new Uint8Array(SLICES * 4 * 4);
        s.cities.forEach((colors, i) => colors.forEach((c, k) => c.forEach((v, n) => {
          data[(k * SLICES + i) * 4 + n] = Math.round(Math.max(0, Math.min(1, v)) ** (1 / 2.2) * 255);
        })));
        gl.activeTexture(gl.TEXTURE1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SLICES, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    return start() ? { resize, draw, restart: start } : null;
  };
})();
