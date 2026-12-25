# Brief: pythagoras-theorem

| | |
|---|---|
| Title | Pythagoras’ theorem |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M06 (use Pythagoras’ theorem to solve problems involving the side lengths of right-angled triangles), elaborations 1 (applications, demonstrations and proofs from Egypt and Mesopotamia, Greece, India and China) and 2 (unknown side lengths in right-angled triangles, and practical applications). SA: as for `perimeter-of-composite-shapes`. Sam's decision 2 (25 Dec 2026): this lesson finds the hypotenuse; the shorter side and the test for a right angle are the next two lessons. |
| Unit | Pythagoras’ theorem, lesson 1 of 3 |
| Copy from | `irrationals-in-measurement` (`makeDots`: tilted squares on a dot grid and how their areas were found; `rightAngle`); `square-numbers`; `irrational-numbers` for square roots that are not whole. |
| New components | `pythPic(o)`: a right-angled triangle drawn to scale with a square on each side; each square can show its area, a blue `?` or nothing. `rightTri(o)`: a labelled right-angled triangle in any orientation, with tappable sides. `makeSlideProof(host, o, ctx)`: four copies of one right-angled triangle inside a large square; a button slides them between two arrangements, one leaving a single tilted square empty and the other leaving two smaller squares empty. The next two lessons copy the first two. |
| Target misconception | Adding the two sides (c = a + b), stopping at c² without the square root, and taking the side that looks longest or slopes as the hypotenuse. No source claimed. |
| Terms | `hypotenuse`, `Pythagoras’ theorem`, `square root`, `right angle` |
| Not in this lesson | Finding a shorter side (next lesson). Testing for a right angle and triples (lesson 3). Trigonometry (Year 9). |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 6.

Fixed facts for card 13 (do not change): the relationship was used long before Pythagoras. A clay tablet from Mesopotamia (Plimpton 322, about 1800 BCE) lists whole-number side lengths that fit it; Indian texts (the Sulbasutras, about 800 to 500 BCE) state it for building altars; a Chinese text (the Zhoubi Suanjing) proves the 3, 4, 5 case with a diagram; Greek mathematicians, including Pythagoras (about 500 BCE) and Euclid (about 300 BCE), gave proofs.

## Cards

Section "Squares on the sides"
1. Hook: `pythPic` on a dot grid for a 3, 4, 5 triangle, with the two smaller squares' areas shown. What is the area of the tilted square? Typed. (The surround-and-subtract method from `irrationals-in-measurement` is offered as the hint.)
2. `[2P]` A second triangle with whole-number shorter sides whose tilted square is not a square number. Part 1: the area of the tilted square. Part 2, choices: the two smaller squares together are less than; equal to (right); more than the tilted square.
3. A right-angled triangle turned so that its right angle is at the top. Tap the hypotenuse. Plan for the side at the bottom.
4. `[B]` In a right-angled triangle, the square on the **hypotenuse** equals the sum of the squares on the other two sides: a² + b² = c².

Section "Finding the hypotenuse"
5. `makeSlideProof`: slide the four triangles. Choices: the empty space is the same in both pictures, so c² = a² + b² (right); larger in the second picture; smaller in the second picture.
6. `[2P]` Two shorter sides are given (a triple). Part 1: type c². Part 2: type c. Plan for the sum of the sides, and for c² given as c. This card surfaces the target misconception.
7. A different triple, drawn in another orientation. Type the hypotenuse.
8. Two shorter sides whose squares add to a number that is not a square. Type the hypotenuse to one decimal place.
9. `[B]` Square the two shorter sides, add, then take the **square root**. The hypotenuse is the longest side: check that your answer is longer than both of the others and shorter than their sum.

Section "Using it"
10. Choices: two shorter sides are given. Which of three lengths could be the hypotenuse? One equal to their sum; the right one; one shorter than the longer side.
11. A rectangular park with a diagonal path. Type the length of the path, then the win line gives how much shorter it is than walking two sides.
12. Two points on a grid, with the right-angled triangle between them drawn. Type the distance between the points.
13. Choices, using the fixed facts above: which statement is true? The relationship was known in Mesopotamia, India and China as well as in Greece (right); Pythagoras was the first person to use it; it was first found in the 1600s.
14. Choices: a triangle with no right angle and two sides labelled. Can a² + b² = c² give its third side? No, the theorem is for right-angled triangles (right); yes; yes, if c is the longest side.
15. Claims. "The hypotenuse of a triangle with shorter sides 6 and 8 is 14" (disagree). "The hypotenuse is always opposite the right angle" (agree). "If a² + b² is 50, then c is 50" (disagree).

## Finish
- The hypotenuse is opposite the right angle and is the longest side.
- a² + b² = c².
- Square, add, then take the square root.
- The theorem is only for right-angled triangles.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Do not use the shorter sides 2 and 2, where a + b and a × b and a² are all 4.
