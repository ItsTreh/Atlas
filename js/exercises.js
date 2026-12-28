/* ===========================================================================
   Exercise database — data only, no page code.

   Kept in parts, so each can grow without touching the others:

     EXERCISE_CATALOGUE  what an exercise IS: its movement, what it is done
                         with, and the muscles it trains, in three steps:
                         fully, half, a little.
     EXERCISE_GRADES     how good a starting point it is for a muscle, on five
                         fundamentals. Hidden: the page never shows a grade or
                         a ranking, it simply gives the exercises (the user's
                         call, 2026-12-24).
     EXERCISE_STARTERS   what a new user gets first for each muscle.
     MUSCLE_PARTS        the parts of a muscle that need an exercise of their
                         own, as one popular exercise misses some of them.

   Where all of it comes from: docs/exercise-research.md. The grades are
   ATLAS's judgement, built on trials where there are any; not a finding.

   To add an exercise: add it to the catalogue, then grade it for each muscle
   it trains fully. Mistakes are reported in the console at load.
   ========================================================================= */

/**
 * Movements. Two exercises with the same movement are "essentially the same
 * exercise" for planning: a session never gets both unless the user asks.
 */
const MOVEMENTS = Object.freeze({
  "flat-press":         "Flat press",
  "incline-press":      "Incline press",
  "dip":                "Dip",
  "chest-fly":          "Chest fly",
  "overhead-extension": "Overhead triceps extension",
  "lying-extension":    "Lying triceps extension",
  "pressdown":          "Triceps pressdown",
  "triceps-machine":    "Triceps extension machine",
  "triceps-kickback":   "Triceps kickback",
  "close-grip-press":   "Close-grip press",
  "vertical-pull":      "Vertical pull",
  "row":                "Row",
  "wide-row":           "Wide row",
  "lat-isolation":      "Lat isolation",
  "face-pull":          "Face pull",
  "lateral-raise":      "Lateral raise",
  "rear-delt-fly":      "Rear delt fly",
  "overhead-press":     "Overhead press",
  "squat":              "Squat",
  "lunge":              "Lunge / split squat",
  "leg-press":          "Leg press",
  "knee-extension":     "Knee extension",
  "stretch-curl":       "Curl, arm behind the body",
  "preacher-curl":      "Preacher curl",
  "curl":               "Standing curl",
  "hammer-curl":        "Neutral-grip curl",
  "hip-abduction":      "Hip abduction",
  "hip-thrust":         "Hip thrust",
  "hinge":              "Hip hinge",
  "glute-kickback":     "Glute kickback",
  "knee-flexion":       "Knee flexion (leg curl)",
  "shrug":              "Shrug",
  "y-raise":            "Y raise",
  "wrist-curl":         "Wrist curl",
  "wrist-extension":    "Wrist extension",
  "reverse-curl":       "Reverse-grip curl",
  "hip-adduction":      "Hip adduction",
  "calf-raise":         "Calf raise, knee straight",
  "calf-press":         "Calf raise on the leg press",
  "seated-calf-raise":  "Calf raise, knee bent",
  "crunch":             "Crunch",
  "reverse-crunch":     "Reverse crunch",
  "leg-raise":          "Leg raise",
  "rollout":            "Rollout",
  "trunk-rotation":     "Trunk rotation",
  "anti-rotation":      "Anti-rotation press",
  "side-plank":         "Side plank",
  "side-bend":          "Side bend",
  "back-extension":     "Back extension"
});

/**
 * Compound movements: several joints working, heavy loads. They are done
 * for fewer reps with longer rests than isolation work (see LIFT_KINDS in
 * workouts.js). Every other movement counts as isolation.
 */
const COMPOUND_MOVEMENTS = Object.freeze(new Set([
  "flat-press", "incline-press", "dip", "close-grip-press", "overhead-press",
  "vertical-pull", "row", "wide-row",
  "squat", "lunge", "leg-press", "hip-thrust", "hinge"
]));

/** What an exercise is done with. "body" needs no equipment, or a bar, step or wheel at most. */
const EXERCISE_KITS = Object.freeze(["machine", "cable", "barbell", "dumbbell", "body"]);

/* --------------------------------------------------------------------------
   Catalogue:  [name, movement, done with, fully, half, a little]
   What a set counts for each muscle: 1 fully, PLANNER_CONFIG.secondaryCredit
   half, PLANNER_CONFIG.minorCredit a little (setCredit, set-credit.js). The
   steps are estimates, one rule per movement (docs/exercise-research.md,
   section 3).

   Two of the rules need a word. Pressing for the chest trains only the FRONT
   of the shoulder, so for the whole shoulder it counts a little: a bench day
   must not make the shoulders look done. And squats give the adductors half
   (the user's decision, 2026-10-30).
   -------------------------------------------------------------------------- */
const EXERCISE_CATALOGUE = [
  // chest
  ["Machine Chest Press",      "flat-press",    "machine",  ["chest"], ["triceps"], ["shoulders"]],
  ["Bench Press",              "flat-press",    "barbell",  ["chest"], ["triceps"], ["shoulders"]],
  ["Dumbbell Bench Press",     "flat-press",    "dumbbell", ["chest"], ["triceps"], ["shoulders"]],
  ["Smith Machine Bench Press", "flat-press",   "machine",  ["chest"], ["triceps"], ["shoulders"]],
  ["Push-Up",                  "flat-press",    "body",     ["chest"], ["triceps"], ["shoulders"]],
  ["Incline Bench Press",      "incline-press", "barbell",  ["chest"], ["triceps"], ["shoulders"]],
  ["Incline Dumbbell Press",   "incline-press", "dumbbell", ["chest"], ["triceps"], ["shoulders"]],
  ["Incline Smith Machine Press", "incline-press", "machine", ["chest"], ["triceps"], ["shoulders"]],
  ["Dips",                     "dip",           "body",     ["chest"], ["triceps"], ["shoulders"]],
  ["Pec Deck",                 "chest-fly",     "machine",  ["chest"]],
  ["Cable Fly",                "chest-fly",     "cable",    ["chest"]],
  ["Dumbbell Fly",             "chest-fly",     "dumbbell", ["chest"]],

  // shoulders
  ["Dumbbell Lateral Raise",   "lateral-raise",  "dumbbell", ["shoulders"], [], ["traps"]],
  ["Cable Lateral Raise",      "lateral-raise",  "cable",    ["shoulders"], [], ["traps"]],
  ["Machine Lateral Raise",    "lateral-raise",  "machine",  ["shoulders"], [], ["traps"]],
  ["Reverse Pec Deck",         "rear-delt-fly",  "machine",  ["shoulders"], ["upper-back"], ["traps"]],
  ["Reverse Cable Crossover",  "rear-delt-fly",  "cable",    ["shoulders"], ["upper-back"], ["traps"]],
  ["Bent-Over Reverse Fly",    "rear-delt-fly",  "dumbbell", ["shoulders"], ["upper-back"], ["traps"]],
  ["Face Pull",                "face-pull",      "cable",    ["shoulders"], ["upper-back"], ["traps"]],
  ["Machine Shoulder Press",   "overhead-press", "machine",  ["shoulders"], ["triceps"], ["traps"]],
  ["Dumbbell Overhead Press",  "overhead-press", "dumbbell", ["shoulders"], ["triceps"], ["traps"]],
  ["Barbell Overhead Press",   "overhead-press", "barbell",  ["shoulders"], ["triceps"], ["traps"]],

  // triceps
  ["Overhead Cable Triceps Extension",    "overhead-extension", "cable",    ["triceps"]],
  ["Two-Hand Dumbbell Overhead Extension", "overhead-extension", "dumbbell", ["triceps"]],
  ["One-Arm Dumbbell Overhead Extension", "overhead-extension", "dumbbell", ["triceps"]],
  ["Triceps Pressdown",                   "pressdown",          "cable",    ["triceps"]],
  ["Triceps Extension Machine",           "triceps-machine",    "machine",  ["triceps"]],
  ["Skullcrushers",                       "lying-extension",    "barbell",  ["triceps"]],
  ["Dumbbell Skullcrushers",              "lying-extension",    "dumbbell", ["triceps"]],
  ["Cable Triceps Kickbacks",             "triceps-kickback",   "cable",    ["triceps"]],
  ["Close-Grip Bench Press",              "close-grip-press",   "barbell",  ["triceps"], ["chest"], ["shoulders"]],
  ["Close-Hand Push-Up",                  "close-grip-press",   "body",     ["triceps"], ["chest"], ["shoulders"]],

  // back
  ["Lat Pulldown",             "vertical-pull", "cable",    ["lats"], ["biceps", "upper-back"], ["shoulders", "traps", "forearms"]],
  ["Assisted Pull-Up",         "vertical-pull", "machine",  ["lats"], ["biceps", "upper-back"], ["shoulders", "traps", "forearms"]],
  ["Pull-Up",                  "vertical-pull", "body",     ["lats"], ["biceps", "upper-back"], ["shoulders", "traps", "forearms"]],
  ["Chin-Up",                  "vertical-pull", "body",     ["lats"], ["biceps", "upper-back"], ["shoulders", "traps", "forearms"]],
  ["Straight-Arm Pulldown",    "lat-isolation", "cable",    ["lats"]],
  ["Cable Row",                "row",           "cable",    ["lats", "upper-back"], ["biceps", "traps"], ["shoulders", "forearms"]],
  ["Machine Row",              "row",           "machine",  ["upper-back", "lats"], ["biceps", "traps"], ["shoulders", "forearms"]],
  ["Chest-Supported Row",      "row",           "dumbbell", ["upper-back", "lats"], ["biceps", "traps"], ["shoulders", "forearms"]],
  ["1-Arm Dumbbell Row",       "row",           "dumbbell", ["lats", "upper-back"], ["biceps", "traps"], ["shoulders", "forearms"]],
  ["Bent-Over Barbell Row",    "row",           "barbell",  ["upper-back", "lats"], ["biceps", "traps"], ["shoulders", "forearms", "lower-back"]],
  ["Inverted Row",             "row",           "body",     ["upper-back", "lats"], ["biceps", "traps"], ["shoulders", "forearms"]],
  ["Wide-Grip Cable Row",      "wide-row",      "cable",    ["upper-back", "traps"], ["lats", "biceps", "shoulders"], ["forearms"]],

  // traps
  ["Dumbbell Shrug",           "shrug",         "dumbbell", ["traps"]],
  ["Cable Shrug",              "shrug",         "cable",    ["traps"]],
  ["Barbell Shrug",            "shrug",         "barbell",  ["traps"]],
  ["Incline Y Raise",          "y-raise",       "dumbbell", ["traps"]],

  // biceps
  ["Cable Curl",               "curl",          "cable",    ["biceps"], [], ["forearms"]],
  ["Standing Dumbbell Curl",   "curl",          "dumbbell", ["biceps"], [], ["forearms"]],
  ["EZ Bar Curl",              "curl",          "barbell",  ["biceps"], [], ["forearms"]],
  ["Dumbbell Preacher Curl",   "preacher-curl", "dumbbell", ["biceps"], [], ["forearms"]],
  ["Machine Preacher Curl",    "preacher-curl", "machine",  ["biceps"], [], ["forearms"]],
  ["Facing-Away Cable Curl",   "stretch-curl",  "cable",    ["biceps"], [], ["forearms"]],
  ["Incline Curl",             "stretch-curl",  "dumbbell", ["biceps"], [], ["forearms"]],
  ["Hammer Curl",              "hammer-curl",   "dumbbell", ["biceps"], [], ["forearms"]],

  // forearms
  ["Dumbbell Wrist Curl",      "wrist-curl",      "dumbbell", ["forearms"]],
  ["Cable Wrist Curl",         "wrist-curl",      "cable",    ["forearms"]],
  ["Dumbbell Wrist Extension", "wrist-extension", "dumbbell", ["forearms"]],
  ["Cable Wrist Extension",    "wrist-extension", "cable",    ["forearms"]],
  ["Reverse Curl",             "reverse-curl",    "barbell",  ["forearms"], ["biceps"]],

  // quads and glutes
  ["45-Degree Leg Press",      "leg-press",      "machine",  ["quads", "glutes"]],
  ["Barbell Back Squat",       "squat",          "barbell",  ["quads", "glutes"], ["adductors"], ["lower-back"]],
  ["Barbell Front Squat",      "squat",          "barbell",  ["quads", "glutes"], ["adductors"], ["lower-back"]],
  ["Low-Bar Squat",            "squat",          "barbell",  ["quads", "glutes"], ["adductors"], ["lower-back"]],
  ["Smith Machine Squat",      "squat",          "machine",  ["quads", "glutes"], ["adductors"]],
  ["Hack Squat",               "squat",          "machine",  ["quads", "glutes"], ["adductors"]],
  ["Goblet Squat",             "squat",          "dumbbell", ["quads", "glutes"], ["adductors"]],
  ["Bodyweight Squat",         "squat",          "body",     ["quads", "glutes"], ["adductors"]],
  ["Bulgarian Split Squat",    "lunge",          "dumbbell", ["quads", "glutes"], ["adductors"]],
  ["Dumbbell Split Squat",     "lunge",          "dumbbell", ["quads", "glutes"], ["adductors"]],
  ["Walking Lunge",            "lunge",          "dumbbell", ["glutes", "quads"], [], ["adductors"]],
  ["Step Ups",                 "lunge",          "dumbbell", ["glutes", "quads"], [], ["adductors"]],
  ["Smith Machine Lunge",      "lunge",          "machine",  ["glutes", "quads"], [], ["adductors"]],
  ["Leg Extension",            "knee-extension", "machine",  ["quads"]],
  ["Reverse Nordic",           "knee-extension", "body",     ["quads"]],
  ["Machine Hip Thrust",       "hip-thrust",     "machine",  ["glutes"]],
  ["Barbell Hip Thrust",       "hip-thrust",     "barbell",  ["glutes"]],
  ["Single-Leg Dumbbell Hip Thrust", "hip-thrust", "dumbbell", ["glutes"]],
  ["One-Leg Glute Bridge",     "hip-thrust",     "body",     ["glutes"]],
  ["Glute Kickback",           "glute-kickback", "cable",    ["glutes"]],
  ["Machine Hip Abduction",    "hip-abduction",  "machine",  ["glutes"]],

  // hamstrings: curls, and the hinges, which train the glutes too
  ["Seated Leg Curl",          "knee-flexion",   "machine",  ["hamstrings"]],
  ["Lying Leg Curl",           "knee-flexion",   "machine",  ["hamstrings"]],
  ["Nordic Curl",              "knee-flexion",   "body",     ["hamstrings"]],
  ["Sliding Leg Curl",         "knee-flexion",   "body",     ["hamstrings"]],
  ["45-Degree Back Extension", "hinge",          "machine",  ["hamstrings", "glutes"], ["lower-back"]],
  ["Dumbbell Romanian Deadlift", "hinge",        "dumbbell", ["hamstrings", "glutes"], ["lower-back"], ["forearms"]],
  ["Romanian Deadlift",        "hinge",          "barbell",  ["hamstrings", "glutes"], ["lower-back"], ["forearms"]],
  ["Deadlift",                 "hinge",          "barbell",  ["hamstrings", "glutes"], ["lower-back"], ["forearms"]],

  // adductors
  ["Machine Hip Adduction",    "hip-adduction",  "machine",  ["adductors"]],
  ["Cable Hip Adduction",      "hip-adduction",  "cable",    ["adductors"]],
  ["Copenhagen Plank",         "hip-adduction",  "body",     ["adductors"]],
  ["Side-Lying Leg Lift",      "hip-adduction",  "body",     ["adductors"]],

  // calves
  ["Standing Calf Raise",      "calf-raise",     "machine",  ["calves"]],
  ["Smith Machine Calf Raise", "calf-raise",     "machine",  ["calves"]],
  ["One-Leg Calf Raise",       "calf-raise",     "body",     ["calves"]],
  ["Leg Press Calf Raise",     "calf-press",     "machine",  ["calves"]],
  ["Seated Calf Raise",        "seated-calf-raise", "machine", ["calves"]],

  // abs
  ["Weighted Crunch",          "crunch",         "dumbbell", ["abs"]],
  ["Machine Crunch",           "crunch",         "machine",  ["abs"]],
  ["Cable Crunch",             "crunch",         "cable",    ["abs"]],
  ["Reverse Crunch",           "reverse-crunch", "body",     ["abs"]],
  ["Knee Raise",               "leg-raise",      "body",     ["abs"], ["obliques"]],
  ["Hanging Leg Raise",        "leg-raise",      "body",     ["abs"], ["obliques"], ["forearms"]],
  ["Ab Wheel Rollout",         "rollout",        "body",     ["abs"], ["obliques"]],

  // obliques
  ["Torso Rotation Machine",   "trunk-rotation", "machine",  ["obliques"], [], ["abs"]],
  ["Cable Woodchop",           "trunk-rotation", "cable",    ["obliques"], [], ["abs"]],
  ["Dumbbell Side Bend",       "side-bend",      "dumbbell", ["obliques"]],
  ["Side Plank",               "side-plank",     "body",     ["obliques"], [], ["abs"]],
  ["Pallof Press",             "anti-rotation",  "cable",    ["obliques"], [], ["abs"]],

  // lower back
  ["Machine Back Extension",   "back-extension", "machine",  ["lower-back"]],
  ["Back Extension (Lower-Back Focus)", "back-extension", "machine", ["lower-back"], ["glutes", "hamstrings"]],
  ["Floor Back Extension",     "back-extension", "body",     ["lower-back"]]
];

/**
 * Exercises whose sets are not the usual length (LIFT_KINDS, workouts.js):
 * holds are counted in seconds, and light ones, with no weight to add, need
 * more repetitions to get hard. ATLAS's choice.
 */
const EXERCISE_REPS = Object.freeze({
  "Side Plank": "20–40 s", "Copenhagen Plank": "10–20 s",
  "Push-Up": "8–20", "Close-Hand Push-Up": "8–20", "Bodyweight Squat": "15–30",
  "One-Leg Glute Bridge": "10–20", "45-Degree Back Extension": "10–15"
});

/**
 * One short line of advice, where the research or common practice has one
 * worth giving. Shown when an exercise's stripe is pointed at (week-view.js).
 */
const EXERCISE_NOTES = Object.freeze({
  "Machine Chest Press":      "Set the seat so the handles sit at mid-chest.",
  "Bench Press":              "Use safety bars or a spotter.",
  "Incline Bench Press":      "Use safety bars or a spotter.",
  "Barbell Back Squat":       "Set the safety bars just below your lowest point.",
  "45-Degree Leg Press":      "Stop before your hips roll off the pad.",
  "Leg Extension":            "Lean back if the seat allows it.",
  "Lat Pulldown":             "Any grip works. Use the one that feels best.",
  "45-Degree Back Extension": "Bend at the hips, not the lower back.",
  "Romanian Deadlift":        "Push your hips back. Start light.",
  "Dumbbell Romanian Deadlift": "Push your hips back. Start light.",
  "Machine Hip Adduction":    "Start with a small opening and widen it over the weeks.",
  "Torso Rotation Machine":   "Start with a small turn.",
  "Standing Calf Raise":      "Lower your heel as far as is comfortable.",
  "Smith Machine Calf Raise": "Lower your heel as far as is comfortable.",
  "One-Leg Calf Raise":       "Lower your heel as far as is comfortable.",
  "Leg Press Calf Raise":     "Keep the safety stops on, and lower your heels as far as is comfortable."
});

/* --------------------------------------------------------------------------
   Grades, 0 to 3, for each muscle an exercise trains fully:

     growth   has a trial seen this muscle grow from it?
     range    is it hard where the muscle is stretched?
     focus    does the muscle do most of the work?
     loading  can weight be added for months, safely, alone?
     ease     can a beginner learn it in about one session?

   docs/exercise-research.md, section 5. A 0 for growth means it was tested
   and did little: such an exercise can be swapped in, never planned.
   -------------------------------------------------------------------------- */
const GRADE_ORDER = Object.freeze(["growth", "range", "focus", "loading", "ease"]);
/** What each grade counts for in the score. Growth leads; range and focus only settle close calls. */
const GRADE_WEIGHTS = Object.freeze({ growth: 2, range: 0.5, focus: 0.5, loading: 1, ease: 1 });
/** Under this in loading or ease, an exercise never goes before one that has it: not where a new user begins. */
const STARTING_GATE = 2;
/** Up to this far below the muscle's best score still counts as one of the good choices. */
const GOOD_CHOICE_MARGIN = 4;

const EXERCISE_GRADES = {
  chest: {
    "Machine Chest Press":                  [2, 2, 2, 3, 3],
    "Bench Press":                          [3, 2, 2, 2, 1],
    "Dumbbell Bench Press":                 [3, 3, 2, 2, 2],
    "Smith Machine Bench Press":            [2, 2, 2, 3, 2],
    "Incline Bench Press":                  [1, 2, 2, 1, 1],
    "Incline Dumbbell Press":               [1, 3, 2, 2, 2],
    "Incline Smith Machine Press":          [2, 2, 2, 3, 2],
    "Pec Deck":                             [2, 3, 3, 3, 3],
    "Cable Fly":                            [1, 3, 3, 2, 2],
    "Dumbbell Fly":                         [3, 3, 3, 1, 2],
    "Dips":                                 [1, 3, 1, 1, 0],
    "Push-Up":                              [3, 2, 2, 2, 2]
  },
  shoulders: {
    "Cable Lateral Raise":                  [3, 3, 3, 2, 2],
    "Dumbbell Lateral Raise":               [3, 1, 3, 2, 3],
    "Machine Lateral Raise":                [2, 2, 3, 3, 2],
    "Reverse Pec Deck":                     [2, 2, 2, 3, 3],
    "Reverse Cable Crossover":              [1, 3, 2, 2, 1],
    "Bent-Over Reverse Fly":                [1, 1, 2, 1, 2],
    "Face Pull":                            [1, 1, 1, 2, 2],
    "Machine Shoulder Press":               [1, 2, 2, 3, 2],
    "Dumbbell Overhead Press":              [1, 2, 2, 2, 2],
    "Barbell Overhead Press":               [1, 2, 2, 1, 1]
  },
  triceps: {
    "Overhead Cable Triceps Extension":     [3, 3, 3, 2, 2],
    "One-Arm Dumbbell Overhead Extension":  [1, 3, 2, 1, 2],
    "Two-Hand Dumbbell Overhead Extension": [1, 3, 3, 2, 2],
    "Triceps Pressdown":                    [2, 1, 3, 3, 3],
    "Skullcrushers":                        [2, 2, 3, 1, 1],
    "Dumbbell Skullcrushers":               [2, 2, 3, 1, 2],
    "Triceps Extension Machine":            [1, 2, 3, 3, 3],
    "Cable Triceps Kickbacks":              [1, 1, 2, 1, 2],
    "Close-Grip Bench Press":               [1, 1, 1, 2, 1],
    "Close-Hand Push-Up":                   [1, 1, 1, 2, 1]
  },
  biceps: {
    "Machine Preacher Curl":                [2, 2, 3, 3, 3],
    "Dumbbell Preacher Curl":               [3, 3, 3, 2, 2],
    "Incline Curl":                         [3, 2, 3, 2, 2],
    "Cable Curl":                           [3, 1, 3, 3, 3],
    "Facing-Away Cable Curl":               [3, 3, 3, 2, 2],
    "Standing Dumbbell Curl":               [2, 1, 3, 2, 3],
    "EZ Bar Curl":                          [2, 1, 3, 2, 3],
    "Hammer Curl":                          [1, 1, 2, 2, 3]
  },
  forearms: {
    "Dumbbell Wrist Curl":                  [2, 2, 3, 2, 3],
    "Cable Wrist Curl":                     [2, 2, 3, 2, 2],
    "Dumbbell Wrist Extension":             [1, 2, 3, 1, 3],
    "Cable Wrist Extension":                [1, 2, 3, 2, 2],
    "Reverse Curl":                         [1, 1, 1, 2, 2]
  },
  lats: {
    "Lat Pulldown":                         [2, 3, 2, 3, 3],
    "Pull-Up":                              [1, 3, 1, 1, 0],
    "Chin-Up":                              [1, 3, 1, 1, 0],
    "Assisted Pull-Up":                     [1, 3, 2, 3, 2],
    "Straight-Arm Pulldown":                [1, 2, 3, 2, 2],
    "Cable Row":                            [2, 2, 1, 3, 3],
    "Chest-Supported Row":                  [1, 1, 1, 3, 2],
    "Machine Row":                          [1, 2, 1, 3, 3],
    "1-Arm Dumbbell Row":                   [1, 1, 1, 2, 2],
    "Bent-Over Barbell Row":                [1, 1, 1, 1, 1],
    "Inverted Row":                         [1, 2, 1, 2, 2]
  },
  "upper-back": {
    "Cable Row":                            [1, 2, 1, 3, 3],
    "Chest-Supported Row":                  [1, 2, 2, 3, 2],
    "Machine Row":                          [1, 2, 2, 3, 3],
    "1-Arm Dumbbell Row":                   [1, 2, 1, 2, 2],
    "Bent-Over Barbell Row":                [1, 2, 1, 1, 1],
    "Inverted Row":                         [1, 2, 2, 2, 2],
    "Wide-Grip Cable Row":                  [1, 2, 2, 3, 2]
  },
  traps: {
    "Dumbbell Shrug":                       [2, 2, 2, 2, 3],
    "Cable Shrug":                          [1, 2, 2, 3, 2],
    "Barbell Shrug":                        [1, 2, 2, 2, 2],
    "Incline Y Raise":                      [1, 1, 1, 1, 1],
    "Wide-Grip Cable Row":                  [1, 2, 1, 3, 2]
  },
  quads: {
    "Barbell Back Squat":                   [3, 3, 2, 2, 1],
    "Barbell Front Squat":                  [1, 3, 1, 1, 0],
    "Low-Bar Squat":                        [1, 2, 1, 1, 0],
    "Smith Machine Squat":                  [3, 3, 2, 3, 2],
    "Hack Squat":                           [2, 3, 2, 3, 2],
    "45-Degree Leg Press":                  [3, 3, 2, 3, 3],
    "Goblet Squat":                         [1, 3, 1, 2, 2],
    "Bodyweight Squat":                     [2, 2, 2, 1, 3],
    "Bulgarian Split Squat":                [2, 3, 1, 2, 1],
    "Dumbbell Split Squat":                 [1, 2, 1, 2, 2],
    "Walking Lunge":                        [2, 2, 1, 1, 1],
    "Step Ups":                             [1, 2, 1, 1, 2],
    "Smith Machine Lunge":                  [1, 2, 1, 2, 2],
    "Leg Extension":                        [3, 2, 3, 3, 3],
    "Reverse Nordic":                       [2, 3, 3, 1, 1]
  },
  glutes: {
    "Barbell Back Squat":                   [3, 3, 1, 2, 1],
    "Barbell Front Squat":                  [1, 2, 1, 1, 0],
    "Low-Bar Squat":                        [1, 3, 1, 1, 0],
    "Smith Machine Squat":                  [1, 3, 1, 3, 2],
    "Hack Squat":                           [1, 2, 1, 3, 2],
    "45-Degree Leg Press":                  [3, 2, 1, 3, 3],
    "Goblet Squat":                         [1, 2, 1, 2, 2],
    "Bodyweight Squat":                     [2, 2, 1, 1, 3],
    "Bulgarian Split Squat":                [1, 3, 1, 2, 1],
    "Dumbbell Split Squat":                 [1, 2, 1, 2, 2],
    "Walking Lunge":                        [1, 2, 1, 1, 1],
    "Step Ups":                             [1, 2, 1, 1, 2],
    "Smith Machine Lunge":                  [1, 2, 1, 2, 2],
    "Machine Hip Thrust":                   [2, 2, 3, 3, 2],
    "Barbell Hip Thrust":                   [3, 2, 3, 2, 1],
    "Single-Leg Dumbbell Hip Thrust":       [1, 2, 2, 2, 1],
    "One-Leg Glute Bridge":                 [1, 1, 2, 1, 2],
    "Glute Kickback":                       [3, 1, 2, 2, 2],
    "Machine Hip Abduction":                [1, 1, 2, 3, 3],
    "Romanian Deadlift":                    [1, 3, 1, 2, 1],
    "Dumbbell Romanian Deadlift":           [1, 3, 1, 2, 1],
    "45-Degree Back Extension":             [1, 2, 1, 2, 2],
    "Deadlift":                             [1, 2, 1, 2, 1]
  },
  hamstrings: {
    "Seated Leg Curl":                      [3, 3, 3, 3, 3],
    "Lying Leg Curl":                       [2, 1, 3, 3, 3],
    "Nordic Curl":                          [3, 2, 3, 0, 0],
    "Sliding Leg Curl":                     [1, 1, 2, 1, 1],
    "Romanian Deadlift":                    [3, 3, 2, 2, 1],
    "Dumbbell Romanian Deadlift":           [2, 3, 2, 2, 1],
    "45-Degree Back Extension":             [3, 2, 2, 2, 2],
    "Deadlift":                             [1, 2, 1, 2, 1]
  },
  adductors: {
    "Machine Hip Adduction":                [1, 3, 3, 3, 3],
    "Cable Hip Adduction":                  [2, 1, 2, 2, 2],
    "Copenhagen Plank":                     [2, 2, 2, 1, 1],
    "Side-Lying Leg Lift":                  [1, 0, 3, 1, 3]
  },
  calves: {
    "Standing Calf Raise":                  [3, 3, 3, 3, 3],
    "Leg Press Calf Raise":                 [3, 3, 3, 3, 3],
    "Smith Machine Calf Raise":             [3, 3, 3, 3, 2],
    "One-Leg Calf Raise":                   [2, 3, 3, 2, 3],
    "Seated Calf Raise":                    [0, 1, 2, 3, 2]
  },
  abs: {
    "Cable Crunch":                         [1, 2, 2, 2, 2],
    "Machine Crunch":                       [1, 2, 2, 3, 2],
    "Weighted Crunch":                      [3, 1, 3, 2, 3],
    "Reverse Crunch":                       [3, 1, 2, 1, 2],
    "Ab Wheel Rollout":                     [3, 2, 2, 1, 1],
    "Hanging Leg Raise":                    [1, 1, 1, 1, 0],
    "Knee Raise":                           [1, 1, 1, 2, 2]
  },
  obliques: {
    "Cable Woodchop":                       [2, 2, 1, 2, 2],
    "Torso Rotation Machine":               [2, 3, 3, 3, 2],
    "Side Plank":                           [2, 1, 2, 1, 3],
    "Dumbbell Side Bend":                   [1, 3, 2, 3, 3],
    "Pallof Press":                         [0, 1, 1, 1, 2]
  },
  "lower-back": {
    "Machine Back Extension":               [2, 3, 3, 3, 2],
    "Back Extension (Lower-Back Focus)":    [1, 2, 1, 2, 2],
    "Floor Back Extension":                 [1, 0, 2, 1, 3]
  }
};

/**
 * What a new user gets for each muscle: the first exercise, then the one that
 * joins it. Chosen from the grades; scores within a point of each other were
 * settled by judgement (cover the part usually missed, train more at once, be
 * easier to learn). docs/exercise-research.md, section 5, "The starting list".
 */
const EXERCISE_STARTERS = Object.freeze({
  chest:        ["Machine Chest Press", "Pec Deck"],
  shoulders:    ["Dumbbell Lateral Raise", "Reverse Pec Deck"],
  triceps:      ["Overhead Cable Triceps Extension", "Triceps Pressdown"],
  biceps:       ["Cable Curl", "Dumbbell Preacher Curl"],
  forearms:     ["Dumbbell Wrist Curl", "Cable Wrist Extension"],
  lats:         ["Lat Pulldown", "Cable Row"],
  "upper-back": ["Cable Row", "Chest-Supported Row"],
  traps:        ["Dumbbell Shrug", "Wide-Grip Cable Row"],
  quads:        ["45-Degree Leg Press", "Leg Extension"],
  glutes:       ["45-Degree Leg Press", "Machine Hip Thrust"],
  hamstrings:   ["Seated Leg Curl", "45-Degree Back Extension"],
  adductors:    ["Machine Hip Adduction", "Cable Hip Adduction"],
  calves:       ["Standing Calf Raise", "Leg Press Calf Raise"],
  abs:          ["Weighted Crunch", "Machine Crunch"],
  obliques:     ["Torso Rotation Machine", "Cable Woodchop"],
  "lower-back": ["Machine Back Extension", "Back Extension (Lower-Back Focus)"]
});

/**
 * The parts of a muscle, each with the movements that train it. The planner
 * goes to a part the week has not trained yet before giving another one more
 * work (WorkoutBuilder.bestFor). `with`: a chosen muscle whose own lifts
 * already train the part, so it needs nothing here: chest presses work the
 * front of the shoulder. `main`: the part to train when there is room for only
 * one. Muscles not listed need no such care.
 */
const MUSCLE_PARTS = Object.freeze({
  shoulders:  [{ part: "side",  movements: ["lateral-raise"] },
               { part: "rear",  movements: ["rear-delt-fly", "face-pull"] },
               { part: "front", movements: ["overhead-press"], with: ["chest"] }],
  quads:      [{ part: "outer muscles",  movements: ["leg-press", "squat", "lunge"], main: true },
               { part: "rectus femoris", movements: ["knee-extension"] }],
  forearms:   [{ part: "inside",  movements: ["wrist-curl"] },
               { part: "outside", movements: ["wrist-extension"] }],
  hamstrings: [{ part: "knee",    movements: ["knee-flexion"] },
               { part: "hip",     movements: ["hinge"] }],
  traps:      [{ part: "upper",   movements: ["shrug"] },
               { part: "middle and lower", movements: ["wide-row", "y-raise"] }]
});

/* ============================== the index ================================ */

class Exercise {
  constructor(name, movement, kit, primary, secondary, minor) {
    this.id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    this.name = name; this.movement = movement; this.kit = kit;
    this.primary = primary; this.secondary = secondary; this.minor = minor;
    this.grades = {};             // muscle id → its grades, in GRADE_ORDER
    this.steps = {};              // muscle id → its choice step (choiceStep)
    this.note = EXERCISE_NOTES[name] || "";
    this.reps = EXERCISE_REPS[name] || null;   // null: the usual for its kind
    this.compound = COMPOUND_MOVEMENTS.has(movement);
    /** Every muscle a set of it counts for. */
    this.trains = Object.freeze([...primary, ...secondary, ...minor]);
    this.credits = null;          // what a set counts for each of them (setCredits, set-credit.js)
  }
  trainsPrimarily(muscleId) { return this.primary.includes(muscleId); }
  /** Whether the muscle only helps: half a set's worth, or a little. */
  assists(muscleId) { return this.secondary.includes(muscleId) || this.minor.includes(muscleId); }
}

/** The weighted sum of an exercise's grades. */
const gradeScore = grades => GRADE_ORDER.reduce((t, k, i) => t + grades[i] * GRADE_WEIGHTS[k], 0);
/** Whether a new user can begin with it: safe to load alone and quick to learn. */
const passesGate = grades => ["loading", "ease"].every(k => grades[GRADE_ORDER.indexOf(k)] >= STARTING_GATE);

/**
 * How early the planner reaches for an exercise, in steps; the lower the
 * sooner. The week moves an exercise a step or two for other reasons (used
 * already, too much for another muscle), so the steps are few and coarse.
 */
const CHOICE_STEPS = Object.freeze({ starter: 0, second: 0.5, good: 1, fair: 2, later: 3, swapOnly: 4 });

const EXERCISES = [];
const EXERCISE_BY_ID = new Map();
const EXERCISE_BY_NAME = new Map();

(function buildIndex() {
  const problem = msg => console.error("Exercise data: " + msg);
  const muscleOk = id => MUSCLE_BY_ID.has(id) || (problem("unknown muscle " + id), false);
  for (const m of COMPOUND_MOVEMENTS)
    if (!MOVEMENTS[m]) problem("compound movement " + m + " is not a movement");

  for (const [name, movement, kit, primary, secondary = [], minor = []] of EXERCISE_CATALOGUE) {
    if (EXERCISE_BY_NAME.has(name)) { problem("\"" + name + "\" is in the catalogue twice"); continue; }
    if (!MOVEMENTS[movement]) problem("\"" + name + "\" has unknown movement " + movement);
    if (!EXERCISE_KITS.includes(kit)) problem("\"" + name + "\" is done with unknown " + kit);
    const ex = new Exercise(name, movement, kit,
      primary.filter(muscleOk), secondary.filter(muscleOk), minor.filter(muscleOk));
    EXERCISES.push(ex);
    EXERCISE_BY_ID.set(ex.id, ex);
    EXERCISE_BY_NAME.set(name, ex);
  }
  for (const list of [EXERCISE_REPS, EXERCISE_NOTES])
    for (const name of Object.keys(list))
      if (!EXERCISE_BY_NAME.has(name)) problem("\"" + name + "\" has a note or repetitions but is not in the catalogue");

  for (const [muscleId, list] of Object.entries(EXERCISE_GRADES)) {
    if (!muscleOk(muscleId)) continue;
    for (const [name, grades] of Object.entries(list)) {
      const ex = EXERCISE_BY_NAME.get(name);
      if (!ex) { problem(muscleId + " grades \"" + name + "\", which is not in the catalogue"); continue; }
      if (!ex.trainsPrimarily(muscleId)) problem("\"" + name + "\" is graded for " + muscleId + " but does not train it fully");
      if (grades.length !== GRADE_ORDER.length || grades.some(v => ![0, 1, 2, 3].includes(v)))
        problem("\"" + name + "\" has bad grades for " + muscleId);
      ex.grades[muscleId] = grades;
    }
  }
  for (const ex of EXERCISES) for (const m of ex.primary)
    if (!ex.grades[m]) problem("\"" + ex.name + "\" has no grades for " + m);

  for (const m of MUSCLES) {
    const starters = EXERCISE_STARTERS[m.id] || [];
    if (!starters.length) problem(m.id + " has no starting exercise");
    for (const name of starters) {
      const ex = EXERCISE_BY_NAME.get(name);
      if (!ex || !ex.grades[m.id]) problem(m.id + " starts with \"" + name + "\", which is not graded for it");
      else if (!passesGate(ex.grades[m.id])) problem(m.id + " starts with \"" + name + "\", which is not one to begin with");
    }
    const graded = EXERCISES.filter(e => e.grades[m.id]);
    const best = Math.max(...graded.filter(e => passesGate(e.grades[m.id])).map(e => gradeScore(e.grades[m.id])));
    for (const ex of graded) {
      const g = ex.grades[m.id];
      ex.steps[m.id] = starters.includes(ex.name) ? (ex.name === starters[0] ? CHOICE_STEPS.starter : CHOICE_STEPS.second)
        : !g[GRADE_ORDER.indexOf("growth")] ? CHOICE_STEPS.swapOnly
        : !passesGate(g) ? CHOICE_STEPS.later
        : gradeScore(g) >= best - GOOD_CHOICE_MARGIN ? CHOICE_STEPS.good : CHOICE_STEPS.fair;
    }
  }
  for (const [id, parts] of Object.entries(MUSCLE_PARTS)) {
    muscleOk(id);
    for (const p of parts) {
      for (const m of p.movements) if (!MOVEMENTS[m]) problem(id + " has a part trained by unknown movement " + m);
      (p.with || []).forEach(muscleOk);
    }
  }
})();

/* ============================== queries ================================== */

/** How early the planner reaches for `exercise` when training `muscleId` (CHOICE_STEPS). */
function choiceStep(exercise, muscleId) {
  return muscleId in exercise.steps ? exercise.steps[muscleId] : CHOICE_STEPS.swapOnly;
}

const candidateCache = new Map();

/**
 * Every exercise that trains `muscleId` fully, best first: the starters in
 * their order, then by step and score, then catalogue order. Among those not
 * to begin with, the easier ones come first. The planner
 * reads this; swapsFor() orders the same exercises for the user.
 */
function exercisesFor(muscleId) {
  if (!candidateCache.has(muscleId)) {
    const starters = EXERCISE_STARTERS[muscleId] || [];
    const ease = e => e.grades[muscleId][GRADE_ORDER.indexOf("ease")];
    const at = e => starters.includes(e.name) ? starters.indexOf(e.name) : starters.length;
    candidateCache.set(muscleId, Object.freeze(EXERCISES.filter(e => e.trainsPrimarily(muscleId))
      .sort((a, b) => choiceStep(a, muscleId) - choiceStep(b, muscleId) || at(a) - at(b) ||
                      (choiceStep(a, muscleId) === CHOICE_STEPS.later ? ease(b) - ease(a) : 0) ||
                      gradeScore(b.grades[muscleId]) - gradeScore(a.grades[muscleId]))));
  }
  return candidateCache.get(muscleId);
}

/** The part of `muscleId` that `exercise` trains (a MUSCLE_PARTS entry), or null. */
function partOf(exercise, muscleId) {
  return (MUSCLE_PARTS[muscleId] || []).find(p => p.movements.includes(exercise.movement)) || null;
}

const swapCache = new Map();

/**
 * The exercises for `muscleId` in the order pressing "another exercise" goes
 * through them: those for the same part of the muscle together, and within a
 * part one of each kind of equipment in turn, best first. So whatever a gym
 * or a home has, something that fits comes up within a few presses, and ATLAS
 * never has to ask. The order is one fixed round, so no exercise is skipped.
 */
function swapsFor(muscleId) {
  if (!swapCache.has(muscleId)) {
    const parts = new Map();
    for (const ex of exercisesFor(muscleId)) {
      const part = partOf(ex, muscleId);
      parts.set(part, [...(parts.get(part) || []), ex]);
    }
    const round = [];
    for (let left of parts.values())
      while (left.length) {
        const turn = left.filter((e, i) => left.findIndex(x => x.kit === e.kit) === i);
        round.push(...turn);
        left = left.filter(e => !turn.includes(e));
      }
    swapCache.set(muscleId, Object.freeze(round));
  }
  return swapCache.get(muscleId);
}
