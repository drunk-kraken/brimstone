// Host side of core/abi.blood. JavaScript only forwards pointer input and blits pixels;
// every grain, flame, heat wave, explosion and pixel is computed in Blood v0.0.26 WebAssembly.

const W = 240;
const H = 135;

const MATERIALS = [
  { id: 3,  name: "Sand",    color: "#dab270" },
  { id: 4,  name: "Water",   color: "#2296e0" },
  { id: 6,  name: "Lava",    color: "#ff6618" },
  { id: 10, name: "Powder",  color: "#525260" },
  { id: 7,  name: "Fire",    color: "#ffaa22" },
  { id: 11, name: "Acid",    color: "#4be852" },
  { id: 5,  name: "Oil",     color: "#6b4d78" },
  { id: 2,  name: "Wood",    color: "#8c5732" },
  { id: 1,  name: "Stone",   color: "#626a7a" },
  { id: 14, name: "Fuse",    color: "#c8905c" },
  { id: 13, name: "Ice",     color: "#90e4fc" },
  { id: 0,  name: "Erase",   color: "#182030" },
];

const SCENES = ["Powder Keg", "Volcano", "Crucible", "Empty"];
const GRAVS = ["Earth", "Vortex", "Invert", "Zero"];
const THERMOS = ["Ambient", "Inferno", "Frost"];
const LENSES = ["Albedo", "Thermal", "Xray"];
const BRUSHES = [
  { label: "S", r: 2 },
  { label: "M", r: 5 },
  { label: "L", r: 10 },
];

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

function clampInt(v, lo, hi, dflt) {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) && n >= lo && n <= hi ? n : dflt;
}

const state = {
  scene: clampInt(params.get("scene"), 0, 3, 0),
  grav: clampInt(params.get("grav"), 0, 3, 0),
  thermo: clampInt(params.get("thermo"), 0, 2, 0),
  lens: clampInt(params.get("lens"), 0, 2, 0),
  mat: 6, // Lava by default so first click is immediately exciting
  brushIdx: 1,
  paused: false,
  seed: clampInt(params.get("seed"), 0, 2 ** 32 - 1, 13),
};

const canvas = $("view");
const ctx = canvas.getContext("2d");
canvas.width = W;
canvas.height = H;
const img = ctx.createImageData(W, H);

let e, world, buf, wasmKB = 0;
let drawing = false;
let lastPt = null;
let fps = 60;
let lastTime = performance.now();

async function boot() {
  const res = await fetch("brimstone.wasm");
  if (!res.ok) throw new Error("Failed to load brimstone.wasm (" + res.status + ")");
  const bytes = await res.arrayBuffer();
  wasmKB = Math.round(bytes.byteLength / 1024);
  const { instance } = await WebAssembly.instantiate(bytes, {});
  e = instance.exports;
  e.__wasm_call_ctors?.();

  world = e.brim_new(W, H, state.seed);
  if (!world) throw new Error("Could not create Brimstone world");
  if (state.scene !== 0) e.brim_scene(world, state.scene, state.seed);
  buf = e.blood_alloc(W * H * 4, 16) >>> 0;

  buildUi();
  bindInput();
  syncUi();
  renderOnce();
  $("loading").classList.add("done");

  window.brimstone = {
    state,
    ready: true,
    setScene,
    setGravity,
    setThermo,
    setLens,
    setMat,
    paint: (x, y, r, m) => e.brim_paint(world, x, y, r, m),
    paintLine: (x0, y0, x1, y1, r, m) => e.brim_line(world, x0, y0, x1, y1, r, m),
    step: (n = 1) => { e.brim_step(world, state.grav, state.thermo, n); renderOnce(); syncStats(); },
    stat: (i) => e.brim_stat(world, i),
    fingerprint: () => e.brim_fingerprint(world) >>> 0,
  };

  requestAnimationFrame(loop);
}

function buildUi() {
  const matsEl = $("mats");
  for (const m of MATERIALS) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.mat = String(m.id);
    b.innerHTML = `<span class="sw" style="background:${m.color}"></span>${m.name}`;
    b.onclick = () => setMat(m.id);
    matsEl.appendChild(b);
  }

  const mkGroup = (el, items, getter, setter, hotIndices = []) => {
    items.forEach((label, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      if (hotIndices.includes(i)) b.classList.add("hot");
      b.onclick = () => setter(i);
      el.appendChild(b);
    });
  };

  mkGroup($("scenes"), SCENES, () => state.scene, setScene);
  mkGroup($("gravs"), GRAVS, () => state.grav, setGravity, [1, 2]);
  mkGroup($("thermos"), THERMOS, () => state.thermo, setThermo, [1]);
  mkGroup($("lenses"), LENSES, () => state.lens, setLens, [1]);

  $("brush").onclick = () => {
    state.brushIdx = (state.brushIdx + 1) % BRUSHES.length;
    syncUi();
  };
  $("pause").onclick = () => {
    state.paused = !state.paused;
    syncUi();
  };
  $("reset").onclick = () => {
    state.seed = (state.seed + 1) >>> 0;
    e.brim_scene(world, state.scene, state.seed);
    renderOnce();
    syncUi();
  };
}

function setMat(id) { state.mat = id; syncUi(); }
function setScene(i) {
  state.scene = i;
  e.brim_scene(world, state.scene, state.seed);
  renderOnce();
  syncUi();
}
function setGravity(i) { state.grav = i; syncUi(); }
function setThermo(i) { state.thermo = i; syncUi(); }
function setLens(i) { state.lens = i; renderOnce(); syncUi(); }

function syncUi() {
  for (const b of $("mats").children) {
    b.setAttribute("aria-pressed", String(Number(b.dataset.mat) === state.mat));
  }
  const syncGrp = (el, active) => {
    [...el.children].forEach((b, i) => b.setAttribute("aria-pressed", String(i === active)));
  };
  syncGrp($("scenes"), state.scene);
  syncGrp($("gravs"), state.grav);
  syncGrp($("thermos"), state.thermo);
  syncGrp($("lenses"), state.lens);
  $("brush").textContent = "Brush: " + BRUSHES[state.brushIdx].label;
  $("pause").textContent = state.paused ? "Resume" : "Pause";
  $("pause").setAttribute("aria-pressed", String(state.paused));

  const th = state.thermo === 0
    ? "Thermo.Ambient"
    : `Thermo.Ambient, Thermo.${THERMOS[state.thermo]}`;
  $("provide").textContent = `provide { Gravity.${GRAVS[state.grav]}, ${th}, Lens.${LENSES[state.lens]} }`;
  syncStats();
}

function syncStats() {
  if (!e || !world) return;
  const maxT = Math.round(e.brim_stat(world, 2));
  const active = Math.round(e.brim_stat(world, 1));
  const cells = active >= 1000 ? (active / 1000).toFixed(1) + "k" : String(active);
  $("stats").textContent = `${wasmKB} KB · 0 imports · ${cells} cells · ${maxT}°C`;
}

function toGrid(ev) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((ev.clientX - rect.left) / rect.width) * W);
  const y = Math.floor(((ev.clientY - rect.top) / rect.height) * H);
  return { x: Math.max(0, Math.min(W - 1, x)), y: Math.max(0, Math.min(H - 1, y)) };
}

function bindInput() {
  canvas.addEventListener("pointerdown", (ev) => {
    canvas.setPointerCapture(ev.pointerId);
    drawing = true;
    const pt = toGrid(ev);
    lastPt = pt;
    const r = BRUSHES[state.brushIdx].r;
    e.brim_paint(world, pt.x, pt.y, r, state.mat);
    if (state.paused) renderOnce();
  });
  canvas.addEventListener("pointermove", (ev) => {
    if (!drawing) return;
    const pt = toGrid(ev);
    const r = BRUSHES[state.brushIdx].r;
    if (lastPt) {
      e.brim_line(world, lastPt.x, lastPt.y, pt.x, pt.y, r, state.mat);
    } else {
      e.brim_paint(world, pt.x, pt.y, r, state.mat);
    }
    lastPt = pt;
    if (state.paused) renderOnce();
  });
  const stop = () => { drawing = false; lastPt = null; };
  canvas.addEventListener("pointerup", stop);
  canvas.addEventListener("pointercancel", stop);

  window.addEventListener("keydown", (ev) => {
    if (ev.code === "Space") { ev.preventDefault(); $("pause").click(); }
    else if (ev.key === "r" || ev.key === "R") $("reset").click();
    else if (ev.key === "b" || ev.key === "B") $("brush").click();
    else if (ev.key === "1") setScene(0);
    else if (ev.key === "2") setScene(1);
    else if (ev.key === "3") setScene(2);
    else if (ev.key === "4") setScene(3);
  });
}

function renderOnce() {
  e.brim_render(world, buf, W * H, state.lens);
  const view = new Uint8ClampedArray(e.memory.buffer, buf, W * H * 4);
  img.data.set(view);
  ctx.putImageData(img, 0, 0);
}

let frameCount = 0;
function loop(now) {
  const dt = now - lastTime;
  lastTime = now;
  if (dt > 0) fps = fps * 0.9 + (1000 / dt) * 0.1;

  if (!state.paused) {
    e.brim_step(world, state.grav, state.thermo, 1);
    renderOnce();
  }
  frameCount++;
  if ((frameCount & 7) === 0) syncStats();
  requestAnimationFrame(loop);
}

boot().catch((err) => {
  $("loading").textContent = "Error: " + err.message;
  console.error(err);
});
