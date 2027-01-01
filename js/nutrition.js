/* --------------------------------------------------------------------------
   Nutrition: how much to eat, worked out from the stages before it.

     Measure  → height, weight, age and sex: the day's burn (dailyBurn), the
                weight protein is counted on (proteinKg), and whether a
                calorie cut is offered (cutFor)
     Targets  → the hours of training, once, as energy burned (trainingLoad)
     the user → how active the day is outside training, the hours of other
                sport (SPORT), and the goal

   The evidence, and which numbers are ATLAS's own choices, is in
   docs/nutrition-research.md. Every number here is an ESTIMATE to eat
   against, not a prescription, and the page says so wherever one appears.
   The user can set the burn, the calorie change and the protein themselves;
   clearing one goes back to the recommendation.

   Meal times come from an eating window (first and last meal) with the
   meals spread evenly across it; any single meal can then be moved.
   The dishes are foods.js's, and which ones make the day day-menu.js's; the
   plan keeps what the user chose of them.
   -------------------------------------------------------------------------- */

/**
 * Goals. `change` is the change from daily burn: -0.2 means eat 20% below
 * it (cutFor can make a cut smaller). `protein` is in grams per kg of
 * proteinKg(), `usual` the range shown beside it. Neither depends on the
 * training: it is already in the burn, and no study was found for more.
 */
const GOALS = {
  lose:     { label: "Fat loss",    change: -0.20, protein: 1.9, usual: [1.6, 2.4] },
  gain:     { label: "Muscle gain", change: +0.10, protein: 1.6, usual: [1.6, 2.2] },
  maintain: { label: "Maintenance", change: 0,     protein: 1.4, usual: [1.2, 2.0] }
};

/* How active the day is OUTSIDE training; the planned sessions are added on
   top, so they are never counted twice. In the order of the levels in
   DAILY_BURN. The first two hints follow the guideline's own examples; the
   last two are ATLAS's wording. */
const ACTIVITY_LEVELS = {
  seated:  { label: "Mostly sitting",     hint: "About half an hour of walking in all" },
  light:   { label: "Some walking",       hint: "About an hour and a half of walking in all" },
  active:  { label: "On your feet",       hint: "Standing or moving for hours, lifting now and then" },
  intense: { label: "Hard physical work", hint: "Digging or carrying most of the day, like a builder" }
};

/**
 * The day's burn: the US and Canadian equations of 2023 (Dietary Reference
 * Intakes for Energy, National Academies, table 5-5), in kcal a day.
 * One row a level, inactive to very active: [constant, per year, per cm, per
 * kg]. `error` is the guideline's standard error for one person (table 5-8):
 * about 2 in 3 people are within it when the level is right.
 */
const DAILY_BURN = Object.freeze({
  adultFrom: 19,
  growth: 20,                       // what growing takes, 14 to 18
  adult: {
    male:   { error: 342, levels: [[753.07, -10.83, 6.50, 14.10], [581.47, -10.83, 8.30, 14.94],
                                   [1004.82, -10.83, 6.52, 15.91], [-517.88, -10.83, 15.61, 19.11]] },
    female: { error: 241, levels: [[584.90, -7.01, 5.72, 11.71], [575.77, -7.01, 6.60, 12.14],
                                   [710.25, -7.01, 6.54, 12.34], [511.83, -7.01, 9.07, 12.56]] }
  },
  teen: {
    male:   { error: 258, levels: [[-447.51, 3.68, 13.01, 13.15], [19.12, 3.68, 8.62, 20.28],
                                   [-388.19, 3.68, 12.66, 20.46], [-671.75, 3.68, 15.38, 23.25]] },
    female: { error: 221, levels: [[55.59, -22.25, 8.43, 17.07], [-297.54, -22.25, 12.77, 14.73],
                                   [-189.55, -22.25, 11.74, 18.34], [-709.59, -22.25, 18.22, 14.25]] }
  }
});

/**
 * The day's burn outside training for a body, unrounded, and its `error`.
 * A height or age not given is the marble's (RESTING_BURN.marble, as on
 * Measure); a sex not said takes the middle of the two equations, and half
 * the gap between them joins the error. A level never gives less than the
 * one below it, which the raw equations do for some short, light men.
 */
function dailyBurn({ kg, cm = null, age = null, sex = null }, activity) {
  const years = age ?? RESTING_BURN.marble.age, tall = cm ?? RESTING_BURN.marble.cm;
  const adult = years >= DAILY_BURN.adultFrom, table = adult ? DAILY_BURN.adult : DAILY_BURN.teen;
  const upTo = Object.keys(ACTIVITY_LEVELS).indexOf(activity) + 1;
  const of = sex => Math.max(...table[sex].levels.slice(0, upTo).map(([c, y, h, w]) => c + y * years + h * tall + w * kg)) + (adult ? 0 : DAILY_BURN.growth);
  if (table[sex]) return { kcal: of(sex), error: table[sex].error };
  const m = of("male"), f = of("female");
  return { kcal: (m + f) / 2, error: Math.hypot(table.male.error, (m - f) / 2) };
}

/** Body mass index, or null without a height. */
const bmiOf = ({ kg, cm = null }) => cm ? kg / (cm / 100) ** 2 : null;

/* The BMI lines a cut is judged by: under the first a weight is low, from the
   second it is overweight. Adults have one pair. Under 18 the lines are those
   that lead to it (Cole and Lobstein 2012, the international table), read at
   the middle of each year of age. */
const BMI_LINES = Object.freeze({
  adult: [18.5, 25],
  male:   { 14: [16.69, 22.95], 15: [17.26, 23.59], 16: [17.79, 24.18], 17: [18.28, 24.73] },
  female: { 14: [17.16, 23.60], 15: [17.68, 24.13], 16: [18.08, 24.53], 17: [18.38, 24.85] }
});
function bmiLines({ age, sex }) {
  if (age >= 18) return BMI_LINES.adult;
  if (BMI_LINES[sex]) return BMI_LINES[sex][age];
  // Sex not said: the higher of each line, so a cut is only offered where both would.
  return [0, 1].map(i => Math.max(BMI_LINES.male[age][i], BMI_LINES.female[age][i]));
}

/* How deep a cut goes. The sizes are ATLAS's choices inside the evidence. */
const CUT = Object.freeze({ most: 500, small: -0.10, olderFrom: 65 });

/**
 * Whether a calorie cut is offered to a body, decided by its measurements:
 *   why      null when it is; else "facts" (height or age is missing),
 *            "low" (the weight is low for the height) or "healthy" (under 18,
 *            and not overweight for the age)
 *   small    "young" or "older" when only a small cut is suggested
 */
function cutFor({ kg, cm = null, age = null, sex = null }) {
  if (cm === null || age === null) return { why: "facts", small: null };
  const bmi = bmiOf({ kg, cm }), [low, over] = bmiLines({ age, sex });
  if (bmi < low) return { why: "low", small: null };
  if (age < 18) return bmi < over ? { why: "healthy", small: null } : { why: null, small: "young" };
  return { why: null, small: age >= CUT.olderFrom ? "older" : null };
}

/**
 * The weight protein is counted on: all of it up to a BMI of 25, then a
 * quarter of what is above, since fat needs little. Without a height, all.
 */
function proteinKg({ kg, cm = null }) {
  if (cm === null) return kg;
  const at25 = 25 * (cm / 100) ** 2;
  return kg <= at25 ? kg : at25 + (kg - at25) * .25;
}

/* What a lifting session burns above resting, per kg of body weight and hour,
   rests included. Measured sessions give about 2.6 to 3.5; none gives a rate
   for each muscle. */
const TRAINING_ENERGY = Object.freeze({ kcalPerKgHour: 3 });

/* Sport besides the planned workouts, in hours a week. One rate for every
   sport, in kcal per kg and hour above resting: ATLAS's own choice, between the
   3 and 7 the WHO's questionnaire counts for moderate and vigorous sport. Hours
   of sport hold breaks: worn sensors put volleyball near 2, football, basketball
   and tennis near 4 and steady running near 6 (docs/nutrition-research.md). */
const SPORT = Object.freeze({ kcalPerKgHour: 4, most: 20 });

/* What the user may set the targets to themselves. A body cutFor holds back
   has a shorter range (NutritionPlan.adjustRange). */
const ADJUST_RANGE = [-0.25, +0.15];
const PROTEIN_PER_KG_RANGE = [1.2, 3.0];

/* A plan that is not part of a routine yet, so has no training to fuel. */
const NO_TRAINING = Object.freeze({ muscles: [], sessionsPerWeek: 0, sessionMinutes: 0 });

/**
 * What the planned training asks of the diet.
 *
 *   hours       training hours a week
 *   kcalPerDay  what the sessions burn above resting, averaged over 7 days
 *
 * `muscles` must be the ones the training system can fill with exercises;
 * no muscles means nothing is trained, whatever the session count says.
 *
 * Session length is a ceiling, not a promise: the hours are the lesser of
 * the sessions booked and the sets the plan aims for (`weeklySets`, from the
 * weekly targets; the most each muscle takes when it gives none), warm-ups
 * included — the planner's one time model (muscleWeekMinutes, estimate.js).
 */
function trainingLoad({ muscles, sessionsPerWeek, sessionMinutes, weeklySets = null }, weightKg) {
  if (!muscles.length || !sessionsPerWeek)
    return { muscles, sessionsPerWeek: 0, sessionMinutes, hours: 0, kcalPerDay: 0 };
  // The sets the plan aims for, when it says; otherwise the most each muscle takes.
  const setsOf = m => weeklySets && weeklySets.has(m.id) ? weeklySets.get(m.id) : weeklyCeiling(m);
  const minutes = Math.min(sessionsPerWeek * sessionMinutes,
    muscles.reduce((t, m) => t + muscleWeekMinutes(setsOf(m), sessionsPerWeek), 0) +
    sessionsPerWeek * ESTIMATE.warmupMinutes);
  const hours = minutes / 60;
  return {
    muscles, sessionsPerWeek, sessionMinutes, hours,
    kcalPerDay: Math.round(weightKg * hours * TRAINING_ENERGY.kcalPerKgHour / 7)
  };
}

/**
 * The recommended calorie change and protein (g/kg) for a goal: `adjust` to
 * the whole percent. A cut takes at most CUT.most kcal, is small under 18 and
 * from 65, and is none for a body it is not offered to.
 */
function recommendTargets(goal, body, burn) {
  const g = GOALS[goal];
  if (g.change >= 0) return { adjust: g.change, protein: g.protein };
  const cut = cutFor(body);
  if (cut.why) return { adjust: 0, protein: GOALS.maintain.protein };
  const deepest = Math.max(cut.small ? CUT.small : g.change, -CUT.most / burn);
  return { adjust: Math.ceil(deepest * 100 - 1e-9) / 100, protein: g.protein };
}

/* The least a cut may come to, whatever a body burns: the low end of the US
   obesity guideline's 2013 levels. NutritionPlan.floor adds the body's own. */
const KCAL_FLOOR = Object.freeze({ female: 1200, other: 1500 });

/* The body weights the page will plan for, and the daily burns it takes from
   the user. An estimate is never held to these: it shows what was worked out. */
const WEIGHT_KG_RANGE = [30, 250];
const BURN_RANGE = [1000, 6000];
const KG_PER_LB = 0.45359237;

/** A daily burn the user gave, held to the accepted range, to the nearest 10 kcal. */
const clampBurn = v => Math.max(BURN_RANGE[0], Math.min(BURN_RANGE[1], Math.round(v / 10) * 10));

/**
 * How the day's calories split, by number of meals. `main` meals are full
 * plates; `snack` ones are smaller, protein-led top-ups. Shares add to 1.
 */
const MEAL_PATTERNS = {
  2: [["main", .50], ["main", .50]],
  3: [["main", .30], ["main", .40], ["main", .30]],
  4: [["main", .27], ["main", .33], ["snack", .13], ["main", .27]],
  5: [["main", .22], ["snack", .13], ["main", .30], ["snack", .13], ["main", .22]],
  6: [["main", .20], ["snack", .10], ["main", .25], ["snack", .10], ["main", .25], ["snack", .10]]
};
const MEAL_COUNTS = Object.keys(MEAL_PATTERNS).map(Number);

/* The largest plate a suggestion makes, about twice the serving of an NHS
   recipe, and how far past it still does: the calories are an estimate, so a
   few must not decide. ATLAS's own choices: no study finds a best number. */
const PLATE_KCAL = 1100, PLATE_CLOSE = 1.1;

/**
 * The numbers of meals ATLAS suggests, one or two next to each other: three,
 * or four for muscle gain, where they make the protein easier to reach; more
 * only once the largest plate would pass PLATE_KCAL. Where it is close, both
 * suit. They are only shown, never set, so the hours of the week don't hang
 * on the calories (see mealHours).
 */
function suggestedMeals(goal, kcal) {
  const upTo = most => MEAL_COUNTS.find(n => n >= (goal === "gain" ? 4 : 3) && kcal * Math.max(...MEAL_PATTERNS[n].map(([, share]) => share)) <= most) || Math.max(...MEAL_COUNTS);
  return [...new Set([upTo(PLATE_KCAL * PLATE_CLOSE), upTo(PLATE_KCAL)])];
}

/* How many dishes of the days before "Another day" keeps off the next one. */
const PAST_DISHES = 15;

/* What each kind of meal should be built around. */
const MEAL_FOCUS = {
  breakfast: "Protein + whole grains",
  main:      "Protein + carbs + veg",
  snack:     "Protein + fruit or nuts"
};

/**
 * Whole parts of `total` in proportion to `shares` (which add up to 1) that
 * add up to `total` exactly: each part rounded down, then the units left
 * over to the parts with the largest remainders.
 */
function apportion(total, shares) {
  const exact = shares.map(s => total * s);
  const parts = exact.map(Math.floor);
  let left = total - parts.reduce((a, b) => a + b, 0);
  const order = exact.map((x, i) => [x - parts[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of order) { if (left <= 0) break; parts[i]++; left--; }
  return parts;
}

/** Hours the last meal keeps before bed. Our choice (docs/stages-research.md). */
const MEAL_BEFORE_BED = 1;

/** A meal's name from its kind and time of day. */
function mealName(role, hour) {
  if (role === "snack")
    return hour < 12 ? "Morning snack" : hour < 17 ? "Afternoon snack" : "Evening snack";
  return hour < 11 ? "Breakfast" : hour < 16 ? "Lunch" : "Dinner";
}

class NutritionPlan {
  /**
   * @param training  returns what the plan fuels: { muscles, sessionsPerWeek,
   *                  sessionMinutes }. The routine passes its own, read live
   *                  so there is nothing to keep in sync.
   * @param measured  returns the facts given on Measure, { kg, cm, age, sex },
   *                  each null until given; read live too.
   * @param bed       returns the hour of bed the Week plan asks for, read live.
   */
  constructor(training = () => NO_TRAINING, measured = () => ({}), bed = () => Infinity) {
    this.training = training;
    this.measured = measured;
    this.bed = bed;
    this.answered = false;          // whether the user took this stage up, rather than skipping it
    this.weight = 70; this.unit = "kg"; this.goal = "maintain";
    this.activity = "light";
    this.sportHours = 0;            // other sport, hours a week (SPORT)
    this.burnInput = null;          // the user's own daily burn, or null to estimate
    this.adjustInput = null;        // the user's own calorie change, or null to recommend
    this.proteinInput = null;       // the user's own protein in g/kg, or null to recommend
    this.mealsPerDay = 3;
    this.firstMeal = 8; this.lastMeal = 20;
    this.moved = {};                // meal index → hour the user moved it to
    this.diet = "any";              // see DIETS in foods.js
    this.showMeals = true;
    this.leaveOut = [];             // ids of LEAVE_OUT in foods.js
    this.eachDay = false;           // a day of dishes for each weekday, or one for all of them
    this.day = 0;                   // the weekday being looked at, from Monday; not kept
    /* Each weekday's dishes; the first is every day's when they are the same. `dishes` is meal
       index → the dish the user picked, `shown` the dishes the day last came to, kept where they
       still fit, `asked` what those answered (menuOf), and `past` the ones before "Another day". */
    this.days = DayOfWeek.values.map(() => ({ dishes: {}, shown: [], asked: 0, past: [] }));
    this.menus = [];
    this.mealKcal = null;           // whether a meal shows its calories; null follows the age
  }

  /**
   * The body weight the plan uses: the one given on the Measure stage, else
   * the one this plan kept itself, which is all an older visit's Nutrition
   * page asked for.
   */
  get weightKg() {
    const { kg } = this.measured();
    if (typeof kg === "number" && Number.isFinite(kg)) return kg;
    return this.unit === "lb" ? this.weight * KG_PER_LB : this.weight;
  }
  /** True when the weight comes from the Measure stage. */
  get weightMeasured() { const { kg } = this.measured(); return typeof kg === "number" && Number.isFinite(kg); }
  /** The body the numbers are for; a fact not given is null. */
  get body() {
    const { cm = null, age = null, sex = null } = this.measured();
    return { kg: this.weightKg, cm, age, sex };
  }
  isValid() {
    return this.weightKg >= WEIGHT_KG_RANGE[0] && this.weightKg <= WEIGHT_KG_RANGE[1];
  }

  /**
   * Whether the week carries this plan. Not until the user has answered here:
   * before that, and after "Skip, training only", its numbers are for the
   * marble's body, not theirs.
   */
  get inWeek() { return this.answered && this.isValid(); }
  /** Whether the week carries its meals too, which the user can hide. */
  get mealsInWeek() { return this.showMeals && this.inWeek; }

  /** Sets the body weight. Anything that isn't a number (an empty field) clears it. */
  setWeight(v) { this.weight = Number.isFinite(v) ? v : null; }

  /* Switching unit converts the weight, so 70 kg becomes 154.5 lb, not 70 lb. */
  setUnit(unit) {
    if (unit === this.unit) return;
    const kg = this.weightKg, back = this.unitSwitch;
    // Switching straight back gives the weight as it was typed, not a
    // second rounding of the first (80.3 kg -> 177 lb -> 80.3 kg, not 80.5).
    const typed = back && back.to === this.unit && back.from === unit && back.converted === this.weight ? back.typed : null;
    const from = this.unit, before = this.weight;
    this.unit = unit;
    if (this.weight !== null) {
      const w = typed ?? Math.round((unit === "lb" ? kg / KG_PER_LB : kg) * 2) / 2;
      this.weight = Number.isFinite(w) ? w : null;
    }
    this.unitSwitch = { from, to: unit, typed: before, converted: this.weight };
  }

  /**
   * A plain object describing every setting the user chose, safe to store.
   * Nothing derived (burn, load, recommended) is included - it is worked
   * out again from these on read, the same way it always is.
   */
  snapshot() {
    return {
      answered: this.answered, weight: this.weight, unit: this.unit, goal: this.goal, activity: this.activity, sportHours: this.sportHours,
      burnInput: this.burnInput, adjustInput: this.adjustInput, proteinInput: this.proteinInput,
      mealsPerDay: this.mealsPerDay, firstMeal: this.firstMeal, lastMeal: this.lastMeal,
      moved: { ...this.moved }, diet: this.diet, showMeals: this.showMeals,
      leaveOut: [...this.leaveOut], eachDay: this.eachDay, mealKcal: this.mealKcal,
      days: this.days.map(d => ({ dishes: { ...d.dishes }, shown: [...d.shown], asked: d.asked, past: [...d.past] }))
    };
  }

  /**
   * Restores a snapshot(). Missing fields keep whatever the plan already has,
   * and so does a value the plan could never have set itself (an id no
   * longer in GOALS, ACTIVITY_LEVELS or DIETS, a string where a number
   * belongs): stored data may be old or edited by hand, and one bad field
   * must not stop the page drawing.
   */
  restore(snap) {
    if (!snap || typeof snap !== "object") return;
    const num = v => typeof v === "number" && Number.isFinite(v);
    const known = (table, id) => typeof id === "string" && Object.hasOwn(table, id);
    const clamp = (v, [lo, hi]) => Math.max(lo, Math.min(hi, v));
    // A plan kept from before this was asked was in its week, so it stays there.
    if (typeof snap.answered === "boolean") this.answered = snap.answered;
    else if (known(GOALS, snap.goal)) this.answered = true;
    if (snap.unit === "kg" || snap.unit === "lb") this.unit = snap.unit;
    if (snap.weight === null || num(snap.weight)) this.weight = snap.weight;
    if (known(GOALS, snap.goal)) this.goal = snap.goal;
    if (known(ACTIVITY_LEVELS, snap.activity)) this.activity = snap.activity;
    if (num(snap.sportHours)) this.sportHours = clamp(Math.round(snap.sportHours), [0, SPORT.most]);
    if (known(DIETS, snap.diet)) this.diet = snap.diet;
    if (typeof snap.showMeals === "boolean") this.showMeals = snap.showMeals;
    // Zero means no number of the user's own, as setBurn has it: the estimate.
    if (snap.burnInput === null || num(snap.burnInput)) this.burnInput = snap.burnInput ? clampBurn(snap.burnInput) : null;
    if (snap.adjustInput === null || num(snap.adjustInput))
      this.adjustInput = snap.adjustInput === null ? null : clamp(snap.adjustInput, ADJUST_RANGE);
    if (snap.proteinInput === null || num(snap.proteinInput))
      this.proteinInput = snap.proteinInput === null ? null : clamp(snap.proteinInput, PROTEIN_PER_KG_RANGE);
    if (MEAL_COUNTS.includes(snap.mealsPerDay)) this.mealsPerDay = snap.mealsPerDay;
    // The window and the moved meals go through the setters, which keep
    // every meal an hour apart inside the day.
    this.setWindow(Number.isInteger(snap.firstMeal) ? snap.firstMeal : this.firstMeal,
                   Number.isInteger(snap.lastMeal) ? snap.lastMeal : this.lastMeal);
    const moved = snap.moved && typeof snap.moved === "object" ? snap.moved : {};
    this.moved = Object.fromEntries(Object.entries(moved).filter(([i, hour]) =>
      /^\d+$/.test(i) && Number(i) < this.mealsPerDay && Number.isInteger(hour)));
    const h = this.hours;
    if (h.some((hour, i) => hour < FIRST_HOUR || hour > LAST_HOUR || (i && hour <= h[i - 1])))
      this.moved = {};
    // Dishes by name: one no longer in foods.js is forgotten.
    const dish = name => typeof name === "string" && DISH_BY_NAME.has(name), list = v => Array.isArray(v) ? v : [];
    if (Array.isArray(snap.leaveOut)) this.leaveOut = Object.keys(LEAVE_OUT).filter(k => snap.leaveOut.includes(k));
    if (typeof snap.eachDay === "boolean") this.eachDay = snap.eachDay;
    if (Array.isArray(snap.days)) this.days = this.days.map((_, d) => {
      const kept = snap.days[d] || {}, picks = kept.dishes && typeof kept.dishes === "object" ? Object.entries(kept.dishes) : [];
      return { dishes: Object.fromEntries(picks.filter(([i, name]) => /^\d+$/.test(i) && Number(i) < this.mealsPerDay && dish(name))),
               shown: list(kept.shown).slice(0, this.mealsPerDay).map(name => dish(name) ? name : null),
               asked: num(kept.asked) ? kept.asked : 0,
               past: list(kept.past).filter(dish).slice(-PAST_DISHES) };
    });
    if (snap.mealKcal === null || typeof snap.mealKcal === "boolean") this.mealKcal = snap.mealKcal;
  }

  /* ---------------------------- recommendation --------------------------- */

  /** What the planned training asks of the diet; see trainingLoad(). */
  get load() { return trainingLoad(this.training(), this.weightKg); }
  /** The goal's recommended calorie change and protein for this body. */
  get recommended() { return recommendTargets(this.goal, this.body, this.burn); }
  /** Whether a calorie cut is offered to this body, and why not (cutFor). */
  get cut() { return cutFor(this.body); }

  /** Picking a different goal means taking its recommendation again. */
  setGoal(goal) {
    if (goal === this.goal) return;
    this.goal = goal; this.adjustInput = null; this.proteinInput = null;
  }

  /* ------------------------------ calories ------------------------------ */

  /** The day outside training. */
  get baseBurn() { return dailyBurn(this.body, this.activity).kcal; }
  /** What the other sport burns above resting, a day. */
  get sportKcal() { return Math.round(this.weightKg * this.sportHours * SPORT.kcalPerKgHour / 7); }
  /** Daily burn from the day, the planned training and the sport — the fallback when the user has no number. */
  get estimatedBurn() { return this.estimateFor(this.activity).burn; }
  /**
   * The estimate at an activity level: the `burn`, and the `range` about 2 in
   * 3 people like this one fall in, or null unless all four facts are given.
   */
  estimateFor(activity) {
    const b = this.body, { kcal, error } = dailyBurn(b, activity), to50 = v => Math.round(v / 50) * 50, burn = to50(kcal + this.load.kcalPerDay + this.sportKcal);
    return { burn, range: b.cm === null || b.age === null || b.sex === null ? null : [to50(burn - error), to50(burn + error)] };
  }
  get burnIsEstimate() { return this.burnInput === null; }
  /** The estimate's range (estimateFor); null for a number of the user's own. */
  get burnRange() { return this.burnIsEstimate ? this.estimateFor(this.activity).range : null; }
  get burn() { return this.burnIsEstimate ? this.estimatedBurn : this.burnInput; }

  /** The user's own burn, held to the accepted range. Empty or zero goes back to the estimate. */
  setBurn(v) {
    this.burnInput = v ? clampBurn(v) : null;
    // A number outside the range is held to it; the page says so.
    this.burnHeld = !!v && (v < BURN_RANGE[0] || v > BURN_RANGE[1]);
  }
  /** Picking an activity level means using the estimate again. */
  setActivity(activity) { this.activity = activity; this.burnInput = null; }
  /** So does setting the hours of sport. */
  setSport(hours) { this.sportHours = Math.max(0, Math.min(SPORT.most, Math.round(hours))); this.burnInput = null; }

  /** The change from burn: the user's, held to what this body may set, or the recommendation. */
  get adjust() {
    if (this.adjustInput === null) return this.recommended.adjust;
    const [lo, hi] = this.adjustRange;
    return Math.max(lo, Math.min(hi, this.adjustInput));
  }
  /** What the user may set the change to: no cut where none is offered, a small one under 18. */
  get adjustRange() {
    const { why, small } = this.cut;
    return [why ? 0 : small === "young" ? CUT.small : ADJUST_RANGE[0], ADJUST_RANGE[1]];
  }
  /* A kept setting the recommendation has since moved onto reads as the recommendation. */
  get adjustIsRecommended() { return this.adjust === this.recommended.adjust; }
  /** Sets the calorie change, held to the accepted range. The recommendation clears it. */
  setAdjust(v) {
    const [lo, hi] = this.adjustRange, a = Math.round(Math.max(lo, Math.min(hi, v)) * 100) / 100;
    this.adjustInput = a === this.recommended.adjust ? null : a;
  }

  /**
   * The least a cut comes to: what the body burns at rest plus its training
   * and sport, and never under KCAL_FLOOR, but no more than the burn itself.
   */
  get floor() {
    const { sex } = this.body, least = sex === "female" ? KCAL_FLOOR.female : KCAL_FLOOR.other;
    return Math.min(this.burn, Math.ceil(Math.max(least, restingBurn(this.body).total + this.load.kcalPerDay + this.sportKcal) / 10) * 10);
  }
  get kcal() { return this.kcalAt(this.adjust); }
  /** The day's target at a change from burn, to the nearest 10. */
  kcalAt(adjust) {
    const raw = Math.round(this.burn * (1 + adjust) / 10) * 10;
    return adjust < 0 ? Math.max(this.floor, raw) : raw;
  }
  get atFloor() { return this.adjust < 0 && this.burn * (1 + this.adjust) < this.floor; }

  /** What eating for a goal comes to: this plan's own figures, or another goal's recommendation. */
  figures(goal = this.goal) {
    const own = goal === this.goal, rec = recommendTargets(goal, this.body, this.burn);
    const adjust = own ? this.adjust : rec.adjust, perKg = own ? this.proteinPerKg : rec.protein;
    return { adjust, kcal: this.kcalAt(adjust), protein: Math.round(this.proteinKg * perKg),
             floor: adjust < 0 && this.burn * (1 + adjust) < this.floor };
  }

  /* ------------------------------ protein ------------------------------- */

  /** Protein in g/kg: the user's, or the recommendation. */
  get proteinPerKg() { return this.proteinInput ?? this.recommended.protein; }
  get proteinIsRecommended() { return this.proteinPerKg === this.recommended.protein; }
  /** Sets protein in g/kg, held to the accepted range. The recommendation clears it. */
  setProtein(v) {
    const p = Math.round(Math.max(PROTEIN_PER_KG_RANGE[0], Math.min(PROTEIN_PER_KG_RANGE[1], v)) * 10) / 10;
    this.proteinInput = p === this.recommended.protein ? null : p;
  }

  /** The weight protein is counted on (see proteinKg). */
  get proteinKg() { return proteinKg(this.body); }
  get protein() { return Math.round(this.proteinKg * this.proteinPerKg); }
  get proteinRange() { return GOALS[this.goal === "lose" && this.cut.why ? "maintain" : this.goal].usual.map(g => Math.round(this.proteinKg * g)); }

  /* ------------------------------- meals -------------------------------- */

  /** Sets the meal count, widening the eating window if it is too tight. */
  setMealCount(n) {
    if (n !== this.mealsPerDay) for (const d of this.days) Object.assign(d, { dishes: {}, shown: [] });
    this.mealsPerDay = n; this.moved = {};
    this.setWindow(this.firstMeal, this.lastMeal);
  }
  /** Sets the eating window. Meals need an hour each, so it is widened as needed. */
  setWindow(first, last) {
    const span = this.mealsPerDay - 1;
    first = Math.max(FIRST_HOUR, Math.min(first, LAST_HOUR - span));
    last = Math.min(LAST_HOUR, Math.max(last, first + span));
    this.firstMeal = first; this.lastMeal = last; this.moved = {};
  }
  /** Moves one meal. It must stay between its neighbours. */
  moveMeal(index, hour) {
    const [lo, hi] = this.hourBounds(index);
    this.moved[index] = Math.max(lo, Math.min(hi, hour));
  }

  /** The latest hour a meal may have: MEAL_BEFORE_BED before the bedtime given on the Week plan. */
  get latestMeal() { return Math.min(LAST_HOUR, this.bed() - MEAL_BEFORE_BED); }
  /** Whether bedtime holds the last meal earlier than the user asked. */
  get heldByBed() { return (this.moved[this.mealsPerDay - 1] ?? this.lastMeal) > this.latestMeal; }
  /**
   * The meal hours: spread evenly over the window, then any moved ones, none
   * later than latestMeal. The hours asked for are kept, so a later bedtime
   * gives them back. Another bedtime spreads the rest anew; where one would
   * then reach a moved meal, it gives way and stays an hour off it.
   */
  get hours() {
    const n = this.mealsPerDay, late = this.latestMeal, last = Math.min(this.lastMeal, late);
    const spread = Array.from({ length: n }, (_, i) =>
      n === 1 ? this.firstMeal
              : Math.round(this.firstMeal + i * (last - this.firstMeal) / (n - 1)));
    const hours = spread.map((h, i) => Math.min(this.moved[i] ?? h, late - (n - 1 - i))), set = i => this.moved[i] !== undefined;
    for (let i = n - 2; i >= 0; i--) if (!set(i)) hours[i] = Math.min(hours[i], hours[i + 1] - 1);
    for (let i = 1; i < n; i++) if (!set(i)) hours[i] = Math.max(hours[i], hours[i - 1] + 1);
    return hours;
  }
  /**
   * The hour of each meal in `meals`, without working out its calories: those
   * depend on the planned training, and the plan of the week needs only the
   * hours (a session keeps off them), so it can read these without a cycle.
   */
  get mealHours() {
    const count = (MEAL_PATTERNS[this.mealsPerDay] || MEAL_PATTERNS[3]).length;
    return this.hours.slice(0, count);
  }
  /** The hours of the full plates among `mealHours`: training soon after one is uncomfortable. */
  get mainHours() {
    const pattern = MEAL_PATTERNS[this.mealsPerDay] || MEAL_PATTERNS[3];
    return this.mealHours.filter((_, i) => pattern[i][0] === "main");
  }
  /** The earliest and latest hour meal `index` can move to. */
  hourBounds(index) {
    const h = this.hours;
    return [index === 0 ? FIRST_HOUR : h[index - 1] + 1,
            index === h.length - 1 ? this.latestMeal : h[index + 1] - 1];
  }

  /**
   * The day's meals: name, hour, kind, share, calories and protein. The
   * schedule reads `hour` to keep sessions off meal times and places them
   * on the calendar; the nutrition stage reads the rest.
   */
  get meals() {
    const pattern = MEAL_PATTERNS[this.mealsPerDay] || MEAL_PATTERNS[3];
    const hours = this.hours;
    const used = new Set();
    // Each meal's share, rounded so the meals still add up to the day
    // (calories in tens): rounding each on its own could miss by a few.
    const shares = pattern.map(([, share]) => share);
    const kcal = apportion(Math.round(this.kcal / 10), shares).map(k => k * 10);
    const protein = apportion(this.protein, shares);
    return pattern.map(([role, share], i) => {
      const hour = hours[i];
      let name = mealName(role, hour);
      if (used.has(name)) name = "Meal " + (i + 1);
      used.add(name);
      const kind = role === "main" && hour < 11 ? "breakfast" : role;
      return {
        index: i, name, hour, role, kind, share,
        focus:   MEAL_FOCUS[kind],
        kcal:    kcal[i],
        protein: protein[i]
      };
    });
  }
  /** The numbers of meals ATLAS suggests for this goal and these calories. */
  get suggestedMeals() { return suggestedMeals(this.goal, this.kcal); }

  /* ------------------------------- dishes ------------------------------- */

  /** True when a meal shows its calories: the user's choice, else not under 18. */
  get showsMealKcal() { return this.mealKcal ?? !(this.body.age !== null && this.body.age < 18); }

  /** The kept dishes of the day being looked at. */
  get today() { return this.days[this.eachDay ? this.day : 0]; }
  /** The dishes the other weekdays have, which this one should not repeat. */
  otherDays(today = this.today) { return this.eachDay ? this.days.filter(d => d !== today).flatMap(d => d.shown).filter(name => name && !today.shown.includes(name)) : []; }

  /** What the day's dishes have to come to and may be made of, for day-menu.js. */
  get menuAsk() { return this.askFor(this.today, this.leftFor(this.eachDay ? this.day : 0)); }
  /**
   * What the week leaves a day of the foods with a weekly limit (weekLimits):
   * a seventh when every day is the same, else what the days before it left.
   */
  leftFor(day) {
    const less = (from, by) => Object.fromEntries(Object.entries(from).map(([k, g]) => [k, by(k, g)]));
    if (!this.eachDay) return less(weekLimits(this.body), (k, g) => g / 7);
    if (!day) return weekLimits(this.body);
    const had = weekGrams(this.menuOf(day - 1).plates.flatMap(p => p.foods));
    return less(this.menus[day - 1].left, (k, g) => Math.max(0, g - had[k]));
  }
  /** The foods with a weekly limit (WEEK_FOODS) that the day being looked at takes past it. */
  get overWeek() {
    return overLeft(this.menu.plates.flatMap(p => p.foods), this.menuAsk.left);
  }
  askFor({ dishes, past }, left) {
    const body = this.body, meals = this.meals.map(({ index, name, kind, role, kcal, protein }) => ({ index, name, kind, role, kcal, protein }));
    // Protein powder only for someone known to be 18.
    return { meals, kcal: this.kcal, protein: this.protein, needs: dailyNeeds(body), diet: this.diet, leaveOut: this.leaveOut,
             powder: body.age !== null && body.age >= 18, chosen: meals.map(m => dishes[m.index]), past, left };
  }
  /**
   * The day's dishes (dayMenu), worked out again only when something they rest
   * on has changed. The dishes shown before stay where they still do well, so
   * a small change of the plan does not serve a different day.
   */
  get menu() { return this.menuOf(this.eachDay ? this.day : 0); }
  /**
   * A weekday's dishes. The days before it are worked out first, so a week is
   * the same whichever day is opened. A day that already answers this ask (by
   * its hash, `asked`) keeps its dishes exactly, so a reload changes none and
   * neither does a new dish on another day, unless the week's limits need it to.
   */
  menuOf(day) {
    const it = this.days[this.eachDay ? day : 0], ask = this.askFor(it, this.leftFor(day)), key = JSON.stringify(ask), had = this.menus[day];
    if (had && had.key === key && had.it === it) return had.menu;
    const asked = [...JSON.stringify({ ...ask, left: null })].reduce((h, c) => Math.imul(h, 31) + c.charCodeAt(0) | 0, 7);
    const make = chosen => dayMenu({ ...ask, chosen, past: [...ask.past, ...this.otherDays(it)], kept: it.shown });
    let menu = make(asked === it.asked ? it.shown : ask.chosen);
    if (asked === it.asked && overLeft(menu.plates.flatMap(p => p.foods), ask.left).length) menu = make(ask.chosen);
    this.menus[day] = { it, key, menu, left: ask.left }; it.asked = asked;
    it.shown = menu.plates.map(p => p.idea && p.idea.name);
    return menu;
  }
  /** The whole week's dishes, Monday first; the same day seven times when they don't differ. */
  get weekMenus() { return DayOfWeek.values.map((_, d) => this.menuOf(this.eachDay ? d : 0)); }
  /** The other dishes a meal could have, the best for the day first. */
  otherDishes(index) { const ask = this.menuAsk; return otherDishes(this.menu, index, { ...ask, past: [...ask.past, ...this.otherDays()] }); }
  /** Picks a dish for a meal; the others adjust to it. */
  setDish(index, name) { if (DISH_BY_NAME.has(name)) { this.menu; this.today.dishes = { ...this.today.dishes, [index]: name }; } }
  /** A different day: nothing picked, and today's dishes last in line. */
  anotherDay() {
    const had = this.menu.plates.filter(p => p.idea).map(p => p.idea.name);
    Object.assign(this.today, { past: [...this.today.past, ...had].slice(-PAST_DISHES), dishes: {}, shown: [] });
  }
  /** Looks at another weekday, round from Sunday to Monday. */
  showDay(day) { this.day = (day + 7) % 7; }
  /** The same dishes every day, which are then the ones being looked at, or other ones each weekday. */
  setEachDay(on) {
    if (on === this.eachDay) return;
    if (!on) { const { day, days } = this; [days[0], days[day]] = [days[day], days[0]]; this.day = 0; }
    this.eachDay = on;
  }
  /** Leaves a food out, or takes it back in. */
  toggleLeaveOut(id) { this.leaveOut = Object.keys(LEAVE_OUT).filter(k => (k === id) !== this.leaveOut.includes(k)); }
}
