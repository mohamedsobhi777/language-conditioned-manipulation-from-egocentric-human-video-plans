// Build the project deck: node build_deck.js  ->  deck.pptx
const path = require("path");
const fs = require("fs");
const pptxgen = require("pptxgenjs");
const SKILL = "/home/mohamed/.claude/skills/synced/80a810f1-1ae4-4e4e-9424-c34c7377f905_04a7f14a-ad4a-4c01-92cd-b14b187da6bc/pptx";
const { applyTheme } = require(`${SKILL}/scripts/apply_theme.js`);
const A = (f) => path.join(__dirname, "assets", f);

const THEME = {
  name: "Fruit bench",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1E2422", lt1: "FFFFFF", dk2: "2F3B36", lt2: "F1F3EF",
    accent1: "D9601F", accent2: "7E9431", accent3: "E39B2D", accent4: "5E7A86", accent5: "9AA39C", accent6: "B23A2E",
    hlink: "D9601F", folHlink: "5E7A86",
  },
};
const HEX = THEME.colors;
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 in
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Language-conditioned manipulation from egocentric human video";
pres.author = "Mohamed Sobhy";
const C = pres.SchemeColor;

// ---- layouts -----------------------------------------------------------------
pres.defineSlideMaster({
  title: "TITLE_DARK", background: { color: C.background1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 1.5, w: 7.0, h: 2.4, fontSize: 40, bold: true, align: "left", color: C.text1, valign: "bottom", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.6, y: 4.1, w: 7.0, h: 1.5, fontSize: 18, align: "left", color: C.text2, valign: "top", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "SECTION_DARK", background: { color: C.background1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 2.6, w: 12.1, h: 1.3, fontSize: 40, bold: true, align: "left", color: C.text1, margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.6, y: 3.95, w: 12.1, h: 1.0, fontSize: 18, align: "left", color: C.text2, margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.4, y: 6.95, w: 0.5, h: 0.3, fontSize: 10, color: C.accent5, align: "right" },
});
pres.defineSlideMaster({
  title: "CONTENT", background: { color: C.background1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.85, fontSize: 32, bold: true, align: "left", color: C.text1, valign: "middle", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 12.4, y: 6.95, w: 0.5, h: 0.3, fontSize: 10, color: C.accent5, align: "right" },
});

// ---- helpers -------------------------------------------------------------------
const T = (slide, text, o) => slide.addText(text, { isTextBox: true, margin: 0, fontSize: 15, color: C.text1, valign: "top", ...o });
const bullets = (slide, items, o) => slide.addText(
  items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1, paraSpaceAfter: 8 } })),
  { isTextBox: true, margin: 0, fontSize: 15, color: C.text1, valign: "top", ...o });
const img = (slide, file, x, y, w, h, extra = {}) => {
  const p = A(file);
  slide.addImage({ path: p, x, y, w, h, objectName: file, ...extra });
};
// Fit an image of pixel size (pw, ph) inside a box, centred.
const fit = (slide, file, pw, ph, x, y, w, h, extra = {}) => {
  const s = Math.min(w/pw, h/ph), iw = pw*s, ih = ph*s;
  img(slide, file, x + (w - iw)/2, y + (h - ih)/2, iw, ih, extra);
};
const placeholder = (slide, label, x, y, w, h) => {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: C.background2 },
    line: { color: C.accent5, width: 1.25, dashType: "dash" }, objectName: `placeholder: ${label}` });
  T(slide, [{ text: "Image to come", options: { bold: true, breakLine: true, color: C.accent5, fontSize: 12 } },
            { text: label, options: { color: C.text2, fontSize: 14 } }],
    { x: x + 0.3, y: y + h/2 - 0.45, w: w - 0.6, h: 0.9, align: "center", valign: "middle" });
};
const card = (slide, x, y, w, h, name) => slide.addShape(pres.shapes.ROUNDED_RECTANGLE, {
  x, y, w, h, rectRadius: 0.08, fill: { color: C.background2 }, line: { color: C.background2 }, objectName: name });
const stat = (slide, value, label, x, y, w, color = C.accent1) => {
  T(slide, value, { x, y, w, h: 1.0, fontSize: 60, bold: true, color, fontFace: THEME.headFontFace });
  T(slide, label, { x, y: y + 1.05, w, h: 0.75, fontSize: 14, color: C.text2 });
};
const chartText = { catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt", legendFontFace: "+mn-lt", titleFontFace: "+mn-lt" };
const chartBase = (title) => ({
  ...chartText, showTitle: !!title, title, titleFontSize: 14, titleColor: HEX.dk2,
  catAxisLabelColor: HEX.dk2, valAxisLabelColor: HEX.accent5, catAxisLabelFontSize: 12, valAxisLabelFontSize: 10,
  valGridLine: { color: "E3E6E1", size: 0.75 }, catGridLine: { style: "none" },
  valAxisMinVal: 0, valAxisMaxVal: 100, valAxisLabelFormatCode: "0\"%\"",
  showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 11, dataLabelColor: HEX.dk1, dataLabelFormatCode: "0\"%\"",
});
let slide;
const content = (title, section) => { slide = pres.addSlide({ masterName: "CONTENT", sectionTitle: section }); slide.addText(title, { placeholder: "title" }); return slide; };
const sectionSlide = (title, sub, section) => {
  pres.addSection({ title: section });
  slide = pres.addSlide({ masterName: "SECTION_DARK", sectionTitle: section });
  slide.addText(title, { placeholder: "title" }); slide.addText(sub, { placeholder: "body" });
  return slide;
};

// ================================================================================
pres.addSection({ title: "Opening" });
slide = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Opening" });
slide.addText("Language-conditioned manipulation from egocentric human video", { placeholder: "title" });
slide.addText("30 phone clips of my own hand teach a simulated Panda to put the named fruit in the bowl", { placeholder: "body" });
fit(slide, "twin_5791.jpg", 728, 640, 8.1, 1.1, 4.6, 4.6);
T(slide, "Left: my clip. Right: the robot replaying it, seen from the same calibrated camera.", { x: 8.1, y: 5.85, w: 4.6, h: 0.6, fontSize: 12, color: C.accent5 });
T(slide, "Mohamed Sobhy  ·  Humanoid robot learning challenge  ·  October 2026", { x: 0.6, y: 6.6, w: 7.0, h: 0.4, fontSize: 13, color: C.accent5 });
slide.addNotes("I filmed my own hand putting a named fruit into a bowl, 30 short clips with an iPhone. From those clips a simulated Franka Panda in ManiSkill3 learns to follow instructions like 'put the mandarin in the bowl'. The image on the right is the key visual: my clip next to the robot replaying it, rendered from my phone's calibrated pose.");

content("What it does, in numbers", "Opening");
stat(slide, "96%", "success on new random layouts (150 episodes)", 0.6, 1.6, 2.8);
stat(slide, "86%", "on layouts measured from my 6 held-out clips", 3.6, 1.6, 2.8);
stat(slide, "0%", "wrong fruit put in the bowl, in every test", 6.6, 1.6, 2.8, C.accent2);
stat(slide, "29/30", "of my clips replayed by the robot in simulation", 9.6, 1.6, 3.1, C.accent2);
card(slide, 0.6, 4.3, 12.1, 2.2, "summary card");
bullets(slide, [
  "Policy: a ResNet-18 on two cameras whose features are conditioned on the target fruit (FiLM), predicting 10-step action chunks",
  "Data: 771 simulated demonstrations generated from 24 of my clips; 6 clips held out for testing",
  "Same demos, other policies: SmolVLA 22%, Diffusion Policy 19%, ACT 13%",
], { x: 0.9, y: 4.6, w: 11.5, h: 1.7, fontSize: 16 });
slide.addNotes("Four numbers carry the result. 96% on random layouts, 86% on layouts measured from my own held-out clips, and the policy never puts the wrong fruit in the bowl. 29 of 30 clips can be replayed by the robot. Larger models trained on the same data do much worse; I come back to why.");

// ================================================================================
sectionSlide("How it works", "From a phone clip to robot demonstrations", "Method");

content("Recording: one phone, one printed board, three fruits", "Method");
fit(slide, "layout_5791.jpg", 540, 960, 0.6, 1.4, 3.0, 5.4);
T(slide, "A frame from my clip 5791, with the detected bowl and fruit; the pear is the target.", { x: 0.6, y: 6.85, w: 3.6, h: 0.4, fontSize: 10, color: C.accent5 });
placeholder(slide, "Fig 1: recording bench (anatomy figure, overhead setup)", 4.0, 1.4, 4.4, 5.4);
bullets(slide, [
  "iPhone 13 Pro Max looking straight down from about 75 cm, portrait 1080p",
  "A ChArUco board printed on A4 defines the table frame; my printer shrank it to 90.6%, which I measured and corrected",
  "Persimmon, nashi pear, mandarin and a bowl; the layout changes every clip",
  "30 clips, 10 per fruit, one fruit into the bowl each; 6 clips held out for testing",
], { x: 8.8, y: 1.5, w: 3.9, h: 5.2, fontSize: 15 });
slide.addNotes("The setup is deliberately simple: a phone overhead, a printed calibration board, three fruits and a bowl. The board is visible in every clip, so each clip is calibrated on its own and the phone could move between clips. I varied the layout every clip so the policy has to find the named fruit by appearance, not by position.");

content("From a phone clip to robot demonstrations", "Method");
const steps = [
  ["Calibrate", "Board in every clip; one focal length for the session", "0.46 px error, camera stable to 1 mm"],
  ["Name the fruit", "OWLv2 boxes, named by appearance learned from my own clips", "30 of 30 clips correct"],
  ["Track the hand", "WiLoR 3D hand joints placed with the calibrated camera", "hand found in 83–100% of each action"],
  ["Grasp and release", "Pinch closest to the target fruit, then to the bowl", "grasp ~2 cm from the fruit"],
  ["Keep the decisions", "Approach, grasp yaw, lift, carry, release, retreat as keyframes", "the robot keeps its own timing"],
  ["Multiply", "Each clip's style replayed in new random layouts", "771 demos from 24 clips"],
];
steps.forEach(([head, body, num], i) => {
  const x = 0.6 + (i % 3)*3.0, y = 1.5 + Math.floor(i/3)*2.75;
  card(slide, x, y, 2.8, 2.5, `step ${i + 1}`);
  slide.addShape(pres.shapes.OVAL, { x: x + 0.25, y: y + 0.25, w: 0.5, h: 0.5, fill: { color: C.accent1 }, line: { color: C.accent1 }, objectName: `step ${i + 1} number` });
  T(slide, String(i + 1), { x: x + 0.25, y: y + 0.25, w: 0.5, h: 0.5, align: "center", valign: "middle", bold: true, color: C.background1, fontSize: 16 });
  T(slide, head, { x: x + 0.9, y: y + 0.25, w: 1.75, h: 0.5, valign: "middle", bold: true, fontSize: 16 });
  T(slide, body, { x: x + 0.25, y: y + 0.9, w: 2.35, h: 0.95, fontSize: 13, color: C.text2 });
  T(slide, num, { x: x + 0.25, y: y + 1.85, w: 2.35, h: 0.5, fontSize: 13, bold: true, color: C.accent1 });
});
fit(slide, "overlay_5802.jpg", 540, 960, 9.85, 1.5, 2.85, 5.25);
T(slide, "Clip 5802: tracked pinch path (yellow), grasp (green), release (blue).", { x: 9.6, y: 6.8, w: 3.3, h: 0.4, fontSize: 10, color: C.accent5 });
slide.addNotes("Six steps turn a clip into robot data. The two that needed most care on my real footage: naming the fruit without a calibration clip, which I solved by learning each fruit's appearance from clips where the target is known; and finding the grasp, where the finger-gap rule failed because my hand enters with the fingers already close, so I use the scene instead: the grasp is where the pinch comes closest to the target fruit.");

content("My clip and the robot's replay, same camera", "Method");
slide.addMedia({ type: "video", path: A("twin_5791.mp4"), x: 0.6, y: 1.4, w: 5.9, h: 5.19,
  cover: "image/jpeg;base64," + fs.readFileSync(A("twin_5791.jpg")).toString("base64"), objectName: "video: twin 5791" });
const gridCrop = A("twin_grid_rows.jpg");
fit(slide, "twin_grid_rows.jpg", 1092, 640, 6.9, 1.4, 5.8, 3.4);
bullets(slide, [
  "The simulator's camera sits at the phone's calibrated pose, with the same focal length",
  "My printed sheet is rendered at its measured size and position: it lines up in both views",
  "29 of 30 clips replay successfully in their measured layouts",
], { x: 6.9, y: 5.05, w: 5.8, h: 1.9, fontSize: 14 });
slide.addNotes("This is the digital twin. The robot executes the keyframes extracted from my clip in the layout measured from my clip, and I render it from exactly where my phone was. The checkerboard lining up in both views is the proof that the calibration and the camera model are right.");

content("Human decisions, robot timing", "Method");
slide.addChart(pres.charts.BAR, [{ name: "Success", labels: ["Raw hand path", "Human keyframes", "Scripted expert"], values: [26, 91, 100] }], {
  x: 0.6, y: 1.4, w: 6.2, h: 4.4, barDir: "col", chartColors: [HEX.accent5, HEX.accent1, HEX.accent4], showLegend: false,
  ...chartBase("Policy success when trained on each kind of demo"), objectName: "chart: learnability" });
T(slide, "Policy with perfect simulator state, so only the demos differ. Development data: public EgoDex clips.", { x: 0.6, y: 5.9, w: 6.2, h: 0.5, fontSize: 11, color: C.accent5 });
placeholder(slide, "Fig 2: keyframe drum (anatomy figure)", 7.2, 1.4, 5.5, 3.2);
bullets(slide, [
  "Replaying my hand frame by frame works (86–92%) but cannot be learned: every clip brings its own start, detours and timing",
  "Keeping only my decisions as object-relative keyframes makes the data learnable",
], { x: 7.2, y: 4.85, w: 5.5, h: 1.9, fontSize: 14 });
slide.addNotes("The central design decision. A raw human path is executable but not learnable: a policy trained on 11 thousand raw replays reaches only 26%, even with perfect state. Reducing each clip to object-relative keyframes keeps what the human decided, where to approach from, how to orient the grasp, how high to carry, and lets the robot handle timing. That jumps to 91%.");

content("Conditioning vision on the target fruit (FiLM)", "Method");
slide.addChart(pres.charts.BAR, [
  { name: "Success", labels: ["Target concatenated after the encoders", "FiLM in every encoder stage"], values: [27.3, 97.7] },
  { name: "Wrong fruit in bowl", labels: ["Target concatenated after the encoders", "FiLM in every encoder stage"], values: [50.8, 0] },
], { x: 0.6, y: 1.4, w: 6.2, h: 4.6, barDir: "col", barGrouping: "clustered", chartColors: [HEX.accent1, HEX.accent6],
  showLegend: true, legendPos: "b", legendFontSize: 12, legendColor: HEX.dk2, ...chartBase("Same ResNet-18 policy, 128 episodes"), objectName: "chart: film ablation" });
placeholder(slide, "Fig 3: FiLM as a mixing desk (anatomy figure)", 7.2, 1.4, 5.5, 3.2);
bullets(slide, [
  "The target fruit sets a scale and shift for every channel of both camera encoders",
  "Concatenating the target after the image is encoded lets the policy ignore it",
  "Same idea as BC-Z and RT-1 (FiLM: Perez et al., 2018)",
], { x: 7.2, y: 4.85, w: 5.5, h: 1.9, fontSize: 14 });
slide.addNotes("Grounding the instruction is the second key decision. If the target is only concatenated after the image features are computed, the network can ignore it and half the time puts the wrong fruit in the bowl. With FiLM the instruction shapes what each camera encoder attends to, from the first stage on. That is the difference between 27% and 98%.");

// ================================================================================
sectionSlide("Results", "Trained on my clips, compared with larger models, and an ablation of the data source", "Results");

content("Trained on my 24 clips", "Results");
slide.addChart(pres.charts.BAR, [{ name: "Success", labels: ["Validation", "New random layouts", "Unseen phrasings", "My held-out layouts"], values: [96.1, 96.0, 95.3, 86.0] }], {
  x: 0.6, y: 1.4, w: 7.4, h: 4.7, barDir: "col", chartColors: [HEX.accent1], showLegend: false,
  ...chartBase("Success, 150 episodes each; wrong fruit 0% in every set"), objectName: "chart: my clips" });
const rows = [["Held-out clip", "Target", "Success"], ["5796", "pear", "76%"], ["5798", "pear", "96%"], ["5801", "persimmon", "92%"],
              ["5809", "persimmon", "100%"], ["5816", "mandarin", "96%"], ["5819", "mandarin", "56%"]];
slide.addTable(rows.map((r, i) => r.map((c) => ({ text: c, options: { bold: i === 0, color: i === 0 ? C.text2 : C.text1, fill: { color: i === 0 ? C.background2 : C.background1 } } }))), {
  x: 8.5, y: 1.5, w: 4.2, colW: [1.5, 1.6, 1.1], fontSize: 13, fontFace: THEME.bodyFontFace, border: { type: "solid", color: "E3E6E1", pt: 0.75 }, rowH: 0.42, objectName: "table: held-out layouts" });
T(slide, "Clip 5819 is crowded: the mandarin sits 5.8 cm from the pear. A first run gave 73%: my code clamped each object into the work area separately and pushed a fruit into the bowl; layouts are now moved as a whole.", { x: 8.5, y: 4.65, w: 4.2, h: 1.9, fontSize: 12, color: C.text2 });
slide.addNotes("On random layouts the policy trained on my clips matches the development run at 96%, and it handles instructions phrased in ways it never saw. On the six layouts measured from held-out clips it reaches 86%; the crowded clip 5819 is the hardest. I report the first, buggy 73% too: clamping objects one by one had pushed a fruit into the bowl.");

content("Policies compared on the same 771 demos", "Results");
slide.addChart(pres.charts.BAR, [
  { name: "Success", labels: ["FiLM ResNet-18 (ours)", "SmolVLA, 450M", "Diffusion Policy", "ACT"], values: [97.3, 22.0, 19.3, 13.3] },
  { name: "Wrong fruit in bowl", labels: ["FiLM ResNet-18 (ours)", "SmolVLA, 450M", "Diffusion Policy", "ACT"], values: [0, 6.7, 52.0, 16.0] },
], { x: 0.6, y: 1.4, w: 7.8, h: 4.9, barDir: "col", barGrouping: "clustered", chartColors: [HEX.accent1, HEX.accent6],
  showLegend: true, legendPos: "b", legendFontSize: 12, legendColor: HEX.dk2, ...chartBase("New random layouts, 150 episodes each"), objectName: "chart: policies" });
bullets(slide, [
  "Same demonstrations for all four; demos generated from public EgoDex clips",
  "SmolVLA reads the instruction but grounds it weakly with this little data, and favours the pear",
  "ACT and Diffusion Policy get the target only as a one-hot in the robot state, the same weakness as concatenation",
  "Temporal ensembling did not help ACT (10.7% vs 13.3%)",
], { x: 8.8, y: 1.5, w: 3.9, h: 5.0, fontSize: 14 });
slide.addNotes("With identical data, a small FiLM-conditioned network beats a 450M VLA and the two standard lerobot baselines by a wide margin. The failure mode of the others is grounding: they put the wrong fruit in the bowl or favour one fruit. These policies were trained on demos generated from public EgoDex clips, during development; the comparison is like for like.");

content("Does my data matter? Ablation of the demo source", "Results");
slide.addChart(pres.charts.BAR, [
  { name: "No human (scripted expert)", labels: ["New random layouts", "My held-out layouts", "Crowded layouts"], values: [90.0, 84.0, 85.3] },
  { name: "EgoDex video, 38 clips", labels: ["New random layouts", "My held-out layouts", "Crowded layouts"], values: [97.3, 96.0, 86.7] },
  { name: "My video, 24 clips", labels: ["New random layouts", "My held-out layouts", "Crowded layouts"], values: [96.0, 86.0, 88.0] },
], { x: 0.6, y: 1.4, w: 7.8, h: 4.9, barDir: "col", barGrouping: "clustered", chartColors: [HEX.accent5, HEX.accent4, HEX.accent1],
  showLegend: true, legendPos: "b", legendFontSize: 12, legendColor: HEX.dk2, ...chartBase("Success, 150 episodes per bar, 771 demos each"), valAxisMinVal: 50, objectName: "chart: ablation" });
bullets(slide, [
  "Human demonstrations beat the scripted expert by 6–7 points on random layouts",
  "Almost all of it is the pear, the one non-round fruit: 76% → 88–94%; varied human grasps make the policy robust to how it lies",
  "No clear difference on crowded layouts",
  "38 EgoDex styles beat my 24 on unseen layouts: more distinct clips help",
], { x: 8.8, y: 1.5, w: 3.9, h: 5.0, fontSize: 14 });
slide.addNotes("The ablation a sharp reviewer would ask for. Same policy, same number of demos; only where the demonstrations come from changes. Human data helps measurably, mostly by diversifying how the non-round pear is grasped. It does not help on crowded layouts, and more distinct human clips help more. Differences under about 5 points are within noise.");

content("Rollouts on new layouts", "Results");
slide.addMedia({ type: "video", path: A("policy_rollouts.mp4"), x: 0.6, y: 1.5, w: 12.1, h: 2.27,
  cover: "image/jpeg;base64," + fs.readFileSync(A("policy_rollouts.jpg")).toString("base64"), objectName: "video: policy rollouts" });
T(slide, "FiLM policy trained on my clips: four environments with random layouts and instructions.", { x: 0.6, y: 3.85, w: 12.1, h: 0.4, fontSize: 12, color: C.accent5 });
fit(slide, "smolvla_rollouts.jpg", 2560, 480, 0.6, 4.45, 12.1, 2.27);
T(slide, "SmolVLA on the same task and demos: 22% success.", { x: 0.6, y: 6.8, w: 12.1, h: 0.4, fontSize: 12, color: C.accent5 });
slide.addNotes("Top: the policy trained on my clips, live rollouts in four environments. Bottom: SmolVLA after 30k fine-tuning steps on the same demonstrations.");


content("One clip, three robots", "Results");
slide.addMedia({ type: "video", path: A("robots4.mp4"), x: 0.6, y: 1.4, w: 8.4, h: 3.67,
  cover: "image/jpeg;base64," + fs.readFileSync(A("robots4.jpg")).toString("base64"), objectName: "video: three robots" });
T(slide, "My clip 5802 and the same keyframes on three arms, all rendered from my phone's calibrated camera.", { x: 0.6, y: 5.15, w: 8.4, h: 0.4, fontSize: 11, color: C.accent5 });
const robotRows = [["Robot", "My layouts", "Random"], ["Franka Panda", "100%", "100%"], ["xArm6 + Robotiq", "100%", "100%"], ["WidowX AI", "100%", "100%"]];
slide.addTable(robotRows.map((r, i) => r.map((c) => ({ text: c, options: { bold: i === 0, color: i === 0 ? C.text2 : C.text1, fill: { color: i === 0 ? C.background2 : C.background1 } } }))), {
  x: 9.3, y: 1.45, w: 3.4, colW: [1.5, 0.95, 0.95], fontSize: 11, fontFace: THEME.bodyFontFace, border: { type: "solid", color: "E3E6E1", pt: 0.75 }, rowH: 0.4, objectName: "table: robots" });
bullets(slide, [
  "The keyframes are embodiment-agnostic: where to approach from, the grasp angle, heights, release",
  "Each arm only translates the command: end-effector control, or my own GPU inverse kinematics for the WidowX",
  "A small arm keeps my style but caps my carry height to its reach",
], { x: 9.3, y: 3.55, w: 3.4, h: 3.4, fontSize: 13 });
slide.addNotes("The data I collected is not tied to one robot. The same object-relative keyframes drive a Franka Panda, an xArm6 with a Robotiq gripper and a WidowX AI, with 100% replay success on all of them. The WidowX needed three embodiment fixes: inverse kinematics in its own base frame, its gripper's command convention, and a lower carry height because it cannot reach far bowls with the gripper pointing down from high up.");

content("150× faster than the VLA, and more successful", "Results");
slide.addChart(pres.charts.BAR, [{ name: "calls per second", labels: ["FiLM, optimised", "FiLM, fp32", "ACT", "SmolVLA", "Diffusion Policy"], values: [1449, 543, 238, 9.7, 1.16] }], {
  x: 0.6, y: 1.4, w: 7.6, h: 5.0, barDir: "bar", chartColors: [HEX.accent1, HEX.accent1, HEX.accent5, HEX.accent5, HEX.accent5], invertedColors: [HEX.accent1],
  ...chartText, showTitle: true, title: "Policy calls per second, batch 1, RTX 4090 Laptop (log scale)", titleFontSize: 14, titleColor: HEX.dk2,
  catAxisLabelColor: HEX.dk2, valAxisLabelColor: HEX.accent5, catAxisLabelFontSize: 12, valAxisLabelFontSize: 10, valAxisLogScaleBase: 10, valAxisMinVal: 1, valAxisMaxVal: 10000, valAxisLabelFormatCode: "#,##0",
  valGridLine: { color: "E3E6E1", size: 0.75 }, catGridLine: { style: "none" }, catAxisOrientation: "maxMin",
  showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 11, dataLabelColor: HEX.dk1, dataLabelFormatCode: "#,##0.#\"/s\"", showLegend: false, objectName: "chart: speed" });
stat(slide, "0.69 ms", "per action chunk for the optimised FiLM policy (25M parameters)", 8.7, 1.5, 4.0);
stat(slide, "2.7×", "from half precision, channels-last and torch.compile alone", 8.7, 3.3, 4.0, C.accent2);
T(slide, "SmolVLA (450M) takes 104 ms per call and Diffusion Policy 865 ms (100 denoising steps).", { x: 8.7, y: 5.3, w: 4.0, h: 1.0, fontSize: 13, color: C.text2 });
slide.addNotes("Speed matters on a robot. The small FiLM policy predicts a chunk of actions in 1.8 ms, and 0.69 ms after optimisation: half precision, channels-last memory layout and torch.compile. That is 150 times faster per call than SmolVLA, while being four times more successful on this task.");

content("A world model of my task: where it can be trusted", "Results");
fit(slide, "wm_fidelity.png", 1760, 640, 0.6, 1.35, 12.1, 4.4);
const wmStats = [["2.0 s", "trusted horizon: median fruit error under 1 cm"], ["89%", "episode outcome predicted correctly (AUC 0.97); a kinematic rule gets 84%"], ["9×", "error of its most-disagreeing predictions vs its most-agreeing, at 1 s"]];
wmStats.forEach(([v, l], i) => {
  T(slide, v, { x: 0.6 + i*4.1, y: 5.85, w: 1.5, h: 0.6, fontSize: 28, bold: true, color: C.accent1, fontFace: THEME.headFontFace });
  T(slide, l, { x: 2.1 + i*4.1, y: 5.85, w: 2.5, h: 0.9, fontSize: 12, color: C.text2 });
});
slide.addNotes("An action-conditioned ensemble world model trained on rollouts of my 24 training clips, tested on the styles of my 6 held-out clips. It predicts the fruit within 1 cm for 2 seconds, predicts whole-episode success 89% of the time, and its ensemble disagreement tells you when not to trust it, up to about 2 seconds. Past that the error grows and the disagreement stops tracking it, which is why running a 20-second policy inside it to rank policies failed.");

content("The world model imagining held-out episodes", "Results");
slide.addMedia({ type: "video", path: A("wm_imagination.mp4"), x: 0.6, y: 1.4, w: 12.1, h: 4.23,
  cover: "image/jpeg;base64," + fs.readFileSync(A("wm_imagination.jpg")).toString("base64"), objectName: "video: world model imagination" });
T(slide, "Given only the first state and the actions, the model imagines 12 s of the episode (orange; faint lines: the five ensemble members) against the simulator (black). Right: it correctly predicts a failure.", { x: 0.6, y: 5.85, w: 12.1, h: 0.8, fontSize: 13, color: C.text2 });
slide.addNotes("Top-down view, open loop: the model sees the real state only at the start and then imagines the whole episode from the actions. It follows the fruit into the bowl in the two successful episodes and predicts the third one fails.");

// ================================================================================
sectionSlide("What I tried and dropped", "Each with what I measured before stopping", "Dropped");

content("Live phone teleoperation", "Dropped");
placeholder(slide, "Screenshot: HandTeleop iPhone app tracking my hand", 0.6, 1.4, 3.0, 5.4);
fit(slide, "teleop_window_final.jpg", 1312, 688, 3.9, 1.4, 5.0, 2.62);
T(slide, "Teleoperation window: robot cameras, a top view and where my hand is in the phone's view.", { x: 3.9, y: 4.1, w: 5.0, h: 0.5, fontSize: 11, color: C.accent5 });
bullets(slide, [
  "An iPhone app I wrote streams ARKit + LiDAR hand joints to the simulator at 30 Hz",
  "Tracking was good: 2.6 mm jitter, depth missing in 0.3% of frames",
  "Teleoperating was not: the phone's view was smaller than the motion needed, and height is hard to judge from one view",
  "Scale, smoothing, re-anchoring and a top view did not make it practical in time",
], { x: 9.2, y: 1.5, w: 3.5, h: 5.3, fontSize: 13 });
T(slide, "Why it matters: robot-native demos would remove retargeting altogether.", { x: 3.9, y: 4.85, w: 5.0, h: 1.0, fontSize: 14, italic: true, color: C.text2 });
slide.addNotes("I built a phone teleoperation system: the iPhone tracks my hand with ARKit and LiDAR and drives the simulated arm live. The tracking was good, but controlling the robot this way was too hard to record useful demonstrations in the time available.");

content("Five-finger Inspire hand", "Dropped");
fit(slide, "dexhand_upright_wrist_hits_table.jpg", 1680, 945, 0.6, 1.4, 6.0, 3.38);
fit(slide, "dexhand_scripted_grasp_probe.jpg", 1280, 960, 6.9, 1.4, 4.5, 3.38);
T(slide, "Retargeted EgoDex hands (left) and a scripted grasp probe (right).", { x: 0.6, y: 4.85, w: 10.8, h: 0.4, fontSize: 11, color: C.accent5 });
bullets(slide, [
  "Goal: transfer the whole hand, wrist and five fingers, instead of a pinch point",
  "Retargeting works: palm frames match exactly; finger joints from the simulator's own kinematics",
  "Grasping does not: 0 of 8 replays and 0 of 300 scripted grasp geometries lifted a fruit; the hand pushes small fruit away",
], { x: 0.6, y: 5.35, w: 12.1, h: 1.6, fontSize: 14 });
slide.addNotes("I tried to transfer the full hand to a five-finger Inspire hand. Orientation and finger retargeting worked, and I fixed several embodiment problems along the way, but no grasp geometry could lift these small fruits in this simulator, so I stopped.");

content("Also dropped", "Dropped");
const dropped = [
  ["PICO headset", "Not pursued", "Metric hand tracking, but phone tracking was not the bottleneck: grasps land ~2 cm from the fruit and 29/30 clips replay. More clips mattered more."],
  ["Sentence-encoder instructions", "0.66 vs 0.63", "MiniLM put 'tangerine' closer to 'pear' than to 'mandarin', and barely separated 'in the bowl' from 'next to it' (0.95 vs 0.96)."],
  ["SO-100 arm", "0.39 m reach", "LeRobot's 5-joint arm cannot cover a 30 x 40 cm table with an 18 cm bowl; it would need the whole scene scaled down."],
  ["Temporal ensembling for ACT", "10.7% vs 13.3%", "The ACT paper's chunk averaging made no difference on this task."],
];
dropped.forEach(([head, num, body], i) => {
  const x = 0.6 + (i % 2)*6.15, y = 1.45 + Math.floor(i/2)*2.75;
  card(slide, x, y, 5.95, 2.5, `dropped ${i + 1}`);
  T(slide, head, { x: x + 0.3, y: y + 0.25, w: 2.9, h: 0.6, bold: true, fontSize: 17 });
  T(slide, num, { x: x + 3.2, y: y + 0.2, w: 2.5, h: 0.6, bold: true, fontSize: 20, color: C.accent1, align: "right", fontFace: THEME.headFontFace });
  T(slide, body, { x: x + 0.3, y: y + 1.0, w: 5.35, h: 1.3, fontSize: 14, color: C.text2 });
});
slide.addNotes("Four smaller dead ends, each stopped on a measurement rather than a hunch.");

// ================================================================================
pres.addSection({ title: "Closing" });
slide = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Closing" });
slide.addText("Limitations and next steps", { placeholder: "title" });
slide.addText("Simulation only, three stand-in fruit meshes, keyword-level language, one person at one table. Heights from a top-down phone are noisy.", { placeholder: "body" });
bullets(slide, [
  "More of my clips: does success keep rising as my clip count grows?",
  "Textures from my video on the simulated fruit and bowl: a closer digital twin",
  "RL fine-tuning in GPU-parallel simulation, aimed at crowded layouts (88%)",
  "Use the world model for short-horizon planning, where it is trusted (2 s)",
  "Metric hand tracking from a headset (PICO) to remove height noise",
], { x: 8.1, y: 1.6, w: 4.6, h: 4.6, fontSize: 16, color: C.text1 });
slide.addNotes("What this does not show yet, and what I would do next with more time.");

// ---- write ----------------------------------------------------------------------
(async () => {
  const out = path.join(__dirname, "deck.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("wrote", out);
})();
