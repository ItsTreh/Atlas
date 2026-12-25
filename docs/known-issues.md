# Known issues

The list the nightly break-and-fix run works from (Mon, Wed and Fri, 1 AM
Mexico City). Add a line under **Open** whenever you spot something; one
issue per line, in plain words, with where it shows up if you know.

Each run picks from **Open** first, then goes looking for new breakage.
When a run fixes an item, it moves it to **Fixed** with the PR number.
Anything that is a design or product decision is never fixed by the run:
it stays here and is flagged in the PR for you to decide.

Before measuring speed, read *Method* and *What a run should raise, not
skip* in `docs/performance-log.md`: load is measured over a simulated
10 Mbit/s connection as well as from disk, and a big gain that changes the
looks a little is brought to Tred, not dropped.

## Open

- **First visit on the web: the screen is empty until every script has
  arrived** (2026-12-24). About 1.2 s at 10 Mbit/s and 7 s at 1.6 Mbit/s in
  the nightly run's container since the scripts download side by side
  (2026-12-25; 3.3 s and 14 s before). The ATLAS title could show at once and the sculpture fade in
  when it is ready. How that looks is a design call: Tred decides it before
  it is built.
- **Refine on the body: "The front" and "The back" only click on parts of
  their text** (Tred, 2026-12-13). On Targets, in the Refine step, the two
  side buttons (`.rf-f` in `js/targets-muscles.js`) don't react across their
  whole label: only some parts of the text select the side.
  *Nightly 2026-12-14:* one cause fixed: the bottom strip of "The front"
  (the f's tail) was hit as "The back", whose glyph box reaches up into it.
  Otherwise, in Chromium at nine window sizes, every point of both buttons
  turns the body. Still open: which browser, and which part of the words
  doesn't react? Tred (2026-12-15): it shows in Firefox. *Nightly
  2026-12-16:* not checked, as no Firefox is installed in the run's
  container.
  *Nightly 2026-12-18:* not reproduced in Firefox 1543 (headed, WebGL on)
  or WebKit 26.6 either: 160 real clicks each at random points across both
  words, at 1440 × 900, 1280 × 800, 1920 × 1080 and 1180 × 800, all turned
  the body. Still open: does it show on Tred's own Firefox, and where?
- **Your week, to start: the bars don't all react to hover** (Tred,
  2026-12-13). On Targets' "Your week, to start" (`.tw-band` in
  `js/targets-train.js`), the Push, Legs and Core bars show their hover
  effect, Pull shows none, and Legs only reacts over part of its bar.
  *Nightly 2026-12-14:* not reproduced in Chromium (1280 to 1470 wide,
  8 to 16 muscles): every bar grows under the pointer across its whole
  width. What does differ: the body lights the family pointed at, and the
  figure faces front there, so Pull's lats, upper back and traps, and
  Legs' hamstrings, glutes and calves, are lit out of sight. If that is
  the missing effect, whether the figure should turn is a design call.
  *Nightly 2026-12-18:* not reproduced in Firefox or WebKit either (four
  sizes, 1 to 4 families): every bar matches `:hover` and grows to 1.22×
  across its whole width.

- **For Tred to decide: the sculpture's positions a little rounder**
  (2026-12-25). Positions kept to 0.01 cm and normals to 11 bits take 173 KB
  (compressed) off the 891 KB model: ready 0.13 s sooner at 10 Mbit/s, 0.8 s at
  1.6. 18 to 270 pixels of a 1440 × 900 picture move by more than 8 levels.
- **For Tred to decide: publish without the comments** (2026-12-25). Spaces and
  comments taken out of the published copy only: 141 KB less, ready 0.1 s
  sooner at 10 Mbit/s. The published code would no longer be the repository's,
  word for word.
- **Week plan, the hours: the session's name touches the last line of the
  sentence** at 1440 × 900 and 1180 × 760, in every engine (2026-12-25).
- **Week plan, a day with six meals: a meal's name runs into the next dot**
  ("Breakfast•"), and a meal eaten inside the session has no name (2026-12-25).
- **Phone, short screens** (390 × 664, an iPhone with Safari's bars, and
  360 × 640): "Turn the ring, a block a year" is cut off by the foot of the
  screen, the middle meal's hour is missing on "When do you eat?", and at
  360 × 640 a footprint sits under the big number (2026-12-25).
- **Without WebGL, Measure hides the ring** but still says "Lift the ring, or
  lower it." (2026-12-25).

## Fixed

- **Phone: words left over the bands** after a swipe made while Programs
  arrives (this PR, 2026-12-25).
- **Meals the user moved lost their order** when bedtime changed, and went back
  on a reload (this PR, 2026-12-25).
- **A session carried to another day could land in the last hour before bed**
  (this PR, 2026-12-25).
- **Nutrition's rainbow didn't answer the pointer** (this PR, 2026-12-25).
- **Nutrition with six meals: a comma alone on its line** (this PR, 2026-12-25).
- **"Four sessions in the evening" said of a week that isn't** (this PR,
  2026-12-25).

- **Performance check: the breathing selection on Targets** (PR #164,
  2026-12-12): measured and optimized (this PR). The breathing alone now
  draws about 30 times a second instead of every frame, with the sway's
  speed unchanged: on a GPU that keeps up, about 40 % less CPU. On a
  software GPU (SwiftShader) the body's draw itself is the cost, ~10 fps
  and ~1.2 CPU cores while anything is selected, so whether to keep the
  always-on breathing there is flagged in the PR. Numbers in
  `docs/performance-log.md`.
