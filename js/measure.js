/* ===========================================================================
   The measure: four facts about the body (stature, mass, years and the
   sex the resting-burn equation should use), asked on the Measure
   stage between Targets and Nutrition (measure-view.js).

   They turn Nutrition's estimates from an average into the user's own
   (NutritionPlan.body). Measure itself shows the resting-burn estimate the
   four make (restingBurn), which Nutrition uses as the lowest it suggests.
   Kept in this browser only (storage.js, saveMeasure).
   ========================================================================= */

/* What the page accepts, in cm, kg and years. The weights match Nutrition's
   (WEIGHT_KG_RANGE). */
const MEASURE_LIMITS = { cm: [120, 230], kg: [30, 250], age: [14, 99] };
const MEASURE_SEX = { female: "Female", male: "Male", unspecified: "Not said" };

class BodyMeasure {
  constructor() {
    this.units = "metric";
    this.clear();
  }

  /** Forgets the four facts; the units stay. */
  clear() { this.cm = null; this.kg = null; this.age = null; this.sex = null; }

  get imperial() { return this.units === "imperial"; }
  /** How many of the four facts are given. */
  get given() { return [this.cm, this.kg, this.age, this.sex].filter(v => v !== null).length; }
  get complete() { return this.given === 4; }

  /** Sets a fact, held to its limits (an age to whole years); anything not a number clears it. */
  set(field, v) {
    if (field === "sex") { this.sex = Object.hasOwn(MEASURE_SEX, v) ? v : null; return; }
    if (!Object.hasOwn(MEASURE_LIMITS, field)) return;
    if (v === null || v === "" || !Number.isFinite(Number(v))) { this[field] = null; return; }
    const [lo, hi] = MEASURE_LIMITS[field], n = Math.max(lo, Math.min(hi, Number(v)));
    this[field] = field === "age" ? Math.round(n) : n;
  }

  /** True when `v` is inside the field's limits, as typed so far. */
  static fits(field, v) {
    const [lo, hi] = MEASURE_LIMITS[field];
    return Number.isFinite(v) && v >= lo && v <= hi;
  }

  snapshot() {
    const { cm, kg, age, sex, units } = this;
    return { cm, kg, age, sex, units };
  }

  /** Takes back only what the page could have set; anything else keeps its default (the mark's old name, stone and day are dropped). */
  restore(s) {
    if (!s || typeof s !== "object") return;
    for (const f of ["cm", "kg", "age"]) if (typeof s[f] === "number" && BodyMeasure.fits(f, s[f])) this.set(f, s[f]);
    if (Object.hasOwn(MEASURE_SEX, s.sex)) this.sex = s.sex;
    if (s.units === "metric" || s.units === "imperial") this.units = s.units;
  }
}

const bodyMeasure = new BodyMeasure();

/* ------------------------------ resting burn ------------------------------ */
/* An estimate of what the body burns at rest, in kcal a day, by the
   Mifflin–St Jeor equation: 10 × kg + 6.25 × cm − 5 × years + a constant
   for sex (+5 male, −161 female). The equation and its constants are the
   paper's (docs/measure-research.md); these are ATLAS's own design choices,
   not findings:
     - "Not said" takes the midpoint of the two constants (−78);
     - a fact not given counts as the marble's own (158 cm, 70 kg, thirty
       years), and the page says so beside every term it fills;
     - without a weight there is no figure of the user's own (`weighed`):
       weight moves the estimate most;
     - the range is 10% either way (`within`, the share studies count as
       accurate), and only with all four facts: it covers the equation's
       error, not a fact that is missing.
   Shown on Measure. Nutrition's daily burn has its own equation; this is
   part of the least it suggests eating (NutritionPlan.floor). */
const RESTING_BURN = Object.freeze({
  source: "Mifflin MD, St Jeor ST, et al. A new predictive equation for resting energy expenditure in healthy individuals. Am J Clin Nutr. 1990;51(2):241–7.",
  url: "https://doi.org/10.1093/ajcn/51.2.241",
  within: .10,
  perKg: 10, perCm: 6.25, perYear: -5,
  constant: Object.freeze({ male: 5, female: -161, unspecified: -78 }),
  marble: Object.freeze({ cm: 158, kg: 70, age: 30 })
});

/**
 * The resting-burn estimate for a measure, term by term. Each term says
 * whether its fact was given (`own`) or the marble's stood in for it.
 * `total` is unrounded. A stage that builds on it should check `weighed` first.
 * @returns {{ parts: { k: string, v: number, own: boolean }[], total: number,
 *             weighed: boolean, range: [number, number] | null }}
 */
function restingBurn({ cm = null, kg = null, age = null, sex = null } = {}) {
  const R = RESTING_BURN, m = R.marble;
  const parts = [
    { k: "stature", v: R.perCm * (cm ?? m.cm), own: cm !== null },
    { k: "mass", v: R.perKg * (kg ?? m.kg), own: kg !== null },
    { k: "years", v: R.perYear * (age ?? m.age), own: age !== null },
    { k: "physis", v: R.constant[sex ?? "unspecified"] ?? R.constant.unspecified, own: sex !== null }
  ];
  const total = parts.reduce((a, p) => a + p.v, 0);
  return { parts, total, weighed: kg !== null,
           range: parts.every(p => p.own) ? [total * (1 - R.within), total * (1 + R.within)] : null };
}

/** A number as people type it, with a comma or a point; NaN when it isn't one. */
function typedNumber(text) { return parseFloat(String(text).replace(",", ".")); }

/** A height typed where cm are asked, in cm. Most people say theirs in metres: 1.80 is 180 cm, not too short to count. Feet that are marked as such (5'11) are feet. */
function typedHeight(text) {
  if (/['’′]|f/i.test(text)) { const [ft, inch] = typedFeet(text); return (ft * 12 + (inch || 0)) * 2.54; }
  const n = typedNumber(text), [lo, hi] = MEASURE_LIMITS.cm;
  return n * 100 >= lo && n * 100 <= hi ? Math.round(n * 1000) / 10 : n;
}

/**
 * A height typed where feet are asked, as [feet, inches], or [feet, null] when
 * it names no inches: 5'11, 5 11, and 5.11 too, which is never five feet and
 * an inch. Any other 5.5 is five and a half feet, and no inches beside.
 */
function typedFeet(text) {
  const t = String(text).trim(), two = t.match(/^(\d+)\s*(?:[^\d\s.,]+\s*|\s)(\d+(?:[.,]\d+)?)/) || t.match(/^(\d+)[.,](1[01])$/);
  if (two) return [Number(two[1]), typedNumber(two[2])];
  const ft = typedNumber(t);
  return [ft, ft % 1 ? 0 : null];
}

/** A height typed where feet are asked, in cm; `inches` are those already there. One that only makes sense in cm or metres (180, 1.80) is taken so. */
function typedFeetCm(text, inches = 0) {
  const [ft, own] = typedFeet(text), cm = (ft * 12 + (own ?? inches)) * 2.54, other = typedHeight(text), [lo, hi] = MEASURE_LIMITS.cm;
  return !(cm >= lo && cm <= hi) && other >= lo && other <= hi ? other : cm;
}

/** A weight typed where pounds (`imp`) or kg are asked, in kg. A unit typed with it wins. */
function typedWeight(text, imp) {
  const n = typedNumber(text), lb = /lb|pound/i.test(text) || imp && !/k/i.test(text);
  return lb ? n * KG_PER_LB : Math.round(n * 10) / 10;
}

/** A height in cm as [feet, inches], to the nearest inch. */
function feetInches(cm) {
  const t = Math.round(cm / 2.54);
  return [Math.floor(t / 12), t % 12];
}
