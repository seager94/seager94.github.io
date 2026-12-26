# Brief: time-and-duration

| | |
|---|---|
| Title | 24-hour time and duration |
| Year, strand | Year 8 Measurement |
| Curriculum | AC9M8M04 (solve problems involving duration, including using 12- and 24-hour time). SA: "Duration can be quantified using units of time, including 12- and 24-hour time, and compared across different time zones". |
| Unit | Time, lesson 1 of 2 |
| Copy from | `adding-integers` (`makeHop`: jumps along a number line); the pilots for `makeBlanks` (hours and minutes typed in two boxes), `makeChoices`, `makeClaims`, `whyBox`. |
| New components | `makeTimeLine(host, o, ctx)`: a time line with the hours marked. The student builds a duration in jumps: to the next hour, whole hours, then the minutes left; each jump is labelled and the jumps are added underneath. `makeTime(host, o, ctx)`: a time entry with plus and minus buttons for hours and minutes, showing the time in 12-hour and 24-hour form (either can be hidden). The next lesson copies both. |
| Target misconception | Treating time as base 10: subtracting 9.45 from 11.20, or writing 1 hour 75 minutes (Kamii and Russell 2012). Also 12 am and 12 pm at midnight and midday. |
| Terms | `24-hour time`, `duration` |
| Not in this lesson | Time zones (next lesson). Seconds and speeds. |

Scored cards: 13. Bridges: 2. Two-part: cards 2, 8.

Write 24-hour times with a colon (14:35) and 12-hour times as 2:35 pm. Timetables are made up.

## Cards

Section "How long?"
1. Hook: a bus leaves at a quarter to an hour in the morning and arrives 20 minutes past a later hour. Choices: how long is the trip? The right duration; the answer from subtracting as decimals; one that counts an hour too many. This card surfaces the target misconception.
2. `[2P]` `makeTimeLine` for another trip. Part 1: how many minutes to the next hour? Part 2: type the whole duration in hours and minutes.
3. A 12-hour time in the afternoon. Type it in 24-hour time.
4. `[B]` **24-hour time** counts on past midday: add 12 to a pm hour. 00:00 is midnight and 12:00 is midday.

Section "24-hour time"
5. Choices: a 24-hour time in the evening. Which 12-hour time is it?
6. Choices: half past twelve at night in 24-hour time is 00:30 (right); 12:30; 24:30.
7. A start and a finish in 24-hour time on the same day. Type the duration in hours and minutes.
8. `[2P]` A night shift that starts late in the evening and finishes the next morning. Part 1: the time from the start to midnight. Part 2: the whole duration.
9. `[B]` There are 60 minutes in an hour, so time is not base 10. Jump to the next hour, count the whole hours, then add the minutes left.

Section "Using durations"
10. A start time in 24-hour time and a duration. Type the finish time.
11. Choices: 1.5 hours is 1 hour 50 minutes; 1 hour 30 minutes (right); 150 minutes.
12. A made-up train timetable with four trains. Choices: which is the latest train that arrives by a stated time?
13. A shift of a stated number of hours and 45 minutes. Type it as a decimal number of hours (for working out pay).
14. Three durations in hours and minutes. Type their total in hours and minutes. Plan for a total with more than 59 minutes.
15. Claims. "From 9:45 to 11:20 is 1 hour 75 minutes" (disagree). "17:40 is 5:40 pm" (agree). "2.25 hours is 2 hours 25 minutes" (disagree).

## Finish
- 24-hour time: add 12 to pm hours; midnight is 00:00.
- An hour has 60 minutes: do not subtract times as decimals.
- For a duration, jump to the next hour, then count on.
- 0.5 of an hour is 30 minutes; 0.25 is 15 minutes.

## Numbers
The run chooses the times and writes this section (cards/batch-4/README.md): one line per scored card, then a python block of asserts (use datetime.timedelta). Keep the claims card's times.
