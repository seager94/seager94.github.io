# Brief: investigating-with-a-sample

| | |
|---|---|
| Title | Investigating with a sample |
| Year, strand | Year 8 Statistics |
| Curriculum | AC9M8ST04 (plan and conduct statistical investigations involving samples of a population; use ethical and fair methods to make inferences about the population and report findings, acknowledging uncertainty), elaborations 1 (use data such as electricity consumption to draw conclusions about the effect of an event) and 2 (a sample is needed because of efficiency, cost or time). SA: "Valid inferences about populations can be made by drawing conclusions from representative samples". Sam's decision 8 (25 Dec 2026): a guided investigation with a supplied, made-up data set. |
| Unit | Samples and populations, lesson 3 of 3 |
| Copy from | `sampling-methods` (`makePop`, the stratified tool); `sample-size` and `samples-vary` (`makeSampler`); `median-mode-and-range` (`makeDotPlot`, `stats`); `one-amount-as-a-percentage` (the percentage bar). |
| New components | None. |
| Target misconception | Reporting a sample's result as an exact fact about the whole population, and reporting only the part of the data that suits (Watson and Moritz 2000). |
| Terms | `sample`, `population`, `stratified sample`, `bias`, `representative` |
| Not in this lesson | The class collecting its own data: that belongs in a standard lesson, and the finish screen says so. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

The data, made up by the run and labelled as made up: a school of 800 students in four year levels of unequal size. The student council asks whether the library should open before school. A stratified random sample of 80 answers yes or no and gives the number of mornings a week they would use it (0 to 5). Exactly 52 of the 80 say yes (65%), and the year levels differ. Keep the 52 of 80: the claims card uses it.

## Cards

Section "Plan"
1. Hook: choices, which plan suits the question? A stratified random sample of 80 (right); asking the council members' friends; a link that anyone can click.
2. The size of Year 7 is given. How many of the 80 should come from Year 7? Typed.
3. `[2P]` Part 1, choices: three wordings of the survey question. Which is fair? Part 2, choose all that apply: which are fair and ethical? Answers are anonymous; students may choose not to answer; students are told what the data is for (right); answers the council disagrees with are left out.
4. `[B]` A fair investigation has a **representative** sample, a neutral question, honest recording, and respect for people's privacy and their right not to answer.

Section "Analyse"
5. The number in the sample who said yes. Type it as a percentage.
6. Estimate how many of the 800 students would say yes. Typed.
7. A dot plot of the mornings per week. Type the median.
8. `[2P]` Part 1, choices: which report is best? "About two-thirds of our sample of 80 said yes, so probably somewhere near that share of the school" with numbers (right); "exactly [the percentage] of students want it"; "exactly [the estimate] students want it". Part 2, choices: what would make the estimate steadier? A larger random sample (right); asking the same 80 again; leaving out the no answers. This card surfaces the target misconception.
9. `[B]` Report what the sample showed, how it was chosen and how sure you can be. A sample's result is an estimate, not an exact count.

Section "Report"
10. A table of yes answers by year level, where the year level with the fewest yes answers does not have the lowest percentage. Choices: which year level was least in favour? The one with the lowest percentage (right). Plan for the smallest count.
11. Choices: the council reports only the year level that was most in favour. What is wrong? It leaves out data that does not suit: the report is not honest (right); nothing; the sample was too large.
12. Two dot plots of a household's weekly electricity use, in term time and in the school holidays. Choices: what do they suggest? Use is typically higher in the holidays: the median is higher (right); the same; lower.
13. Choose all that apply: why was a sample used and not a census of all 800? It takes less time; it costs less (right); a sample is more accurate than a census.
14. Choices: the survey was run on a day when one year level was away on camp. What is the effect? That year level is missing, so the sample is no longer representative (right); none; the sample is now larger.
15. Claims. "The survey proves that exactly 65% of students want the library open" (disagree). "A report should say how the sample was chosen" (agree). "It is fine to leave out the answers that do not support your idea" (disagree).

## Finish
- Plan: who is the population, and how will the sample be chosen?
- Ask a neutral question and keep answers private.
- Report the result as an estimate, and say how the sample was chosen.
- Report all of the data, not only the part that suits. Try it with a real question at your school.

## Numbers
The run makes up the data and writes this section (cards/batch-4/README.md): the data in full, one line per scored card, then a python block of asserts.
