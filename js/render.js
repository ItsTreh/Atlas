/* =========================================================================
   Presentation — what every view shares: the one routine, and a few
   helpers for drawing it.
   ========================================================================= */

const routine = new WeeklyRoutine();

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/* A sign to step with (css/styles.css, .sign-btn): earlier and later, less and more. */
const SIGN_PATHS = { earlier: "M13.5 7.5 9 12l4.5 4.5", later: "M10.5 7.5 15 12l-4.5 4.5", less: "M7.5 12h9", more: "M7.5 12h9M12 7.5v9" };
const signGlyph = k => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + SIGN_PATHS[k] + '"></path></svg>';

/**
 * Says `text` to a screen reader through the page's one lasting live region
 * (#announce). The same words twice are still said: the region is emptied
 * first, and filled on the next frame.
 */
function announce(text) {
  const el = $("announce");
  if (!el || !text) return;
  el.textContent = "";
  requestAnimationFrame(() => { el.textContent = text; });
}

/* In any radio group, the arrow keys move to the next or previous choice
   and choose it, as the ARIA radio pattern expects. */
document.addEventListener("keydown", e => {
  const radio = e.target.closest && e.target.closest('[role="radio"]');
  const group = radio && radio.closest('[role="radiogroup"]');
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!group || !step) return;
  const radios = [...group.querySelectorAll('[role="radio"]:not(:disabled)')];
  const to = radios[(radios.indexOf(radio) + step + radios.length) % radios.length];
  if (!to || to === radio) return;
  e.preventDefault();
  to.focus();
  to.click();
});

function hourLabel(h) {
  h = h % 24;                   // a session ending at midnight ends at 12am
  const s = h < 12 ? "am" : "pm";
  return (h % 12 === 0 ? 12 : h % 12) + s;
}

/** "6–7pm", "11am–1pm": an hour range, the shared suffix said once. */
function hourRange(a, b) {
  const A = hourLabel(a), B = hourLabel(b);
  return A.slice(-2) === B.slice(-2) ? A.slice(0, -2) + "–" + B : A + "–" + B;
}

/** A session's length as the plan shows it: its workout, else the block's share of the session. */
function sessionMinutes(session) {
  return session.workout ? session.workout.minutes : session.block.sessionMinutes;
}

/* Which placed element this is (the sum's left, the third meal, …); null for any other node. */
const placedAs = el => el.nodeType === 1 && el.hasAttribute("data-p") ? [el.dataset.p, el.dataset.i, el.dataset.r].join(":") : null;

/**
 * Brings `el`'s children in line with `html`, keeping every element that
 * is still there: a button keeps its focus, a bar its transition. The
 * placed elements (data-p) keep the style Nutrition's room gives them each frame,
 * so they are matched by which one they are, not by their order: a change
 * in the number of meals must not hand one's place to another.
 */
function morph(el, html) {
  const t = document.createElement("div");
  t.innerHTML = html;
  (function kids(a, b) {
    const bn = [...b.childNodes], keys = new Set(bn.map(placedAs));
    for (const na of [...a.childNodes]) if (placedAs(na) !== null && !keys.has(placedAs(na))) na.remove();
    bn.forEach((nb, i) => {
      const na = a.childNodes[i];
      if (!na) a.appendChild(nb);
      else if (placedAs(na) !== placedAs(nb)) a.insertBefore(nb, na);
      else if (na.nodeType !== nb.nodeType || na.nodeName !== nb.nodeName) a.replaceChild(nb, na);
      else if (na.nodeType === 3) { if (na.nodeValue !== nb.nodeValue) na.nodeValue = nb.nodeValue; }
      else if (na.nodeType === 1) {
        const keep = na.hasAttribute("data-p") && nb.hasAttribute("data-p") ? "style" : null;
        for (const { name, value } of [...nb.attributes]) if (name !== keep && na.getAttribute(name) !== value) na.setAttribute(name, value);
        for (const { name } of [...na.attributes]) if (name !== keep && !nb.hasAttribute(name)) na.removeAttribute(name);
        kids(na, nb);
      }
    });
    while (a.childNodes.length > bn.length) a.lastChild.remove();
  })(el, t);
}

/**
 * Redraws the week after anything that changes it, and saves: every change
 * that reaches render() should survive a reload.
 */
function render() {
  if (typeof renderWeek === "function") renderWeek();
  saveRoutine(routine);
}
