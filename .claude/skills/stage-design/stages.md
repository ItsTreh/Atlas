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

## Nutrition and the Week plan

Not redesigned this way yet. Ideas for Nutrition are in
`docs/nutrition-ideas.md`.
