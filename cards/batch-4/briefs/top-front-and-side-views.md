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

Written by the run, 27 Dec 2026. Each building is a height map: rows of stack heights, the back row first. "Side view" is the view from the right, read from the front row to the back row.

1. Building [[0,1,0],[3,1,2]]. Drawings A top view (1 square over 3), B front view 3, 1, 2 (right), C side view 3, 1. Wrong: A (view from above), C (view from the right).
2. Building [[2,2,1],[1,0,0],[1,0,0]], 7 cubes. Answer: top view, back row all three squares and the left square of the other two rows (5 squares). Wrong: the front view 2, 2, 1 shaded instead; front and back swapped; 7 squares (one for each cube).
3. Building [[1,3,1],[1,1,2]]. Part 1: middle column of the front view, answer 3. Wrong: 1 (front stack only), 4 (1 + 3), 2 (number of stacks). Part 2: front view 1, 3, 2. Wrong: 1, 1, 2 (front row only: the target misconception), 2, 2, 2 (top view), 2, 4, 3 (stacks added), a gap under a square.
5. Top view with heights [[1,0,3],[2,1,0],[1,1,1]]. Drawings A 1, 1, 1 (front row only), B 1, 2, 3 (side view), C 2, 1, 3 (right).
6. Views: top all six squares of a base 3 wide and 2 deep; front 3, 2, 1; side 2, 3. Any building with these three views is right: there are several, from 9 cubes ([[3,1,1],[1,2,1]]) to 11 ([[3,2,1],[2,2,1]]).
7. The same views. Answer 9. Wrong: 11 (the most), 10, 6 (squares in the top view; also the squares in the front view), 17 (squares in all three views, 6 + 6 + 5).
8. Purple building [[2,1],[1,1],[1,2]], 8 cubes; views: top all six squares, front 2, 2, side 2, 1, 2. Part 1: any other building with these views, for example [[2,2],[1,1],[1,2]] (9 cubes). Wrong: the purple building unchanged; a change that alters a view. Part 2: No (right); Yes; Only when the building is small.
10. Footprint of [[3,3,0,0],[3,3,0,0],[3,3,1,1]] (C, right). A [[3,3,1,1],[3,3,0,0],[3,3,0,0]] (low box at the back). B [[3,3,0,0],[3,3,1,1],[3,3,1,1]] (low box covers 4 squares).
11. View from the right 1, 3, 2, 2. Answer: view from the left 2, 2, 3, 1. Wrong: the same picture 1, 3, 2, 2; the right heights in another order.
12. Top view with heights [[2,3,0],[1,2,1],[0,1,4]]. Answer 14. Wrong: 7 (stacks), 9 (2 + 3 + 4, the squares of the front view), 4 (tallest stack).
13. Top view [[1,0,1,1],[1,0,0,1]] with no heights. A 2, 1, 0, 1 (cannot be the front view: right), B 1, 0, 2, 3, C 1, 0, 1, 1 (both can).
14. Building [[0,1,2],[1,1,1]]. A side view 1, 2; B top view (5 squares); C front view 1, 1, 2 (4 squares). Answer top B, front C, side A.
15. Ava disagree, Ben agree, Cam disagree.

```python
from itertools import product
def views(h):
    top = [[v > 0 for v in r] for r in h]
    front = [max(r[c] for r in h) for c in range(len(h[0]))]
    side = [max(r) for r in h][::-1]           # from the right: front row first
    return top, front, side
total = lambda h: sum(map(sum, h))
# card 1
b1 = [[0,1,0],[3,1,2]]
assert views(b1) == ([[False,True,False],[True,True,True]], [3,1,2], [3,1]) and [3,1,2] != [3,1]
# card 2: the top view differs from the front view shaded on the same grid, and from its own front-to-back flip
b2 = [[2,2,1],[1,0,0],[1,0,0]]
top2 = views(b2)[0]; shade = lambda cols, rows: [[rows - 1 - r < v for v in cols] for r in range(rows)]
assert top2 == [[True,True,True],[True,False,False],[True,False,False]] and total(b2) == 7 and sum(map(sum, top2)) == 5
assert views(b2)[1] == [2,2,1] and shade([2,2,1], 3) != top2 and top2[::-1] != top2
# card 3
b3 = [[1,3,1],[1,1,2]]
assert views(b3)[1] == [1,3,2] and views(b3)[1][1] == 3 and b3[1][1] == 1 and 1 + 3 == 4 and 3 not in (1, 4, 2)
assert b3[1] == [1,1,2] != [1,3,2] and [a + b for a, b in zip(*b3)] == [2,4,3]
# card 5
t5 = [[1,0,3],[2,1,0],[1,1,1]]
assert views(t5)[1] == [2,1,3] and views(t5)[2] == [1,2,3] and t5[-1] == [1,1,1] and len({(2,1,3), (1,2,3), (1,1,1)}) == 3
# cards 6 and 7: every building on a 3 by 2 base with the three views
want = ([[True]*3, [True]*3], [3,2,1], [2,3])
fits = [h for h in ([list(p[:3]), list(p[3:])] for p in product(range(5), repeat=6)) if views(h) == want]
assert min(map(total, fits)) == 9 and max(map(total, fits)) == 11 and len(fits) > 1
assert [[3,2,1],[2,2,1]] in fits and [[3,1,1],[1,2,1]] in fits and total([[3,1,1],[1,2,1]]) == 9
assert sum(want[1]) == 6 and sum(want[2]) == 5 and 6 + 6 + 5 == 17 and 9 not in (11, 10, 6, 17, 5)
# card 8: other buildings share the purple building's views
g8 = [[2,1],[1,1],[1,2]]
same8 = [h for h in ([list(p[0:2]), list(p[2:4]), list(p[4:6])] for p in product(range(4), repeat=6)) if views(h) == views(g8)]
assert total(g8) == 8 and views(g8)[1] == [2,2] and views(g8)[2] == [2,1,2] and len(same8) > 1 and [[2,2],[1,1],[1,2]] in same8
# card 10: three different footprints
f10 = [[[3,3,1,1],[3,3,0,0],[3,3,0,0]], [[3,3,0,0],[3,3,1,1],[3,3,1,1]], [[3,3,0,0],[3,3,0,0],[3,3,1,1]]]
tops = [views(h)[0] for h in f10]
assert tops[0] != tops[2] and tops[1] != tops[2] and sum(v == 1 for r in f10[1] for v in r) == 4 and sum(v == 1 for r in f10[2] for v in r) == 2
# card 11: the view from the left is the view from the right reversed, and is a different picture
assert [1,3,2,2][::-1] == [2,2,3,1] and [2,2,3,1] != [1,3,2,2]
# card 12
t12 = [[2,3,0],[1,2,1],[0,1,4]]
assert total(t12) == 14 and sum(v > 0 for r in t12 for v in r) == 7 and sum(views(t12)[1]) == 9 and max(map(max, t12)) == 4 and 14 not in (7, 9, 4)
# card 13: a front view has a column exactly where the top view has a stack
t13 = [[1,0,1,1],[1,0,0,1]]
can = lambda cols: [c > 0 for c in cols] == [any(r[i] for r in t13) for i in range(4)]
assert not can([2,1,0,1]) and can([1,0,2,3]) and can([1,0,1,1])
# card 14
b14 = [[0,1,2],[1,1,1]]
assert views(b14)[1] == [1,1,2] and views(b14)[2] == [1,2] and sum(map(sum, views(b14)[0])) == 5 and sum(views(b14)[1]) == 4
```
