/* ===========================================================================
   The day's dishes: which ones, and how much of each, so that together they
   make the day the plan asks for. Logic only; foods.js has the dishes.

   A day is judged as a whole, never a meal at a time. First come its calories
   and protein, then vegetables and fruit, fibre, salt, saturated fat, and the
   minerals and vitamins of DAILY_NEEDS. So a breakfast heavy on protein leaves
   less for lunch and dinner, and one short on vegetables makes them carry more.
   When a dish is swapped, the others adjust their amounts, and one is only
   exchanged when that leaves the day clearly better.

   How: every dish is portioned to its meal (portionIdea), a first day is put
   together, and each meal in turn takes the dish that suits the rest best
   until none changes. Then sides fill what is missing and the amounts are set
   once more against the whole day. The same settings always give the same day.

   Red meat, oily fish and tuna are safe by the week, not by the day, so a day
   keeps to what the week leaves it (WEEK_LIMITS).

   The needs and limits come from the sources in docs/meals-research.md. How
   much each counts against another (scoreDay) is ATLAS's own choice.
   ========================================================================= */

/* What a day should hold, for people not pregnant or breastfeeding: the US
   Dietary Guidelines 2020–2025, table A1-2, by age from [14, 19, 31, 51].
   Calcium for men rises to 1,200 at 71. */
const DAILY_NEEDS = Object.freeze({
  from: [14, 19, 31, 51],
  male:   { calcium: [1300, 1000, 1000, 1000], iron: [11, 8, 8, 8],   zinc: [11, 11, 11, 11], magnesium: [410, 400, 420, 420], potassium: [3000, 3400, 3400, 3400], folate: [400, 400, 400, 400], vitaminC: [75, 90, 90, 90], b12: [2.4, 2.4, 2.4, 2.4] },
  female: { calcium: [1300, 1000, 1000, 1200], iron: [15, 18, 18, 8], zinc: [9, 8, 8, 8],     magnesium: [360, 310, 320, 320], potassium: [2300, 2600, 2600, 2600], folate: [400, 400, 400, 400], vitaminC: [65, 75, 75, 75], b12: [2.4, 2.4, 2.4, 2.4] },
  /* The same for everyone. Fibre: 25 g (WHO) to 30 g (UK). Vegetables and
     fruit: 400 g at least (WHO, UK). Sodium: 2,300 mg at most, near 6 g of salt. Saturated fat:
     a tenth of the calories at most. */
  fibre: 30, fibreLeast: 25, produce: 400, sodium: 2300, saturatedShare: .10
});
const DAILY_MICROS = Object.keys(DAILY_NEEDS.male);

/* The most of a food in a week, cooked, in grams. Red meat: 500 (WCRF), as the NHS's 70 a day. Oily
   fish: two portions of 140 for girls and women who may have children (NHS), four for others. Tuna:
   per kg of body weight, from the EU's safe intake of mercury and what German tins hold. */
const WEEK_LIMITS = Object.freeze({ red: 500, oilyFew: 280, oily: 560, childbearingTo: 55, tunaPerKg: 9 });
const WEEK_FOODS = Object.freeze({ red: ["beef-mince", "beef-strips", "pork"], oily: ["salmon"], tuna: ["tuna"] });

/** The grams a week a body may have of each of WEEK_FOODS. Without a sex or an age, the lower. */
function weekLimits({ kg, age = null, sex = null }) {
  const few = sex !== "male" && (age === null || age < WEEK_LIMITS.childbearingTo);
  return { red: WEEK_LIMITS.red, oily: few ? WEEK_LIMITS.oilyFew : WEEK_LIMITS.oily, tuna: Math.round(kg * WEEK_LIMITS.tunaPerKg / 10) * 10 };
}

/* What a day is judged by, food by food: the nutrients, then grams of a few foods, and protein from soy. */
const SOY_PROTEIN = "soyProtein", DAY_COUNTS = [...NUTRIENTS, "produce", "eggs", ...Object.keys(WEEK_FOODS), SOY_PROTEIN];
const countOf = (id, g, k) => {
  const { part, per100, contains } = FOODS[id], n = NUTRIENTS.indexOf(k);
  if (n >= 0) return per100[n] * g / 100;
  if (k === SOY_PROTEIN) return contains.includes("soy") ? per100[NUTRIENTS.indexOf("protein")] * g / 100 : 0;
  return (k === "produce" ? part === "veg" || part === "fruit" : k === "eggs" ? id === "eggs" : WEEK_FOODS[k].includes(id)) ? g : 0;
};
/* Choosing a day weighs about a thousand of them, made of the same few plates. So each amount of a food is counted
   once, and each list of foods (never changed once made) keeps its foods' counts, one food after another, and their sum.
   A day still adds up food by food: summed by plate, two equal days would differ by a hair, and the other one win. */
const COUNTS = DAY_COUNTS.length, KCAL = 0, PROTEIN = 1, FIBRE = DAY_COUNTS.indexOf("fibre");
const NO_COUNTS = Object.fromEntries(DAY_COUNTS.map(k => [k, 0])), foodCounts = {}, plateCounts = new WeakMap();
function countsIn(id, g) {
  const of = foodCounts[id] || (foodCounts[id] = new Map());
  if (!of.has(g)) of.set(g, Float64Array.from(DAY_COUNTS, k => countOf(id, g, k)));
  return of.get(g);
}
function countsOf(foods) {
  let own = plateCounts.get(foods);
  if (own) return own;
  own = { each: foods.map(([id, g]) => countsIn(id, g)), sum: new Float64Array(COUNTS) };
  addCounts(own.sum, own.each);
  plateCounts.set(foods, own);
  return own;
}
function addCounts(sum, each) { for (const food of each) for (let i = 0; i < COUNTS; i++) sum[i] += food[i]; }
/** The DAY_COUNTS of some lists of foods together, by name. */
function countUp(lists) {
  const sum = new Float64Array(COUNTS), t = { ...NO_COUNTS };
  for (const foods of lists) addCounts(sum, countsOf(foods).each);
  for (let i = 0; i < COUNTS; i++) t[DAY_COUNTS[i]] = sum[i];
  return t;
}
/** Only their calories and protein. */
function energyOf(lists) {
  let kcal = 0, protein = 0;
  for (const foods of lists) for (const [id, g] of foods) { const food = countsIn(id, g); kcal += food[KCAL]; protein += food[PROTEIN]; }
  return { kcal, protein };
}

/** The grams of each of WEEK_FOODS in a list of foods. */
const weekGrams = foods => Object.fromEntries(Object.entries(WEEK_FOODS).map(([k, ids]) => [k, foods.reduce((g, [id, v]) => g + (ids.includes(id) ? v : 0), 0)]));
/** The WEEK_FOODS that a list of foods takes past what the week leaves. A twentieth over is rounding. */
const overLeft = (foods, left) => overOf(weekGrams(foods), left);
const overOf = (grams, left) => Object.keys(WEEK_FOODS).filter(k => grams[k] > left[k] * 1.05);

/* Iron from plants is absorbed less well: US guidance asks for this many times as much without meat.
   Others ask for no more, so it moves the dishes a little and is told, not counted as a need. */
const PLANT_IRON = 1.8;

/** What a day should hold for a body: the higher need where the sex isn't given. */
function dailyNeeds({ age = null, sex = null }) {
  const years = age ?? RESTING_BURN.marble.age, col = DAILY_NEEDS.from.filter(a => years >= a).length - 1;
  const of = (sex, k) => k === "calcium" && sex === "male" && years > 70 ? 1200 : DAILY_NEEDS[sex][k][Math.max(0, col)];
  return Object.fromEntries(DAILY_MICROS.map(k => [k, DAILY_NEEDS[sex] ? of(sex, k) : Math.max(of("male", k), of("female", k))]));
}

/* How far a dish may move from its base portion, by the part a food plays.
   No food goes past its own `most`. */
const PORTION = Object.freeze({ protein: [.65, 2.2], starch: [.4, 2], veg: [.8, 1.8], extra: [.5, 2], fixed: [1, 1.5] });
/* What a day keeps to, by ATLAS's own choice: eggs in grams (four of them), protein from soy, fibre in a day and
   in a meal, and how many sides a plate takes. */
const DAY_LIMITS = Object.freeze({ eggs: 200, soyProtein: 25, soyProteinVegan: 45, fibre: 45, fibreMeal: 22, sides: 3 });

/** An amount someone can measure: whole units, else to 5 g, or 10 from 100 g. Small fixed amounts stay as written. */
function kitchenGrams(id, g) {
  const food = FOODS[id];
  if (food.unit) return Math.max(1, Math.round(g / food.unit.grams)) * food.unit.grams;
  if (food.part === "fixed") return Math.max(1, Math.round(g));
  const step = g >= 100 ? 10 : 5;
  return Math.max(5, Math.round(g / step) * step);
}

/**
 * A dish at about `kcal` and `protein`, as [food id, grams]: the protein foods
 * and the starches are set to meet both, the vegetables grow a little with the
 * meal, the rest follows it loosely. Where both can't be met, the calories win.
 */
function portionIdea(idea, kcal, protein = null) {
  const hold = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), ratio = kcal / countsOf(idea.foods).sum[KCAL];
  const all = idea.foods.map(([id, base], i) => {
    const part = idea.parts[i], [least, most] = PORTION[part === "fruit" ? "veg" : part], [k, p] = FOODS[id].per100;
    const lo = base * least, hi = Math.max(lo, Math.min(base * most, FOODS[id].most));
    const g = base * (part === "fixed" ? (ratio > 1.4 ? most : 1) : part === "veg" || part === "fruit" ? Math.sqrt(ratio) : ratio);
    return { id, base, part, lo, hi, g: hold(g, lo, hi), k: k / 100, p: p / 100 };
  });
  const short = () => { let k = kcal, p = protein ?? 0; for (const a of all) { k -= a.g * a.k; p -= a.g * a.p; } return [k, p]; };
  // What one more base portion of a part adds; nothing from a food that can't move that way.
  const adds = (part, up) => { let k = 0, p = 0; for (const a of all) if (a.part === part && (up ? a.g < a.hi : a.g > a.lo)) { k += a.base * a.k; p += a.base * a.p; } return [k, p]; };
  const move = (part, by) => { for (const a of all) if (a.part === part) a.g = hold(a.g + a.base * by, a.lo, a.hi); };
  if (protein !== null) for (let round = 0; round < 5; round++) {
    const [dk, dp] = short(), [pk, pp] = adds("protein", dp > 0), [sk, sp] = adds("starch", dk > 0), det = pk * sp - pp * sk;
    if (!pk || !sk || Math.abs(det) < 1) break;
    move("protein", hold((dk * sp - dp * sk) / det, -1, 1)); move("starch", hold((pk * dp - pp * dk) / det, -1, 1));
  }
  for (const part of ["starch", "protein", "starch"]) { const [dk] = short(), [k] = adds(part, dk > 0); if (k) move(part, dk / k); }
  for (const a of all) a.g = kitchenGrams(a.id, a.g);
  // Whole eggs and slices leave a remainder; a food weighed in grams takes it up.
  const [dk] = short(), spare = ["starch", "protein"].map(part => all.find(a => a.part === part && !FOODS[a.id].unit)).find(Boolean);
  if (spare && Math.abs(dk) > 15) spare.g = kitchenGrams(spare.id, hold(spare.g + dk / spare.k, spare.lo, spare.hi));
  return all.map(a => [a.id, a.g]);
}

/* What a dish brings to scoreDay's "not the same thing twice", worked out once a dish. */
const dishTraits = new WeakMap();
function traitsOf(idea) {
  let t = dishTraits.get(idea);
  if (!t) dishTraits.set(idea, t = { base: dishBase(idea), starch: (idea.foods.find((_, i) => idea.parts[i] === "starch") || [])[0], powder: hasPowder(idea) });
  return t;
}
/* What a dish is built on, for not eating the same thing twice in a day. */
function dishBase(idea) {
  const id = (idea.foods.find((_, i) => idea.parts[i] === "protein") || idea.foods[0])[0], food = FOODS[id];
  if (food.kind === "meat") return food.contains[0] || "poultry";
  if (food.kind !== "plant") return food.contains.includes("shellfish") ? "fish" : food.kind;
  return food.contains.includes("soy") ? "soy" : food.part === "protein" ? "pulses" : "plant";
}
const RED_MEAT = ["beef", "pork"];
const hasPowder = idea => idea.foods.some(([id]) => id === "whey" || id === "soy-powder");

/** How much a day misses by: 0 is a day with nothing to improve. `plates` are { idea, foods, meal }, `ask` as dayMenu's. */
function scoreDay(plates, ask) {
  const t = countUp(plates.map(p => p.foods)), { kcal, protein, needs, diet } = ask;
  const under = (v, want) => Math.max(0, 1 - v / want), over = (v, most) => Math.max(0, v / most - 1), sq = v => v * v;
  let s = 1800 * sq(t.kcal / kcal - 1) + 1500 * sq(under(t.protein, protein)) + 60 * sq(over(t.protein, protein * 1.08));
  s += 14 * under(t.produce, DAILY_NEEDS.produce) + 2 * under(t.produce, 550) + 3 * over(t.produce, 1100);
  s += 12 * under(t.fibre, DAILY_NEEDS.fibreLeast) + 2 * under(t.fibre, DAILY_NEEDS.fibre) + 14 * over(t.fibre, Math.max(DAY_LIMITS.fibre, kcal * .015));
  s += 20 * over(t.sodium, DAILY_NEEDS.sodium) + 8 * over(t.saturated * 9, kcal * DAILY_NEEDS.saturatedShare);
  s += 20 * under(t.fat * 9, kcal * .22) + 10 * over(t.fat * 9, kcal * .36);
  for (const k of DAILY_MICROS) s += 20 * sq(under(t[k], needs[k])) + 4 * under(t[k], needs[k]);
  if (diet === "vegetarian" || diet === "vegan") s += 3 * under(t.iron, needs.iron * PLANT_IRON);
  // Near a ban, so that only a dish the user picked goes over.
  if (ask.left) for (const k of overOf(t, ask.left)) s += 25 + .05 * (t[k] - ask.left[k]);
  // Each meal near its own size, with some protein in the main ones.
  for (const { meal, foods } of plates) { const m = countsOf(foods).sum; s += 25 * sq(Math.max(0, Math.abs(m[KCAL] / meal.kcal - 1) - .08)) + (meal.role === "main" ? 4 * under(m[PROTEIN], meal.protein * .7) : 0) + 3 * over(m[FIBRE], DAY_LIMITS.fibreMeal); }
  // Not the same thing twice.
  const bases = {}, mains = {}, names = new Set(), starches = new Set();
  let powder = 0;
  for (const { idea, meal } of plates) {
    const { base, starch, powder: scoop } = traitsOf(idea);
    if (names.has(idea.name)) s += 12;
    names.add(idea.name);
    bases[base] = (bases[base] || 0) + 1;
    if (meal.kind === "main") {
      mains[base] = (mains[base] || 0) + 1;
      if (starch && starches.has(starch)) s += .8;
      if (starch) starches.add(starch);
    }
    if (scoop) powder++;
    for (const name of ask.past) if (name === idea.name) s += 10;
  }
  for (const [base, n] of Object.entries(bases)) s += (n - 1) * (base === "dairy" || base === "plant" || base === "pulses" ? .5 : 1.2);
  for (const n of Object.values(mains)) s += (n - 1) * 1.2;
  const animal = Object.entries(mains).reduce((n, [base, k]) => n + (base === "poultry" || base === "fish" || RED_MEAT.includes(base) ? k : 0), 0);
  if (diet === "any" || diet === "pescatarian") s += animal ? (animal - 1) * .6 : 2;
  s += Math.max(0, RED_MEAT.reduce((n, k) => n + (mains[k] || 0), 0) - 1) * 2 + powder * 2.5 + Math.max(0, powder - 1) * 20;
  s += 6 * over(t.eggs, DAY_LIMITS.eggs);
  return s + 4 * over(t.soyProtein, diet === "vegan" ? DAY_LIMITS.soyProteinVegan : DAY_LIMITS.soyProtein);
}

/* Bread doesn't go beside a dish already in or on bread. */
const BREADS = ["bread", "pitta", "wrap", "corn-tortilla", "crispbread"];
const goesBeside = (side, plate) => side.with.includes(plate.meal.kind) && !side.foods.some(([id]) => plate.foods.some(f => f[0] === id || (BREADS.includes(id) && BREADS.includes(f[0]))));

/** The dishes a meal can have: its kind, the diet, nothing left out, and powder only from 18. */
function dishesFor(meal, { diet, leaveOut = [], powder = true }) {
  return MEAL_IDEAS.filter(idea => idea.kinds.includes(meal.kind) && fitsDiet(idea, diet, leaveOut) && (powder || !hasPowder(idea)));
}

/**
 * The day's plates. `ask` holds
 *   meals     the plan's meals (kind, role, kcal, protein), in order
 *   kcal, protein, needs   what the day should come to
 *   diet, leaveOut, powder what it may be made of
 *   left      the grams of each of WEEK_FOODS the week leaves this day
 *   chosen    a dish name for a meal the user picked it for: never exchanged
 *   kept      a dish name for a meal that showed it already: exchanged only for
 *             a clearly better day
 *   past      dishes other days had, which come last, more so the more often
 * Returns { plates, totals }, a plate { meal, idea, sides, foods, totals };
 * a meal nothing fits has a null idea.
 */
function dayMenu(ask) {
  const { meals, kcal, protein, chosen = [], kept = [] } = ask;
  ask = { past: [], ...ask };
  const options = meals.map((m, i) => {
    const list = dishesFor(m, ask), own = list.find(d => d.name === chosen[i]);
    return own ? [own] : list;
  });
  const open = meals.map((_, i) => i).filter(i => options[i].length);
  const memo = new Map();
  // What the meals that have a dish must bring, when some have none.
  const share = open.reduce((t, i) => t + meals[i].kcal, 0) / meals.reduce((t, m) => t + m.kcal, 0) || 1;
  const goal = { ...ask, kcal: kcal * share, protein: protein * share };
  const plate = (i, idea) => {
    const key = i + "|" + idea.name;
    if (!memo.has(key)) memo.set(key, { i, meal: meals[i], idea, sides: [], foods: portionIdea(idea, meals[i].kcal, meals[i].protein) });
    return memo.get(key);
  };
  const stay = day => day.reduce((s, p) => s + (kept[p.i] && kept[p.i] !== p.idea.name ? 1.5 : 0), 0);
  const cost = day => scoreDay(day, goal) + stay(day);

  // Each meal in turn takes the dish that suits the others best, from two different first days.
  let best = null, least = Infinity;
  for (const start of [0, 1]) {
    let day = [];
    for (const i of open) {
      const keep = options[i].find(d => d.name === kept[i]);
      day.push(plate(i, keep || options[i][Math.floor(start * options[i].length / 2 + i * 3) % options[i].length]));
    }
    let now = cost(day), changes = 0;
    const own = day.map(() => 0), tried = day.map(() => -1);      // each meal's own changes; the others', when it last tried its dishes: until they change, it has its best
    for (let round = 0, moved = true; moved && round < 6; round++) {
      moved = false;
      for (let j = day.length - 1; j >= 0; j--) {
        if (tried[j] === changes - own[j]) continue;
        tried[j] = changes - own[j];
        for (const idea of options[day[j].i]) {
          const next = day.slice(); next[j] = plate(day[j].i, idea);
          const c = cost(next);
          if (c < now - 1e-6) { day = next; now = c; moved = true; changes++; own[j]++; }
        }
      }
    }
    if (now < least) { best = day; least = now; }
  }
  let day = settle(best.map(p => ({ ...p })), goal);

  // Sides, one at a time, for as long as one makes the day clearly better.
  const sides = SIDES.filter(s => fitsDiet(s, ask.diet, ask.leaveOut));
  let now = cost(day);
  for (let n = 0; n < 8; n++) {
    let pick = null, low = now - .35;
    day.forEach((p, j) => {
      const small = countsOf(p.foods).sum[KCAL] < p.meal.kcal * .9;
      if (p.sides.length >= (small ? DAY_LIMITS.sides + (p.meal.kcal > 1200) : 1)) return;
      for (const side of sides) {
        if (!goesBeside(side, p)) continue;
        const next = settle(day.map((q, k) => k === j ? { ...q, sides: [...q.sides, side] } : q), goal), c = cost(next) + .1 * n;
        if (c < low) { low = c; pick = next; }
      }
    });
    if (!pick) break;
    day = pick; now = cost(day);
  }
  const plates = meals.map((meal, i) => {
    const p = day.find(p => p.i === i);
    return p ? { meal, idea: p.idea, sides: p.sides, foods: p.foods, totals: totals(p.foods) } : { meal, idea: null, sides: [], foods: [], totals: totals([]) };
  });
  return { plates, totals: totals(plates.flatMap(p => p.foods)) };
}

/** The same dishes with their amounts set against the whole day: what one can't reach, the others take up. */
function settle(day, { kcal, protein }) {
  const ask = day.map(p => ({ kcal: p.meal.kcal, protein: p.meal.protein }));
  let out = day;
  for (let round = 0; round < 3; round++) {
    out = day.map((p, i) => {
      const beside = p.sides.map(s => s.foods), b = energyOf(beside);
      return { ...p, foods: [...portionIdea(p.idea, Math.max(80, ask[i].kcal - b.kcal), Math.max(2, ask[i].protein - b.protein)), ...beside.flat()] };
    });
    const t = energyOf(out.map(p => p.foods)), dk = kcal - t.kcal, dp = protein - t.protein;
    if (Math.abs(dk) < kcal * .01 && Math.abs(dp) < protein * .03) break;
    const sum = day.reduce((s, p) => s + p.meal.kcal, 0);
    day.forEach((p, i) => { const part = p.meal.kcal / sum; ask[i].kcal += dk * part; ask[i].protein += dp * part; });
  }
  return out;
}

/** The other dishes a meal could have, the one that leaves the best day first. `menu` is the day as dayMenu gave it. */
function otherDishes(menu, index, ask) {
  const { plates } = menu, meal = plates[index].meal, rest = plates.filter((p, i) => i !== index && p.idea), goal = { past: [], ...ask };
  return dishesFor(meal, ask).filter(d => !plates[index].idea || d.name !== plates[index].idea.name)
    .map(idea => ({ idea, cost: scoreDay([...rest, { meal, idea, foods: portionIdea(idea, meal.kcal, meal.protein) }], goal) }))
    .sort((a, b) => a.cost - b.cost).map(o => o.idea);
}
