# Brief: parts-of-a-circle

| | |
|---|---|
| Title | Parts of a circle |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M03, elaboration 1 (the features of circles and how they relate: centre, radius, diameter, circumference; the diameter is twice the radius). SA: "In any circle, the ratio of the circumference to the diameter is always the same and is represented by the number pi (π)" (this lesson sets up the parts; the next one meets π). |
| Unit | Circles, lesson 1 of 2 |
| Copy from | The pilots for `makeAnswer`, `makeChoices`, `makeClaims`, `whyBox`; `makeMatch` in `factorised-form`; `makeOrder` in `backtracking`. |
| New components | `circlePic(o)`: a circle drawn to scale with its centre marked and any of a radius, a diameter and other lines across it (chords), each labelled and tappable. `makeCompass(host, o, ctx)`: the student sets a radius (drag the pencil point, or plus and minus buttons) and the circle is drawn through every point at that distance. `makeChord(host, o, ctx)`: a line across the circle that the student slides from the edge to the centre and past it, with its length read out. |
| Target misconception | Mixing up radius and diameter, and calling any line across a circle a diameter. No source claimed. |
| Terms | `radius`, `diameter`, `circumference` |
| Not in this lesson | π and any calculation of the circumference (next lesson). Area of a circle (Year 8). The words chord, arc and sector. |

Scored cards: 14. Bridges: 2. Two-part: cards 2, 8.

## Cards

Section "Every point the same distance"
1. Hook: a centre O and five points, four at the same distance from O and one closer. A circle with centre O goes through four of them. Tap the point that is not on the circle.
2. `[2P]` `makeCompass`. Part 1: draw the circle with a stated radius. Part 2: how wide is that circle at its widest, through the centre? Typed. Plan for the radius itself.
3. A circle with three lines: a radius, a diameter and a line across that misses the centre. Tap the radius.
4. `[B]` **Radius**: from the centre to the edge. **Diameter**: from edge to edge through the centre. **Circumference**: the distance around.

Section "Radius and diameter"
5. The radius is given. Type the diameter.
6. The diameter is given. Type the radius. Plan for doubling. This card surfaces the target misconception.
7. Choices: three lines across one circle, labelled A, B and C. Only one passes through the centre. Which is a diameter? Feedback for the others: it does not pass through the centre.
8. `[2P]` A circle that just fits inside a square of a given side. Part 1: the diameter. Part 2: the radius.
9. `makeChord`: slide the line across the circle. Choices: the line is longest when it passes through the centre (right); is near the edge; is anywhere, they are all the same.
10. `[B]` Diameter = 2 × radius. Radius = diameter ÷ 2. Every radius of one circle is the same length.

Section "Circles in use"
11. Two equal circles that touch, each with a given radius. How far apart are their centres? Plan for one radius and for four.
12. A bike wheel with a given diameter. How long is a spoke, from the centre to the rim? Plan for the diameter.
13. Three equal tins side by side fill a box of a given length. Type the radius of one tin. Plan for the diameter of one tin.
14. Match each word to its part on a picture: centre, radius, diameter, circumference.
15. Put in order from shortest to longest for one circle: radius, diameter, circumference.
16. Claims. "A diameter is any line from one side of a circle to the other" (disagree). "Every radius of a circle is the same length" (agree). "If the radius is 5 cm, the diameter is 2.5 cm" (disagree).

## Finish
- A circle is every point at the same distance from its centre.
- Radius: centre to edge. Diameter: edge to edge through the centre.
- Diameter = 2 × radius.
- The circumference is the distance around, and it is longer than the diameter.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.

1. Centre O and five points: A, B, C and E are 5 units from O, D is 3.8 units from O. Answer: D. No numbers are shown.
2. Part 1: a compass set to a radius of 4 cm (the pencil moves from 1 cm to 6 cm). Answer 4. Wrong: 2 (a circle 4 cm wide). Part 2: the line across through the centre. Answer 8 cm. Wrong: 4 (the radius itself), 16 and 12 (too long), 2 (halved), 6 (the end of the ruler).
3. A circle of radius 5 units with a radius, a diameter and a line across that misses the centre by 3.2 units. Answer: the radius. No numbers are shown.
5. Radius 7 cm. Answer: diameter 14 cm. Wrong: 7 (the radius itself), 3.5 (halved), 21 and 28 (too many radii), 49 (7 × 7).
6. Diameter 18 cm. Answer: radius 9 cm. Wrong: 36 (doubled), 18 (the diameter itself), 4.5 (halved twice), 6 (a third).
7. Lines A and B miss the centre (by 1.2 and 3.6 units on a circle of radius 5 units); line C passes through it. Answer: line C, the third choice.
8. A circle in a square with sides of 12 cm. Part 1: diameter 12 cm (the side of the square: the idea of the card is that they are equal, so the answer is a number in the prompt). Wrong: 6 (the radius), 24, 48 (the distance around the square), 144 (its area). Part 2: radius 6 cm. Wrong: 12 (the diameter), 24 (doubled), 3 (halved twice).
9. A circle of radius 5 cm; the line slides in steps of 0.5 cm from 4.5 cm left of the centre to 4.5 cm right of it. Its length is 4.4 cm at each end and 10.0 cm through the centre. Answer: longest when it passes through the centre, the second choice. The Why? shows 6.0 cm, 10.0 cm and 8.0 cm (4 cm left, through the centre, 3 cm right).
11. Two touching circles of radius 11 cm. Answer 22 cm. Wrong: 11 (one radius), 44 (four radii), 5.5 (halved), 33 (three radii).
12. A wheel of diameter 66 cm. Answer: a spoke is 33 cm. Wrong: 66 (the diameter), 132 (doubled), 16.5 (halved twice), 22 (a third).
13. Three tins fill a box 30 cm long. Answer: radius 5 cm. Wrong: 10 (the diameter of one tin), 15 (30 ÷ 2), 2.5 (halved twice), 20 (two tins), 30 (the box).
14. Letters on the picture: P the diameter, Q the centre, R the circumference, S the radius (no part has its own initial).
15. Answer: radius, diameter, circumference. The tiles are offered as Diameter, Circumference, Radius and the prompt names them as circumference, radius, diameter, so neither is in the answer's order.
16. Claims as briefed: disagree, agree, disagree (a radius of 5 cm gives a diameter of 10 cm, not 2.5 cm).

```python
from math import sqrt
assert 2 * 4 == 8 and 8 not in (4, 16, 2, 6, 12) and 4 / 2 == 2
assert 2 * 7 == 14 and 14 not in (7, 7 / 2, 3 * 7, 4 * 7, 7 * 7)
assert 18 / 2 == 9 and 9 not in (18 * 2, 18, 18 / 4, 18 / 3)
assert 1.2 > 0 and 3.6 > 0 and 3.2 > 0 and 3.8 < 5
assert 12 / 2 == 6 and 6 not in (12, 24, 3) and 12 not in (6, 24, 4 * 12, 12 * 12)
assert round(2 * sqrt(25 - 4.5 ** 2), 1) == 4.4 and 2 * sqrt(25 - 0) == 10 and 2 * sqrt(25 - 16) == 6 and 2 * sqrt(25 - 9) == 8
assert all(2 * sqrt(25 - (k / 2) ** 2) < 10 for k in range(-9, 10) if k != 0)
assert 11 + 11 == 22 and 22 not in (11, 4 * 11, 11 / 2, 3 * 11)
assert 66 / 2 == 33 and 33 not in (66, 132, 66 / 4, 66 / 3)
assert 30 / 3 == 10 and 10 / 2 == 5 and 5 not in (10, 30 / 2, 10 / 4, 20, 30)
assert 2 * 5 == 10 and 5 / 2 == 2.5
```
