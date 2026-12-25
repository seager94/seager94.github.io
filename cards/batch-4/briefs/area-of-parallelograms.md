# Brief: area-of-parallelograms

| | |
|---|---|
| Title | Area of parallelograms |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M01, elaborations 1 (use the rectangle to derive the area of a parallelogram, given its perpendicular height) and 3 (practical problems; different combinations of dimensions that give one area). SA: "Measurable attributes of 2-dimensional shapes and 3-dimensional objects can be determined based on the known properties of the shape or solid". |
| Unit | Area and volume, lesson 2 of 4 |
| Copy from | `area-of-triangles` (`triGrid`, `triPic`, `makeSlide`: shapes on a grid, labelled still pictures, tappable sides). |
| New components | `makeCut(host, o, ctx)`: a parallelogram on a grid; the student slides the right-angled triangle from one end to the other to make a rectangle. `makeLean(host, o, ctx)`: a parallelogram with a slider, in two modes: "shear" keeps the base and the perpendicular height (a stack of cards pushed over), "hinge" keeps the four side lengths (a hinged frame pushed over, so the height drops). `paraPic(o)`: a still labelled parallelogram, to scale, with tappable sides. |
| Target misconception | Multiplying the two side lengths (base × slanted side), as for a rectangle. No source claimed. |
| Terms | `parallelogram`, `perpendicular height`, `area` |
| Not in this lesson | Trapeziums, rhombuses and kites by formula. Composite shapes (Year 8). |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8, 13.

## Cards

Section "Cut and slide"
1. Hook: a parallelogram and a rectangle on one grid, with the same base and the same height. Choices: which has the greater area? The rectangle; the parallelogram; they are the same (right). On a win, the cut-and-slide is shown.
2. `[2P]` `makeCut`: slide the triangle across to make a rectangle. Part 1: the area of the rectangle. Part 2: so the area of the parallelogram. Plan for an answer that changes after the slide (no area is lost or added).
3. A parallelogram with its base, slanted side and perpendicular height labelled. Tap the two lengths that multiply to give the area. Plan for base and slanted side. This card surfaces the target misconception.
4. `[B]` Area of a parallelogram = base × **perpendicular height**.

Section "Base and height"
5. Type the area. Base, height and slanted side are all labelled. Plan for base × slanted side.
6. A parallelogram that leans so far that its height is drawn outside it, from the base extended. Type the area. Plan for the slanted side and for the extended length.
7. `makeLean` in shear mode: the same base and height as the shape leans. Choices: the area stays the same (right); gets smaller; gets bigger.
8. `[2P]` `makeLean` in hinge mode: four strips of fixed length, hinged at the corners, pushed over. Part 1, choices: the area stays the same; gets smaller (right); gets bigger. Part 2: type the area at the position shown (side lengths and the new height are labelled). Plan for "stays the same" (the sides have not changed) and for base × side.
9. `[B]` The sides can stay the same length while the area changes. Only the base and the **perpendicular height** decide the area.

Section "Using the formula"
10. The area and the base are given. Type the perpendicular height.
11. Choose all that apply: a parallelogram with two bases and the height that goes with each (four labelled lengths). Which calculations give its area? Each base × its own height (two right answers); base × other side; a base × the other base's height.
12. A parallelogram cut along a diagonal into two triangles. The parallelogram's area is given. Type the area of one triangle. Plan for the whole area. Feedback links back to half of base × height.
13. `[2P]` A garden bed shaped as a parallelogram, lengths in metres, turf at a price per square metre. Part 1: the area. Part 2: the cost.
14. Choose all that apply: which base and height pairs give a stated area? Three right pairs and two wrong ones (one that adds to the area, one that uses the perimeter idea).
15. Claims. Three students and one parallelogram: one multiplies base by slanted side (disagree); one multiplies base by perpendicular height (agree); one says "push a rectangle over and its area stays the same as long as its sides do" (disagree: card 8).

## Finish
- A parallelogram can be cut and slid into a rectangle with the same base and height.
- Area = base × perpendicular height.
- The slanted side is not used.
- Any side can be the base, with the height that is perpendicular to it.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
