# Brief: area-of-composite-shapes

| | |
|---|---|
| Title | Area of composite and irregular shapes |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M01, elaborations 1 (the area of composite shapes by composing or decomposing), 2 (arrays and rectangles to approximate the area of irregular shapes, such as a swamp to be sprayed or a paddock to be seeded) and 3 (area by increasingly accurate covering, such as a finer grid). SA: as for `perimeter-of-composite-shapes`. |
| Unit | Perimeter, area and circles, lesson 2 of 4 |
| Copy from | `perimeter-of-composite-shapes` (`compPic`); `area-of-triangles` and `area-of-parallelograms` for the part shapes. |
| New components | `makeCutShape(host, o, ctx)`: a composite shape on a grid. The student taps two points on its outline to draw one cut, the pieces are shaded in two colours, and each piece's sides are labelled. An option shows the surrounding rectangle and the piece that is missing. `makeCover(host, o, ctx)`: an irregular outline (a pond) over a square grid. The student taps squares to mark them as whole or part, and a toggle switches to a grid with squares half as wide. |
| Target misconception | Multiplying the two longest sides (the surrounding rectangle), and after a cut, using a whole side length for a piece that only has part of it. No source claimed. |
| Terms | `composite shape`, `area` |
| Not in this lesson | Parts of circles (see `area-of-a-circle`). A formula for the trapezium: here it is a rectangle and a triangle. |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 7, 11.

## Cards

Section "Split and add"
1. Hook: an L-shaped floor on a grid of 1 m squares. How many tiles of 1 m² cover it? Typed. Plan for the surrounding rectangle.
2. `[2P]` `makeCutShape`: cut an L shape into two rectangles. Part 1: the area of one piece. Part 2: the total area.
3. Choices: the same L shape cut the other way. Is the total area the same? Yes (right); no, it depends on the cut.
4. `[B]` A **composite shape** is made of simpler shapes. Split it into shapes you know, find each area, then add.

Section "Other ways"
5. An L shape with no grid and six labelled sides. Type the area. Plan for the surrounding rectangle and for a piece given a whole side by mistake. This card surfaces the target misconception.
6. A rectangle with a smaller rectangle cut from one corner, shown with its surrounding rectangle. Type the area as the large area minus the missing piece.
7. `[2P]` A rectangle with a triangle on top (a house shape). Part 1: the area of the triangle. Part 2: the total area.
8. A trapezium with a right angle, cut into a rectangle and a triangle. Type the area.
9. `[B]` Two ways: add the parts, or take the surrounding rectangle and subtract what is missing.

Section "Irregular shapes"
10. `makeCover`: a pond on a grid of 1 m squares. Count the whole squares and the part squares. Choices: the best estimate of the area is whole squares plus half of the part squares (right, as a number); whole squares only; whole squares plus all the part squares.
11. `[2P]` The same pond. Part 1: the estimate from the 1 m grid. Part 2: on a grid with squares half as wide the counts are given; type the new estimate in square metres. The win line: a finer grid gives a closer estimate.
12. A paddock shaped as a composite shape, and seed at a stated number of kilograms per 100 m². Type the seed needed.
13. The total area of an L shape and all the lengths but one are given. Type the missing length.
14. Three worked splits of one shape. Tap the one that gives a piece the wrong length.
15. Claims. "The area of an L shape is its longest side times its widest side" (disagree). "You can find the area of a composite shape by subtracting from the rectangle around it" (agree). "A finer grid gives a closer estimate of an irregular area" (agree).

## Finish
- Split a composite shape into rectangles and triangles and add their areas.
- Or subtract the missing piece from the surrounding rectangle.
- Check that each piece has its own lengths.
- Estimate an irregular area with a grid: a finer grid is closer.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
