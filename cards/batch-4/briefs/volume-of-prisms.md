# Brief: volume-of-prisms

| | |
|---|---|
| Title | Volume of triangular and other prisms |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M02, elaborations 2 (connect the area of the parallel cross-section, the height and the volume of a rectangular or triangular prism to other prisms) and 4 (use spatial reasoning and prediction to derive the formula). SA: "Measurable attributes of 2-dimensional shapes and 3-dimensional objects can be determined based on the known properties of the shape or solid". |
| Unit | Area and volume, lesson 4 of 4 |
| Copy from | `volume-of-rectangular-prisms` (`makeCubes`, `boxPic`); `area-of-triangles` (`triPic`). |
| New components | `prismPic(o)`: a right prism drawn in an oblique view from its cross-section (a triangle, a rectangle or another polygon) and its length, with the cross-section shaded yellow and tappable faces. `makeSlice(host, o, ctx)`: a slider that moves a slice along a solid and shows the shape of the cut (the same all the way along a prism; changing along a pyramid). |
| Target misconception | Using length × width × height on a triangular prism (the half is missed), or taking a rectangular side face as the cross-section. No source claimed. |
| Terms | `right prism`, `cross-section`, `volume` |
| Not in this lesson | Cylinders (Year 9). Composite cross-sections worked out by the student (Year 8): here a cross-section that is not a triangle or rectangle has its area given. Capacity. |

Scored cards: 13. Bridges: 2. Two-part: cards 5, 8.

## Cards

Section "The same slice all the way along"
1. Hook: a rectangular box cut along a diagonal into two matching wedges. The box's volume is given. What is the volume of one wedge? Typed. Plan for the whole box.
2. A triangular prism lying on a rectangular face. Tap the face that is the cross-section (the same shape all the way along). Plan for the rectangular face it rests on.
3. `makeSlice` on three solids: match each to its slices. Triangular prism: always the same triangle. Rectangular prism: always the same rectangle. Square pyramid: squares that change size, so it is not a prism.
4. `[B]` A **right prism** has the same **cross-section** all the way along. Volume = area of the cross-section × length.

Section "Triangular prisms"
5. `[2P]` A triangular prism with the base and height of its triangle and its length labelled. Part 1: the area of the triangular end. Part 2: the volume.
6. In one step: a triangular prism with four labelled lengths (base, perpendicular height and slanted side of the triangle; length of the prism). Type the volume. Plan for base × height × length (no half) and for using the slanted side. This card surfaces the target misconception.
7. A triangular prism standing on its triangular end, so that its length is vertical. Type the volume. Plan for mixing up the triangle's height and the prism's height.
8. `[2P]` A tent. Part 1: the area of the triangular front. Part 2: the volume of air inside.
9. `[B]` Two different heights: the triangle's **perpendicular height** is inside the cross-section; the prism's length joins the two ends.

Section "Other prisms"
10. A prism whose cross-section is not a triangle or rectangle. The area of the cross-section is given. Type the volume.
11. The volume and the area of the cross-section are given. Type the length.
12. Choices: a rectangular prism and a triangular prism with the same base, height and length. The rectangular prism holds: the same; twice as much (right); three times as much.
13. Choose all that apply: for which solids does "area of the cross-section × length" give the volume? Triangular prism, cube and hexagonal prism (right); square pyramid and cone (not prisms).
14. A water trough shaped as a triangular prism, lengths in metres. Type the volume in cubic metres. Plan for the answer without the half.
15. Claims. Three students and one triangular prism: one multiplies base × height × length (disagree); one finds the triangle's area and multiplies by the length (agree); one says any face can be used as the cross-section (disagree).

## Finish
- A right prism has the same cross-section all the way along.
- Volume = area of the cross-section × length.
- For a triangular prism the cross-section is a triangle: half of base × perpendicular height.
- A pyramid or a cone is not a prism: its slices change size.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
