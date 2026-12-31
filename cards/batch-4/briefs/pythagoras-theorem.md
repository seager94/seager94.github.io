# Brief: pythagoras-theorem

| | |
|---|---|
| Title | Pythagoras’ theorem |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M06 (use Pythagoras’ theorem to solve problems involving the side lengths of right-angled triangles), elaborations 1 (applications, demonstrations and proofs from Egypt and Mesopotamia, Greece, India and China) and 2 (unknown side lengths in right-angled triangles, and practical applications). SA: as for `perimeter-of-composite-shapes`. Sam's decision 2 (25 Dec 2026): this lesson finds the hypotenuse; the shorter side and the test for a right angle are the next two lessons. |
| Unit | Pythagoras’ theorem, lesson 1 of 3 |
| Copy from | `irrationals-in-measurement` (`makeDots`: tilted squares on a dot grid and how their areas were found; `rightAngle`); `square-numbers`; `irrational-numbers` for square roots that are not whole. |
| New components | `pythPic(o)`: a right-angled triangle drawn to scale with a square on each side; each square can show its area, a blue `?` or nothing. `rightTri(o)`: a labelled right-angled triangle in any orientation, with tappable sides. `makeSlideProof(host, o, ctx)`: four copies of one right-angled triangle inside a large square; a button slides them between two arrangements, one leaving a single tilted square empty and the other leaving two smaller squares empty. The next two lessons copy the first two. |
| Target misconception | Adding the two sides (c = a + b), stopping at c² without the square root, and taking the side that looks longest or slopes as the hypotenuse. No source claimed. |
| Terms | `hypotenuse`, `Pythagoras’ theorem`, `square root`, `right angle` |
| Not in this lesson | Finding a shorter side (next lesson). Testing for a right angle and triples (lesson 3). Trigonometry (Year 9). |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 6.

Fixed facts for card 13 (do not change): the relationship was used long before Pythagoras. A clay tablet from Mesopotamia (Plimpton 322, about 1800 BCE) lists whole-number side lengths that fit it; Indian texts (the Sulbasutras, about 800 to 500 BCE) state it for building altars; a Chinese text (the Zhoubi Suanjing) proves the 3, 4, 5 case with a diagram; Greek mathematicians, including Pythagoras (about 500 BCE) and Euclid (about 300 BCE), gave proofs.

## Cards

Section "Squares on the sides"
1. Hook: `pythPic` on a dot grid for a 3, 4, 5 triangle, with the two smaller squares' areas shown. What is the area of the tilted square? Typed. (The surround-and-subtract method from `irrationals-in-measurement` is offered as the hint.)
2. `[2P]` A second triangle with whole-number shorter sides whose tilted square is not a square number. Part 1: the area of the tilted square. Part 2, choices: the two smaller squares together are less than; equal to (right); more than the tilted square.
3. A right-angled triangle turned so that its right angle is at the top. Tap the hypotenuse. Plan for the side at the bottom.
4. `[B]` In a right-angled triangle, the square on the **hypotenuse** equals the sum of the squares on the other two sides: a² + b² = c².

Section "Finding the hypotenuse"
5. `makeSlideProof`: slide the four triangles. Choices: the empty space is the same in both pictures, so c² = a² + b² (right); larger in the second picture; smaller in the second picture.
6. `[2P]` Two shorter sides are given (a triple). Part 1: type c². Part 2: type c. Plan for the sum of the sides, and for c² given as c. This card surfaces the target misconception.
7. A different triple, drawn in another orientation. Type the hypotenuse.
8. Two shorter sides whose squares add to a number that is not a square. Type the hypotenuse to one decimal place.
9. `[B]` Square the two shorter sides, add, then take the **square root**. The hypotenuse is the longest side: check that your answer is longer than both of the others and shorter than their sum.

Section "Using it"
10. Choices: two shorter sides are given. Which of three lengths could be the hypotenuse? One equal to their sum; the right one; one shorter than the longer side.
11. A rectangular park with a diagonal path. Type the length of the path, then the win line gives how much shorter it is than walking two sides.
12. Two points on a grid, with the right-angled triangle between them drawn. Type the distance between the points.
13. Choices, using the fixed facts above: which statement is true? The relationship was known in Mesopotamia, India and China as well as in Greece (right); Pythagoras was the first person to use it; it was first found in the 1600s.
14. Choices: a triangle with no right angle and two sides labelled. Can a² + b² = c² give its third side? No, the theorem is for right-angled triangles (right); yes; yes, if c is the longest side.
15. Claims. "The hypotenuse of a triangle with shorter sides 6 and 8 is 14" (disagree). "The hypotenuse is always opposite the right angle" (agree). "If a² + b² is 50, then c is 50" (disagree).

## Finish
- The hypotenuse is opposite the right angle and is the longest side.
- a² + b² = c².
- Square, add, then take the square root.
- The theorem is only for right-angled triangles.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Do not use the shorter sides 2 and 2, where a + b and a × b and a² are all 4.

Written by the run, 1 Jan 2027. No two cards share a triangle; card 15's 6 and 8 (fixed in the card list) are used nowhere else.

1. Shorter sides 3 cm and 4 cm on a dot grid, squares of 9 cm² and 16 cm² shown. Answer 25 cm² (the 7 by 7 square around the tilted square, less four triangles of 6 cm²). Wrong: 49 (the square around it), 24 (the four triangles), 7 (the sides added), 12 (the sides multiplied), 5 (a side of the tilted square), 9 and 16 (a smaller square).
2. Shorter sides 2 cm and 3 cm, squares of 4 cm² and 9 cm². Part 1: answer 13 cm² (the 5 by 5 square, less four triangles of 3 cm²). Wrong: 25 (the square around it), 12 (the four triangles), 5 (sides added), 6 (sides multiplied), 4 and 9 (a smaller square). Part 2: equal to (4 + 9 = 13); the choices are less than, equal to, more than.
3. Shorter sides 3 and 6 (not labelled), the hypotenuse flat along the bottom and the right angle at the top. Answer: the bottom side. Wrong: the longer sloping side; the shorter sloping side.
5. The slide proof, drawn with shorter sides in the ratio 3 to 5 and labelled a, b, c only. Answer: the empty space stays the same (the third choice).
6. Shorter sides 5 cm and 12 cm. Part 1: c² = 169. Wrong: 17 (sides added), 289 (the sum squared), 60 (multiplied), 34 (each side doubled), 13 (c, not c²), 119 (subtracted). Part 2: c = 13 cm. Wrong: 169 (c² given as c), 84.5 (169 halved), 17 (sides added).
7. Shorter sides 20 m and 21 m. Answer 29 m. Wrong: 41 (sides added), 841 (c² given as c), 420.5 (841 halved), 420 (multiplied), 6.4 (subtracted, then the root). (numbers changed by the run: the triangle was 8 m and 15 m, answer 17 and c² = 289, straight after card 6, whose feedback says that 17 and 289 are wrong for its triangle)
8. Shorter sides 4 cm and 7 cm, answer to one decimal place. c² = 65, c = 8.06…, answer 8.1 cm. Wrong: 11 (sides added), 65 (no square root), 32.5 (65 halved), 8 (rounded to a whole number), 8.06 (not rounded to one place), 5.7 (subtracted, then the root).
10. Shorter sides 9 cm and 12 cm. Choices 10 cm, 15 cm, 21 cm. Answer 15 cm. Wrong: 10 (shorter than the 12 cm side), 21 (the sum).
11. A park 240 m by 70 m. Answer 250 m; walking two sides is 310 m, so the path is 60 m shorter. Wrong: 310 (sides added), 62,500 (no square root), 31,250 (halved), 229.6 (subtracted, then the root).
12. P(1, 1) and Q(7, 6) on a dot grid: 6 across and 5 up (not labelled), answer to one decimal place. c² = 61, c = 7.81…, answer 7.8 units. Wrong: 11 (sides added), 61 (no square root), 30.5 (halved), 8 (rounded to a whole number), 7.81 (not rounded to one place), 6 and 5 (a shorter side), 3.3 (subtracted, then the root).
13. The fixed facts. Answer: known in Mesopotamia, India and China as well as in Greece (the first choice).
14. Sides 7 cm and 9 cm with a 70° angle between them. Answer: no (the third choice). With a right angle the third side would be √130, about 11.4 cm; here it is about 9.3 cm.
15. Claims: 6 and 8 give 14 (disagree: 10); the hypotenuse is always opposite the right angle (agree); if a² + b² is 50 then c is 50 (disagree: c is about 7.1).

```python
from math import sqrt, cos, radians
# 1
assert 7 * 7 - 4 * (3 * 4 / 2) == 25 == 3 ** 2 + 4 ** 2
assert 25 not in [49, 24, 3 + 4, 3 * 4, 5, 9, 16]
# 2
assert 5 * 5 - 4 * (2 * 3 / 2) == 13 == 2 ** 2 + 3 ** 2
assert 13 not in [25, 12, 2 + 3, 2 * 3, 4, 9] and sqrt(13) != int(sqrt(13))
# 3
assert sqrt(3 ** 2 + 6 ** 2) > 6 > 3
# 6
assert 5 ** 2 + 12 ** 2 == 169 and sqrt(169) == 13
assert 169 not in [5 + 12, (5 + 12) ** 2, 5 * 12, 2 * 5 + 2 * 12, 13, 12 ** 2 - 5 ** 2] and [(5 + 12) ** 2, 12 ** 2 - 5 ** 2] == [289, 119]
assert 13 not in [169, 169 / 2, 5 + 12] and 169 / 2 == 84.5
# 7
assert 20 ** 2 + 21 ** 2 == 841 and sqrt(841) == 29
assert 29 not in [20 + 21, 841, 841 / 2, 20 * 21, round(sqrt(21 ** 2 - 20 ** 2), 1)] and round(sqrt(21 ** 2 - 20 ** 2), 1) == 6.4 and 841 / 2 == 420.5
assert not {29, 841, 41} & {17, 289, 13, 169}
# 8
assert 4 ** 2 + 7 ** 2 == 65 and round(sqrt(65), 1) == 8.1 and round(sqrt(65), 2) == 8.06
assert 8.1 not in [4 + 7, 65, 65 / 2, 8, 8.06, round(sqrt(7 ** 2 - 4 ** 2), 1)] and round(sqrt(7 ** 2 - 4 ** 2), 1) == 5.7
# 10
assert 9 ** 2 + 12 ** 2 == 15 ** 2 and 10 < 12 < 15 < 9 + 12 == 21
# 11
assert 240 ** 2 + 70 ** 2 == 62500 == 250 ** 2 and 240 + 70 == 310 and 310 - 250 == 60
assert 250 not in [310, 62500, 31250, 240, 70] and round(sqrt(240 ** 2 - 70 ** 2), 1) == 229.6
# 12
assert (7 - 1, 6 - 1) == (6, 5) and 6 ** 2 + 5 ** 2 == 61 and round(sqrt(61), 1) == 7.8 and round(sqrt(61), 2) == 7.81
assert 7.8 not in [6 + 5, 61, 61 / 2, 8, 7.81, 6, 5, round(sqrt(6 ** 2 - 5 ** 2), 1)] and round(sqrt(6 ** 2 - 5 ** 2), 1) == 3.3
# 14
assert round(sqrt(7 ** 2 + 9 ** 2), 1) == 11.4 and round(sqrt(7 ** 2 + 9 ** 2 - 2 * 7 * 9 * cos(radians(70))), 1) == 9.3
# 15
assert 6 ** 2 + 8 ** 2 == 100 and sqrt(100) == 10 != 6 + 8 and round(sqrt(50), 1) == 7.1
# no answer repeats on consecutive cards (card 2 part 1 and card 6 part 2 are both 13, four cards apart)
ans = [25, 13, 169, 13, 29, 8.1, 250, 7.8]
assert all(a != b for a, b in zip(ans, ans[1:]))
```
