# Brief: complementary-events

| | |
|---|---|
| Title | Complementary events |
| Year, strand | Year 8 Probability |
| Curriculum | AC9M8P01 (complementary events have a combined probability of one; use this to calculate probabilities in applied contexts), elaborations 1 (the complement of an event whose outcomes are not equally likely, such as getting one particular toy in a promotion), 2 (Pr(A) + Pr(not A) = 1) and 3 (the sum of probabilities, such as starting a game by throwing a 5 or 6); AC9M8P03, elaboration 3 (simulations to see in the long run whether events are complementary). SA: "Complementary events in an experiment are mutually exclusive and together cover all possible outcomes". |
| Unit | Two events, lesson 1 of 4 |
| Copy from | `probability-of-an-event` (`makeScale`, the fraction boxes); `sample-spaces` (`makeSpinner`, `makeBag`, `makeList`); `dice-experiments` (simulation results); `makeDecimal` in `fractions-decimals-percentages`. |
| New components | `makeTiles(host, outcomes, ctx)`: the sample space as a row of tiles. The student taps tiles to mark an event in yellow; every other tile turns purple as its complement, and both counts are shown. |
| Target misconception | Taking the complement to be one "opposite" outcome (the complement of rolling a 6 is rolling a 1), and assuming an event and its complement are each one half (Lecoutre 1992). |
| Terms | `complementary events`, `probability`, `event`, `sample space`, `at least` |
| Not in this lesson | Two events at once (the next three lessons). Conditional probability (Year 10). |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

Write the probability of an event A as Pr(A), as the curriculum does, after the first bridge. Accept equivalent fractions.

## Cards

Section "Not"
1. Hook: the probability of rolling a 6 is one-sixth. What is the probability of not rolling a 6? Fraction boxes.
2. `makeTiles` for one roll of a die. Mark the event "a 5 or a 6". Then type the probability of its complement. Fraction boxes.
3. `[2P]` Part 1, choices: the complement of "rolling an even number" is rolling an odd number (right); rolling a 1; rolling a 2. Part 2, choices: the complement of "rolling a 6" is rolling a 1, 2, 3, 4 or 5 (right); rolling a 1; rolling a 5. This card surfaces the target misconception.
4. `[B]` An **event** and its complement ("not" the event) share no outcomes, and together they cover every outcome. Pr(A) + Pr(not A) = 1.

Section "One minus"
5. The chance of rain tomorrow is given as a percentage. Type the chance of no rain.
6. The probability of winning a game is given as a decimal. Type the probability of not winning.
7. A promotion gives one of four toys, and they are not equally likely: the probability of the rare one is given. Type the probability of not getting it. Plan for three-quarters.
8. `[2P]` A game starts when you throw a 5 or a 6. Part 1: the probability of starting on one throw. Part 2: the probability of not starting.
9. `[B]` When "not A" is easier to count than A, find Pr(not A) and subtract from 1.

Section "Using complements"
10. `makeTiles`: mark "**at least** 3" for one roll of a die. Type its probability, then (second pair of boxes) the probability of its complement, "less than 3".
11. A bag with one red counter and many others (the total is given). Type the probability of not red. The hint: 1 minus the probability of red.
12. Choices: a match can be won, drawn or lost, with the probabilities of a win and a draw given. Which is the complement of "win"? "Draw or lose", with its probability (right); "lose", with its probability; "draw".
13. Choices: someone claims Pr(A) = 0.7 and Pr(not A) = 0.4. That is impossible, they must add to 1 (right); fine; possible if the outcomes are not equally likely.
14. A simulation of 1000 spins gives the number of reds. Type the relative frequency of "not red" as a decimal.
15. Claims. "The complement of rolling a 6 is rolling a 1" (disagree). "If the probability of rain is 30%, the probability of no rain is 70%" (agree). "An event and its complement always have a probability of one half each" (disagree).

## Finish
- The complement of an event is everything else that can happen.
- Pr(A) + Pr(not A) = 1.
- Pr(not A) = 1 − Pr(A), as a fraction, decimal or percentage.
- This holds whether or not the outcomes are equally likely.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts (use fractions.Fraction). Do not use a probability of one half, where an event and its complement match.
