import { clamp, lerp, mulQ, rnd, rotate, smooth, span, turn, type Q, type V3 } from "./math";

/** One rounded block. Everything on the page is made of these. */
export interface Block {
  p: V3; // centre
  h: V3; // half size
  r: number; // corner radius; r equal to h makes a ball
  q: Q; // rotation
  c: V3; // colour, linear
  e: number; // glow, 0..1; 2 is a pencil line
}
export interface Scene {
  /** q: progress through the chapter, 0..1. t: seconds. */
  blocks: (q: number, t: number, extra: Extra) => Block[];
}
export interface Extra {
  /** How far the visitor has turned the relay box, and how far the search frame has followed. */
  box: number;
  frame: number;
  /** How much of the pencil drawing is finished, 0..1. */
  drawn: number;
}

const NONE: Q = [0, 0, 0, 1];
const hex = (s: string): V3 =>
  [1, 3, 5].map((i) => Math.pow(parseInt(s.slice(i, i + 2), 16) / 255, 2.2)) as V3;
const C = {
  red: hex("#ee4b33"), yellow: hex("#ffab00"), blue: hex("#2378e6"), green: hex("#2fae62"), white: hex("#f4f4f2"),
  black: hex("#0d0d10"), body: hex("#26282e"), metal: hex("#8d9198"), light: hex("#d9dadf"), sand: hex("#dcc7a4"),
  pink: hex("#ff2f7d"), purple: hex("#7a45e0"), orange: hex("#f58a1f"), card: hex("#c98d4e"), tape: hex("#e8c691"), cyan: hex("#3cc8ff"),
};
const RELAYS: (keyof typeof C)[] = ["red", "yellow", "blue", "white", "green", "red", "yellow", "white", "blue", "green", "yellow", "red"];

const block = (p: V3, h: V3, c: V3, o: Partial<Block> = {}): Block => ({ p, h, c, r: 0.04, q: NONE, e: 0, ...o });
/** Turn, scale and move a whole group. */
const place = (list: Block[], yaw: number, pitch: number, scale = 1, at: V3 = [0, 0, 0]): Block[] => {
  const g = mulQ(turn("x", pitch), turn("y", yaw));
  return list.map((b) => {
    const p = rotate(g, b.p);
    return {
      ...b, q: mulQ(g, b.q), r: b.r * scale,
      p: [p[0] * scale + at[0], p[1] * scale + at[1], p[2] * scale + at[2]],
      h: [b.h[0] * scale, b.h[1] * scale, b.h[2] * scale],
    };
  });
};

/** A rotation that points the x axis along d. */
const along = (d: V3): Q => {
  const l = Math.hypot(...d) || 1, w = 1 + d[0] / l;
  if (w < 1e-4) return [0, 1, 0, 0];
  const n = Math.hypot(w, d[1] / l, d[2] / l);
  return [0, -d[2] / l / n, d[1] / l / n, w / n];
};

// 2018: a pencil drawing of a camera lens. The iris opens and the picture inside is made of pixels.
const LEAD: V3 = [0.3, 0.3, 0.315];
const lens: Scene = {
  blocks: (q, _t, { drawn }) => {
    const out: Block[] = [], yaw = lerp(-0.95, -0.12, smooth(clamp(q * 1.2))), pitch = lerp(0.3, 0.06, q);
    const front = 0.5, back = -0.75, view = mulQ(turn("x", pitch), turn("y", yaw));
    // when: the moment, 0..1, at which this stroke is drawn
    const stroke = (a: V3, b: V3, w: number, when: number) => {
      const on = clamp((drawn * 1.15 - when) * 9);
      if (on <= 0 || w < 0.0015) return;
      const d: V3 = [(b[0] - a[0]) * on, (b[1] - a[1]) * on, (b[2] - a[2]) * on];
      out.push(block([a[0] + d[0] / 2, a[1] + d[1] / 2, a[2] + d[2] / 2], [Math.hypot(...d) / 2 + 0.006, w * 0.86, w * 0.86], LEAD, { q: along(d), r: w, e: 2 }));
    };
    // a loose circle: the radius wanders a little and the pressure changes, as with a hand
    const circle = (R: number, z: number, n: number, w: number, seed: number, when: number, shown: (a: number) => number = () => 1) => {
      const at = (i: number): V3 => {
        const a = (i / n) * Math.PI * 2 + seed, k = R * (1 + 0.007 * Math.sin(a * 2 + seed * 5) + 0.004 * Math.sin(a * 5 + seed));
        return [Math.cos(a) * k + 0.012 * Math.sin(seed * 9), Math.sin(a) * k + 0.012 * Math.cos(seed * 7), z];
      };
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + seed;
        stroke(at(i), at(i + 1), w * (0.72 + 0.4 * Math.sin(a * 1.5 + seed * 3) ** 2) * shown(a), when + (i / n) * 0.3);
      }
    };
    // the side of the barrel is drawn only where it faces the visitor
    const facing = (a: number) => rotate(view, [Math.cos(a), Math.sin(a), 0])[2], side = (a: number) => span(facing(a), 0, 0.1);
    circle(2.1, front, 60, 0.017, 0.4, 0); circle(2.12, front, 52, 0.009, 2.3, 0.12);
    circle(1.74, front, 52, 0.014, 1.2, 0.18); circle(1.71, front, 44, 0.007, 4.1, 0.26);
    circle(2.1, back, 60, 0.015, 3.2, 0.34, side);
    const zero = Math.atan2(-rotate(view, [1, 0, 0])[2], rotate(view, [0, 1, 0])[2]);
    for (const a of [zero, zero + Math.PI]) stroke([Math.cos(a) * 2.1, Math.sin(a) * 2.1, front], [Math.cos(a) * 2.1, Math.sin(a) * 2.1, back], 0.015, 0.5);
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * Math.PI * 2 + rnd(i) * 0.03, x = Math.cos(a) * 2.1, y = Math.sin(a) * 2.1;
      stroke([x, y, front - 0.12 - rnd(i + 9) * 0.1], [x, y, front - 0.55 - rnd(i + 5) * 0.5], (0.005 + 0.007 * rnd(i + 3)) * side(a), 0.55 + (i / 84) * 0.25);
    }
    // shading on the lower part of the rim
    for (let i = 0; i < 34; i++) {
      const a = -2.5 + i * 0.062, r = 1.77 + rnd(i + 20) * 0.05, R = 2.06 - rnd(i + 30) * 0.08;
      stroke([Math.cos(a) * r, Math.sin(a) * r, front], [Math.cos(a + 0.09) * R, Math.sin(a + 0.09) * R, front], 0.007, 0.6 + i * 0.006);
    }
    // the iris: seven straight blades around the opening
    const open = lerp(0.33, 1.3, span(q, 0.12, 0.72)), hole = 0.1;
    circle(1.5, hole, 44, 0.01, 5.5, 0.4);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + open * 0.8, b = a + (Math.PI * 2) / 7, p: V3 = [Math.cos(a) * open, Math.sin(a) * open, hole];
      const dx = Math.cos(b) * open - p[0], dy = Math.sin(b) * open - p[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, m = p[0] * ux + p[1] * uy;
      const far = -m + Math.sqrt(Math.max(0, m * m - open * open + 2.25)); // where the blade meets the iris circle
      stroke(p, [p[0] + ux * far, p[1] + uy * far, hole], 0.012, 0.6 + i * 0.03);
    }
    // two short lines for the light on the glass
    for (const [R, w] of [[1.6, 0.011], [1.54, 0.007]]) for (let i = 0; i < 9; i++) {
      const a = 2.0 + i * 0.07;
      stroke([Math.cos(a) * R, Math.sin(a) * R, front - 0.1], [Math.cos(a + 0.075) * R, Math.sin(a + 0.075) * R, front - 0.1], w * Math.sin(((i + 0.7) / 9.4) * Math.PI), 0.85);
    }
    // the picture, in coloured pencil: each pixel appears when the iris has opened wide enough
    let n = 0;
    for (let y = -3; y <= 3; y++)
      for (let x = -3; x <= 3; x++) {
        if (x * x + y * y > 12) continue;
        const k = 0.15 * span(open * 0.93 - Math.hypot(x, y) * 0.32, 0, 0.16) * span(drawn, 0.7, 1), c = C[RELAYS[(n++ * 5) % 12]];
        if (k > 0.004) out.push(block([x * 0.33, y * 0.33, hole - 0.05], [k, k, 0.012], [c[0] * 0.75, c[1] * 0.75, c[2] * 0.75], { q: turn("z", (rnd(n) - 0.5) * 0.12), r: 0.012, e: 2 }));
      }
    return place(out, yaw, pitch);
  },
};

// 2019: one picture pulled apart into its steps: photo, grey, mask, result.
const W = 13, H = 11;
const pixel = (x: number, y: number) => {
  const a = 0.3, px = x - (W - 1) / 2, py = y - (H - 1) / 2;
  const u = px * Math.cos(a) + py * Math.sin(a), v = -px * Math.sin(a) + py * Math.cos(a);
  if (Math.abs(u) > 4.4 || Math.abs(v) > 3.2) return null;
  const col = Math.round(u / 2), row = Math.round(v / 2);
  const hit = Math.abs(col) < 2 && Math.abs(row) < 2 && Math.hypot(u - col * 2, v - row * 2) < 0.75;
  return hit ? C[RELAYS[(row + 1) * 3 + col + 1]] : C.body;
};
const steps: Scene = {
  blocks: (q) => {
    const out: Block[] = [], gap = lerp(0.1, 1.15, span(q, 0.08, 0.6)), s = 0.3;
    for (let k = 0; k < 4; k++)
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          const v = pixel(x, y);
          if (k === 3 && (!v || v === C.body)) continue;
          if (k === 2 && !v) continue;
          const c = v ?? C.sand, g = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
          const colour: V3 = k === 0 ? c : k === 1 ? [g, g, g] : k === 2 ? C.black : c;
          out.push(block([(x - (W - 1) / 2) * s + (k - 1.5) * gap * 0.25, (y - (H - 1) / 2) * s, (k - 1.5) * gap], [s * 0.46, s * 0.46, k === 3 ? 0.13 : 0.05], colour, { r: 0.03 }));
        }
    return place(out, lerp(-0.35, -0.82, span(q, 0, 0.7)), lerp(0.1, 0.32, span(q, 0, 0.7)), 0.92);
  },
};

// 2020: a real QR code for https://linkedin.com/in/mohanraj-parthasarathy. It starts small and far away.
const QR = [
  "11111110100111000010001111111", "10000010111010100110101000001", "10111010001111101111101011101", "10111010001001101101001011101",
  "10111010111100100010001011101", "10000010100100001110101000001", "11111110101010101010101111111", "00000000101110000011100000000",
  "11100110111000011000111110011", "10011100111000011101001100011", "01101010100101111101001001101", "10101100010000100010110011000",
  "01111010010110010000101100001", "11010101100010111101101100011", "00101011011010110001001100001", "00001001000110101011100110000",
  "00101011001010001000101100001", "00110000010000010101101100111", "11111011010101111111010011001", "00010001111000110001010010000",
  "11011111011000001001111111010", "00000000100110111000100011101", "11111110010110110110101010001", "10000010101000000011100010001",
  "10111010000010011001111111000", "10111010011110011100110011101", "10111010110111111000010010011", "10000010110010110000111001000",
  "11111110101100010001110001001",
];
const code: Scene = {
  blocks: (q) => {
    const s = 3.9 / QR.length, mid = (QR.length - 1) / 2, near = span(q, 0.1, 0.52);
    const out: Block[] = [block([0, 0, -0.08], [2.42, 2.42, 0.06], C.white, { r: 0.06 })];
    QR.forEach((row, y) => [...row].forEach((v, x) => {
      if (v === "1") out.push(block([(x - mid) * s, (mid - y) * s, 0.03], [s * 0.505, s * 0.505, 0.06], C.black, { r: 0.008 }));
    }));
    return place(out, lerp(1.15, 0, near), lerp(-0.35, 0, near), lerp(0.3, 0.88, near), [0, lerp(0.5, 0, near), 0]);
  },
};

// 2021: a relay box at any angle. A frame finds it, then the relays drop in.
const relayBox: Scene = {
  blocks: (q, _t, { box, frame }) => {
    const base = turn("z", lerp(0.9, 0.36, span(q, 0, 0.3)) + box), out: Block[] = [];
    const add = (list: Block[], g: Q) => list.forEach((b) => out.push({ ...b, p: rotate(g, b.p), q: mulQ(g, b.q) }));
    const parts: Block[] = [
      block([0, 0, -0.1], [2.05, 1.6, 0.16], C.body, { r: 0.12 }),
      block([0, 1.52, 0.16], [2.05, 0.09, 0.26], C.body), block([0, -1.52, 0.16], [2.05, 0.09, 0.26], C.body),
      block([1.97, 0, 0.16], [0.09, 1.6, 0.26], C.body), block([-1.97, 0, 0.16], [0.09, 1.6, 0.26], C.body),
      block([2.16, 0.6, 0.05], [0.14, 0.24, 0.12], C.body), block([-2.16, 0.6, 0.05], [0.14, 0.24, 0.12], C.body),
      block([-1.62, 1.2, 0.1], [0.07, 0.07, 0.07], C.white, { r: 0.07, e: 0.4 }),
    ];
    for (let i = 0; i < 12; i++) {
      const x = -1.35 + (i % 4) * 0.9, y = 0.86 - Math.floor(i / 4) * 0.92;
      const d = span(q, 0.3 + i * 0.012, 0.45 + i * 0.012), z = lerp(3.4 + rnd(i) * 1.2, 0.36, d), tilt = turn("x", (1 - d) * (rnd(i + 9) - 0.5) * 3);
      parts.push(block([x, y, 0.07], [0.37, 0.36, 0.04], C.black, { r: 0.03 }));
      parts.push(block([x, y, z], [0.33, 0.32, 0.25], C[RELAYS[i]], { r: 0.06, q: tilt }));
      parts.push(block([x, y, z + 0.255], [0.23, 0.22, 0.015], C[RELAYS[i]], { r: 0.012, q: tilt }));
      for (const k of [-1, 1]) parts.push(block([x + k * 0.16, y, z - 0.3], [0.03, 0.09, 0.1], C.metal, { r: 0.01 }));
    }
    add(parts, base);
    const find = span(q, 0.1, 0.34), k = lerp(1.5, 1.14, find), off = turn("z", (1 - find) * -1.3 + frame - box);
    const bar = (p: V3, h: V3) => block(p, h, C.pink, { r: 0.02, e: 0.9 });
    add([
      bar([0, 1.6 * k, 0.45], [2.05 * k + 0.02, 0.022, 0.022]), bar([0, -1.6 * k, 0.45], [2.05 * k + 0.02, 0.022, 0.022]),
      bar([2.05 * k, 0, 0.45], [0.022, 1.6 * k, 0.022]), bar([-2.05 * k, 0, 0.45], [0.022, 1.6 * k, 0.022]),
    ], mulQ(base, off));
    return place(out, 0.18, -0.82, 0.8);
  },
};

// 2022: a robot that finds boxes of different heights from 3D points.
const robot: Scene = {
  blocks: (q) => {
    const out: Block[] = [], floor = -1.95, S: V3 = [-1.35, -0.95, 0], L1 = 1.75, L2 = 1.75;
    const boxes: [number, number, number, number, number][] = [[1.05, 0.2, 0.42, 0.42, 0.44], [2.0, -0.1, 0.4, 0.68, 0.42], [1.55, -1.15, 0.5, 0.3, 0.4], [0.75, 1.2, 0.36, 0.24, 0.36]];
    const grab = span(q, 0.28, 0.42), lift = span(q, 0.44, 0.58), carry = span(q, 0.56, 0.78), drop = span(q, 0.76, 0.88);
    const topA = floor + boxes[0][3] * 2, topB = floor + boxes[1][3] * 2;
    const tx = lerp(lerp(0.35, boxes[0][0], grab), boxes[1][0], carry);
    const tz = lerp(lerp(0.9, boxes[0][1], grab), boxes[1][1], carry);
    const rest = topB + boxes[0][3] * 2;
    const ty = lerp(lerp(lerp(0.9, topA, grab), rest + 0.55, lift), rest, drop);
    // arm: turn towards the target, then bend the two links to reach it
    const wrist: V3 = [tx - S[0], ty + 0.42 - S[1], tz - S[2]];
    const yaw = Math.atan2(-wrist[2], wrist[0]), reach = Math.hypot(wrist[0], wrist[2]);
    const d = Math.min(Math.hypot(reach, wrist[1]), L1 + L2 - 0.01);
    const a1 = Math.atan2(wrist[1], reach) + Math.acos(clamp((d * d + L1 * L1 - L2 * L2) / (2 * d * L1), -1, 1));
    const e: V3 = [Math.cos(a1) * L1, Math.sin(a1) * L1, 0], a2 = Math.atan2(wrist[1] - e[1], reach - e[0]);
    const Y = turn("y", yaw), at = (v: V3): V3 => { const p = rotate(Y, v); return [p[0] + S[0], p[1] + S[1], p[2] + S[2]]; };
    const ball = (p: V3, r: number, c: V3) => block(p, [r, r, r], c, { r });
    out.push(block([S[0], floor + 0.1, 0], [0.62, 0.1, 0.62], C.body, { r: 0.09 }), block([S[0], floor + 0.52, 0], [0.34, 0.42, 0.34], C.light, { r: 0.2, q: Y }));
    out.push(ball(S, 0.38, C.body), ball(at(e), 0.31, C.body), ball(at([reach, wrist[1], 0]), 0.21, C.body));
    out.push(block(at([e[0] / 2, e[1] / 2, 0]), [L1 / 2, 0.2, 0.2], C.yellow, { r: 0.19, q: mulQ(Y, turn("z", a1)) }));
    out.push(block(at([(e[0] + reach) / 2, (e[1] + wrist[1]) / 2, 0]), [L2 / 2, 0.15, 0.15], C.yellow, { r: 0.14, q: mulQ(Y, turn("z", a2)) }));
    out.push(block([tx, ty + 0.2, tz], [0.07, 0.16, 0.07], C.metal, { r: 0.03 }), block([tx, ty + 0.04, tz], [0.32, 0.04, 0.26], C.body, { r: 0.03 }));
    boxes.forEach(([x, z, hx, hy, hz], i) => {
      const held = i === 0 && grab === 1, p: V3 = held ? [tx, ty - hy, tz] : [x, floor + hy, z];
      out.push(block(p, [hx, hy, hz], C.card, { r: 0.03 }), block([p[0], p[1] + 0.004, p[2]], [0.07, hy, hz + 0.004], C.tape, { r: 0.01 }));
      // the 3D points on top of each box
      for (let k = 0; k < 49; k++) {
        const u = (k % 7) / 3 - 1, v = Math.floor(k / 7) / 3 - 1, on = span(q, 0.04 + k * 0.002, 0.14 + k * 0.002);
        out.push(block([p[0] + u * hx * 0.9, p[1] + hy + lerp(1.6, 0.03, on), p[2] + v * hz * 0.9], [0.02 * on, 0.02 * on, 0.02 * on], C.cyan, { r: 0.02 * on, e: 1 }));
      }
    });
    return place(out, lerp(-0.62, -0.3, q), 0.2, 0.88, [-0.2, 0, 0]);
  },
};

// 2023: the same blocks spell C#, then Java.
const FONT: Record<string, string[]> = {
  "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"], "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "J": ["00111", "00010", "00010", "00010", "00010", "10010", "01100"], "a": ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  "v": ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
};
const word = (s: string, cell: number, split: number) => {
  const pts: V3[] = [], w = s.length * 6 - 1;
  [...s].forEach((ch, i) => FONT[ch].forEach((row, y) => [...row].forEach((v, x) => {
    if (v === "1") for (let k = 0; k < split * split; k++)
      pts.push([(i * 6 + x - (w - 1) / 2 + ((k % split) + 0.5) / split - 0.5) * cell, (3 - y - ((Math.floor(k / split) + 0.5) / split - 0.5)) * cell, 0]);
  })));
  return { pts, h: (cell / split) * 0.47 };
};
const cs = word("C#", 0.42, 3), java = word("Java", 0.196, 2);
const letters: Scene = {
  blocks: (q) => {
    const n = Math.max(cs.pts.length, java.pts.length), out: Block[] = [];
    for (let i = 0; i < n; i++) {
      const a = cs.pts[Math.floor((i / n) * cs.pts.length)], b = java.pts[Math.floor((i / n) * java.pts.length)];
      const d = rnd(i) * 0.14, t = span(q, 0.26 + d, 0.42 + d), out3 = Math.sin(t * Math.PI), h = lerp(cs.h, java.h, t);
      out.push(block([lerp(a[0], b[0], t) + (rnd(i + 3) - 0.5) * out3 * 1.4, lerp(a[1], b[1], t) + (rnd(i + 5) - 0.5) * out3 * 1.4, (rnd(i + 7) - 0.3) * out3 * 2.2],
        [h, h, lerp(0.26, 0.22, t)], [0, 1, 2].map((k) => lerp(C.purple[k], C.orange[k], t)) as V3, { r: 0.02, q: turn("y", out3 * 2 * (rnd(i) - 0.5)) }));
    }
    return place(out, lerp(-0.6, 0.42, q), lerp(0.24, 0.1, q));
  },
};

// 2024: many tools, one chosen.
const tools: Scene = {
  blocks: (q, t) => {
    const out: Block[] = [], pick = span(q, 0.2, 0.62);
    for (let z = 0; z < 11; z++)
      for (let x = 0; x < 13; x++) {
        const i = z * 13 + x, me = x === 7 && z === 6, kind = i % 3;
        const wave = 0.16 * Math.sin(x * 0.7 + z * 0.5 + q * 5), h = me ? 0.2 : 0.14 + rnd(i) * 0.26;
        const p: V3 = [(x - 6) * 0.42, (me ? lerp(0, 1.5, pick) : lerp(wave, -0.28, pick)) + h - 0.7, (z - 5) * 0.42];
        out.push(block(p, me ? [0.2, 0.2, 0.2] : [0.165, h, 0.165], me ? C.yellow : C.light, {
          r: me ? 0.05 : kind === 0 ? 0.16 : kind === 1 ? 0.03 : 0.08, q: me ? mulQ(turn("y", pick * 2.4 + t * 0.25 * pick), turn("x", pick * 0.6)) : NONE, e: me ? 0.12 * pick : 0,
        }));
      }
    return place(out, lerp(0.3, 0.78, q), 0.5, 0.76, [0, 0.1, 0]);
  },
};

// 2025: front end, back end and database, with data moving between them.
const stack: Scene = {
  blocks: (q, t) => {
    const out: Block[] = [], join = span(q, 0.05, 0.6), g = lerp(2.3, 1.42, join);
    const y = [g, 0, -g];
    out.push(block([0, y[0], 0], [1.85, 0.07, 1.2], C.white, { r: 0.07 }), block([0, y[0] + 0.09, -1.0], [1.8, 0.04, 0.15], C.light, { r: 0.03 }));
    ["red", "yellow", "green"].forEach((c, i) => out.push(block([-1.6 + i * 0.2, y[0] + 0.15, -1.0], [0.06, 0.04, 0.06], C[c as "red"], { r: 0.04 })));
    out.push(block([-0.75, y[0] + 0.12, -0.45], [0.9, 0.05, 0.13], C.body, { r: 0.04 }), block([-1.0, y[0] + 0.12, -0.12], [0.65, 0.04, 0.06], C.light, { r: 0.03 }));
    for (let i = 0; i < 3; i++) out.push(block([-1.15 + i * 1.15, y[0] + 0.13, 0.6], [0.48, 0.06, 0.38], C[(["blue", "green", "orange"] as const)[i]], { r: 0.05 }));
    out.push(block([0, y[1], 0], [1.7, 0.08, 1.1], hex("#1d5e3f"), { r: 0.07 }), block([0, y[1] + 0.18, 0], [0.46, 0.12, 0.46], C.black, { r: 0.04 }), block([0, y[1] + 0.31, 0], [0.2, 0.012, 0.2], C.green, { r: 0.01, e: 0.7 }));
    for (let i = 0; i < 14; i++) {
      const a = i % 7, side = i < 7 ? -1 : 1;
      out.push(block([-1.35 + a * 0.45, y[1] + 0.13, side * 0.82], [0.13, 0.07, 0.1], i % 3 ? C.body : C.metal, { r: 0.02 }));
    }
    for (let i = 0; i < 3; i++) {
      out.push(block([0, y[2] + 0.3 - i * 0.34, 0], [1.05, 0.14, 0.8], C.blue, { r: 0.14 }));
      out.push(block([0.72, y[2] + 0.3 - i * 0.34, 0.8], [0.05, 0.03, 0.02], C.cyan, { r: 0.02, e: 1 }));
    }
    for (let i = 0; i < 40; i++) {
      const lane = i % 4, s = lane % 2 ? 1 : -1, k = (rnd(i) + t * 0.16 * (0.6 + rnd(i + 2) * 0.6)) % 1, f = s > 0 ? k : 1 - k, r = 0.035 * join * Math.sin(k * Math.PI);
      out.push(block([(lane < 2 ? -1 : 1) * 0.8 + s * 0.09, lerp(-g + 0.45, g - 0.08, f), (lane % 2 ? 0.45 : -0.45)], [r, r * 2.2, r], s > 0 ? C.cyan : C.yellow, { r, e: 1 }));
    }
    return place(out, lerp(0.25, 0.7, q), lerp(0.62, 0.4, q), 0.84);
  },
};

// 2026: one relay.
const one: Scene = {
  blocks: (q, t) => {
    const out: Block[] = [
      block([0, 0.2, 0], [0.85, 0.72, 0.62], C.yellow, { r: 0.12 }), block([0, 0.93, 0], [0.6, 0.02, 0.4], C.yellow, { r: 0.018 }),
      block([0, -0.6, 0], [0.9, 0.12, 0.67], C.body, { r: 0.05 }),
    ];
    for (const [x, z, w] of [[-0.55, 0, 1], [0.55, 0, 1], [0, 0.32, 0], [0, -0.32, 0]]) out.push(block([x, -0.92, z], w ? [0.05, 0.22, 0.17] : [0.17, 0.22, 0.05], C.metal, { r: 0.02 }));
    return place(out, lerp(-1.2, 0.55, smooth(q)) + Math.sin(t * 0.5) * 0.08, 0.26, 1.12, [0, 0.05 + Math.sin(t * 0.9) * 0.05, 0]);
  },
};

export const scenes: Scene[] = [lens, steps, code, relayBox, robot, letters, tools, stack, one];
