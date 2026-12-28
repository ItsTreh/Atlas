/* ATLAS on a phone: what is kept. The plan, the measure and the place are saved
   by the app's own storage (js/storage.js), under the same names as on a
   desktop, a moment after a hand has been at the page and as it goes. A reload
   opens on the screen it was on. Loaded last. */
"use strict";
{
  let due = 0, touched = false;
  /* Where the user is: the stage, and the screen within it. */
  function here() {
    if (Start.active) return null;
    if (Focus.active) { const { sec, idx } = Focus.state; return { stage: "targets", at: sec === "programs" ? sec + idx : sec }; }      // the program being looked at, not chosen yet
    if (Ring.active) return { stage: "measure", at: String(Ring.state.step) };
    if (Rainbow.active) return { stage: "nutrition", at: String(Rainbow.state.step) };
    if (Line.active) return { stage: "plan", at: String(Line.state.step) };
    return { stage: "targets", at: at === LAST ? "focus" : "how" };
  }
  function save() { clearTimeout(due); due = 0; saveRoutine(routine); saveMeasure(bodyMeasure); const p = here(); if (p) savePlace(p); }
  const soon = () => { touched = true; clearTimeout(due); due = setTimeout(save, 700); };
  for (const e of ["pointerup", "keyup", "input", "click"]) addEventListener(e, soon, { passive: true });
  addEventListener("wheel", soon, { passive: true });
  const now = () => { if (touched) save(); };      // again, even if it just was: the screen may have been on its way to another
  addEventListener("pagehide", now); document.addEventListener("visibilitychange", () => { if (document.hidden) now(); });

  /* Back to where a reload left off. */
  if (leftOff) {
    const place = leftOff, n = parseInt(place.at, 10), step = Number.isInteger(n) ? n : 0, on = { measure: () => Ring.open(null, clamp(step, 0, 4)), nutrition: () => Rainbow.at(clamp(step, -1, Rainbow.last)), plan: () => Line.at(step) }[place.stage];
    const [, sec, nth] = /^([a-z]+)(\d*)$/.exec(place.at) || [], deep = ["programs", "yours", "chosen", "work"].includes(sec);
    if (on || deep || place.at === "focus") {
      jump(LAST);
      if (on) document.fonts.ready.then(() => { Focus.past(); on(); });
      else if (deep) Focus.show(sec === "work" ? "chosen" : sec, nth ? +nth : undefined);      // the sets are pulled out of what is chosen, so they are reached from there
      if (on || deep) { for (const e of document.querySelectorAll(".mark-pos")) e.remove(); wordsEl.innerHTML = ""; ringBack.style.transition = ringFront.style.transition = "none"; }
    }
  }
}
document.documentElement.dataset.booted = "";
