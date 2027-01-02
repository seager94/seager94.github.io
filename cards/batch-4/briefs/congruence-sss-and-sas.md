# Brief: congruence-sss-and-sas

| | |
|---|---|
| Title | Congruent triangles: SSS and SAS |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP01 ("identify the conditions for congruence ... of triangles"), elaboration 3 (sufficient conditions to establish that 2 triangles are congruent). SA: "Comparison of the measure of sides and angles between 2 triangles can establish a relationship of congruence or similarity from which unknown measures can be deduced". |
| Unit | Congruence, lesson 2 of 3 |
| Copy from | `building-triangles` (`makeStrips`); `is-it-a-right-angle` (`makeOpen`: two sides and the angle between them); `congruent-shapes` (`pairPic`, `makeFit`); `angles-in-a-triangle` (`triAnglePic`); `makeOrder` in `backtracking`; `makePick` in `index-laws`. |
| New components | `makeTwin(host, o, ctx)`: the student builds a triangle from given facts (three sides with `makeStrips`; two sides and an angle with `makeOpen`) beside a "partner's" triangle built from the same facts and drawn turned or flipped. A button lays one on the other to show whether they must fit. When the facts allow two different triangles (two sides and an angle that is not between them), both are shown. |
| Target misconception | Thinking all six measurements are needed, and using two sides with an angle that is not between them. No source claimed. |
| Terms | `congruent`, `included angle`, `corresponding sides` |
| Not in this lesson | ASA and RHS (next lesson). Formal two-column proofs. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "Three sides"
1. Hook: two students each make a triangle from strips of the same three lengths. Choices: must their triangles be congruent? Yes (right); only if they start with the same strip; no.
2. `makeTwin` with three sides: build the triangle and lay it on the partner's. The check is the fit.
3. `[2P]` Two triangles with three pairs of equal sides shown by tick marks. Part 1, choices: are they congruent? Yes (right). Part 2, choices: the reason is SSS (right); SAS; they look the same.
4. `[B]` SSS: if the three sides of one triangle equal the three sides of another, the triangles are **congruent**. You do not need to measure any angles.

Section "Two sides and the angle between"
5. `makeOpen` with two sides and the angle between them set to a stated size. Choices: how many different lengths can the third side have? One (right); two; any length.
6. Choices: two triangles with two pairs of equal sides and the angles between them equal. They are congruent by SAS (right); congruent by SSS; there is not enough information.
7. `makeTwin` with two sides and an angle that is not between them: two different triangles appear. Choices: must two triangles with these facts be congruent? No (right); yes. This card surfaces the target misconception.
8. `[2P]` Part 1: three pairs of marked triangles. For each: SSS, SAS, or not enough. Part 2: for the SAS pair, one angle of the first triangle is given; type the matching angle of the second.
9. `[B]` SAS: two sides and the **included angle**, the angle between those two sides.

Section "Using congruence"
10. A kite cut by its long diagonal into two triangles. The diagonal is a side of both. One angle is given. Type the matching angle in the other triangle (SSS).
11. A triangle with two named sides. Tap their included angle.
12. Choices: two triangles share a side. Which fact comes for free? The shared side is equal in both (right); the two triangles have equal areas; all the angles are equal.
13. Put the steps of an argument in order: three statements of equal parts, the name of the test, the conclusion.
14. Choices: why does a triangular frame made of three rods never change shape? Three side lengths fix one triangle: SSS (right); triangles have the fewest sides; the rods are stiff.
15. Claims. "You need to check all three sides and all three angles to know two triangles are congruent" (disagree). "Two sides and any equal angle are enough" (disagree). "Three equal sides are enough" (agree).

## Finish
- SSS: three sides.
- SAS: two sides and the included angle.
- The angle in SAS must be between the two sides.
- Once triangles are congruent, all their matching parts are equal.

## Numbers
The run chooses the triangles and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. For card 7 choose lengths and an angle that really give two triangles, and show both sets of measurements here.

Chosen by the run (2 Jan 2027). Every triangle is scalene and drawn to scale from these numbers. Sides with tick marks have no lengths printed.

1. Ava's and Ben's strips: 5 cm, 7 cm and 9 cm. Right: the triangles must be congruent. Wrong: the same strips make different shapes; only if they start with the same strip.
2. `makeTwin`, three sides: strips of 4 cm, 6 cm and 8 cm (the 8 cm strip flat). The partner's triangle is the same one turned over and turned 104°. The answer is the fit.
3. A triangle with sides in the ratio 8 : 7 : 5, marked with one, two and three ticks, and a copy turned over and turned 215°. Part 1: yes, congruent. Wrong: no; not enough information. Part 2: three pairs of sides (side, side, side). Wrong: they look the same; side, angle, side.
5. `makeOpen`: strips of 6 cm and 4 cm on a hinge, to be set at 50°. The third side is then 4.6 cm. Right: one length. Wrong: two; any length.
6. Two triangles, each with a 7 cm side and a 5 cm side meeting at 40°. Right: congruent, two pairs of sides and the angles between them. Wrong: SSS; not enough information.
7. `makeTwin`, two sides and an angle not between them: an 8 cm side, a 30° angle at one end of it and a 5 cm side from the other end. Two triangles: third side 9.9 cm (other angles 96.9° and 53.1°) and third side 3.9 cm (other angles 23.1° and 126.9°). The partner's is the smaller one. Right: no. Wrong: yes.
8. Pair A: angles 80°, 35° and 65°, with the two sides that meet at the 80° corner marked, and that angle (SAS). Pair B: sides in the ratio 7 : 4 : 5, with the first and third marked and the angle between the first and second (not enough). Pair C: sides in the ratio 36 : 33 : 21, all marked (SSS). Part 2: pair A with 80° and 35° written in the yellow triangle; the purple copy is turned over and turned 270°, so the angle marked ? is at its top, where the yellow triangle has its 65° corner; it matches the 35°. Answer 35. Wrong: 65 (the third angle, and the same place on the page), 80 (the included angle), 115, 100, 145, 180.
10. Kite ABCD with AB = AD and CB = CD, cut by AC. Angle BAC = 40°, angle BCA = 25°, angle ABC = 115°. The angle marked ? is ADC. Answer 115. Wrong: 40, 25 (the third angle), 65 (180 − 115), 140, 155, 80 (the kite's angle at A), 230.
11. Triangle PQR with PR = 6 cm and QR = 9 cm (PQ is 8 cm, not labelled). Answer: the angle at R. Wrong: P, Q.
12. Triangles ABC and ADC on the same side AC, with A(0, 0), B(2.6, 2.7), C(8, 0.9), D(5.2, −2.2): not congruent and of different areas. Right: AC is the same length in both. Wrong: equal areas; all angles equal.
13. AB and CD cross at M, the midpoint of both. Steps: AM = BM, CM = DM, angle AMC = angle BMD (any order), then SAS, then the conclusion.
14. A frame of three rods. Right: three side lengths fix one triangle (SSS). Wrong: fewest sides; the rods are stiff.
15. Claims: all six measurements are needed (disagree with Ava); two sides and any angle (disagree with Ben); three sides are enough (agree with Cam).

```python
from math import sqrt, sin, cos, acos, asin, radians, degrees, isclose, dist

def tri_ok(a, b, c): return a + b > c and a + c > b and b + c > a and len({a, b, c}) == 3   # a scalene triangle
def third(a, b, deg): return sqrt(a * a + b * b - 2 * a * b * cos(radians(deg)))
def angle(opp, p, q): return degrees(acos((p * p + q * q - opp * opp) / (2 * p * q)))       # the angle opposite `opp`

# 1, 2, 3: three lengths that make a triangle, all different, and no two cards with the same numbers
assert tri_ok(5, 7, 9) and tri_ok(4, 6, 8) and tri_ok(8, 7, 5)
assert len({(5, 7, 9), (4, 6, 8), (5, 7, 8)}) == 3
assert 8 == max(4, 6, 8)                                       # card 2: the flat strip is the longest
# 5: one third side at 50 degrees, and it is not a number in the prompt
t5 = third(6, 4, 50)
assert round(t5, 1) == 4.6 and 4.6 not in (6, 4, 50)
assert round(third(6, 4, 48), 1) != 4.6 and round(third(6, 4, 52), 1) != 4.6   # the slider moves in steps of 2 degrees
# 6: two sides and the included angle give one triangle; the third side is not 7 or 5
assert tri_ok(7, 5, round(third(7, 5, 40), 2)) and 4 < third(7, 5, 40) < 5
# 7: two triangles from an 8 cm side, a 30 degree angle at one end and a 5 cm side from the other end
assert 8 * sin(radians(30)) < 5 < 8                            # the 5 cm side reaches the line twice
root = sqrt(5 * 5 - (8 * sin(radians(30))) ** 2)
far, near = 8 * cos(radians(30)) + root, 8 * cos(radians(30)) - root
assert round(far, 1) == 9.9 and round(near, 1) == 3.9 and isclose(root, 3)
for t in (far, near):                                          # both have the 5 cm side and the 30 degree angle
    assert isclose(third(8, t, 30), 5)
assert round(angle(far, 8, 5), 1) == 96.9 and round(angle(near, 8, 5), 1) == 23.1
assert round(angle(8, far, 5), 1) == 53.1 and round(angle(8, near, 5), 1) == 126.9
assert not isclose(far, near)                                  # so the two triangles are not congruent
# 8: pair A's angles; the answer and the planned wrong answers
assert 80 + 35 + 65 == 180 and 35 not in (80, 65, 180 - 65, 180 - 80, 180 - 35, 180)
assert tri_ok(7, 4, 5) and tri_ok(36, 33, 21)
# 10: the kite
assert 40 + 25 + 115 == 180 and 115 not in (40, 25, 180 - 115, 180 - 40, 180 - 25, 2 * 40, 2 * 115)
# 11: PQR
assert tri_ok(8, 9, 6)
# 12: the two triangles on AC are not congruent and have different areas
A, B, C, D = (0, 0), (2.6, 2.7), (8, 0.9), (5.2, -2.2)
def area(p, q, r): return abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1])) / 2
assert not isclose(area(A, B, C), area(A, D, C), rel_tol=0.1)
assert sorted(round(x, 2) for x in (dist(A, B), dist(B, C))) != sorted(round(x, 2) for x in (dist(A, D), dist(D, C)))
# 13: M is the midpoint of AB and of CD, and the two triangles are congruent (SAS)
A3, B3, C3, D3 = (-5, 0.9), (5, -0.9), (-2.6, -2), (2.6, 2)
assert isclose(dist(A3, (0, 0)), dist(B3, (0, 0))) and isclose(dist(C3, (0, 0)), dist(D3, (0, 0))) and isclose(dist(A3, C3), dist(B3, D3))
assert not isclose(dist(A3, (0, 0)), dist(C3, (0, 0)))
```

