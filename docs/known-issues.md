# Known issues

The list the nightly break-and-fix run works from (Mon, Wed and Fri, 1 AM
Mexico City). Add a line under **Open** whenever you spot something; one
issue per line, in plain words, with where it shows up if you know.

Each run picks from **Open** first, then goes looking for new breakage.
When a run fixes an item, it moves it to **Fixed** with the PR number.
Anything that is a design or product decision is never fixed by the run:
it stays here and is flagged in the PR for you to decide.

## Open

- **Performance check: the breathing selection on Targets** (PR #164,
  2026-12-12). While any muscle is selected, the sculpture now redraws every
  frame on Targets. Measure its cost on a very slow machine (throttled CPU,
  software GPU such as SwiftShader, a small integrated GPU) and optimize it
  without changing how it looks, for example a lower frame rate for the sway
  alone or cheaper shader work for regions that only breathe. Record the
  before and after numbers in `docs/performance-log.md`. If it can't be made
  cheap enough on very slow machines, say so in the PR: Tred will then undo
  the always-on breathing (that undo is his call, not the run's).

- **Refine on the body: "The front" and "The back" only click on parts of
  their text** (Tred, 2026-12-13). On Targets, in the Refine step, the two
  side buttons (`.rf-f` in `js/targets-muscles.js`) don't react across their
  whole label: only some parts of the text select the side.
- **Your week, to start: the bars don't all react to hover** (Tred,
  2026-12-13). On Targets' "Your week, to start" (`.tw-band` in
  `js/targets-train.js`), the Push, Legs and Core bars show their hover
  effect, Pull shows none, and Legs only reacts over part of its bar.

## Fixed

- (nothing yet)
