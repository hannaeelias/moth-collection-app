---
name: moth-bug-investigator
description: Investigate and diagnose bugs in the Moth Collection browser app, from reproduction and root-cause analysis through an approved minimal fix and test verification.
disable-model-invocation: true
---

# Moth Bug Investigator

Use this skill when the user asks to investigate a bug in the Moth Collection app. Work from observable behaviour and repository evidence; do not assume the reported cause is correct.

## Investigation workflow

1. **Clarify the bug.** Restate the reported behaviour and compare the expected result with the actual result. Note the affected page, inputs or actions, and any error message. Ask a focused question if a missing detail prevents a useful investigation.
2. **Reproduce it.** Turn the report into concrete, ordered steps. Use the existing test setup or a safe local reproduction where possible. Record whether the issue reproduces; distinguish verified observations from assumptions.
3. **Trace the relevant code.** Follow the affected flow through the browser UI, JavaScript modules, and localStorage as appropriate. Reuse existing validation, storage, and rendering helpers. Inspect the related tests and project instructions before drawing conclusions.
4. **Report findings before suggesting a fix.** Explain the reproduction, expected versus actual behaviour, evidence in the code, and the most likely root cause. Clearly label anything that could not be verified.
5. **Propose the smallest fix and wait.** Describe the minimal change and its intended effect. Do not edit application code or tests until the user approves that specific proposal. If approval is not given, stop after reporting findings and the proposed fix.
6. **Check regression-test coverage.** Inspect existing tests before recommending or adding one. Explain whether an existing test already covers the behaviour or whether a focused regression test is needed. Avoid duplicate tests. Do not add a test before the user approves implementation.
7. **Implement and verify after approval.** Keep changes limited to the approved fix and directly necessary regression test. Run the relevant existing tests using the project’s Node.js `node:test` setup (for example, `node --test` or a narrower existing test command). Report the exact command and actual pass/fail results; never claim an unrun check passed.

## Project-specific guidance

- The application runs in the browser. Trace the relevant page and its loaded JavaScript module rather than assuming a server-side flow.
- Moth collection data is stored in `localStorage`. Check the existing storage helpers and stored record shape; do not replace or reset saved user data during reproduction.
- Automated tests use Node.js `node:test`. Follow the existing test file style and browser-mocking helpers, and run the narrowest suitable test command first.
- Keep the fix small, preserve existing behaviour outside the bug, and avoid new dependencies or files unless the approved fix requires them.
- Do not silently hide errors or treat a plausible explanation as a confirmed root cause. Separate evidence, hypothesis, and conclusion in the report.