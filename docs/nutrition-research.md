# Nutrition: what the research supports

Researched on 2026-12-22, with a search for evidence against each main claim and a check of older papers against newer ones. It covers the maths only: how much a person burns, how much to eat for a goal, how much protein, and how to divide it over the day. Meals and diets are in [meals-research.md](meals-research.md); budget comes after that. Checked again on 2026-12-23, before release: section 10 says what that changed.

**The maths is in the app** (`js/nutrition.js`), as the user approved it on 2026-12-22. Section 9 lists what was decided and what is still open.

How sure we can be:

- **Strong**: a review or several large studies agree
- **Some**: a few studies, or studies that partly disagree
- **Official**: a health body's guidance
- **None found**: we searched and found no study
- **Our arithmetic**: worked out from published equations, not measured
- **Our choice**: ATLAS decides it; no study did

This was a targeted search, not a systematic review. Many papers were read only as abstracts; the source list says which.

## The answer in short

| Nutrition before | What research supports | How sure |
|---|---|---|
| Burn = weight × 26 to 36 | Too low for young and light people, by about 500 to 700 kcal. Use the official 2023 equations, which take all four facts from Measure. | Strong |
| Training adds 3 to 5 kcal per kg an hour | About 3, for every muscle. | Some |
| Fat loss: 15 to 20% less, smaller the more you train | 20% less, at most 500 kcal a day. Training should not change it. | Some; the link to training: none found |
| Muscle gain: 5 to 12% more, bigger the more muscles you train | A small, fixed surplus. More food mostly adds fat. | Some; the link to muscles: none found |
| Protein rises with training hours, up to 2.7 g per kg | One number per goal, 1.4 to 1.9. No link to hours found. | Some |
| Protein × full body weight | Overshoots for heavy people. | Some |
| Never under 1,200 kcal, for anyone | Too low as one rule for everyone. | Official |
| Meals split 30/40/30 and so on | A habit, not a finding. The day's total is what counts. | Some |
| Same targets at 16, 40 and 75 | Under 18, only a small cut, and only when overweight for the age. Go gently from 65. | Official; the sizes are our choice |

## 1. What each stage hands on

| From | What it gives Nutrition | How Nutrition should use it |
|---|---|---|
| Targets | Muscles, weekly sets, sessions and their length | Once only: the hours of training, as energy burned. Not in the goal or the protein. |
| Measure | Height, weight, age, sex | All four, in the burn. Weight and height in the protein. Age and height also decide whether a cut is offered. |
| Measure's burn at rest | Calories at rest | Only as the lowest anyone is told to eat. The burn itself comes from the same four facts directly. |

And onward, to the Week plan: the meal times, none later than an hour before bed, and only once Nutrition has been answered (`stages-research.md`). **Eating less should not change the sets.** In a cut, strength gains were not clearly affected [9], and trained men on 5 or 3 sets an exercise kept the same lean mass. [10]

## 2. How much a person burns

**Use the US and Canadian equations of 2023.** [1] [2] They were fitted to the measured burn of more than 2,300 adults. A = age, H = cm, W = kg:

| 19 and over | Men | Women |
|---|---|---|
| Inactive | 753.07 − 10.83A + 6.50H + 14.10W | 584.90 − 7.01A + 5.72H + 11.71W |
| Low active | 581.47 − 10.83A + 8.30H + 14.94W | 575.77 − 7.01A + 6.60H + 12.14W |
| Active | 1,004.82 − 10.83A + 6.52H + 15.91W | 710.25 − 7.01A + 6.54H + 12.34W |
| Very active | −517.88 − 10.83A + 15.61H + 19.11W | 511.83 − 7.01A + 9.07H + 12.56W |

| 14 to 18 (add 20 for growth) | Boys | Girls |
|---|---|---|
| Inactive | −447.51 + 3.68A + 13.01H + 13.15W | 55.59 − 22.25A + 8.43H + 17.07W |
| Low active | 19.12 + 3.68A + 8.62H + 20.28W | −297.54 − 22.25A + 12.77H + 14.73W |
| Active | −388.19 + 3.68A + 12.66H + 20.46W | −189.55 − 22.25A + 11.74H + 18.34W |
| Very active | −671.75 + 3.68A + 15.38H + 23.25W | −709.59 − 22.25A + 18.22H + 14.25W |

- **How far off it can be:** the guideline gives a typical error of 342 kcal for men, 241 for women, 258 for boys and 221 for girls, when the activity level is right. About 2 in 3 people fall inside that. [1]
- **Very light and very heavy bodies are in it.** The equations were fitted to everyone measured, and leaving out a BMI under 18.5 or over 40 did not change how well they did. [1] So the page shows the estimate as worked out, with no upper or lower limit. How far off it is at the far ends (250 kg) was not reported in what we read; expect more than the figures above.
- **A second check agrees.** An equation from 6,497 people that never asks about activity lands near the new figures and far from the old ones for the young. [3]
- **Against it:** in 55 women, a plain weight × 35 (normal weight) or × 30 (heavier) agreed reasonably with measured burn. [4] The old 26 for a seated person is still well below that. In 41 older adults the 2023 equations were right on average but often wrong for one person. [5]
- **We found no test** of these equations against burn at rest × activity in general adults. Choosing them is our judgement: they were built from the total we want.
- **Training goes on top, once.** The official levels include exercise, so the page must ask about life *outside* training. Whether base plus sessions beats picking a level that includes them: none found.
- **Lifting costs about 3 kcal per kg an hour** above rest, breaks included. Measured sessions gave 2.6 to 3.5 [6] and 2.7 [7]. Big muscles do cost more, but no session data gives a rate per muscle. The after-burn is small, about 30 to 50 kcal. [8]
- **Does the body save it back elsewhere?** Researchers disagree, and the newest work leans towards no, so subtract nothing.
  - **For adding it up:** in 12 adults measured with doubly labelled water, about 250 kcal more activity a day raised the day's burn by 272, and resting burn did not fall. [43] A 2026 review argues for the same adding-up method. [44] Runners and walkers agree. [33]
  - **Against:** 16 people with overweight on 12 weeks of walking burned less at rest afterwards. [45] A review of aerobic training agrees with them. [32]
- **Other sport is asked in hours a week**, any kind, and added the same way. The 2024 Compendium [40] gives volleyball 3 to 6 times the energy of rest (8 on sand), and most other sports 5 to 9. That is about 2 to 8 kcal per kg an hour above rest. For 75 kg, four hours a week add about 170 kcal a day.
  - **The method is a standard one.** The international activity questionnaire [41], and the WHO's, count hours times one fixed number: 4 times rest for moderate activity and 8 for vigorous. Above rest that is 3 and 7.
  - **The single rate of 4 is our choice**, between those two. Hours of sport hold breaks: 626 German teenagers of 15 to 17 wore sensors during sport, and were at least moderately active for about 20% of volleyball, 45 to 50% of football, basketball and tennis, and 74% of jogging. The authors warn that laboratory rates times reported hours come out too high. [42] With those shares, volleyball comes to about 2, football, basketball and tennis to about 4, and jogging to about 6 (our arithmetic, from teenagers).
  - **Steady running and hard cycling come out too low**, by up to half. The sum says so on the page. For four hours a week at 75 kg that is about 90 to 170 kcal a day, inside the estimate's usual error.
  - No study was found that tests this one rate against measured burn.
- **People judge their own activity badly.** Those who said "light" and "moderate" did not differ when measured. [11] The guideline says no reliable tool exists. [1] A level is worth about 200 kcal for a young man, more than four hours of lifting. So the question is in plain sight, as Nutrition's first step, with minutes in it.

**Our choices:** a missing weight, height or age uses the marble's and says so; "Not said" takes the midpoint; an unanswered activity counts as low active; a higher level never gives a lower number (the raw equations do that for some short, light men).

## 3. How much to eat for the goal

**Fat loss: 20% less, at most 500 kcal a day.** In practice that is 500 for most men and 20% for most women.
- In a review of lifting trials, cuts held back lean mass, and about 500 kcal a day was where gains stopped. It advises staying under that to keep muscle. [9] Many of those people were older and untrained.
- Athletes eating 19% less gained lean mass; those eating 30% less did not. [12]
- **Training is what protects muscle in a cut.** In 34 trials of people with overweight, exercise prevented nearly half of the lean mass lost (0.9 kg). [46]
- **Against:** some trials found speed made no difference. The best size for people with more body fat is less clear.
- **"The more you train, the smaller the cut": none found.** Training already raises the burn, so the food rises with it.

**Muscle gain: 10% more.**
- In 17 lifters, 15% more food added more fat than 0 or 5%, without clearly more muscle, though bench press rose more. [13] In 39 athletes, about 600 kcal extra added far more fat with no clear gain in lean mass. [14]
- In 20 trained men, eight weeks at about 485 kcal more a day gave no clear extra muscle or strength. The authors ask for larger trials. [47]
- 5% is as defensible as 10%. We chose 10 because the burn is easily overestimated, and a surplus that small can vanish.
- **"The more muscles, the bigger the surplus": none found.**

**Maintenance and general fitness** had the same calories, and only a little protein apart. They are now one goal, Maintenance.

**Muscle and fat can change at once**, most easily for beginners and people with more fat. "Slowly here" is fair but leaves that out.

**The lowest target.** The US guideline gives 1,200 to 1,500 for women and 1,500 to 1,800 for men; we read that second-hand. [15] The app's rule: never below the burn at rest plus training, nor below 1,200 for women and 1,500 for everyone else. We found no study showing harm exactly at that line, and a UK government summary, about emergencies of a week, found only limited evidence for any minimum [48]; it is a careful choice. With the new burn it is rarely reached: under 1% of 215,712 bodies tried.

**Checking it on the scale.** "Two or three weeks" is too short. Early loss is partly water, and more than four weeks of daily weights were needed to pin intake down well. [16] Say about four weeks, comparing weekly averages.

## 4. How much protein

| Goal | g per kg | Usual range | Basis |
|---|---|---|---|
| Fat loss | 1.9 | 1.6–2.4 | In 29 studies of lifters, the average change in muscle was about zero at 1.9. The slope was small and uncertain. [17] |
| Muscle gain | 1.6 | 1.6–2.2 | 49 trials: gains levelled off near 1.6, with a wide margin (1.0–2.2). [18] A review of 74 trials agrees for under-65s. [19] |
| Maintenance | 1.4 | 1.2–2.0 | The US guidelines say 1.2–1.6 [20]; sports guidance says 1.4–2.0. |

The single numbers are our choices inside those ranges.

- **The effect is small.** Over a few months of lifting, extra protein added about 0.3 kg of lean mass in one review [18] and about 0.6 in the other. [19] A 2026 trial in women of 40 to 77 found no difference between 0.8, 1.6 and 2.2. [21]
- **Training hours: none found.** The two nearest trials kept protein fixed and changed the sets, and lean mass did not differ. So the link to hours should go.
- **2.7 is probably a mix-up of units.** The well-known 2.3 to 3.1 is per kg of *lean* mass, not body weight. [22]
- **Heavy people.** Fat needs little protein. Count body weight up to a BMI of 25, then a quarter of what is above it. The method is borrowed from hospitals and our choice; it tracks estimated lean mass within 10% up to a BMI of 45, where full weight overshoots by 35% or more (our arithmetic). Very muscular people come out a little low and can raise it.
- **Age, sex, vegan:** no separate number. Over 65, at least 1.2 is advised with training, which every goal meets. Under 18, at least 1.4, from small studies of young athletes. In two small trials, young vegans who reached the same total gained the same [23], but a 2025 review of 30 trials found slightly less muscle on plant protein, though not on soy ([meals-research.md](meals-research.md), section 2). The main risk is not reaching the total.
- **Safety:** no clear harm in healthy kidneys. With kidney disease, guidance is much lower. [24]

## 5. How to divide the day

- **Number of meals:** no best number for weight, burn or hunger. [34] A 2024 review leans slightly towards fewer, from mostly weak trials ([meals-research.md](meals-research.md), section 6). Keep 2 to 6.
- **Protein per meal:** a big meal is not wasted. [25] Even or uneven made no difference in dieting women over 16 weeks. [26] The best case for even is a trial of 26 young men, where the gain just missed being clear. [27]
- **Early or late:** with the same food, eating most of it early or late gave the same weight. [28]
- **Around training:** no window to hit. A meal one to three hours before may help after a night's fast or in a long session. [35]
- **Training and rest days:** we found no reason to eat differently. Keep one daily number.
- **Carbohydrate and fat:** no targets needed. One line is enough: keep fat at about 20% of calories or more, and eat 25 g of fibre.

**So the shares can stay as they are**, called a habit and not a rule. Equal meals would be just as right, but every band of the rainbow would be the same thickness, for no gain.

## 6. Who it doesn't fit

- **Under 18: the measurements decide, not the age alone** (the user's rule). Fat loss is offered at 14 to 17 when the BMI is in the overweight range for that age and sex, by the international cut-offs [37], read at the middle of each year:

  | Age | Overweight from, boys | girls | Low under, boys | girls |
  |---|---|---|---|---|
  | 14 | 22.95 | 23.60 | 16.69 | 17.16 |
  | 15 | 23.59 | 24.13 | 17.26 | 17.68 |
  | 16 | 24.18 | 24.53 | 17.79 | 18.08 |
  | 17 | 24.73 | 24.85 | 18.28 | 18.38 |

  - **The cut is 10%, and they cannot set a bigger one.** It is never below rest plus training. The 10% is our choice: no study we found tests a size for teenagers using an app alone.
  - **The page says to talk it over with a parent or a doctor.** UK guidance says to avoid a diet on its own, and to fit it to the age and to healthy eating. [38] WHO's first guideline for teenagers with obesity (October 2026) asks for structured programmes, with a parent supervising digital ones. [30] We read WHO's announcement, not the full guideline.
  - **Against it:** Canadian paediatricians discourage restrictive eating at any size. [29] In supervised obesity treatment, reviews found no rise in eating disorders [39], but an app is not supervised.
  - A teenager whose weight is healthy for the age keeps the estimate, maintenance and a gain. That is our reading of the user's rule.
- **Underweight (BMI under 18.5): no cut.** Muscle raises BMI, so a low one is rarely a false alarm. For adults, BMI is never used to suggest losing weight.
- **65 and over: 10% less.** Weight loss also costs muscle and bone. The 10% is our choice. European guidance advises against weight-loss diets for older people who are overweight but not obese. [31]
- **Fat loss needs age and height**, or these checks cannot run.
- **One line for the rest:** pregnancy, breastfeeding, kidney disease, an eating disorder now or before, and medicine for diabetes or weight loss.
- **Calorie targets and eating disorders:** surveys link the two; two trials of tracking apps found no harm [36], but left out teenagers and people at high risk. So no streaks, no red, no scolding, and the stage stays optional.

## 7. Before and after

Full Body, one-hour sessions, from the app's own code (our arithmetic). Calories, then protein.

| Person | Burn before | Burn now | Fat loss before | Fat loss now |
|---|---|---|---|---|
| Man 25, 178 cm, 75 kg, seated, 4 sessions | 2,150 | 2,850 | 1,780 / 180 g | 2,370 / 143 g |
| Woman 24, 165 cm, 58 kg, seated, 3 | 1,600 | 2,100 | 1,330 / 133 g | 1,680 / 110 g |
| Woman 35, 160 cm, 52 kg, light, 5 | 1,650 | 2,150 | 1,390 / 135 g | 1,720 / 99 g |
| Man 40, 180 cm, 95 kg, seated, 3 | 2,650 | 2,950 | 2,200 / 218 g | 2,480 / 161 g |
| Woman 45, 165 cm, 90 kg, seated, 2 | 2,450 | 2,350 | 2,010 / 189 g | 1,880 / 140 g |
| Man 35, 180 cm, 130 kg, seated, 3 | 3,600 | 3,550 | 2,990 / 299 g | 3,050 / 177 g |
| Woman 68, 160 cm, 65 kg, light, 2 | 1,950 | 2,000 | 1,600 / 137 g | 1,800 / 122 g |
| Boy 16, 175 cm, 65 kg, light, 4 | 2,050 | 3,050 | 1,700 / 156 g | not offered: healthy weight |
| Boy 16, 175 cm, 85 kg, light, 4 | — | 3,500 | — | 3,150 / 149 g |

The young man on fat loss was told 1,780, about what he burns lying still (1,743). That was the most important thing to fix.

## 8. What changed on the page

- A new burn. Its range stands under it, once all four facts are given.
- How much you move is Nutrition's first step, asked before the goal. The four levels, reworded to life outside training:
  - Mostly sitting, about half an hour of walking
  - Some walking, about an hour and a half in all
  - On your feet, standing or moving for hours, lifting now and then
  - Hard physical work: digging or carrying most of the day, like a builder
- Under them, the hours of other sport a week, from none to 20 (2026-12-23). The planned workouts are left out of it, as they are counted already.
- Each answer is drawn as footprints, five minutes each. The first two match the walking the guideline gives. The last two are drawn as 5 and 8 hours, which is our own choice; the page gives no number for them.
- Three goals, each with one change and one protein number, no longer moved by the training.
- Fat loss says "not offered", and why, when the measurements speak against it.
- "Weigh in over about four weeks" instead of two or three.
- Own settings from −25% to +15% (now −30 to +20). Our choice.
- The lines from section 6.

## 9. Decided, and still open

Decided by the user on 2026-12-22:

1. The new burn and the rules for each goal (sections 2 to 4).
2. No fat loss when underweight. Under 18 it follows the measurements, never the age alone.
3. Maintenance and general fitness are one goal, at 1.4 g per kg.
4. The calories shown are the real estimate, the same on every screen. They used to stop at 6,000.
5. The activity question is its own step before the goal, shown as footprints.

Still open:

1. **The meal shares** stay as they were; nobody has asked to change them.

## 10. The check before release

Done on 2026-12-23. We looked again for newer studies and for evidence against each number, and checked the cited papers for retractions.

| Checked | Result |
|---|---|
| Adding sport on top of the day | Better supported than before: two 2026 papers for it, one small 2026 study against |
| One rate of 4 for sport | Still our choice, now between two official values and in the middle of measured play |
| Burn equations | No newer test in general adults found; they stay |
| Cut, surplus, protein | New studies agree with the numbers in use |
| Lifting rate | The paper it rests on [6] was corrected in March 2026; that only added a missing reference |
| Same dishes every day | Changed: tuna, oily fish and red meat now keep to a week's limit ([meals-research.md](meals-research.md), section 8) |
| Iron without meat | Changed: the page now says when a day has less than US advice |
| "No study" on repeating meals | Wrong since March 2026, and corrected |

**A larger analysis of 95 protein studies** was reported in the press in 2026. We could not find the paper, so it is not used.

## Sources

"Full" means the full text was opened, at least the parts used here. "Second-hand" means read about in another source.

| # | Source | Read |
|---|---|---|
| 1 | [US National Academies, *Dietary Reference Intakes for Energy*, 2023](https://www.nationalacademies.org/read/26818/chapter/7), chapters 5 and 7 | Full |
| 2 | [Health Canada, energy equations](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html) | Full |
| 3 | [Bajunaid 2025](https://doi.org/10.1038/s43016-024-01089-5), corrected since; not the equation | Full |
| 4 | [Pocket formulas in women 2023](https://doi.org/10.1016/j.nut.2023.112183) | Abstract |
| 5 | [Older adults 2025](https://doi.org/10.1016/j.clnu.2025.06.014) | Abstract |
| 6 | [João 2021](https://doi.org/10.3389/fspor.2021.797604) | Full |
| 7 | [Rustaden 2020](https://doi.org/10.3389/fphys.2020.00570) | Full |
| 8 | [After-burn 2026](https://doi.org/10.1007/s00421-026-06268-9) | Abstract |
| 9 | [Murphy and Koehler 2022](https://doi.org/10.1111/sms.14075) | Abstract |
| 10 | [Roth 2023](https://doi.org/10.1111/sms.14237) | Abstract |
| 11 | [Self-rated activity, Japan 2008](https://doi.org/10.1038/sj.ejcn.1602805) | Abstract |
| 12 | [Garthe 2011](https://doi.org/10.1123/ijsnem.21.2.97) | Abstract |
| 13 | [Helms 2023](https://doi.org/10.1186/s40798-023-00651-y) | Full |
| 14 | [Garthe 2013](https://doi.org/10.1080/17461391.2011.643923) | Abstract |
| 15 | US obesity guideline 2013 (AHA/ACC/TOS) | Second-hand |
| 16 | [Hall and Chow 2011](https://doi.org/10.3945/ajcn.111.014399), partly simulated | Abstract |
| 17 | [Refalo 2025](https://doi.org/10.1519/SSC.0000000000000888) | Full |
| 18 | [Morton 2018](https://doi.org/10.1136/bjsports-2017-097608) | Full |
| 19 | [Nunes 2022](https://doi.org/10.1002/jcsm.12922) | Full |
| 20 | US Dietary Guidelines 2025–2030 | Full |
| 21 | [Women 40 to 77, 2026](https://doi.org/10.1080/15502783.2026.2720742) | Full |
| 22 | [Helms 2014](https://doi.org/10.1123/ijsnem.2013-0054) | Abstract |
| 23 | [Hevia-Larraín 2021](https://doi.org/10.1007/s40279-021-01434-9) and [Monteyne 2023](https://doi.org/10.1016/j.tjnut.2023.02.023), young vegans; the maker of the plant protein paid for the second | Abstract |
| 24 | KDIGO kidney guideline 2024 | Full |
| 25 | [Trommelen 2023](https://doi.org/10.1016/j.xcrm.2023.101324) | Full |
| 26 | [Protein pattern in dieting women 2024](https://doi.org/10.1016/j.tjnut.2024.02.009) | Abstract |
| 27 | [Yasuda 2020](https://doi.org/10.1093/jn/nxaa101) | Full |
| 28 | [Eating early or late 2024](https://doi.org/10.7326/m23-3132) | Abstract |
| 29 | [Canadian Paediatric Society, October 2025](https://cps.ca/en/documents/position/dieting-in-adolescence) | Full |
| 30 | [WHO on child and adolescent obesity, October 2026](https://www.paho.org/en/news/8-10-2026-who-issues-first-global-guidelines-child-and-adolescent-obesity) | Announcement only |
| 31 | [ESPEN guideline for older adults 2022](https://doi.org/10.1016/j.clnu.2022.01.024) | Full, translated |
| 32 | [For: aerobic training review 2026](https://doi.org/10.1016/j.cub.2026.01.025) | Abstract |
| 33 | [Against: runners and walkers 2025](https://doi.org/10.1073/pnas.2519626122) | Part |
| 34 | [Meal count, 16 trials, 2023](https://doi.org/10.1186/s12966-023-01532-z) | Abstract |
| 35 | [Food before lifting 2022](https://doi.org/10.1007/s40279-022-01716-w) | Abstract |
| 36 | [Tracking app trial, 200 women, 2021](https://doi.org/10.1016/j.jand.2021.06.311); the second trial had 250 people | Abstract |
| 37 | [Cole and Lobstein 2012](https://doi.org/10.1111/j.2047-6310.2012.00064.x), international BMI cut-offs; the table as [UZ Leuven publishes it](https://www.uzleuven.be/nl/media/9b1492cc-b43f-4272-8cfd-167c12242d24/IOTF%20BMI.pdf) | Table only |
| 38 | [NICE NG246, overweight and obesity](https://www.nice.org.uk/guidance/ng246), 1.14 and 1.16 | Those parts |
| 39 | [Obesity treatment and eating disorders in teenagers, 2026](https://doi.org/10.1111/ijpo.70074) | Abstract |
| 40 | [Compendium of Physical Activities 2024](https://pacompendium.com/sports/), the table for sports; adults of 19 to 59 | Table |
| 41 | [IPAQ scoring guide 2005](https://biobank.ctsu.ox.ac.uk/ukb/ukb/docs/ipaq_analysis.pdf); the WHO's GPAQ uses the same two values | Full; the WHO's second-hand |
| 42 | [Sport measured with sensors, German teenagers 2015](https://doi.org/10.1371/journal.pone.0135630) | Part |
| 43 | [Resting and activity burn are independent 2026](https://doi.org/10.1113/JP291108) | Abstract |
| 44 | [The case for the factorial model 2026](https://doi.org/10.1016/j.ajcnut.2026.101336) | Abstract |
| 45 | [Adaptation to exercise training 2026](https://doi.org/10.1038/s43856-026-01502-z) | Abstract |
| 46 | [Cutting with and without training 2026](https://doi.org/10.1111/dom.70873) | Abstract |
| 47 | [More carbohydrate and energy in trained men 2026](https://doi.org/10.3390/nu18121961) | Abstract |
| 48 | [UK Health Security Agency, minimum calories](https://assets.publishing.service.gov.uk/media/6932d57b0cf0b7e681ff430b/Minimum-calorie-and-nutritional-requirements-rapid-evidence-summary.pdf) | Part |

On 2026-12-23 every paper with a DOI in this document and in [meals-research.md](meals-research.md) was looked up in PubMed: 80 of 84 are there, and none is marked as retracted except the notice cited for that. Corrections were found for [3], [6] and [18].
