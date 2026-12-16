# Archive Test Results — MUSE-04 Skeleton & Animation Studio

Archive-preparation rerun performed 2026-12-16 (HKT) in the local source
directory, using the project's own scripts from `package.json`
(`"test": "vitest run"`, `"build": "tsc --noEmit && vite build"`).
Environment: Node v24.22.1, npm 10.9.4. No code was edited for this
rerun; had a test failed, the failure would have been reported as-is.

## Unit tests

Command:

```
npm test
```

Exit code: 0

Output (verbatim, timing lines included):

```
> fez-skeleton-animation-studio@0.1.0 test
> vitest run


 RUN  v2.1.9 /home/hatch/workspace/fez-skeleton-animation-studio

 ✓ src/lib/analysis.test.ts (6 tests) 87ms
 ✓ src/adapters/adapters.test.ts (3 tests) 13ms

 Test Files  2 passed (2)
      Tests  9 passed (9)
   Start at  05:29:11
   Duration  4.51s (transform 1.43s, setup 0ms, collect 2.47s, tests 99ms, environment 4ms, prepare 1.49s)
```

Result: 2 test files passed (2), 9 tests passed (9), 0 failed.

## Production build

Command:

```
npm run build
```

Exit code: 0

Output (verbatim):

```
> fez-skeleton-animation-studio@0.1.0 build
> tsc --noEmit && vite build

vite v6.4.6 building for production...
transforming...
✓ 13 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   4.41 kB │ gzip:   1.72 kB
dist/assets/index-BSXnErml.css    4.35 kB │ gzip:   1.44 kB
dist/assets/index-CATCJbXb.js   615.63 kB │ gzip: 159.69 kB

(!) Some chunks are larger than 500 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rollupOptions.output.manualChunks to improve chunking: https://rollupjs.org/configuration-options/#output-manualchunks
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 7.59s
```

Result: `tsc --noEmit` passed and the Vite production build succeeded.
The only warning is the chunk-size warning for the Three.js bundle
(615.63 kB, gzip 159.69 kB); it is not an error. `dist/` is git-ignored
and is not part of the archive push.

## Not rerun for the archive

No browser rerun was performed during archive preparation. Browser and
manual evidence cited in `docs/EVIDENCE.md` is prior delivery evidence
dated 2026-12-16, recorded in `docs/TEST_REPORT.md` and `REPORT.md`.
