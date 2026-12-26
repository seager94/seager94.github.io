# Brief: top-front-and-side-views

| | |
|---|---|
| Title | Top, front and side views |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP01, elaborations 3 (aerial views and the footprint of a building; prisms that approximate a structure) and 5 (draw front, back, side, top and bottom views on square grid paper). SA: "Objects can be represented in two-dimensions in different ways". |
| Unit | Nets and views, lesson 2 of 3 |
| Copy from | `volume-of-rectangular-prisms` (`makeCubes`: cubes in an oblique view); `makeMatch` in `factorised-form`. |
| New components | `makeBuild(host, o, ctx)`: a base grid of up to 4 by 3 cells (cells at least 40 px). Tapping a cell adds a cube to its stack and a long press or a minus button removes one; the height is written in the cell and the building is drawn beside it, updating live, with an arrow marking the front. `viewGrid(o)`: the top, front or side view of a height map on a square grid, either drawn or with cells the student taps to shade. `views(heights)` returns the three views, so a check can compare what the student built with what was asked. The next lesson copies all three. |
| Target misconception | Drawing a view from the cubes at the front only, and expecting three views to fix exactly one building (Battista and Clements 1996, on coordinating views of cube buildings). |
| Terms | `view`, `face` |
| Not in this lesson | Isometric drawings (next lesson). Perspective drawings. Buildings with overhangs: every cube sits on the ground or on another cube. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "Looking straight on"
1. Hook: a building of cubes with the front marked, and three flat drawings. Choices: which is the view from the front?
2. A building. Shade its top view on a grid.
3. `[2P]` A building whose tallest stack in one column is at the back. Part 1: how many squares tall is that column in the front view? Part 2: shade the whole front view. Plan for the height of the front stack only. This card surfaces the target misconception.
4. `[B]` A **view** is what you see looking straight at one side. Each column of the view is as tall as the tallest stack in that line, however far back it is.

Section "From views to a building"
5. A top view with the heights written in. Choices: which is its front view?
6. `makeBuild`: build a solid with the given top, front and side views. The check compares the three views.
7. The same three views. What is the smallest number of cubes that fits them? Typed.
8. `[2P]` Part 1: a building is shown with its three views. Build a different building with the same three views. Part 2, choices: do three views always fix exactly one building? No (right); yes; only when the building is small.
9. `[B]` Different buildings can have the same three views, because a cube can hide behind a taller stack.

Section "Buildings and footprints"
10. Choices: the top view (footprint) of a building made from two box shapes. Which of three buildings has this footprint?
11. The view from the right is given. Shade the view from the left. Plan for the same picture (it is the mirror image).
12. A top view with heights written in. How many cubes in the building? Typed.
13. Choices: three drawings. Which one cannot be the front view of the building shown?
14. Match three drawings of one building to "top view", "front view" and "side view".
15. Claims. "The front view only shows the cubes in the front row" (disagree). "The top view with heights written in it tells you exactly how many cubes there are" (agree). "Two buildings with the same top, front and side views must be the same" (disagree).

## Finish
- A view is flat: it shows no depth.
- Each column of a view shows the tallest stack in that line.
- Top, front and side views together describe a building, but cubes can still hide.
- A top view with heights written in leaves nothing hidden.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Record each building as its height map.
