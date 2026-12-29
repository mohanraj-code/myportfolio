import { clamp, lerp, mulQ, rnd, rotate, smooth, span, turn, type Q, type V3 } from "./math";

/** One rounded block. Everything on the page is made of these. */
export interface Block {
  p: V3; // centre
  h: V3; // half size
  r: number; // corner radius; r equal to h makes a ball
  q: Q; // rotation
  c: V3; // colour, linear
  e: number; // glow, 0..1
}
export interface Scene {
  /** q: progress through the chapter, 0..1. t: seconds. */
  blocks: (q: number, t: number, extra: Extra) => Block[];
  /** True if the scene keeps moving when nobody scrolls. */
  live?: boolean;
}
export interface Extra {
  /** How far the visitor has turned the relay box, and how far the search frame has followed. */
  box: number;
  frame: number;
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

// 2018: a camera lens. The iris opens and the picture inside is made of pixels.
const lens: Scene = {
  blocks: (q) => {
    const out: Block[] = [];
    const ring = (n: number, R: number, z: number, h: V3, c: V3, r = 0.03) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        out.push(block([Math.cos(a) * R, Math.sin(a) * R, z], [h[0], (Math.PI * R * h[1]) / n, h[2]], c, { q: turn("z", a), r }));
      }
    };
    ring(44, 2.02, -0.1, [0.15, 1.12, 0.62], C.body);
    ring(66, 2.2, 0.0, [0.045, 0.62, 0.26], C.metal, 0.02);
    ring(40, 1.76, 0.42, [0.1, 1.12, 0.16], C.black);
    ring(36, 1.58, 0.24, [0.07, 1.12, 0.12], C.metal, 0.02);
    out.push(block([0, 2.05, 0.56], [0.07, 0.07, 0.07], C.red, { r: 0.07, e: 0.8 }));
    const open = lerp(0.28, 0.98, span(q, 0.12, 0.72));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + open * 0.9;
      out.push(block([Math.cos(a) * (open + 0.56), Math.sin(a) * (open + 0.56), 0.02 + i * 0.006], [0.58, 0.66, 0.012], C.body, { q: turn("z", a + 0.42), r: 0.012 }));
    }
    let n = 0;
    for (let y = -3; y <= 3; y++)
      for (let x = -3; x <= 3; x++) {
        if (x * x + y * y > 12) continue;
        const c = C[RELAYS[(n * 5) % 12]];
        out.push(block([x * 0.36, y * 0.36, -0.55 + 0.14 * Math.sin(q * 6 + n)], [0.155, 0.155, 0.1], c, { e: 0.5 }));
        n++;
      }
    return place(out, lerp(-0.95, -0.12, smooth(clamp(q * 1.2))), lerp(0.3, 0.06, q));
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

// 2020: a real QR code for https://itsmohanraj.com. It starts small and far away.
const QR = [
  "1111111001001011001111111", "1000001000111101001000001", "1011101011101001101011101", "1011101001110011101011101",
  "1011101000100111001011101", "1000001001000001001000001", "1111111010101010101111111", "0000000011101100100000000",
  "1110111110110111111000100", "0011000100110000101000001", "1000101011000100011110111", "1101010110010101010110010",
  "1101001000001100111001011", "0100100010011100101001001", "1011101110111110101100111", "0100100011001111001010010",
  "1111101011110101111111000", "0000000010010001100011010", "1111111011100101101011011", "1000001011010110101000110",
  "1011101011001100111111011", "1011101001111000100111100", "1011101010011001000010001", "1000001010101111101011010",
  "1111111010111011111100011",
];
const code: Scene = {
  blocks: (q) => {
    const s = 0.166, near = span(q, 0.1, 0.62);
    const out: Block[] = [block([0, 0, -0.08], [2.42, 2.42, 0.06], C.white, { r: 0.06 })];
    QR.forEach((row, y) => [...row].forEach((v, x) => {
      if (v === "1") out.push(block([(x - 12) * s, (12 - y) * s, 0.03], [s * 0.505, s * 0.505, 0.06], C.black, { r: 0.008 }));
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
  live: true,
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
  live: true,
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
  live: true,
};

export const scenes: Scene[] = [lens, steps, code, relayBox, robot, letters, tools, stack, one];
