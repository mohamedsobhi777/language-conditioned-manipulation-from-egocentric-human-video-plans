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
  pear: { r: cm(4.5), h: cm(8.5) },
  mandarin: { r: cm(3.0), h: cm(4.4) },
};
const NAMES = ["persimmon", "pear", "mandarin"];
// Layouts measured from my own clips (cm, table frame): clip, target, bowl, persimmon, pear, mandarin.
const CLIPS = [
  ["IMG_5791", "pear", [-11.6, -3.4], [2.5, 16.7], [-6.5, -18.4], [7.8, -14.9]],
  ["IMG_5802", "persimmon", [-6.3, -5.6], [1.5, -26.1], [-11.7, -25.3], [8.3, -15.5]],
  ["IMG_5811", "mandarin", [2.0, -4.2], [-7.8, 11.1], [-13.6, -8.4], [-20.5, 10.0]],
  ["IMG_5796", "pear", [-13.6, 7.0], [4.7, -15.7], [-7.3, -19.9], [6.4, -3.2]],
  ["IMG_5809", "persimmon", [4.5, -20.3], [-16.3, 4.7], [-5.3, 12.3], [-4.5, -0.6]],
  ["IMG_5818", "mandarin", [-8.2, 9.2], [2.1, -12.7], [1.6, -27.3], [-12.4, -23.2]],
].map(([name, target, bowl, ...fruits]) => ({ name, target, bowl: bowl.map(cm), fruits: fruits.map((f) => f.map(cm)) }));
const TABLE = { c: [cm(2), cm(4)], r: cm(52) };                           // my round wooden table
const TOP_H = cm(3);
const PHONE = [cm(3.7), cm(31.2), cm(75)];                                 // from the board calibration (camera centre)
const POST = [cm(3.7), cm(52)];                                            // the stand's post, at the table's far-left edge
const ARM_Z = cm(80);

const P = k.fitProjection(
  [...Array.from({ length: 48 }, (_, i) => [TABLE.c[0] + Math.cos(i*Math.PI/24)*TABLE.r, TABLE.c[1] + Math.sin(i*Math.PI/24)*TABLE.r, -TOP_H - cm(1)]),
   ...Array.from({ length: 48 }, (_, i) => [TABLE.c[0] + Math.cos(i*Math.PI/24)*TABLE.r, TABLE.c[1] + Math.sin(i*Math.PI/24)*TABLE.r, 0]),
   [POST[0], POST[1], ARM_Z + cm(3)], [PHONE[0], PHONE[1], PHONE[2] + cm(4)]],
  760, 560, { pad: 26, azimuth: 205, elevation: 30 });
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const UP = (o) => G.frameOf(o, [0, 0, 1], [1, 0, 0], [0, 1, 0]);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

// ---- table ------------------------------------------------------------------------
function table() {
  const [cx, cy] = TABLE.c;
  const out = [`<path class="iso-halo" d="${k.haloOf({ x: cx - TABLE.r, y: cy - TABLE.r, w: 2*TABLE.r, d: 2*TABLE.r, r: TABLE.r }, -TOP_H - cm(4), TOP_H, P)}"/>`];
  out.push(S(k.cylinder(cx, cy, cm(9), -TOP_H - cm(4), cm(4), P, 48), { tone: "lo" }));            // pedestal
  const seamY = cy + cm(8);                                                                          // where the two halves meet
  const dx = Math.sqrt(TABLE.r*TABLE.r - (seamY - cy)**2);
  const seam = L(k.lineOnTop([cx - dx, seamY], [cx + dx, seamY], 0, P), { tone: "faint" });
  out.push(S(k.cylinder(cx, cy, TABLE.r, -TOP_H, TOP_H, P, 144, 1.2), { tone: "mid", inner: L(k.sideArc(cx, cy, TABLE.r, -TOP_H*0.45, P, 96), { tone: "faint" }) }));
  out.push(seam);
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

// ---- overhead stand and phone ---------------------------------------------------
function stand() {
  const out = [];
  const [px, py] = POST;
  out.push(`<path class="iso-halo" d="${k.haloOf({ x: px - cm(10), y: py - cm(10), w: cm(20), d: cm(20), r: cm(10) }, 0, 0.1, P)}" style="filter:blur(3px)"/>`);
  out.push(S(k.cylinder(px, py, cm(8), 0, cm(1.4), P, 64, 0.6), { tone: "lo" }));                 // weighted base
  out.push(L(k.ring(px, py, cm(6.5), cm(1.4), P, 64), { tone: "faint" }));
  out.push(D([0, 1, 2, 3].map((i) => at([px + Math.cos(i*Math.PI/2 + 0.4)*cm(6.5), py + Math.sin(i*Math.PI/2 + 0.4)*cm(6.5), cm(1.4)])), { size: 0.45, tone: "lo" }));
  out.push(S(k.cylinder(px, py, cm(1.6), cm(1.4), cm(2), P, 28), { tone: "mid" }));               // post socket
  out.push(S(k.cylinder(px, py, cm(0.9), cm(3.4), cm(40) - cm(3.4), P, 24), { tone: "mid", crease: "none" }));
  out.push(S(k.cylinder(px, py, cm(1.3), cm(40), cm(2.4), P, 28), { tone: "mid" }));               // height collar
  out.push(L(k.knurl(px, py, cm(1.3), cm(40), cm(42.4), 18, P), { tone: "lo" }));
  out.push(S(k.cylinder(px, py, cm(0.7), cm(42.4), ARM_Z - cm(42.4), P, 24), { tone: "mid", crease: "none" }));
  const head = [px, py, ARM_Z];
  out.push(S(G.sphereOf(head, cm(1.6), P, { steps: 32 }), { tone: "mid" }));                       // swivel
  // arm out over the table, to the phone
  const end = [PHONE[0], PHONE[1], ARM_Z];
  const AF = G.frameAlong(head, G.unit3(G.sub3(end, head)));
  const len = G.len3(G.sub3(end, head));
  out.push(S(G.disc(cm(1.4), len, cm(0.6), AF, P, { steps: 20 }), { tone: "mid", crease: "none" }));
  out.push(S(G.disc(len*0.45, len*0.45 + cm(2), cm(0.9), AF, P, { steps: 24 }), { tone: "mid" }));   // lock
  out.push(S(G.sphereOf(end, cm(1.2), P, { steps: 28 }), { tone: "mid" }));                        // ball head
  const DF = G.frameOf(end, [0, 0, -1], [1, 0, 0], [0, 1, 0]);
  out.push(S(G.disc(cm(1.0), PHONE[2] < ARM_Z ? ARM_Z - PHONE[2] - cm(0.6) : cm(2), cm(0.5), DF, P, { steps: 16 }), { tone: "mid", crease: "none" }));
  // the phone, portrait (long side along x, the board at the top of its image), screen up, camera down
  const PW = 161*U, PH = 78*U, PT = 7.7*U;
  const rr = (w, d, r, n = 4) => {
    const pts = [];
    for (const [cx, cy, a0] of [[w/2 - r, d/2 - r, 0], [-w/2 + r, d/2 - r, Math.PI/2], [-w/2 + r, -d/2 + r, Math.PI], [w/2 - r, -d/2 + r, 1.5*Math.PI]])
      for (let i = 0; i <= n; i++) { const a = a0 + i*Math.PI/2/n; pts.push([cx + r*Math.cos(a), cy + r*Math.sin(a)]); }
    return pts;
  };
  // Orientation from the calibration: the camera's optical axis is (0.073, -0.408, -0.91) in the
  // table frame (about 24 deg from vertical, towards the work area); the screen faces the other way.
  const nrm = G.unit3([-0.073, 0.408, 0.91]);
  const long = G.unit3(G.sub3([1, 0, 0], G.mul3(nrm, G.dot3([1, 0, 0], nrm))));
  const PF = G.frameOf([PHONE[0], PHONE[1], PHONE[2]], nrm, long, G.cross3(nrm, long));
  out.push(S(G.prismOf(PF, [[-cm(2), -PH/2 - 1.2], [cm(2), -PH/2 - 1.2], [cm(2), PH/2 + 1.2], [-cm(2), PH/2 + 1.2]], PT, PT + cm(0.6), P), { tone: "lo" })); // spring clamp
  out.push(S(G.prismOf(PF, rr(PW, PH, 4.5), 0, PT, P), { tone: "hi" }));
  out.push(`<path d="${G.prismOf(PF, rr(PW - 3, PH - 3, 3.5), PT, PT + 0.05, P).fill}" style="fill:var(--anatomy-lo);stroke:var(--anatomy-faint);stroke-width:.4"/>`); // screen
  return out.join("");
}

// ---- assemble -------------------------------------------------------------------
const bowl = bowlParts();
const start = CLIPS[0];
const pos0 = { bowl: [...start.bowl, 0], persimmon: [...start.fruits[0], 0], pear: [...start.fruits[1], 0], mandarin: [...start.fruits[2], 0] };
const movable = [
  `<g data-part="bowl" transform="${k.translateAlong(P, pos0.bowl)}">${bowl.body}</g>`,
  ...NAMES.map((n) => `<g data-part="${n}" data-fruit transform="${k.translateAlong(P, pos0[n])}">${fruitParts(n)}</g>`),
  `<clipPath id="bowl-front"><path data-part="bowl-front-clip" d=""/></clipPath>`,
  `<g data-part="bowl-front" clip-path="url(#bowl-front)" transform="${k.translateAlong(P, pos0.bowl)}">${bowl.front}</g>`,
];
const svg = k.figureSvg({
  width: 760, height: 560,
  label: "My recording setup. A round wooden table; the printed ChArUco sheet at the far side; a bowl and three fruits in front of it; an iPhone on a stand 75 cm above the table, looking down at the work area. The figure steps through layouts measured from my clips: the objects move to each layout and the named fruit is lifted into the bowl.",
  body: [table(), board(), `<g data-layer="movable">${movable.join("")}</g>`, stand()],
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
  title: "My recording setup",
  hint: "Click or use the arrow keys to step through the clips",
  readout: `${start.name} · layout`,
  keys: [
    { mark: "lit", label: "The fruit named in the clip" },
    { mark: "raised", label: "The printed ChArUco sheet: it calibrates the camera and defines the table in every clip" },
  ],
  caption:
    "My setup at 1 unit = 2.5 mm. An iPhone 13 Pro Max on a stand, 75 cm above the table and 31 cm to the left of the work area, looks down at the work area, tilted about 24 degrees from vertical (portrait, 1x lens; position and tilt come from the board calibration of every clip). The sheet printed at 90.6 %: 27.2 mm squares. Layouts and targets are measured from six of my clips.",
  body: `<div class="iso-stage" tabindex="0" role="group" aria-label="My recording setup: click or arrow keys step through the clips">${svg}</div>`,
});
const file = theme === "light" ? "recording-setup-light.html" : "recording-setup.html";
writeFileSync(join(HERE, file), k.pageHtml({ title: "My recording setup", theme, body, script: kitScript() + live, width: 820 }));
console.log("wrote", file);
