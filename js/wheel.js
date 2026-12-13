/* ===========================================================================
   The wheel, read as gestures: one gesture is one step, wherever it lands
   (a stage, a section of a page, a step of Measure, a station of the day).

   A mouse notch is a gesture on its own. A trackpad swipe is one too, with
   all of its momentum: after a step the gesture is spent, so its tail can't
   walk on into the next step, or the next stage, by itself. It is over when
   the wheel pauses (`quiet` ms), turns back, or a fresh swipe rises out of
   the tail (a delta `rise` times the lowest since it began to fall, once it
   has fallen to half its peak, and no sooner than `hold` ms after the step).
   Until a gesture has gone `start` px it is not yet a step: a drift on the
   trackpad moves nothing.

   One reader serves the whole page (`wheelGesture`), so the gesture that
   changed the stage is spent in the stage it lands in as well. Each event
   is read once, however many handlers ask: the first to act on its offer
   takes it, and the others see none.
   ========================================================================= */

const WHEEL_GESTURE = { start: 40, quiet: 180, rise: 2.5, min: 8, hold: 240 };

class WheelGesture {
  constructor(options = WHEEL_GESTURE) {
    this.o = options;
    this.acc = 0;            // px gathered toward a step, this gesture
    this.last = -Infinity;   // when the last event came
    this.locked = false;     // the gesture has had its step
    this.lockDir = 0; this.lockAt = 0; this.peak = 0; this.low = 0;
    this.ev = null; this.offer = 0; this.dir = 0; this.mag = 0;
  }

  /** An event's distance in px, whatever unit it came in. */
  static delta(e) { return e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 800 : 1); }

  /** The step this event offers: +1 down, -1 up, 0 none (yet, or the gesture's is spent). */
  read(e, now = e.timeStamp) {
    if (e === this.ev) return this.offer;
    this.ev = e; this.offer = 0;
    const d = WheelGesture.delta(e), dir = Math.sign(d), mag = Math.abs(d), o = this.o;
    if (!dir) return 0;
    const gap = now - this.last;
    this.last = now; this.dir = dir; this.mag = mag;
    if (this.locked) {
      if (mag >= this.peak) this.peak = this.low = mag; else this.low = Math.min(this.low, mag);
      const fresh = now - this.lockAt > o.hold && this.low < this.peak / 2 && mag > this.low * o.rise && mag > o.min;
      if (gap <= o.quiet && dir === this.lockDir && !fresh) return 0;
      this.locked = false; this.acc = 0;
    }
    if (gap > o.quiet || Math.sign(this.acc) !== dir) this.acc = 0;
    this.acc += d;
    if (Math.abs(this.acc) >= o.start) this.offer = dir;
    return this.offer;
  }

  /** The step is used (or the gesture swallowed): the rest of this gesture is spent. */
  take() {
    this.locked = true; this.lockDir = this.dir; this.lockAt = this.last;
    this.peak = this.low = this.mag;
    this.acc = 0; this.offer = 0;
  }
}

const wheelGesture = new WheelGesture();
