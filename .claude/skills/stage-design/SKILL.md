---
name: stage-design
description: Use when designing, redesigning or judging how an ATLAS stage or screen looks, moves or is interacted with (Targets, Measure, Nutrition, Week plan, the start screen), or when a stage is called "too much", boring, repetitive or not like the rest.
---

# Designing an ATLAS stage

A stage is **one shape that holds the data, one thing the hand does to it, and
one moment worth remembering**. Everything else is quiet.

`stages.md` beside this file shows how each finished stage got there. Read the
entry nearest to what you are making. `docs/redesign.md` has how they are built.

Rules marked **(user)** are the user's own words or calls. The others are
readings of what worked: change them freely when something works better.

## The rules

1. **One family, different rooms. (user)** Every stage feels like the same app
   and none repeats another. Shared: the marble, the plain ground, the serif
   titles, the four family colours, blocks and hatching, the footer. Its own:
   the shape, the way of moving through it, the camera.
2. **One shape a stage, and the shape is the data.** Targets: bars. Measure: a
   ring. Nutrition: a rainbow. If it would look the same with other numbers, it is decoration.
   - Many things need few shapes: one a family, four at most. A stripe for
     each of sixteen muscles looked weird. **(user)**
   - A shape the user loved on one screen is not the next screen's too. The
     bands carried on into Make it yours "felt pretty much the same as
     before". **(user)**
   - The best shape comes from the marble itself. Bands that follow its
     outline, and change as it turns, could not be in another app.
3. **Say each thing once.** One question, one large figure, one line on what it
   does. A value shown on the shape and in the field is enough.
   - Where the user has to act, the screen says what to do in plain words, and
     the thing to act on is the largest thing there. **(user)**
   - Never a box or strip of text options under the figure: it "looks cheap"
     and "kills the fluid and dynamic feel of the stage". **(user)**
   - The way on is never a small "Continue with …" line in a corner, in any
     wording: it doesn't match the style. **(user)**
   - Doing the same thing several times over must not mean going back and
     forth between views. **(user)**
4. **Nothing moves by itself; everything answers the hand.** This is how a
   stage gets emptier without getting boring. Movement belongs to a change of
   step, a drag, a hover, or the one moment.
5. **Colour is flat, bold and means something.** The four family colours carry
   the picture on a plain ground. No glow, grain, gradient or sky behind them.
   Names lettered on the colours are all one colour. **(user)**
   - Never fill the muscles with colour: painted marble is "very cheap and
     basic". A chosen muscle is marked by the traces in its own surface, drawn
     in ink, not in its family's colour. **(user)**
   - The word through the legs is pastel: a muscle's name is its family's colour
     mixed a fifth into the ground (`.ghost-word` in `css/styles.css`). **(user)**
   - A phone screen takes its colours and type from the desktop's CSS and a
     screenshot of the desktop, never from memory. **(user)**
6. **Words and figure cross.** Large type goes behind, between and across the
   body (Targets' names through the legs, Measure's band). The user loves this,
   and the retro-modern feel it gives. **(user)**
   - Small names run along the shape, as lettering. A plain label sitting in a
     bar is "too basic". **(user)**
7. **Each step earns its own camera.** Choose the angle that shows what the
   shape is doing there, and vary height and distance from step to step. It
   moves between steps, then holds still.
   - On a phone, use a wide lens (about 50°) from close, high or low. A long
     lens makes every angle look alike, and "boring". **(user)**
   - Text or a figure that is "just there" is a fault: it moves with the screen
     or is part of its shape. **(user)**
8. **Estimates say so**, and show their sum (CLAUDE.md).

Where general design advice disagrees, these win: the italic last word of a
title, the small stage label above it and the cream ground are ATLAS's own.

## The skills that go with this one **(user)**

Every design or redesign uses all of them, each at its own point:

| Skill or method | When | What for |
|---|---|---|
| `frontend-design` | Before the first idea | A point of view, and the generic defaults to avoid |
| Awwwards methods (borrowed; not an installed skill) | On every idea, before offering it | One signature moment with quiet around it, and the swap test: if another product could use it unchanged, it isn't ATLAS's |
| `remove-animations` | Once the layout is settled | Every movement names its purpose or goes. List the cuts before making them; motion the user asked for stays |
| `learn-taste` | At the end of a design session | Turns the user's corrections into rules here. Only the user can start it, so remind them to type `/learn-taste` |

## The order that works

1. **Find what is too much.** Read the stage's code and look at it on screen.
   List what each element is for. Two things doing one job: one goes. Nothing
   to do but look nice: it goes. Say what stays, too: what the user already likes
   is where the shape is often hiding (Nutrition's arches were there all along).
2. **Compare with the stage the user loves** (Targets), by feel, not by copying
   its parts.
3. **Name the shape, the gesture and the moment** in one sentence each, then
   the swap test: if another stage could have it unchanged, look again.
4. **Offer it in words first.** Build after a yes, and only what was agreed.
5. **Prototype outside the repo**, as a copy with its own saved data. Stop at
   the first version that answers the question, and let the user judge it.
   Judge every idea first on the case most people will use, which is often
   the fullest (Full Body, sixteen muscles). **(user)** Then test the others.
   For a phone, the verdict that counts is the one on a real phone.
6. **Look at it, don't reason about it.** Screenshot every step, halfway
   through a change, mid-drag, empty and filled, both themes, reduced motion,
   and the extremes (120 and 230 cm, 30 and 250 kg, 14 and 99 years, 2 and 6
   meals), at 1440 × 900, on a wide screen and on a phone.
7. **Land it in small PRs**, each leaving the page whole.

## Check before showing it

| Ask | If not |
|---|---|
| Can you say the stage's shape in one word? | Too many ideas: pick one |
| Is each value written at most twice (shape, field)? | Remove the others |
| Hands off: is everything still? | Remove the loop |
| Hands on: does the shape visibly follow? | The camera may be cancelling the drag: let it follow partway |
| Is the text clear of the body, ring and menu at the extremes? | Move the camera back, not the words |
| Do two steps look alike at a glance? | Change the camera's height or distance, or the side the words are on |
| Does the shape run under a link or a label? | Stop the shape short of it; never put a box behind the words **(user)** |
| Leave the stage halfway through: does anything of it stay on the next one? | Let it go out with the stage |
| Do words appear while something still crosses them? | Let them wait until it has passed |
| On a phone, are the stage buttons and the way on still there? | Hide the stage's own index there |
| Does it work by keyboard, with a screen reader, with reduced motion? | Fix before showing |

## Changing this skill

It is meant to change. When the user decides something about how a stage should
feel, edit the rule it touches, in the same PR as the work: one rule, one
reason, marked **(user)** if it was their call. When a stage is finished, add
its entry to `stages.md`. Delete a rule that stopped being true.
