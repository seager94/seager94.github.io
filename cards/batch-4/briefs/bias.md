# Brief: bias

| | |
|---|---|
| Title | Bias in data collection |
| Year, strand | Year 8 Statistics |
| Curriculum | AC9M8ST01, elaborations 3 (how observations, experiments and sampling can be affected by bias: a sampling bias occurs when some members of a population are more likely to be selected, such as a survey at a shopping centre; conditions may bias a scientific investigation) and 4 (measuring devices, precision and the implications of error). SA: "Valid inferences about populations can be made by drawing conclusions from representative samples". |
| Unit | Collecting data, lesson 2 of 3 |
| Copy from | `census-or-sample` (`makePop`); `makePick` in `index-laws`. |
| New components | `makePop` gains groups: regions of the grid where the hidden answers differ (the netball courts, the library, the oval), and a "Pick here" tool that samples from one region only. Each sample's result is shown against the population's. |
| Target misconception | Trusting a large sample however it was chosen: size is taken to matter more than method (Watson and Moritz 2000). |
| Terms | `bias`, `sample`, `population`, `representative`, `survey` |
| Not in this lesson | Naming sampling methods (next lesson). Statistical tests. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

All data is made up and the first card says so.

## Cards

Section "Who was asked?"
1. Hook: "Which sport should the school spend more on?" 80 students at netball training are asked and most say netball. Choices: can we conclude that most of the school wants netball? No, the students asked were more likely to choose netball (right); yes, 80 is a large sample; yes, they were all students.
2. `makePop`: take a sample of 60 from the netball courts and a sample of 30 from the whole school at random. Choices: which is closer to the whole school's result? The 30 chosen at random (right); the 60, because it is bigger. This card surfaces the target misconception.
3. `[2P]` A survey about working hours is run at a shopping centre at 10 am on a Tuesday. Part 1, choices: who is likely to be missing? People who are at work or school at that time (right); people who like shopping; nobody. Part 2, choices: the result will probably show fewer working hours than is true (right); more; no change.
4. `[B]` **Bias** is something in the way data is collected that pushes the result one way. A biased sample has too many of some kinds of people and too few of others, so it is not **representative**.

Section "Other ways to go wrong"
5. Four plans for choosing a sample. For each: likely to be biased, or fair. A poll on a team's fan page; names drawn from the whole school roll; the first 30 students to arrive; people who choose to phone in.
6. Choices: three wordings of one question about canteen prices. Which is neutral? The one that does not suggest an answer (right); two that lead.
7. Choices: a radio station asks listeners to phone in with their view. Who is most likely to call? People with strong opinions (right); a fair mix of everyone; people with no opinion.
8. `[2P]` A thermometer for a science investigation sits in direct sun. Part 1, choices: its readings will all be too high (right); too low; sometimes high and sometimes low. Part 2, choices: will taking many more readings fix that? No (right); yes.
9. `[B]` A bigger sample does not fix a biased method. More readings from the same faulty set-up give the same wrong answer.

Section "Fixing it"
10. Choices: lengths are measured with a ruler marked in centimetres and again with one marked in millimetres. Which measurements are more precise? Those in millimetres (right). The win line says that precise is not the same as unbiased.
11. Choices: 200 surveys are sent out and 40 come back. What is the concern? The people who replied may differ from those who did not (right); 40 is too small a number for any survey; nothing.
12. Choices: which change would most reduce the bias in the netball survey? Choose students at random from the whole school roll (right); ask more netball players; ask at another team's training.
13. Choices: an advertisement says "9 out of 10 dentists recommend it". What do you most need to know? How the dentists were chosen and how many were asked (right); the price; the colour of the pack.
14. Choices: a phone survey calls only home landlines. Who is left out? People without a landline, who are often younger (right); nobody; people who are at home.
15. Claims. "A sample of 5000 is always more trustworthy than a sample of 500" (disagree). "How a sample is chosen matters as well as how big it is" (agree). "Taking more measurements removes the error from a faulty instrument" (disagree).

## Finish
- Bias pushes results one way.
- It can come from who is asked, how the question is worded, who chooses to answer, or a faulty measurement.
- A bigger sample does not remove bias.
- Choosing at random from the whole population does.

## Numbers
The run chooses the data and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
