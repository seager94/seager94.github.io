# Brief: scale-on-maps-and-plans

| | |
|---|---|
| Title | Scale on maps and plans |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M07, elaboration 1 (modelling and solving problems with scales on maps and plans, and magnification factors, applying ratios and proportions). SA: as for `perimeter-of-composite-shapes`. |
| Unit | Rates and scale, lesson 4 of 4 |
| Copy from | `rates` (`makeDouble`: centimetres on the plan above, metres in real life below); `ratios` (equivalent ratios); `makeDecimal` in `fractions-decimals-percentages`. |
| New components | `makeMap(host, o, ctx)`: a made-up map or floor plan drawn on a centimetre grid, with a scale (as a ratio or a scale bar) and a ruler: the student taps two marked places and the distance between them on the page is shown in centimetres. Place names are invented. |
| Target misconception | Adding the scale number instead of multiplying (Hart 1984), reading 1 : 50 as "1 cm is 50 m", and losing track of units when a map scale has many zeros. |
| Terms | `scale`, `ratio` |
| Not in this lesson | Scale factors for area and volume (Year 9). Bearings and compass directions. Similar figures (see `similar-shapes`). |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8.

## Cards

Section "Plans"
1. Hook: a floor plan where 1 cm stands for 1 m. A room is a stated number of centimetres long on the plan. How long is the real room? Typed in metres.
2. `[2P]` A plan with scale 1 : 100. Part 1: a length on the plan in centimetres, type the real length in centimetres. Part 2: type it in metres.
3. Choices: what does a scale of 1 : 50 mean? 1 cm on the plan is 50 cm in real life (right); 1 cm on the plan is 50 m; the plan is 50 cm wide. This card surfaces the target misconception.
4. `[B]` A **scale** of 1 : n means every real length is n times the length on the plan, in the same units.

Section "Maps"
5. A real wall of stated length. How long is it on a plan with a stated scale? Typed in centimetres.
6. A map with scale 1 : 100 000. A distance on the map in centimetres. Type the real distance in kilometres. Plan for an answer still in centimetres.
7. `makeMap` with a scale bar. Measure between two places and type the real distance.
8. `[2P]` A second pair of places on the same map. Part 1: the distance on the map. Part 2: the real distance.
9. `[B]` Multiply by the scale first, then change the units: 100 cm = 1 m, and 100 000 cm = 1 km.

Section "Finding and choosing a scale"
10. A door of stated real height is drawn a stated number of centimetres tall. Type the scale as 1 : n.
11. A model car at a stated scale and the real car's length in metres. Type the model's length in centimetres.
12. An insect of stated length in millimetres is drawn a stated number of centimetres long. Type the magnification as n : 1.
13. Choices: which scale suits a plan of a classroom on one sheet of paper? 1 : 50 (right); 1 : 5; 1 : 5000.
14. A walking route in three legs, each measured on a map in centimetres, with the map's scale. Type the total distance in kilometres.
15. Claims. "On a 1 : 200 plan, a 3 cm line stands for 203 cm" (disagree). "On a 1 : 100 plan, 5 cm stands for 5 m" (agree). "A 1 : 50 plan shows more detail of a room than a 1 : 500 plan the same size" (agree).

## Finish
- 1 : n means real lengths are n times plan lengths, in the same units.
- Plan to real: multiply. Real to plan: divide.
- Change the units after using the scale.
- Scale = plan length : real length, in the same units.

## Numbers
The run chooses the numbers and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts. Keep the claims card's numbers.
