# Evidence — MUSE-04 Skeleton & Animation Studio

Compiled 2026-12-16 (HKT) for the public archive. Evidence is separated
by kind; prior delivery evidence is dated and attributed as such and is
not presented as an archive-day rerun.

## Implemented

Per `REPORT.md` (delivery report, 2026-12-16) and the source tree as
archived: standalone Three.js + TypeScript + Vite tool (dev port 5174)
with GLB/glTF loading (picker, drag-and-drop, built-in procedural test
rig), OrbitControls 3D preview, toggleable `SkeletonHelper`, searchable
bone hierarchy tree, bone info (name/index/parent/children/positions/
rotation) and selection marker, skin-weight visualisation with
statistics, manual X/Y/Z bone rotation sliders with reset, animation
clip list, play/pause/stop, timeline scrub, playback speed and loop,
and a model/skeleton/animation info panel. `ModelAdapter` interface and
registry are reserved for M009/M010; the `FezM009M010Adapter` placeholder
refuses `.ans`/`.bsd` and does not guess-decode ANS/BSD. The test rig is
procedurally generated (`scripts/generate_test_glb.py`), not original
FEZ animation. See `docs/ARCHITECTURE.md` for the module layout.

## Unit-tested

Archive-preparation rerun, 2026-12-16 (HKT), Node v24.22.1 / npm 10.9.4:

- Command: `npm test` (runs `vitest run`, non-watch)
- Exit code: 0
- Result: Test Files 2 passed (2); Tests 9 passed (9); 0 failed
  (`src/lib/analysis.test.ts` 6 tests, `src/adapters/adapters.test.ts`
  3 tests, including negative controls: orphan bone becomes root,
  uninfluenced bone statistics all zero, `.ans`/`.bsd` routed to the
  placeholder which explicitly refuses, unknown extension → null).
- Build, same day: `npm run build` (`tsc --noEmit && vite build`),
  exit code 0, 13 modules transformed; only a chunk-size warning
  (615.63 kB / gzip 159.69 kB).

Full verbatim output: `docs/TEST-RESULTS-ARCHIVE.md`.

Prior delivery evidence (2026-12-16, `docs/TEST_REPORT.md`): the same
suite was reported 9/9 passed and the production build successful on
delivery day.

## Browser-tested

Prior delivery evidence only (2026-12-16, `docs/TEST_REPORT.md`); no
browser rerun was performed for the archive. Headless Chromium
(SwiftShader WebGL) against the production build via `?autotest=1`
reported all checks passed: test GLB loaded (15 bones, 336 vertices,
168 triangles, 3 clips), `SkeletonHelper` present, bone `UpperArm_L`
selected, weight statistics 24/336 influenced vertices with max weight
1.000, manual 45° rotation changed the pose, play advanced time to
0.5s, pause held, stop returned time to 0, and no page console errors
were recorded (`"error":null`).

## Manually verified

Prior delivery evidence only (2026-12-16, `REPORT.md` /
`docs/TEST_REPORT.md`): the demo screenshot `docs/screenshot-demo.png`
(`?demo=1`) was visually inspected on delivery day and showed the
skeleton, weight colouring, highlighted tree selection, info panel and
timeline rendering as expected. No manual verification on the user's
Windows/Dell machine is recorded.

## Not tested

- Real external GLB character files (e.g. Blender exports) — only the
  built-in procedural test rig was used in recorded verification.
- The user's Windows/Dell machine and real-GPU browsers.
- Performance (FPS/memory) on real hardware — no measurement recorded.
- Morph targets, unusual glTF extensions, and multi-skin models beyond
  the documented bone-ordering behaviour — unconfirmed.
- Browser behaviour at archive time — no archive-day browser rerun.

## Known limitations

- `.gltf` with external `.bin`/texture references is unsupported; use
  GLB (embedded data-URI resources only).
- Manual adjustment is rotation sliders only; no IK, no
  translation/scale editing, no gizmo.
- Weight visualisation overwrites materials/vertex colours while
  enabled; reload to restore.
- No bone rename/export, pose saving, clip editing, model comparison,
  or non-glTF formats. FEZ ANS/BSD decoding is intentionally not
  implemented.
- Full list: `docs/LIMITATIONS-AND-UNTESTED.md`.

## NOT UPLOADED binary inventory

The archive push contains UTF-8 text files only. Every binary file in
the source tree (excluding `node_modules/` and `dist/`, which are
git-ignored build/dependency output) is excluded from the push and
listed here. **NOT UPLOADED means only that the file is excluded from
the archive push; it does not mean the file was verified.**

| Relative path | Size (bytes) | SHA-256 |
|---|---:|---|
| `docs/screenshot-demo.png` | 219363 | `3bfe86cfa30aaca22ae675f5fe72c0a10411433f8d631150dce88aad81d82fdc` |
| `public/models/test-rig-procedural.glb` | 25088 | `3f4792ad3e21ba8f73cb7df80bf475f0a4b5d965f119d2de0108420d764ff239` |

Total: 2 binary files NOT UPLOADED. The GLB can be regenerated locally
with `python3 scripts/generate_test_glb.py`; the screenshot is the
delivery-day `?demo=1` capture referenced by `README.md` and
`docs/TEST_REPORT.md`, and its README link will not resolve in the
archive.
