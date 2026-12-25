# Brief: pi-and-circumference

| | |
|---|---|
| Title | π and the circumference |
| Year, strand | Year 7 Measurement |
| Curriculum | AC9M7M03, elaborations 1 (use one of radius, diameter or circumference to find the other two), 2 (compare circumference with diameter by measuring, to establish the formula) and 3 (π as the constant in the proportional relationship between circumference and diameter; historical approximations). SA: "In any circle, the ratio of the circumference to the diameter is always the same and is represented by the number pi (π)". |
| Unit | Circles, lesson 2 of 2 |
| Copy from | `parts-of-a-circle` (`circlePic`); `makeTable` in `tables-to-rules`; `makeDecimal` in `fractions-decimals-percentages` for answers to one decimal place. |
| New components | `makeRoll(host, o, ctx)`: a wheel that rolls one full turn along a track marked in wheel-widths (diameters), leaving its circumference on the track as a coloured strip. It takes the diameter, so a second, larger wheel uses the same code. |
| Target misconception | Thinking circumference ÷ diameter is larger for larger circles, and using π × radius for the circumference. No source claimed. |
| Terms | `circumference`, `diameter`, `radius`, `π` |
| Not in this lesson | Area of a circle, arcs and sectors (Year 8 and later). Why π is irrational (`irrational-numbers`, Year 8). |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8.

Fixed facts for card 12 (do not change): π = 3.14159…; 25/8 = 3.125 (a Babylonian value); 22/7 ≈ 3.1429 (Archimedes, Greece, about 250 BCE, showed π lies between 223/71 and 22/7); 3.1416 (Aryabhata, India, 499 CE); 355/113 ≈ 3.1415929 (Zu Chongzhi, China, 5th century CE).

## Cards

Section "A little more than three"
1. Hook: `makeRoll`. Roll a wheel one full turn. Choices: how many wheel-widths did it travel? Exactly 2; exactly 3; a little more than 3 (right); exactly 4.
2. `[2P]` A much larger wheel. Part 1: roll it and choose again (the same answer). Part 2, choices: for every circle, circumference ÷ diameter is: larger for larger circles; the same number (right); smaller for larger circles. This card surfaces the target misconception.
3. A table of made-up measurements for three round objects (circumference and diameter, to one decimal place). Type circumference ÷ diameter for the last one, to one decimal place. All three come to about 3.1.
4. `[B]` For every circle, circumference ÷ diameter is the same number: **π** ("pi"), about 3.14. Its decimal goes on for ever.

Section "C = π × d"
5. Choices: a diameter is given. Without working it out exactly, the circumference is closest to: three choices near 2 × d, 3 × d and 4 × d (the 3 × d one is right).
6. A diameter is given. Use π ≈ 3.14. Type the circumference to one decimal place.
7. A radius is given. Type the circumference. Plan for π × radius (the doubling is missed).
8. `[2P]` A bike wheel with a given diameter. Part 1: how far does the bike move in one turn of the wheel? Part 2: how far in 100 turns, in metres?
9. `[B]` Circumference = π × diameter. From a radius, double it first.

Section "Working backwards and looking back"
10. A circumference is given. Type the diameter. Plan for multiplying by π.
11. A tape around a tree trunk gives its circumference. About how wide is the trunk? Typed to the nearest centimetre.
12. Choices, using the fixed facts above: which old approximation is closest to π? 3; 25/8; 22/7; 355/113 (right). Each choice shows its decimal value.
13. Choices: a circle's diameter doubles. Its circumference: doubles (right); goes up by 2; is 4 times as long.
14. Choose all that apply: for a stated diameter, which are acceptable ways to give the circumference? The exact multiple of π (right); the value to one decimal place with 3.14 (right); 3 × d (an estimate only); a value ten times too large.
15. Claims. "π is larger for larger circles" (disagree). "The circumference is always a bit more than 3 times the diameter" (agree). "With a radius of 5 cm the circumference is π × 5 cm" (disagree).

## Finish
- Circumference ÷ diameter is the same for every circle: π, about 3.14.
- Circumference = π × diameter.
- From a radius, double it first.
- To go back from a circumference to a diameter, divide by π.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Say which answers accept both the 3.14 value and the calculator value of π.
