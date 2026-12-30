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
Chosen by the run of 30 Dec 2026. A fraction card accepts any equivalent fraction.

1. Bag: 3 red counters and 5 blue (8). Answer 3/8. Wrong: 3/5 (favourable over unfavourable), 5/8 (blue), 1/2 (two colours), 8/3 (upside down).
2. Fair die, rolling a 4. Answer 1/6. Wrong: 4/6 (the number on the face used as a count), 1/5 (favourable over unfavourable), 1/4, 6/1.
3. Fair die, rolling a number greater than 4 (the faces 5 and 6). Answer 2/6 or 1/3. Wrong: 2/4 (favourable over unfavourable), 3/6 (counting the 4), 1/6, 4/6. (numbers changed by the run: the brief's event, an even number, has probability 3/6, and "even or odd, two kinds, so one half" is a wrong method that gives it. Greater than 4 keeps the idea, an event with more than one favourable face, and the two-kinds method gives 1/2, not 1/3. Card 5 still uses an event with probability one half, where the student places it and does not type it.)
5. One roll of a die, on a line marked in sixths from 0 to 1. Rolling an 8: 0. Rolling an odd number: 3/6. Rolling a number from 1 to 6: 1 (the mark 6/6).
6. Spinner with 4 equal sectors: 1 red, 3 blue. Part 1 answer 1/4. Wrong: 1/2 (two colours), 1/3 (favourable over unfavourable), 3/4 (blue). Part 2 answer 25 (%). Wrong: 4 (the denominator), 14 (the two digits side by side), 75 (blue), 0.25 (the decimal).
7. Six numbers, in ascending order: 0, 2/5, 90%, 1, 1.4, 150%. Answer: the first four. Wrong: choosing 1.4 or 150%, leaving out 0 or 1.
8. Spinner: blue covers a half, yellow a quarter, green a quarter (the picture shows the sizes; the prompt does not state them, because "a quarter" is the answer). Probability of green. Answer 1/4. Wrong: 1/3 (three colours; also favourable over unfavourable by colour), 1/2 (blue's share).
10. Probability of a 6 is 1/6; 120 rolls. Answer 20. Wrong: 720 (multiplying by 6), 6 (the face), 114 (120 − 6), 60 (half).
11. Fair coin, 80 tosses. Part 1 answer 40. Wrong: 80 (every toss), 160 (multiplying by 2), 2. Part 2: Leo got 44 heads. Answer: not necessarily, results vary around the prediction (shown third). Wrong: yes, 44 is more than was predicted; yes, a fair coin gives exactly half.
12. Bag: 3 green counters and 2 yellow (5); 60 draws with the counter put back. Answer 36. Wrong: 90 (3/2 of 60, favourable over unfavourable), 20 (60 ÷ 3), 12 (one fifth: stopping a step early), 24 (yellow), 30 (two colours, so half).
13. A spinner cut in eighths stopped on red 52 times in 200 spins. Spinner A has 1 red part (expect 25), B has 2 (expect 50), C has 4 (expect 100). Answer B (shown second). Wrong: A, C.
14. Lucky dip: 20 prizes, 3 of them movie tickets. Answer 15 (%). Wrong: 3 (the count), 17 (the other prizes), 60 (3 × 20), 23, 0.15 (the decimal).
15. Claims: 3 red and 5 blue gives 3/5 (disagree: card 1's bag, 3/8); a probability of 1 means certain (agree); exactly one six in every six rolls (disagree).

Typed whole-number answers in order: 25, 20, 40, 36, 15. Cards 6 and 8 both have the answer 1/4, because the brief fixes both spinners; they are not consecutive, and the wrong answers differ. Card 15's first claim is about card 1's bag, as the brief words it.

```python
from fractions import Fraction as F
# 1
r, b = 3, 5
assert F(r, r + b) == F(3, 8) and F(r, b) != F(3, 8) and F(b, r + b) != F(3, 8) and F(1, 2) != F(3, 8)
# 2
faces = [1, 2, 3, 4, 5, 6]
p2 = F(sum(f == 4 for f in faces), 6)
assert p2 == F(1, 6) and F(4, 6) != p2 and F(1, 5) != p2 and F(1, 4) != p2
# 3
fav = [f for f in faces if f > 4]
p3 = F(len(fav), 6)
assert fav == [5, 6] and p3 == F(2, 6) == F(1, 3) and F(2, 4) != p3 and F(3, 6) != p3 and F(1, 2) != p3 and F(4, 6) != p3 and F(1, 6) != p3
assert F(sum(f % 2 == 0 for f in faces), 6) == F(1, 2)      # the brief's event: the two-kinds method gives its answer
# 5
ev = [F(sum(f == 8 for f in faces), 6), F(sum(f % 2 for f in faces), 6), F(sum(1 <= f <= 6 for f in faces), 6)]
assert ev == [0, F(3, 6), 1]
# 6
spin6 = ['blue', 'red', 'blue', 'blue']
p6 = F(spin6.count('red'), len(spin6))
assert p6 == F(1, 4) and F(1, len(set(spin6))) != p6 and F(1, 3) != p6 and p6 * 100 == 25 and 25 not in (4, 14, 75)
# 7
vals = [F(0), F(2, 5), F(90, 100), F(1), F(14, 10), F(150, 100)]
assert vals == sorted(vals) and [0 <= v <= 1 for v in vals] == [True, True, True, True, False, False]
# 8
spin8 = {'blue': 2, 'yellow': 1, 'green': 1}
p8 = F(spin8['green'], sum(spin8.values()))
assert p8 == F(1, 4) and F(1, len(spin8)) != p8 and F(spin8['blue'], 4) != p8
# 10
assert F(1, 6) * 120 == 20 and 120 * 6 == 720 and 120 - 6 == 114 and 20 not in (720, 6, 114, 60)
# 11
assert F(1, 2) * 80 == 40 and 40 not in (80, 160, 2) and 44 != 40 and abs(44 - 40) <= 5
# 12
g, y, n = 3, 2, 60
assert F(g, g + y) * n == 36 and F(g, y) * n == 90 and n / g == 20 and n / (g + y) == 12 and F(y, g + y) * n == 24 and 36 not in (90, 20, 12, 24, 30)
# 13
exp = [F(k, 8) * 200 for k in (1, 2, 4)]
assert exp == [25, 50, 100] and min(range(3), key=lambda i: abs(exp[i] - 52)) == 1
# 14
assert F(3, 20) * 100 == 15 and 15 not in (3, 17, 60, 23, 20)
# typed answers: none repeats on consecutive cards
t = [25, 20, 40, 36, 15]
assert all(t[i] != t[i + 1] for i in range(4)) and len(set(t)) == 5
```
