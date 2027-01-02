# Brief: check-congruence (Level Check)

| | |
|---|---|
| Title | Level Check: Congruence |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP01 |
| Unit | Congruence. Lessons: `congruent-shapes`, `congruence-sss-and-sas`, `congruence-asa-and-rhs`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take `pairPic`, `makeFit` and helpers from the three lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Nine new questions, interleaved (Rohrer and Taylor 2007). Questions 2, 4, 6 and 8 surface the target misconceptions. The run chooses the shapes; they must differ from the ones in the three lessons.

## Questions
1. `from: congruent-shapes`. Choose all that apply: which of five shapes are congruent to shape A?
2. `from: congruence-asa-and-rhs`. Choices: two triangles with the same three angles. Must they be congruent? No (right).
3. `from: congruence-sss-and-sas`. Choices: two triangles marked with three pairs of equal sides. Which test shows they are congruent?
4. `from: congruent-shapes`. Two congruent quadrilaterals, one turned. Type the side marked `?`. Plan for the side in the same place on the page.
5. `from: congruence-asa-and-rhs`. Four pairs of marked triangles. For each: SSS, SAS, ASA, RHS, or not enough.
6. `from: congruence-sss-and-sas`. Choices: two sides and an angle that is not between them. Enough for congruence? No (right).
7. `from: congruent-shapes`. Choices: triangle DEF is congruent to triangle XYZ. Which angle equals angle E?
8. `from: congruence-sss-and-sas`. Two named sides of a triangle. Tap their included angle.
9. `from: congruence-asa-and-rhs`. Two right-angled triangles with equal hypotenuses and one pair of equal sides. One has its third side labelled. Type the third side of the other.

## Numbers
The run chooses the shapes and writes this section (cards/batch-4/README.md): one line per question, then a python block of asserts.

Chosen by the run (3 Jan 2027). Every shape is drawn to scale from these numbers. None of them is used in the three lessons. Sides with tick marks and angles with bare arcs have no sizes printed.

1. On a grid: A is a parallelogram 2 squares along the bottom and 2 squares high, its top 1 square to the right of its bottom. B is A after a quarter turn, D is A turned over, F is A turned over and given a quarter turn (all congruent to A). C is A with every side 1.5 times as long; E has the same base and height as A but its top is 2 squares to the right (the same area, longer sloping sides). Right: B, D and F. Wrong: C (the same shape, larger), E (the same base, height and area), leaving out D or F (a copy that is turned over).
2. Cam's triangle has angles of 35°, 65° and 80°; Dee's has the same three angles. Right: no. Wrong: yes. (The Why? panel draws the triangle with a 4 cm and with a 7 cm side between the 35° and 65° angles.)
3. Two triangles with sides in the ratio 10 : 7 : 5 (numbers changed by the run: with 10 : 8 : 5 one unmarked angle was 98° and looked like a right angle, and RHS is a choice; the angles are now about 112°, 41° and 28°), marked with one, two and three ticks; the second is turned over and turned 150°. Right: SSS. Wrong: SAS, ASA, RHS.
4. Quadrilateral ABCD with AB = 8 cm, BC = 4 cm, CD = 7 cm, DA = 6 cm and a right angle at A (the other angles are about 70°, 129° and 71°, so none looks like a right angle). The copy is turned so that the side that matches CD lies along the bottom. Answer 7. Wrong: 8 (the bottom side of ABCD, the side in the same place on the page), 6 (DA), 4 (BC), 25 (the perimeter).
5. Pair A: two sides in the ratio 3 : 1.8 and the 110° angle between them (SAS; numbers changed by the run: with 3.4 : 2.6 and 50° the third angle was 81° and the triangle looked isosceles). Pair B: right-angled, sides in the ratio 3 : 4 : 5, the hypotenuse and the longer of the other sides marked (RHS). Pair C: two right-angled triangles with equal hypotenuses, √13 units, and nothing else marked; their other sides are 3 and 2 in one and 3.4 and 1.2 in the other (not enough). Pair D: angles of 40° and 65° and the side between them (ASA).
6. Leo's triangle: a 10 cm side, a 6 cm side and a 25° angle opposite the 6 cm side (numbers changed by the run: with 9 cm, 6 cm and 35° the angle between the two given sides was 86° and the triangle looked right-angled; it is now 110°). Two triangles fit these facts: the third side is 13.3 cm or 4.8 cm. Right: no, the 25° angle is not the included angle. Wrong: yes, SAS; yes, any three measurements.
7. Triangle DEF is congruent to triangle XYZ (the brief's letters). Right: angle Y. Wrong: angle X, angle Z.
8. Triangle KLM with KL = 7 cm and KM = 5 cm (LM = 6 cm, not printed). Right: the angle at K. Wrong: the angle at L, the angle at M.
9. Two right-angled triangles with sides of 9 cm, 12 cm and 15 cm. The hypotenuse has one tick and the 9 cm side two ticks. All three sides of the first are labelled (with only the third side labelled, the one number on the page would be the answer); the second is turned over and turned so that its third side lies along the bottom, where the first has its 9 cm side. Answer 12. Wrong: 9 (the side in the same place on the page), 15 (the hypotenuse), 6 (15 − 9), 24 (15 + 9), 36 (the perimeter).

```python
from math import sin, cos, sqrt, radians, degrees, acos, hypot, isclose

def sides(pts):
    n = len(pts)
    return sorted(round(hypot(pts[(i + 1) % n][0] - pts[i][0], pts[(i + 1) % n][1] - pts[i][1]), 6) for i in range(n))
def area2(pts):                                   # twice the signed area: the sign is the way round the corners go
    n = len(pts)
    return sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n))
def diags(pts): return sorted([round(hypot(pts[2][0] - pts[0][0], pts[2][1] - pts[0][1]), 6), round(hypot(pts[3][0] - pts[1][0], pts[3][1] - pts[1][1]), 6)])
def same(p, q): return sides(p) == sides(q) and diags(p) == diags(q)      # congruent quadrilaterals
def quarter(pts): return [(y, -x) for x, y in pts]
def flip(pts): return [(-x, y) for x, y in pts]
def angle(p, q, r):
    a = (p[0] - q[0], p[1] - q[1]); b = (r[0] - q[0], r[1] - q[1])
    return degrees(acos((a[0] * b[0] + a[1] * b[1]) / hypot(*a) / hypot(*b)))

# 1: B, D and F are congruent to A; C and E are not. D and F need a reflection, B does not.
A = [(0, 0), (2, 0), (3, 2), (1, 2)]
B = quarter(A); C = [(1.5 * x, 1.5 * y) for x, y in A]; D = flip(A); E = [(0, 0), (2, 0), (4, 2), (2, 2)]; F = quarter(D)
assert same(A, B) and same(A, D) and same(A, F) and not same(A, C) and not same(A, E)
assert area2(B) > 0 and area2(D) < 0 and area2(F) < 0 and area2(A) > 0
assert abs(area2(E)) == abs(area2(A)) and sides(E) != sides(A)          # E: the same area, different sides
assert abs(area2(C)) == 2.25 * abs(area2(A))
# A has no line of symmetry, so a copy that is turned over cannot be had by turning alone: its sloping side leans one way only
assert A[3][0] - A[0][0] == 1 and D[3][0] - D[0][0] == -1
# 2: the three angles of a triangle, all different; two sizes in the Why? panel
assert 35 + 65 + 80 == 180 and len({35, 65, 80}) == 3 and 4 != 7
# 3: a triangle (the two shorter sides reach), scalene and not right-angled
assert 7 + 5 > 10 and len({10, 7, 5}) == 3
t3 = [degrees(acos((b * b + c * c - a * a) / (2 * b * c))) for a, b, c in ((10, 7, 5), (7, 5, 10), (5, 10, 7))]
assert [round(v) for v in t3] == [112, 41, 28] and all(abs(v - 90) > 15 for v in t3)
# 4: the quadrilateral closes with these four sides, and only the angle at A is near a right angle
L = hypot(8, 6); a = (16 - 49 + L * L) / (2 * L); ht = sqrt(16 - a * a); u = (-8 / L, 6 / L)
Cq = (8 + u[0] * a + u[1] * ht, u[1] * a - u[0] * ht); Aq, Bq, Dq = (0, 0), (8, 0), (0, 6)
assert isclose(hypot(Cq[0] - 8, Cq[1]), 4) and isclose(hypot(Cq[0], Cq[1] - 6), 7)
angs = [angle(Aq, Bq, Cq), angle(Bq, Cq, Dq), angle(Cq, Dq, Aq)]
assert isclose(sum(angs), 270) and [round(v) for v in angs] == [70, 129, 71] and all(abs(v - 90) > 15 for v in angs)
assert len({8, 4, 7, 6}) == 4 and 7 not in (8, 6, 4, 8 + 4 + 7 + 6) and 8 + 4 + 7 + 6 == 25
# 5: pair B is right-angled; pair C's two triangles have equal hypotenuses and are not congruent; pair D's third angle
assert isclose(hypot(3.2, 2.4), 4.0) and isclose(3.2 / 2.4, 4 / 3)
assert isclose(hypot(3, 2), hypot(3.4, 1.2)) and isclose(3 * 3 + 2 * 2, 13) and sorted([3, 2]) != sorted([3.4, 1.2])
assert 180 - 40 - 65 == 75
a3 = sqrt(3 * 3 + 1.8 * 1.8 - 2 * 3 * 1.8 * cos(radians(110)))       # pair A: the third side, and the other two angles
pa = [degrees(acos((a3 * a3 + 9 - 1.8 * 1.8) / (2 * a3 * 3))), degrees(acos((a3 * a3 + 1.8 * 1.8 - 9) / (2 * a3 * 1.8)))]
assert round(a3, 1) == 4.0 and [round(v) for v in pa] == [25, 45] and isclose(sum(pa) + 110, 180)
# 6: two triangles fit a 10 cm side, a 6 cm side and 25 degrees opposite the 6 cm side
assert 10 * sin(radians(25)) < 6 < 10
mid = 10 * cos(radians(25)); root = sqrt(36 - (10 * sin(radians(25))) ** 2)
assert round(mid + root, 1) == 13.3 and round(mid - root, 1) == 4.8
for d in (mid + root, mid - root):                 # each has the 6 cm side opposite the 25 degree angle
    assert isclose(hypot(d * cos(radians(25)) - 10, d * sin(radians(25))), 6)
far = (mid + root) * cos(radians(25)), (mid + root) * sin(radians(25))      # the triangle on the card: no angle near a right angle
b6 = angle((0, 0), (10, 0), far); c6 = angle((0, 0), far, (10, 0))
assert round(b6) == 110 and round(c6) == 45 and abs(b6 - 90) > 15 and abs(c6 - 90) > 15
# 7: E is the second letter of DEF and Y the second letter of XYZ
assert 'XYZ'['DEF'.index('E')] == 'Y'
# 8: KL and KM share the letter K; the triangle closes
assert set('KL') & set('KM') == {'K'} and 5 + 6 > 7
# 9: a right-angled triangle; the third side differs from every planned wrong answer
assert 9 * 9 + 12 * 12 == 15 * 15 and 12 not in (9, 15, 15 - 9, 15 + 9, 9 + 12 + 15) and 9 + 12 + 15 == 36
```
