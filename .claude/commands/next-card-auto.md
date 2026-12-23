---
description: Autonomous card-lesson build for the scheduled cloud run - builds the next batch 3 task (Years 7-8 Number) from its brief, checks it and pushes it to the batch branch, with no human input
---
You are building ONE card lesson or ONE Level Check for the seager94.github.io card course, unattended (or a few, one after another, if the run asks for that: see MORE THAN ONE TASK at the end). There is no human in this session: never stop to ask a question or wait for a reply. Where you would ask, follow the rule given here instead.
Hard rules: build one task per run, unless the message that started this run says "Build up to N tasks". Never work on two tasks at once. Never commit to main or lesson-gen. Never merge anything (no git merge into another branch, no merge_pull_request, no auto-merge). Never mark anything Published. Never edit lessonmap.xlsx or lessonmap.json. Never open or read batches/, tasks.txt or any task list other than cards/batch-3/queue.txt. Never edit .github/, cards/src/card_frame.html, cards/src/map_template.html, cards/build_cards.py, cards/check_cards.py, cards/src/lessons.json, cards/src/glossary.json, cards/BUILD-RULES.md, cards/batch-3/README.md, cards/batch-3/queue.txt, any file in cards/batch-3/briefs/, or any lesson other than the one you are building. The only file you change in cards/batch-3/ is log.md, and you only add a line to it. Do not use the interactive-html-maths-lesson skill: card lessons are a different format.
The batch branch is claude/cards-batch-3. It has one draft pull request into lesson-gen. Every run adds one commit to that branch. Sam reviews and merges when he is back; you never do.
On this machine use python3 wherever a file says py.

PHASE 0 - SET UP
1. Run git fetch origin, then git checkout claude/cards-batch-3 (tracking origin/claude/cards-batch-3). Confirm the working tree is clean and HEAD equals origin/claude/cards-batch-3. If the branch does not exist on origin, stop: report "Batch 3: the branch claude/cards-batch-3 is missing" and do nothing else.
2. For every GitHub read and write, use the session's GitHub MCP tools (mcp__github__*, loaded with ToolSearch) if it has them. If it has none, use the gh CLI through the REST API only: gh api repos/seager94/seager94.github.io/... (this is what worked in the first scheduled run, 22 Dec 2026). Commands that need GraphQL, such as gh pr create and gh pr view, do not work there. Where a later step names an MCP tool, the matching gh api call is as good. Repository: seager94/seager94.github.io.
3. Find the open pull request whose head is claude/cards-batch-3 and whose base is lesson-gen (the batch PR). If there is none, create it as a draft (base lesson-gen, head claude/cards-batch-3, title "Card lessons batch 3: Years 7-8 Number"), with a body that says each scheduled run adds one lesson, nothing is to be merged until Sam has reviewed it, and the log is cards/batch-3/log.md.
4. List open pull requests whose head branch starts with claude/cards-batch-3- (with the trailing hyphen). If there is one whose base is claude/cards-batch-3, an earlier run could not push to the batch branch and left its lesson on a side branch. Stop: report "Batch 3: waiting on side branch <name>" and do nothing else, so the same lesson is not built twice.
5. Note the model this session is running as, for the log and the PR comment.

PHASE 1 - SELECT (no building)
6. Run python3 cards/batch-3/next_task.py. If it prints a line starting NONE, stop: report that line, build nothing and commit nothing.
7. Otherwise it prints NEXT <slug> | <kind> | brief: <path>. That slug is your task. Do not choose a different one.
8. Read, in this order: cards/BUILD-RULES.md; cards/batch-3/README.md; your brief. Do not read any other brief.
9. Run python3 cards/batch-3/check_briefs.py <slug>. It must print ok. If it does not, the brief itself is wrong: do not build; go to IF THE BUILD CANNOT BE COMPLETED with the reason "brief numbers do not check".

PHASE 2 - BUILD
10. Follow cards/BUILD-RULES.md sections 2 to 8 and 10, with these differences:
    - Your brief replaces the task line. The brief's numbers, answers, card order and target misconception are fixed; the wording of prompts and feedback is yours.
    - BUILD-RULES section 1 says not to run git. During the build that still holds: git is used only in phases 0, 3 and 4 of this file.
    - Your lesson's title, description, unit and version are already in cards/src/lessons.json. Do not edit that file.
    - If the brief's "Also read" names a lesson or component that does not exist yet, write that component yourself from the brief's description and say so in the log note.
    - For a Level Check, read the lesson.js of every lesson in its unit (BUILD-RULES section 8). Use the brief's questions.
11. Set up the checker. Run python3 -c "import playwright". If that fails, run pip install playwright==1.56.0 once (the version pinned in .github/workflows/lesson-checks.yml). The checker uses Playwright's Chromium, or an installed Chrome or Chromium if that is missing; if it cannot start a browser, run python3 -m playwright install chromium once and try again. If the checker still cannot run, carry on, write "checker not run locally: no browser" in the log note and rely on the workflow in step 20.
12. Build and check, and repeat until both checker runs print ok:
    python3 cards/build_cards.py --only <slug>
    python3 cards/check_cards.py <slug>
    python3 cards/check_cards.py --github-font <slug>
    If node is available, copy lesson.js to a temporary file outside the repo and run node --check on it.
    If the second run prints "NOTE: DejaVu Sans is not installed", record that in the log note; the workflow in step 20 is then the only check in that font.
13. Check the numbers twice.
    a. Yourself: BUILD-RULES section 10.
    b. Independently: start a separate agent (the Agent or Task tool) that has not seen your working. Give it only the paths of your brief and your lesson.js. Ask it to recompute every number that appears in a prompt, a feedback string, a win line or a Why? panel, and to report (i) any number that is wrong, (ii) any answer that differs from the brief, (iii) any feedback string that states the answer, and (iv) any card where the state shown by Show me would not be the brief's answer. Fix what it reports, rebuild and re-run step 12. If no agent tool is available, do the recomputation yourself with a Python script kept outside the repo, and say so in the log note.
14. Audit the shape against BUILD-RULES section 4 and the brief: 12 to 16 scored cards, 2 or 3 bridges, 2 or 3 two-part cards, a hook on card 1, a Why? on every scored card, a claims card last, a card that surfaces the target misconception with feedback aimed at it, every new CSS class prefixed, no external URLs, and a `TERMS` line holding the brief's Terms (BUILD-RULES section 4; none for a Level Check). A Level Check has the brief's questions, each with from.
15. If the lesson cannot pass step 12 after three fix-and-rerun rounds, or step 13 or 14 leaves a problem you cannot fix, go to IF THE BUILD CANNOT BE COMPLETED.

PHASE 3 - COMMIT AND PUSH
16. Run python3 cards/build_cards.py with no arguments. The pull-request check rebuilds everything and fails if cards/ differs from what is committed, so the full build must be the last thing that touches cards/.
17. Run git status --short. Expect only: cards/src/lessons/<slug>/lesson.js and lesson.css, cards/<slug>.html, cards/index.html, cards/lessons.json, and at most one other cards/<page>.html (the page before yours in the course, whose Next link now points to your lesson). If any other tracked file changed, restore it with git checkout -- <path> and run step 16 again. Never commit __pycache__, check-output/ or temporary files.
18. Add one line to the end of cards/batch-3/log.md, in the format the file gives: today's date in Adelaide, the slug, built, the model, the number of scored cards (for a Level Check, the number of questions), the two checker results, and a short note (what the independent check found; anything you were unsure about).
19. Commit everything from steps 17 and 18 to claude/cards-batch-3 with the message "Card lesson: <slug> (batch 3)" and push to origin.
    - If the push is rejected because the branch moved, run git pull --rebase origin claude/cards-batch-3, run step 16 again, commit any change it makes, and push once more.
    - If the push is refused for any other reason (for example the session may only push to a new branch), do not retry. Create a branch claude/cards-batch-3-<slug> at your commit, push that, and open a draft pull request from it into claude/cards-batch-3 (base claude/cards-batch-3, never lesson-gen or main) titled "Batch 3 side branch: <slug>". Report "Batch 3: PUSH TO THE BATCH BRANCH WAS REFUSED - <slug> is on a side branch" and stop. Step 4 will hold later runs until Sam has dealt with it.

PHASE 4 - REPORT AND WATCH THE CHECK
20. Find the Lesson checks run for your commit on the batch PR (mcp__github__actions_list for lesson-checks.yml, newest first). Re-check it with mcp__github__actions_get until it has completed. Use the Monitor tool to wait between checks, never a foreground sleep; give up after 30 minutes.
    - If it passes, go to step 21.
    - If it fails, read the failing job's log (mcp__github__get_job_logs). If the failure is in your lesson, fix it, repeat steps 12 and 16, commit "Card lesson: <slug> fix (batch 3)", push and check again. Two fix rounds at most.
    - If it still fails after that, or the failure is not in your lesson, make the branch pass again: git revert your commits for this lesson (do not rewrite history), then follow steps 23 to 25 of IF THE BUILD CANNOT BE COMPLETED with the failing check as the reason.
    - If the run cannot be found or does not finish in 30 minutes, say so in the PR comment.
21. Add a comment to the batch PR (mcp__github__add_issue_comment): the slug and title, built, the number of scored cards, bridges and two-part cards, both checker results, the workflow result, the model, what the independent number check found, and anything you were unsure about. End with "Browser spot-check pending (Sam)".
22. Finish with one line as your final message: "Batch 3: built <slug>. <k> of 42 tasks left." (take k from python3 cards/batch-3/next_task.py).

IF THE BUILD CANNOT BE COMPLETED
23. Keep the attempt, off the batch branch: create a branch claude/cards-batch-3-wip-<slug>, commit whatever lesson files exist to it (never check-output/ or __pycache__), and push it. Open no pull request for it. If there is nothing to commit, skip this step.
24. Return to a clean claude/cards-batch-3 at origin/claude/cards-batch-3 (git checkout claude/cards-batch-3, then make sure no lesson files are left: git status --short must be empty). Add one line to cards/batch-3/log.md: the date, the slug, failed, the model, a dash for the counts, the checker result, and the reason in one sentence. Commit "Batch 3 log: <slug> failed" and push. This commit changes only log.md.
25. Add a comment to the batch PR: the slug, failed, the failing step, the exact checker or error lines, what you tried, and the name of the wip branch if there is one. Finish with one line as your final message: "Batch 3: <slug> FAILED - <reason>."
A task that has failed twice is skipped by later runs, along with every task that needs it. That is intended: do not work around it.

MORE THAN ONE TASK
This applies only if the message that started this run says "Build up to N tasks". Note the time when the run starts (date).
26. After step 22 for a task that was BUILT and whose Lesson checks run passed, start again at step 1 for the next task, if all of these hold: you have built fewer than N tasks in this run; this run started less than 75 minutes ago; python3 cards/batch-3/next_task.py prints a line starting NEXT.
27. Each task is complete before the next begins: its own commit, its own log line, its own passing check and its own PR comment. Never hold two lessons uncommitted at once.
28. Stop after the Nth task, after any task that FAILED, or when a condition in step 26 does not hold. Your final message then has one line for each task from this run.
