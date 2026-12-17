# Development with Code0

The brief asks for 3 to 5 development activities where Code0 was used, explaining how it helped, what I verified myself, and the outcome.

> **Fill this in from your own Code0 sessions.** Install the extension (frigga.code0 in VS Code), open this project, and run each activity below with the suggested prompt. Then replace every `[...]` with what really happened: the actual output, what was wrong or missing, what you changed. Do not submit anything you did not do; interviewers will ask follow-ups.

---

## Activity 1: Understanding the codebase
**Prompt to try:** "Explain how a request flows from `POST /api/topics/:id/revise` through routes, middleware and controller to MongoDB. List any risks."
- **What Code0 produced:** [summary of its explanation]
- **How it helped:** [e.g. found the middleware order, confirmed where ownership is checked]
- **What I verified myself:** [e.g. added `console.log` or stepped through with the debugger to confirm the order; read `topicRoutes.js` and `revision.js`]
- **Outcome:** [e.g. understood why `/due` must be declared before `/:id`]

## Activity 2: API creation
**Prompt to try:** "Add `GET /api/topics/stats` returning counts per status for the logged-in user. Follow the existing controller and validation style."
- **What Code0 produced:** [files and code it created or changed]
- **How it helped:** [...]
- **What I verified myself:** [Postman/curl for 200, 401 without token, user isolation with two accounts; added a Supertest case]
- **Outcome:** [kept, edited or dropped, and why]

## Activity 3: Database integration
**Prompt to try:** "Write an aggregation that returns each subject's average percent across all test attempts, lowest first. Marks are in `subjectScores[]`."
- **What Code0 produced:** [pipeline]
- **How it helped:** [...]
- **What I verified myself:** [compared the result to hand-calculated numbers; checked whether it used a simple or a weighted average and decided which is right]
- **Outcome:** [final pipeline in `analyticsController.js`]

## Activity 4: Debugging
**Prompt to try:** paste a real error you hit (CORS, `jwt expired`, `E11000 duplicate key`, a React state bug) with the relevant code.
- **Error / symptom:** [exact message]
- **Code0's suggestion:** [...]
- **What I verified myself:** [reproduced first, applied the fix, confirmed the error is gone and nothing else broke]
- **Outcome:** [final fix, plus a regression test if possible]

## Activity 5: Testing and refactoring
**Prompt to try:** "Write Supertest cases for the revision endpoints, including failure cases" or "Find duplicated logic in the controllers and refactor it."
- **What Code0 produced:** [...]
- **How it helped:** [...]
- **What I verified myself:** [ran `npm test`; broke the code on purpose to confirm each new test can fail; reviewed the diff line by line]
- **Outcome:** [tests added or code refactored, pass count before and after]

---

## What I learned about working with an AI tool
[2 to 3 honest sentences: where it saved time, where it was wrong or too generic, and how you checked its work.]
