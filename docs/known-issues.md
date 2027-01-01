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
  *Nightly 2027-01-01:* not reproduced at Windows' usual scales (125 % and
  150 %) in Firefox, Chromium or WebKit either.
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
  (2026-12-25). Positions kept to 0.01 cm and normals to 11 bits take 144 KB
  (compressed) off the 632 KB model (2027-01-01): about 0.1 s sooner at
  10 Mbit/s, 0.7 s at 1.6. 18 to 270 pixels of a 1440 × 900 picture move by more than 8 levels.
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
- **For Tred to decide: small letters on laptop windows** (2027-01-01). The page
  shrinks with the window, its smallest words too: 8.9 px at 1536 × 730, 7.8 at
  1366 × 641, 7.2 at 1280 × 585, 6.8 at 960 × 560 (a 200 % zoom). A floor of
  10 or 11 px would move some lines.
- **For Tred to decide: Windows' high contrast** (2027-01-01) takes away what is
  drawn with a background: the week's line, the chosen options, the line under
  the stage you are in, the blocks of sets. Keeping them means drawing them in
  the system's colours.
- **For Tred to decide: keep the edits to a built week** (2027-01-01). A swapped
  exercise, a moved session or a removed one is gone after a reload, as the
  README says, and nothing on the page says so. Keep them, or leave it?
- **For Tred to decide: the week printed** (2027-01-01) on A4 across loses half
  of Saturday and all of Sunday. There is no print layout.

## Fixed

- **A finger couldn't scroll Your muscles or Training focus** on a tablet or a
  touchscreen laptop (this PR, 2027-01-01).
- **A tablet turned, or a window narrowed and back, lost its place** on both of
  Targets' pages (this PR, 2027-01-01).
- **A height typed as 1.80, 5'11 or 5.11** became the shortest allowed, or the
  wrong one, and "154 lbs" typed where kg are asked was 154 kg (this PR,
  2027-01-01).
- **Nutrition read a day out with less protein than it shows** (this PR, 2027-01-01).
- **Begin again deleted everything** when the window was left while its key was
  held (this PR, 2027-01-01).
- **Alt or Cmd with an arrow turned a step** where the browser should go back
  (this PR, 2027-01-01).
- **The body stayed blurred** when the window was moved to a finer screen (this
  PR, 2027-01-01).
- **Nutrition: a new weight, then a reload, served other dishes** than the ones
  just shown (this PR, 2027-01-01).
- **Phone: a screen reader was stuck on the first page,** read every digit of
  each estimate, and words no longer there (this PR, 2027-01-01).
- **Phone: going home, or a call, turned the page** or pressed what was under
  the finger (this PR, 2027-01-01).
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
