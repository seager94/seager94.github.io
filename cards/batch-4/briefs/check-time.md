# Brief: check-time (Level Check)

| | |
|---|---|
| Title | Level Check: Time |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M04 |
| Unit | Time. Lessons: `time-and-duration`, `time-zones`. |
| Copy from | `check-ratios` for the Level Check shape (BUILD-RULES section 8); take `makeTime`, `makeTimeLine` and helpers from the two lessons above. |
| Terms | None. A Level Check has no tappable definitions (no `TERMS` line). |

Eight new questions, interleaved (Rohrer and Taylor 2007). Questions 1, 4 and 6 surface the target misconceptions. The run chooses the times; they must differ from the times in the two lessons. Every time-zone question prints the UTC offsets it uses, taken from the fixed facts in the `time-zones` brief.

## Questions
1. `from: time-and-duration`. A start and a finish across an hour. Type the duration in hours and minutes. Plan for the decimal subtraction.
2. `from: time-zones`. A time in Adelaide (UTC+9:30). Type the time in Perth (UTC+8).
3. `from: time-and-duration`. A 12-hour time in the evening. Type it in 24-hour time.
4. `from: time-zones`. Choices: a time on Tuesday morning in Sydney (UTC+10). What is the time and day in London (UTC+0)?
5. `from: time-and-duration`. A start time and a duration that crosses midnight. Type the finish time.
6. `from: time-zones`. A flight's local departure and arrival times and the two offsets. Type the duration. Plan for the difference in clock times.
7. `from: time-and-duration`. Choices: 2.75 hours is 2 hours 45 minutes (right); 2 hours 75 minutes; 275 minutes.
8. `from: time-zones`. Two offsets, one negative. How many hours apart are the two places?

## Numbers
The run chooses the times and writes this section (cards/batch-4/README.md): one line per question, then a python block of asserts.
