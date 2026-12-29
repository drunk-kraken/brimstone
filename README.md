# Brimstone

**Play it live:** <https://drunk-kraken.github.io/brimstone/>

An elemental physics and thermodynamics sandbox written in **[Blood v0.0.26](https://github.com/anomalyco/blood)** and shipped as a single freestanding WebAssembly module with **zero imports**.

Black powder, lava, acid, oil, wood, sand, ice, fuses and sea. Every grain, flame, heat wave, explosion and 2D light pixel is computed in Blood. Swap the laws of physics live with `provide`.

*by The Drunk Kraken*

## What it shows about Blood v0.0.26

1. **Swappable physics via `service` + `layer` + `provide`.**
   - `Gravity`: `Gravity.Earth`, `Gravity.Vortex` (swirling maelstrom), `Gravity.Invert`, `Gravity.Zero`.
   - `Thermo`: `Thermo.Ambient`, plus wrapping layers `Thermo.Inferno` and `Thermo.Frost` (`needs { Thermo }`) that modify whichever thermodynamic layer sits underneath.
   - `Lens`: `Lens.Albedo` (lit materials + 2D firelight glow), `Lens.Thermal` (live infrared heat-map of the temperature field), `Lens.Xray` (schematic edge view).
   - `Fate`: `Fate.Dice` (deterministic PRNG, swapped for `Fate.Fixed` in unit tests).
2. **Real-time thermodynamics + chemistry.** 15 interacting materials, continuous heat diffusion in °C, phase transitions (Water ↔ Steam / Ice, Lava + Water → Stone + Steam), Acid corrosion, burning fuses, and chain-reaction Gunpowder explosions launching ballistic sparks.
3. **Zero-import WebAssembly.** Built directly with `blood build --emit cdylib --target wasm32-unknown-unknown --release` (~121 KB raw, ~32 KB gzipped, 0 imports, ~2 ms/frame).
4. **Bit-for-bit deterministic.** Same seed + inputs produce the exact same fingerprint across runs.

| File | What it holds |
|---|---|
| [`core/effects.blood`](core/effects.blood) | `Gravity`, `Thermo`, `Lens`, `Fate` services and layers (including wrapping layers) |
| [`core/sim.blood`](core/sim.blood) | 15 materials, heat diffusion, phase changes, explosions and cellular physics |
| [`core/scenes.blood`](core/scenes.blood) | Four built-in scenes: Powder Keg, Volcano, Crucible, Empty |
| [`core/render.blood`](core/render.blood) | Separable 2D glow pass and `Lens` pixel renderer |
| [`core/abi.blood`](core/abi.blood) | Zero-import WebAssembly exports |
| [`core/sim_tests.blood`](core/sim_tests.blood) | 12 unit tests run with `blood test` |
| [`docs/`](docs/) | Static web page and prebuilt `brimstone.wasm` |

## Run it locally

```sh
python3 -m http.server -d docs 8000
```

Then open <http://localhost:8000>.

## Build & test

Requires [Blood v0.0.26](https://github.com/anomalyco/blood/releases/tag/v0.0.26), Clang and `wasm-ld`.

```sh
(cd core && blood test)
tools/build.sh
node tools/smoke.mjs
```

## Learn Blood

- **[Blood Harbor](https://drunk-kraken.github.io/blood-harbor/)** — searchable Blood package index and guides
- **[Blueprint Kits on Whop](https://whop.com/blueprint-kits/?utm_source=harbor&utm_medium=article&utm_campaign=blood-ene)** — Blood v0.0.26 starter templates, AI context packs & upgrade kits (code `BLOODLAUNCH` for 20% off until Jan 11, 2027)
- **[Blueprint Kits on Gumroad](https://blueprintkits.gumroad.com?utm_source=harbor&utm_medium=article&utm_campaign=blood-ene)** — same Blood v0.0.26 kits on Gumroad

## License

[MIT](LICENSE), copyright The Drunk Kraken. The Outfit font is under the [SIL Open Font License](docs/OFL-Outfit.txt).

---

**Unofficial. Not affiliated with Anomaly or the Blood team.**
