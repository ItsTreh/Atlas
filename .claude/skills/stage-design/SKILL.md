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
   - What one screen is known by stays there. The Week plan's stripes are for
     sessions only. **(user)**
2. **One shape a stage, and the shape is the data.** Targets: bars.
   Week plan: a line. Measure: a
   ring. Nutrition: a rainbow. If it would look the same with other numbers, it is decoration.
3. **Say each thing once.** One question, one large figure, one line on what it
   does. A value shown on the shape and in the field is enough.
4. **Nothing moves by itself; everything answers the hand.** This is how a
   stage gets emptier without getting boring. Movement belongs to a change of
   step, a drag, a hover, or the one moment.
   - What follows the pointer moves as fluidly as the shape it is on. Best is
     the shape itself giving way; a plain marker on top is "too simple".
     **(user)**
   - Pointing is enough to look, and what you look at is what you change. An
     action two clicks away feels off. **(user)**
   - Start with one thing (one day). Never change a group the user did not
     choose; offer the group as one press afterwards. **(user)**
5. **Colour is flat, bold and means something.** The four family colours carry
   the picture on a plain ground. No glow, grain, gradient or sky behind them.
   Names lettered on the colours are all one colour. **(user)**
6. **Words and figure cross.** Large type goes behind, between and across the
   body (Targets' names through the legs, Measure's band). The user loves this,
   and the retro-modern feel it gives. **(user)**
7. **Each step earns its own camera.** Choose the angle that shows what the
   shape is doing there, and vary height and distance from step to step. It
   moves between steps, then holds still.
   - The figure has to do something on a step, or it leaves. "It's just
     there" is a reason to take it out. **(user)**
   - Its light stays plain and steady: coloured light on the figure "looks
     off" when the ground does not change with it. **(user)**
8. **Estimates say so**, and show their sum (CLAUDE.md).

Where general design advice disagrees, these win: the italic last word of a
title, the small stage label above it and the cream ground are ATLAS's own.

## The order that works

1. **Find what is too much.** Read the stage's code and look at it on screen.
   List what each element is for. Two things doing one job: one goes. Nothing
   to do but look nice: it goes. Say what stays, too: what the user already likes
   is where the shape is often hiding (Nutrition's arches were there all along).
2. **Compare with the stage the user loves** (Targets), by feel, not by copying
   its parts. When one screen is loved and the next one isn't, work backwards
   from the loved one: the Week plan's hours were drawn last, out of its week.
   **(user)**
3. **Name the shape, the gesture and the moment** in one sentence each, then
   the swap test: if another stage could have it unchanged, look again.
4. **Offer it in words first.** Build after a yes, and only what was agreed.
5. **Prototype outside the repo**, as a copy with its own saved data. Stop at
   the first version that answers the question, and let the user judge it.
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
| Does small information have a column or a corner to itself? | Set it beside what it is about **(user)** |
| Do the title and the words at the right stand on the menu's edges? | Line them up; in between looks awkward **(user)** |
| Does each number sit on the thing it measures? | Hours written over the days' names were read as part of the days **(user)** |
| Is the current thing the largest, in colour, with the others quiet? | Several rows at the foot, all black, are "overstimulating" **(user)** |
| Is the hint where the eye already is, and gone once used? | Move it there; in a corner it is "just there" **(user)** |
| Does anything look disabled that isn't? | Pale weekends read as "I can't be busy then" **(user)** |
| Would someone new know what to press first? | Watch what they try, and make that work |
| Do words appear while something still crosses them? | Let them wait until it has passed |
| On a phone, are the stage buttons and the way on still there? | Hide the stage's own index there |
| Does it work by keyboard, with a screen reader, with reduced motion? | Fix before showing |

## Changing this skill

It is meant to change. When the user decides something about how a stage should
feel, edit the rule it touches, in the same PR as the work: one rule, one
reason, marked **(user)** if it was their call. When a stage is finished, add
its entry to `stages.md`. Delete a rule that stopped being true.
