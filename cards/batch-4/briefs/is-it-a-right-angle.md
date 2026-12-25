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
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
