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
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per question, then a python block of asserts.
