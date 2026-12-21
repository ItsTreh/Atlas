# Performance log

Kept by the nightly break-and-fix run, so each run builds on the last one.
Newest entry first. Each entry: date, PR, what was measured and how (tool,
viewport, runs averaged), the numbers before and after, and every idea
tried, including the ones that gave no real gain and were dropped, so no
run tries them again.

Measurements come from the page opened from `file://` in headless Chromium
(swiftshader WebGL), so absolute numbers are lower than on a real machine;
compare runs only with the same method.

## Method

Scripts live outside the repo (the run's scratch folder); this is what they
do, so a later run can rebuild them.

- **Browser:** Playwright's Chromium, headless, `--use-angle=swiftshader
  --enable-unsafe-swiftshader`, 1440 × 900, device scale 1, a 4-core
  container. Each run is a fresh browser and profile. `main` is measured
  from a worktree beside the branch, in the same session, alternating.
- **Load:** open `index.html` from `file://`. An init script records
  `first-paint` / `first-contentful-paint`, DOMContentLoaded, load, the
  first `drawElements` into the default framebuffer (**first draw**: the
  body's first frame is issued) and the next `requestAnimationFrame` after
  it (**first frame**: the main thread is free again, the frame shown).
  Script and task time from CDP `Performance.getMetrics` at that point.
  Memory: CDP `Runtime.getHeapUsage` after a forced GC, `usedSize +
  backingStorageSize` (typed-array buffers move between the two depending
  on how they are made, so only the sum compares). Size: every file the
  page requests.
- **Stage change:** four muscles selected, pointer parked in a corner,
  then `Stages.go("measure")`; rAF intervals and CDP task time over 2.6 s.
- **Targets interaction (Refine):** six clicks on a muscle, timed from
  `pointerdown` to the selection's change and to the end of the next
  sculpture draw; frame intervals while the pointer moves over the body;
  draws while the selection breathes with the pointer away; median of 15
  `routine.generate()` calls.
- **Breathing cost:** Refine, nothing selected vs two muscles selected,
  pointer away, 6 s each: frames drawn, main-thread busy %, CPU cores
  busy (`os.cpus()` deltas). "Fast GPU" repeats it with `drawElements`
  stubbed, standing in for a GPU that keeps up with 60 fps.
- **Looks:** screenshots with reduced motion at the five openings and the
  four stages, `main` vs branch, pixel diff.
- **Startup functions:** a page that loads only the logic scripts and the
  model times `sculptureGroupSeams` and `buildAnatomyCartography` (first
  call and median of 9) and hashes their output, which must not change.

Absolute numbers are SwiftShader's (a software GPU): every frame of the
sculpture is GPU-bound at about 8–10 fps there, so frame times say more
about a very slow machine than about a real one.

## Baseline (main at b16b04e, 2026-12-14)

| Measure | Value |
|---|---|
| First paint / first contentful paint | 39 ms / 956 ms |
| DOMContentLoaded | 826 ms |
| First draw of the body / first frame | 471 ms / 801 ms |
| Script time to first frame | 448 ms |
| Memory after load (heap + buffers) | 17.0 MB |
| Files / size requested | 40 / 9.8 MB (8.1 MB of it the sculpture's script) |
| Targets → Measure | ~74 frames in 2.6 s, mean 38 ms, p95 ~100 ms |
| Click on a muscle → selection / → drawn | 2.2 ms / 5.7 ms |
| Hover over the body, mean frame | 115 ms (GPU-bound) |
| Breathing (2 selected, idle) | 9.9 fps, 1.24 cores; "fast GPU" 56 fps, 1.27 cores |
| `routine.generate()` | 0.3 ms |
| `sculptureGroupSeams` / `buildAnatomyCartography` first call | ~100 ms / ~50 ms |

## Entries

### 2026-12-21 · nightly run (PR "Nightly break-and-fix 2026-12-21")

Measured on `main` at 3e7bf05 (PRs #181 and #190 still open, so neither of
their changes is in these numbers). Load method as above, 8 and 10 fresh
browsers each, `main` and the branch alternating.

Kept:

| Change | Before | After |
|---|---|---|
| `thousands()` (`render.js`) writes "2,500" by hand in place of `toLocaleString`, whose first call starts the browser's locale data. Nutrition paid it at load for one constant (`HELD`); Measure and the Week plan paid it again on their first figure. Same text: a test checks it against `en-US` and `en-GB` | main thread in the three stage views during load: 14.3 ms (15.2, 11.3, 11.3, 22.3, 11.6) | 3.3 ms (3.4, 3.8, 2.5, 3.7, 3.2) |

First draw, first frame and DOMContentLoaded move by less than their noise
(±30–50 ms between runs on this container), so the gain shows only in the
profile. Screenshots identical to `main` (0 pixels over 8) on every step of
Measure and Nutrition, the sum, and the Week plan's hours and week.

Measured, not changed (each for a reason):
- **Nutrition at rest calls `routine.weekPlan()` about 5,400 times a
  second** (some 90 a frame): every `meals`, `kcal` and `load` read goes
  through `trainingLoad` → `plannedSessions` / `plannedWeeklySets` →
  `planKey`, which snapshots the selection each time. In Node: `n.load`
  16 µs, `n.kcal` 38 µs, `n.meals` 58 µs; about 53 ms of every 2 s on
  the main thread. The cheap fix is in `nutrition-view.js` (read the day
  once a frame), which PR #181 is rewriting; left for after it merges.
  Making `planKey` skip `selection.source()` saves only ~1 µs a call.
- **Each stage's canvas asks `getBoundingClientRect()` every frame**
  (`canvas()` in measure-, nutrition- and week-view), after the frame has
  set the readout's opacity, so the page lays out twice a frame while a
  stage moves (15–30 ms of forced layout over each 3 s change). Measure's and Nutrition's are in
  PR #181's lines; the Week plan's alone is ~4 ms a second. Not changed.
- **Targets' "Scroll to begin" cue** (`.ds-cue-line::after`, an endless
  transform): 0.7 % of the main thread in style recalcs at rest on Your
  muscles, out of 34–36 % busy. The rest is the breathing selection,
  which Tred chose to keep. Not worth touching.

Tried and dropped: none.

### 2026-12-14 · nightly run (PR "Nightly break-and-fix 2026-12-14")

Kept:

| Change | Before | After |
|---|---|---|
| The first layout leaves the live region read to `pickSoon`, and the first checkbox placement waits the same quiet as later ones, so the body's first frame no longer waits on three full-canvas `readPixels` | first draw 471 ms, first frame 801 ms | 335 ms, 640 ms (load, 6 runs each, all three load changes together; this one alone gave ~95 ms / ~150 ms) |
| `buildAnatomyCartography` writes normals and triangle edges without a small array each (same arithmetic, same output hash) | 49.6 ms first call | 33.2 ms |
| `Uint8Array.fromBase64` decodes the model where the browser has it (atob otherwise; same bytes) | 25 ms | 5 ms |
| Breathing alone draws at most every 30 ms (`SCULPTURE_BREATH_MS`); the sway runs on the clock, so its speed is unchanged | "fast GPU": 56 fps, 1.27 cores, main thread 26 % busy | 30 fps, 0.74 cores, 16.5 % |

Script time to first frame: 448 → 370 ms. Unchanged within noise: stage
change frames, click latency (5.7 → 4.8 ms), hover frames (GPU-bound),
memory (17.0 MB), size. Screenshots identical to `main` at every opening
and stage.

On SwiftShader itself the breathing still holds ~10 fps and ~1.2 cores:
the cost there is the whole body's draw (322,702 triangles, MSAA), which
no frame cap above 10 fps reaches. Lower than that would show as stutter.

Tried and dropped (no gain, don't retry):
- `sculptureGroupSeams`: the seam cubes as one flat table (CSR typed
  arrays) instead of a `Map` of arrays: same output, no faster (the
  segment maths dominates, not the lookups).
- `sculptureGroupSeams`: skipping a seam whose bounding box lies farther
  off than the nearest so far: same output, no faster.
- Leaving out `js/anatomy-model.js` (the procedural figure, 770 KB) when
  the sculpture loads: no measurable change in any load time, only 770 KB
  less read; not worth a second loading path for the fallback.

Ideas not tried yet:
- Moving `sculptureGroupSeams` and the cartography off the first frame's
  path (idle time after the first draw). Both feed the shader, so it needs
  care that nothing drawn before they land looks different.
- The three startup region reads (live, front, back) could share one
  pass for the live and front views when the camera is on the front shot.
