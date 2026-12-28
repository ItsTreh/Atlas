/* ===========================================================================
   Scheduler — decides where each training block goes in the week.

   The old approach walked the days in order (Mon, Tue, Wed…) and dropped each
   session into the longest free gap of that day. It never looked at how the
   day was actually shaped, so it filled the start of the week back to back,
   started sessions the minute work ended, and happily squeezed a 90-minute
   session in before midnight on a packed day while the weekend sat empty.

   This one looks at every place a session could go and scores it against the
   shape of the week the user painted:

     • how busy the day already is        (a light day beats a 9-hour one)
     • what sits right before and after   (time to get to and from the gym)
     • the preferred training window      (and how far outside it we'd drift)
     • sensible hours                     (no 6am unless asked for)
     • bedtime                            (done two hours before it, and
                                            never within the last hour)
     • the meal times                     (don't eat the dinner hour, or
                                            start straight after a full plate)
     • the rest of the week's sessions    (rest days between, same time daily,
                                            no muscle on back-to-back days)

   Sessions are placed one at a time, each at the best-scoring spot that keeps
   every muscle's recovery window, on a day with no session yet: the user
   asks for training DAYS, so a day holds one session. Every block is placed
   once before any is placed again, so no chosen muscle is left out while
   another is repeated, and no block goes in more times than `maxUses` says
   (once in the automatic plan, where every day is its own block).

   A busy day is never ruled out: someone with little time is who this is for.
   It only loses to a lighter one. A day whose longest gap is shorter than the
   session gets a session as long as the gap, after every day that holds it whole.

   Choosing the best spot one session at a time can paint the week into a
   corner — two push days that leave no legal day for pull. So before a
   spot is taken, a quick search over days (not hours) checks the rest of
   the week can still hold as many sessions as it could at the start; a spot
   that would cost a session is passed over for the next best.

   The grid is only read, never written: the caller turns the returned
   placements into real sessions.
   ========================================================================= */

/* Weights. Positive is good. They are tuned against each other, so change one
   with the others in mind: a busy 8-hour day (-16) should lose to a free one,
   but not so badly that a session is pushed out of the preferred window (+40). */
const SCORE = Object.freeze({
  inWindow:      40,  // session fully inside the preferred window (scaled by overlap)
  windowDrift:    6,  // per hour a session sits outside the window
  dayLoad:        2,  // per busy hour on the day
  noBufferBefore: 20, // busy right up to the start — an hour between wins over a meal's hour
  noBufferAfter:  8,  // busy straight after — no time to shower and leave
  oddHour:        8,  // per hour trained before 7am
  nearBed:       24,  // per hour trained inside the last BED_WISH hours before bed
  cut:           60,  // the day has no gap for the whole session, only for a shorter one
  mealClash:     12,  // per recommended meal hour the session covers
  fullStomach:    4,  // per hour a session starts short of AFTER_MAIN_MEAL
  nextDay:       15,  // a session on the day before or after another one
  muscleNextDay: 20,  // per muscle trained again the day after (or before)
  sameStart:      6,  // same start hour as another session — builds a habit
  reuse:         25,  // per time this block has already been placed
  volume:       0.1   // per minute of training — bigger blocks win ties
});

/* Hours from a full plate to training. The US National Library of Medicine says
   3 to 4 after a full meal; no trial on lifting was found, so it is a
   preference that the user's own window and free hours outweigh. Snacks are
   free of it. docs/meals-research.md, section 6. */
const AFTER_MAIN_MEAL = 3;

const EARLIEST_SENSIBLE = 7;   // training before this hour counts as odd

/* Hours between training and bed: the plan aims for the first and never goes
   under the second. Hard exercise ending an hour or less before bed may hurt
   sleep; the 2 is our choice (docs/schedule-research.md, section 7). */
const BED_WISH = 2;
const BED_LEAST = 1;

class Placement {
  constructor(day, start, block, hours) {
    this.day = day; this.start = start; this.block = block; this.hours = hours;
  }
  /** Whether the day had no gap for the whole session. */
  get cut() { return this.hours < this.block.durationHours; }
  get end() { return this.start + this.hours; }
  trains(muscle) { return this.block.has(muscle); }
}

class Scheduler {
  /**
   * @param routine  the WeeklyRoutine, already cleared of generated sessions
   * @param blocks   the TrainingBlocks to rotate through
   * @param maxUses  the most times one block may go in the week:
   *                 once in the automatic plan; for a split
   *                 the user chose, enough for its days to fill the week
   *                 (routine.js, blockUses)
   */
  constructor(routine, blocks, maxUses = 1) {
    this.routine = routine;
    this.blocks = blocks;
    this.maxUses = maxUses;
    this.window = routine.preferredWindow === "any"
      ? null : WINDOWS[routine.preferredWindow];

    const n = routine.nutrition, eats = n.mealsInWeek;
    this.mealHours = eats ? n.mealHours : [];
    this.mainHours = eats ? n.mainHours : [];

    // How heavy each day is, counted once up front.
    this.load = new Map(DayOfWeek.values.map(day => [day,
      routine.allSlots().filter(s => s.day === day && s.state === SlotState.BUSY).length]));
    // The grid is only read, so what is open on it is worked out once.
    this.gaps = new Map(DayOfWeek.values.map(day => [day, this.longestGap(day)]));
    this.starts = new Map();
    // So are each block's hours and minutes, the days with a gap for it, and
    // which blocks clash how many days apart (clashes).
    this.sizes = new Map(blocks.map(b => [b, { hours: b.durationHours, minutes: b.minutes }]));
    this.fits = new Map(blocks.map(b => [b, new Set(this.openStarts(this.sizes.get(b).hours).map(s => s.day))]));
    this.clashing = new Map(blocks.map(b => [b, new Map()]));
  }

  /**
   * Places up to `requested` sessions, one a day.
   * @returns {{ placements: Placement[], limit: null | "enough" | "recovery" | "space" }}
   *   `limit` says what stopped the scheduler short, if anything: "enough"
   *   means every block already has all the sessions it can use.
   */
  plan(requested) {
    const placements = [];
    let limit = null;
    this.reachable = this.mostSessions([], requested);

    for (let i = 0; i < requested; i++) {
      const best = this.bestPlacement(placements);
      if (!best.placement) { limit = best.limit; break; }
      placements.push(best.placement);
    }
    return { placements, limit };
  }

  /**
   * The highest-scoring legal placement, given what's placed. Blocks placed
   * the fewest times go first; a block only waits its turn if it has no
   * legal spot at all.
   */
  bestPlacement(placements) {
    const uses = block => placements.filter(p => p.block === block).length;
    const days = new Set(placements.map(p => p.day));
    const open = this.blocks.filter(b => uses(b) < this.maxUses);
    if (!open.length) return { placement: null, limit: "enough" };

    let sawRoom = false;
    for (const round of [...new Set(open.map(uses))].sort((a, b) => a - b)) {
      let best = null, bestScore = -Infinity;
      for (const block of open.filter(b => uses(b) === round)) {
        const keeps = new Map();         // day → does placing here keep recovery, and the week reachable?
        for (const spot of this.openStarts(this.sizes.get(block).hours)) {
          const { day, start, hours } = spot;
          if (days.has(day)) continue;
          sawRoom = true;
          if (keeps.get(day) === false) continue;
          const candidate = new Placement(day, start, block, hours);
          if (!keeps.has(day)) {
            const next = [...placements, candidate];
            keeps.set(day, this.respectsRecovery(candidate, placements) &&
              next.length + this.mostSessions(next, this.reachable - next.length) >= this.reachable);
            if (!keeps.get(day)) continue;
          }
          const score = this.score(candidate, placements, spot);
          if (score > bestScore) { best = candidate; bestScore = score; }
        }
      }
      if (best) return { placement: best, limit: null };
    }
    return { placement: null, limit: sawRoom ? "recovery" : "space" };
  }

  /**
   * How many more sessions fit on the days still empty, up to `want`,
   * keeping recovery, one session a day, and each block's weekly limit.
   * Works by day, not hour: a block fits a day if the day has a gap for it.
   */
  mostSessions(placements, want) {
    if (want <= 0) return 0;
    const used = new Set(placements.map(p => p.day));
    const days = DayOfWeek.values.filter(d => !used.has(d));
    const uses = new Map(this.blocks.map(b => [b, placements.filter(p => p.block === b).length]));
    const placed = placements.map(p => ({ day: p.day, block: p.block }));
    let best = 0;

    const search = (i, count) => {
      if (count > best) best = count;
      if (best >= want || i === days.length || count + days.length - i <= best) return;
      const day = days[i];
      for (const block of this.blocks) {
        if (uses.get(block) >= this.maxUses || !this.fits.get(block).has(day)) continue;
        if (placed.some(p => this.clashes(block, day, p.block, p.day))) continue;
        uses.set(block, uses.get(block) + 1); placed.push({ day, block });
        search(i + 1, count + 1);
        uses.set(block, uses.get(block) - 1); placed.pop();
        if (best >= want) return;
      }
      search(i + 1, count);            // or leave this day free
    };
    search(0, 0);
    return Math.min(best, want);
  }

  /** The most hours in a row the user could train on `day`; 0 on a day off. */
  longestGap(day) {
    let best = 0, run = 0;
    for (let h = this.routine.firstHour; h <= this.routine.lastHour; h++) {
      run = this.routine.canTrain(day, h) ? run + 1 : 0;
      best = Math.max(best, run);
    }
    return best;
  }

  /**
   * Every place a session of `wanted` hours could go: { day, start, hours },
   * where `hours` is the day's longest gap when that is shorter. Each keeps
   * its own part of the score once that is asked for (`own`, spotScore).
   */
  openStarts(wanted) {
    if (this.starts.has(wanted)) return this.starts.get(wanted);
    const out = [], r = this.routine;
    for (const day of DayOfWeek.values) {
      const hours = Math.min(wanted, this.gaps.get(day));
      if (!hours) continue;
      for (let start = r.firstHour; start + hours - 1 <= r.lastHour; start++) {
        let ok = true;
        for (let h = start; h < start + hours && ok; h++) ok = r.canTrain(day, h);
        if (ok) out.push({ day, start, hours, own: null });
      }
    }
    this.starts.set(wanted, out);
    return out;
  }

  /** No muscle may be trained again before its recovery window has passed (WeeklyRoutine.clash). */
  respectsRecovery(candidate, placements) {
    return !placements.some(p => this.clashes(candidate.block, candidate.day, p.block, p.day));
  }
  /** Whether WeeklyRoutine.clash finds a muscle: it goes by the days between, so it is asked once for each. */
  clashes(a, dayA, b, dayB) {
    const gap = DayOfWeek.distance(dayA, dayB), known = this.clashing.get(a);
    if (!known.has(b)) known.set(b, []);
    return known.get(b)[gap] ??= !!this.routine.clash(a, dayA, b, dayB);
  }

  /** What a placement scores: its spot's own part, then the rest of the week around it. */
  score(c, placements, spot = { own: null }) {
    let score = spot.own ??= this.spotScore(c);

    let uses = 0, habit = false;
    for (const other of placements) {
      const gap = DayOfWeek.distance(c.day, other.day);
      if (gap === 1) {
        score -= SCORE.nextDay;
        score -= SCORE.muscleNextDay * c.block.muscles.filter(m => other.trains(m)).length;
      }
      if (other.start === c.start) habit = true;
      if (other.block === c.block) uses++;
    }
    if (habit) score += SCORE.sameStart;
    score -= SCORE.reuse * uses;
    score += SCORE.volume * this.sizes.get(c.block).minutes;

    return score;
  }

  /** The part of a score that the day and the hour decide, whatever else the week holds. */
  spotScore(c) {
    let score = 0;

    // --- the day itself -------------------------------------------------
    score -= SCORE.dayLoad * this.load.get(c.day);
    if (this.isBusy(c.day, c.start - 1)) score -= SCORE.noBufferBefore;
    if (this.isBusy(c.day, c.end))       score -= SCORE.noBufferAfter;
    if (c.cut) score -= SCORE.cut;

    // --- time of day ----------------------------------------------------
    if (this.window) {
      const overlap = Math.max(0,
        Math.min(c.end, this.window.to) - Math.max(c.start, this.window.from));
      if (overlap > 0) {
        score += SCORE.inWindow * overlap / c.hours;
      } else {
        const drift = c.end <= this.window.from
          ? this.window.from - c.end + 1
          : c.start - this.window.to + 1;
        score -= SCORE.windowDrift * drift;
      }
    }
    for (let h = c.start; h < c.end; h++) {
      if (h < EARLIEST_SENSIBLE) score -= SCORE.oddHour;
      if (h >= this.routine.bedHour - BED_WISH) score -= SCORE.nearBed;
      if (this.mealHours.includes(h)) score -= SCORE.mealClash;
    }

    const last = Math.max(...this.mainHours.filter(h => h < c.start));
    return score - SCORE.fullStomach * Math.max(0, AFTER_MAIN_MEAL - (c.start - last));
  }

  /** Busy in the grid the user painted. Hours off the grid count as free. */
  isBusy(day, hour) {
    const slot = this.routine.slot(day, hour);
    return !!slot && slot.state === SlotState.BUSY;
  }
}
