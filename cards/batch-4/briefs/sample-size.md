# Brief: sample-size

| | |
|---|---|
| Title | Sample size |
| Year, strand | Year 8 Statistics |
| Curriculum | AC9M8ST03 ("recognise the effect of sample size on this variation"), elaborations 1 (proportions from different random samples of students) and 3 (relative frequencies from past data to predict proportions and likely numbers, as in weather forecasting). SA: "A representative sample depends on the nature of the population and the question being considered". |
| Unit | Samples and populations, lesson 2 of 3 |
| Copy from | `samples-vary` (`makeSampler`); `median-mode-and-range` (`makeDotPlot` with plots stacked on one scale). |
| New components | `makeSampler` gains a control for the sample size (10, 50 and 200) and stacks the dot plots of results for each size on one scale, so their spreads can be compared. |
| Target misconception | Expecting small samples to be as steady as large ones (Tversky and Kahneman 1971), and believing a big sample makes up for a biased method. |
| Terms | `sample size`, `sample`, `population`, `variation`, `range` |
| Not in this lesson | Formulas for sample size or margin of error. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

All data is made up and the first card says so.

## Cards

Section "Small and large"
1. Hook: a fair coin is tossed 10 times, and another 100 times. Choices: which is more likely to give 70% heads or more? The 10 tosses (right); the 100 tosses; they are equally likely. This card surfaces the target misconception.
2. `makeSampler`: draw 20 samples of size 10 from a population with a stated percentage. Type the range of the results, read from the plot.
3. `[2P]` Now 20 samples of size 100 from the same population. Part 1: type the range of these results. Part 2, choices: compared with samples of 10, the results from samples of 100 are closer together (right); further apart; about the same.
4. `[B]` Results from larger random samples vary less. They sit closer to each other and closer to the population's value.

Section "How much to trust it"
5. Three stacked dot plots of sample results, for samples of 10, 50 and 200. Match each plot to its **sample size**.
6. Choices: "8 of 10 students prefer A" and "310 of 500 students prefer A", both from random samples. Which is better evidence that most students prefer A? The 500 (right); the 10, because its percentage is higher; they are the same.
7. Choices: five friends all like one band, so "100% of teenagers like it". The main weakness is that five friends are a tiny sample and were not chosen at random (right); 100% is too high; none.
8. `[2P]` In a random sample of 400 from a town of 2000, a stated number are in favour. Part 1: estimate the number in favour in the town. Part 2, choices: a second random sample of 400 would most likely give a number near the first (right); exactly the same number; anything from 0 to 400.
9. `[B]` A bigger sample costs more. Choose a size that gives results steady enough for the decision. A bigger sample does not fix a biased method.

Section "Size and method"
10. Choices: the range of results is given for samples of 100 and of 400. Making the sample four times as large made the results closer together, though not four times closer (right, with the numbers); four times closer; no closer.
11. Choices: an online poll that 10,000 people chose to answer, and a random sample of 500. Which says more about the whole community? The random 500 (right); the 10,000.
12. Choices: a random sample of 500 is taken in a town of 20,000 and in a city of 1,000,000. The results are about as steady in both (right); far steadier in the town; useless in the city.
13. Choices: a class of 25 is choosing its excursion. The best way to find out what the class wants is to ask all 25 (right); a random sample of 5; a stratified sample of 10.
14. Choices: "it rained on 3 of the last 5 days like this" and "it rained on 120 of the last 200 days like this". Both give 60%. Which is the steadier guide? The 200 days (right); the 5 days; the same.
15. Claims. "A sample of 10 is as reliable as a sample of 1000 if both are random" (disagree). "Results from larger random samples are closer together" (agree). "A very large sample is trustworthy however it was chosen" (disagree).

## Finish
- Larger random samples give steadier results.
- A small sample can be far from the population by chance.
- A large sample does not fix bias.
- For a small population, a census can be the simplest choice.

## Numbers
The run chooses the data, the seeds and the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Record the seed and the simulated results that each card's answer depends on.
