# Brief: samples-vary

| | |
|---|---|
| Title | Samples vary |
| Year, strand | Year 8 Statistics |
| Curriculum | AC9M8ST03 (compare variations in distributions and proportions obtained from random samples of the same size drawn from a population), elaborations 1 (the proportion in favour of a uniform change in different random samples of 50 students), 2 (simulate repeated sampling of one population; compare the mean, median and range between samples) and 4 (the effect of adding or removing data on measures of centre and spread). SA: "A representative sample depends on the nature of the population and the question being considered". |
| Unit | Samples and populations, lesson 1 of 3 |
| Copy from | `sampling-methods` (`makePop`, the random tool); `median-mode-and-range` (`makeDotPlot`, `stats`); `dice-experiments` (running many trials at once and keeping Show me repeatable). |
| New components | `makeSampler(host, o, ctx)`: draws a random sample of a set size from a population whose true value is known to the lesson (a proportion, or a list of heights). Each draw shows the sample's result and drops a dot onto a dot plot of results; "Draw 20 more" fills the plot. Seeded for the checker. The next lesson adds a control for the sample size. |
| Target misconception | Expecting every random sample to match the population exactly, and reading a small difference between two samples as a real difference (Tversky and Kahneman 1971; Watson and Moritz 2000). |
| Terms | `sample`, `population`, `random sample`, `variation`, `mean`, `median` |
| Not in this lesson | The effect of sample size (next lesson). Confidence intervals or standard error. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

All data is made up and the first card says so. In the simulations the population's true value is stated on the card, so that samples can be compared with it.

## Cards

Section "Draw, and draw again"
1. Hook: a school where 60% of students favour a change to the uniform. `makeSampler` draws one random sample of 50, and it does not give exactly 30. Choices: was the sample done wrongly? No, random samples vary (right); yes, it should give exactly 30; yes, 50 is not random.
2. Choices: two random samples of 50 gave two different counts. What explains the difference? Chance: different students were drawn (right); opinions changed between samples; one sample was biased.
3. `[2P]` `makeSampler`: draw 20 samples of 50. Part 1, choices: where do most of the results sit? Around 60% (right); spread evenly from 0% to 100%; all exactly on 60%. Part 2: type the range of the 20 results, read from the plot.
4. `[B]` Different random samples from the same **population** give different results. This is **variation** between samples. The results bunch around the population's value.

Section "Means, medians and ranges"
5. A population of heights with a stated mean. `makeSampler` shows the means of five samples of 10. Choices: one sample's mean is given. A sensible estimate of the population mean from it is that value, give or take a few centimetres (right); exactly that value; no estimate is possible.
6. A table of the mean, median and range for three samples from one population. Choices: which measure changed most from sample to sample? The range (right, for the data chosen); the mean; the median.
7. Choices: samples of 25 from Year 8 and Year 9 gave percentages in favour that differ by a few points. Can we say Year 9 is more in favour? Not from this: samples of 25 differ by that much through chance (right); yes; yes, because both were random. This card surfaces the target misconception.
8. `[2P]` A sample of nine values. One more value, far above the rest, is added. Part 1: type the new mean. Part 2, choices: which changed least? The median (right); the mean; the range.
9. `[B]` A difference between two samples can be chance alone. Before deciding that two groups differ, look at how much samples of that size usually vary.

Section "What a sample can tell you"
10. Choices: the dot plot of 20 sample results from card 3. Which new result would be surprising? One far outside the plot (right); one in the middle; one near an end.
11. In the last 30 days like today, a stated number had rain. About how many rainy days would you expect in the next 30 such days? Typed. The win line: about that many, not exactly.
12. Choices: in a sample of 50 a stated number are in favour, and the school has 600 students. Which report is most honest? About a stated number, give or take a few dozen (right); exactly that number; "we cannot say anything".
13. Two problems are described: results that differ from sample to sample, and results pushed one way by how the sample was chosen. Match each to its name: variation, bias.
14. The smallest value is removed from a small sample. Two picks: the range goes up, down (right) or stays the same; the mean goes up (right), down or stays the same.
15. Claims. "A random sample always gives exactly the same percentage as the population" (disagree). "Two random samples from one population usually give slightly different results" (agree). "If two samples differ by 4 percentage points, the two groups must really differ" (disagree).

## Finish
- Random samples from one population differ from each other.
- Their results bunch around the population's value.
- A small difference between two samples may be chance.
- Report a sample result as "about", not "exactly".

## Numbers
The run chooses the data, the seeds and the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Record the seed and the simulated results that each card's answer depends on.
