# Brief: area-of-a-circle

| | |
|---|---|
| Title | Area of a circle |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M03, elaborations 1 (the area of a circle is between 2 and 4 radius squares; 3 × radius² as a rough estimate), 2 (a circle cut into smaller and smaller sectors and rearranged to look like a rectangle; a square grid) and 3 (practical problems; use one of radius, diameter, circumference or area to find the others, such as the edging for a round table given the area of its top). SA: as for `perimeter-of-composite-shapes`. |
| Unit | Perimeter, area and circles, lesson 4 of 4 |
| Copy from | `circumference` (`arcPic`); `parts-of-a-circle` (`circlePic`); `area-of-composite-shapes` (`compPic`); `square-numbers` for squaring. |
| New components | `radiusSquares(o)`: a circle inside the square that just holds it, cut into four "radius squares" (each r by r), with a second square inside the circle joining the ends of two diameters (2 radius squares). `makeSectors(host, o, ctx)`: a circle cut into 4, 8, 16 or 32 sectors (a slider), which rearrange head to tail into a shape that gets closer to a rectangle; its height and width can be labelled. |
| Target misconception | Squaring the diameter, using the circumference formula for the area, and doubling the radius where it should be squared. No source claimed. |
| Terms | `area`, `radius`, `diameter`, `π`, `semicircle` |
| Not in this lesson | Sectors by angle (Year 10). Surface area and cylinders (Year 9). |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8, 13.

Each card says how to give the answer (README convention 5).

## Cards

Section "About three radius squares"
1. Hook: `radiusSquares`. Choices: the circle's area is more than 4 radius squares; between 2 and 4 radius squares (right); less than 2 radius squares.
2. A circle with a stated radius. Estimate its area with 3 radius squares. Typed.
3. `[2P]` `makeSectors`: slide to more sectors. Part 1, choices: the height of the rearranged shape is the radius (right); the diameter; the circumference. Part 2, choices: its width is half the circumference, which is π × r (right); the whole circumference, 2 × π × r; the diameter, 2 × r.
4. `[B]` Area of a circle = π × r × r = πr². That is a little more than 3 radius squares.

Section "Using πr²"
5. A circle with its radius labelled. Type the area to one decimal place.
6. A circle with its diameter labelled. Type the area. Plan for π × diameter squared. This card surfaces the target misconception.
7. Choices: for a circle with a stated radius, two multiples of π are shown, one its circumference and one its area. Which is the area? The one with the radius squared (right).
8. `[2P]` A stated radius. Part 1, choices: the exact area as a multiple of π. Part 2: type it to one decimal place.
9. `[B]` The circumference is a length: 2πr, in centimetres. The area is πr², in square centimetres. Halve a diameter before you square.

Section "Parts, and working backwards"
10. A semicircle with its diameter labelled. Type the area.
11. A quarter circle with its radius labelled. Type the area.
12. A rectangle with a semicircle on one end. Type the total area.
13. `[2P]` The area of a round table top is given. Part 1: type the radius (divide by π, then take the square root). Part 2: type the length of edging needed to go around it.
14. Choices: one large pizza with a stated diameter, or two small ones with a smaller stated diameter. Which gives more pizza? The answer depends on the areas; the choices give each total as a multiple of π.
15. Claims. "With a diameter of 10 cm, the area is π × 10² cm²" (disagree). "The area of a circle is a bit more than 3 times its radius squared" (agree). "πr² and 2πr give the same number for every circle" (disagree).

## Finish
- Area = π × r².
- Use the radius: halve the diameter first.
- Area is in square units; circumference is a length.
- To go back from an area: divide by π, then take the square root.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Say which answers accept both the 3.14 value and the calculator value of π. On card 7 avoid a radius of 2, where the two formulas give the same number.
