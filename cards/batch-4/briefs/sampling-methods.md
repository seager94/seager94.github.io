# Brief: sampling-methods

| | |
|---|---|
| Title | Sampling methods |
| Year, strand | Year 8 Statistics |
| Curriculum | AC9M8ST02 (random and non-random sampling techniques to select and study samples), elaborations 1 (methods of sampling; the source and size of samples), 2 (compare simple random, systematic, stratified, quota, clustered, convenience and judgement samples, and the reliability of conclusions) and 3 (the terms random, sample space, sample and sample distribution). SA: "A representative sample depends on the nature of the population and the question being considered". |
| Unit | Collecting data, lesson 3 of 3 |
| Copy from | `bias` (`makePop` with groups); `census-or-sample`; `makeMatch` in `factorised-form`. |
| New components | `makePop` gains four sampling tools: random (draws n dots at random), systematic (every k-th dot along the rows from a chosen start), stratified (the student sets how many to take from each group) and convenience (the first n dots). Each tool's sample is shown against the population. |
| Target misconception | Using "random" to mean haphazard, and taking equal numbers from each group in a stratified sample whatever the groups' sizes (Watson and Moritz 2000). |
| Terms | `random sample`, `systematic sample`, `stratified sample`, `representative`, `population` |
| Not in this lesson | Random number tables. Calculating sampling error. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

All data is made up and the first card says so.

## Cards

Section "Random and systematic"
1. Hook: `makePop`: 20 students are needed from 200. Try "the first 20 through the gate" and "20 at random". Choices: which is more likely to be close to the whole school? The random 20 (right); the first 20; they are equally good.
2. Choices: which is a random sample? Names drawn from a hat holding every student's name (right); choosing students who look friendly; the first 20 to arrive.
3. `[2P]` A roll of 300 names and a sample of 30. Part 1: every how many names? Typed. Part 2: starting at a stated name number, what is the number of the third name chosen?
4. `[B]` **Random sample**: every member has the same chance of being chosen. **Systematic sample**: every k-th member from a list. Neither lets the person choosing decide.

Section "Stratified"
5. A school with stated numbers in four year levels and a sample of a stated size. How many should come from Year 7? Typed. Plan for a quarter of the sample. This card surfaces the target misconception.
6. And how many from the smallest year level? Typed.
7. Match four descriptions to random, systematic, stratified and convenience.
8. `[2P]` Two plans for a canteen survey: asking friends at lunch, and a stratified sample. Part 1, choices: which gives the more reliable conclusion? Part 2, choices: why? Every year level is included in its right share (right); it has more people; it is quicker.
9. `[B]` **Stratified sample**: take the same share from each group as that group has of the population. A convenience sample is easy to collect and often biased.

Section "Choosing a method"
10. Choices: "I picked random people in the yard." Is that a random sample? No, not every student had the same chance (right); yes, nobody planned it; yes, if there were enough.
11. `makePop`: draw three random samples of 20. Choices: what do you notice? They differ a little from each other, and none is pushed one way (right); they are identical; they are all far from the population.
12. Choices: a systematic sample takes every 10th house in a street where every 10th house is on a corner. What is the problem? The sample would be all corner houses (right); none; it takes too long.
13. Two more methods are described on the card (cluster: whole groups chosen at random; quota: fill a set number of each kind). Match each to a scenario.
14. Choices: "Do students in different year levels feel differently about homework?" Which method suits best? Stratified by year level (right); the first 40 students to arrive; one whole class.
15. Claims. "Random means choosing whoever happens to be nearby" (disagree). "A stratified sample of a school takes the same number from every year level, whatever their sizes" (disagree). "In a random sample every member of the population has the same chance of being chosen" (agree).

## Finish
- Random: everyone has the same chance.
- Systematic: every k-th from a list.
- Stratified: each group in its right share.
- Convenience samples are easy and often biased.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
