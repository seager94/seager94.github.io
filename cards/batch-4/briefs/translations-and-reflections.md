# Brief: translations-and-reflections

| | |
|---|---|
| Title | Translations and reflections |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP03, elaborations 1 (transform shapes in the Cartesian plane, describing and recording the transformations) and 2 (different ways to produce the same transformation). Translations, and reflections in the x-axis or the y-axis. SA: "Geometrical transformations of points and 2-dimensional shapes can be represented on a Cartesian plane". |
| Unit | Transformations, lesson 1 of 2 |
| Copy from | `plotting-points` (`makePlane`, `stillPlane`: the four-quadrant plane with tappable grid points); `makeBlanks` in the pilots for coordinates typed as two boxes; `makePick` in `index-laws`. |
| New components | `makeShape(host, o, ctx)`: on `makePlane`, a yellow shape (the object, corners labelled A, B, C) and a purple shape (the image, A′, B′, C′). Modes: place (the student taps the grid points of the image's corners in order); move (arrow buttons slide the image one unit at a time, and flip buttons reflect it in an axis); still (both are drawn). Grid points are at least 28 px apart at 390 px wide, so the plane shows −6 to 6 at most. `apply(points, t)` returns the image under a translation, a reflection in an axis or (for the next lesson) a rotation in quarter turns about a point. |
| Target misconception | Reflecting by sliding, so the image is not flipped, and reflecting in the other axis (Küchemann 1981). In translations, counting grid points, not steps. |
| Terms | `translation`, `reflection`, `image`, `coordinates` |
| Not in this lesson | Rotations (next lesson). Reflections in other lines. Enlargements (Year 8). Use shapes with no line of symmetry (a scalene right-angled triangle, an L or a flag), so that a slide and a flip can be told apart. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "Translations"
1. Hook: a triangle and its image after a slide. The coordinates of A and A′ are given. Type the coordinates of B′, given B.
2. `makeShape` in move mode: translate the shape a stated number of units left and down. The check is the final position.
3. `[2P]` An object and its image. Part 1: type the translation as units right or left and units up or down. Part 2: type the image of a point that is not drawn, under the same translation. Plan for counting grid points (one too many).
4. `[B]` A **translation** slides every point the same distance in the same direction. Right or left changes x. Up or down changes y.

Section "Reflections"
5. A point and the y-axis as the mirror. Tap its image.
6. `makeShape` in place mode: reflect a triangle in the x-axis. Plan for an image that has been slid across the axis without flipping. This card surfaces the target misconception.
7. A point's coordinates are given. Type its image after a reflection in the y-axis. Plan for the other axis and for both signs changed.
8. `[2P]` An object and its image. Part 1, choices: which axis was the mirror? Part 2, choices: a reflection in the x-axis keeps x and changes the sign of y (right); keeps y and changes the sign of x; changes both signs.
9. `[B]` In a **reflection**, each point and its **image** are the same distance from the mirror line, on opposite sides, and the shape is flipped. In the x-axis, (x, y) goes to (x, −y). In the y-axis, (x, y) goes to (−x, y).

Section "Which one, and one after another"
10. Three pictures of an object and its image. For each: translation or reflection?
11. A translation followed by a second translation. Type the single translation that does the same job.
12. Choices: a shape is reflected in the y-axis, and its image is reflected in the y-axis again. Where does it end up? Where it started (right); twice as far from the axis; on the other side of the x-axis.
13. A triangle with one corner on the y-axis is reflected in the y-axis. Tap the corner that does not move.
14. A border pattern repeats one motif along a row. The coordinates of one point on two neighbouring motifs are given. Type the translation that takes each motif to the next.
15. Claims. "A reflection slides the shape to the other side of the axis without changing which way it faces" (disagree). "A translation changes the coordinates of every corner by the same amounts" (agree). "Reflecting in the x-axis changes the sign of the x-coordinate" (disagree).

## Finish
- Translation: every point moves the same distance in the same direction.
- Reflection: every point crosses the mirror line to the same distance on the other side, and the shape is flipped.
- x-axis as the mirror: y changes sign. y-axis as the mirror: x changes sign.
- Neither changes the size or shape.

## Numbers
Chosen by the run (28 Dec 2026). Every shape is a scalene triangle, so a slide and a flip can be told apart. No point whose image is asked for lies on an axis or has coordinates of equal size, except on card 13.

1. Triangle A(−5, 1), B(−1, 1), C(−5, 4), translated 6 right and 3 down: A′(1, −2), B′(5, −2), C′(1, 1). Answer B′ = (5, −2). Wrong: (1, −2) (that is A′), (5, 4) (up, not down), (5, 1) (x only), (−7, 4) (the other way), (−2, 5) (order), (5, −1) and (1, −1) (the signs of A or of B changed). (Numbers changed by the run: with 2 down, A′ was (1, −1), which is B with both signs changed, and A with both signs changed was the answer.)
2. Triangle A(−1, 1), B(2, 1), C(2, 3) on a plane from −6 to 6 across and −3 to 6 up, so that every wrong slide below can be made. Slide 4 left and 3 down. Answer A′(−5, −2), B′(−2, −2), C′(−2, 0). Wrong: 4 right 3 up; 3 left 4 down (numbers swapped); 3 left 2 down (grid points counted, one too few steps); one direction wrong.
3. Triangle A(−5, −4), B(−2, −4), C(−5, −2) and its image A′(2, 1), B′(5, 1), C′(2, 3). Part 1 answer: 7 right, 5 up. Wrong: 8 and 6 (grid points counted: one too many), 7 left 5 down (image to object), 5 right 7 up (swapped). Part 2: the point (−10, −9) goes to (−3, −4). Wrong: (−17, −14) (subtracted), (−5, −2) (7 and 5 swapped), (−2, −3) (8 and 6).
5. P(−4, 3), mirror the y-axis. Answer (4, 3). Wrong: (−4, −3) (the x-axis), (4, −3) (both), a point on the y-axis, a point still on the left.
6. Triangle A(2, 1), B(5, 1), C(2, 5) reflected in the x-axis (the plane shows −5 to 5 each way, so grid points are 28 px apart or more on a phone). Answer A′(2, −1), B′(5, −1), C′(2, −5). Wrong: any slide of the triangle (for example A′(2, −5), B′(5, −5), C′(2, −1)); the y-axis (−2, 1), (−5, 1), (−2, 5); both signs changed; the right three points with the labels in another order.
7. (5, −2) reflected in the y-axis. Answer (−5, −2). Wrong: (5, 2) (the x-axis, or the minus sign dropped), (−5, 2) (both signs), (−2, −5) and (2, 5) (order). (Numbers changed by the run: from (−5, 2), dropping the minus sign gave the answer.)
8. Triangle A(−6, 1), B(−2, 1), C(−2, 4) and its image A′(−6, −1), B′(−2, −1), C′(−2, −4). Part 1 answer: the x-axis (first choice). Wrong: the y-axis; neither, it is a translation. Part 2 answer: keeps x and changes the sign of y (second choice).
10. Picture A: (−4, 1), (−1, 1), (−4, 3) to (4, 1), (1, 1), (4, 3): a reflection (in the y-axis). Picture B: (−4, −1), (−2, −1), (−4, 2) to (1, −1), (3, −1), (1, 2): a translation, 5 right, across the y-axis. Picture C: (1, 1), (4, 1), (4, 3) to (1, −1), (4, −1), (4, −3): a reflection (in the x-axis).
11. 8 right and 2 down, then 3 left and 6 up. Answer: 5 right, 4 up. Wrong: 11 and 8 (sizes added), the first or the second translation alone, 5 left 4 down. Picture: A(−6, −1), B(−4, −1), C(−6, 2), then (2, −3), (4, −3), (2, 0), then (−1, 3), (1, 3), (−1, 6).
12. Triangle A(1, −2), B(5, −2), C(5, −4) and its image in the y-axis (−1, −2), (−5, −2), (−5, −4). Answer: back where it started (second choice).
13. Triangle A(−4, 0), B(0, 3), C(−2, 5), reflected in the y-axis. Answer: B. Wrong: A (it is on the other axis), C.
14. Shapes 3 wide, repeated every 4 units: marked corners at (−6, 3), (−2, 3), (2, 3). Given (−2, 3) and (2, 3). Answer: 4 right, 0 up or down. Wrong: 0 (2 − 2, signs ignored), 3 (the width of one shape), 5 (grid points counted).
15. Claims: disagree, agree, disagree.

```python
def tr(pts, dx, dy): return [(x + dx, y + dy) for x, y in pts]
def rx(pts): return [(x, -y) for x, y in pts]      # mirror: the x-axis
def ry(pts): return [(-x, y) for x, y in pts]      # mirror: the y-axis
def is_slide(a, b): return len({(q[0] - p[0], q[1] - p[1]) for p, q in zip(a, b)}) == 1
def scalene(t):
    d = sorted((t[i][0] - t[i - 1][0]) ** 2 + (t[i][1] - t[i - 1][1]) ** 2 for i in range(3))
    return len(set(d)) == 3
def clear(p): return p[0] != 0 and p[1] != 0 and abs(p[0]) != abs(p[1])

# 1
T1 = [(-5, 1), (-1, 1), (-5, 4)]
assert scalene(T1) and tr(T1, 6, -3) == [(1, -2), (5, -2), (1, 1)]
assert len({(5, -2), (1, -2), (5, 4), (5, 1), (-7, 4), (-2, 5), (5, -1), (1, -1)}) == 8 and clear((5, -2))
# 2
T2 = [(-1, 1), (2, 1), (2, 3)]
assert scalene(T2) and tr(T2, -4, -3) == [(-5, -2), (-2, -2), (-2, 0)]
assert all(-6 <= x + dx <= 6 and -3 <= y + dy <= 6 for x, y in T2 for dx, dy in [(-4, -3), (4, 3), (-3, -4), (-3, -2), (4, -3), (-4, 3)])
assert len({(-4, -3), (4, 3), (-3, -4), (-3, -2), (4, -3), (-4, 3)}) == 6
# 3
T3 = [(-5, -4), (-2, -4), (-5, -2)]
assert scalene(T3) and tr(T3, 7, 5) == [(2, 1), (5, 1), (2, 3)]
assert (7, 5) not in [(8, 6), (-7, -5), (5, 7), (6, 4)]
assert tr([(-10, -9)], 7, 5) == [(-3, -4)] and clear((-3, -4))
assert len({(-3, -4), (-17, -14), (-5, -2), (-2, -3)}) == 4
# 5
assert ry([(-4, 3)]) == [(4, 3)] and rx([(-4, 3)]) == [(-4, -3)] and clear((-4, 3))
# 6
T6 = [(2, 1), (5, 1), (2, 5)]
assert scalene(T6) and rx(T6) == [(2, -1), (5, -1), (2, -5)] and all(clear(p) for p in T6)
assert not is_slide(T6, rx(T6)) and is_slide(T6, [(2, -5), (5, -5), (2, -1)])
assert ry(T6) != rx(T6) and rx(ry(T6)) != rx(T6)
# 7
assert ry([(5, -2)]) == [(-5, -2)] and clear((5, -2))
assert len({(-5, -2), (5, 2), (-5, 2), (-2, -5), (2, 5), (abs(5), abs(-2))}) == 5 and (abs(5), abs(-2)) != (-5, -2)
# 8
T8 = [(-6, 1), (-2, 1), (-2, 4)]
assert scalene(T8) and rx(T8) == [(-6, -1), (-2, -1), (-2, -4)] and all(clear(p) for p in T8)
assert ry(T8) != rx(T8) and not is_slide(T8, rx(T8))
# 10
A, B, C = [(-4, 1), (-1, 1), (-4, 3)], [(-4, -1), (-2, -1), (-4, 2)], [(1, 1), (4, 1), (4, 3)]
assert scalene(A) and scalene(B) and scalene(C)
assert ry(A) == [(4, 1), (1, 1), (4, 3)] and not is_slide(A, ry(A))
assert tr(B, 5, 0) == [(1, -1), (3, -1), (1, 2)] and tr(B, 5, 0) != ry(B) and tr(B, 5, 0) != rx(B)
assert rx(C) == [(1, -1), (4, -1), (4, -3)] and not is_slide(C, rx(C))
# 11
assert (8 - 3, -2 + 6) == (5, 4) and (5, 4) not in [(11, 8), (8, -2), (-3, 6), (-5, -4)]
assert 5 not in (8, 2, 3, 6) and 4 not in (8, 2, 3, 6)
T11 = [(-6, -1), (-4, -1), (-6, 2)]
assert scalene(T11) and tr(T11, 8, -2) == [(2, -3), (4, -3), (2, 0)] and tr(tr(T11, 8, -2), -3, 6) == [(-1, 3), (1, 3), (-1, 6)] == tr(T11, 5, 4)
# 12
T12 = [(1, -2), (5, -2), (5, -4)]
assert scalene(T12) and ry(T12) == [(-1, -2), (-5, -2), (-5, -4)] and ry(ry(T12)) == T12
# 13
T13 = [(-4, 0), (0, 3), (-2, 5)]
assert scalene(T13) and [p for p in T13 if ry([p]) == [p]] == [(0, 3)] and [p for p in T13 if rx([p]) == [p]] == [(-4, 0)]
# 14
marks = [(-6, 3), (-2, 3), (2, 3)]
assert all(b[0] - a[0] == 4 and b[1] - a[1] == 0 for a, b in zip(marks, marks[1:]))
assert 2 - (-2) == 4 and 2 - 2 == 0 and 4 not in (3, 5, 0) and 4 not in (-2, 3, 2)
```
