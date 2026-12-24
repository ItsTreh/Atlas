# How each stage got its design

One entry a stage: the shape, the gesture, the moment, and the decisions that
made it. Add an entry when a stage is finished; correct one when it changes.

## Targets: bars, and words through the body

*The reference: the stage the user loves most.* Put together from
`docs/redesign.md` and the commits, so it records decisions, not every reason.

- **Shape:** the bar. A family is a colour, a muscle is a bar, a week is a
  ladder of blocks, one a set. Maintain is hatched.
- **Gesture:** scroll a page and point at the body. The scroll holds the camera,
  so the figure crosses from side to side as the page goes by.
- **Moment:** the large quiet name behind the figure comes round in front of the
  near leg and stays behind the far one (`js/flow-front.js`).

| Decision | Why |
|---|---|
| Three movements (How it works, Your muscles, Training focus) instead of two side rails | Each part of the information gets the screen in turn |
| A movement became one scrolled page | The figure and the words move together; nothing needs a panel |
| The names stand low, at the shins **(user)** | Higher up the body hides the weave, which is the point |
| One way to weave; the design's other settings were left out | They were for trying it out |
| The programs turn on one reel, and the reel ends at the one chosen **(user)** | The way on stays short once the choice is made |
| A dot of ink marks the chosen program, not a tick or pencil | One quiet sign is enough |
| Pointing at a family or a priority previews it | You see what a choice does before making it |
| Opens on an unmarked figure, even on a return | It reads as a fresh start; the choice comes back on scrolling |
| Empty ground is left empty (on the desktop; a phone differs, rule 3) | It is what makes the bars and the names bold |

## Targets on a phone: bands round the marble

*The user, of Programs and What you have chosen: "absolutely fantastic,
seriously amazing job."* A prototype outside the repo; not in the app yet.
Make it yours, between the two, has its own entry below.

- **Shape:** the marble's own outline, repeated outward in flat bands. A family
  is a band, as wide as its share of the muscles.
- **Gesture:** swipe sideways and the program's name, bands, lettering and body
  all follow the finger; swipe up to go on.
- **Moment:** going on, the muscles' names run off along the outline and each
  band takes its family's name and count ("Legs 5"), under one big sentence.
  Below them the week's sets roll up, large; on the next screen that same number
  is the total.

How it was found: the first version had a full-width bar for each muscle, with
its name inside. The user loved the layout (a huge program name, the colour
behind the marble, a big sentence) and not the bars: sixteen on Full Body were
too many, and the names in them "too basic". The layout stayed; only the form
of the colour changed. Nested arches and a striped sun were sketched too, and
dropped because any app could have them.

| Decision | Why |
|---|---|
| A band a family, not a bar a muscle **(user)** | Full Body, the one most people use, is four shapes instead of sixteen |
| The names are lettered along the bands, climbing the arm from the ground | They belong to the shape; they are not labels in boxes |
| The bands come in from the left edge, climb the body and fall away behind it | Cut off along the bottom they looked odd **(user)**; the words keep the clear ground at the left |
| The week's sets stand large in the empty ground under the bands **(user)** | The space was doing nothing, and the number leads into Training focus |
| A wide lens from close, high or low | With a long lens every program's angle looked alike, and "boring" **(user)** |
| Every name on the bands is light, on gold too **(user)** | Black on the gold alone looked out of place |
| A band's width is part equal, part by count | The smallest family can still be read; the count is written |
| Black for the big words, colour only for the families | The name, the colour and the marble are the three large things |
| Full Body opens first | It is the one most people take |

Found on the way:

- The raw outline hooked in at the hand and turned lumpy. Below an arm it now
  falls straight to the ground, and it is smoothed.
- The outline is worked out again each time the body moves. In the app it may
  belong on the graphics card.
- The summary's bands were wrong for every program but Full Body, and nobody
  saw it, because every check used Full Body. Judge the idea on the fullest
  case; test the others too.

Open: the lettering is small on Full Body (about 16 px) and is read sideways.

## Make it yours on a phone: portraits

*The user, after trying it on a phone: "Yes it works, its fine like this."* A
prototype outside the repo; not in the app yet.

- **Shape:** the marble, so close that it fills the screen, one muscle at a time.
- **Gesture:** swipe sideways to walk round the body; touch to take the muscle
  in view out or bring it back.
- **Moment:** its lines slide off the stone as the colour leaves its name, and
  only the name's outline is left.

It took five versions. The stripes carried on from Programs were "pretty much
the same as before". Muscles filled with colour were "very cheap and basic". A
close-up on every touch needed a strip of options to get out of. The marble in
your hands, a small standing body to turn, was approved on a computer and then
disliked on a phone: "boring how its just there", and not clear that it could be
touched or skipped. Paper cut-outs of the muscles hanging round the body were
"too much" in words, before being built.

| Decision | Why |
|---|---|
| It stays a step of its own, though most will skip it **(user)** | The desktop has it, and an optional step still needs its charm |
| One muscle fills the screen | What a touch will change is never in doubt |
| The camera goes on from muscle to muscle and never pulls back | Changing several is not back and forth **(user)** |
| The name is solid when in, an outline when out | It is the largest thing on the screen, so the state is too |
| "Full Body, ready as it is. Swipe up to go on." | Skipping is said in words, and a touch on the words does it |
| Undo is in the sentence: "without chest. *Bring it back*" | It says what changed and puts it right in one place |
| The number of lines stays fixed as the camera nears | They belong to the stone; otherwise they slide |

Given up for it: turning the body freely, and holding a muscle to look closer.
On the back, a muscle that is out has no lines to show where it is.

## Training focus on a phone: one mass of colour

*The user, on a phone: "i really think the mechanic is fun and it feels good".*
A prototype outside the repo; not in the app yet.

- **Shape:** one flat mass of the family's colour down the edge, a swell for
  each muscle, as deep as its weekly sets.
- **Gesture:** pull a swell out for Focus, press it in for Maintain.
- **Moment:** the marble leaves, and the stripe nearest to it stays and becomes
  the first swells. The summary's number stays too, and is now the total.
- **Ending:** the view draws back until the whole week's colour fits down the
  edge, and a wave parts it into bars, one a set, as the total climbs to the top.
  The user asked for the desktop's bars "not exactly, your own version, but same
  feel", and "liked the last summary a lot".

| Decision | Why |
|---|---|
| No marble here **(user)** | The bar is the thing to look at, and it has to be good enough alone |
| Not rings **(user)** | Rings belong to Measure |
| No blocks, lines, or names in bars while setting a level **(user)** | It has to be as much its own as Programs |
| The bars at the end are cut from that same colour | They are the swells, counted, not a chart that replaces them |
| A muscle's bars are nearly even in length | Following the swells exactly, they looked like thorns |
| The name grows and gets heavier with the level | The level is seen before it is read |
| It sleeps when nothing moves | It cost a frame's work for nothing |

## Measure: one ring

*The user: "I really love how Measure turned out."* The version before had a
plinth, four rings, a sky, a sweep of light, a thread and the same figure in
three places. The user liked it but called it "too much".

- **Shape:** one thick flat band round the body. It sits where the fact is
  measured, and each fact given stays on it as a stripe in its colour.
- **Gesture:** take hold of the ring. Lift it (height), pull it wider (weight),
  turn it (years, sex), spin it (at rest).
- **Moment:** at rest the stripes unroll into the resting burn, each an arc as
  long as what it adds, while the total counts up; what takes away is hatched
  back, as Maintain is on Targets.

| Decision | Why |
|---|---|
| Four rings became one that travels | One object to follow; the change of step is the movement |
| Sky, plinth, rod, rule, sweep, thread and orbit removed | None said anything the band or the words did not |
| A fact not given is an outline; giving it runs the colour round | Empty and filled differ at a glance, and giving one feels like something |
| Years are blocks, one a year | The same block as a set on Targets |
| The band leans to the pointer and swings when moved | The life that replaced the constant motion |

| Without a weight, at rest asks for it instead of showing a number | The user: no personal figure made from the marble's weight |
| The number comes with a range | The user: one exact number looked more certain than it is |
| No comparison with a lamp | The user didn't understand it |

The cameras: **low, close, high, level, wide.**

| Step | Camera | What it shows |
|---|---|---|
| Height | By the feet, looking up, a wider lens | The body towers; the ring is overhead |
| Weight | Close, at the waist | The ring is big and heavy. The camera backs away as the ring grows, so it never reaches the words |
| Years | High, looking down, the band laid out flat | The years read as a dial round the feet |
| Sex | Dead level | The stripes become flat bars across the body |
| At rest | Pulled back | The whole ring at last, as it unrolls |

Found on the way:

- A camera that follows a drag completely cancels it: lifting the ring moved
  nothing on screen. While held it follows partway, and settles on release.
- The small extra swing of the figure went once the cameras moved more. One
  movement for each change.
- The first prototype's cameras were all at much the same height and distance.
  The steps looked alike until they were not.

Open: the four colours are the muscle families on Targets (gold is Push) but
the facts here (gold is height).

## Nutrition: a rainbow

*The user: "This is perfect, seriously im amazed, its all ive been looking for."* The version
before was a marble hall: a chequered floor, gilt arches, a meridian, a haze.
Its path through the day was right; the feel wasn't, and it was "too much".

- **Shape:** one thick flat rainbow round the body, a band a meal. The more
  calories, the thicker the band.
- **Gesture:** pull the rainbow wider or in (calories); slide an arch along
  the hours (when you eat).
- **Moment:** a meal's band comes round you and fills the screen, its name
  lettered along it. What still stands round the figure is what is left to
  eat. At the end they all come home as the total counts up.

How it was found: the path was what the user liked, so the path stayed and the
building went. An arch was already there, drawn as stonework. Taken flat, thick
and coloured it stopped being scenery and became the data.

| Decision | Why |
|---|---|
| Floor, stonework, gilt, sun and haze removed | None of them changed with the numbers |
| The figure came back; the hall had hidden it | The body is what the stages share, and it gives the bands something to stand round |
| The crowded first screen became two steps, goal and meals | One question at a time |
| The sum waits behind "How it's worked out" | It has to be there, not in the way |
| A sentence holds the meals, hours and diet, and its words open the choices | It reads as an answer, not a form |
| Colours follow the time of day; snacks are rose | A day is read by its hours |
| Every name on the bands is the same colour **(user)** | Breakfast alone in black looked like a mistake |
| Pointing at a food lights its length of the band | The band is the plate: the detail is shown on the same shape |
| The words change sides from meal to meal | Three like steps in a row don't look alike |
| The light changing through the day was left out | The Week plan had it then; it has gone from there too |

The cameras: **square on, from the side, inside, from the floor.**

| Step | Camera | What it shows |
|---|---|---|
| The goal | Square on, and still | The rainbow is seen to grow; a camera that followed would hide it |
| The meals | Far to the side, a long lens | The bands open like a telescope, one behind the other along the hours |
| A meal | Inside its band | The band is bigger than the screen |
| The day | Low, by the floor | The whole day stands over you |

Found on the way:

- Seen from an angle, a band round the viewer looked lopsided. It turns to
  face you.
- The words came in while a band was still crossing them. They wait until it
  has passed.
- The band round you ran into the footer's links. A box of the ground behind
  each link looked cheap **(user)**. Then every band stopped at one floor line,
  above them, which looked like a white strip **(user)**. Now the band is as
  wide as the screen, and its legs leave outside the links.
- Bands side by side in one plane hid each other's edges and names: all the
  sides are drawn first, then all the faces.
- A very light, a very heavy and a six-meal day each broke a camera that
  looked right for an ordinary one. The tests now try them all.
- On a pale band a pale name is lost: where the colour fades, the letters
  change.

Open: gold, green, blue and rose are the muscle families on Targets, facts on
Measure and times of day here. White on the gold band is the faintest of the
four names; the hour and calories are always in the reading too.

### Its first step: footprints

*The user: "It looks awesome, honestly. I really love the look. And the angle
you chose is really, really nice."* How much you move, asked before the goal.

- **Shape:** one walk behind the figure, pressed into soft ground, a print
  every five minutes.
- **Gesture:** pick an answer, or point at one to see what it comes to.
- **Moment:** the new prints press in one after another while the camera
  draws back. The path gets longer, then more worn.

| Turned down | What the user said |
|---|---|
| Black and grey arches over the figure | "Weird": the arches are the day's, so they can't be this too **(user)** |
| Flat coloured footprints | "Like a child drawing". Real depth and light made them work, with the sculpture's own foot |
| A trail, then a symbol, then feet everywhere | Four pictures, not one. Now it is one path, and more of it **(user)** |
| Colours of the time of day | "You don't need to use all the colors": the first colour is the rainbow's **(user)** |
| The words in one column on the left | All about one size, so no order to read them in. The poster layout came from this **(user)** |

Found on the way: seen from low down the prints were slits; a camera about 40°
up shows the toes. In the dark theme shade alone vanished, so the light there
is lower and stronger.

## The Week plan: one pressed line

*The user: "You have no idea how happy I am with this result."* The version
before had a ring of hours for each day, a sky, a sun and the hour's colour on
the marble. The idea was liked; it was "out of place a bit", tedious to fill in
day by day, and hard to learn.

- **Shape:** one thin line across the screen, a day from six to midnight. Busy
  hours are pressed down into it.
- **Gesture:** press the line down. Point at a day's name to see that day; run
  along the names to give them the same hours.
- **Moment:** built, the line's ground parts in seven and rises into the week's
  arcs; opened, a day becomes stripes as thick as their sets, running into the
  muscles they train.

How it was found: backwards. The seven small arcs were loved from the start and
the session's stripes as soon as they were seen ("astonishing"), so those two
screens were finished first and the hours were drawn to lead into them. Four
ideas were turned down on the way:

| Turned down | What the user said |
|---|---|
| A map that folds | "It has no real reason to be that way"; blocky, and the figure "just there" |
| Days as side-by-side lanes | A calendar; "more like Nutrition 2.0" |
| Days as stripes that squeeze | The squeezing was interesting, but it "takes away the uniqueness of the session page" |
| The hours as a sentence, "Busy nine to five" | "Limiting or tedious" for anyone whose hours are scattered |

The squeezing is what survived: it became pressing a line.

| Decision | Why |
|---|---|
| One day on one line; the others are only their names **(user)** | Seven small copies "look like the top of an eggshell", and editing them was two clicks away |
| Pointing at a name shows the day, moving up to the line keeps it | Nothing to select first |
| It starts with Monday alone; *Same every weekday* is one press | Filling five days unasked was "annoying" **(user)** |
| The wire thickens and gives under the pointer | A black marker over it did not move like the line **(user)** |
| The hours stand on the line, the pressed ones darker | At the foot they were taken for the days **(user)** |
| The day's name is the big word under the line, in its session's colour | The current day needs "more focus, more style" **(user)** |
| The terms are one sentence at the top right; the days small at the foot | Together at the foot they were clustered **(user)** |
| The session's clock is large, with the hour written inside | In a corner it was "too small and awkward" **(user)** |
| A day in the week comes forward when pointed at | Which day you are on has to be plain **(user)** |
| No figure on the hours or the week | It only stands where the stripes need a body |
| Two muscles of a family are two shades of its colour | The stripes stay four colours, and still tell the muscles apart |

Found on the way:

- Two separate times read as a sentence ("six to eight, nine to eleven"); from
  three on it gets long, and the user still found it fun.
- The canvas lives in the figure's stage, which on a phone is only a strip:
  the line was missing there until its stage was let out to the whole screen.

Open: the phone only shows the plate scaled down. Gold lettering on the cream
ground is faint. Not tried with a screen reader.
