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
Chosen by the run of 30 Dec 2026. Most cards are choice or build cards, so "wrong" below names the reasoning each wrong answer stands for.

1. Spinner with 3 equal sectors: red, blue, green. Chips: red, blue, green, yellow. Answer {red, blue, green} in any order. Wrong: a list with yellow (not on the spinner), a list that leaves a colour out.
2. One fair die, faces 1 to 6. Answer 6. Wrong: 1 (one roll gives one result), 21 (the dots added up).
3. One coin. Answer {heads, tails} (shown second). Wrong: {heads} (only one side), {heads, tails, heads} (a list of tosses, not of outcomes).
5. Spinner in quarters: red 2 quarters, blue 1, green 1. Answer: no, red covers more of the spinner (shown second; the prompt asks "Is he right?", so the choices begin Yes and No). Wrong: yes (three colours, so a third each), cannot tell without spinning.
6. Bag of 6 counters: 5 green, 1 red. Part 1 chips: green, red, blue, yellow. Answer {green, red} in any order. Wrong: a colour that is not in the bag, a list that leaves red out. Part 2 answer: no, more of the counters are green (shown third). Wrong: yes, two outcomes so an even chance each; yes, each counter is the same size.
7. The same bag, counters numbered 1 to 6 (the red one is 3). Answer 6. Wrong: 2 (the colours), 5 (the green counters), 1 (one counter is drawn).
8. Fair coin: equally likely. Fair die: equally likely. Spinner cut in twelfths, blue 6, yellow 4, red 2: not. Bag with 3 blue counters and 1 yellow: not.
10. One roll of a fair die. Rolling a 7: 0 of the 6 faces. Rolling a 6: 1. Rolling an even number: 3. Rolling a number less than 7: 6. Answer: in that order.
11. Lucky dip with 25 prizes: 8 stickers, 5 key rings, 12 pencils (in the order the prompt gives them). Answer: a pencil (shown third). Wrong: a sticker (named first), a key ring, all equally likely (three kinds).
12. Spinner with 6 equal parts, each blue or red. Part 1 answer: 4 blue and 2 red, in any places. Wrong: 3 and 3 (two colours, so half each), 2 blue and 4 red (the wrong way round), 5 and 1, a part left blank. Part 2 answer 4. Wrong: 2 (the red parts), 3 (half), 6 (all the parts).
13. Spinner with 4 equal sectors numbered 1, 1, 2, 3. Answer 1 (shown first: the one card with the right choice first). Wrong: 3 (the largest number), they are all the same (three numbers).
14. Outcome: one possible result. Sample space: the list of every possible result. Trial: one go at the experiment. Fair: every result has the same chance.
15. Claims: win or lose, so a half (disagree); a fair die has six equally likely outcomes (agree); three colours on a spinner give each colour the same chance (disagree: card 5's spinner).

Answers typed: 6 (card 2), 6 (card 7), 4 (card 12 part 2). Cards 2 and 7 share the answer 6 because the brief fixes the bag at five counters and one; they are not consecutive. On card 7 the answer is also the number on the last counter, which numbering the counters makes unavoidable.

```python
from fractions import Fraction as F
# 1
spin1 = ['red', 'blue', 'green']; chips1 = ['red', 'blue', 'green', 'yellow']
assert set(spin1) < set(chips1) and len(set(spin1)) == 3 and 'yellow' not in spin1
# 2
faces = [1, 2, 3, 4, 5, 6]
assert len(faces) == 6 and sum(faces) == 21 and 1 != 6 and 21 != 6
# 3
assert len({'heads', 'tails'}) == 2 and ['heads'] != ['heads', 'tails'] != ['heads', 'tails', 'heads']
# 5
spin5 = {'red': 2, 'blue': 1, 'green': 1}
assert sum(spin5.values()) == 4 and F(spin5['red'], 4) == F(1, 2) and len(set(spin5.values())) > 1 and F(1, 2) != F(1, 3)
# 6
bag = ['green', 'green', 'red', 'green', 'green', 'green']
assert set(bag) == {'green', 'red'} and bag.count('green') == 5 and bag.count('red') == 1 and bag.count('green') != bag.count('red')
assert not {'blue', 'yellow'} & set(bag)
# 7
assert len(bag) == 6 and len(set(bag)) == 2 and bag.count('green') == 5 and 2 != 6 and 5 != 6 and 1 != 6 and bag[3 - 1] == 'red'
# 8
spin8 = {'blue': 6, 'yellow': 4, 'red': 2}; bag8 = ['blue'] * 3 + ['yellow']
assert sum(spin8.values()) == 12 and len(set(spin8.values())) == 3 and bag8.count('blue') != bag8.count('yellow') and len(bag8) == 4
# 10
ev = [sum(f == 7 for f in faces), sum(f == 6 for f in faces), sum(f % 2 == 0 for f in faces), sum(f < 7 for f in faces)]
assert ev == [0, 1, 3, 6] and ev == sorted(set(ev))
# 11
dip = {'sticker': 8, 'key ring': 5, 'pencil': 12}
assert sum(dip.values()) == 25 and max(dip, key=dip.get) == 'pencil' and sorted(dip.values())[-1] > sorted(dip.values())[-2] and list(dip)[2] == 'pencil'
# 12
b, r = 4, 2
assert b + r == 6 and b == 2 * r and (3, 3) != (b, r) and (2, 4) != (b, r) and (5, 1) != (b, r) and 5 != 2 * 1 and b not in (2, 3, 6)
# 13
spin13 = [1, 1, 2, 3]
assert max(set(spin13), key=spin13.count) == 1 and spin13.count(1) == 2 and spin13.count(2) == spin13.count(3) == 1 and max(spin13) != 1
# typed answers on consecutive cards differ (2 and 7 are not consecutive)
assert [6, 6, 4] == [len(faces), len(bag), b]
```
