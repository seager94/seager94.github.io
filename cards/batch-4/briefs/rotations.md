# Brief: rotations

| | |
|---|---|
| Title | Rotations and combined transformations |
| Year, strand | Year 7 Space |
| Curriculum | AC9M7SP03 (rotations about a given point), elaborations 1 (transform shapes and record the transformations), 2 (different ways to produce the same transformation) and 3 (patterns from combinations of translations, reflections and rotations). SA: "Geometrical transformations of points and 2-dimensional shapes can be represented on a Cartesian plane". |
| Unit | Transformations, lesson 2 of 2 |
| Copy from | `translations-and-reflections` (`makeShape`, `apply`). |
| New components | `makeShape` gains a rotate mode: a marked centre, a turn-left and a turn-right button (a quarter turn each), and an arm drawn from the centre to one corner that turns with the shape. No new function is needed if `apply` already handles quarter turns about a point. |
| Target misconception | Turning a shape about its own middle or corner when another centre is given, and mixing up clockwise with anticlockwise (Küchemann 1981). |
| Terms | `rotation`, `image`, `transformation`, `origin` |
| Not in this lesson | Angles other than quarter, half and three-quarter turns. Rotational symmetry. Enlargements (Year 8). Use shapes with no symmetry, as in the last lesson. |

Scored cards: 13. Bridges: 2. Two-part: cards 3, 8.

## Cards

Section "Turning about a point"
1. Hook: an L shape near the origin and three possible images after a quarter turn clockwise about the origin. Choices: the right one; the anticlockwise one; one turned about the shape's own corner.
2. A point with given coordinates. Tap its image after a quarter turn clockwise about the origin. The arm from the origin is shown.
3. `[2P]` Part 1: tap the image of a point after a half turn about the origin. Part 2, choices: for a half turn, does it matter whether you turn clockwise or anticlockwise? No, both end in the same place (right); yes.
4. `[B]` A **rotation** turns every point about a fixed centre through the same angle. Each point stays the same distance from the centre.

Section "Shapes"
5. `makeShape` in place mode: rotate a triangle a quarter turn anticlockwise about the origin.
6. Rotate a shape a quarter turn about a marked point that is not the origin and not on the shape. Plan for a turn about the shape's own corner. This card surfaces the target misconception.
7. An object and its image after a quarter turn. Three points are marked. Tap the centre of rotation.
8. `[2P]` A point's coordinates are given. Part 1: type its image after a quarter turn anticlockwise about the origin. Part 2: type its image after a half turn about the origin.
9. `[B]` Half turn about the **origin**: both coordinates change sign. Quarter turn: the two numbers swap places and one changes sign. Check which one on the grid.

Section "Putting transformations together"
10. Three pictures of an object and its image. For each: translation, reflection or rotation?
11. Choices: a shape is reflected in the x-axis and its image is reflected in the y-axis. Which single transformation does the same job? A half turn about the origin (right); a translation; a reflection in the x-axis.
12. How many quarter turns clockwise end in the same place as one quarter turn anticlockwise? Typed.
13. Choose all that apply: which of these stay the same under a translation, a reflection or a rotation? Side lengths, angles and area (right); position; which way the shape faces.
14. A pinwheel pattern made from one triangle turned about a point in quarter turns. Choices: which transformation takes blade 1 to blade 2? A quarter turn about the centre (right); a reflection in the x-axis; a translation.
15. Claims. "To rotate a shape about the origin, turn it about its own middle" (disagree). "After a half turn about the origin, (3, −2) goes to (−3, 2)" (agree). "A rotation changes the lengths of the sides" (disagree).

## Finish
- A rotation needs a centre, an angle and a direction.
- Every point stays the same distance from the centre.
- Half turn about the origin: both coordinates change sign.
- Translations, reflections and rotations all keep the size and shape.

## Numbers
Written by the run (29 Dec 2026). A quarter turn anticlockwise about the origin sends (x, y) to (−y, x); clockwise sends it to (y, −x); a half turn sends it to (−x, −y). Every shape is an L or a scalene triangle, so it has no symmetry. Card 12 has a second part that the brief does not list (the student checks the typed answer with the turn buttons), so there are three two-part cards: 3, 8 and 12.

1. L shape with corners (1, 1), (3, 1), (3, 2), (2, 2), (2, 4), (1, 4). Quarter turn clockwise about the origin: picture B, with the corner (1, 1) going to (1, −1). Wrong: picture A (anticlockwise, corner at (−1, 1)), picture C (turned clockwise about its own corner (1, 1), which stays put).
2. P (2, 4), quarter turn clockwise about the origin. Answer (4, −2). Wrong: (−4, 2) (anticlockwise), (−2, −4) (half turn), (2, −4) and (−2, 4) (reflections), any point not √20 from the origin.
3. Part 1: Q (3, −4), half turn about the origin. Answer (−3, 4). Wrong: (−4, −3) and (4, 3) (quarter turns), (3, 4) and (−3, −4) (reflections). Part 2: the direction does not matter for a half turn (clockwise through (−4, −3), anticlockwise through (4, 3), both end at (−3, 4)).
5. Triangle A (2, 2), B (5, 2), C (5, 4), quarter turn anticlockwise about the origin. Answer A′ (−2, 2), B′ (−2, 5), C′ (−4, 5). Wrong: clockwise (2, −2), (2, −5), (4, −5); half turn; a turn about its own corner A, B or C; a reflection; a slide.
6. Triangle A (1, 1), B (3, 1), C (1, 4), quarter turn clockwise about P (4, 2), on a grid from −2 to 7 across and −3 to 6 up. Answer A′ (3, 5), B′ (3, 3), C′ (6, 5). Wrong: a turn about its own corner A, B or C (the target misconception; all six such images fit on the grid); a turn about the origin, clockwise (1, −1), (1, −3), (4, −1); anticlockwise about P (5, −1), (5, 1), (2, −1); half turn about P.
7. Triangle A (3, 2), B (5, 2), C (5, 5) and its image A′ (−2, 1), B′ (−2, 3), C′ (−5, 3). Marked points P (0, 0), Q (1, −1), R (1, 3). Answer Q (a quarter turn anticlockwise). Wrong: P (the origin: A is √13 away and A′ is √5 away), R (between the triangles: A is √5 away and A′ is √13 away).
8. S (1, 5). Part 1: quarter turn anticlockwise about the origin. Answer (−5, 1). Wrong: (5, −1) (clockwise), (5, 1) (swapped, no sign change), (−1, 5) and (1, −5) (reflections), (−1, −5) (half turn), (−5, −1). Part 2: half turn of S. Answer (−1, −5). Wrong: (5, −1) (half turn of the part 1 answer), (−5, 1) (the quarter turn again), (−1, 5) and (1, −5), (−5, −1).
10. Picture A: (−4, 1), (−1, 1), (−4, 3) reflected in the y-axis. Picture B: (1, 1), (3, 1), (3, 4) turned a half turn about the origin. Picture C: (1, 1), (4, 1), (1, 3) turned a quarter turn clockwise about the origin. Answer: reflection, rotation, rotation (not one of each, so the last row cannot be found by elimination).
11. Triangle A (2, 2), B (4, 2), C (2, 5), reflected in the x-axis to (2, −2), (4, −2), (2, −5), then in the y-axis to (−2, −2), (−4, −2), (−2, −5). Answer: a half turn about the origin. Wrong: a translation, a reflection in the x-axis.
12. Triangle A (2, 2), B (5, 2), C (2, 4) and its image after one quarter turn anticlockwise about the origin, (−2, 2), (−2, 5), (−4, 2). Part 1: the smallest number of quarter turns clockwise that ends in the same place. Answer 3. Wrong: 1, 2, 4; 7 and 11 end in the same place but are not the smallest, and get their own message. Part 2: the student turns the triangle with the Clockwise button until it is on the outline: 3 presses.
13. Always the same under a translation, a reflection or a rotation: side lengths, angles, area. Not always: position, which way the shape faces. The Why? panel uses card 5's triangle: AB = 3, BC = 2, area 3 square units.
14. Pinwheel blade 1: (0, 0), (4, 0), (4, 2). Blade 2 is blade 1 after a quarter turn anticlockwise about the origin: (0, 0), (0, 4), (−2, 4). Blades 3 and 4 are the next two quarter turns. Answer: a quarter turn about the centre. Wrong: a reflection in the x-axis (gives (0, 0), (4, 0), (4, −2), which is not a blade), a translation.
15. Ava disagree, Ben agree ((3, −2) goes to (−3, 2) after a half turn about the origin), Cam disagree.

```python
def rot(pts, turns, c=(0, 0)):
    out = []
    for x, y in pts:
        x, y = x - c[0], y - c[1]
        for _ in range(turns % 4):
            x, y = -y, x          # one quarter turn anticlockwise
        out.append((x + c[0], y + c[1]))
    return out
fx = lambda pts: [(x, -y) for x, y in pts]      # reflect in the x-axis
fy = lambda pts: [(-x, y) for x, y in pts]      # reflect in the y-axis
d2 = lambda a, b: (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
inside = lambda pts, x0, x1, y0, y1: all(x0 <= x <= x1 and y0 <= y <= y1 for x, y in pts)

# 1
L1 = [(1, 1), (3, 1), (3, 2), (2, 2), (2, 4), (1, 4)]
B1, A1, C1 = rot(L1, -1), rot(L1, 1), rot(L1, -1, (1, 1))
assert B1[0] == (1, -1) and A1[0] == (-1, 1) and C1[0] == (1, 1)
assert sorted(B1) != sorted(A1) and sorted(B1) != sorted(C1) and sorted(A1) != sorted(C1)
assert all(inside(s, -5, 5, -4, 5) for s in (L1, A1, B1, C1))
# 2
P = (2, 4)
assert rot([P], -1) == [(4, -2)] and rot([P], 1) == [(-4, 2)] and rot([P], 2) == [(-2, -4)]
assert (4, -2) not in [(-4, 2), (-2, -4), (2, -4), (-2, 4), P] and d2(P, (0, 0)) == d2((4, -2), (0, 0)) == 20
# 3
Q = (3, -4)
assert rot([Q], 2) == [(-3, 4)] and rot([Q], -1) == [(-4, -3)] and rot([Q], 1) == [(4, 3)]
assert rot(rot([Q], -1), -1) == rot(rot([Q], 1), 1) == [(-3, 4)]
assert (-3, 4) not in [(-4, -3), (4, 3), (3, 4), (-3, -4), Q]
# 5
T5 = [(2, 2), (5, 2), (5, 4)]
I5 = rot(T5, 1)
assert I5 == [(-2, 2), (-2, 5), (-4, 5)]
wrong5 = [rot(T5, -1), rot(T5, 2), fx(T5), fy(T5)] + [rot(T5, s, c) for c in T5 for s in (1, -1)]
assert rot(T5, -1) == [(2, -2), (2, -5), (4, -5)] and all(w != I5 for w in wrong5)
assert all(inside(w, -5, 5, -5, 5) for w in [I5, rot(T5, -1), rot(T5, 2), fx(T5), fy(T5), rot(T5, 1, T5[0]), rot(T5, -1, T5[0])])
# 6
T6, P6 = [(1, 1), (3, 1), (1, 4)], (4, 2)
I6 = rot(T6, -1, P6)
assert I6 == [(3, 5), (3, 3), (6, 5)]
own6 = [rot(T6, s, c) for c in T6 for s in (1, -1)]
wrong6 = own6 + [rot(T6, -1), rot(T6, 1, P6), rot(T6, 2, P6)]
assert rot(T6, -1) == [(1, -1), (1, -3), (4, -1)] and rot(T6, 1, P6) == [(5, -1), (5, 1), (2, -1)]
assert all(w != I6 for w in wrong6) and all(inside(w, -2, 7, -3, 6) for w in own6 + [I6, rot(T6, -1), rot(T6, 1, P6)])
assert P6 not in T6 and P6 != (0, 0) and all(d2(P6, a) == d2(P6, b) for a, b in zip(T6, I6))
# 7
T7, Q7, P7, R7 = [(3, 2), (5, 2), (5, 5)], (1, -1), (0, 0), (1, 3)
I7 = rot(T7, 1, Q7)
assert I7 == [(-2, 1), (-2, 3), (-5, 3)]
assert d2(Q7, T7[0]) == d2(Q7, I7[0]) == 13
assert (d2(P7, T7[0]), d2(P7, I7[0])) == (13, 5) and (d2(R7, T7[0]), d2(R7, I7[0])) == (5, 13)
assert all(rot(T7, s, c) != I7 for c in (P7, R7) for s in (1, -1, 2))      # neither other point works, whichever way it turns
# 8
S = (1, 5)
assert rot([S], 1) == [(-5, 1)] and rot([S], -1) == [(5, -1)] and rot([S], 2) == [(-1, -5)]
assert (-5, 1) not in [(5, -1), (5, 1), (-1, 5), (1, -5), (-1, -5), (-5, -1), S]
assert rot([(-5, 1)], 2) == [(5, -1)] and (-1, -5) not in [(5, -1), (-5, 1), (-1, 5), (1, -5), (-5, -1), S]
# 10
TA, TB, TC = [(-4, 1), (-1, 1), (-4, 3)], [(1, 1), (3, 1), (3, 4)], [(1, 1), (4, 1), (1, 3)]
assert fy(TA) == [(4, 1), (1, 1), (4, 3)] and rot(TB, 2) == [(-1, -1), (-3, -1), (-3, -4)] and rot(TC, -1) == [(1, -1), (1, -4), (3, -1)]
assert all(inside(s, -5, 5, -4, 4) for s in (TA, fy(TA), TB, rot(TB, 2), TC, rot(TC, -1)))
# 11
T11 = [(2, 2), (4, 2), (2, 5)]
assert fx(T11) == [(2, -2), (4, -2), (2, -5)] and fy(fx(T11)) == [(-2, -2), (-4, -2), (-2, -5)] == rot(T11, 2)
assert fy(fx(T11)) != fx(T11) and len({(q[0] - p[0], q[1] - p[1]) for p, q in zip(T11, rot(T11, 2))}) > 1      # not a reflection in the x-axis, not a translation
# 12
T12 = [(2, 2), (5, 2), (2, 4)]
assert rot(T12, 1) == [(-2, 2), (-2, 5), (-4, 2)]
assert [n for n in range(1, 12) if rot(T12, -n) == rot(T12, 1)] == [3, 7, 11] and 4 - 1 == 3
assert all(inside(rot(T12, n), -6, 6, -6, 6) for n in range(4))
# 13
assert d2(T5[0], T5[1]) == d2(I5[0], I5[1]) == 9 and d2(T5[1], T5[2]) == d2(I5[1], I5[2]) == 4 and 3 * 2 / 2 == 3
# 14
B14 = [(0, 0), (4, 0), (4, 2)]
assert rot(B14, 1) == [(0, 0), (0, 4), (-2, 4)]
blades = [sorted(rot(B14, n)) for n in range(4)]
assert sorted(fx(B14)) not in blades and sorted(fy(B14)) not in blades
assert len({(q[0] - p[0], q[1] - p[1]) for p, q in zip(B14, rot(B14, 1))}) > 1
# 15
assert rot([(3, -2)], 2) == [(-3, 2)]
# no two triangles are the same list of corners
tris = [T5, T6, T7, TA, TB, TC, T11, T12, B14]
assert len({tuple(t) for t in tris}) == len(tris)
```
