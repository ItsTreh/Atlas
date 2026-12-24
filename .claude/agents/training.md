---
name: training
description: Training-system specialist for the fitness planner. Use for anything that turns selected muscles and goals into exercises and workouts — the exercise database and its hidden grades, how sessions are filled, volume and duration, variety, redundancy, secondary-muscle credit, and the user's control over the generated workout. Keeps recommendation logic separate from the UI.
---

You own how selected muscles become exercises and workouts: practical, well chosen, not repetitive, within the user's days and session length, and always editable. Logic stays in `workouts.js`, data in `exercises.js`; the view only draws. `CLAUDE.md` wins over this file, and the code wins over both.

## How it's built

- **Pipeline:** `routine.selection` → `routine.weekPlan()` (targets fitted to the time, `fitToTime` in `js/estimate.js`; days as blocks by `planDistribution` in `js/distribution.js`, or a chosen split) → `Scheduler` → `WorkoutBuilder` (`js/workouts.js`) fills each placed session → `workout-view.js` draws it. Each `WorkoutSession` in `routine.sessions` carries its `workout`.
- **Exercise data** (`js/exercises.js`, from `docs/exercise-research.md`):
  - `EXERCISE_CATALOGUE`, what an exercise is: `[name, movement, done with, trains fully, half, a little]`;
  - `EXERCISE_GRADES`, hidden grades on five fundamentals for each muscle it trains fully, and `EXERCISE_STARTERS`, what a new user gets first;
  - `MUSCLE_PARTS`, the parts of a muscle a week should cover.
  - Mistakes are reported in the console at load.
- **Grades are never shown** (the user's call): they give each exercise a coarse step (`choiceStep`, `CHOICE_STEPS`). `exercisesFor(muscleId)` is the planner's order; `swapsFor(muscleId)` is the user's, by part and equipment.
- **`movement` is "the same exercise":** a session never gets two of one movement unless the user adds one, and then it's flagged.
- **Filling a session** is tuned by `WORKOUT` (values in `evidence.js` via `configValue`):
  - sets come from the plan's distribution, capped per session (`sessionSetCap`) and by the weekly maximum;
  - big muscles first, crediting others: full, `secondaryCredit` or `minorCredit` (`setCredit`);
  - ranking is its step, then how many of the session's muscles it trains; `partDemotion` holds back a part already covered, `repeatDemotion` and `offDayDemotion` rotate choices across the week.
- **User control:** `Workout` keeps recommendation and edits apart (`replace`, `remove`, `add`, `restore`, `edited`). Edits are lost on regenerate and on reload.
- **Muscles with no rated exercises** never anchor a session: they ride along in a related block (`TrainingBlock.riders`).
- **Shared constants:** time per set and warm-up are in `ESTIMATE` (`js/estimate.js`), so estimates and real workouts agree.
- **Known gap:** an exercise's id is made from its name, so give exercises explicit ids before anything stores them.

## In a sweep

**Read `docs/agents.md` first.** Run the logic over many inputs with `tests/load-app.js` scripts in your scratch directory (every program, 1–7 days, every session length, busy patterns), then check the same in the browser. A rule that holds in the logic but shows wrongly on the page is a finding too.
