// Fig: the recording bench. node build.mjs [--light]
// World units: 1 unit = 2.5 mm. Table frame of the recording guide: +x away from the
// person, +y to their left, z up, origin at the centre cross of the taped rectangle.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const KIT = "/home/mohamed/.claude/skills/anatomy";
const k = await import(`${KIT}/kit/iso-kit.mjs`);
const G = await import(`${KIT}/kit/lathe.mjs`);
const { kitScript } = await import(`${KIT}/scripts/inline-kit.mjs`);

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const U = 0.4;                                    // units per mm
const cm = (v) => v*10*U;

// ---- the measured setup ----------------------------------------------------------
const RECT = { x: -cm(15), y: -cm(20), w: cm(30), d: cm(40) };          // 30 cm deep x 40 cm wide
const TAPE = cm(1.9);                                                   // masking tape width
const SCALE = 0.906, MARGIN = 73*U;                                     // printed board: 90.6 %, 73 mm margin
const SQ = 30*SCALE*U, BOARD_W = 5*SQ, BOARD_H = 7*SQ;
const PAGE = { x: RECT.x + RECT.w, y: -105*U, w: 297*U, d: 210*U, r: 0.6 };   // A4 portrait, bottom edge on the far tape line
const CARD = { ...k.insetPlan(PAGE, -2), r: 1.5 };
const BOARD = { x: PAGE.x + MARGIN, y: -BOARD_W/2, w: BOARD_H, d: BOARD_W }; // squares centred left-right
const BOWL_R = cm(9), BOWL_H = cm(6);
const FRUIT = {                                                           // radius, height (cm)
  persimmon: { r: cm(3.6), h: cm(5.2) },
  pear: { r: cm(4.3), h: cm(8.0) },
  mandarin: { r: cm(3.0), h: cm(4.4) },
};
const NAMES = ["persimmon", "pear", "mandarin"];
// Layouts from the recording guide (cm, table frame): target, bowl, persimmon, pear, mandarin.
const CLIPS = [
  ["train_01", "mandarin", [2, -3], [7, 14], [-8, 11], [-10, -15]],
  ["train_02", "pear", [-5, 5], [9, -13], [-4, -14], [9, 15]],
  ["train_03", "persimmon", [-5, 10], [-8, -15], [9, -14], [9, 0]],
  ["train_04", "persimmon", [5, 5], [-10, 15], [-6, -12], [8, -13]],
  ["train_05", "mandarin", [6, 11], [-9, 2], [9, -14], [-7, -11]],
  ["train_06", "pear", [-6, 11], [8, -15], [9, 3], [-9, -12]],
].map(([name, target, bowl, ...fruits]) => ({ name, target, bowl: bowl.map(cm), fruits: fruits.map((f) => f.map(cm)) }));
const TOP = { x: RECT.x - cm(22), y: -cm(34), w: cm(22) + RECT.w + PAGE.w + cm(5), d: cm(68), r: 5 };   // the table top
const TOP_H = cm(3);
const TRIPOD = [RECT.x - cm(13), -cm(27)];                                 // behind the right shoulder
const PHONE_Z = cm(38), HUB_Z = cm(9);
const AIM = [0, 0, 0];

const P = k.fitProjection(
  [...k.boxCorners(TOP, -TOP_H - 6, 0), [TRIPOD[0], TRIPOD[1], PHONE_Z + 30], [TOP.x + TOP.w, 0, 12]],
  760, 470, { pad: 26, azimuth: 148, elevation: 30 });
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const UP = (o) => G.frameOf(o, [0, 0, 1], [1, 0, 0], [0, 1, 0]);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

// ---- table ------------------------------------------------------------------------
function table() {
  const out = [`<path class="iso-halo" d="${k.haloOf(TOP, -TOP_H - 6, TOP_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(TOP, 14))) {
    out.push(S(k.cylinder(x, y, 7, -TOP_H - 6, 1.4, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5, -TOP_H - 4.6, 4.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(TOP, -TOP_H, TOP_H, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(TOP, -TOP_H*0.45, P, 8), { tone: "faint" }) }));
  return out.join("");
}

// ---- calibration board ------------------------------------------------------------
function board() {
  const out = [S(k.slabOf(CARD, 0, 1.2, P, 4, 0.3), { tone: "lo" })];
  out.push(S(k.slabOf(PAGE, 1.2, 0.3, P, 2), { tone: "hi", crease: "none" }));
  const z = 1.5;
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) {
    const cell = { x: BOARD.x + i*SQ, y: BOARD.y + j*SQ, w: SQ, d: SQ, r: 0 };
    if ((i + j) % 2 === 0) out.push(`<path class="iso-face" data-tone="lo" d="${k.onTop(k.ringOf(cell, 1), z, P, true)}" style="fill:var(--anatomy-lo);stroke:none"/>`);
    else out.push(L(k.planOutline(k.insetPlan(cell, SQ*0.13), z, P, 1), { tone: "lo" }));
  }
  out.push(L(k.planOutline({ ...BOARD, r: 0 }, z, P, 1), { tone: "lo" }));
  // 90 mm bar (the "100 mm" bar as printed) and the printed text lines around it
  const barX = PAGE.x + 50*U;
  const bar = { x: barX, y: BOARD.y + BOARD_W - 90*U, w: 1.6, d: 90*U, r: 0 };
  out.push(`<path d="${k.onTop(k.ringOf(bar, 1), z, P, true)}" style="fill:var(--anatomy-mid);stroke:none"/>`);
  out.push(L(k.lineOnTop([barX + 4, BOARD.y + BOARD_W], [barX + 4, BOARD.y + BOARD_W - 30], z, P), { tone: "lo", free: true }));
  out.push(L(k.lineOnTop([barX - 5, BOARD.y + BOARD_W], [barX - 5, BOARD.y + BOARD_W - 22], z, P), { tone: "faint", free: true }));
  out.push(D(k.corners(PAGE, 4).map((p) => at([p[0], p[1], z])), { size: 0.45, tone: "lo" }));
  return out.join("");
}

// ---- tape rectangle and centre cross --------------------------------------------
function tape() {
  const out = [];
  const t = TAPE, z = 0, h = 0.35;
  const strips = [
    { x: RECT.x - t/2, y: RECT.y - t/2, w: RECT.w + t, d: t },             // right side (y = -20)
    { x: RECT.x - t/2, y: RECT.y + RECT.d - t/2, w: RECT.w + t, d: t },    // left side
    { x: RECT.x - t/2, y: RECT.y + t/2, w: t, d: RECT.d - t },             // near side
    { x: RECT.x + RECT.w - t/2, y: RECT.y + t/2, w: t, d: RECT.d - t },    // far side (page edge rests on it)
    { x: -cm(2.5), y: -t/4, w: cm(5), d: t/2 },                            // centre cross
    { x: -t/4, y: -cm(2.5), w: t/2, d: cm(5) },
  ];
  for (const s of strips) out.push(S(k.slabOf({ ...s, r: 0.3 }, z, h, P, 2), { tone: "lo", crease: "none" }));
  return out.join("");
}

// ---- movable things: bowl and fruit, built at the origin ---------------------------
function bowlParts() {
  const F = UP([0, 0, 0]);
  const outer = [[0, 0], [0, BOWL_R*0.42], [1.2, BOWL_R*0.5, 1], [BOWL_H*0.45, BOWL_R*0.86, 1], [BOWL_H*0.85, BOWL_R*0.99, 1], [BOWL_H, BOWL_R]];
  const body = S(G.solidOf(outer, F, P), { tone: "mid" });
  const cavity = `<path d="${G.circleOf(F, BOWL_H, BOWL_R - 2.2, P, 96)}" style="fill:var(--anatomy-lo);stroke:var(--anatomy-faint);stroke-width:.5"/>`;
  const floor = L(G.circleOf(F, BOWL_H, BOWL_R*0.42, P, 64), { tone: "faint" });
  const rim = L(G.circleOf(F, BOWL_H, BOWL_R - 1.1, P, 96), { tone: "hi" });
  // The front of the wall, drawn again over a fruit lying inside: the bowl clipped to below its front rim.
  return { body: body + cavity + floor + rim, front: S(G.solidOf(outer, F, P), { tone: "mid" }) };
}

function fruitParts(name) {
  const { r, h } = FRUIT[name];
  const F = UP([0, 0, 0]);
  const profile = name === "pear"
    ? [[0, 0], [h*0.05, r*0.55, 1], [h*0.3, r, 1], [h*0.55, r*0.9, 1], [h*0.8, r*0.62, 1], [h*0.97, r*0.28, 1], [h, 0]]
    : [[0, 0], [h*0.06, r*0.6, 1], [h*0.45, r, 1], [h*0.9, r*0.62, 1], [h, 0]];
  const out = [`<path class="iso-halo" d="${k.haloOf({ x: -r*0.8, y: -r*0.8, w: r*1.6, d: r*1.6, r: r*0.8 }, 0, 0.1, P)}" style="filter:blur(3px)"/>`];
  out.push(S(G.solidOf(profile, F, P), { tone: "mid" }));
  if (name === "persimmon") {   // the four-lobed calyx on top
    const calyx = [];
    for (let i = 0; i < 4; i++) {
      const a = i*Math.PI/2 + 0.4;
      calyx.push([Math.cos(a)*r*0.42, Math.sin(a)*r*0.42], [Math.cos(a + 0.78)*r*0.14, Math.sin(a + 0.78)*r*0.14]);
    }
    out.push(S(k.extrude(calyx, h - 1.2, 1.2, P, { convex: false }), { tone: "lo", crease: "none" }));
  }
  const stemH = name === "pear" ? 4.5 : 1.6;
  out.push(S(k.cylinder(0, 0, name === "pear" ? 0.55 : 0.9, h - 0.4, stemH, P, 12), { tone: "lo", crease: "none" }));
  return out.join("");
}

// ---- ruler and tape roll on the table ------------------------------------------
function ruler() {
  const plan = { x: RECT.x - cm(6.5), y: -cm(15), w: cm(3), d: cm(30), r: 0.6 };
  const out = [S(k.slabOf(plan, 0, 0.8, P, 2, 0.3), { tone: "mid" })];
  const ticks = k.topTicks(plan.y + 2, plan.y + plan.d - 2, cm(1)/2, 2, plan.x + plan.w, 0.8, [-2.2, -4], P, "y");
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(L(k.ring(plan.x + plan.w/2, plan.y + plan.d - 3, 1.2, 0.8, P, 16), { tone: "lo" }));
  return out.join("");
}

function tapeRoll() {
  const [x, y] = [RECT.x - cm(10), cm(24)];
  const F = UP([x, y, 0]);
  return [
    `<path class="iso-halo" d="${k.haloOf({ x: x - 20, y: y - 20, w: 40, d: 40, r: 20 }, 0, 0.1, P)}" style="filter:blur(3px)"/>`,
    S(G.lathe([[0, cm(2.4)], [0, cm(4.6)], [cm(1.9), cm(4.6)], [cm(1.9), cm(2.4)]], F, P, { fill: "auto" }), { tone: "mid" }),
    `<path d="${G.circleOf(F, cm(1.9), cm(2.4), P, 72)}" style="fill:var(--anatomy-lo);stroke:var(--anatomy-faint);stroke-width:.5"/>`,
    L(G.circleOf(F, cm(1.9), cm(3.9), P, 72), { tone: "faint" }),
  ].join("");
}

// ---- tripod and phone -----------------------------------------------------------
function tripod() {
  const [tx, ty] = TRIPOD;
  const out = [];
  const hub = [tx, ty, HUB_Z];
  const feet = [0, 2.09, 4.19].map((a) => [tx + Math.cos(a + 0.5)*cm(9), ty + Math.sin(a + 0.5)*cm(9), 0]);
  const leg = (foot) => {
    const dir = G.unit3(G.sub3(hub, foot)), len = G.len3(G.sub3(hub, foot));
    const F = G.frameAlong(foot, dir);
    return S(G.disc(0, 2.6, 3.0, F, P, { steps: 20 }), { tone: "lo" }) + S(G.disc(2.6, len*0.55, 2.1, F, P, { steps: 18 }), { tone: "mid", crease: "none" })
      + S(G.disc(len*0.55, len*0.61, 2.8, F, P, { steps: 18 }), { tone: "mid" }) + S(G.disc(len*0.61, len - 2, 1.7, F, P, { steps: 18 }), { tone: "mid", crease: "none" });
  };
  const sorted = [...feet].sort((a, b) => k.depthOf(a, P) - k.depthOf(b, P));
  const back = sorted.filter((f) => k.depthOf(f, P) < k.depthOf(hub, P)), front = sorted.filter((f) => k.depthOf(f, P) >= k.depthOf(hub, P));
  back.forEach((f) => out.push(leg(f)));
  const HF = UP(hub);
  out.push(S(G.solidOf([[-3, 0], [-3, 3.6], [0, 4.2, 1], [3, 3.6], [3, 0]], HF, P), { tone: "mid" }));
  out.push(S(G.disc(3, PHONE_Z - HUB_Z - 12, 2.3, HF, P, { steps: 20 }), { tone: "mid", crease: "none" }));
  out.push(S(G.disc(PHONE_Z - HUB_Z - 52, PHONE_Z - HUB_Z - 46, 3.4, HF, P, { steps: 24 }), { tone: "mid" }));
  out.push(L(G.ribsOf(HF, PHONE_Z - HUB_Z - 52, PHONE_Z - HUB_Z - 46, 3.4, 22, P, { seams: false }), { tone: "lo" }));
  front.forEach((f) => out.push(leg(f)));
  // Ball head and the clamp holding the phone, aimed at the rectangle's centre.
  const head = [tx, ty, PHONE_Z - 9];
  out.push(S(G.sphereOf(head, 4.2, P, { steps: 32 }), { tone: "mid" }));
  const phoneC = [tx, ty, PHONE_Z];
  const aim = G.unit3(G.sub3(AIM, phoneC));                     // lens axis, about 45 deg down
  const side = G.unit3(G.cross3([0, 0, 1], aim));               // long edge of the phone, horizontal (landscape)
  const up = G.cross3(aim, side);                               // short edge
  const PF = G.frameOf(phoneC, aim, side, up);
  const rr = (w, d, r, n = 4) => {                             // rounded rectangle in the frame's u, v plane
    const pts = [];
    for (const [cx, cy, a0] of [[w/2 - r, d/2 - r, 0], [-w/2 + r, d/2 - r, Math.PI/2], [-w/2 + r, -d/2 + r, Math.PI], [w/2 - r, -d/2 + r, 1.5*Math.PI]])
      for (let i = 0; i <= n; i++) { const a = a0 + i*Math.PI/2/n; pts.push([cx + r*Math.cos(a), cy + r*Math.sin(a)]); }
    return pts;
  };
  // iPhone 13 Pro Max: 161 x 78 x 7.7 mm
  const PW = 161*U, PH = 78*U, PT = 7.7*U;
  out.push(S(G.prismOf(PF, [[-3, -6.5], [3, -6.5], [3, -PH/2 - 3], [-3, -PH/2 - 3]], -PT - 4, -PT, P), { tone: "lo" }));   // clamp stem behind
  out.push(S(G.prismOf(PF, rr(PW, PH, 4.5), -PT, 0, P), { tone: "hi" }));
  out.push(S(G.prismOf(PF, [[-4, -PH/2 - 1.5], [4, -PH/2 - 1.5], [4, PH/2 + 1.5], [-4, PH/2 + 1.5]], -PT - 1.2, 0.8, P), { tone: "lo" }));   // spring clamp across the middle
  // Camera bump (lens side faces the table), the lit part: the phone's view of the bench.
  const bumpC = G.add3(G.add3(phoneC, G.mul3(side, PW/2 - 14)), G.mul3(up, PH/2 - 13));
  const BF = G.frameOf(bumpC, aim, side, up);
  out.push(S(G.prismOf(BF, rr(20, 20, 5), 0, 1.0, P), { tone: "mid" }));
  for (const [u, v] of [[-4.4, 4.4], [4.4, 0], [-4.4, -4.4]]) {
    const LF = G.frameOf(G.add3(G.add3(bumpC, G.mul3(side, u)), G.mul3(up, v)), aim, side, up);
    out.push(S(G.disc(1.0, 1.9, 2.6, LF, P, { steps: 24 }), { tone: "lo", lit: u === 4.4 }));
  }
  return { svg: out.join("") };
}

// ---- assemble -------------------------------------------------------------------
const bowl = bowlParts();
const T = tripod();
const start = CLIPS[0];
const pos0 = { bowl: [...start.bowl, 0], persimmon: [...start.fruits[0], 0], pear: [...start.fruits[1], 0], mandarin: [...start.fruits[2], 0] };
const movable = [
  `<g data-part="bowl" transform="${k.translateAlong(P, pos0.bowl)}">${bowl.body}</g>`,
  ...NAMES.map((n) => `<g data-part="${n}" data-fruit transform="${k.translateAlong(P, pos0[n])}">${fruitParts(n)}</g>`),
  `<clipPath id="bowl-front"><path data-part="bowl-front-clip" d=""/></clipPath>`,
  `<g data-part="bowl-front" clip-path="url(#bowl-front)" transform="${k.translateAlong(P, pos0.bowl)}">${bowl.front}</g>`,
];
const svg = k.figureSvg({
  width: 760, height: 470,
  label: "The recording bench. A taped rectangle 30 cm deep and 40 cm wide with a centre cross; the printed ChArUco sheet lies beyond its far tape line; a bowl and three fruits sit inside; a phone on a tripod behind the right shoulder looks down at about 45 degrees. A steel ruler and a roll of masking tape lie on the table. The figure steps through the first recording clips: the objects move to each clip's layout and the named fruit is lifted into the bowl.",
  body: [table(), board(), tape(), ruler(), `<g data-layer="movable">${movable.join("")}</g>`, tapeRoll(), T.svg],
});

const live = `
const P = ${JSON.stringify(P)};
const CLIPS = ${JSON.stringify(CLIPS)};
const NAMES = ${JSON.stringify(NAMES)};
const FRUIT = ${JSON.stringify(FRUIT)};
const BOWL_R = ${BOWL_R}, BOWL_H = ${BOWL_H};
const svg = document.querySelector(".iso-stage svg");
const layer = svg.querySelector('[data-layer="movable"]');
const parts = Object.fromEntries(["bowl", ...NAMES].map((n) => [n, layer.querySelector('[data-part="' + n + '"]')]));
const front = layer.querySelector('[data-part="bowl-front"]'), frontClip = layer.querySelector('[data-part="bowl-front-clip"]');
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const proj = (p) => iso(p, P), depth = (p) => depthOf(p, P);
const pos = { bowl: [...CLIPS[0].bowl, 0] };
NAMES.forEach((n, i) => pos[n] = [...CLIPS[0].fruits[i], 0]);
let clip = 0, phase = 0, frame = 0, last = 0, visible = false, touring = true, idle = 0, holdT = 0;
const HOLD = [1.6, 2.6, 1.6];           // settle at the layout, carry, rest in the bowl (s)
function carryAt(c, s) {
  // the target fruit: lift 10 cm, travel over the bowl, lower in; s from 0 to 1
  const t = CLIPS[c], i = NAMES.indexOf(t.target);
  const a = [...t.fruits[i], 0], b = [t.bowl[0], t.bowl[1], BOWL_H*0.25];
  const e = s < 0.5 ? 2*s*s : 1 - 2*(1 - s)*(1 - s);
  const lift = Math.sin(Math.PI*Math.min(1, s*1.05))*40 + (b[2] - a[2])*e;
  return [a[0] + (b[0] - a[0])*e, a[1] + (b[1] - a[1])*e, a[2] + Math.max(lift, (b[2] - a[2])*e)];
}
function draw(c, s) {
  const t = CLIPS[c];
  const target = t.target;
  const goal = { bowl: [...t.bowl, 0] };
  NAMES.forEach((n, i) => goal[n] = n === target && phase > 0 ? carryAt(c, phase === 1 ? s : 1) : [...t.fruits[i], 0]);
  for (const n of ["bowl", ...NAMES]) parts[n].setAttribute("transform", translateAlong(P, pos[n] = goal[n]));
  front.setAttribute("transform", translateAlong(P, pos.bowl));
  // The bowl's front wall is drawn again over the target fruit once it is inside the rim.
  const inside = phase === 2 || (phase === 1 && s > 0.8);
  front.style.display = inside ? "" : "none";
  if (inside) {
    const pts = [];
    const V = towardViewer(P), base = Math.atan2(V[1], V[0]);
    for (let k2 = 0; k2 <= 48; k2++) { const a = base - Math.PI/2 + Math.PI*k2/48; pts.push(proj([pos.bowl[0] + Math.cos(a)*BOWL_R, pos.bowl[1] + Math.sin(a)*BOWL_R, BOWL_H])); }
    const low = proj([pos.bowl[0], pos.bowl[1], -40]);
    frontClip.setAttribute("d", "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "L" + pts[pts.length - 1][0].toFixed(1) + " " + (low[1] + 60).toFixed(1) + "L" + pts[0][0].toFixed(1) + " " + (low[1] + 60).toFixed(1) + "Z");
    const off = translateAlong(P, pos.bowl).match(/-?[\\d.]+/g).map(Number);
    frontClip.setAttribute("transform", "translate(" + (-off[0]) + " " + (-off[1]) + ")");
  }
  // Paint the bowl and fruit back to front; a fruit inside the bowl goes after the bowl.
  const order = ["bowl", ...NAMES].sort((a, b) => {
    const da = a === target && inside ? depth(pos.bowl) + 1 : depth(pos[a]);
    const db = b === target && inside ? depth(pos.bowl) + 1 : depth(pos[b]);
    return da - db;
  });
  order.forEach((n) => layer.appendChild(parts[n]));
  layer.appendChild(front);
  NAMES.forEach((n) => { const g = parts[n].children[1]; if (g) { if (n === target) g.setAttribute("data-lit", ""); else g.removeAttribute("data-lit"); } });
  const words = ["layout", "picking up the " + target, target + " in the bowl"][phase];
  const text = t.name + " · " + words;
  if (readout.textContent !== text) readout.textContent = text;
}
function tick(now) {
  const dt = last ? Math.min((now - last)/1000, 1/30) : 1/60; last = now;
  holdT += dt;
  if (phase === 1) {
    const s = Math.min(1, holdT/HOLD[1]);
    draw(clip, s);
    if (s >= 1) { phase = 2; holdT = 0; }
  } else if (holdT >= HOLD[phase]) {
    holdT = 0;
    if (phase === 0) phase = 1;
    else if (touring) { clip = (clip + 1) % CLIPS.length; phase = 0; }
    draw(clip, 0);
  }
  frame = visible && (touring || phase === 1) ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible && !still.matches) { last = 0; frame = requestAnimationFrame(tick); } };
const stage = document.querySelector(".iso-stage");
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }).observe(stage);
stage.addEventListener("keydown", (event) => {
  let to = null;
  if (event.key === "ArrowRight" || event.key === "ArrowDown") to = (clip + 1) % CLIPS.length;
  if (event.key === "ArrowLeft" || event.key === "ArrowUp") to = (clip + CLIPS.length - 1) % CLIPS.length;
  if (to === null) return;
  event.preventDefault(); touring = false; clip = to; phase = 0; holdT = 0; draw(clip, 0);
  clearTimeout(idle); idle = setTimeout(() => { touring = true; run(); }, 5000);
  touring = true; run(); touring = false;
});
stage.addEventListener("click", () => { touring = false; clip = (clip + 1) % CLIPS.length; phase = 0; holdT = 0; draw(clip, 0); clearTimeout(idle); idle = setTimeout(() => { touring = true; run(); }, 5000); touring = true; run(); touring = false; });
draw(0, 0);
`;

const body = k.plateHtml({
  fig: "Fig 1",
  title: "Recording bench",
  hint: "Click or use the arrow keys to step through the clips",
  readout: `${start.name} · layout`,
  keys: [
    { mark: "lit", label: "The fruit named in the clip, and the phone's main lens" },
    { mark: "flat", label: "Masking tape: the 30 × 40 cm rectangle and its centre cross" },
    { mark: "raised", label: "ChArUco sheet on card, its bottom edge on the far tape line" },
  ],
  caption:
    "The recording bench at 1 unit = 2.5 mm. The phone (iPhone 13 Pro Max, landscape, 1× lens) stands behind the right shoulder about 38 cm above the table and looks at the centre cross at about 45°. The printed board came out at 90.6 %: 27.2 mm squares, 136 × 190 mm, 73 mm from the page's bottom edge, which lies on the far tape line, squares centred left-right. Layouts and targets are the first six training clips of the recording guide.",
  body: `<div class="iso-stage" tabindex="0" role="group" aria-label="Recording bench: click or arrow keys step through the clips">${svg}</div>`,
});
const file = theme === "light" ? "recording-setup-light.html" : "recording-setup.html";
writeFileSync(join(HERE, file), k.pageHtml({ title: "Recording bench", theme, body, script: kitScript() + live, width: 820 }));
console.log("wrote", file);
