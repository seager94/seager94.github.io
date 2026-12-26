# Brief: sample-spaces

| | |
|---|---|
| Title | Outcomes and sample spaces |
| Year, strand | Year 7 Probability |
| Curriculum | AC9M7P01 ("identify the sample space for single-stage events"), elaborations 1 (the meaning of "probability", "sample space", "favourable outcome", "trial", "experiment" and "event") and 2 (sample spaces for games with a coin, a die, spinners or a lucky dip). SA: "Outcomes of events can be described and their likelihood can be measured". |
| Unit | Chance, lesson 1 of 3 (the unit already has `dice-experiments`, which becomes lesson 3) |
| Copy from | `dice-experiments` (the die faces, `rollDie`, and how its Show me state is made repeatable); `makeOrder` in `backtracking`; `makeMatch` in `factorised-form`; `makePick` in `index-laws`. |
| New components | `makeSpinner(host, o, ctx)`: a spinner drawn from a list of sectors (label, colour, size), which spins when tapped and reports where it stops (seeded for the checker). An edit mode lets the student colour equal parts. `makeBag(host, o, ctx)`: a bag of coloured counters; a tap draws one and puts it back. `makeList(host, chips, ctx)`: the student builds a sample space by tapping chips into a row inside braces. The next lesson and the Year 8 probability lessons copy these. |
| Target misconception | Treating every outcome as equally likely whatever the spinner or bag: "there are two outcomes, so each is half" (Lecoutre 1992). |
| Terms | `outcome`, `sample space`, `equally likely`, `fair`, `trial` |
| Not in this lesson | Probabilities as numbers (next lesson). Two-step experiments (Year 8). |

Scored cards: 13. Bridges: 2. Two-part: cards 6, 12.

## Cards

Section "What can happen?"
1. Hook: a spinner with three equal sectors in three colours. `makeList`: list everything that can happen in one spin, from chips that include a colour not on the spinner.
2. A fair die. How many outcomes does one roll have? Typed.
3. Choices: the sample space for tossing a coin once. Heads, tails (right); heads; heads, tails, heads again.
4. `[B]` An **outcome** is one possible result. The **sample space** lists every outcome. One go at the experiment is a **trial**.

Section "Equally likely, or not?"
5. Choices: a spinner where one colour covers half and two others a quarter each. "The three colours are equally likely." True; false, one colour covers more of the spinner (right); cannot tell without spinning. This card surfaces the target misconception.
6. `[2P]` `makeBag` with five counters of one colour and one of another. Part 1: `makeList`, the sample space by colour. Part 2, choices: are the two colours equally likely? No (right); yes, there are two outcomes; yes, each counter is the same size.
7. The same bag, with each counter numbered. How many equally likely outcomes are there? Typed.
8. Four chance devices: a fair coin, a fair die, a spinner with unequal sectors, a bag with unequal numbers of two colours. For each: outcomes equally likely, or not.
9. `[B]` Outcomes are **equally likely** only when each has the same chance: equal sectors, a **fair** die, the same number of each counter.

Section "More and less likely"
10. Put four events for one roll of a die in order from impossible to certain: rolling a 7; rolling a 6; rolling an even number; rolling a number less than 7.
11. Choices: a lucky dip with stated numbers of three kinds of prize. Which kind is most likely?
12. `[2P]` `makeSpinner` in edit mode with six equal parts. Part 1: colour it so that blue is twice as likely as red and every part is blue or red. Part 2: how many parts are blue? Typed.
13. Choices: a spinner with four equal sectors numbered 1, 1, 2 and 3. Which number is most likely? 1 (right); they are all the same; 3.
14. Match four words to their meanings: outcome, sample space, trial, fair.
15. Claims. "You either win or you lose, so the chance of winning is always a half" (disagree). "A fair die has six equally likely outcomes" (agree). "A spinner with three colours gives each colour the same chance" (disagree).

## Finish
- The sample space lists every outcome.
- Outcomes are not always equally likely: look at the sectors or count the counters.
- To get equally likely outcomes, list each sector or counter separately.
- Events run from impossible to certain.

## Numbers
The run chooses the spinners and bags and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
