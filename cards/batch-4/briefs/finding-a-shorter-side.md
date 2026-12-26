# Brief: finding-a-shorter-side

| | |
|---|---|
| Title | Finding a shorter side |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M06, elaboration 2 (use Pythagoras’ theorem to determine unknown lengths of sides in right-angled triangles, and in practical applications). SA: as for `perimeter-of-composite-shapes`. |
| Unit | Pythagoras’ theorem, lesson 2 of 3 |
| Copy from | `pythagoras-theorem` (`pythPic`, `rightTri`); `makePick` in `index-laws`. |
| New components | None. |
| Target misconception | Adding the squares every time, whichever side is unknown, and subtracting the side lengths themselves. No source claimed. |
| Terms | `hypotenuse`, `Pythagoras’ theorem`, `square root` |
| Not in this lesson | Testing whether a triangle is right-angled (next lesson). Problems in three dimensions. |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8.

## Cards

Section "Take a square away"
1. Hook: `pythPic` with the area of the square on the hypotenuse and the area of one smaller square shown. What is the area of the third square? Typed.
2. `[2P]` The hypotenuse and one shorter side are given (a triple). Part 1: the area of the square on the missing side. Part 2: the missing side.
3. Choices: the hypotenuse and one shorter side are given. Which working finds the other side? Square both, subtract, take the square root (right); square both, add, take the square root; subtract the two lengths.
4. `[B]` To find a shorter side: square the **hypotenuse**, subtract the square of the side you know, then take the **square root**.

Section "Add or subtract?"
5. The hypotenuse and one shorter side of a triple. Type the other side. Plan for adding the squares. This card surfaces the target misconception.
6. Three triangles, each with a `?` on a different side. For each: add the squares, or subtract?
7. A different triple in another orientation. Type the missing shorter side.
8. `[2P]` A hypotenuse and a shorter side whose squares differ by a number that is not a square. Part 1: the square of the missing side. Part 2: the missing side to one decimal place.
9. `[B]` Check: a shorter side must be shorter than the hypotenuse. If your answer is longer, you added when you needed to subtract.

Section "Using it"
10. A ladder of stated length leans on a wall with its foot a stated distance from the wall. How high up the wall does it reach?
11. A rectangle's diagonal and one side are given. Type the other side.
12. A triangle with two equal sides of stated length and a stated base. Type its height (the height cuts the base in half). Plan for using the whole base.
13. A triangle with its two shorter sides given, placed among the subtract questions. Type the hypotenuse. Plan for subtracting.
14. The triangle from card 12 with new numbers. Type its area (find the height first).
15. Claims. "With Pythagoras’ theorem you always add the two squares" (disagree). "With a hypotenuse of 13 and one side of 5, the other side is 12" (agree). "With a hypotenuse of 10 and one side of 6, the other side is 4" (disagree).

## Finish
- Unknown hypotenuse: add the squares.
- Unknown shorter side: subtract from the square of the hypotenuse.
- Then take the square root.
- A shorter side is shorter than the hypotenuse.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts.
