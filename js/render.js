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

/** A whole number with a comma every three digits, "2,500", as en-US and
 *  en-GB both write it. Done by hand: the first toLocaleString call starts
 *  the browser's locale data, about 15 ms on the page's first load. */
function thousands(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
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

/** A session's length as the plan shows it: its workout, else the block's share of the session. */
function sessionMinutes(session) {
  return session.workout ? session.workout.minutes : session.block.sessionMinutes;
}

/**
 * A fingerprint of what a canvas frame is drawn from, its numbers to a
 * thousandth: a stage whose canvases nothing has changed since the last
 * frame need not draw them again (Measure, Nutrition).
 */
const frameKey = (...parts) => JSON.stringify(parts, (k, v) => typeof v === "number" ? Math.round(v * 1000) / 1000 : v);

/**
 * Gives back what canvases hold: at two pixels a point, each one the size of
 * the screen is tens of megabytes, kept (and carried through every frame) for
 * as long as it has its size, shown or not. Whatever draws on them next gives
 * them their size again.
 */
const emptyCanvases = (...canvases) => { for (const c of canvases) if (c.width || c.height) c.width = c.height = 0; };

/* What a control is, wherever it stands: two buttons of the same press are the same button. */
const PRESS_KEYS = ["act", "k", "i", "j", "d", "v"];
const samePress = (a, b) => PRESS_KEYS.every(k => a[k] === b[k]);

/**
 * Brings `el`'s children in line with `html`, keeping every element that
 * is still there: a button keeps its focus, a bar its transition. Children
 * are matched by their place, so where something came or went above the
 * button in focus, the focus is taken to where that button stands now; and
 * where it is gone with its screen, to the new one's title, as at the end of
 * a change of stage (Stages.landed).
 */
function morph(el, html) {
  const held = document.activeElement, press = held && held.dataset.act && el.contains(held) ? { ...held.dataset } : null;
  const t = document.createElement("div");
  t.innerHTML = html;
  (function kids(a, b) {
    const bn = [...b.childNodes];
    bn.forEach((nb, i) => {
      const na = a.childNodes[i];
      if (!na) a.appendChild(nb);
      else if (na.nodeType !== nb.nodeType || na.nodeName !== nb.nodeName) a.replaceChild(nb, na);
      else if (na.nodeType === 3) { if (na.nodeValue !== nb.nodeValue) na.nodeValue = nb.nodeValue; }
      else if (na.nodeType === 1) {
        for (const { name, value } of [...nb.attributes]) if (na.getAttribute(name) !== value) na.setAttribute(name, value);
        for (const { name } of [...na.attributes]) if (!nb.hasAttribute(name)) na.removeAttribute(name);
        kids(na, nb);
      }
    });
    while (a.childNodes.length > bn.length) a.lastChild.remove();
  })(el, t);
  if (!press || (held.isConnected && samePress(held.dataset, press))) return;
  const now = [...el.querySelectorAll("[data-act]")].find(b => samePress(b.dataset, press)) || (held.isConnected ? null : el.querySelector("h1[tabindex]"));
  if (now) now.focus({ preventScroll: true });
}

/**
 * Redraws the week after anything that changes it, and saves: every change
 * that reaches render() should survive a reload.
 */
function render() {
  if (typeof renderWeek === "function") renderWeek();
  saveRoutine(routine);
}
