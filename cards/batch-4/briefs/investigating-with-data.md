# Brief: investigating-with-data

| | |
|---|---|
| Title | A data investigation: reaction times |
| Year, strand | Year 7 Statistics |
| Curriculum | AC9M7ST03 (plan and conduct statistical investigations with numerical data; analyse and interpret distributions; report findings in terms of shape and summary statistics), elaborations 1 (do teenagers have faster reaction times than adults?) and 2 (has a change to a design improved performance?). SA: "Data can be organised and represented in different ways to inform, justify and persuade conclusions". Sam's decision 8 (25 Dec 2026): this is a guided investigation with a supplied, made-up data set, because a card cannot take an open response. |
| Unit | Displaying and comparing data, lesson 3 of 3 |
| Copy from | `shape-of-data` (two dot plots on one scale); `stem-and-leaf-plots` (`stemPic`, back-to-back); `choosing-an-average` (the outlier cards); `median-mode-and-range` (`stats`). |
| New components | `makeReact(host, ctx)`: a reaction timer. A panel changes colour after a random wait and the student taps it; the time is shown in hundredths of a second, and up to three tries are kept. It is for interest only: no check depends on the student's own times, and `solve()` does not need them. |
| Target misconception | Answering a question about two groups from single values (the fastest person, the slowest person) instead of from the two distributions, and claiming more than the data can support (Konold and Pollatsek 2002). |
| Terms | `data set`, `median`, `range`, `outlier`, `distribution` |
| Not in this lesson | Sampling methods and bias (Year 8). The class collecting its own data: that belongs in a standard lesson, and the finish screen says so. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

The data: reaction times in hundredths of a second for 15 Year 7 students and 15 adults, made up by the run and labelled as made up wherever it appears. The two groups overlap, the students' median is a little lower, and the adults' data has one mis-timed trial far above the rest.

## Cards

Section "A question and some data"
1. Hook: "Do Year 7 students react faster than adults?" Choices: which data could answer this? Reaction times for a group of students and a group of adults (right); one student's time and one adult's time; a vote on who people think is faster.
2. `makeReact`: try the timer up to three times. Choices: why does an investigation take several measurements from each person? Measurements vary from try to try (right); the first try is always wrong; to make the test longer.
3. `[2P]` The adults' data as a list. Part 1: tap the value that stands far from the rest. Part 2, choices: what should be done with it? Check how it was measured and report with and without it (right); delete it without saying so; change it to the mean.
4. `[B]` An investigation has a question, a plan for collecting data, a display, a summary, and a conclusion that answers the question.

Section "Display and summarise"
5. The students' dot plot with the last three values still to add. Add them.
6. Type the median of the students' times.
7. Type the median of the adults' times.
8. `[2P]` Part 1: type the range of the students' times. Part 2: type the range of the adults' times without the mis-timed trial.
9. `[B]` Compare two groups with a measure of centre and a measure of spread, and look at how much the two plots overlap.

Section "Conclude"
10. Choices: "Every student was faster than every adult." True; false, the two plots overlap (right); cannot tell from a dot plot.
11. Choices: three conclusions. Which is best supported? One that gives both medians and says the groups overlap (right); one based on the single fastest time; one that says the data proves nothing. This card surfaces the target misconception.
12. Choices: "This proves that all teenagers react faster than all adults." Why is that too strong? The data is 15 people of each kind from one place (right); the medians are equal; reaction time cannot be measured.
13. Choose all that apply: which changes would make the investigation better? More people in each group; the same test and the same number of tries for everyone (right); letting one group practise first; dropping the slowest people.
14. Choices: flight distances of a paper plane before and after its wings were changed, as two dot plots. Did the change improve the flights? Yes: the median is higher and the spread is similar (right); no; yes, because one flight after the change was the longest of all.
15. Claims. "The fastest person was a student, so students are faster" (disagree). "The students' median was lower, and the two groups overlapped" (agree). "A conclusion should say what the data was and who it came from" (agree).

## Finish
- Question, plan, display, summary, conclusion.
- Compare groups by centre and spread, and by how much they overlap.
- Check unusual values and say what you did with them.
- A conclusion is about the data you have. Try it with your own class's data.

## Numbers
The run makes up the data and writes this section (cards/batch-4/README.md): the two data sets in full, one line per scored card, then a python block of asserts.

All data is made up. Times are in hundredths of a second (22 means 0.22 s); each person's time is the best of three tries.

- Students (15), in order: 19, 19, 20, 20, 20, 21, 21, 22, 23, 24, 25, 27, 28, 30, 31.
- Adults (15), in the order collected: 25, 31, 22, 28, 24, 78, 26, 21, 29, 25, 34, 23, 27, 24, 28. The 78 is the mis-timed trial.
- Paper plane flights in metres (card 14), 11 before the wings were changed: 4, 5, 5, 6, 6, 6, 7, 7, 8, 8, 9; and 11 after: 6, 7, 7, 8, 8, 9, 9, 9, 10, 10, 12.

1. Choices, no numbers. Answer: times for a group of students and a group of adults.
2. The timer shows the student's own times, which nothing depends on. Choices. Answer: measurements vary from try to try.
3. Part 1: the adults' 15 times in the order collected; tap the one far from the rest. Answer 78. Wrong: 34 (the longest of the others), 21 (the shortest). The value far from the rest is also the largest: the brief fixes a trial far above the rest. Part 2: choices. Answer: check how it was measured and report with and without it (mean 29.7 with it, 26.2 without).
5. The students' dot plot on a line from 18 to 31 with 12 dots (the line starts one step before the shortest time, so that its two ends do not give the range on card 8); add 28, 20 and 23. Answer: dots at 20, 23 and 28. Wrong: fewer than three dots, a dot one step off, a value not in the list.
6. Median of the 15 students' times. Answer 22 (the 8th). Wrong: 21 (the 7th), 23 (the 9th, and the mean to the nearest whole number), 20 (the mode, the tallest stack), 24.5 (the middle of the number line), 8 (the position), 15 (the count).
7. Median of the 15 adults' times, shown in order. Answer 26 (the 8th). Wrong: 25 (the 7th), 27 (the 9th), 8 (the position), 30 (the mean, 29.7, rounded), 49.5 (halfway from 21 to 78), 15 (the count).
8. Part 1: range of the students' times. Answer 12 (31 − 19). Wrong: 31 (largest), 19 (smallest), 50 (added), 13 (the two ends of the number line, 31 − 18), 14 (counted the marks on the line), 15 (the count). Part 2: range of the adults' times without the 78. Answer 13 (34 − 21). Wrong: 57 (kept the 78), 34 (largest), 21 (smallest), 55 (added), 14 (the count without the 78), 12 (the students' range again).
10. Two dot plots on a line from 19 to 34: students, and the 14 adults without the 78. "Every student was faster than every adult." Answer: false, the plots overlap. 10 of the 15 students took 21 or more, the adults' fastest time; 12 of the 14 adults were faster than the slowest student, 31.
11. Choices. Answer: the conclusion with both medians (22 and 26) and the overlap. Wrong: the single fastest time (19, a student); "the data proves nothing".
12. Choices. Answer: the data is 15 people of each kind from one place. Wrong: the medians are equal (they are 22 and 26); reaction time cannot be measured.
13. Choose all that apply, no numbers. Answer: more people in each group; the same test and the same number of tries for everyone.
14. Two dot plots on a line from 4 to 12. Medians 6 m before and 9 m after; ranges 5 m and 6 m. Answer: yes, the median is higher and the spread is similar. The longest flight, 12 m, is after the change, so the wrong reason is a true fact.
15. Claims, no new numbers. Disagree, agree, agree.

```python
S = [19, 19, 20, 20, 20, 21, 21, 22, 23, 24, 25, 27, 28, 30, 31]
A = [25, 31, 22, 28, 24, 78, 26, 21, 29, 25, 34, 23, 27, 24, 28]
As = sorted(A); A14 = As[:-1]
B = [4, 5, 5, 6, 6, 6, 7, 7, 8, 8, 9]
F = [6, 7, 7, 8, 8, 9, 9, 9, 10, 10, 12]
def median(v):
    v = sorted(v); n = len(v)
    return v[n // 2] if n % 2 else (v[n // 2 - 1] + v[n // 2]) / 2
def mode(v):
    top = max(v.count(x) for x in v)
    return sorted(set(x for x in v if v.count(x) == top))
assert len(S) == 15 and len(A) == 15 and S == sorted(S)
# card 3: one value far from the rest
assert max(A) == 78 and As[-2] == 34 and 78 - 34 > 3 * (34 - 21) and min(A) == 21
assert round(sum(A) / 15, 1) == 29.7 and round(sum(A14) / 14, 1) == 26.2
# card 5: the three values to add, and the plot they are added to
ADD = [28, 20, 23]; PRE = S[:]
for v in ADD: PRE.remove(v)
assert len(PRE) == 12 and sorted(PRE + ADD) == S and min(S) == 19 and max(S) == 31 and len(set(ADD)) == 3
# card 6: the students' median, and what each wrong method gives
assert median(S) == 22 == S[7]
assert S[6] == 21 and S[8] == 23 and mode(S) == [20] and (18 + 31) / 2 == 24.5 and round(sum(S) / 15) == 23
assert 22 not in (S[6], S[8], mode(S)[0], 24.5, round(sum(S) / 15), 8, 15)
# card 7: the adults' median
assert median(A) == 26 == As[7] and As[6] == 25 and As[8] == 27 and round(sum(A) / 15) == 30 and (21 + 78) / 2 == 49.5
assert 26 not in (As[6], As[8], 8, 15, round(sum(A) / 15), 49.5) and A[7] != 26 and len(mode(A)) > 1
assert median(A14) == 25.5
# card 8: the two ranges
assert max(S) - min(S) == 12 and max(S) + min(S) == 50 and 31 - 18 == 13 and 31 - 18 + 1 == 14
assert 12 not in (31, 19, 50, 13, 14, 15)
assert max(A14) - min(A14) == 13 and max(A) - min(A) == 57 and 34 + 21 == 55 and len(A14) == 14
assert 13 not in (57, 34, 21, 55, 14, 15, 12)
# card 10: the two groups overlap
assert sum(1 for s in S if s >= min(A14)) == 10 and sum(1 for s in S if s < min(A14)) == 5
assert sum(1 for a in A14 if a < max(S)) == 12 and sum(1 for a in A14 if 21 <= a <= 31) == 13 and min(S) < min(A14) and max(S) < max(A14)
# card 11: the medians differ, and the fastest person was a student
assert median(S) < median(A) and median(S) < median(A14) and min(S) == 19 < min(A)
assert sum(1 for s in S if s > 26) == 4 and sum(1 for a in A14 if a < 22) == 1
# card 14: the paper plane
assert len(B) == 11 and len(F) == 11 and median(B) == 6 and median(F) == 9
assert max(B) - min(B) == 5 and max(F) - min(F) == 6 and max(F) == 12 > max(B) == 9
assert sum(1 for f in F if f > max(B)) == 3 and sum(1 for f in F if f > median(B)) == 10
# no data set is shared, and no typed answer repeats on the next card
assert len({tuple(S), tuple(As), tuple(B), tuple(F)}) == 4 and [22, 26, 12, 13] == [median(S), median(A), 12, 13]
```
