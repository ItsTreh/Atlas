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
- **For Tred to decide: the title before the body** (2026-12-28). A copy shows
  ATLAS after 0.7 s instead of 3.5 on a first visit at 10 Mbit/s, in all five
  openings, and the sculpture fades in behind it when it arrives.
- **For Tred to decide: a program lit on the body at 30 frames a second**
  (2026-12-28), as a selection's breathing already is. Its lines keep their
  speed; about 40 % less work while Your muscles stands open.
- **Upright tablets and narrow windows** (2026-12-28): Measure, Nutrition and the
  Week plan are the desktop's plate made small, so the words are tiny. Measure
  says "Lift the ring" and Nutrition "Pull the arch wider" with neither drawn,
  and on the Week plan the line runs through the sentence. It needs a design.
- **For Tred to decide: a session's name runs into the Week plan's sentence**
  (2026-12-28, on `main` too). At 1440 × 900 and 1680 × 1050, Full Body, Saturday:
  "Pull + Legs + Core" lies over "I've trained". Wider screens have more room, but
  less the later the session. Move the name, or the sentence?
- **Phone, 320 × 568** (2026-12-28): on Measure's last screen "Spin the ring" runs
  into "Nutrition is next", and on "How much do you move?" the marks touch the
  title.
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

- **Performance check: the breathing selection on Targets** (PR #164,
  2026-12-12): measured and optimized (this PR). The breathing alone now
  draws about 30 times a second instead of every frame, with the sway's
  speed unchanged: on a GPU that keeps up, about 40 % less CPU. On a
  software GPU (SwiftShader) the body's draw itself is the cost, ~10 fps
  and ~1.2 CPU cores while anything is selected, so whether to keep the
  always-on breathing there is flagged in the PR. Numbers in
  `docs/performance-log.md`.
- **Phone: a reload on Programs went back to Full Body** and chose it, whatever
  program was being looked at (PR #207).
- **Nutrition on an upright tablet: the words touched the screen's edge** and
  came in up to two seconds late, waiting for a rainbow that isn't drawn there
  (PR #207).
