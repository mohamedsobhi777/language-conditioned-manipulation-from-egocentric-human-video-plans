// Fig 3: FiLM as a mixing desk. node build.mjs [--light]
// Eight channel strips are eight feature channels of the over-shoulder camera's last ResNet
// stage. Each fader is that channel's scale (1 + gamma) and each knob its shift (beta) for the
// selected fruit, taken from my trained policy (wip/results/film_presets.json): pressing a
// fruit's preset button moves every fader and knob to that fruit's setting.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const KIT = "/home/mohamed/.claude/skills/anatomy";
const k = await import(`${KIT}/kit/iso-kit.mjs`);
const G = await import(`${KIT}/kit/lathe.mjs`);
const { kitScript } = await import(`${KIT}/scripts/inline-kit.mjs`);
const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";
const PRE = JSON.parse(readFileSync(join(HERE, "../../../wip/results/film_presets.json"))).base;
const FRUITS = ["persimmon", "pear", "mandarin"];
const N = 8;

const DESK = { x: -120, y: -70, w: 240, d: 140, r: 6 };
const DESK_H = 14;
const STRIP0 = -96, STRIP_W = 22;                  // channel strips along x
const FADER_Y0 = -34, FADER_LEN = 58;              // fader travel along y
const GMIN = -0.3, GMAX = 1.6;                     // fader scale range (1 + gamma)
const KNOB_Y = 38, METER_Y = 50;
const BTN_Y = -64;
const sx = (i) => STRIP0 + i*STRIP_W + STRIP_W/2;
const faderAt = (g) => FADER_Y0 + (Math.min(GMAX, Math.max(GMIN, g)) - GMIN)/(GMAX - GMIN)*FADER_LEN;
const betaMax = Math.max(...PRE.beta.flat().map(Math.abs));

const P = k.fitProjection([...k.boxCorners(DESK, -DESK_H - 5, 6), [80, 70, 30], [-160, 0, 30], [160, 0, 20]], 720, 420, { pad: 28, azimuth: 236, elevation: 38 });
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));
const UP = (o) => G.frameOf(o, [0, 0, 1], [1, 0, 0], [0, 1, 0]);

function desk() {
  const out = [`<path class="iso-halo" d="${k.haloOf(DESK, -DESK_H - 5, DESK_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(DESK, 14))) {
    out.push(S(k.cylinder(x, y, 6, -DESK_H - 5, 1.4, P, 24), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 4.6, -DESK_H - 3.6, 3.6, P, 24), { tone: "mid" }));
  }
  out.push(S(k.slabOf(DESK, -DESK_H, DESK_H, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(DESK, -DESK_H*0.5, P, 8), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(DESK, 4), 0, P), { tone: "lo" }));
  const sc = k.corners(DESK, 8);
  out.push(D(sc.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // channel strip panels with their screws, fader slots and scale ticks
  for (let i = 0; i < N; i++) {
    const x = sx(i);
    const panel = { x: x - STRIP_W/2 + 1, y: -42, w: STRIP_W - 2, d: 108, r: 1.5 };
    out.push(S(k.slabOf(panel, 0, 1.2, P, 3, 0.3), { tone: "mid", crease: "none" }));
    out.push(D([at([x, panel.y + 3, 1.2]), at([x, panel.y + panel.d - 3, 1.2])], { size: 0.4, tone: "lo" }));
    out.push(`<path d="${k.onTop(k.ringOf({ x: x - 1.2, y: FADER_Y0 - 2, w: 2.4, d: FADER_LEN + 4, r: 1.2 }, 3), 1.2, P, true)}" style="fill:var(--anatomy-lo);stroke:none"/>`);
    const ticks = k.topTicks(FADER_Y0, FADER_Y0 + FADER_LEN, FADER_LEN/19, 5, x + 3.5, 1.2, [1.5, 3], P, "y");
    out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
    // unity mark (scale = 1): where an unconditioned channel would sit
    out.push(L(k.lineOnTop([x - 4.5, faderAt(1)], [x + 4.5, faderAt(1)], 1.2, P), { tone: "hi" }));
    // knob base ring and meter window
    out.push(L(k.ring(x, KNOB_Y, 6, 1.2, P, 28), { tone: "lo" }));
    out.push(L(k.planOutline({ x: x - 3, y: METER_Y - 1, w: 6, d: 12, r: 1 }, 1.2, P, 2), { tone: "lo" }));
  }
  return out.join("");
}

// moving parts, built at a reference position and moved in the page
const faderCap = (i) => {
  const x = sx(i), y = faderAt(1);
  return S(k.slabOf({ x: x - 5, y: y - 3, w: 10, d: 6, r: 1.2 }, 1.2, 6, P, 3, 0.4), { tone: "hi", lit: true })
    + L(k.lineOnTop([x - 5, y], [x + 5, y], 7.2, P), { tone: "lo" });
};
const knob = (i) => S(k.cylinder(sx(i), KNOB_Y, 4.6, 1.2, 5, P, 32, 0.4), { tone: "mid" }) + L(k.knurl(sx(i), KNOB_Y, 4.6, 1.2, 6.2, 22, P), { tone: "lo" });

function buttons() {
  const out = [];
  FRUITS.forEach((f, j) => {
    const x = -60 + j*40;
    out.push(S(k.slabOf({ x: x - 13, y: BTN_Y - 1, w: 26, d: 16, r: 2 }, 0, 2, P, 3, 0.4), { tone: "lo" }));     // bezel
    out.push(`<g data-part="btn${j}">` + S(k.slabOf({ x: x - 11, y: BTN_Y + 1, w: 22, d: 12, r: 2 }, 2, 3, P, 3, 0.4), { tone: "hi" })
      + fruitModel(f, x, BTN_Y + 7, 5) + "</g>");
  });
  return out.join("");
}

function fruitModel(name, x, y, z) {   // a small model of the fruit on its preset button
  const F = UP([x, y, z]);
  const s = name === "pear" ? 1.15 : name === "persimmon" ? 1.0 : 0.85;
  const r = 4.4*s, h = name === "pear" ? 8.5 : 5.6*s;
  const prof = name === "pear"
    ? [[0, 0], [h*0.05, r*0.55, 1], [h*0.3, r, 1], [h*0.6, r*0.85, 1], [h*0.85, r*0.55, 1], [h, 0]]
    : [[0, 0], [h*0.08, r*0.62, 1], [h*0.45, r, 1], [h*0.88, r*0.62, 1], [h, 0]];
  return S(G.solidOf(prof, F, P), { tone: "mid" }) + S(k.cylinder(x, y, 0.5, z + h - 0.3, 1.4, P, 10), { tone: "lo", crease: "none" });
}

function context() {   // camera feeding the desk, and the output to the policy head
  const out = [];
  const cam = { x: -160, y: -14, w: 24, d: 28, r: 3 };
  out.push(S(k.slabOf(cam, 0, 22, P, 4, 0.6), { tone: "mid" }));
  out.push(S(G.disc(0, 5, 7, G.frameOf([cam.x + cam.w/2, cam.y, 11], [0, -1, 0], [1, 0, 0], [0, 0, 1]), P, { steps: 32 }), { tone: "mid" }));
  out.push(S(G.disc(5, 6, 4.5, G.frameOf([cam.x + cam.w/2, cam.y, 11], [0, -1, 0], [1, 0, 0], [0, 0, 1]), P, { steps: 28 }), { tone: "hi" }));
  out.push(k.wireSvg(at([cam.x + cam.w, 0, 8]), at([DESK.x, 0, -4]), { tone: "lo" }));
  const head = { x: 136, y: -16, w: 30, d: 32, r: 3 };
  out.push(S(k.slabOf(head, 0, 18, P, 4, 0.6), { tone: "mid", inner: L(k.sideSeam(head, 9, P, 4), { tone: "faint" }) }));
  out.push(D(k.dotGrid(head.x + 7, head.y + 8, 4, 4, 5, 18, P), { size: 0.5, tone: "lo" }));
  out.push(k.wireSvg(at([DESK.x + DESK.w, 0, -4]), at([head.x, 0, 8]), { tone: "lo" }));
  return out.join("");
}

const svg = k.figureSvg({
  width: 720, height: 420,
  label: "A mixing desk. A camera feeds eight channel strips; each strip has a fader (the channel's scale) and a knob (its shift), and a level meter. Three preset buttons carry models of a persimmon, a pear and a mandarin; pressing one moves every fader and knob to that fruit's setting, taken from the trained policy. The output goes to the policy head.",
  body: [
    context(), desk(), buttons(),
    ...Array.from({ length: N }, (_, i) => `<g data-part="knob${i}">${knob(i)}</g><path data-part="ptr${i}" class="iso-line" data-tone="hi" data-free="end" d="" style="stroke-width:1.1"/>`),
    ...Array.from({ length: N }, (_, i) => `<g data-part="meter${i}">${Array.from({ length: 6 }, (_, m) => `<circle data-led="${m}" cx="${at([sx(i), METER_Y + 1.5 + m*1.8, 1.3])[0].toFixed(1)}" cy="${at([sx(i), METER_Y + 1.5 + m*1.8, 1.3])[1].toFixed(1)}" r="1.35" class="iso-led"/>`).join("")}</g>`),
    ...Array.from({ length: N }, (_, i) => `<g data-part="fader${i}">${faderCap(i)}</g>`),
  ],
});

const live = `
const P = ${JSON.stringify(P)};
const PRE = ${JSON.stringify(PRE)}, FRUITS = ${JSON.stringify(FRUITS)}, N = ${N};
const FADER_Y0 = ${FADER_Y0}, FADER_LEN = ${FADER_LEN}, GMIN = ${GMIN}, GMAX = ${GMAX}, KNOB_Y = ${KNOB_Y}, BETA_MAX = ${betaMax};
const sx = ${sx.toString().replace("STRIP0", String(STRIP0)).replace("STRIP_W", String(STRIP_W)).replace("STRIP_W", String(STRIP_W))};
const faderAt = (g) => FADER_Y0 + (Math.min(GMAX, Math.max(GMIN, g)) - GMIN)/(GMAX - GMIN)*FADER_LEN;
const svg = document.querySelector(".iso-stage svg");
const q = (n) => svg.querySelector('[data-part="' + n + '"]');
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
let sel = 1, cur = PRE.gamma[1].slice(), curB = PRE.beta[1].slice(), last = 0, frame = 0, visible = false, touring = true, clock = 0, idle = 0;
function draw() {
  for (let i = 0; i < N; i++) {
    q("fader" + i).setAttribute("transform", translateAlong(P, [0, faderAt(cur[i]) - faderAt(1), 0]));
    const ang = -curB[i]/BETA_MAX*2.2, x = sx(i);
    q("ptr" + i).setAttribute("d", lineOnTop([x, KNOB_Y], [x + Math.sin(ang)*4.2, KNOB_Y + Math.cos(ang)*4.2], 6.25, P));
    const lit = Math.round(Math.max(0, Math.min(6, cur[i]/GMAX*6)));
    q("meter" + i).querySelectorAll("circle").forEach((c, m) => c.setAttribute("data-on", m < lit ? "1" : "0"));
  }
  FRUITS.forEach((f, j) => q("btn" + j).setAttribute("transform", translateAlong(P, [0, 0, j === sel ? -1.6 : 0])));
  FRUITS.forEach((f, j) => q("btn" + j).querySelectorAll(".iso-solid").forEach((s) => j === sel ? s.setAttribute("data-lit", "") : s.removeAttribute("data-lit")));
  const text = "target: " + FRUITS[sel] + " · 8 of 512 channels shown";
  if (readout.textContent !== text) readout.textContent = text;
}
function tick(now) {
  const dt = last ? Math.min((now - last)/1000, 1/30) : 1/60; last = now;
  if (touring) { clock += dt; if (clock > 3) { clock = 0; sel = (sel + 1) % 3; } }
  const a = 1 - Math.exp(-dt/0.22);
  for (let i = 0; i < N; i++) { cur[i] += (PRE.gamma[sel][i] - cur[i])*a; curB[i] += (PRE.beta[sel][i] - curB[i])*a; }
  draw();
  frame = visible && !still.matches ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible && !still.matches) { last = 0; frame = requestAnimationFrame(tick); } };
const stage = document.querySelector(".iso-stage");
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }).observe(stage);
const choose = (j) => { sel = (j + 3) % 3; touring = false; clearTimeout(idle); idle = setTimeout(() => { touring = true; clock = 0; }, 5000); if (still.matches) { cur = PRE.gamma[sel].slice(); curB = PRE.beta[sel].slice(); draw(); } run(); };
stage.addEventListener("click", () => choose(sel + 1));
stage.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { e.preventDefault(); choose(sel + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); choose(sel - 1); } });
draw();
`;
const css = `<style>.iso-led{fill:var(--anatomy-faint);stroke:none}.iso-led[data-on="1"]{fill:var(--anatomy-lit)}</style>`;
const body = css + k.plateHtml({
  fig: "Fig 3",
  title: "FiLM: the instruction sets the faders",
  hint: "Click or use the arrow keys to press a preset",
  readout: "target: pear · 8 of 512 channels shown",
  keys: [
    { mark: "lit", label: "Faders: each channel's scale (1 + gamma) for the selected fruit; the bright tick marks 1" },
    { mark: "raised", label: "Knobs: each channel's shift (beta); meters: the scale as a level" },
  ],
  caption:
    "Conditioning the vision on the target fruit. The values are from my trained policy: the eight channels of the over-shoulder camera's last ResNet stage whose scale differs most between fruits. For the pear, channels 64, 440 and 224 pass at about 0.6-0.7 while the persimmon mutes them (about 0); the persimmon instead opens channels 370 and 68. Concatenating the target only after the camera features are computed lets the policy ignore it (27% success, 51% wrong fruit); FiLM in every stage gives 97%, never the wrong fruit.",
  body: `<div class="iso-stage" tabindex="0" role="group" aria-label="FiLM mixing desk: arrow keys press the fruit presets">${svg}</div>`,
});
const file = theme === "light" ? "film-desk-light.html" : "film-desk.html";
writeFileSync(join(HERE, file), k.pageHtml({ title: "FiLM: the instruction sets the faders", theme, body, script: kitScript() + live, width: 780 }));
console.log("wrote", file);
