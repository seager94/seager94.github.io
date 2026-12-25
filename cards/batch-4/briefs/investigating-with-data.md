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
