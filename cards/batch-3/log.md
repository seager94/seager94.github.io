# Card lessons batch 3: build log

One line per build run, newest at the bottom. Scheduled runs append here; nothing else edits this file.

Format: `date (Adelaide) | slug | built or failed | model | scored cards | checker | note`

A slug with two `failed` lines is skipped by later runs, along with every task that needs it.
To retry it, delete its `failed` lines.

| Date | Slug | Result | Model | Scored cards | Checker | Note |
|---|---|---|---|---|---|---|
| 2026-12-22 | equivalent-fractions | built | Fable 5.2 (chat session) | 13 | ok, and ok in the GitHub font | Pilot. Waiting on Sam's review. |
| 2026-12-22 | percentage-of-an-amount | built | Fable 5.2 (chat session) | 12 | ok, and ok in the GitHub font | Pilot. Waiting on Sam's review. |
| 2026-12-22 | fractions-on-the-number-line | built | Fable 5.2 (scheduled run) | 14 | ok, and ok in the GitHub font | New component makeRL (rlSvg, rlPic, svgVal, nm). Independent agent check: no wrong numbers, answers match the brief; it found three small wording gaps in feedback, now fixed. Unsure: the zoom strip option of makeRL is written but no card here uses it, so it is untested; on a phone the 12-jump lines (cards 13, 15) give tap targets about 26px wide. |
| 2026-12-23 | fractions-decimals-percentages | built | Fable 5.2 (scheduled run) | 13 | ok, and ok in the GitHub font | New components makeHundred (hundredSvg, hundredPic) and makeDecimal; makeDecimal takes a % suffix, so it replaces makeAnswer here (cards 5 and 15 can then answer 0.25, 1.25 and 12.5 with their own feedback). Independent agent check: all answers match the brief; it found one feedback line that was false for 12/75 and one ambiguous "second and third marks", both reworded. Unsure: on a desktop the grid cells are about 21px (mouse only; they are bigger on a phone); card 15 shows two grids, so 125 can be counted; the brief says 0.7 is 7 columns but this grid shades along rows, so the lesson says 7 full rows. |
| 2026-12-23 | rounding | built | Fable 5.2 (scheduled run) | 14 | ok, and ok in the GitHub font | The brief said to use makeRL with its zoom strip, but makeRL labels marks as fractions and only puts points on marks, so this lesson has its own decimal line (dlSvg, dlPic, makeDL, with the same zoom idea); makeRL zoom is still untested. makeBlanks here takes negative integers; gradeRound marks a rounded decimal digit for digit. Independent agent check: all answers match the brief; it found one false feedback line (card 5 called 4 the nearest whole number to 3.47) and one that gave the order away on card 3, both reworded. Unsure: card 1 uses a line from 8 to 11 (the brief said 9 to 10) so the labels do not give the answer; cards 1 and 2 accept the two whole numbers in either order, card 3 asks for left to right and checks it; cards 8, 9 and 11 to 14 have no picture on the card, only in Why?. |
