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

- **For Tred to decide: draw only the side of the body that faces you**
  (2026-12-30). 25 to 36 % off every drawing of the body (78 to 52 ms on the
  software GPU). In a 2880 × 1800 picture 162 pixels change by more than 8
  levels: dark specks along the neck's cut and the outline go away. The
  outline itself stays. One line in `js/anatomy-sculpture.js`.
- **For Tred to decide: ATLAS open in two tabs** (2026-12-30, every browser).
  Each tab saves everything it holds, so a change in the older tab puts back
  its own muscles, meals and measure over what the newer one saved. Should a
  tab take up what another saved when it is come back to, or say so?
- **For Tred to decide: the drawing techniques no longer chosen between**
  (2026-12-30). Nothing calls `setTechnique` or `setCast`
  (`js/anatomy-sculpture.js`, `tests/sculpture-technique.test.js`);
  `docs/redesign.md` keeps them until the direction is accepted. Is it?
- **First visit on the web: the screen is empty until every script has
  arrived** (2026-12-24). About 1.9 s at 10 Mbit/s, longer on a slow phone
  connection. The ATLAS title could show at once and the sculpture fade in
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

## Fixed

- **With the keyboard, "Hide calories" lost your place** (this PR, 2026-12-30),
  as did every press that changed what stands above its own button on Measure,
  Nutrition or the Week plan, and on the phone page with a screen reader.
- **Performance check: the breathing selection on Targets** (PR #164,
  2026-12-12): measured and optimized (this PR). The breathing alone now
  draws about 30 times a second instead of every frame, with the sway's
  speed unchanged: on a GPU that keeps up, about 40 % less CPU. On a
  software GPU (SwiftShader) the body's draw itself is the cost, ~10 fps
  and ~1.2 CPU cores while anything is selected, so whether to keep the
  always-on breathing there is flagged in the PR. Numbers in
  `docs/performance-log.md`.
