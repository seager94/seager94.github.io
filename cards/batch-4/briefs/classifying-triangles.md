# Brief: classifying-triangles

| | |
|---|---|
| Title | Classifying triangles |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP02, elaboration 3 (side and angle properties of scalene, isosceles, equilateral, right-angled, acute and obtuse triangles, using geometric conventions). SA: "Shapes can be classified and compared by their geometrical properties". |
| Unit | Classifying shapes, lesson 2 of 4 |
| Copy from | `angles-in-a-triangle` (`triAnglePic`: triangles to scale with arcs and tick marks); `makePick` in `index-laws`; `makeMatch` in `factorised-form`. |
| New components | `makeGeo(host, o, ctx)`: a pegboard (a square grid of dots at least 32 px apart) with a triangle whose three corners the student moves from dot to dot. Side lengths and angles are worked out from the dots and can be shown; `classify(points)` returns the side name and the angle name, allowing for rounding, so a check can ask for a kind of triangle and accept any that fits. The next lesson extends it to four corners. |
| Target misconception | Naming a triangle from its usual picture (an isosceles triangle "stands on its base"; a right angle is at the bottom-left), and treating the side names and the angle names as rivals so that a triangle gets only one. No source claimed. |
| Terms | `scalene triangle`, `isosceles triangle`, `equilateral triangle`, `acute angle`, `obtuse angle`, `right angle` |
| Not in this lesson | Angle calculations beyond the angle sum (see `angles-in-a-triangle`). Congruence (Year 8). |

Scored cards: 13. Bridges: 2. Two-part: cards 7, 12.

Draw most triangles turned or tilted. No more than two cards may show an isosceles triangle with a level base or a right angle at the bottom-left.

## Cards

Section "By sides"
1. Hook: three tilted triangles with their side lengths labelled. Tap the one with exactly two equal sides.
2. Match three triangles (tick marks, no lengths) to scalene, isosceles and equilateral.
3. Choices: an isosceles triangle lying on one of its equal sides. It is scalene; isosceles (right); neither, because its base is not level. This card surfaces the target misconception.
4. `[B]` By sides: **scalene** (no equal sides), **isosceles** (two equal sides), **equilateral** (three equal sides). Matching tick marks show equal sides.

Section "By angles"
5. Match three triangles to acute-angled, right-angled and obtuse-angled.
6. A right-angled triangle tilted so the right angle is at the top. Tap the right angle.
7. `[2P]` Two angles of a triangle are given, one of them obtuse and the two smaller ones equal. Part 1: type the third angle. Part 2: choose both names that fit (one from sides, one from angles).
8. `[B]` Every triangle has two names: one from its sides and one from its angles. For example, a right-angled isosceles triangle.

Section "Both at once"
9. Three triangles with side lengths and angles. For each, pick its side name and its angle name.
10. `makeGeo`: make a right-angled isosceles triangle.
11. `makeGeo`: make an obtuse-angled scalene triangle.
12. `[2P]` Part 1, choices: can a triangle be right-angled and equilateral? No, each angle of an equilateral triangle is 60° (right); yes; only a large one. Part 2, choices: can a triangle be obtuse-angled and isosceles? Yes (right), and one is shown on a win.
13. A triangle with its three angles given, two of them equal, and no tick marks. Tap the two sides that are equal.
14. Three statements, each always, sometimes or never true: an equilateral triangle is acute-angled (always); an isosceles triangle is right-angled (sometimes); a scalene triangle has two equal angles (never).
15. Claims. "This triangle cannot be isosceles because it is lying on its side" (disagree). "A triangle with angles 90°, 45° and 45° is right-angled and isosceles" (agree). "A triangle is either isosceles or obtuse-angled, not both" (disagree).

## Finish
- Side names: scalene, isosceles, equilateral.
- Angle names: acute-angled, right-angled, obtuse-angled.
- Every triangle has one name of each kind.
- The name comes from the properties, not from which way up the triangle is.

## Numbers
Chosen by the run (28 Dec 2026). Every triangle is drawn to scale from the sides or angles given here. Angles on cards 6 and 9 are rounded to the nearest degree and the 7.7 cm on card 9 to one decimal place; card 9 says so.

1. A: 6, 6, 6 cm (equilateral, turned). B: 7, 4, 7 cm (isosceles, leaning). C: 5, 7, 6 cm (scalene, standing on a level side). Answer B. Wrong: A (three equal sides, not exactly two), C (the usual picture of an isosceles triangle).
2. A: sides 6, 6, 9 with one tick on each equal side. B: sides 5, 7, 9 with one, two and three ticks. C: sides 6, 6, 6 with one tick each. Answer: scalene B, isosceles A, equilateral C.
3. Sides 8, 5, 8 cm, lying on an 8 cm side. Answer: isosceles. Wrong: scalene; neither, because its base is not level.
5. A: 30°, 40°, 110°. B: 50°, 60°, 70°. C: 35°, 55° and a right angle (square mark). Answer: acute-angled B, right-angled C, obtuse-angled A. Wrong: A as acute-angled (it has two acute angles).
6. Sides 10, 6, 8 (not labelled), the 10 side level at the bottom, so the right angle is at the top. The other angles are about 37° and 53°. Answer: the top corner. Wrong: either bottom corner.
7. Angles 104° and 38°. Part 1: 180 − 104 − 38 = 38. Wrong: 142 (the sum), 76 (180 − 104), 66 (104 − 38), 104. The brief's idea (the two smaller angles are equal) makes the answer equal to the given 38°: see the note for Sam in the log. Part 2: isosceles and obtuse-angled. Wrong: scalene, equilateral, acute-angled, right-angled, or not one name of each kind.
9. A: 7.7, 5, 5 cm with 40°, 40°, 100° (isosceles, obtuse-angled). B: 8, 6, 10 cm with 37°, 53° and a right angle (scalene, right-angled). C: 5, 7, 7 cm with 69°, 69°, 42° (isosceles, acute-angled).
10. Pegboard 7 dots by 5. Start (1,1), (5,1), (2,4): acute-angled scalene. Any right-angled isosceles triangle is accepted. Show me: (1,2), (3,4), (3,0), with sides 2.8, 4, 2.8 units and angles 90°, 45°, 45°.
11. Start (1,1), (5,1), (3,4): acute-angled isosceles. Any obtuse-angled scalene triangle is accepted. Show me: (1,1), (4,1), (6,3), with sides 3, 2.8, 5.4 units and angles 22°, 135°, 23°.
12. Part 1: no, each angle of an equilateral triangle is 180 ÷ 3 = 60°. Wrong: yes; only a large one. Part 2: yes; the triangle shown on a win has angles 110°, 35°, 35°.
13. Angles 64° (bottom left), 52° (bottom right), 64° (top), standing on a level side. Answer: the level side and the right-hand side (each opposite a 64° angle; they meet at the 52° corner). Wrong: the two sloping sides (the usual picture); any pair with the left-hand side.
14. An isosceles triangle is right-angled: sometimes. A scalene triangle has two equal angles: never. An equilateral triangle is acute-angled: always.
15. Picture: sides 9, 6, 9 with tick marks on the equal sides, lying on a 9 side. Claims: cannot be isosceles because it is lying on its side (disagree); 90°, 45°, 45° is right-angled and isosceles (agree); either isosceles or obtuse-angled, not both (disagree).

```python
from math import acos, degrees, sqrt, sin, radians
from itertools import product

def angles(a, b, c):          # the angles opposite sides a, b, c
    return [degrees(acos((y * y + z * z - x * x) / (2 * y * z))) for x, y, z in ((a, b, c), (b, c, a), (c, a, b))]
def by_sides(s): return {1: 'equilateral', 2: 'isosceles', 3: 'scalene'}[len(set(s))]
def by_angles(a): m = max(a); return 'right' if abs(m - 90) < 1e-9 else 'obtuse' if m > 90 else 'acute'
def tri(s): s = sorted(s); return s[0] + s[1] > s[2]

# 1: only B has exactly two equal sides
assert [by_sides(s) for s in ((6, 6, 6), (7, 4, 7), (5, 7, 6))] == ['equilateral', 'isosceles', 'scalene'] and all(map(tri, ((6, 6, 6), (7, 4, 7), (5, 7, 6))))
# 2
assert [by_sides(s) for s in ((6, 6, 9), (5, 7, 9), (6, 6, 6))] == ['isosceles', 'scalene', 'equilateral'] and tri((6, 6, 9)) and tri((5, 7, 9))
# 3
assert by_sides((8, 5, 8)) == 'isosceles' and tri((8, 5, 8))
# 5
assert all(sum(a) == 180 for a in ((30, 40, 110), (50, 60, 70), (35, 55, 90)))
assert [by_angles(a) for a in ((30, 40, 110), (50, 60, 70), (35, 55, 90))] == ['obtuse', 'acute', 'right']
# 6: 6-8-10 is right-angled, with the right angle opposite the 10 side
a6 = angles(10, 6, 8)
assert 6 * 6 + 8 * 8 == 10 * 10 and abs(a6[0] - 90) < 1e-9 and round(a6[1]) == 37 and round(a6[2]) == 53
# 7
assert 180 - 104 - 38 == 38 and 104 + 38 == 142 and 180 - 104 == 76 and 104 - 38 == 66
assert all(w != 38 for w in (142, 76, 66, 104, 218)) and by_angles((104, 38, 38)) == 'obtuse'
# 9: the labelled lengths and angles agree with each other
aA = angles(2 * 5 * sin(radians(50)), 5, 5)
assert abs(aA[0] - 100) < 1e-6 and abs(aA[1] - 40) < 1e-6 and round(2 * 5 * sin(radians(50)), 1) == 7.7
aB = angles(8, 6, 10)
assert abs(aB[2] - 90) < 1e-9 and round(aB[1]) == 37 and round(aB[0]) == 53 and by_sides((8, 6, 10)) == 'scalene'
aC = angles(5, 7, 7)
assert round(aC[0]) == 42 and round(aC[1]) == 69 and round(aC[2]) == 69 and 42 + 69 + 69 == 180 and by_sides((5, 7, 7)) == 'isosceles' and by_angles(aC) == 'acute'

# 10 and 11: triangles on the pegboard, classified exactly from the squares of their sides
def classify(p):
    d2 = sorted((p[i][0] - p[(i + 1) % 3][0]) ** 2 + (p[i][1] - p[(i + 1) % 3][1]) ** 2 for i in range(3))
    over = d2[2] - d2[0] - d2[1]
    return ('isosceles' if len(set(d2)) == 2 else 'scalene' if len(set(d2)) == 3 else 'equilateral', 'right' if over == 0 else 'obtuse' if over > 0 else 'acute')
assert classify([(1, 1), (5, 1), (2, 4)]) == ('scalene', 'acute')            # card 10 start
assert classify([(1, 2), (3, 4), (3, 0)]) == ('isosceles', 'right')          # card 10 Show me
assert [round(sqrt(v), 1) for v in (8, 16, 8)] == [2.8, 4.0, 2.8]
assert classify([(1, 1), (5, 1), (3, 4)]) == ('isosceles', 'acute')          # card 11 start
assert classify([(1, 1), (4, 1), (6, 3)]) == ('scalene', 'obtuse')           # card 11 Show me
assert [round(sqrt(v), 1) for v in (9, 8, 29)] == [3.0, 2.8, 5.4]
a11 = angles(sqrt(8), sqrt(29), 3)      # opposite: the corner at (1,1), at (4,1), at (6,3)
assert abs(a11[1] - 135) < 1e-9 and round(a11[0]) == 22 and round(a11[2]) == 23
# on this board two sides that are written the same (to one decimal place) are equal, no angle that is not a
# right angle is written as 90, and no triangle is equilateral
d2s = sorted({dx * dx + dy * dy for dx in range(7) for dy in range(5)} - {0})
assert len({round(sqrt(v), 1) for v in d2s}) == len(d2s)
dots = list(product(range(7), range(5)))
for p in dots:
    for q in dots:
        for r in dots:
            if p < q < r and (q[0] - p[0]) * (r[1] - p[1]) != (q[1] - p[1]) * (r[0] - p[0]):
                d = [(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2, (q[0] - r[0]) ** 2 + (q[1] - r[1]) ** 2, (r[0] - p[0]) ** 2 + (r[1] - p[1]) ** 2]
                assert len(set(d)) > 1
                big = max(angles(*[sqrt(v) for v in d]))
                assert abs(big - 90) < 1e-7 or abs(big - 90) > 0.6
# 12
assert 180 / 3 == 60 and (180 - 110) / 2 == 35 and by_angles((110, 35, 35)) == 'obtuse'
# 13: equal sides are opposite the two 64 degree angles
assert 64 + 52 + 64 == 180
# 14: 90, 45, 45 and 70, 70, 40 are both isosceles; 60 is acute
assert 90 + 45 + 45 == 180 and 70 + 70 + 40 == 180 and 60 < 90
# 15
assert by_sides((9, 6, 9)) == 'isosceles' and tri((9, 6, 9)) and 104 + 38 + 38 == 180
# the bridge's right-angled isosceles triangle: 6, 6 and 6 x root 2
assert round(6 * sqrt(2), 3) == 8.485 and round(5 * sqrt(2), 2) == 7.07
```
