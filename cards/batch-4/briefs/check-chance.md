# Brief: check-chance (Level Check)

| | |
|---|---|
| Title | Level Check: Chance |
| Year, strand | Year 7 Probability |
| Curriculum | AC9M7P01, AC9M7P02 |
| Unit | Chance. Lessons: `sample-spaces`, `probability-of-an-event`, `dice-experiments` (built in batch 2: read its `lesson.js` as well). |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take `makeSpinner`, `makeBag`, `makeFrac` and helpers from the three lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Nine new questions, interleaved (Rohrer and Taylor 2007). Questions 1, 3, 5 and 8 surface the target misconceptions. The run chooses the numbers; they must differ from the numbers in the three lessons.

## Questions
1. `from: probability-of-an-event`. A bag with two colours in unequal numbers. The probability of one colour. Fraction boxes. Plan for favourable over unfavourable.
2. `from: sample-spaces`. A spinner with four equal sectors in three colours (one colour twice). Choices: which colour is most likely?
3. `from: dice-experiments`. Choices: a die is rolled 30 times and then 3000 times. Which run is likely to have a fraction of sixes closer to one-sixth? The 3000 rolls (right); the 30 rolls; they will be the same.
4. `from: probability-of-an-event`. The probability of an event is given as a fraction. About how many times would it happen in a stated number of trials?
5. `from: sample-spaces`. Choices: a bag with one red and four blue counters. "Red and blue are equally likely." False (right), with the reason.
6. `from: probability-of-an-event`. A fair die. The probability of rolling a number greater than a stated number. Fraction boxes.
7. `from: sample-spaces`. Put four events in order from impossible to certain.
8. `from: dice-experiments`. Choices: you predicted 5 sixes in 30 rolls and got 8. The die must be unfair; results vary, and 30 rolls is a small number (right); the prediction was wrong.
9. `from: probability-of-an-event`. Choose all that apply: which numbers can be probabilities?

## Numbers
Chosen by the run (30 Dec 2026). None of these numbers is used in the three lessons, except the 30 rolls and the 5 sixes that questions 3 and 8 of this brief fix.

1. Bag: 4 green counters and 5 yellow. Probability of green. Answer 4/9 (any equal fraction). Wrong: 4/5 (green over yellow), 5/9 (yellow), 1/2 (two colours), 9/4 (upside down).
2. Spinner: four equal sectors, clockwise green, blue, yellow, blue. Answer blue (2 of the 4 sectors). Wrong: green, yellow (1 sector each), they are all equally likely (three colours).
3. 30 rolls and 3000 rolls (fixed by the brief). Answer: the 3000 rolls. Expected sixes: 5 and 500.
4. Probability of green 3/8, 240 spins. Answer 90. Wrong: 30 (one eighth: stopping a step early), 80 (dividing by the 3), 150 (not green), 640 (240 x 8 / 3), 3 and 8 (a number as it stands).
5. Bag: 1 red and 4 blue (fixed by the brief). Answer: false, four of the five counters are blue. Blue 4/5, red 1/5.
6. Fair die, a number greater than 2. Answer 4/6 (2/3 is accepted). Wrong: 2/6 (the 2 as a count), 5/6 (2 or more), 3/6 (half), 4/2 (favourable over unfavourable), 1/6 (less than 2).
7. Bag: 3 red and 7 blue. Events in order: a green counter (0 of 10), a red counter (3 of 10), a blue counter (7 of 10), a counter that is red or blue (10 of 10).
8. Predicted 5 sixes in 30 rolls, got 8 (fixed by the brief). Answer: results vary, and 30 rolls is a small number.
9. Choices in ascending order: -0.2, 0, 0.35, 7/10, 100%, 6/5. Answer: 0, 0.35, 7/10 and 100%.

```python
from fractions import Fraction as F
# 1
assert F(4, 4 + 5) == F(4, 9)
assert len({F(4, 9), F(4, 5), F(5, 9), F(1, 2), F(9, 4)}) == 5
# 2
spin = ['green', 'blue', 'yellow', 'blue']
count = {c: spin.count(c) for c in set(spin)}
assert max(count, key=count.get) == 'blue' and sorted(count.values()) == [1, 1, 2]
# 3
assert 30 / 6 == 5 and 3000 / 6 == 500
# 4
assert F(3, 8) * 240 == 90
assert 90 not in (240 / 8, 240 / 3, F(5, 8) * 240, 240 * 8 / 3, 3, 8, 240)
assert 240 / 8 == 30 and 240 / 3 == 80 and F(5, 8) * 240 == 150 and 240 * 8 / 3 == 640
# 5
assert F(4, 1 + 4) == F(4, 5) and F(1, 1 + 4) == F(1, 5) and F(4, 5) != F(1, 5)
# 6
faces = [f for f in range(1, 7) if f > 2]
assert faces == [3, 4, 5, 6] and F(len(faces), 6) == F(4, 6) == F(2, 3)
assert F(2, 3) not in (F(2, 6), F(5, 6), F(3, 6), F(4, 2), F(1, 6))
# 7
bag = {'red': 3, 'blue': 7}
total = sum(bag.values())
events = [0, bag['red'], bag['blue'], bag['red'] + bag['blue']]
assert total == 10 and events == [0, 3, 7, 10] and events == sorted(events) and len(set(events)) == 4
# 8
assert 30 / 6 == 5 and 8 != 5
# 9
nums = [-0.2, 0, 0.35, 7 / 10, 100 / 100, 6 / 5]
assert nums == sorted(nums)
assert [0 <= n <= 1 for n in nums] == [False, True, True, True, True, False]
```
