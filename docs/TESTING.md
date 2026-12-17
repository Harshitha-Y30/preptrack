# Testing notes

## Automated (server)
Run `cd server && npm test`. Integration tests start an in-memory MongoDB (`mongodb-memory-server`), which downloads a MongoDB binary the first time (needs internet once).

| Area | What is checked |
|---|---|
| Scheduler (unit) | Intervals 1/3/7/15; completing schedules tomorrow; un-completing clears data; re-saving "completed" keeps the schedule; mastery after 4 revisions |
| Auth | Token issued, hash never returned; duplicate email 409; weak password and bad email 400 with field errors; wrong password 401; missing or bad token 401 |
| Topics | Create, list, filter, search, update, delete; missing title, bad status, empty patch and bad id all 400; duplicate title in a subject 409; users cannot read, edit or delete each other's topics (404) |
| Revision | Not due today, due when the client's `before` date is later; four revisions reach mastery; a fifth is rejected; non-completed topics cannot be revised |
| Tests + analytics | Server computes totals and percent; marks above max and duplicate subjects rejected; summary equals hand-calculated values (OS 62.5%, CN 70%, trend 66.7 then 63.3, average 65); empty account returns zeros, not an error |
| Exam + templates | Set, read and clear the exam; blank name, past date, bad date and missing token rejected; templates list; applying a template creates topics, repeating skips duplicates, other users unaffected, unknown template 404 |
| Notifications | Pure builder: empty account, revision count and overdue flag, exam buckets (today, tomorrow, 3, 7, 14, 30 days), exam date as a Date object, weak areas under 50%, test reminders, milestones, sorting and unique ids. API: login and query validation, combined scenario, user isolation |
| Errors | Unknown route 404 as JSON; malformed JSON 400 |

| Workflows (`workflows.test.js`) | Full student journey; mock test list, delete and ownership; blank, null and invalid marks or dates rejected; expired token and deleted account; subject list and literal search |

Latest result: **70 passed, 0 failed.**
Also verified with a real MongoDB: seed script, login, `/analytics/summary` and `/topics/due` returned correct data, and the client production build succeeds.

## Manual checklist (do this yourself before the interview)
- [ ] Register with a weak password: the error appears under the field
- [ ] Log in with a wrong password: the message does not say which part was wrong
- [ ] Add a topic, mark it Completed: the toast mentions tomorrow's revision
- [ ] Add the same topic twice: "already exists" message
- [ ] Set a topic back to In progress: the revision info disappears
- [ ] Log a test with marks above the maximum: it is rejected
- [ ] Dashboard weak areas list the lowest subject first
- [ ] Stop the API and reload: the "cannot reach the server" message appears with Try again
- [ ] Delete the token in DevTools (Application, Local Storage) and click around: you are sent to Login
- [ ] Log in as a new user: the exam popup appears; pick an exam and a date, keep the starter syllabus ticked, and check the topics and the countdown chip
- [ ] Click the exam chip to change or remove the exam
- [ ] Complete a topic, then set the exam date a few days ahead: the bell shows a badge, and opening it lists the exam countdown
- [ ] Click a notification: it opens the right page and stops counting as unread
- [ ] "Mark all as read" clears the badge
- [ ] Turn on "Browser reminders" and allow the browser prompt
- [ ] Resize to phone width: layout stays usable

## Bug log
Add the real bugs you hit and fixed here. Interviewers like specifics.

| # | Symptom | Cause | Fix | How I confirmed |
|---|---|---|---|---|
| 1 | A test with blank marks was saved as 0 | `z.coerce.number` turns `""` and `null` into 0 | Accept only numbers and numeric strings | Tests in `workflows.test.js`; form shows an error |
| 2 | A test with `date: null` was saved as 1 January 1970 | `z.coerce.date` turns `null` into the epoch | Only strings are parsed as dates | Tests in `workflows.test.js` |
| 3 | Subject filter showed the old name after a rename | The list reloaded only when the topic count changed | Reload when the topics change | Renamed a subject in the browser |
