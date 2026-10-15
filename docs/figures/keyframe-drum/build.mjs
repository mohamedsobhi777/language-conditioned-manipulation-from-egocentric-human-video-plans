// Fig 2: human decisions, robot timing. node build.mjs [--light]
// A programme drum. Its height cam is cut from the keyframes of my clips (the median
// heights over my 30 clips); its grip cam closes the jaws between grasp and release.
// Turning the drum replays my decisions at whatever speed the machine turns it.
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const KIT = "/home/mohamed/.claude/skills/anatomy";
const k = await import(`${KIT}/kit/iso-kit.mjs`);
const G = await import(`${KIT}/kit/lathe.mjs`);
const { kitScript } = await import(`${KIT}/scripts/inline-kit.mjs`);
const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";

// ---- the programme: gripper height (cm above the table) against drum angle (deg) ----
// Median keyframes of my 30 clips: approach 6.7 cm above the hover point, lift 18 cm,
// carry 22.5 cm, release 17.6 cm; grasp at the fruit's centre (~3 cm).
const KEYS = [   // [angle, height cm, phase]
  [0, 10, "approach"], [40, 10, "approach"], [70, 3, "down"], [100, 3, "close"], [140, 21, "lift"],
  [175, 22.5, "carry"], [225, 22.5, "carry"], [250, 17.6, "lower"], [280, 17.6, "open"], [315, 20.6, "retreat"], [360, 10, "approach"],
];
const GRIP = [85, 280];          // jaws closed between these angles
const PHASES = KEYS.map((k) => k[2]);

const R = 24;                    // drum radius
const AXIS = { y: 0, z: 46 };    // drum axis height
const DRUM = [-72, 46];          // drum extent along x
const CAM_A = { x: -24, t: 8, gain: 0.6 };   // height cam: radius = R + 3 + gain * height(cm)
const CAM_B = { x: 22, t: 6, rise: 5 };      // grip cam: radius R + 3 (open) or R + 3 + rise (closed)
const PLATE = { x: -110, y: -54, w: 210, d: 108, r: 6 };
const PLATE_H = 9;
const POSTS = [-84, 58];
const GUIDE_Y = 0, GUIDE_Z = 112;
const CRANK_X = -96;

const heightAt = (deg) => {      // piecewise-linear programme
  const a = ((deg % 360) + 360) % 360;
  for (let i = 1; i < KEYS.length; i++) if (a <= KEYS[i][0]) {
    const [a0, h0] = KEYS[i - 1], [a1, h1] = KEYS[i];
    return h0 + (h1 - h0)*(a - a0)/(a1 - a0);
  }
  return KEYS[0][1];
};
const closedAt = (deg) => { const a = ((deg % 360) + 360) % 360; return a >= GRIP[0] && a <= GRIP[1]; };

const P = k.fitProjection([...k.boxCorners(PLATE, -PLATE_H - 5, 0), [0, 0, GUIDE_Z + 60], [CRANK_X - 10, 0, AXIS.z + 30]], 720, 480, { pad: 28, azimuth: 214, elevation: 28 });
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const XF = (x) => G.frameOf([x, AXIS.y, AXIS.z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);

function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - 5, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 16))) {
    out.push(S(k.cylinder(x, y, 6, -PLATE_H - 5, 1.4, P, 24), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 4.6, -PLATE_H - 3.6, 3.6, P, 24), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.4), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const sc = k.corners(PLATE, 9);
  out.push(L(sc.map(([x, y]) => k.ring(x, y, 2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(sc.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // degree scale strip along the front edge (one turn of the drum = 360 deg)
  const strip = { x: -88, y: PLATE.y + 6, w: 150, d: 6, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const t = k.topTicks(strip.x + 3, strip.x + strip.w - 3, 4.8, 5, strip.y + 0.8, 0.6, [1.8, 3.4], P);
  out.push(L(t.minor, { tone: "lo" }), L(t.major, { tone: "mid" }));
  return out.join("");
}

function posts(side) {   // bearing pedestals; side 'back' or 'front' by depth
  const out = [];
  for (const x of POSTS) {
    const plan = { x: x - 6, y: -14, w: 12, d: 28, r: 2 };
    const front = k.depthOf([x, 0, 0], P) > k.depthOf([0, 0, 0], P);
    if ((side === "front") !== front) continue;
    out.push(S(k.slabOf(plan, 0, AXIS.z + 10, P, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(plan, 8, P, 4), { tone: "faint" }) }));
    out.push(D([at([x, -9, AXIS.z + 10]), at([x, 9, AXIS.z + 10])], { size: 0.45 }));
    out.push(S(G.disc(-6.6, 6.6, 7, XF(x), P, { steps: 32 }), { tone: "lo" }));                  // bearing housing
    out.push(S(G.disc(-7.2, 7.2, 3.2, XF(x), P, { steps: 24 }), { tone: "hi" }));                 // shaft end
  }
  return out.join("");
}

// The drum in three sections, so each cam can sit between them in depth order (the
// viewer looks from -x: smaller x is nearer).
function drumSeg(a, b, seam) {
  const F = XF(0);
  return S(G.disc(a, b, R, F, P, { steps: 96, bevel: 0.6 }), { tone: "mid", inner: seam === undefined ? "" : L(G.arcOf(F, seam, R, P), { tone: "faint" }) });
}

function upright() {   // behind the drum (+y, away from the viewer): drawn before it
  return S(k.slabOf({ x: -6, y: 28, w: 26, d: 16, r: 3 }, 0, 6, P, 4, 0.6), { tone: "mid" })
    + S(k.slabOf({ x: 0, y: 31, w: 14, d: 10, r: 2 }, 6, GUIDE_Z - 6, P, 4, 0.5), { tone: "mid", inner: L(k.sideSeam({ x: 0, y: 31, w: 14, d: 10, r: 2 }, 40, P, 4), { tone: "faint" }) })
    + k.dotsSvg([at([-2, 36, 6]), at([16, 36, 6])], { size: 0.45 });
}

function frame() {   // the bracket that guides the two followers
  const out = [];
  out.push(S(k.slabOf({ x: -36, y: -10, w: 72, d: 46, r: 3 }, GUIDE_Z, 6, P, 4, 0.6), { tone: "mid" }));
  out.push(D([[-30, 32], [30, 32], [-30, -4], [30, -4]].map(([x, y]) => at([x, y, GUIDE_Z + 6])), { size: 0.45 }));
  for (const x of [CAM_A.x, CAM_B.x]) {
    out.push(S(k.cylinder(x, GUIDE_Y, 5, GUIDE_Z + 6, 5, P, 28), { tone: "mid" }));             // guide bushing
    out.push(L(k.ring(x, GUIDE_Y, 3.2, GUIDE_Z + 11, P, 24), { tone: "lo" }));
  }
  return out.join("");
}

// A follower, built at rest (rod bottom at z = 0), moved up to the cam in the page.
function follower(x, rodTop) {
  const out = [];
  out.push(S(G.disc(-3, 3, 4.2, G.frameOf([x, 0, 4.2], [1, 0, 0], [0, 1, 0], [0, 0, 1]), P, { steps: 28 }), { tone: "hi", lit: true }));   // roller
  out.push(S(k.slabOf({ x: x - 3.5, y: -3, w: 7, d: 6, r: 1 }, 4.2, 6, P, 2), { tone: "mid" }));        // fork
  out.push(S(k.cylinder(x, 0, 2.2, 10, rodTop - 10, P, 20), { tone: "hi", crease: "none", lit: true }));  // rod
  return out.join("");
}

function gripper() {   // on top of follower A, built with the rod top at z = 0
  const out = [];
  out.push(S(k.slabOf({ x: CAM_A.x - 9, y: -12, w: 18, d: 24, r: 2 }, 0, 9, P, 3, 0.5), { tone: "mid" }));
  out.push(D([at([CAM_A.x - 5, -8, 9]), at([CAM_A.x + 5, 8, 9])], { size: 0.45 }));
  return out.join("");
}
const finger = (side) => S(k.slabOf({ x: CAM_A.x - 4, y: side < 0 ? -2 - 2.6 : 2, w: 8, d: 2.6, r: 0.6 }, 9, 14, P, 2), { tone: "hi", lit: true });

function crank() {
  const F = XF(CRANK_X);
  return S(G.disc(-3, 3, 14, F, P, { steps: 64, bevel: 0.5 }), { tone: "mid", inner: L(G.ribsOf(F, -3, 3, 14, 48, P, { seams: true }), { tone: "faint" }) })
    + S(G.disc(3, 8, 3.2, F, P, { steps: 20 }), { tone: "hi" });
}

const ROD_A = 70, ROD_B = 64;
const svg = k.figureSvg({
  width: 720, height: 480,
  label: "A programme drum on a base plate. Two cams on the drum carry the keyframes of my clips: the height cam's profile is the gripper height over one pick-and-place (approach, down, close, lift, carry, lower, open, retreat), the grip cam closes the jaws between grasp and release. Followers ride on the cams and move a small gripper. Turning the drum replays the decisions at any speed.",
  body: [
    base(), posts("back"), upright(),
    drumSeg(CAM_B.x + CAM_B.t/2, DRUM[1], DRUM[1] - 14), `<g data-part="camB"></g>`,
    drumSeg(CAM_A.x + CAM_A.t/2, CAM_B.x - CAM_B.t/2), `<g data-part="camA"></g>`,
    drumSeg(DRUM[0], CAM_A.x - CAM_A.t/2, DRUM[0] + 12),
    frame(),
    `<g data-part="folA">${follower(CAM_A.x, ROD_A)}</g>`,
    `<g data-part="folB">${follower(CAM_B.x, ROD_B)}</g>`,
    `<g data-part="grip">${gripper()}<g data-part="f1">${finger(-1)}</g><g data-part="f2">${finger(1)}</g></g>`,
    `<path data-part="link" class="iso-line" data-tone="lo" d=""/>`,
    posts("front"), crank(), `<path data-part="knob" class="iso-line" data-tone="hi" d="" style="stroke-width:3.2;stroke-linecap:round"/>`,
  ],
});

const live = `
const P = ${JSON.stringify(P)};
const KEYS = ${JSON.stringify(KEYS)}, GRIP = ${JSON.stringify(GRIP)};
const R = ${R}, AX = ${JSON.stringify(AXIS)}, CA = ${JSON.stringify(CAM_A)}, CB = ${JSON.stringify(CAM_B)};
const ROD_A = ${ROD_A}, ROD_B = ${ROD_B}, CRANK_X = ${CRANK_X};
const heightAt = ${heightAt.toString()};
const closedAt = ${closedAt.toString()};
const svg = document.querySelector(".iso-stage svg");
const q = (n) => svg.querySelector('[data-part="' + n + '"]');
const camA = q("camA"), camB = q("camB"), folA = q("folA"), folB = q("folB"), grip = q("grip"), f1 = q("f1"), f2 = q("f2"), link = q("link"), knob = q("knob");
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const pt = (x, y, z) => iso([x, y, z], P);
const radiusA = (phi) => R + 3 + CA.gain*heightAt(phi);
const radiusB = (phi) => R + 3 + (closedAt(phi) ? CB.rise : 0);
// Drum angle theta: the cam point at programme angle phi sits at physical angle phi_top + (phi - phase);
// the follower (on top) reads phi = theta, so the programme plays forwards as theta grows.
function camPath(x, t, radius, theta) {
  const n = 180, back = [], front = [];
  for (let i = 0; i <= n; i++) {
    const phi = i*360/n, ang = (90 + theta - phi)*Math.PI/180, r = radius(phi);
    back.push(pt(x + t/2, AX.y + r*Math.cos(ang), AX.z + r*Math.sin(ang)));
    front.push(pt(x - t/2, AX.y + r*Math.cos(ang), AX.z + r*Math.sin(ang)));
  }
  const poly = (ps) => "M" + ps.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z";
  // the side band: hull-like union of the two faces, drawn as quads between them
  let band = "";
  for (let i = 0; i < n; i++) band += "M" + [front[i], front[i + 1], back[i + 1], back[i]].map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z";
  return { back: poly(back), front: poly(front), band };
}
function keyTicks(x, t, theta) {   // radial ticks on the cam face at every keyframe
  let d = "";
  for (const [phi] of KEYS.slice(0, -1)) {
    const ang = (90 + theta - phi)*Math.PI/180, r0 = R + 1.5, r1 = radiusA(phi) - 1.2;
    const a = pt(x - t/2 - 0.05, AX.y + r0*Math.cos(ang), AX.z + r0*Math.sin(ang)), b = pt(x - t/2 - 0.05, AX.y + r1*Math.cos(ang), AX.z + r1*Math.sin(ang));
    d += "M" + a[0].toFixed(1) + " " + a[1].toFixed(1) + "L" + b[0].toFixed(1) + " " + b[1].toFixed(1);
  }
  return d;
}
function camSvg(x, t, radius, theta, ticks) {
  const c = camPath(x, t, radius, theta);
  return '<path class="iso-fill" d="' + c.back + '"/><path d="' + c.band + '" style="fill:var(--anatomy-lo);stroke:var(--anatomy-lo);stroke-width:.3;opacity:.45"/>' +
    '<path class="iso-fill" d="' + c.front + '" style="fill:var(--anatomy-face, var(--anatomy-paper))"/><path class="iso-edge" d="' + c.front + '" style="fill:none"/>' +
    (ticks ? '<path class="iso-line" data-tone="lo" data-free="end" d="' + keyTicks(x, t, theta) + '"/>' : "");
}
let theta = 0, target = 0, last = 0, frame = 0, visible = false, touring = true, idle = 0;
function draw() {
  camA.innerHTML = camSvg(CA.x, CA.t, radiusA, theta, true);
  camB.innerHTML = camSvg(CB.x, CB.t, radiusB, theta, false);
  const hA = AX.z + radiusA(theta), hB = AX.z + radiusB(theta);
  folA.setAttribute("transform", translateAlong(P, [0, 0, hA]));
  folB.setAttribute("transform", translateAlong(P, [0, 0, hB]));
  grip.setAttribute("transform", translateAlong(P, [0, 0, hA + ROD_A]));
  const closed = closedAt(theta), gap = closed ? 2.2 : 5.5;
  f1.setAttribute("transform", translateAlong(P, [0, -gap + 2.2, 0]));
  f2.setAttribute("transform", translateAlong(P, [0, gap - 2.2, 0]));
  const a = pt(CB.x, 0, hB + ROD_B), b = pt(CA.x + 9, 0, hA + ROD_A + 4.5);
  link.setAttribute("d", "M" + a[0].toFixed(1) + " " + a[1].toFixed(1) + "L" + b[0].toFixed(1) + " " + b[1].toFixed(1));
  const ka = (theta + 30)*Math.PI/180, kc = pt(CRANK_X - 8, AX.y + 10*Math.cos(ka), AX.z + 10*Math.sin(ka)), kd = pt(CRANK_X - 13, AX.y + 10*Math.cos(ka), AX.z + 10*Math.sin(ka));
  knob.setAttribute("d", "M" + kc[0].toFixed(1) + " " + kc[1].toFixed(1) + "L" + kd[0].toFixed(1) + " " + kd[1].toFixed(1));
  const a360 = ((theta % 360) + 360) % 360;
  let phase = KEYS[0][2];
  for (const [ang, , name] of KEYS) if (a360 >= ang) phase = name;
  const text = phase + " · " + heightAt(theta).toFixed(1) + " cm · jaws " + (closed ? "closed" : "open");
  if (readout.textContent !== text) readout.textContent = text;
}
function tick(now) {
  const dt = last ? Math.min((now - last)/1000, 1/30) : 1/60; last = now;
  if (touring) target += 45*dt;                       // one turn in 8 s
  theta += (target - theta)*(1 - Math.exp(-dt/0.18));
  draw();
  frame = visible && !still.matches ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible && !still.matches) { last = 0; frame = requestAnimationFrame(tick); } };
const stage = document.querySelector(".iso-stage");
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }).observe(stage);
const steer = (d) => { touring = false; target += d; clearTimeout(idle); idle = setTimeout(() => { touring = true; }, 4000); run(); };
stage.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); steer(15); } if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); steer(-15); } });
let dragX = null;
stage.addEventListener("pointerdown", (e) => { dragX = e.clientX; stage.setPointerCapture(e.pointerId); });
stage.addEventListener("pointermove", (e) => { if (dragX === null) return; steer((e.clientX - dragX)*0.8); dragX = e.clientX; });
stage.addEventListener("pointerup", () => { dragX = null; });
draw();
`;

const body = k.plateHtml({
  fig: "Fig 2",
  title: "Human decisions, robot timing",
  hint: "Drag or use the arrow keys to turn the drum",
  readout: "approach · 10.0 cm · jaws open",
  keys: [
    { mark: "lit", label: "Followers, rollers and jaws: what the programme moves" },
    { mark: "raised", label: "Height cam: its profile is the gripper height from my clips" },
  ],
  caption:
    "A clip of my hand becomes a programme, not a path. The height cam's profile is the median of my 30 clips' keyframes: hover 10 cm, grasp at 3 cm, lift to 21 cm, carry at 22.5 cm, lower to 17.6 cm, release, retreat. The grip cam closes the jaws between grasp and release. The robot turns the drum at its own speed, so a policy learns the decisions without the detours and timing of a raw hand path (26% vs 91% success when trained on each).",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-label="Programme drum: arrow keys turn it" aria-valuemin="0" aria-valuemax="360" aria-valuenow="0">${svg}</div>`,
});
const file = theme === "light" ? "keyframe-drum-light.html" : "keyframe-drum.html";
writeFileSync(join(HERE, file), k.pageHtml({ title: "Human decisions, robot timing", theme, body, script: kitScript() + live, width: 780 }));
console.log("wrote", file);
