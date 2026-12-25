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
