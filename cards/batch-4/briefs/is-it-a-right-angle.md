# Brief: is-it-a-right-angle

| | |
|---|---|
| Title | Is it a right angle? |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M06, elaborations 3 (the relationship between the squares of the side lengths for right-angled, acute and obtuse triangles) and 4 (Pythagorean triples such as (3, 4, 5), (5, 12, 13), (7, 24, 25) and (8, 15, 17)). SA: as for `perimeter-of-composite-shapes`. |
| Unit | Pythagoras’ theorem, lesson 3 of 3 |
| Copy from | `pythagoras-theorem` (`pythPic`, `rightTri`); `building-triangles` (`makeStrips`); `classifying-triangles` (the angle names); `makePick` in `index-laws`. |
| New components | `makeOpen(host, o, ctx)`: two sides of fixed length joined at a corner that the student opens and closes with a slider. The third side is drawn, and its length, its square and a² + b² are shown (or hidden). At a right angle the two numbers match. |
| Target misconception | Testing with a side that is not the longest as c, and expecting a triple to stay a triple when the same number is added to each side. No source claimed. |
| Terms | `Pythagorean triple`, `hypotenuse`, `Pythagoras’ theorem`, `acute angle`, `obtuse angle` |
| Not in this lesson | The cosine rule. Generating triples with a formula. |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8.

Fixed facts (do not change): (3, 4, 5), (5, 12, 13), (7, 24, 25) and (8, 15, 17) are Pythagorean triples, and so is any whole-number multiple of one of them.

## Cards

Section "The theorem in reverse"
1. Hook: `makeOpen` with sides 3 and 4. Open the corner until the third side is 5. Choices: the angle you made is a right angle (right); less than a right angle; more than a right angle. (A builder's way to set out a square corner.)
2. `[2P]` Three side lengths that are a multiple of a triple. Part 1: type a² + b² for the two shorter sides. Part 2, choices: is the triangle right-angled? Yes, that equals c² (right); no.
3. Choices: three side lengths that nearly fit. Is the triangle right-angled? No, a² + b² and c² are different (right, with both numbers); yes, they are close; cannot tell.
4. `[B]` If a² + b² = c², with c the longest side, the triangle has a right angle opposite c. If they are not equal, it has no right angle.

Section "Acute, right or obtuse"
5. Three side lengths written with the longest first. Tap the side to use as c. Plan for the last one written. This card surfaces the target misconception.
6. Four sets of side lengths. For each: right-angled, or not. Two triples from the fixed facts and two sets that are not.
7. `makeOpen`: close the corner to less than a right angle. Choices: now c² is less than a² + b² (right); equal to it; more than it.
8. `[2P]` Three side lengths where c² is more than a² + b². Part 1: type a² + b². Part 2, choices: the triangle is obtuse-angled (right); acute-angled; right-angled.
9. `[B]` c² = a² + b²: right-angled. c² less than a² + b²: acute-angled. c² more than a² + b²: obtuse-angled.

Section "Triples"
10. Choose all that apply: which of five sets of whole numbers are **Pythagorean triples**? Three from the fixed facts and two that are not.
11. A triple multiplied by a whole number, with its largest number missing. Type it.
12. Choices: 1 is added to each number of (3, 4, 5) to give (4, 5, 6). Is that a triple? No, 16 + 25 is not 36 (right); yes, each side grew by the same amount; yes, any three numbers in a row work.
13. A builder marks stated distances along two walls from a corner (a multiple of 3 and 4). What should the diagonal between the marks measure if the corner is square?
14. Choices: three side lengths. The triangle is acute-angled, right-angled or obtuse-angled.
15. Claims. "A triangle with sides 5, 6 and 8 is right-angled, because the numbers are close to a triple" (disagree). "(9, 12, 15) is a Pythagorean triple" (agree). "To test for a right angle, c must be the longest side" (agree).

## Finish
- If a² + b² = c² (c the longest side), the angle opposite c is a right angle.
- Less than: acute-angled. More than: obtuse-angled.
- A Pythagorean triple is three whole numbers that fit.
- Multiples of a triple are triples. Adding the same number to each is not.

## Numbers
Chosen by the run (cards/batch-4/README.md). No two cards use the same three lengths; (3, 4, 5) is on cards 1 and 12 and (9, 12, 15) and (5, 6, 8) are in the claims, as the brief words them.

1. Sides 3 cm and 4 cm; the slider moves the angle between them in steps of 2° from 30° to 150°. The third side reads 5.0 cm only at 90°. Answer: a right angle.
2. Sides 10 cm, 24 cm and 26 cm (2 × (5, 12, 13)). Part 1 answer 676. Wrong: 34 (lengths added), 1156 (added, then squared), 68 (doubled), 240, 776 and 1252 (the longest side used), 476 (subtracted). Part 2: yes, 26² is 676.
3. Sides 8 cm, 9 cm and 12 cm: 8² + 9² = 145 and 12² = 144. Answer: not right-angled.
5. Sides written 17 cm, 8 cm, 15 cm. Answer: the 17 cm side is c. Wrong: 15 cm (the last written), 8 cm.
6. In this order: 7, 24, 25 (right-angled); 6, 7, 9 (not: 85 and 81); 5, 11, 12 (not: 146 and 144); 20, 12, 16, written longest first (right-angled; with the last side as c, 544 is not 256).
7. Sides 6 cm and 8 cm, so a² + b² = 100. The slider runs from 70° to 150° in steps of 2°, so that the third side is always the longest (8.2 cm at 70°). At any angle under 90°, c² is less than 100. Answer: less than. The bridge after card 8 shows 76° (c² = 76.8), 90° (100) and 120° (148).
8. Sides 5 cm, 7 cm and 10 cm. Part 1 answer 74. Wrong: 12, 144, 24, 35, 125 and 149 (the longest side used), 100. Part 2: 10² = 100 is more than 74, so obtuse-angled.
10. Triples: (5, 12, 13), (15, 20, 25), (16, 30, 34). Not triples: (6, 9, 12) (117 and 144), (10, 15, 20) (325 and 400).
11. (20, 48, ?), 4 × (5, 12, 13). Answer 52. Wrong: 68 (added), 2704 (stopped at the square), 28 (15 added to 13, as 15 was added to 5), 49 (36 added, as to 12), 43.6 (squares subtracted), 17 and 13.
12. Fixed by the brief: (4, 5, 6): 16 + 25 = 41, not 36.
13. Marks 1.5 m and 2 m from the corner (0.5 × (3, 4, 5)). Answer 2.5 m. Wrong: 3.5 (added), 6.25 (stopped at the square), 0.5 (subtracted), 1.3 (squares subtracted), 5 (as if 3 and 4).
14. Sides written 29 cm, 20 cm, 21 cm. 20² + 21² = 841 = 29². Answer: right-angled. With the last side written as c, 29² + 20² = 1241 is more than 21² = 441, which points to acute-angled.
15. Fixed by the brief: 5, 6, 8: 61 and 64 (disagree); (9, 12, 15): 225 and 225 (agree); c must be the longest side (agree).

```python
from math import sqrt, cos, radians
# 1 and 7: the third side at each stop of the slider
third = lambda a, b, deg: sqrt(a * a + b * b - 2 * a * b * cos(radians(deg)))
assert [d for d in range(30, 151, 2) if f"{third(3, 4, d):.1f}" == "5.0"] == [90]
assert all(third(6, 8, d) ** 2 < 100 for d in range(70, 90, 2)) and all(third(6, 8, d) ** 2 > 100 for d in range(92, 151, 2))
assert all(third(6, 8, d) > 8 for d in range(70, 151, 2)) and round(third(6, 8, 76) ** 2, 1) == 76.8 and round(third(6, 8, 120) ** 2, 1) == 148
assert abs(third(6, 8, 90) - 10) < 1e-9 and 3 * 3 + 4 * 4 == 5 * 5
# 2
assert 10 ** 2 + 24 ** 2 == 676 == 26 ** 2
assert all(w != 676 for w in (10 + 24, 34 ** 2, 2 * 10 + 2 * 24, 10 * 24, 10 ** 2 + 26 ** 2, 24 ** 2 + 26 ** 2, 24 ** 2 - 10 ** 2, 10, 24, 26))
# 3
assert 8 ** 2 + 9 ** 2 == 145 and 12 ** 2 == 144 and 145 != 144 and 8 + 9 > 12
# 5
assert 8 ** 2 + 15 ** 2 == 17 ** 2 and 17 ** 2 + 8 ** 2 != 15 ** 2 and max(17, 8, 15) == 17
# 6
assert 7 ** 2 + 24 ** 2 == 25 ** 2 and 12 ** 2 + 16 ** 2 == 20 ** 2 and 20 ** 2 + 12 ** 2 != 16 ** 2
assert 6 ** 2 + 7 ** 2 == 85 and 9 ** 2 == 81 and 5 ** 2 + 11 ** 2 == 146 and 12 ** 2 == 144 and 6 + 7 > 9 and 5 + 11 > 12
# 8
assert 5 ** 2 + 7 ** 2 == 74 and 10 ** 2 == 100 and 100 > 74 and 5 + 7 > 10
assert all(w != 74 for w in (5 + 7, 12 ** 2, 2 * 5 + 2 * 7, 5 * 7, 5 ** 2 + 10 ** 2, 7 ** 2 + 10 ** 2, 100, 5, 7, 10))
# 10
trip = lambda a, b, c: a * a + b * b == c * c
assert trip(5, 12, 13) and trip(15, 20, 25) and trip(16, 30, 34) and not trip(6, 9, 12) and not trip(10, 15, 20)
assert 6 ** 2 + 9 ** 2 == 117 and 10 ** 2 + 15 ** 2 == 325
# 11
assert (20, 48, 52) == (4 * 5, 4 * 12, 4 * 13) and trip(20, 48, 52)
assert all(abs(w - 52) > 0.05 for w in (20 + 48, 52 ** 2, 13 + 15, 13 + 36, sqrt(48 ** 2 - 20 ** 2), 17, 13, 20, 48))
assert round(sqrt(48 ** 2 - 20 ** 2), 1) == 43.6
# 12
assert 4 ** 2 + 5 ** 2 == 41 and 6 ** 2 == 36
# 13
assert 1.5 ** 2 + 2 ** 2 == 6.25 and sqrt(6.25) == 2.5 and round(sqrt(2 ** 2 - 1.5 ** 2), 1) == 1.3
assert all(abs(w - 2.5) > 0.05 for w in (1.5 + 2, 6.25, 2 - 1.5, sqrt(2 ** 2 - 1.5 ** 2), 5, 1.5, 2, 6.25 / 2))
# 14
assert 20 ** 2 + 21 ** 2 == 841 == 29 ** 2 and 29 ** 2 + 20 ** 2 == 1241 and 1241 > 21 ** 2
# 15
assert 5 ** 2 + 6 ** 2 == 61 and 8 ** 2 == 64 and trip(9, 12, 15)
# no two cards use the same three lengths (apart from the brief's own (3, 4, 5) on cards 1 and 12)
sets = [(3, 4, 5), (10, 24, 26), (8, 9, 12), (8, 15, 17), (7, 24, 25), (6, 7, 9), (12, 16, 20), (5, 11, 12), (6, 8, 10), (5, 7, 10),
        (5, 12, 13), (15, 20, 25), (16, 30, 34), (6, 9, 12), (10, 15, 20), (20, 48, 52), (4, 5, 6), (1.5, 2, 2.5), (20, 21, 29), (5, 6, 8), (9, 12, 15)]
assert len(set(sets)) == len(sets)
```
