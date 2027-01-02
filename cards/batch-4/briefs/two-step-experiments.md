# Brief: two-step-experiments

| | |
|---|---|
| Title | Two dice, two coins |
| Year, strand | Year 8 Probability |
| Curriculum | AC9M8P02 (all possible combinations for 2 events, using two-way tables and tree diagrams, to determine probabilities); AC9M8P03 (repeated chance experiments and simulations for compound events), elaborations 1 (simulations of compound events) and 2 (simulate rolling 2 dice and finding the difference between them; which difference is likely to occur more often). SA: "The sample space for 2 events can be presented diagrammatically in a variety of ways to determine the probabilities of specific outcomes, including compound events". |
| Unit | Two events, lesson 4 of 4 |
| Copy from | `dice-experiments` (`rollDie`, `eightDice`, `makeGraph`, `simGraph`: rolling dice, running many trials and graphing them, with a repeatable Show me); `sample-spaces` (`makeList`, `makeSpinner`); `complementary-events` (the fraction boxes); `two-way-tables` (tappable cells). |
| New components | `makeArray(host, o, ctx)`: a grid with one step's outcomes along the top and the other's down the side (2 by 2 for two coins, 6 by 6 for two dice, 3 by 3 for a spinner spun twice). Each cell can show the pair, the sum or the difference, and cells are tappable to mark an event (on a phone the 6 by 6 grid fills the width, with cells at least 44 px). `makeBranches(host, o, ctx)`: a tree diagram with a branch for each outcome of the first step and, from each, a branch for each outcome of the second; the ends list the outcomes. |
| Target misconception | Counting "a head and a tail" as one outcome, so that two coins seem to have three equally likely results, and expecting every sum or difference of two dice to be equally likely (Lecoutre 1992). |
| Terms | `sample space`, `outcome`, `array`, `tree diagram`, `equally likely` |
| Not in this lesson | Experiments "without replacement" (Year 9). Multiplying probabilities along branches (Year 9 and 10): here every probability comes from counting equally likely outcomes. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

Fixed facts (do not change). Two dice have 36 equally likely outcomes. Sums: 7 occurs in 6 of them, 2 and 12 in 1 each. Differences (larger minus smaller): 0 in 6, 1 in 10, 2 in 8, 3 in 6, 4 in 4, 5 in 2.

## Cards

Section "List every pair"
1. Hook: two coins are tossed. Choices: the probability of one head and one tail is one-third; one-half (right); one-quarter. This card surfaces the target misconception: a wrong answer leads into the tree diagram.
2. `makeBranches` for two coins. `makeList`: list all the outcomes (HH, HT, TH, TT).
3. `[2P]` A coin is tossed and a die is rolled. Part 1: how many outcomes? Typed. Part 2: the probability of a head and a 6. Fraction boxes.
4. `[B]` For two steps, list every pair, with an **array** or a **tree diagram**. A head then a tail and a tail then a head are different **outcomes**.

Section "Two dice"
5. `makeArray` showing the sums of two dice. Tap every cell with a sum of 7. The check is the six cells.
6. Type the probability of a sum of 7. Fraction boxes.
7. Choices: which sum is most likely? 7 (right); 12; every sum is equally likely.
8. `[2P]` `makeArray` showing the differences. Part 1: how many cells have a difference of 0, and how many a difference of 1? Two boxes. Part 2, choices: which difference is most likely? 1 (right); 0; 3.
9. `[B]` The 36 pairs are **equally likely**. Sums and differences are not, because some come from more pairs than others.

Section "Predict, then simulate"
10. Two dice are rolled 360 times. About how many rolls would you expect to have a difference of 1? Typed. Then the simulation runs and the two are compared in the win line.
11. `makeArray`: tap every cell with at least one 6, then type the probability. Fraction boxes. Plan for 12 cells (the double six counted twice).
12. Type the probability of a double (both dice the same). Fraction boxes.
13. A spinner with three equal colours is spun twice. `makeBranches` shows the outcomes. Type the probability of the same colour both times. Fraction boxes.
14. Choices: a game where A wins if the difference of two dice is 0, 1 or 2 and B wins if it is 3, 4 or 5. Is it fair? No, A wins in 24 of the 36 outcomes (right); yes, each has three differences; no, B wins more often.
15. Claims. "Two coins have three equally likely results: two heads, two tails, or one of each" (disagree). "With two dice, a sum of 7 is more likely than a sum of 12" (agree). "With two dice, every difference from 0 to 5 is equally likely" (disagree).

## Finish
- List every pair of outcomes: an array or a tree diagram.
- Order matters: HT and TH are two outcomes.
- The pairs are equally likely; sums and differences are not.
- A simulation gives results close to the prediction, not exactly equal to it.

## Numbers
The run writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts that count the outcomes with itertools.product. Record the seed and result of the simulation on card 10.
