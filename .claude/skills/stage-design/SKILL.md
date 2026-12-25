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
   - The phone has every step the desktop has, in the same order. Dropping or
     moving one is the user's call, never ours: it is the same app. **(user)**
   - The one step moved so far: on a phone, how many days you train is always asked
     before the busy hours. The desktop keeps both on one page. **(user)** You decide
     how much to train, then fit it in (*the reason is inferred*).
   - A desktop part moved to the phone keeps its meaning and its feel, and
     always gets a new form, made from what is already on the phone screen:
     "not exactly, your own version, but same feel". Never the desktop's
     version made smaller, which looks basic. **(user)**
   - The marble may leave a screen whose own shape needs all the attention, as
     on Training focus on a phone. It is the exception, not the habit. **(user)**
2. **One shape a stage, and the shape is the data.** Targets: bars.
   Week plan: a line. Measure: a
   ring. Nutrition: a rainbow. If it would look the same with other numbers, it is decoration.
   - Many things need few shapes: one a family, four at most. A stripe for
     each of sixteen muscles looked weird. **(user)**
   - A shape the user loved on one screen is not the next screen's too. The
     bands carried on into Make it yours "felt pretty much the same as
     before". **(user)**
   - A stage's main shape is never another stage's, later ones included: the
     ring is Measure's, the rainbow is Nutrition's. Rings for Training focus were
     turned down "because we already have that in the later measure stage". **(user)**
   - The best shape comes from the marble itself. Bands that follow its
     outline, and change as it turns, could not be in another app.
3. **Say each thing once.** One question, one large figure, one line on what it
   does. A value shown on the shape and in the field is enough.
   - Where the user has to act, the screen says what to do in plain words, and
     the thing to act on is the largest thing there. **(user)**
   - Never a box or strip of text options under the figure: it "looks cheap"
     and "kills the fluid and dynamic feel of the stage". **(user)**
   - The way on is never a small "Continue with …" line in a corner, in any
     wording: it doesn't match the style. **(user)** The one exception: a stage's
     last screen names the next stage, with its numeral and at reading size
     ("II Measure *is next.*"). **(user)**
   - The phone's header is one thing, top left: ATLAS on the way in, then the
     stage ("I *Targets*"). Never one at each end, which "feels odd": two small
     labels pull apart. **(user)**
   - On a phone, an empty area takes the screen's own main figure, large (the
     week's sets under the bands). Never extra text to fill it. On the desktop,
     empty ground stays empty. **(user)**
   - Doing the same thing several times over must not mean going back and
     forth between views. **(user)**
   - On a phone, a sideways choice always shows the next one, pale and cut off by
     the screen's edge, with "Swipe across" beside it until it has been done once.
     Never only marks at the top: "it's not clear and you might skip it". **(user)**
   - A shape that is dragged says so in one small line on it or beside it, gone after
     the first drag. Never a box, a button or a loop: the action has to be clear,
     without ruining "the cleanness of the page". **(user)**
   - On a phone, a question that needs explaining always has a screen to itself: with
     "a lot of text, I think it should have its own focus". **(user)** Two questions on
     a small screen compete (*the reason is inferred*).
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
   - On a phone, a change of screen carries something over: one thing stays and
     becomes part of the next screen (the total climbs to the top, the colour
     parts into bars). It reads as one piece, not as slides. **(user)**
   - A swipe goes straight into the next screen. Never a small jump first to
     confirm it, which reads as "just having a delay". **(user)**
   - When a value can be changed, its name or level changes in size and weight
     with it, not only its number: the change is felt before it is read. A name
     and a small level under it alone was "not much going on". **(user)**
5. **Colour is flat, bold and means something.** The four family colours carry
   the picture on a plain ground. No glow, grain, gradient or sky behind them.
   Names lettered on the colours are all one colour. **(user)**
   - On a phone that colour is always the light `#f9f5ee`, on gold too, never
     black. **(user)** On gold it is about 2.8 to 1, so keep those letters large and
     a little heavier (600). The desktop letters its bands in the ground's colour,
     which is dark in the dark theme; the phone has no dark theme yet.
   - On a phone, a colour shape never just stops in mid-screen, which "feels a
     bit odd". It leaves by an edge of the screen or falls away behind the body.
     On the desktop too, a band round you runs off the foot of the screen: cut
     off above the footer it read as "a white rectangle" across the bottom.
     Bands round the figure stand on its floor. **(user)**
   - No index of steps in the footer of Measure or Nutrition: it takes away
     "the cinematics". Only the way on and back stand there. **(user)**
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
   - A name never sits inside a bar, block or square: that is "too basic". It
     runs along the shape as lettering, or stands beside it on the ground. **(user)**
   - On a phone, prefer to start a title about a tenth of the way down the screen
     (`10.5vh` under the safe area), not tight under the header. **(user)**
   - A phone screen that is mostly a list, such as a recipe, is centred, and its type
     is as large as the room allows. Never a small column at the left beside empty
     space, which looks "too clustered". The desktop still starts at the left
     margin. **(user)**
   - Lay a desktop step out like a poster: one line far larger than the rest,
     the others in the empty corners around the figure. This is what the user
     means by "move things around". Everything in one left column at about the
     same size has "no hierarchy". **(user)**
7. **Each step earns its own camera.** Choose the angle that shows what the
   shape is doing there, and vary height and distance from step to step. It
   moves between steps, then holds still.
   - The figure has to do something on a step, or it leaves. "It's just
     there" is a reason to take it out. **(user)**
   - Only Measure resizes the figure. On any other step it is one size for
     everyone, whatever their body or calories; what grows is the shape round
     it. Nutrition's goal and day steps used to zoom in on a small day. **(user)**
   - Its light stays plain and steady: coloured light on the figure "looks
     off" when the ground does not change with it. **(user)**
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
   its parts. When one screen is loved and the next one isn't, work backwards
   from the loved one: the Week plan's hours were drawn last, out of its week.
   **(user)**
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
| Does the shape run under a link or a label? | On the desktop, stop the shape short of it; on a phone, lead it round or behind the body (rule 5). Never put a box behind the words **(user)** |
| Leave the stage halfway through: does anything of it stay on the next one? | Let it go out with the stage |
| Does small information have a column or a corner to itself? | Set it beside what it is about **(user)** |
| On a wide screen, do the words at the left still start under ATLAS? | A centred layout leaves the left unused and pushes everything right: start on the page's margin **(user)** |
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
