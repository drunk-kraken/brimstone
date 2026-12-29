import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const bytes = readFileSync(new URL("../docs/brimstone.wasm", import.meta.url));
const mod = new WebAssembly.Module(bytes);
assert.equal(WebAssembly.Module.imports(mod).length, 0, "module must have zero imports");
const e = new WebAssembly.Instance(mod, {}).exports;
e.__wasm_call_ctors?.();

const run = (seed) => {
  const h = e.brim_new(160, 90, seed);
  e.brim_step(h, 0, 0, 40);
  const f = e.brim_fingerprint(h) >>> 0;
  e.brim_drop(h);
  return f;
};
assert.equal(run(42), run(42), "deterministic fingerprint");
assert.notEqual(run(42), run(43), "different seeds diverge");

const W = 240, H = 135;
const h = e.brim_new(W, H, 13);
const buf = e.blood_alloc(W * H * 4, 16) >>> 0;
const t0 = performance.now();
for (let i = 0; i < 60; i++) {
  e.brim_step(h, 0, 0, 1);
  e.brim_render(h, buf, W * H, 0);
}
const ms = (performance.now() - t0) / 60;
const px = new Uint32Array(e.memory.buffer, buf, W * H);
assert.ok(px.every((p) => (p >>> 24) === 255), "all pixels opaque");
// Let fuse detonate the powder kegs
e.brim_step(h, 0, 0, 120);
const booms = e.brim_stat(h, 3);
assert.ok(booms > 0, "powder keg scene should detonate");
e.brim_drop(h);
console.log(`ok: ${(bytes.length / 1024).toFixed(1)} KB wasm, 0 imports, ${ms.toFixed(2)} ms/frame at ${W}x${H}, explosions=${booms}`);
