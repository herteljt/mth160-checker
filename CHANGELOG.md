# Changelog

Versions follow MAJOR.MINOR.PATCH.
- MAJOR or MINOR: the template layout, tested cells, or grading rules changed. Students must use the matching template (the checker compares major.minor).
- PATCH: wording, messages, packaging, or fixes that do not change what is tested.

## 1.7.7 (Fall 2026)
- APY partial credit: when every APY answer cell except F1 (the highest-bank cell) is correct in all scenarios, only 2 of the 7 points are lost (CONFIG.points.apyWinner). Feedback: "* APY Comparison Calculator does not determine highest bank. (-2 points)".

## 1.7.6 (Fall 2026)
- The grader remembers the grading seed, template marker, trap word and closing line in the browser you use (localStorage), so they only need to be entered once. They are not stored in the published files.

## 1.7.5 (Fall 2026)
- The personal note box is empty by default. A new "Insert draft note" button fills in the keyword-based draft with [TEXT] when you want it.

## 1.7.4 (Fall 2026)
- The grader lists students, and writes the CSV, alphabetically by last name (from the First_Last file name, otherwise the typed name).

## 1.7.3 (Fall 2026)
- Shorter feedback bullets: "* Compound Interest calculator. Case 3 is not working correctly. (-2 points)" for calculator tabs (several cases listed as "Cases 1 and 3 are..."), and "* Federal Income Tax Estimator does not work correctly. (-8 points)" for the tax and APY tabs. The detailed failures remain in the row details.

## 1.7.2 (Fall 2026)
- Income Tax and APY tabs that were not done now appear in the feedback as "* Federal Income Tax Estimator (not done)" with no points shown, after the main list. A tab counts as not done when at least 60% of its answer cells have no formula (before, any one formula in the tab made it count as attempted).

## 1.7.1 (Fall 2026)
- The personal note box now starts with a draft in your voice containing [TEXT] for you to complete, with a career line chosen from reflection keywords (accountant, marketing, finance, or general). Mentions of an Excel certification add a sentence about it. A red reminder shows while [TEXT] remains. Keywords account* and certif* added to the highlighter.

## 1.7.0 (Fall 2026)
- Feedback text no longer lists the Income Tax or APY tab as lost points when the tab was not attempted (no formulas in its answer cells). Scores and the grader's own Points lost line are unchanged. If those tabs were attempted but have errors, they are still listed.

## 1.6.9 (Fall 2026)
- Partial credit on the five calculator tabs: points lost = tab points x (failed test cases / total), rounded down, at least 1 if any fail. Example: 1 of 3 Present Value tests failing is -2 of 8. All other categories stay all-or-nothing.

## 1.6.8 (Fall 2026)
- LOG and LOG10 are accepted on the Compound Interest, Future Value, and Present Value tabs only (the answer there is a ratio of logs, so the base cancels). Continuous Compounded Interest must use LN. Other functions are still flagged.

## 1.6.7 (Fall 2026)
- (Superseded by 1.6.8) LOG and LOG10 allowed on every tab.

## 1.6.6 (Fall 2026)
- Instructions (5 points) are scored only on the five calculator tabs (Simple Interest through Present Value). The APY and Income Tax tabs are still checked and listed as "(not scored)", so unfinished instructions there lose nothing. Configurable in CONFIG.instructionTabs.

## 1.6.5 (Fall 2026)
- Feedback rewritten in the instructor's style: varied openers (Great/Good/Excellent work, Nice job, Well done), "Everything looks good" when all automated checks passed, bulleted fixes with points in parentheses, optional per-student personal note, a "Scratchwork not submitted" tick that adds that line, and a thank-you line that varies by student. The score line and Submission Info notes were removed from the student text.

## 1.6.4 (Fall 2026)
- Points rebalanced: Instructions on every tab is 5 (was 10) and Only allowed operations is 15 (was 10). Base is still 25.

## 1.6.3 (Fall 2026)
- Feedback closing line is pre-filled with an end-of-semester thank you ("Thank you for all of your work this semester. Have a great break!"). Edit or clear it on the grader page; the command-line grader uses the same default.

## 1.6.2 (Fall 2026)
- Grader: 10 reflection points are added to a student's score when a reflection of at least 50 words is present (CONFIG.manual.reflectionMinWords). Scores now show out of 90 (CSV: `auto_score`, `max`, and a `reflection_pts` column). Quality is still yours to score; adjust by hand.
- Student page: the reflection checkbox is ticked automatically when a reflection is found on the Submission Info tab.

## 1.6.1 (Fall 2026)
- The file name no longer affects points: Template and layout (5) now depends only on the current template and all tabs. A wrong file name is still reported (checker page and grader row details).
- Grader: the reflection is highlighted by topic groups (learned, tools, career and relevance, struggle and growth) with a count per group and a note when a group has no hits. Reading aid only.
- Student feedback: the opening line now varies by how the student did (all passed, one category lost, two or three, four or more).

## 1.6.0 (Fall 2026)
- Grader: each student's row details include a copyable feedback text box (greeting by first name, automated score, categories that lost points with a short reason, Submission Info items to fix, optional closing line). The CSV gains a final `feedback` column.

## 1.5.9 (Fall 2026)
- Student page: a red warning box at the top when the Submission Info tab is empty or incomplete (lists each missing item and says the reflection is scored from that tab), a softer "Last step: paste your submission code" box when only the code is missing, and a warning beside the reflection checkbox when the word count is outside 200 to 250.

## 1.5.8 (Fall 2026)
- Student page: "Estimated grade" box with two checkboxes (reflection, scratchwork). Checked items add 10 points each to the automated points and the page shows the total out of 100, the percent, and the letter grade from the class scale (A 92+, AB 88, B 82, BC 78, C 72, D 62, F below). The scale and manual points are in CONFIG (manual, gradeScale).

## 1.5.7 (Fall 2026)
- Template 1.2.6: every calculator tab has a gray "Hint (delete this line)" fill-in-the-blank starter under Instructions. The checker ignores cells that start with "Hint" and does not count instructions that still contain blanks (____).

## 1.5.6 (Fall 2026)
- APY Comparison Calculator: the IF requirement is now met by an IF in F1 or anywhere in the logic area (B23:B34), so ="Bank "&B27 is accepted when B27 holds the logic. Template 1.2.5: the APY logic note allows the & symbol.

## 1.5.5 (Fall 2026)
- Template 1.2.4: the Credit Card Interest daily table (E5:F34) is now a yellow LOGIC AREA, matching the other tabs. Row 35 shows the Average of the daily balances (E35) and the Total interest (F35), so the Average Daily Balance answer (B13) uses E35 directly.

## 1.5.4 (Fall 2026)
- Federal Income Tax Estimator is now worth 8 points (the 1-point spreadsheet upload item was removed). Automated core total is 80. Template unchanged (v1.2.3).
- The "required test values typed in" check was removed (3 points); Instructions on every tab is now 10 points. The submission code's base flags are now 3 digits (B###).

## 1.5.3 (Fall 2026)
- Template 1.2.3: every logic area now carries the same note: "Use IF and AND only. Do not use MAX, MIN, VLOOKUP, IFS, or any other built-in function." The instruction to write one IF per bracket is removed.
- Income Tax Estimator: the yellow logic area is larger (D4:J12 for Single, D19:J27 for Married Filing Jointly) so students have room for more than one column of logic. The checker counts IF formulas in the larger area (still at least 7 per filer).
- No change to scoring or tests otherwise.

## 1.5.2 (Fall 2026)
- Template 1.2.2: guidance added next to each logic area. Income Tax Estimator (both filers): write one IF formula per bracket, AND and OR allowed, no MIN, MAX, VLOOKUP, SUMIF, IFS, or other built-in functions. APY Calculator: use IF and AND only, and use an IF in F1 to name the winning bank. Card Interest: use IF statements in the balance column.
- No change to scoring or tests.

## 1.5.1 (Fall 2026)
- Template 1.2.1: the Simple Interest answer cells B4 (Case 1) and B12 (Case 2) now carry the word FINDING, like the other answer cells.
- No change to scoring or tests.

## 1.5.0 (Fall 2026)
- Template 1.2.0: the GPA extra-credit tab is replaced by "Extra Credit - Card Interest". It models one 30-day billing cycle with simple daily interest: inputs for starting balance, APR, one purchase and one payment (amount and day), a 30-row daily table (balance and daily interest), and outputs for interest charged, average daily balance, and ending balance. The template pre-fills the column totals (SUM in E35 and F35).
- Checker: five randomized scenarios (no activity, purchase only, payment only, purchase then payment, payment then purchase). Each scenario checks the three outputs and all 30 daily balances and daily interest values. Each balance in E5:E34 must use an IF statement. Still worth 2 points of extra credit.
- Long lists of failed cells are shortened to the first six on the student page.
- Conventions the tests assume: 30-day cycle, daily rate = APR / 365, a purchase or payment counts in the balance from its day on, interest is not added to the balance until the cycle ends, no rounding, no grace period.

## 1.4.0 (Fall 2026)
- Template 1.1.0: new first tab, Submission Info, with the link to the checker, name, people worked with, minutes, AI statement (dropdown) and description, other sources, unfinished work, the reflection (with a live word count, 200 to 250 words), honor statement, a submit checklist, and the submission code cell. The code cell moved from Simple Interest J9 to Submission Info B27. Templates 1.0.x no longer pass the version check.
- The checker reads the Submission Info tab. Missing or wrong fields (and a reflection outside 200 to 250 words, or a typed name that differs from the file name) appear under "Things to fix" on the student page. They do not change the score.
- The grader shows each student's answers and full reflection in the row details, adds a "Submission Info" column, and flags files with issues for review. New CSV columns: `minutes`, `worked_with`, `ai_use`, `reflection_words`, `cover_issues`.
- The function check and the test recalculation skip the Submission Info tab (its word-count formula is part of the template).

## 1.3.1 (Fall 2026)
- Instructor grader page: added a collapsible key that explains the columns, categories, code statuses, integrity results, and a suggested review order. Hovering over a code status shows its meaning.
- No change to scoring, test values, or the template.

## 1.3.0 (Fall 2026)
- The submission code now travels inside the spreadsheet. Students paste it into Simple Interest!J9 and submit the file. The grader and `cli.js` read the code from each file; the quiz export is optional and is used only for files with no code of their own.
- The file fingerprint ignores the cell that holds the code, so pasting the code does not change it, while any later edit to the work still does (`FILE_CHANGED`). Fingerprints of files without a code are unchanged.
- New status `NAME_MISMATCH` (a valid code issued under another name, such as a copied file). New CSV column `code_source`. A file with no code is now `NO_CODE` even when no quiz export is loaded.
- Student page tells the student whether the file already holds a code, and whether it is current.
- Template 1.0.2: labeled code cell (J8 and J9); rate cells display as 4.50% instead of 5%; the Payment cells on Future Value and Present Value (B21) no longer show as percentages. No change to tested cells. Template 1.0.0 and 1.0.1 files still pass the version check.
- Fixed an extra empty column in the `CODE_NO_FILE` rows of the CSV.

## 1.2.4 (Fall 2026)
- Student checker page redesigned: a donut chart of the score, a "Things to fix" list shown first, a collapsed "Works" list, and a collapsed detailed breakdown by category.
- No change to scoring, test values, or the template.

## 1.2.3 (Fall 2026)
- Find-the-time tests for Compound Interest, Future Value, and Present Value no longer draw 1 compounding period per year. With n = 1 a formula that left n out of the answer gave the right number by coincidence and passed.
- No change to scoring, test values, or the template.

## 1.2.2 (Fall 2026)
- Release reorganized into separate folders for published files, instructor-only tools, and the student template.
- No change to scoring or to what students see.

## 1.2.1 (Fall 2026)
- Instructor settings are read from a local file that is never published. Several values per setting are accepted.
- Template 1.0.1: internal change only. Layout and tested cells are unchanged, so 1.0.0 files still pass the version check.

## 1.2.0 (Fall 2026)
- New instructor page, `grader.html`: grades a whole class in the browser (Canvas .zip or several .xlsx files, optional quiz CSV, grading seed typed at run time). Nothing is uploaded. Download the same CSV the command-line script produces.
- Shared grading logic moved to `grading.js`.

## 1.1.0 (Fall 2026)
- Automated all-or-nothing scoring by category (template and layout, allowed operations, instructions, test values, five calculators, tax, APY, GPA extra credit). Points are set in `CONFIG.points`.
- New check: students must leave the published test values typed in the input cells of each required tab.
- Student page shows the estimated automated points and a submission code with a copy button.
- Fix: the tax logic-area IF count now looks only at the yellow logic area (D4:G12 and D19:G27).

## 1.0.0 (Fall 2026)
- First versioned release.
- Checker: file name, allowed functions, instructions, IF-logic checks, and randomized answer tests for all tabs.
- Template: cleared example values, shaded input cells, 2026 federal tax brackets (Rev. Proc. 2025-32).
