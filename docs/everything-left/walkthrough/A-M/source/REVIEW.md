# FIRST STEP
If P/out/<batch>.json does not exist yet, reply only "NOT READY" and stop. Else run: mkdir /tmp/claude-0/s/691146089621/scratchpad/plan/claim/<batch>-check . If it fails because it exists, reply only "ALREADY CLAIMED" and stop. (P = /tmp/claude-0/s/691146089621/scratchpad/plan)

# Review job
Read BRIEF.md in the same folder first: it holds the rules the cards must meet. You did not write the cards. For your batch:
1. Look at every now/ and fix/ picture the batch uses. Is it the right screen, clear, not blank, not covered by a pop-up, not misleading? Does the SUGGESTED picture show the change the words describe? Redo a bad picture with the kit (use batch name + "r" as the kit name), or set it to null if it cannot be made honest.
2. Test the claims against the code and the Brain, hardest on: "this is a bug", "already done", every number, and "past decision" claims. Correct or tone down what does not hold.
3. Is the question the real decision, answerable by a non-coder from the card alone? Is the recommended option sensible for the player and in line with past rulings? Fix words that are jargon or too long.
Edit out/<batch>.json directly, keep the format, validate it with python, and finish with one line per item you changed and why. Leave good cards alone. The repo is read only.
