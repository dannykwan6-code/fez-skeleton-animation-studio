# Architecture — MUSE-04 Skeleton & Animation Studio

Standalone browser tool (Three.js + TypeScript + Vite, dev port 5174,
preview port 4174 per `vite.config.ts`). It does not modify or share code
with the FEZ Reborn main game. This document describes the actual source
layout as archived on 2026-12-16.

## Layout

```
index.html                  Page shell: three-column UI + timeline (92 lines);
                            loads /src/main.ts as a module (Vite entry,
                            not a standalone single-file build)
src/main.ts                 Application entry (708 lines): scene setup,
                            model loading, bone tree UI, bone selection,
                            skin-weight visualisation, manual bone rotation,
                            animation transport/timeline, info panels,
                            ?demo=1 / ?autotest=1 diagnostic modes
src/style.css               UI styling (113 lines)
src/adapters/types.ts       ModelAdapter / LoadedModel interfaces +
                            extensionOf() helper
src/adapters/gltfAdapter.ts GltfAdapter: GLB/glTF via Three.js
                            GLTFLoader.parseAsync (embedded data-URI
                            buffers only; see limitations)
src/adapters/fezAdapter.ts  FezM009M010Adapter placeholder for .ans/.bsd:
                            throws an explicit "not implemented" error;
                            deliberately does not guess or decode ANS/BSD
src/adapters/index.ts       Adapter registry; first canLoad() match wins
                            (GltfAdapter, then FezM009M010Adapter)
src/adapters/adapters.test.ts  Vitest: adapter routing incl. negative cases
src/lib/analysis.ts         Pure helpers with no Three.js dependency:
                            buildBoneTree, weightColor ramp,
                            computeWeightStats, perVertexWeights,
                            formatSeconds
src/lib/analysis.test.ts    Vitest: bone tree, weight ramp/stats incl.
                            negative controls
scripts/generate_test_glb.py  Procedurally generates the test rig GLB
                            (15 bones, 3 procedural clips) into
                            public/models/test-rig-procedural.glb
public/models/              Generated test GLB (binary; NOT UPLOADED in
                            the archive push — regenerate with the script)
docs/TEST_REPORT.md         Delivery-day test report (2026-12-16)
REPORT.md                   MUSE-04 delivery report (2026-12-16)
vite.config.ts              base './', dev port 5174, preview port 4174
tsconfig.json               strict TypeScript, ES2022, bundler resolution
package.json                name fez-skeleton-animation-studio, version
                            0.1.0, private: true
```

## Data flow

1. A file (picker, drag-and-drop, or the built-in test model fetched from
   `models/test-rig-procedural.glb`) is read as an `ArrayBuffer`.
2. `adapterFor(fileName)` in `src/adapters/index.ts` picks the first
   adapter whose `canLoad()` accepts the extension; unknown extensions
   return `null` and the UI reports an error.
3. The adapter returns a `LoadedModel`: a `THREE.Group` scene (containing
   the `THREE.Bone` hierarchy and `SkinnedMesh` skinning),
   `THREE.AnimationClip[]`, the source name, and non-fatal warnings.
4. `src/main.ts` builds the rest from that contract only: `SkeletonHelper`,
   bone hierarchy tree (via `buildBoneTree` in `src/lib/analysis.ts`),
   bone selection marker, per-bone weight statistics/colouring (via
   `computeWeightStats` / `perVertexWeights` / `weightColor`), manual
   X/Y/Z rotation sliders, and `AnimationMixer`-based clip playback with
   play/pause/stop, timeline scrub, speed and loop controls.

Because the UI depends only on the `ModelAdapter` contract, a future
verified FEZ M009/M010 adapter can be added in `src/adapters/` without
changing the viewer. Until such a verified format spec exists, the
placeholder adapter refuses `.ans`/`.bsd` files with an explicit error.

## Build / test wiring

- `npm run dev` — Vite dev server on port 5174.
- `npm test` — `vitest run` (non-watch) over the two test files above.
- `npm run build` — `tsc --noEmit && vite build`, output to `dist/`
  (git-ignored, not archived).
- `npm run generate:test-glb` — `python3 scripts/generate_test_glb.py`.
