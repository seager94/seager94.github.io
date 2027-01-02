# Brief: census-or-sample

| | |
|---|---|
| Title | Census or sample? |
| Year, strand | Year 8 Statistics |
| Curriculum | AC9M8ST01 (techniques for data collection including census, sampling, experiment and observation, and the practicalities and implications of each), elaborations 1 (situations for a census and situations for a sample) and 2 (practicalities and implications of sampling); AC9M8ST04, elaboration 2 (a sample is needed because of efficiency, cost or time, and can be reliable enough). SA: "Valid inferences about populations can be made by drawing conclusions from representative samples". |
| Unit | Collecting data, lesson 1 of 3 |
| Copy from | `dice-experiments` (how a simulation is seeded so that Show me is repeatable); `one-amount-as-a-percentage` (the percentage bar); `makeMatch` in `factorised-form`; `makePick` in `index-laws`. |
| New components | `makePop(host, o, ctx)`: a population drawn as a grid of 200 dots, each with a hidden answer (yes or no, or a number). "Ask everyone" turns every dot over, with a counter for the time or cost. The student can also tap dots, or press "Pick 20", to take a sample; the sample's result is shown as a percentage bar beside the population's. Seeded for the checker. The next five lessons copy it. |
| Target misconception | Believing a sample cannot tell you about the people who were not asked, so only a census counts (Watson and Moritz 2000). |
| Terms | `population`, `census`, `sample`, `survey` |
| Not in this lesson | Bias (next lesson). Sampling methods (lesson 3). How much samples vary (next unit). |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

All data is made up and the first card says so. Fixed fact for card 7: Australia's Census of Population and Housing is run by the Australian Bureau of Statistics every five years, most recently in 2021 and 2026.

## Cards

Section "Everyone, or some?"
1. Hook: `makePop`: 200 students and a yes-or-no question about the canteen. Take a sample of 20, then turn everyone over. Choices: how did the sample's percentage compare with the whole school's? Close to it (right); nothing like it; exactly the same. This card surfaces the target misconception.
2. Match three phrases about one survey to population, census and sample: every student at the school; asking every student; asking 50 of the students.
3. `[2P]` A factory wants to know how long its batteries last. Part 1, choices: a census or a sample? A sample (right). Part 2, choices: why? Testing a battery uses it up (right); a sample is always more accurate; batteries cannot be counted.
4. `[B]` A **census** collects data from every member of the **population**. A **sample** collects from part of it, to find out about the whole.

Section "Which one, and why?"
5. Five situations. For each: census, or sample. A class voting on its excursion; television ratings for the country; a blood test; marking the roll; testing the water in a river.
6. A survey costs a stated amount for each person asked. The population and a sample size are given. How much less does the sample cost than a census? Typed.
7. Choices, using the fixed fact: why is the national census run only every five years? Asking everyone takes a great deal of time and money (right); the population does not change; samples are not allowed.
8. `[2P]` In a sample of students a stated number prefer one option. Part 1: type that as a percentage. Part 2: the school's size is given; estimate how many students in the school prefer it.
9. `[B]` A sample is used when a census would cost too much, take too long, or destroy what is being tested. A good sample lets you estimate for the whole population.

Section "Getting the question right"
10. Choices: "Do Year 8 students at this school want a later start?" The population is all Year 8 students at the school (right); all students in Australia; the students who were asked.
11. Match four ways of collecting data to four situations: observation (counting cars passing the gate); experiment (which paper plane flies furthest); sample survey (asking 40 students about sleep); census (the class roll).
12. Choices: a teacher asks every student in her class their favourite sport, to find out about the whole school. For that question, her data is a sample of the school, and it may not be a fair one (right); a census of the school; an experiment.
13. Choices: two samples of 50 from one school gave two different counts for the same option. Which statement is sensible? About 60% to 70% of the school prefer it (right, with numbers that fit); exactly the first percentage; nothing can be said.
14. Choose all that apply: good reasons to use a sample. Lower cost; less time; the test destroys the item (right); a sample is always more accurate than a census.
15. Claims. "You cannot know anything about people you did not ask" (disagree). "A census asks every member of the population" (agree). "A sample is always better than a census" (disagree).

## Finish
- Population: the whole group. Census: everyone. Sample: some.
- A sample saves time and money, and is the only choice when testing destroys the item.
- A good sample gives an estimate for the whole population.
- Decide who the population is before collecting anything.

## Numbers
The run chooses the data and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
