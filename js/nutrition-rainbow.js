/* ===========================================================================
   Nutrition's rainbow, as numbers: how thick each meal's band is and where it
   stands, and the camera for each step. js/nutrition-view.js draws it; nothing
   here touches the page. Cameras are worked out by MEASURE_RING's view() and
   project() (measure-ring.js), as Measure's are.

   Lengths are in cm round the figure, with the floor at 0 and +z toward the
   viewer. The plate is the 1440 × 900 the stage is laid out on. `day` is the
   plan's { burn, meals }. Steps: 0 the goal, 1 the meals, 2… a meal each, and
   the day at the end.
   ========================================================================= */
const NUTRITION_RAINBOW = {
  OPEN: 80,                         // the opening the figure stands in, from its middle
  SPRING: 106,                      // how high the curve starts, over straight legs
  GAP: 1.6,                         // the ground between two bands
  DEPTH: 13,                        // a band, front to back
  PER_KCAL: .039,                   // a band's thickness for a kcal
  DOORWAY: 760,                     // half the doorway of a band that is round you, in plate px, at the least; see doorway()
  KNEE: 40,                         // and how high that band's curve starts
  BELOW: 60,                        // and how far its legs run on under the floor, off the foot of the screen
  NIGHT: 46,                        // how far the last hour stands from the figure
  HOUR: 29,                         // an hour along the floor

  /** A meal's colour, by its time of day as mealName tells it; a snack has its own. */
  family: m => m.role === "snack" ? "core" : m.hour < 11 ? "push" : m.hour < 16 ? "legs" : "pull",
  /** The thickness of a kcal: less for a burn past 3,000, so the day still fits. */
  scale(burn) { return this.PER_KCAL * Math.min(1, 3000 / burn); },
  /** How thick the bands from meal `from` inwards are together. */
  width(day, from = 0) { const s = this.scale(day.burn); return day.meals.slice(from).reduce((t, m) => t + m.kcal * s + this.GAP, 0); },
  /** The thickest the bands get together: a burn of 3,000 or more, with the most over it and six meals. */
  most() { return 3000 * (1 + ADJUST_RANGE[1]) * this.PER_KCAL + 6 * this.GAP; },
  /** Where an hour stands along the floor, and the hour standing there. */
  zOf(hour) { return this.NIGHT + (LAST_HOUR - hour) * this.HOUR; },
  hourOf(z) { return LAST_HOUR - (z - this.NIGHT) / this.HOUR; },

  /** The last step, the whole day; 0 when there is no plan yet. */
  last: count => count ? count + 2 : 0,
  /** The meal a step is about, or -1. */
  mealAt(step, count) { return step >= 2 && step < this.last(count) ? step - 2 : -1; },
  /** The side the words stand: 1 the right, -1 the left. They change sides from meal to meal and end at the right. */
  side(step, count) { return step < 2 || (this.last(count) - step) % 2 ? -1 : 1; },

  /**
   * Half the doorway of a band round you, `thick` px thick with `k` px to its
   * cm, on a screen `half` as wide as its middle to its side: wide enough that
   * its legs are past the footer's links where those start, 822 down the
   * plate, its far edge too. That edge is drawn in towards the figure.
   */
  doorway(half, thick, k) {
    const links = half - 28, far = 1 + this.DEPTH * k / 1100, x = (links + 292) * far - 292, down = 822 - 64 - thick;
    return Math.max(this.DOORWAY, (x * x + down * down) / (2 * down));
  },

  /**
   * The camera for a step: square on, from the side, inside each band, from
   * the floor. As MEASURE_RING.shot: it aims at `ty` up the axis from `d`
   * away, `e` degrees up and `az` round, and that point stands at (cx, cy)
   * through a lens of `f`. Inside a band, `out`, `yaw` and `r` say where that
   * band stands, how it turns to face you and how wide it is, and `knee` how
   * high its curve starts; `head` is the top of its doorway, down the plate.
   * `half` is half the screen's width in plate px. A wider doorway starts its
   * curve as much lower, so the narrower one is all inside it and the camera is
   * the same.
   */
  shot(step, day, half = 720) {
    const { OPEN, SPRING, DEPTH } = this, RAD = Math.PI / 180, count = day.meals.length, s = this.scale(day.burn), i = this.mealAt(step, count), side = this.side(step, count);
    if (step === 0 || !count) {
      // Framed for the thickest rainbow, whoever it is for: the rainbow grows and the figure keeps its size.
      const most = OPEN + this.most(), k = Math.min(452 / most, 716 / (SPRING + most));
      return { az: 0, e: 0, ty: 80, d: 1480 / k, cx: 932, cy: 804 - 80 * k, f: 1480 };
    }
    if (step === 1) return { az: 52, e: 11, ty: 100, d: 2300, cx: 1276, cy: 430, f: 2900 };
    if (i < 0) {
      const f = 860, d = f * (OPEN + this.most()) / 374;
      return { az: -side * 21, e: -Math.asin(Math.min(.5, 72 / d)) / RAD, ty: 82, d, cx: 720 - side * 244, cy: 560, f };
    }
    // Inside a band: it goes over the whole plate (k plate px to its cm), and the figure stands past it, on the side the words are not.
    const f = 1100, K = 5.07, th = day.meals[i].kcal * s, k = Math.min(K, 200 / th), more = (this.doorway(half, th * k, k) - this.DOORWAY) / k, r = this.DOORWAY / k, x = 720 - side * 292;
    const rest = i < count - 1 ? OPEN + this.width(day, i + 1) : 0, floor = rest ? 806 : 846, top = 64 + this.DOORWAY + th * k;
    let d = 372;
    if (!rest && k < K) {
      // The last band, thicker than any seen whole at 372 away: back far enough that the figure is
      // aimed at no higher than through the thickest of those. At 372 its aim rose out of sight and,
      // past ~1,700 kcal, under the floor.
      const most = (64 + this.DOORWAY + 200 + this.KNEE * K - floor) / (K - f / d);
      d = Math.max(d, f / (k - (top + this.KNEE * k - floor) / most));
    }
    if (rest) {
      d = Math.max(420, f * Math.max(rest / 236, (SPRING + rest) / 396));
      // Back until what is still to come stands clear inside the band.
      const room = r * f / (f / k + DEPTH) - 12;
      const clear = () => { for (let t = 0; t <= 90; t += 6) { const u = f / d; if (Math.hypot(292 + rest * u * Math.cos(t * RAD), Math.max(0, top - (floor - (SPRING + rest * Math.sin(t * RAD)) * u))) > room) return false; } return true; };
      while (d < 2400 && !clear()) d += 20;
    }
    const near = d - f / k, off = (x - 720) / k, yaw = Math.atan2(off, near), ty = (top + this.KNEE * k - floor) / (k - f / d);
    return { az: yaw / RAD, yaw, e: 0, ty, d, cx: x, cy: floor - ty * f / d, f, r: r + more, knee: this.KNEE - more, head: 64 + th * k, out: Math.hypot(off, near) };
  }
};
