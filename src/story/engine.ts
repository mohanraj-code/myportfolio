import { chapters } from "./chapters";
import { clamp, lerp, lookAt, mixQ, mul, mulQ, ortho, perspective, rnd, rotate, smooth, span, turn, type V3 } from "./math";
import { scenes, type Block } from "./scenes";

// Draws rounded blocks with plain WebGL 2 and moves them with the scroll position.
const FLOATS = 15; // centre 3, half size 3, rotation 4, colour 3, glow 1, radius 1
const MAX = 720;

const BLOCK_VS = `#version 300 es
layout(location=0) in vec3 aN; layout(location=1) in vec3 aC;
layout(location=2) in vec3 iP; layout(location=3) in vec3 iH; layout(location=4) in vec4 iQ; layout(location=5) in vec4 iC; layout(location=6) in float iR;
uniform mat4 uVP, uLight; out vec3 vN, vP; out vec4 vC, vS;
vec3 rot(vec4 q, vec3 v){ return v + 2.0*cross(q.xyz, cross(q.xyz, v) + q.w*v); }
void main(){
  float r = min(iR, min(iH.x, min(iH.y, iH.z)));
  vec3 p = rot(iQ, aC*(iH - r) + aN*r) + iP;
  vN = rot(iQ, aN); vP = p; vC = iC; vS = uLight*vec4(p + vN*0.02, 1.0);
  gl_Position = uVP*vec4(p, 1.0);
}`;
const SHADOW = `uniform highp sampler2DShadow uMap;
float lit(vec4 s, float spread){
  vec3 c = s.xyz/s.w*0.5 + 0.5; if (c.z > 1.0) return 1.0;
  float a = 6.2831*fract(52.9829*fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584)))), sum = 0.0;
  for (int i = 0; i < 12; i++){ float k = float(i) + 0.5, t = a + k*2.39996; sum += texture(uMap, vec3(c.xy + vec2(cos(t), sin(t))*sqrt(k/12.0)*spread, c.z - 0.0016)); }
  return sum/12.0;
}`;
const BLOCK_FS = `#version 300 es
precision highp float; in vec3 vN, vP; in vec4 vC, vS; uniform vec3 uEye, uSun; uniform float uDark; out vec4 o; ${SHADOW}
vec3 film(vec3 x){ return clamp((x*(2.51*x + 0.03))/(x*(2.43*x + 0.59) + 0.14), 0.0, 1.0); }
void main(){
  vec3 n = normalize(vN), v = normalize(uEye - vP), h = normalize(v + uSun);
  float s = lit(vS, 0.0035), d = max(dot(n, uSun), 0.0)*s;
  vec3 sky = mix(vec3(0.62, 0.64, 0.70), vec3(0.10, 0.12, 0.18), uDark), ground = mix(vec3(0.34, 0.33, 0.33), vec3(0.03, 0.03, 0.04), uDark);
  vec3 amb = mix(ground, sky, n.y*0.5 + 0.5);
  float f = pow(1.0 - max(dot(n, v), 0.0), 4.0), top = smoothstep(0.55, 0.95, reflect(-v, n).y);
  vec3 c = vC.rgb*(amb + d*mix(0.78, 1.15, uDark));
  c += pow(max(dot(n, h), 0.0), 70.0)*0.55*s + top*mix(0.05, 0.10, uDark) + f*mix(vec3(0.16), vec3(0.34, 0.42, 0.62), uDark);
  c = mix(c, vC.rgb*1.5, vC.a);
  o = vec4(pow(film(c), vec3(1.0/2.2)), 1.0);
}`;
const FLOOR_VS = `#version 300 es
layout(location=0) in vec2 a; uniform mat4 uVP, uLight; uniform float uY; out vec3 vP; out vec4 vS;
void main(){ vP = vec3(a.x*9.0, uY, a.y*9.0); vS = uLight*vec4(vP, 1.0); gl_Position = uVP*vec4(vP, 1.0); }`;
const FLOOR_FS = `#version 300 es
precision highp float; in vec3 vP; in vec4 vS; uniform float uDark; out vec4 o; ${SHADOW}
void main(){
  float far = smoothstep(6.5, 1.0, length(vP.xz)), s = lit(vS, 0.014);
  float shade = (1.0 - s)*0.26*far, glow = s*0.075*far;
  o = mix(vec4(0.0, 0.0, 0.0, shade), vec4(vec3(0.75, 0.82, 1.0)*glow, glow), uDark);
}`;

/** One rounded cube: every vertex knows its corner and its direction, so any box size keeps clean corners. */
function roundedCube(k: number) {
  const steps: [number, number][] = [];
  for (let i = 0; i <= k; i++) steps.push([-1 + i / k, -1]);
  for (let i = 0; i <= k; i++) steps.push([i / k, 1]);
  const v: number[] = [], idx: number[] = [], m = steps.length;
  for (let axis = 0; axis < 3; axis++)
    for (const s of [-1, 1]) {
      const base = v.length / 6;
      for (const [tv, cv] of steps)
        for (const [tu, cu] of steps) {
          const n = [0, 0, 0], c = [0, 0, 0];
          n[axis] = s; c[axis] = s;
          n[(axis + 1) % 3] = tu; c[(axis + 1) % 3] = cu;
          n[(axis + 2) % 3] = tv; c[(axis + 2) % 3] = cv;
          const l = Math.hypot(...n);
          v.push(n[0] / l, n[1] / l, n[2] / l, ...c);
        }
      for (let y = 0; y < m - 1; y++)
        for (let x = 0; x < m - 1; x++) {
          const a = base + y * m + x, b = a + 1, c = a + m, d = c + 1;
          if (s > 0) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d);
        }
    }
  return { v: new Float32Array(v), idx: new Uint16Array(idx) };
}

function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const program = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
      const s = gl.createShader(type as number)!;
      gl.shaderSource(s, src as string); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    });
    gl.linkProgram(p);
    return p;
  };
  const blocks = program(BLOCK_VS, BLOCK_FS), depth = program(BLOCK_VS, "#version 300 es\nprecision highp float; void main(){}"), floor = program(FLOOR_VS, FLOOR_FS);
  const names = new Map<WebGLProgram, Record<string, WebGLUniformLocation | null>>();
  const at = (p: WebGLProgram, n: string) => {
    let known = names.get(p);
    if (!known) names.set(p, (known = {}));
    return n in known ? known[n] : (known[n] = gl.getUniformLocation(p, n));
  };

  const small = innerWidth < 800 || (navigator.hardwareConcurrency || 8) <= 4;
  const mesh = roundedCube(small ? 2 : 3), vao = gl.createVertexArray(), data = new Float32Array(MAX * FLOATS);
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, mesh.v, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.idx, gl.STATIC_DRAW);
  const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  [[2, 3, 0], [3, 3, 3], [4, 4, 6], [5, 4, 10], [6, 1, 14]].forEach(([loc, n, off]) => {
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, FLOATS * 4, off * 4); gl.vertexAttribDivisor(loc, 1);
  });
  const floorVao = gl.createVertexArray(); gl.bindVertexArray(floorVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const size = small ? 1024 : 2048, map = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
  gl.drawBuffers([gl.NONE]);

  const sunAt: V3 = [-3.4, 8.4, 5.6], l = Math.hypot(...sunAt), sun = sunAt.map((v) => v / l) as V3;
  const light = mul(ortho(5.4, 1, 24), lookAt(sunAt.map((v) => v * 1.15) as V3, [0, -0.4, 0]));
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // Sharpness steps down if the device cannot keep up.
  const sharp = small ? [1.75, 1.35, 1, 0.75] : [2, 1.5, 1, 0.75];
  let level = 0;

  return {
    /** Draw fewer pixels. Returns false when it is already at the lowest setting. */
    easier: () => level < sharp.length - 1 && ++level > 0,
    draw(list: Block[], opt: { dark: number; shiftX: number; shiftY: number; distance: number; floorY: number }) {
      const n = Math.min(list.length, MAX);
      for (let i = 0; i < n; i++) { const b = list[i]; let o = i * FLOATS;
        data[o++] = b.p[0]; data[o++] = b.p[1]; data[o++] = b.p[2]; data[o++] = b.h[0]; data[o++] = b.h[1]; data[o++] = b.h[2];
        data[o++] = b.q[0]; data[o++] = b.q[1]; data[o++] = b.q[2]; data[o++] = b.q[3]; data[o++] = b.c[0]; data[o++] = b.c[1]; data[o++] = b.c[2];
        data[o++] = b.e; data[o] = b.r;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, n * FLOATS));

      const ratio = Math.min(devicePixelRatio || 1, sharp[level]), w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const eye: V3 = [0, 0.9, opt.distance], vp = mul(perspective(0.5, w / h, 1, 60, opt.shiftX, opt.shiftY), lookAt(eye, [0, 0, 0]));

      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, size, size); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(depth); gl.uniformMatrix4fv(at(depth, "uVP"), false, light); gl.uniformMatrix4fv(at(depth, "uLight"), false, light);
      gl.bindVertexArray(vao); gl.drawElementsInstanced(gl.TRIANGLES, mesh.idx.length, gl.UNSIGNED_SHORT, 0, n);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(blocks); gl.uniformMatrix4fv(at(blocks, "uVP"), false, vp); gl.uniformMatrix4fv(at(blocks, "uLight"), false, light);
      gl.uniform3fv(at(blocks, "uEye"), eye); gl.uniform3fv(at(blocks, "uSun"), sun); gl.uniform1f(at(blocks, "uDark"), opt.dark);
      gl.drawElementsInstanced(gl.TRIANGLES, mesh.idx.length, gl.UNSIGNED_SHORT, 0, n);

      gl.enable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(false);
      gl.useProgram(floor); gl.uniformMatrix4fv(at(floor, "uVP"), false, vp); gl.uniformMatrix4fv(at(floor, "uLight"), false, light);
      gl.uniform1f(at(floor, "uY"), opt.floorY); gl.uniform1f(at(floor, "uDark"), opt.dark);
      gl.bindVertexArray(floorVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
    },
  };
}

/** Blocks on their way from one scene to the next. */
function morph(a: Block[], b: Block[], w: number): Block[] {
  if (w <= 0) return a;
  if (w >= 1) return b;
  const n = Math.max(a.length, b.length), out: Block[] = [];
  const hidden = (x: Block): Block => ({ ...x, h: [0, 0, 0], r: 0 });
  for (let i = 0; i < n; i++) {
    const A = a[i] ?? hidden(a[i % a.length]), B = b[i] ?? hidden(b[i % b.length]);
    const t = smooth(clamp(w * 1.5 - rnd(i) * 0.5)), burst = Math.sin(t * Math.PI);
    const mix = (x: V3, y: V3): V3 => [lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)];
    const p = mix(A.p, B.p);
    out.push({
      p: [p[0] + (rnd(i + 1) - 0.5) * 1.9 * burst, p[1] + (rnd(i + 2) - 0.4) * 1.5 * burst, p[2] + (rnd(i + 3) - 0.3) * 1.9 * burst],
      h: mix(A.h, B.h), r: lerp(A.r, B.r, t), q: mixQ(A.q, B.q, t), c: mix(A.c, B.c), e: lerp(A.e, B.e, t),
    });
  }
  return out;
}

/**
 * The timeline under the header. The year counter always stays in the centre and the line slides
 * behind it. The line always fills the width of the page and fades out at both sides. Between two
 * years the digits spin and branches grow like the traces of a circuit board.
 */
function createTimeline(nav: HTMLElement, calm: boolean, on: AddEventListenerOptions) {
  const path = (c: string) => nav.querySelector<SVGPathElement>(`.${c}`)!;
  const ahead = path("ahead"), past = path("past"), ticks = path("ticks"), branch = path("branch");
  const wheels = [...nav.querySelector(".clock")!.children] as HTMLElement[], digits = chapters.map((c) => [...String(c.year)].map(Number));
  let half = 0, mid = 0, gap = 1, born = -1, size = 1;
  const measure = () => {
    half = nav.clientWidth / 2; mid = nav.clientHeight / 2; gap = clamp(nav.clientWidth * 0.2, 120, 230);
    size = mid / 42;
    nav.style.setProperty("--gap", `${gap}px`);
  };
  measure(); addEventListener("resize", measure, on);

  return (a: number, b: number, change: number, t: number) => {
    if (born < 0) born = t;
    const k = calm ? Math.round(change) : smooth(change), burst = calm ? 0 : Math.sin(change * Math.PI), at = (a + (b - a) * k) * gap;
    const grown = calm ? 1 : smooth(clamp((t - born) / 1.8));
    const x = (s: number) => half + s - at, xy = (s: number, off: number) => `${x(s).toFixed(1)} ${(mid + off).toFixed(1)}`;
    const wave = (s: number) => burst * 2 * Math.sin(s * 0.05 - t * 9) * Math.exp(-(((s - at) / (gap * 0.8)) ** 2));
    const line = (from: number, to: number) => { let d = ""; for (let s = from; from < to; s = Math.min(to, s + 7)) { d += `${d ? "L" : "M"}${xy(s, wave(s))}`; if (s >= to) break; } return d; };
    const first = at - half * grown, stop = at + half * grown;
    past.setAttribute("d", line(first, at)); ahead.setAttribute("d", line(at, stop));

    let d = "";
    for (let m = Math.ceil((first / gap) * 12); (m * gap) / 12 < stop; m++) if (m % 12 || m < 0 || m / 12 >= chapters.length) d += `M${xy((m * gap) / 12, 10)}v${m % 6 ? 3 : 5}`;
    ticks.setAttribute("d", d);

    // one trace: 45 degrees out, straight along, sometimes one more step, then a round pad
    const trace = (from: number, way: number, side: number, lane: number, run: number, step: number, amount: number) => {
      const long = (lane + step) * Math.SQRT2 + run + (step && 20);
      let left = long * amount, s = from, off = 0, d = `M${xy(s, wave(s))}`;
      if (amount <= 0) return "";
      for (const [dx, dy] of [[lane, lane], [run, 0], [step, step], [step && 20, 0]]) {
        const part = Math.hypot(dx, dy); if (!part || left <= 0) continue;
        const f = Math.min(1, left / part); left -= part; s += dx * f * way; off += dy * f * side; d += `L${xy(s, off)}`;
      }
      return `${d}M${xy(s, off)}a2.2 2.2 0 1 0 ${4.4 * way} 0a2.2 2.2 0 1 0 ${-4.4 * way} 0`;
    };

    d = "";
    if (burst > 0.02) for (let i = 0; i < 6; i++) {
      const id = a * 20 + i, lane = (23 - (i >> 1) * 6) * size; // the outer lanes leave first, so traces never cross
      d += trace((a + 0.12 + (i >> 1) * 0.2 + rnd(id) * 0.1) * gap, 1, i % 2 ? 1 : -1, lane, 14 + rnd(id + 7) * gap * 0.24, rnd(id + 3) > 0.5 && i < 2 ? 5 * size : 0, clamp(burst * 1.35));
    }
    branch.setAttribute("d", d); branch.style.opacity = clamp(burst * 2).toFixed(2);

    nav.style.setProperty("--x", `${at.toFixed(1)}px`);
    nav.style.setProperty("--label", (1 - 0.85 * clamp(burst * 2)).toFixed(2)); // years step back while the branches are out
    wheels.forEach((el, n) => {
      const from = digits[a][n], to = digits[b][n], turns = from === to ? 0 : ((to - from + 10) % 10) + (n === 3 ? 20 : 10);
      el.style.setProperty("--d", ((from + turns * k) % 10).toFixed(3));
    });
  };
}

const rgb = (s: string): V3 => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as V3;
const EDGE = 0.17; // part of a chapter, on each side, used to change scene
const FLOOR = -2.3;
// for upright screens: how tall each scene is, and how far its middle is below the centre
const TALL = [9.3, 8.2, 8.8, 6.4, 7.2, 3.6, 7.2, 7.8, 5.8], LOW = [0, 0, 0, 0, 1, 0, 1.1, 0, 0];

/** Connects the page to the 3D scene. Returns a function that stops it. */
export function startStory(root: HTMLElement): () => void {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stop = new AbortController(), on = { signal: stop.signal };
  const find = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const canvas = find<HTMLCanvasElement>("canvas"), ghost = find(".ghost"), timeline = createTimeline(find(".marks"), calm, on);
  const sections = [...root.querySelectorAll<HTMLElement>("[data-chapter]")], copies = sections.map((s) => s.querySelector<HTMLElement>(".copy")!);
  const words = copies.map((c) => [...c.querySelectorAll<HTMLElement>(".word")]), marks = [...root.querySelectorAll<HTMLElement>(".marks a")];
  const chips = copies.map((c) => [...c.querySelectorAll<HTMLElement>(".chips li")]);
  const seen = words.map((w) => w.map(() => -1)), hidden = copies.map(() => false);
  const colours = chapters.map((c) => rgb(c.background)), last = chapters.length - 1;
  let view: ReturnType<typeof createRenderer> = null;
  try { view = createRenderer(canvas); } catch { view = null; }
  root.classList.add("on");
  if (!view) root.classList.add("flat");

  // on an upright screen each scene gets the space between the timeline and its title
  let room: { y: number; far: number }[] = [];
  const measure = () => {
    const h = canvas.clientHeight || innerHeight, top = find(".marks").getBoundingClientRect().bottom, far = Math.max(12.4, 10.6 / (innerWidth / h));
    room = copies.map((c, n) => {
      const end = (c.firstElementChild as HTMLElement).offsetTop - 4, distance = Math.max(far, (TALL[n] * h) / Math.max(90, end - top));
      return { y: 1 - (2 * ((top + end) / 2 - (LOW[n] * h) / distance)) / h, far: distance };
    });
  };
  measure();

  let pos = -1, frameId = 0, before = 0, shown = -1, begin = -1;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 }, box = { to: 0, at: 0, frame: 0 };

  const target = () => {
    const vh = innerHeight;
    for (let i = last; i >= 0; i--) {
      const r = sections[i].getBoundingClientRect();
      if (r.top <= 0.5 || i === 0) return i + clamp(-r.top / (i === last ? (r.height - vh) / 0.78 : r.height), 0, i === last ? 0.78 : 0.9999);
    }
    return 0;
  };

  function page(u: number, t: number) {
    const i = Math.min(last, Math.floor(u)), q = u - i;
    // which two chapters are on screen, and how far the change has gone
    let a = i, w = 0;
    if (q < EDGE && i > 0) { a = i - 1; w = 0.5 + q / EDGE / 2; } else if (q > 1 - EDGE && i < last) w = (q - 1 + EDGE) / EDGE / 2;
    const b = Math.min(last, a + 1), k = smooth(w), c = colours[a].map((v, n) => Math.round(lerp(v, colours[b][n], k)));
    const near = w > 0.5 ? b : a, dark = lerp(chapters[a].dark ? 1 : 0, chapters[b].dark ? 1 : 0, k);
    root.style.backgroundColor = `rgb(${c})`;
    root.classList.toggle("dark-bar", dark > 0.5);
    copies.forEach((el, n) => {
      const p = u - n, show = n === 0 ? 1 - span(p, 0.74, 0.86) : n === last ? span(p, 0.13, 0.25) : span(p, 0.13, 0.25) * (1 - span(p, 0.76, 0.87));
      if (show <= 0 && hidden[n]) return;
      hidden[n] = show <= 0;
      el.style.opacity = show.toFixed(3);
      el.style.transform = calm ? "" : `translate3d(0,${((1 - show) * (p < 0.5 ? 36 : -36)).toFixed(1)}px,0)`;
      el.classList.toggle("live", show > 0.5);
      if (show > 0) {
        // chips float in from the left and the right, and leave on the other side
        if (!calm) chips[n].forEach((s, m) => {
          const come = n === 0 ? clamp((t * 1000 - begin - 250 - m * 110) / 1000) : clamp((p - 0.2 - m * 0.022) / 0.24), go = n === last ? 0 : clamp((p - 0.7 - m * 0.012) / 0.14);
          const away = (1 - come) ** 3, x = (m % 2 ? 1 : -1) * (away - go * go) * innerWidth * 0.55;
          s.style.transform = `translate3d(${x.toFixed(1)}px,${(Math.sin((away + go * go) * Math.PI) * (m % 3 - 1) * 26).toFixed(1)}px,0)`;
          s.style.opacity = clamp(come * 1.6 - go).toFixed(2);
        });
        // the first chapter is already readable, so it stays bright
        const lit = calm || n === 0 ? 999 : clamp((p - 0.2) / 0.3) * (words[n].length + 6);
        words[n].forEach((s, m) => {
          const v = Math.round(lerp(0.36, 1, clamp((lit - m) / 6)) * 50) / 50;
          if (v !== seen[n][m]) s.style.opacity = String((seen[n][m] = v));
        });
      }
    });
    ghost.style.opacity = (Math.abs(w - 0.5) * 2 * (w === 0 || w === 1 ? 1 : 0.999)).toFixed(3);
    if (near !== shown) {
      shown = near;
      ghost.textContent = String(chapters[near].year);
      marks.forEach((m, n) => (n === near ? m.setAttribute("aria-current", "true") : m.removeAttribute("aria-current")));
    }
    timeline(a, b, w, t);
    return { a, b, w, k, dark };
  }

  function scene(u: number, t: number) {
    const { a, b, w, k, dark } = page(u, t);
    if (!view) return;
    const extra = { box: box.at, frame: box.frame }, qa = clamp(u - a), qb = clamp(u - b);
    let list = w < 1 ? scenes[a].blocks(calm ? 0.68 : qa, t, extra) : [];
    if (w > 0) { const next = scenes[b].blocks(calm ? 0.68 : qb, t, extra); list = w < 1 ? morph(list, next, calm ? Math.round(w) : w) : next; }
    if (mouse.x || mouse.y) {
      const g = mulQ(turn("y", mouse.x * 0.16), turn("x", mouse.y * 0.1));
      list = list.map((v) => ({ ...v, p: rotate(g, v.p), q: mulQ(g, v.q) }));
    }
    const aspect = innerWidth / innerHeight, wide = aspect > 1.05, side = (n: number) => (n % 2 ? -1 : 1);
    canvas.style.filter = a <= 2 && b >= 2 && !calm ? (() => { const f = (1 - span(u - 2, 0.16, 0.5)) * span(u - 2, -0.02, 0.1) * 7; return f > 0.2 ? `blur(${f.toFixed(1)}px)` : ""; })() : "";
    root.classList.add("drawn");
    view.draw(list, {
      dark, floorY: FLOOR,
      shiftX: wide ? lerp(side(a), side(b), k) * lerp(0.45, 0.43, clamp((aspect - 1.2) / 0.8)) : 0,
      shiftY: wide ? -0.09 : lerp(room[a].y, room[b].y, k), distance: wide ? Math.max(12.4, 20.6 / aspect) : lerp(room[a].far, room[b].far, k),
    });
  }

  let slow = 0, frames = 0, rest = false;
  function loop(ms: number) {
    frameId = requestAnimationFrame(loop);
    const gap = ms - before, dt = Math.min(0.05, (ms - before) / 1000 || 0.016); before = ms;
    const to = target(), ease = 1 - Math.exp(-dt * 9), old = pos;
    pos = pos < 0 || calm ? to : Math.abs(to - pos) < 0.0002 ? to : pos + (to - pos) * ease;
    mouse.x += (mouse.tx - mouse.x) * ease * 0.6; mouse.y += (mouse.ty - mouse.y) * ease * 0.6;
    box.at += (box.to - box.at) * ease * 0.7; box.frame += (box.at - box.frame) * ease * 0.32;
    if (begin < 0) begin = ms;
    const moving = old !== pos || Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) > 0.002 || Math.abs(box.to - box.frame) > 0.002;
    if (moving || shown < 0) {
      scene(pos, ms / 1000);
      // after 24 moving frames, check the speed: under about 42 frames a second, draw fewer pixels
      if (gap < 1000) { slow += gap; frames++; }
      if (frames === 24) { if (slow / frames > 24) view?.easier(); slow = frames = 0; }
    } else if (!calm && scenes[Math.round(clamp(pos, 0, last))].live) {
      // nobody is scrolling: half the frames are enough for the slow idle movement
      if ((rest = !rest)) scene(pos, ms / 1000);
    } else if (ms - begin < 2200) scene(pos, ms / 1000); // the timeline is still drawing itself
  }

  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && !calm) { mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1; } }, on);
  addEventListener("resize", () => { measure(); pos = -1; }, on);
  find("[data-turn]").addEventListener("click", () => { box.to += 1.1 + Math.random() * 1.6; }, on);
  marks.forEach((m, n) => m.addEventListener("click", (e) => { e.preventDefault(); go(n); }, on));
  find("[data-top]").addEventListener("click", (e) => { e.preventDefault(); go(0); }, on);
  root.addEventListener("focusin", (e) => { const n = copies.findIndex((c) => c.contains(e.target as Node)); if (n >= 0 && !copies[n].classList.contains("live")) go(n); }, on);
  function go(n: number) {
    const s = sections[n];
    scrollTo({ top: n === 0 ? 0 : s.offsetTop + (n === last ? s.offsetHeight - innerHeight : s.offsetHeight * 0.64), behavior: calm ? "instant" : "smooth" });
  }
  frameId = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(frameId); stop.abort(); root.classList.remove("on", "flat", "drawn"); };
}
