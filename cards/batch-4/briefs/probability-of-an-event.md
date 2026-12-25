# Brief: probability-of-an-event

| | |
|---|---|
| Title | The probability of an event |
| Year, strand | Year 7 Probability |
| Curriculum | AC9M7P01 ("assign probabilities to the outcomes of these events and predict relative frequencies for related events"), elaboration 3 (the probability of a 6 on a die, and using it to predict how many 6s in many throws). SA: "Outcomes of events can be described and their likelihood can be measured". |
| Unit | Chance, lesson 2 of 3 |
| Copy from | `sample-spaces` (`makeSpinner`, `makeBag`, `makeList`); `equivalent-fractions` (`makeFrac`, `gradeFrac`); `fractions-on-the-number-line` (`makeRL`) for a line from 0 to 1. |
| New components | `makeScale(host, o, ctx)`: a probability line from 0 (impossible) to 1 (certain), marked in the fractions a card needs, on which the student places an event's marker. It can be `makeRL` with labels at the two ends. |
| Target misconception | Writing favourable over unfavourable (3 red and 5 blue gives 3/5), using one over the number of colours on an unequal spinner (Lecoutre 1992), and expecting an experiment to give exactly the predicted number (Kahneman and Tversky 1972). |
| Terms | `probability`, `event`, `outcome`, `equally likely` |
| Not in this lesson | Long-run experiments and simulations (`dice-experiments`, the next lesson in the unit). Complementary events and two-step experiments (Year 8). |

Scored cards: 13. Bridges: 2. Two-part: cards 6, 11.

Accept any equivalent fraction for a probability unless the card asks for simplest form.

## Cards

Section "Favourable out of total"
1. Hook: a bag with counters of two colours in unequal numbers. What is the probability of drawing the first colour? Fraction boxes. Plan for favourable over unfavourable. This card surfaces the target misconception.
2. A fair die. The probability of rolling one stated number. Fraction boxes.
3. The probability of rolling an even number. Fraction boxes.
4. `[B]` When the outcomes are equally likely, the **probability** of an **event** is the number of favourable outcomes ÷ the total number of outcomes.

Section "From 0 to 1"
5. `makeScale`: place three events for one roll of a die on the line (one impossible, one certain, one with probability one half).
6. `[2P]` A spinner with four equal sectors, one of them red. Part 1: the probability of red as a fraction. Part 2: as a percentage.
7. Choose all that apply: which of six numbers can be a probability? Three or four that lie from 0 to 1 (including 0 and 1) and two that do not (one above 1, one percentage above 100).
8. A spinner where one colour covers half and two others a quarter each. The probability of one of the smaller colours. Fraction boxes. Plan for one-third.
9. `[B]` A probability is a number from 0 (impossible) to 1 (certain). It can be written as a fraction, a decimal or a percentage.

Section "Predicting"
10. The probability of a 6 is one-sixth. About how many 6s would you expect in a stated number of rolls? Typed.
11. `[2P]` A fair coin tossed a stated number of times. Part 1: how many heads would you expect? Part 2, choices: the result was a few more heads than that. Is the coin unfair? Not necessarily, results vary around the prediction (right); yes; yes, a fair coin gives exactly half.
12. A bag with two colours in a stated ratio. A counter is drawn and put back, a stated number of times. About how many of the first colour would you expect?
13. Choices: a spinner landed on red a stated number of times in a stated number of spins (about a quarter). Which of three spinners was most likely used?
14. A lucky dip with a stated number of prizes, some of them movie tickets. Type the probability of a movie ticket as a percentage.
15. Claims. "With 3 red and 5 blue counters, the probability of red is 3/5" (disagree). "A probability of 1 means the event is certain" (agree). "If the probability of a six is one-sixth, you get exactly one six in every six rolls" (disagree).

## Finish
- Probability = favourable outcomes ÷ total outcomes, when the outcomes are equally likely.
- It is a number from 0 to 1, as a fraction, decimal or percentage.
- Multiply the probability by the number of trials to predict a result.
- Real results vary around the prediction.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts (use fractions.Fraction).
