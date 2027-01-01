# ATLAS on a phone

The phone version of the website: every step the desktop has, in the same
order, in a form made for a thumb. It is a page of its own, `phone.html`, on the
desktop's planner, data, sculpture and saved plan. A native app is a later and
separate project, with its own design.

Designed in a prototype outside the repo and moved in on 2026-12-24. Why each
choice was made is in `.claude/skills/stage-design/stages.md`.

## Who gets it

`js/boot.js` decides, on both pages, before anything heavy has loaded. A phone is
touched rather than pointed at, its short side is no wider than 500 px, and it
has WebGL2. Everything else gets `index.html`, and each page sends the other's
visitors across.

- `index.html?full` gives a phone the desktop page. A phone that can't draw the
  sculpture is sent there too, since that page has a flat figure to fall back on.
- A narrow window on a computer, or a tablet, still gets the desktop page's own
  narrow layout.
- On its side, the page asks for the phone to be turned upright.

| Address | Opens |
|---|---|
| `?start=colossus`, `carried`, `carved`, `stone`, `monument` | One start screen (`off`: none) |

## The files

All in `js/phone/`, with the styles in `css/phone.css`. Nothing is worked out in
them: every number comes from the app's own `routine`, `bodyMeasure` and planner.

| File | What it holds |
|---|---|
| `threads.js` | A muscle's lines pulled out or drawn in; the nearer leg alone |
| `method.js` | The page's state, the opening screens, the cameras' mixing, the tour, the touch handling |
| `echo.js` | The stripes round the marble, and the line their lettering runs along |
| `portraits.js` | Make it yours |
| `work.js` | Training focus and the whole week |
| `start.js` | The five start screens |
| `focus.js` | Programs and the summary; moves between Targets' four screens |
| `scene.js` | What the other three stages share: camera, words, lettering, touch, the hidden controls |
| `ring.js`, `rainbow.js`, `line.js` | Measure, Nutrition, the Week plan |
| `keep.js` | Saves the plan and the place, and goes back there on a reload |

- **The sculpture is changed from outside.** `threads.js` writes the threads into
  the shader's text as it compiles, and `method.js` replaces `traceScale`,
  `tintTargets`, `draw` and `camera`. So the desktop's renderer is untouched, but a
  change to it can break the phone: `tests/phone.test.js` checks the shader.
- **A phone takes the drawing away in the background.** `Threads.renew` and
  `echo.js` make again what was lost when it comes back.
- **Letters in motion are pictures.** Redrawing real type at a new angle every
  frame was the slowest thing here. While letters move, `scene.js` draws pictures
  of them, and goes back to real type after three still frames.
- **What stands still is not drawn.** From Measure on, `scene.js` stops drawing a
  few seconds after the last movement and any touch wakes it (`tick`, `wake`,
  `stir`). Something that moves must call `stir()`, or it will freeze. Before that,
  the marble is redrawn only when the camera has moved it by a quarter of a pixel
  (`filmAs`), and the slow current in its lines runs at about 30 a second.
- **The next screen is made ready while this one stands still** (`readyNext` in
  `method.js`, each room's `ready()`): its words are laid out once out of sight, its
  letters' pictures and the footprints' ground are made, and its week and dishes
  are worked out. A swipe that comes sooner does the same work then.
- **The last eight weeks planned are remembered** (`scene.js`), by the planner's own
  key. While a finger is on a dial the screen shows the week as last planned, and
  its own 0.3 seconds after the finger pauses (`lend`, `settle`).
- **Hidden controls.** Each screen lists its sliders and buttons in `hands()`;
  they are real ones, out of sight, for a keyboard or a screen reader. The
  title's last word is underlined while one has the focus. The tour and Targets
  have theirs in `Ways` (`method.js`): Next, Back and the program.
- **Words that have gone are hidden, not only faded,** and what is only drawn
  (the hours, the next day's name, "Swipe across") is `aria-hidden`: a screen
  reader goes on reading whatever is merely see-through.
- **A touch the phone takes away** (`pointercancel`: going home, a call) turns
  no page and presses nothing.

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
- **A swipe turns the page under the finger**, once it has gone 40 px, on How ATLAS
  works, Programs, Make it yours and the summary. Nothing springs back first, and the
  camera leaves at speed. A screen that goes on by itself still sets off gently.
- **A quick flick up or down always turns the page**, even when it begins on a
  shape that is itself pulled up and down. A slower drag takes the shape.
- **A number stands on its shape, large**, and is what you pull. Touch it to
  type instead.
- **What is not given stays pale** and says the marble's own number counts.
- **Words you can change are underlined.** Touch for the next, slide along the
  word to choose.
- **Where a swipe sideways brings another choice, the next one shows at the edge**,
  in its own type, pale and cut off by the screen, with "Swipe across" beside it
  until it has been done once. The marks at the top alone were missed (the user).
- The hint is lettered along the shape it is about, and goes once it is used.

## The screens

### The five starts

Another one each time the page opens, and all five before one returns. Each is
one movement the finger scrubs: half way is far enough, less falls back. The
letters fly up to become the small ATLAS in the header. Touch that, or swipe
down on the opening, to come back.

| Start | What it is | The way in |
|---|---|---|
| colossus | Seen from the ground, the word between the feet | Swipe up |
| carried | The word on the figure's shoulders | Pull the figure up |
| carved | The word up the screen, cut out of the ground | Step through a letter |
| stone | The marble fills the screen | Turn the figure |
| monument | The letters stand round the whole figure | Touch it |

### I Targets

#### 1. How ATLAS works, and Define your focus

Six layouts that go by on their own while they are read; a touch pauses. A
bead travels a ring round the body to the next stage's numeral, which grows
into the big mark. The last, Define your focus, has no ring: the camera tours
the body and each muscle's name stands in the legs.

#### 2. Programs

Swipe sideways through the ten programs, Full Body first. The name, stripes,
lettering, words and body all follow the finger.

- One stripe a family, round the marble's own outline. Its width is part equal,
  part by the number of muscles.
- The muscles' names are lettered along their stripe, climbing the arm.
- Swipe up, or touch the body, to go on. Left alone for four seconds, the
  stripes dip into the marble once, to show the way.

#### 3. Make it yours: portraits

The marble fills the screen, one muscle at a time, its name huge across it.
It is a real step, and it is fine to skip it.

- Swipe sideways: the camera walks round the body and the names go by exactly
  with the finger. A flick passes up to three.
- Touch: the muscle in view goes out. Its lines slide off the stone, and the
  colour leaves its name until only the outline is left. Touch again: back in.
- "Full Body, ready as it is. Swipe up to go on." After a change: "Full Body
  without chest. *Bring it back*", which undoes it.
- With nothing chosen it won't go on.

#### 4. What you have chosen: the summary

One big sentence ("Sixteen muscle groups *across the whole body.*"), and the
stripes as wide as what was chosen, each with its family's name and count.

- Below the stripes, in what was empty ground: "≈ 130", large, with "hard sets
  a week to start" under it. It rolls up from nothing as the stripes arrive.
- **Going on, that number is the one thing that stays.** It drops a little to
  its place on Training focus and is the live total there.

#### 5. Training focus

No marble. The stripe nearest the body stays behind and becomes one mass of
the family's colour down the right edge, with a swell for each muscle.

- Pull a swell out for Focus, press it in for Maintain; a touch steps through
  the three. The edge gives, ripples and settles, and the total rolls.
- The name beside it grows larger and heavier with the work. While it is held,
  the level stands behind it, large and pale, and the others dim.
- Swipe up for the next family, whose colour already shows at the corner.

#### 6. The whole week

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
- "II Measure *is next.*" at the foot.

### II Measure: a ring

The week's sets fly in from Training focus and are wound into the ring. That is
the stage's one big moment.

1. **Height.** The ring hangs over the crown; lift or lower it. The figure grows.
2. **Weight.** It lies round the waist; pull it wider or in.
3. **Years.** A dial on the floor, a block a year.
4. **Sex.** It turns at the hips: male, female, not said.
5. **At rest.** What was given unrolls into the resting burn, each colour as
   long as what it adds. Spin it, or touch a colour to read its sum.

What has been given stays on the ring as a stripe.

### III Nutrition: a rainbow

1. **How much you move.** The figure leaves footprints, five minutes each.
   Sideways for another level. Sport and "Skip, training only" are in the words.
2. **What you eat for.** The arches stand up round the marble, whole within the
   screen, so there is a side to take hold of. Pull them wider or in; the goal's
   name over them follows, and the number stands in the doorway. Until the first
   pull the hint stands over the name and the goals to either side stand faint on
   the shoulders; then all of it goes. Keep it subtle (the user).
3. **The meals.** The arches slide apart along the hours, under one sentence that
   holds the choices. Slide an arch to move its meal.
4. **A meal each.** You walk through its arch, which passes overhead with its
   name. All of it is centred, and as large as there is room for. Each food is as
   large as its share; touch one to light that share. Only the calories, protein
   and allergens are shown; "by estimate" opens the rest.
   Sideways for another dish. What is still to come rises at the foot.
5. **The day.** The arches come home with their dishes on them. That is the
   stage's moment.

### IV Week plan: a line

The rainbow turns on its side and comes apart into the week's seven strings.

1. **How often you train.** One number, as wide as the screen. Slide right for
   more, left for fewer; the strings show where the sessions would go. It comes
   before the hours and has a screen of its own (the user).
2. **The hours.** One string comes near. Press the line in with the thumb where you are busy; the day's
   name gives way with it. Sideways for another day.
3. **The terms.** The line steps back among the seven, under a sentence that holds
   the other choices: how long, when, how it is split.
4. **The week.** Training stands on the strings in colour, at its hour. A finger
   across them reads each day. Carry a colour to another day or hour. Touch a
   read day again to open it.
5. **A training day each.** Stripes as thick as their sets run into the muscles
   they train. Touch one for another exercise, hold it to read its note.

## Movement: what went and what stayed

Cut: great numbers counting up from nought when they arrive, and arches standing
up one after another (now at most half a second in all). With reduced motion a
new screen only fades, and nothing travels.

Kept, each because it shows where something went: the sets wound into the ring,
the ring unrolling into its sum, the ring sinking into the floor, the total
travelling between screens, the footprints, the arches coming home, the rainbow
turning into the line, the strings parting under the finger.

## Not there yet

- **The dark theme**, and the desktop lamp's "Begin again". The phone is light only.
- **Speed on a real phone.** The user felt it stutter on theirs (2026-12-24, in the
  prototype). It has been made faster since (below), but not tried on a phone again.
- On 320 × 568 the tour's fourth screen has its last line on the label below it.
- On 360 × 640 the last line under a few programs runs off the foot of the screen.
- A screen reader itself has not been tried.
- Vibration on a change does nothing on an iPhone.

## Speed

Every screen was gone through on 2026-12-24, on a computer with the processor
slowed four times, 390 × 844 at three dots a pixel (the screen refreshes 165 times
a second). **This says little about a phone's graphics chip**, which was not
measured.

| Where | Before | After |
|---|---|---|
| Programs, standing still | 41 frames a second | 149 |
| Programs, swiping | 41 | 71 |
| What you have chosen, standing still | 61 | 159 |
| Marble draws a frame, opening and tour, still | 1 to 2 | under 0.1; 1.5 on Define your focus, whose camera moves |
| Measure, Nutrition, Week plan, still | Everything redrawn every frame | Nothing, after 3 to 5 seconds |
| Page's own longest pause, into Measure | 627 ms | about 40 |
| The same, into Nutrition | 417 | about 50 |
| The same, into the first meal | 223 | about 35 |
| The same, into the week | 240 to 340 | about 50 |
| Each notch of a dial that changes the week | 140 to 290 | under 40 |

- **The work has moved, not gone.** Planning a week or a day's dishes still takes
  100 to 430 ms at that speed, now while the screen stands still or once the finger
  has paused. A touch that lands exactly then waits for it.
- The first time a screen is drawn, the browser prepares its graphics programs,
  which can cost one pause (up to about 0.27 s here). It does not come back.
- The stripes follow the marble's outline more exactly than they did, by up to
  about a pixel. The words on the busy hours come in at their final place.

## Testing it

- **Walk in from the start**, by touch. Faults have shown only that way.
- **Not only Full Body.** Try Pull (one family, from the back), Lower (two), Core
  (one) and a changed program; for the whole week, also everything on Focus (184
  sets), everything on Maintain (54) and a single muscle.
- Sizes used: 360 × 640, 360 × 740, 375 × 667, 390 × 844, 430 × 932. Extremes: 120 to
  230 cm, 30 to 250 kg, 14 to 99 years, two to six meals, one to six training days.
- Reduced motion, the keyboard alone, a reload on every screen, a lost WebGL
  context, and no WebGL2.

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
