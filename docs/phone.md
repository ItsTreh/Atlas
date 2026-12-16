# Targets on a phone: the design, ready to move into the app

The phone version of stage I, designed screen by screen in a prototype outside
the repo and tried on the user's own phone. **Nothing of it is in the app yet.**
This file is for whoever moves it: what each screen does, the numbers that were
tuned by eye, what the app lacks, and an order to do it in. Why each choice was
made is in `.claude/skills/stage-design/stages.md`.

Written 2026-12-16. Measure, Nutrition and the Week plan have no phone design yet.

## The prototype

It lives in `~/Developer/Atlas-scratch/phone/`, **in no git repository, so there
is one copy**. It runs the app's own sculpture, programs, selection and
estimates from `js/`, unchanged.

- On a computer: open `method.html`. It shows itself at a phone's size.
- On a phone on the same Wi-Fi: `node serve.mjs`, then open the address it prints.
- Straight to a screen: `?at=programs`, `yours`, `chosen` or `work`.

| File | What it holds |
|---|---|
| `method.html` | The page and all the styles |
| `method.js` | The opening screens, the cameras' mixing, the tour, the touch handling |
| `focus.js` | Programs and the summary; moves between all four screens |
| `echo.js` | The stripes round the marble, and the line their lettering runs along |
| `portraits.js` | Make it yours |
| `threads.js` | A muscle's lines pulled out or drawn in; the nearer leg alone |
| `work.js` | Training focus and the whole week |
| `serve.mjs`, `shot.mjs` | Showing it to a phone; screenshots with real touches |

`through.*`, `turned-down/` and the other pages there are ideas that were turned
down. Don't move them.

## Rules for every screen

- **Swipe up goes on, swipe down goes back, sideways is another of the same.**
  No buttons for it, and no "Continue with" line.
- The header is one thing in one place: ATLAS on the way in, then "I Targets".
- **The lens is wide and close** (about 50°), from high or low. At 20° every
  angle looked the same. Cameras are mixed so that the body's size changes
  evenly (`mixCam`).
- Chosen muscles are drawn in ink lines, never filled with colour. The four
  family colours are for stripes and words.
- Letters on every stripe are the same light colour, on gold too.
- Stripes are never cut off at the bottom: they come in from the left edge,
  climb the body, and fall away behind it.
- Colours and type are the desktop's (`css/styles.css`).
- Every number of sets has "≈" and comes from `weeklyTarget`.

## The screens

### 1. How ATLAS works, and Define your focus

Six layouts that go by on their own while they are read; a touch pauses. A
bead travels a ring round the body to the next stage's numeral, which grows
into the big mark. The last, Define your focus, has no ring: the camera tours
the body and each muscle's name stands in the legs.

### 2. Programs

Swipe sideways through the ten programs, Full Body first. The name, stripes,
lettering, words and body all follow the finger.

- One stripe a family, round the marble's own outline. Its width is part equal,
  part by the number of muscles.
- The muscles' names are lettered along their stripe, climbing the arm.
- Swipe up, or touch the body, to go on. Left alone for four seconds, the
  stripes dip into the marble once, to show the way.

### 3. Make it yours: portraits

The marble fills the screen, one muscle at a time, its name huge across it.
It is a real step, and it is fine to skip it.

- Swipe sideways: the camera walks round the body and the names go by exactly
  with the finger. A flick passes up to three.
- Touch: the muscle in view goes out. Its lines slide off the stone, and the
  colour leaves its name until only the outline is left. Touch again: back in.
- "Full Body, ready as it is. Swipe up to go on." After a change: "Full Body
  without chest. *Bring it back*", which undoes it.
- With nothing chosen it won't go on.

### 4. What you have chosen: the summary

One big sentence ("Sixteen muscle groups *across the whole body.*"), and the
stripes as wide as what was chosen, each with its family's name and count.

- Below the stripes, in what was empty ground: "≈ 130", large, with "hard sets
  a week to start" under it. It rolls up from nothing as the stripes arrive.
- **Going on, that number is the one thing that stays.** It drops a little to
  its place on Training focus and is the live total there.

### 5. Training focus

No marble. The stripe nearest the body stays behind and becomes one mass of
the family's colour down the right edge, with a swell for each muscle.

- Pull a swell out for Focus, press it in for Maintain; a touch steps through
  the three. The edge gives, ripples and settles, and the total rolls.
- The name beside it grows larger and heavier with the work. While it is held,
  the level stands behind it, large and pale, and the others dim.
- Swipe up for the next family, whose colour already shows at the corner.

### 6. The whole week

The phone's version of the desktop's closing figure (`weekHTML` in
`js/targets-train.js`), and the last screen of the stage.

- Swiping up after the last family, the view draws back until every family's
  colour stands down the right edge at once. Then a wave runs down it and parts
  the colour into bars, one a set, each springing out as it is freed.
- Full colour is Focus, pale is Normal, dotted is Maintain, as on the desktop.
  A muscle's bars are as long as its swell was deep.
- Meanwhile the total climbs from its corner and becomes the great number at the
  top: "≈ 132 hard sets a week, across *sixteen muscles, two on focus.*"
- Touch a muscle's bars, or hold and slide along them, and the number and the
  sentence read that muscle instead.
- "II Measure *is next.*" at the foot. **It leads nowhere yet:** going on only
  makes the bars spring, until Measure has a phone screen.

## What the app needs first

**In the renderer** (`js/anatomy-sculpture.js`). The prototype changes it from
outside; in the app these should be its own options, off by default, so the
desktop stays as it is:

| What | How the prototype does it |
|---|---|
| Lines pulled out or drawn in, with their own ink and weight for each muscle | Rewrites the shader's text as it compiles (`threads.js`) |
| A fixed number of lines as the camera nears | Replaces `traceScale` |
| Chosen muscles in ink, not their family's hue | Replaces `tintTargets` |
| The nearer leg drawn again in front of a word | Replaces `draw`, `camera` and `drawElements` |
| The point of a muscle's surface under the finger | Searches its triangles (`surfaceAt` in `focus.js`) |

`filmAt`, `setHighlight`, `onFrame` and `muscleAt` are used as they are. The
first row adds to the shader: see `tests/shader-budget.test.js`.

**Elsewhere:**

- **One shared global scope.** `method.js` declares dozens of short top-level
  names (`at`, `T`, `go`, `frame`, `clamp`…), and `selection` already clashes with
  `js/targets.js`. Put each file in one name of its own, as `Echo` and `Work`
  are. `tests/globals.test.js` checks.
- **Where it starts.** The app calls a screen narrow at `STAGE_NARROW`
  (`js/stages.js`). Today's narrow layout of Targets goes once this replaces it.
- **The dark theme.** The prototype is light only.
- **Saving.** The prototype forgets everything. The app's own `routine.selection`
  and `js/storage.js` do this already; keep no copy.
- **The flat figure.** Without WebGL the app falls back to an SVG figure, and
  none of this has been designed for it.
- **Speed on a phone.** The stripes' outline is worked out on the processor
  each time the body moves (`Echo.read`). It has only been timed on a computer.
  If a phone struggles, start there. The whole week draws at the screen's full
  sharpness, up to 3 dots a pixel.
- **Vibration** on a change does nothing on an iPhone.

## An order to move it in

A suggestion, not agreed. Each step is a small PR that leaves the page whole.
Until the last, the phone flow could sit behind an address such as `?phone`.

1. The renderer's new options, with tests. The desktop must look the same.
2. The frame: header, touch handling, the opening screens.
3. Programs and the stripes. Time it on a real phone here.
4. Make it yours.
5. The summary.
6. Training focus, the whole week, and the way into Measure.
7. Switch it on for narrow screens and delete the old narrow Targets.

## Testing it

- **Walk in from the start.** Two faults showed only that way, not with `?at=`.
- **Not only Full Body.** The summary's stripes were wrong for every other
  program and nobody saw it, because every check used Full Body. Try Pull (one
  family, from the back), Lower (two), Core (one) and a changed program. For
  the whole week, also everything on Focus (184 sets), everything on Maintain
  (54) and a single muscle.
- Sizes used: 360×800, 375×667, 390×844, 430×932.
- Reduced motion, keyboard and screen reader: the muscles are real buttons and
  sliders, hidden from sight. A screen reader itself has not been tried.

## The tuned cameras

Angles in degrees; `ty` (the height looked at) and `d` (distance) in cm; `x`, `y`
where that point stands on the screen, 0 to 1; `f` the lens. On a phone narrower
for its height than 390×844 the camera stands further back in proportion.

**Programs**

| Program | az | el | ty | d | x | y | f |
|---|---|---|---|---|---|---|---|
| full-body | 30 | 27 | 106 | 198 | 0.77 | 0.65 | 50 |
| upper | -26 | 33 | 122 | 160 | 0.82 | 0.58 | 50 |
| lower | 26 | -32 | 66 | 190 | 0.79 | 0.7 | 54 |
| push | -30 | -32 | 124 | 168 | 0.85 | 0.6 | 50 |
| pull | 156 | 20 | 122 | 176 | 0.86 | 0.6 | 50 |
| legs | 208 | -30 | 72 | 190 | 0.82 | 0.73 | 54 |
| chest-triceps | -66 | -24 | 124 | 158 | 0.78 | 0.6 | 50 |
| back-biceps | 214 | -24 | 122 | 164 | 0.84 | 0.6 | 50 |
| shoulders-arms | 68 | 26 | 124 | 158 | 0.8 | 0.58 | 50 |
| core | 24 | 24 | 104 | 172 | 0.86 | 0.68 | 50 |

**The summary:** az 38, el -24, ty 112, d 510, x 0.89, y 0.74, lens 20. Mirrored to the
back (180 − az) when most of what is chosen is there.

**Make it yours.** The order is the walk round the body. Each camera is aimed at
the muscle's own middle, read from the sculpture (`flowFrames`), so there is no
height here. `mid`: how far out from the body's middle the shot is centred.
`rise`: cm above the muscle's middle. The lens is 46; the point aimed at stands
at 0.5, 0.44.

| Muscle | az | el | d | mid | rise |
|---|---|---|---|---|---|
| chest | 26 | 12 | 90 | 0.25 | 2 |
| shoulders | 58 | 12 | 88 | 1.1 | 15 |
| biceps | 30 | 4 | 88 | 0.85 | 0 |
| forearms | 52 | 8 | 88 | 0.85 | 0 |
| abs | 16 | -18 | 88 | 0 | 0 |
| obliques | 48 | -12 | 86 | 0.6 | 0 |
| quads | 26 | 14 | 92 | 0.45 | 0 |
| adductors | 10 | 14 | 84 | 0.1 | 0 |
| calves | 156 | 12 | 84 | 0.35 | 0 |
| hamstrings | 164 | 4 | 88 | 0.4 | 0 |
| glutes | 148 | -18 | 94 | 0.3 | 0 |
| lower-back | 168 | 18 | 84 | 0 | 0 |
| lats | 146 | 0 | 92 | 0.45 | 0 |
| upper-back | 158 | 8 | 88 | 0.2 | -5 |
| traps | 166 | 20 | 86 | 0 | -8 |
| triceps | 124 | 4 | 86 | 0.8 | 0 |

**The tour on Define your focus**

| Muscle | az | el | ty | d | x | y | f |
|---|---|---|---|---|---|---|---|
| lats | -222 | -30 | 108 | 182 | 0.54 | 0.53 | 52 |
| shoulders | -282 | 22 | 126 | 158 | 0.5 | 0.5 | 50 |
| chest | -332 | 32 | 122 | 172 | 0.55 | 0.5 | 50 |
| quads | -382 | -32 | 84 | 182 | 0.55 | 0.59 | 54 |
| glutes | -520 | -28 | 92 | 172 | 0.56 | 0.57 | 52 |
