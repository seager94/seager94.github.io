# Brief: congruence-asa-and-rhs

| | |
|---|---|
| Title | Congruent triangles: ASA and RHS |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP01, elaborations 3 (sufficient conditions for congruent triangles) and 4 (logical reasoning and tests for congruence in problems and proofs involving plane shapes). SA: as for `congruence-sss-and-sas`. |
| Unit | Congruence, lesson 3 of 3 |
| Copy from | `congruence-sss-and-sas` (`makeTwin`); `congruent-shapes` (`pairPic`); `angles-in-a-triangle` (`triAnglePic`); `finding-a-shorter-side` for the right-angled case; `makeOrder` in `backtracking`. |
| New components | `makeTwin` gains two modes: one side with an angle at each end, and a right angle with the hypotenuse and one other side. |
| Target misconception | Taking three equal angles as proof of congruence. No source claimed. |
| Terms | `congruent`, `included angle`, `hypotenuse`, `right angle` |
| Not in this lesson | Similar triangles (next unit), where equal angles are what matters. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "Angles and a side"
1. Hook: two triangles with the same three angles, drawn so that their sizes cannot be compared until a button lays one on the other. Choices: must they be congruent? No, they can be different sizes (right); yes. This card surfaces the target misconception.
2. `makeTwin` with one side and an angle at each end. Build it and lay it on the partner's. The check is the fit.
3. `[2P]` Two triangles with two pairs of equal angles and the sides between them equal. Part 1, choices: congruent? Yes (right). Part 2, choices: the reason is ASA (right); SAS; AAA.
4. `[B]` ASA: two angles and a matching side. Three angles alone fix the shape of a triangle but not its size.

Section "The side must match"
5. Choices: two triangles with two pairs of equal angles and a pair of equal sides that are not between them but are in matching positions. Congruent? Yes: the third angles are equal too, by the angle sum (right); no; not enough information.
6. Choices: two triangles with the same two angles and one equal side that is opposite a different angle in each. Must they be congruent? No (right); yes.
7. `makeTwin` with a right angle, a hypotenuse and one other side. Choices: how many different triangles fit? One (right); two.
8. `[2P]` Part 1: four pairs of marked triangles. For each: SSS, SAS, ASA, RHS, or not enough. Part 2: for the RHS pair, type the third side (Pythagoras’ theorem).
9. `[B]` RHS: a **right angle**, the **hypotenuse** and one other side. The four tests are SSS, SAS, ASA and RHS.

Section "Reasoning with the tests"
10. Choices: two triangles with two pairs of equal sides and a pair of equal angles that are not between them. Congruent by SAS; not enough information (right); congruent by ASA.
11. A triangle with two equal sides and its height drawn to the third side, making two right-angled triangles. The third side's length is given. Type the length of half of it. The win line: the two triangles are congruent by RHS, so the height cuts that side in half.
12. Put the steps of that argument in order.
13. A written argument that ends "so the triangles are congruent (AAA)". Tap the step that is wrong.
14. Choices: two triangles are known to have two pairs of equal angles. Which one extra fact would prove them congruent? A pair of matching sides equal (right); the third angles equal; that they look the same size.
15. Claims. "Triangles with the same three angles are congruent" (disagree). "RHS needs the hypotenuse and one other side of two right-angled triangles to match" (agree). "Two angles and a matching side are enough" (agree).

## Finish
- ASA: two angles and a matching side.
- RHS: right angle, hypotenuse, one other side.
- Three equal angles do not make triangles congruent.
- Four tests: SSS, SAS, ASA, RHS.

## Numbers
The run chooses the triangles and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.

Chosen by the run (2 Jan 2027). Every triangle is drawn to scale from these numbers, except on card 1 before the button is pressed (the picture says so). Sides with tick marks and angles with bare arcs have no sizes printed.

1. Ava's and Ben's triangles: angles of 40°, 60° and 80° in both, shown the same size and marked "Not drawn to scale". To scale, the side between the 40° and 60° angles is 4 cm in Ava's and 7 cm in Ben's. Right: no, they can be different sizes. Wrong: yes.
2. `makeTwin`, one side and the angle at each end: a 7 cm side with 50° at its left end and 60° at its right end (the third angle is 70°). The partner's triangle is the same one turned over and turned 110°. The answer is the fit.
3. A triangle with angles of 50° and 75° (one arc, two arcs; the third angle is 55°) and the side between them (one tick), and a copy turned over and turned 140°. Part 1: yes, congruent. Wrong: no; not enough information. Part 2: ASA. Wrong: SAS; AAA.
5. Two triangles, each with angles of 35° and 100° and a 6 cm side opposite the 35° angle. The third angle is 45°. Right: congruent (the third angles are equal too). Wrong: no; not enough information.
6. Two triangles with angles of 40° and 75° (third angle 65°). In the first the 5 cm side is opposite the 40° angle (its other sides are 7.5 cm and 7.0 cm); in the second it is opposite the 75° angle (other sides 3.3 cm and 4.7 cm). Right: no. Wrong: yes.
7. `makeTwin`, a right angle, the hypotenuse and one other side: hypotenuse 10 cm, other side 6 cm (third side 8 cm, not printed on the card). Right: one triangle. Wrong: two.
8. Pair A: angles 45° and 70° and the side between them (ASA). Pair B: right-angled, sides in the ratio 8 : 15 : 17, hypotenuse and the shorter side marked (RHS). Pair C: angles 50°, 60°, 70° all marked, the second triangle 0.72 times the size (not enough). Pair D: two sides in the ratio 3.4 : 2.7 and the 55° angle between them (SAS). Part 2: pair B with hypotenuse 17 cm and a side of 8 cm printed; the side marked ? is the third side. Answer 15. Wrong: 8 (the other marked side), 17, 9 (17 − 8), 25 (17 + 8), 225 (no square root), 19 (√353 = 18.8, adding the squares).
10. Two triangles with sides in the ratio 7 : 4 : 5; the 7 and 5 sides marked, and the angle between the 7 and 4 sides. Right: not enough information. Wrong: SAS; ASA.
11. Triangle ABC with AB = AC = 13 cm and BC = 10 cm; the height AD (12 cm, not printed). Answer: BD = 5. Wrong: 10 (all of BC), 13, 12 (the height), 3 (13 − 10), 6.5 (half of 13).
12. The steps for card 11: the right angles at D, AB = AC, AD = AD (any order), then congruent by RHS, then BD = CD.
13. Triangles ABC and DEF with angles of 50° and 60° at A, B and at D, E; DEF is 0.7 times the size. Step 4, "congruent (AAA)", is the wrong one.
14. Right: a pair of matching sides are equal. Wrong: the third angles are equal; they look the same size.
15. Claims: the same three angles (disagree with Dee); RHS needs equal hypotenuses and one other pair of sides (agree with Leo); two angles and a matching side (agree with Mia).

```python
from math import sin, cos, sqrt, radians, isclose

def third(a, b): return 180 - a - b
def opp(side, a_opp, a_other): return side * sin(radians(a_other)) / sin(radians(a_opp))   # sine rule

# 1: the same angles, two sizes
assert 40 + 60 + 80 == 180 and 4 != 7
# 2: one triangle from a side and the angles at its ends; scalene; the slider moves in steps of 2 from 20 to 90
assert third(50, 60) == 70 and len({50, 60, 70}) == 3 and 50 % 2 == 0 and 60 % 2 == 0 and 20 <= 50 <= 90 and 20 <= 60 <= 90
assert opp(7, 70, 60) < 7.2 and opp(7, 70, 50) < 7.2          # the arms (7.2 cm) reach the point where they cross
# 3
assert third(50, 75) == 55 and len({50, 75, 55}) == 3          # scalene
# 5: the third angle, and the 6 cm side then lies between the 100 and 45 degree angles
assert third(35, 100) == 45
# 6: same angles, the 5 cm side opposite different angles, so different sizes
assert third(40, 75) == 65
big = [opp(5, 40, 75), opp(5, 40, 65)]; small = [opp(5, 75, 40), opp(5, 75, 65)]
assert [round(x, 1) for x in big] == [7.5, 7.0] and [round(x, 1) for x in small] == [3.3, 4.7]
assert not isclose(max(big + [5]), max(small + [5]))
# 7: one triangle; its third side
assert sqrt(10 ** 2 - 6 ** 2) == 8 and 10 > 6
# 8
assert third(45, 70) == 65 and third(50, 60) == 70 and 8 ** 2 + 15 ** 2 == 17 ** 2
assert sqrt(17 ** 2 - 8 ** 2) == 15
assert 15 not in (8, 17, 17 - 8, 17 + 8, 17 ** 2 - 8 ** 2, round(sqrt(17 ** 2 + 8 ** 2)))
# 10: the marked angle (between the 7 and 4 sides) is not between the marked sides (7 and 5), and is not a right angle
assert 7 < 4 + 5 and 4 ** 2 + 7 ** 2 != 5 ** 2 and 4 ** 2 + 5 ** 2 != 7 ** 2
# 11
assert sqrt(13 ** 2 - 5 ** 2) == 12 and 10 / 2 == 5
assert 5 not in (10, 13, 12, 13 - 10, 13 / 2)
# 13
assert third(50, 60) == 70
```

