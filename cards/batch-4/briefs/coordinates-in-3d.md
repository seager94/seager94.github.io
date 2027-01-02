# Brief: coordinates-in-3d

| | |
|---|---|
| Title | Coordinates in three dimensions |
| Year, strand | Year 8 Space |
| Curriculum | AC9M8SP03 (describe the position and location of objects in 3 dimensions, including with a three-dimensional coordinate system), elaborations 1 (aircraft or drones located by latitude, longitude and altitude), 3 (compare two-dimensional and three-dimensional coordinate systems), 4 (shapes and objects within the first quadrant of a three-dimensional coordinate system) and 5 (locations in multi-storey car parks; three-dimensional noughts and crosses). SA: "Position and location of objects in 3 dimensions can be represented using a coordinate system". |
| Unit | Position in three dimensions (one lesson, no Level Check) |
| Copy from | `plotting-points` (`makePlane`); `top-front-and-side-views` (`makeBuild`: a base grid with a height in each cell); `isometric-drawings` (`isoPic`); `volume-of-rectangular-prisms` (`boxPic`). |
| New components | `makeSpace(host, o, ctx)`: a grid in three dimensions drawn in an isometric view, with x and y on the floor and z going up, from 0 to 4 on each axis. A point is shown as a ball on a post, with its shadow on the floor and dashed lines to the axes. The student places a point by tapping a floor square (cells at least 40 px) and setting the height with plus and minus buttons. Points, boxes and stacks of cubes can be drawn. |
| Target misconception | Putting the three numbers in the wrong order, and treating the third number as another direction along the floor. No source claimed. |
| Terms | `coordinates`, `axis`, `origin` |
| Not in this lesson | Negative coordinates in three dimensions. Distance between two points in space. 3D printing and design software (elaboration 2), which a card cannot offer. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "A third number"
1. Hook: a multi-storey car park. A ticket says "row 3, bay 2". Choices: what else is needed to find the car? The level (right); the colour of the car; nothing.
2. `makeSpace` with a drone above a marked floor square. Its first two coordinates are given. Type the third.
3. `[2P]` Part 1: place a point with three stated coordinates. Part 2: a second point is shown; type its coordinates (three boxes). Plan for the first two numbers swapped.
4. `[B]` A position in space needs three **coordinates** (x, y, z): across, back and up. The **origin** is (0, 0, 0).

Section "Reading and moving"
5. Three points are shown and one set of coordinates is given. Tap the point it names. The other two use the same numbers in another order. This card surfaces the target misconception.
6. Choices: which of three points is on the floor? The one whose third coordinate is 0 (right).
7. A point on the floor is given. Type the coordinates of the point a stated number of units directly above it.
8. `[2P]` A box with one corner at the origin and the opposite corner at a stated point. Part 1: type the coordinates of the corner directly below that opposite corner. Part 2: type the volume of the box.
9. `[B]` A map uses (x, y). Adding a height gives (x, y, z). Points with z = 0 lie on the floor.

Section "Using three coordinates"
10. Three statements, each true or false: both systems have an origin (true); two coordinates can show how high something is (false); a point on the floor of the 3D grid can be written with z = 0 (true).
11. A point is given. It moves a stated number of units in the x direction and a stated number up. Type where it ends.
12. Three-dimensional noughts and crosses on a 3 by 3 by 3 grid: two marks are at stated points along a diagonal of the cube. Type the point that completes the line.
13. Two points that differ in one coordinate only. Choices: which coordinate changed (x, y or z), and by how much?
14. Choices: a drone's position is given by latitude, longitude and altitude. Which one is like z? Altitude (right); latitude; longitude.
15. Claims. "(2, 3, 1) and (1, 3, 2) are the same point" (disagree). "A point with z = 0 is on the floor" (agree). "Two numbers are enough to say where a drone is in the air" (disagree).

## Finish
- Three coordinates give a position in space: (x, y, z).
- The order matters.
- z is the height; z = 0 is the floor.
- A map is the floor of the three-dimensional grid.

## Numbers
The run chooses the points and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Avoid points with two equal coordinates, except where the card needs them.
