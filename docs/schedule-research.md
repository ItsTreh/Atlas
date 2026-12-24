# The week plan: what the research supports

Researched on 2026-12-23. It covers the calendar only: which days to train, how long each muscle needs, rest days, busy days and the time of day. Exercises are left out on purpose.

Section 9 is what it changed in the app. Sections 1 and 8 describe the calendar as it was before.

How sure we can be:

- **Strong**: a review or several studies agree
- **Some**: a few studies, or studies that partly disagree
- **Official**: a health body's guidance, or experts' agreed advice
- **None found**: we searched and found no study
- **Our test**: worked out by running the app's own code
- **Our arithmetic**: plain sums
- **Our choice**: ATLAS would decide it; no study did

This was a targeted search, not a systematic review. Many papers were read only as abstracts; the source list says which. For each main claim we also looked for evidence against it.

## The answer in short

| Question | Answer | How sure |
|---|---|---|
| Is training 7 days a week needed? | No. With the same weekly sets, 6 days grew no more than 3. | Some |
| Is a rest day proven? | No trial compares 7 days with 6 and a rest day. Experts advise at least one a week. It is a careful rule, not a finding. | Official |
| How long does a muscle need? | About 1 to 3 days. It depends more on how hard and how much than on which muscle. | Some |
| Do upper-body muscles recover in a day? | After a moderate session, often. After a hard one, no: the chest was still weaker 3 days later. | Some, disputed |
| Can small muscles be trained every day? | Not by default. Biceps were weaker a day later, and sore for three. | Some |
| Is training the same muscles two days running harmful? | Not in the small trials we found. A gap helps the next session go better; it doesn't clearly build more muscle. | Some |
| Which muscles can share a day? | Any. We found no pairing that wins. | None found |
| Which can follow each other? | Those that share little work, such as upper body then legs. | Our reading |
| Does a busy day make training worse? | Tiredness from thinking can cost some repetitions. No study measured a real long workday against a day off. | Some, disputed |
| What time of day is best? | None. The time that suits the person. | Strong for strength, some for size |
| How late is too late? | Ending within an hour of bed may hurt sleep. Earlier is safer after a hard session. | Some, disputed |

## 1. How the calendar worked before this research

1. **Days:** the user picks 1 to 7 training days, 4 to start with. One session a day.
2. **Recovery:** each muscle has a fixed gap. Eight need a day between sessions: chest, shoulders, upper back, lats, quads, hamstrings, glutes and lower back. The other eight may be trained every day: triceps, biceps, forearms, traps, adductors, calves, abs and obliques.
3. **Place:** every free spot gets points. The preferred time of day counts most. Points are lost for busy hours that day, no gap around the session, very early or late hours, meals, and training the day before or after.
4. **What it doesn't have:** a rest day it always keeps, a limit on how busy a training day may be, or any idea of when the user sleeps.

The points and the gaps were our own choices. `js/evidence.js` already says so.

## 2. How long a muscle needs

A 2024 review of 24 studies says 48 to 72 hours for the lower body and 24 or less for the upper body. [1] It is a summary in words, without pooled numbers, so we looked at the studies.

**What backs it**

- In 12 trained men, squat speed was down for up to 72 hours, by 8.6%. Bench press was down only right after. The authors still call recovery similar for both lifts, since most other measures were. [2]
- In 16 trained people, half of them women, squat power was 6.4% down after a day and 3.7% after two. [3]
- In 42 people, half of them women, bench press strength a day later was still below its level after two and three days. Men and women recovered alike. [4]

**What goes against it**

- After 8 hard bench press sets, the chest was weaker for 72 hours in 18 trained men, and did less work for 96. [5]
- After 8 hard sets of curls, the biceps were 8.4% weaker a day later and sore for 72 hours. After 8 sets of rows they were back in a day. [6]
- In firefighters, upper-body strength was still down two days after a full-body session. [7]

**What makes it longer**

- **Going to failure:** 24 to 48 hours more, with the same total work. [8]
- **More sets, bigger lifts and stretched positions** also lengthen it. [1]
- **Being new to it:** muscle damage is highest in the first week and falls within three. [9]

**What doesn't clearly change it**

- **Sex:** two studies found no difference; [4] [10] one found women slower after squats, as reported in [4].
- **Age:** men of about 50 recovered like men of about 25. [7] A review of older adults found no clear answer. [11]

**So:** the fixed list of "every other day" and "every day" muscles is too simple. The dose matters more than the name of the muscle. We found no recovery study for calves, abs, obliques, adductors, traps or forearms that would show they need less. **None found.**

## 3. Training days in a row

This is the strongest case *against* strict gaps:

| Trial | Who | Compared | Result |
|---|---|---|---|
| 2018 [12] | 30 active men, 12 weeks | 3 days in a row, or spread | Same strength and lean mass |
| 2018 [13] | 21 trained men, 7 weeks | 3 days in a row, or spread | Same strength and size |
| 2023 [14] | 19 trained men, 6 weeks | 24 or 72 hours between | Same strength and lean mass |

All three are small, short and only in men, and none measured the size of single muscles with ultrasound.

In another small study, trained men repeated a full-body session the next day. Their legs' strength was back, but they still felt tired and sore. [15]

**So:** a gap is good planning, not a safety line. It helps the next session feel and go better. When someone is free only on Saturday and Sunday, training both days is fine.

## 4. Which muscles, which days

**On the same day:** any. We found no study showing that one pairing beats another at the same weekly sets ([targets-research.md](targets-research.md)). What matters is that the sets fit in the session.

**On the next day:** no study tested pairs, such as triceps today and chest tomorrow. **None found.** From what lifts use:

| Today | Tomorrow is fine | Better with a day between |
|---|---|---|
| Chest, shoulders, triceps | Legs, back, biceps | Any of the three again |
| Lats, upper back, biceps, forearms, traps | Legs, chest, triceps | Any of the five again |
| Quads, hamstrings, glutes, adductors | Upper body | Lower back, or legs again |
| Calves, abs, obliques | Anything else | The same muscle, if it was worked hard |

This table is **our reading**, not a finding. One warning: 125 very hard drop jumps also lowered bench press force for days. [16] That is far more than a normal leg day, but legs then upper body isn't perfectly free.

## 5. The rest day, and why not 7

**For a rest day**

- The European and American sports medicine colleges advise at least one full rest day a week. [17] We checked the study they cite for it: it was done **in racehorses**. So it is experts' judgement.
- Six days of very hard training, twice a day, cut strength by 7.5%. Three days of rest brought most of it back. [18]
- A review ties overtraining from lifting to training that is often very hard and always the same. [19]
- For children, the American Academy of Pediatrics says no more than 5 to 6 days a week in a sport. [20]

**Against it**

- Of 22 studies that tried to cause overtraining with weights, 10 saw no drop at all. [19] Another review found little sign that true overtraining happens from lifting. [21]
- Five trained people worked one arm for 21 days in a row, and it grew. [22]
- The British health service asks for strength work on at least 2 days, and says activity can be done every day. [23]

**What decides it for us:** the seventh day has nothing to offer. Two six-week trials compared 3 and 6 days with the same weekly sets, and gains were alike. [24] [25] In one, only the 3-day group's biceps grew measurably. [25]

**What it would cost (our test).** With a free week, 8 of 48 combinations of program, split and length really fill seven days today. Capped at six, those weeks lose 9% of their sets on average, from about 1% to 18%. Longer sessions more than make up for it: Full Body gets 87 sets from seven 45-minute days, and 111 from six 60-minute days.

**So:** at most 6 training days, and one day without lifting. Walking and daily life are fine on it. We should say "we keep one day free", never "7 days is harmful".

## 6. Busy days

**What backs caution**

- Hard thinking before lifting cut the work done, by a small to medium amount, in a 2026 review of 11 studies. Its authors rate the evidence low quality. [26]
- Students under more life stress got their strength back more slowly. [27]
- Over 12 weeks, students with less stress gained more on bench press and squat. [28] This doesn't prove stress was the cause.
- Among 10,427 Danish workers, those with physical jobs did less hard exercise the more tired work left them. [29]
- Short sleep lowers strength by about 3%. [30]

**What goes against it**

- A 2020 review corrected for unpublished results, and the effect of a tired mind on exercise nearly vanished. [31]
- The lab tasks are computer tests, not a workday.

**No study gives a number of busy hours after which one shouldn't train.** Any limit would be ours, from plain sums. With 8 hours of sleep:

| Busy hours | Left in the day | After a 1-hour session and 1 hour to travel and shower |
|---|---|---|
| 8 | 8 | 6 |
| 10 | 6 | 4 |
| 12 | 4 | 2 |
| 14 | 2 | 0 |

At 12 hours, two hours remain for every meal, the journey to work and everything else. At 14, nothing does.

**So:** we first proposed shorter sessions from 9 busy hours and none from 12. **The project's owner turned that down on 2026-12-23**, and the research doesn't argue against it: people with little time are who the app is for. A busy day loses to a lighter one, and is never refused.

## 7. The time of day

- **Morning or evening:** size and strength gains are alike. [32] [33] The 2026 American guideline also finds no effect of the time of day on strength. [34] One 24-week trial leaned to evenings for size, late in the study. [35]
- **People are stronger in the evening** unless they are used to mornings. [32]
- **The same time each day** helps you perform at that time. [33]
- **Before bed:** reviews of trials find evening exercise doesn't harm sleep, except perhaps hard exercise ending an hour or less before. [36] [37]
- **Against that:** in 14,689 people wearing a sleep tracker, later and harder exercise went with later and shorter sleep. Ending 4 hours or more before made no difference. [38] It is large, but it can't show cause, some authors work for the tracker's maker, and it measures lifting poorly.

**So:** keep the user's own time first, as today. Aim to finish 2 hours before bed and never plan within 1. The 2 is **our choice**, between the two kinds of study.

## 8. The old calendar against the findings

We ran the app's own planner, as it was before the changes in section 9, for 1,440 different weeks: ten programs, 2 to 7 days, three session lengths, four splits for the two broadest programs, and five kinds of week, from free to busy 7:00 to 21:00.

| What we checked | Result |
|---|---|
| Asked for 7 days, got no rest day | 44 of 240 weeks |
| Asked for 5 or more, trained 4 or more days in a row | 310 of 720 weeks |
| Asked for 4 or fewer, the same | 0 of 720 weeks |
| A muscle got 4 or more sets, then 3 or more the next day | 80 of 1,440 weeks |
| Which muscles, mostly | Forearms, abs and traps |
| The same muscle worked 4 or more days in a row, even lightly | 24 of 1,440 weeks |
| Busy 8:00 to 19:00: sessions starting the minute work ends | 424 of 1,027 |
| Busy 7:00 to 21:00 on weekdays: sessions ending at 23:00 or later | 567 of 1,027 |
| Same week, only 2 days asked for, a 14-hour day still used | 27 of 48 weeks |

Helper work counts as half a set, as elsewhere in ATLAS.

**What already works:** four days or fewer are spread well. Busy days are mostly avoided: in a second run, only 16 of 330 weeks used a very busy day when a much lighter one was free and allowed.

**What we tried** on copies of the app, over 1,200 weeks:

| Change | Sessions | Weekly sets | Heavy work two days running |
|---|---|---|---|
| Today | 4,645 | 68,365 | 67 weeks |
| At most 6 days | 4,591 | 67,884 | 69 |
| The same, and every muscle gets a day between | 4,588 | 67,932 | **39** |
| The same, counting helper muscles strictly too | 3,949 | 63,497 | 0 |
| More points lost for busy days and shared muscles | 4,576 | 67,813 | 75 |

So a day between for *every* muscle costs almost nothing. Counting helpers strictly costs 14% of the sessions, which the trials in section 3 don't justify. Changing only the points didn't help.

## 9. What we changed

Agreed and built on 2026-12-23.

| # | Change | Rests on |
|---|---|---|
| 1 | **At most 6 training days.** One day a week is always kept free of lifting. A saved 7 becomes 6. | Experts' advice, two trials, our test |
| 2 | **Every muscle gets a day between** its own sessions, small ones too. Light helper work the next day stays allowed. | Studies on biceps and chest, our test |
| 3 | **Busy hours never rule out a day.** If an hour is free, a session can go there. On a day whose longest gap is shorter than the session, the session is cut to fit. Days that hold it whole go first. | The owner's choice |
| 4 | **A weekend-only week works.** If only Saturday and Sunday are left, use both, with different muscles on each where possible. | Three trials |
| 5 | **An hour between work and training** whenever the evening has room for it. Finishing two hours before bed goes first. | Our choice |
| 6 | **Finish 2 hours before bed**, never within 1. This adds one question: when do you go to bed? It starts at 23:00. | Trials and the tracker study |
| 7 | **Say why.** If fewer sessions fit than asked, one line says so. *Why* gives the reason, and names a day that would make room for one more when there is one. | Our choice |

**Stays as it is:** one session a day, the user's preferred time first, the same start time where possible, and three hours after a full meal as a preference.

**Before and after.** The planner again, for 1,440 weeks of 2 to 6 days, 240 for each kind of week:

| Kind of week | What we checked | Before | After |
|---|---|---|---|
| Only noon and 19:00 free, every day | Weeks with no session at all | 72 | **0** |
| The same | Sessions planned, of 960 asked for | 578 | **800** |
| Busy 8:00 to 19:00 on weekdays | Sessions starting the minute work ends | 316 of 807 | **95 of 807** |
| Busy 7:00 to 21:00 on weekdays | Sessions ending at 23:00 or later | 426 of 807 | **0** |
| The same | Weekly sets, all weeks together | 7,939 | 7,640 |
| All six kinds | A muscle with 4 or more sets, then 3 or more the next day | 61 weeks | **35** |

The 4% of sets lost in the 7:00 to 21:00 week is the price of the last hour before bed: a 90-minute session no longer fits there, so it is cut to an hour. That week's sessions still start the minute work ends more often than before (432, from 107), because 21:00 is the only hour left.

**Still open:** with three free days of which two touch, such as Wednesday, Saturday and Sunday, Full Body gets two sessions, not three, as before. A third would train some muscles two days running.

**Not proposed:** a "recovery score", rules by age or sex, or hours of recovery shown per muscle. The evidence can't carry them.

## 10. What we couldn't find

- A trial of 7 days against 6 with a rest day
- Lifting after a real long workday against a day off
- Recovery of calves, abs, obliques, adductors, traps or forearms after normal training
- Whether triceps or biceps work today weakens chest or back work tomorrow
- Good recovery data for women, teenagers and people over 60

## 11. Sources

"Full" means we read the paper's text, "part" the passages that matter, "abstract" only its summary.

| # | Source | Read |
|---|---|---|
| 1 | [Recovery in the training week 2024](https://doi.org/10.5114/jhk/186659) | Part, most of it |
| 2 | [Squat, bench press and deadlift recovery 2019](https://doi.org/10.1139/apnm-2019-0004) | Abstract |
| 3 | [Strength and power sessions 2020](https://doi.org/10.7717/peerj.10044) | Part |
| 4 | [Men and women after bench press 2026](https://doi.org/10.7717/peerj.20542) | Part |
| 5 | [Chest and triceps after bench press 2017](https://doi.org/10.1002/mus.25541) | Abstract |
| 6 | [Biceps after rows or curls 2015](https://doi.org/10.1519/JSC.0000000000000899) | Abstract |
| 7 | [Young and older firefighters 2021](https://doi.org/10.1016/j.exger.2021.111467) | Abstract |
| 8 | [Recovery after training to failure 2017](https://doi.org/10.1007/s00421-017-3725-7) | Abstract |
| 9 | [Muscle damage over ten weeks 2016](https://doi.org/10.1113/JP272472) | Abstract |
| 10 | [Men and women, curls and leg extensions 2022](https://doi.org/10.1519/JSC.0000000000004239) | Abstract |
| 11 | [Recovery in older adults 2023](https://doi.org/10.1186/s40798-023-00597-1) | Part |
| 12 | [Three days in a row or spread 2018](https://doi.org/10.3389/fphys.2018.00725) | Part |
| 13 | [The same question, trained men 2018](https://doi.org/10.23736/S0022-4707.16.06660-3) | Abstract |
| 14 | [24 or 72 hours between sessions 2023](https://doi.org/10.1590/1980-0037.2023v25e85848) | Part |
| 15 | [Two full-body days in a row 2021](https://doi.org/10.1007/s00421-021-04777-3) | Abstract |
| 16 | [Hard jumps and bench press force 2026](https://doi.org/10.1519/JSC.0000000000005266) | Abstract |
| 17 | [Overtraining, joint statement 2013](https://doi.org/10.1249/MSS.0b013e318279a10a) | Part |
| 18 | [Six days of very hard training 2016](https://doi.org/10.1519/JSC.0000000000001427) | Abstract |
| 19 | [Overtraining from lifting, review 2020](https://doi.org/10.1007/s40279-019-01242-2) | Abstract |
| 20 | American Academy of Pediatrics, HealthyChildren.org, updated January 2024 | Full |
| 21 | [Overtraining in strength sports 2020](https://doi.org/10.1080/02640414.2020.1763077) | Abstract |
| 22 | [One arm, 21 days in a row 2017](https://doi.org/10.1002/mus.25488) | Abstract |
| 23 | NHS, physical activity guidelines for adults, reviewed May 2024 | Full |
| 24 | [3 or 6 days a week, strength 2018](https://doi.org/10.1519/JSC.0000000000002414) | Abstract |
| 25 | [3 or 6 days a week, size 2019](https://doi.org/10.1519/JSC.0000000000002909) | Abstract |
| 26 | [Tired mind and lifting, review 2026](https://doi.org/10.1002/ejsc.70194) | Part |
| 27 | [Life stress and recovery 2014](https://doi.org/10.1519/JSC.0000000000000335) | Abstract |
| 28 | [Stressful events and strength gains 2008](https://doi.org/10.1519/JSC.0b013e318173d0bf) | Abstract |
| 29 | [Tiredness after work 2019](https://doi.org/10.1177/1403494818765894) | Abstract |
| 30 | [Sleep loss and performance, review 2022](https://doi.org/10.1007/s40279-022-01706-y) | Part |
| 31 | [Tired mind, corrected review 2020](https://doi.org/10.5334/joc.126) | Part |
| 32 | [Morning or evening lifting, review 2019](https://doi.org/10.1080/07420528.2019.1567524) | Abstract |
| 33 | [Best time to train, review 2023](https://doi.org/10.1186/s40798-023-00577-5) | Part |
| 34 | [American College of Sports Medicine 2026](https://doi.org/10.1249/MSS.0000000000003897) | Full |
| 35 | [24 weeks, morning or evening 2016](https://doi.org/10.1139/apnm-2016-0271); running and lifting together | Abstract |
| 36 | [Evening exercise and sleep, review 2019](https://doi.org/10.1007/s40279-018-1015-0) | Abstract |
| 37 | [Evening exercise and sleep, network review 2022](https://doi.org/10.2147/NSS.S388863) | Part |
| 38 | [Evening exercise in 14,689 people 2025](https://doi.org/10.1038/s41467-025-58271-x) | Part |
