# Brief: circumference

| | |
|---|---|
| Title | Circumference of a circle |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M03 (problems involving the circumference of a circle, using formulas and appropriate units), elaboration 3 (practical problems; use one of radius, diameter or circumference to find the others). SA: as for `perimeter-of-composite-shapes`. Builds on Year 7 (`pi-and-circumference`). |
| Unit | Perimeter, area and circles, lesson 3 of 4 |
| Copy from | `pi-and-circumference` (`makeRoll`, `circlePic`); `perimeter-of-composite-shapes` (`compPic`, `makeWalk`); `makeDecimal` in `fractions-decimals-percentages`. |
| New components | `arcPic(o)`: a semicircle, a quarter circle, or a shape with straight sides and semicircular ends (a running track), drawn to scale with labels, with its straight and curved edges tappable. |
| Target misconception | Using π × radius, or 2 × π × diameter, and leaving the straight edge out of the perimeter of a semicircle. No source claimed. |
| Terms | `circumference`, `radius`, `diameter`, `π`, `semicircle` |
| Not in this lesson | Area of a circle (next lesson). Arc length for other fractions of a circle (Year 10). |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

Each card says how to give the answer: "Use π ≈ 3.14 and give your answer to one decimal place", or "as a multiple of π" (README convention 5).

## Cards

Section "Two forms of one formula"
1. Hook: a wheel with a stated diameter. How far does it roll in one turn? Typed to one decimal place.
2. A circle with its radius labelled. Type the circumference. Plan for π × radius. This card surfaces the target misconception.
3. `[2P]` A circle with a stated radius. Part 1, choices: its circumference as a multiple of π (2 × radius × π is right; radius × π; radius squared × π). Part 2: type it to one decimal place.
4. `[B]` Circumference = π × d = 2 × π × r. Leave π in the answer for an exact value, or use 3.14 for a decimal.

Section "Working backwards"
5. Choices: a circle with its diameter labelled. Which calculation gives the circumference? π × d (right); 2 × π × d; π × d ÷ 2.
6. A circumference is given. Type the diameter to one decimal place.
7. Choices: an exact circumference is given as a multiple of π. The radius is half of the multiple (right); the multiple; twice the multiple.
8. `[2P]` A circumference is given as a decimal. Part 1: type the diameter. Part 2: type the radius.
9. `[B]` To go back: d = C ÷ π. Then halve it for the radius.

Section "Parts of circles"
10. A semicircle with its diameter labelled. Type the length of the curved edge.
11. The same kind of semicircle. Type its perimeter. Plan for the curved edge only.
12. A running track: two straights and two semicircular ends, with the straight length and the width labelled. Type the distance once around.
13. A quarter circle with its radius labelled. Type its perimeter.
14. A wheel with a stated diameter. About how many turns does it make over a stated distance? Typed to the nearest whole number.
15. Claims. "With a radius of 6 cm, the circumference is 6π cm" (disagree). "The perimeter of a semicircle is half the circumference plus the diameter" (agree). "If you know the circumference, you can find the radius" (agree).

## Finish
- C = π × d = 2 × π × r.
- From a radius, double first.
- d = C ÷ π.
- A perimeter with a curved edge still includes its straight edges.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Say which answers accept both the 3.14 value and the calculator value of π.
