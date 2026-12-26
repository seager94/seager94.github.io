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
The run chooses the triangles and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
