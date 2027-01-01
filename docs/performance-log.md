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
  model times `sculptureGroupSeams` (first
  call and median of 9) and hashes their output, which must not change.

- **Load over a network** (every run, beside the `file://` load). ATLAS is
  going on the web, and a page opened from disk hides the one cost a
  visitor feels most: the download. Serve the repo over `http://localhost`
  with brotli (quality 9 or so, no cache; `file://` can't be throttled) at
  **10 Mbit/s**, by CDP `Network.emulateNetworkConditions` or a server that
  paces its writes. Record the compressed size of all files and of the
  largest three, DOMContentLoaded, and how long the screen stays empty.
  Judge every file by its compressed size: a file that costs nothing from
  disk can still cost every visitor seconds.
- **Looks, when a change can't be pixel-identical** (a lighter mesh, a
  smaller texture). "0 pixels differ" rejects it unseen, so measure how
  different it is instead: two `AnatomySculpture` renderers in one page, one
  with each model, camera set straight from `SCULPTURE_SHOTS` (`cur`, no
  tween, drag, light or flow time), at pixel ratio 2, every shot × both
  themes × nothing and all 16 muscles lit. Draw the old model twice first:
  that pair must differ by 0. Report the share of body pixels over 4 and
  over 12 levels, the 8 × 8 blocks whose mean shade moves by more than 5,
  the share of the region buffer that changed, and crops of the worst spots
  side by side.

Absolute numbers are SwiftShader's (a software GPU): every frame of the
sculpture is GPU-bound at about 8–10 fps there, so frame times say more
about a very slow machine than about a real one.

## What a run should raise, not skip

- **A big gain at a tiny visual cost is Tred's to decide.** Don't make it and
  don't drop it: put the numbers and the side-by-side crops in the PR, and a
  line in `docs/known-issues.md`. A strict "identical to `main`" rule once
  hid the largest gain there was (2026-12-24 below).
- **Question the inputs, not only the code**: how many triangles, how the
  data is packed, what is downloaded and never used, and any setting that
  turns an optimization off. `targetTriangles` sat at 0, "keep everything",
  from September to 24 December.
- **"Dropped, don't retry" holds only for how it was measured.** If the way
  ATLAS is delivered or measured changes, those ideas are open again.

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

### 2026-12-25 · nightly run (PR "Nightly: a first visit is ready in 1.3 seconds instead of 3.3…")

Method: a local server that waits 40 ms per request and paces all answers
together at 10 (or 1.6) Mbit/s, brotli 9, fresh browser context each time,
median of 3, `main` (18a6fd8) and the branch alternating. "Ready" is
DOMContentLoaded, when the page has started. Slow CPU: CDP throttling, 4×.

| Ready | `main` | Branch |
|---|---|---|
| First visit, Chromium, 10 Mbit/s, desktop / phone.html | 3.3 s / 4.9–5.25 s | 1.21–1.29 s / 1.27 s |
| The same at 1.6 Mbit/s with a CPU 4× slower, desktop | 14.4 s | 7.9 s |
| First visit, Firefox, desktop / phone.html | 1167 / 1569 ms | 1037 / 1070 ms |
| First visit, WebKit, desktop | 1038 ms | 1029 ms |
| Return visit, Chromium, desktop / phone.html | 2325 / 3844 ms, 46 requests | 138–149 / 132–139 ms, 1 request |
| Return visit, Firefox, desktop | 478 ms | 228 ms |

| Work, CPU 4× slower | `main` | Branch |
|---|---|---|
| Cartography at start | 160–175 ms | 0 |
| `sculptureGroupSeams` | 220–234 ms | 117–123 ms |
| Phone: the model's bytes unpacked | 175–218 ms | 93–95 ms |
| Scrolling Training focus, 4 pages: frames drawn / median / worst | 45–51 / 117 / 250–333 ms | 149–196 / 17–33 / 100–117 ms |
| Scrolling Your muscles: frames drawn / p95 / worst | 117–126 / 133 / 167–183 ms | 188–208 / 67–83 / 83–117 ms |

Kept:
- **`defer` on every script but `boot.js`, and a preload for the model.**
  Chromium turns off its preload scanner after a Content-Security-Policy
  `<meta>`, so its 41 scripts came strictly one after another. Firefox and
  WebKit never had that, hence their small gains.
- **Names marked by contents in `dist/`, kept for a year** (`site/_headers`).
  Cloudflare's default asks the server about every file on every visit.
  WebKit under Playwright doesn't use its disk cache, so not measured there.
- **The traces' flow worked out by the build** (`tools/anatomy/flow.js`).
- **Scrolling Targets restyles only what moves.** The figure's place was
  written on the page's root and each section's slide on the section, and both
  are inherited: 13,400 elements restyled in one PageDown, now 2,600. A value
  written every frame belongs on the element that reads it.
- **Nutrition asks for the number of meals, not for the meals, to count
  them:** the week's key is worked out 24–47 times a frame, not 90–109.

Looks: 15 screenshots with 0 pixels different before the scrolling change;
after it, only the differences `main` shows against itself (text settling on
another fraction of a pixel). Each part's slide checked against the old sum
while scrolling, in the three engines: 1,741 values, none off.

For Tred to decide, prototyped and not built (`docs/known-issues.md`):
- Positions to 14 bits, normals to 11: model 891 → 718 KB; ready 1.21 → 1.08 s
  at 10 Mbit/s, 7.0 → 6.2 s at 1.6.
- Comments and spaces out of the published copy (esbuild): 438 → 297 KB;
  ready 1.27 → 1.17 s at 10 Mbit/s.

Ceilings measured, not worth building:
- A tighter lossless packing of the model: wrong, see 2027-01-01. Meshopt's
  level 3: 1 KB.
- `marble-sole.js` later: 34 KB, 27 ms at 10 Mbit/s and 170 ms of 7 s at 1.6, and
  Nutrition would have to wait for it.
- Script at rest: 9 % of a core at most, on Nutrition (before the line above).
- Opening Training focus freezes about 300 ms on a CPU 4× slower: the first
  layout of the page. Classing the long lists in one go: no gain, dropped.
- Entering Nutrition: about 320 ms there, the week worked out once.
- Memory: 57 rounds of the four stages in 75 s, heap steady at 6.2–6.5 MB, no
  listeners or GL objects left behind.

A trap: headless WebKit's screenshots lose the body once the page is at rest.
A real WebKit window shows it, on `main` too. It is not a bug.

### 2027-01-01 · nightly run (PR "Nightly: the sculpture downloads a third smaller…")

Built on the branch of PR #206, since both rebuild the model. Method as on
2026-12-25; "before" is #206, alternating, at least three runs each.

| The sculpture's file, compressed | Before | After |
|---|---|---|
| brotli 9 / brotli 11 / gzip | 917 / 891 / 921 KB | 651 / 617 / 647 KB |
| On disk | 1.30 MB | 1.09 MB |

| Ready, first visit | Before | After |
|---|---|---|
| Chromium, 10 Mbit/s, desktop / phone.html | 1.25 / 1.24 s | 1.06 / 1.05 s |
| Chromium, 1.6 Mbit/s / the same with a CPU 4× slower | 6.91 / 7.05 s | 5.56 / 5.86 s |
| phone.html, 10 Mbit/s, CPU 4× slower | 1.45 s | 1.36 s |
| WebKit / Firefox, 10 Mbit/s | 1.30 / 1.35 s | 1.14 / 1.23 s |
| **What it costs:** return visit, Chromium | 181–196 ms | 222 ms |
| Unpacking, Chromium / CPU 4× slower | 34 / 115–134 ms | 58 / 215 ms |

Kept:
- **A packing of our own, without loss** (`tools/anatomy/pack.js`,
  `js/anatomy-decode.js`). Each triangle and point is guessed from those
  before it, and each normal from the faces round it; only how far off the
  guess was is stored. It replaces meshoptimizer's codecs in the page. The
  build and `tests/anatomy-decode.test.js` check every byte, and Chromium,
  Firefox and WebKit unpack the same bytes. The 2026-12-25 estimate (80 to
  140 KB at best) was too low: it is 266 KB.
- **Training focus opens in two thirds of the time:** its longest task 303 →
  193 ms on a CPU 4× slower. A value set on the page (`--foot`) and sections
  hidden after they had been measured styled its 1,000 elements three times.
  Eleven screenshots, 0 pixels different.

The rounding Tred was asked about on 2026-12-25 now takes 144 KB more off, not
173: 632 → 488 KB (positions alone 582, normals alone 539).

Ceilings measured, not worth building:
- The model is close to the floor without loss: 619 KB, of which shading
  detail (the low bits) 256, positions 139, normals 97, triangles 59.
  Arithmetic coding gains little over brotli; a better order of the triangles
  would move the traces.
- All other scripts and styles are about 360 KB. What is left to gain there
  needs Tred's yes (comments out, words first).
- `marble-sole.js` tighter: 15 KB, about 16 ms at 10 Mbit/s.
- Unpacking while it downloads; leaving out the WebGL probe: nothing.
- Nutrition's ground programs made ahead: no gain here, where the software GPU
  takes 700 ms to draw the ground anyway. Time it on a real GPU.
- The start screen's move, styled from a value on the root: 1 ms a frame on a
  CPU 4× slower.
- The phone's page turns: no task of script, style or layout over 64 ms on a
  CPU 4× slower. Its double draw of the body happens only while the camera
  moves, and needs a real phone to judge.
- Memory: seven rounds of both pages, nodes and listeners steady.

### 2026-12-24 · a lighter sculpture, packed for the web (with Tred, not a nightly run)

Found by loading ATLAS as a visitor would, at 10 Mbit/s with brotli, before
its first release: the screen stayed blank for about 5 s. Every earlier run
had measured from `file://`, where 8 MB cost almost nothing.

| Measure | Before | After |
|---|---|---|
| Sculpture's script, on disk / compressed | 8.5 MB / 3.5 MB | 1.3 MB / 0.91 MB |
| All scripts and styles, compressed | 4.4 MB | 1.3 MB |
| Sculpture downloaded, at 10 Mbit/s | 4.7 s | 1.4 s |
| DOMContentLoaded, at 10 Mbit/s | 5.1 s | 1.9 s |
| Triangles / vertices | 322,702 / 179,585 | 150,000 / 86,882 |
| Geometry unpacked in memory | 6.1 MB | 2.9 MB |
| One draw, 1440 × 900 at pixel ratio 2 (RTX 3060 Ti, median of 40) | 1.4 ms | 0.8 ms |

One load each, on Tred's PC. Unpacking the geometry costs 12–24 ms (Node).
No weaker device has been measured yet.

Kept:
- **The procedural figure deleted** (Tred's call): 0.45 MB compressed that no
  visitor ever saw. The 2026-12-14 run had dropped the idea as "no
  measurable change", true only from disk.
- **The geometry packed** by meshoptimizer's codecs (our own since 2027-01-01),
  unpacked in the page by `js/anatomy-decode.js`. Lossless: the build and
  `tests/anatomy-decode.test.js` check every byte. Raw geometry as base64
  hardly compresses, so on its own this halves the download.
- **150,000 triangles** (`targetTriangles`), region borders locked. The
  simplifier also weighs the normals (`normalWeight`): by position alone, at
  the same count, small facets showed beside the spine.

Looks, over 216 frames (all 54 shots, both themes, nothing and everything
lit), against the full mesh: 0.62 % of the body's pixels over 4 levels,
0.17 % over 12, 203 blocks with a shifted shade in all the frames together
(1,763 by position alone), 0.14 % of the region buffer changed. No
difference seen in the worst spots enlarged, or by Tred.

Tried and dropped:
- 100,000 triangles: the rhomboid falls below the build's `minTriangles`
  (100) for a region. Don't lower that limit to fit.
- 200,000 triangles: 126 shifted blocks instead of 196 on the same
  measure, for about 0.25 MB more. Not worth it.

Ideas not tried yet:
- The page still draws nothing until its last script has arrived (1.9 s at
  10 Mbit/s): `docs/known-issues.md`.
- A lighter mesh again on phones. Measure a real phone first.

### 2026-12-23 · nightly run (PR "Nightly break-and-fix 2026-12-23")

Idle stages, as on 2026-12-16 (6 s to settle, 4 s of CDP task time,
`drawElements` stubbed, pointer in a corner, 1440 × 900), with the CPU
cores the whole machine was using beside it (`os.cpus()` deltas). 2 fresh
browsers each, `main` (b34fdef, a worktree) and the branch alternating.

Kept:

| Week plan at rest: main thread busy (task % / script %), cores | `main` | Branch |
|---|---|---|
| Hours | 11.7 / 2.1, 0.34 | 7.7 / 1.2, 0.11 |
| Week | 12.5 / 3.5, 0.35 | 7.5 / 1.4, 0.09 |
| A day | 15.1 / 2.5, 0.95 | 7.6 / 1.3, 0.14 |

The change: the Week plan's canvas was cleared and redrawn 60 times a
second with nothing moving. It now makes a `frameKey` of what it draws
from, as Measure and Nutrition do, and draws only when that changes. The
2026-12-18 entry left it alone because the main thread looked idle enough;
most of the cost was off it, in painting the canvas, which only the cores
show. The line's places go into the key a hundred times finer than the
rest, since each is worth up to hundreds of px.

Checked: a copy of the page that, on every third skipped frame, drew anyway
and compared the pixels, over some 1,000 such frames of random clicks,
strokes, theme changes and resizes: at rest nothing was out of date; while
a spring settles, a label can sit a pixel off for a few frames. Screenshots
identical to `main` in Chromium and WebKit with reduced motion (hours, a
stroke pressed, both themes, week, a day pointed at, a day, a resize).

Measured, not changed:
- **The two region reads for the checkboxes** (`placeHitsSoon`, about 155 ms
  on SwiftShader) run while the start screen plays, though the checkboxes
  are inert until Targets opens. Waiting for Targets would only move them
  into the camera's move there, where a stall shows more.
- **Nutrition at rest** still works out the week many times a frame (see
  2026-12-21). PR #195 is rewriting `nutrition-view.js`; for after it merges.

Tried and dropped: none.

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

### 2026-12-18 · nightly run (PR "Nightly break-and-fix 2026-12-18")

Load, measured as in *Method* (6 runs each, `main` from a worktree, same
session):

| Measure | `main` | Branch |
|---|---|---|
| First draw of the body | 364 ms | 252 ms |
| First frame | 629 ms | 516 ms |
| Script time to first frame | 393 ms | 388 ms |
| Memory after load (heap + buffers) | 17.7 MB | 17.7 MB |

Kept: `sculptureGroupSeams` (about 90 ms on the first frame's path) runs
the frame after the body's first draw. Only a region's traces and focus
edge read the group seams, and the fragment shader returns before them for
any region that is not selected, pointed at, lit or focused, so until one
is, a buffer of zeros draws the same. A draw that does show traces before
then (a reload onto a lit Week plan day) works them out first
(`tracesShown`, `loadGroupSeams`). Checked: screenshots identical to `main`
at the five openings (`?start=`), every stage, a hover, the Week plan's day
and a reload onto it; a check on every draw found none with traces and no
seams; a context lost right after the first draw restores with them.

Measured, nothing to gain:
- **Week plan at rest** (6 s to settle, then 4 s of CDP task time, `drawElements`
  stubbed, as PR #181 measures Measure and Nutrition):
  hours 11.7 %, week 12.2 %, a day 14.9 % main thread busy, script 2–3 %,
  against Targets' 14.5 %. The pressed line no longer has the ~30 % the
  old Week plan showed, so no frame key there.
- The three region reads after the first draw (live, front, back; about
  130 ms on SwiftShader) still come before the first frame. At load the
  camera is on the start screen's shot, not Targets' front, so the live
  and front reads can't share a pass there; the idea stays untried for
  Targets.

### 2026-12-16 · nightly run (PR "Nightly break-and-fix 2026-12-16")

Measured on the new Measure (one ring) and Nutrition (rainbow) stages.
New method, **idle stages**: four muscles selected, weight 80 kg, the
pointer parked in a corner; on each step, wait 6 s after it lands, then
4 s of rAF count, `drawElements` into the default framebuffer, 2D
`fill()` calls and CDP task / script time. "Fast GPU" (`drawElements`
stubbed), 3 runs each, `main` (worktree) and the branch alternating.

Kept:

| Idle, main thread busy (task % / script %) | `main` | Branch |
|---|---|---|
| Measure, stature | 23.6 / 3.6 | 13.0 / 1.1 |
| Measure, at rest | 23.2 / 3.4 | 14.7 / 1.6 |
| Nutrition, goal | 41.1 / 9.0 | 24.1 / 4.0 |
| Nutrition, meals | 39.2 / 9.3 | 25.3 / 4.0 |
| Nutrition, a meal | 42.2 / 9.3 | 25.8 / 4.1 |
| Nutrition, the day | 43.6 / 12.5 | 25.0 / 5.2 |
| Week plan (control, untouched) | 29.0 / 1.4 | 30.9 / 1.5 |

The change: both stages cleared and redrew their two canvases every frame
while nothing moved (420–780 `fill()` calls a second). Each frame now
makes a key of what it is drawn from (`frameKey` in `render.js`: camera,
bands or ring, theme, fit, canvas size, fonts; numbers to a thousandth,
8 µs a key) and draws only when it changes: 0 fills a second at rest. The
figure is still filmed every frame; it already skips an unchanged camera.
Screenshots identical to `main` at every step of both stages in both
themes with reduced motion; with motion, after hover, resize and a theme
change, differences only at the antialiasing level of a spinning ring
still settling.

Measured, nothing to gain:
- The sculpture at idle on these stages: no `drawElements` once the
  camera has settled (~5 s after a step), so nothing to save there.

Ideas not tried yet:
- What is left at idle on Measure and Nutrition (13–25 % here) is mostly
  the frame loop's own `ro.style` writes and compositing; the loops could
  stop once settled and restart on input, a larger change.
- Week plan idles at ~30 % main thread with no canvas drawing; not looked
  into.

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
- (Overturned 2026-12-24: it was measured from disk only.) Leaving out
  `js/anatomy-model.js` (the procedural figure, 770 KB) when
  the sculpture loads: no measurable change in any load time, only 770 KB
  less read; not worth a second loading path for the fallback.

Ideas not tried yet:
- Moving the cartography off the first frame's path (idle time after the
  first draw). It feeds the shader's defines, so it needs care that nothing
  drawn before it lands looks different. (`sculptureGroupSeams` moved,
  2026-12-18.)
- The three startup region reads (live, front, back) could share one
  pass for the live and front views when the camera is on the front shot.
