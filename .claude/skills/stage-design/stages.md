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
| Empty ground is left empty | It is what makes the bars and the names bold |

## Measure: one ring

*The user: "I really love how Measure turned out."* The version before had a
plinth, four rings, a sky, a sweep of light, a thread and the same figure in
three places. The user liked it but called it "too much".

- **Shape:** one thick flat band round the body. It sits where the fact is
  measured, and each fact given stays on it as a stripe in its colour.
- **Gesture:** take hold of the ring. Lift it (height), pull it wider (weight),
  turn it (years, physiology), spin it (at rest).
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

The cameras: **low, close, high, level, wide.**

| Step | Camera | What it shows |
|---|---|---|
| Height | By the feet, looking up, a wider lens | The body towers; the ring is overhead |
| Weight | Close, at the waist | The ring is big and heavy. The camera backs away as the ring grows, so it never reaches the words |
| Years | High, looking down, the band laid out flat | The years read as a dial round the feet |
| Physiology | Dead level | The stripes become flat bars across the body |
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
  each link looked cheap **(user)**; now every band stops at one floor line,
  above them.
- Bands side by side in one plane hid each other's edges and names: all the
  sides are drawn first, then all the faces.
- A very light, a very heavy and a six-meal day each broke a camera that
  looked right for an ordinary one. The tests now try them all.
- On a pale band a pale name is lost: where the colour fades, the letters
  change.

Open: gold, green, blue and rose are the muscle families on Targets, facts on
Measure and times of day here. White on the gold band is the faintest of the
four names; the hour and calories are always in the reading too.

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
