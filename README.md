# PrepTrack: study and mock-test tracker

A MERN app for students preparing for competitive exams. Log what you study, record every mock test, and see which subjects need work. Completed topics come back for revision on a spaced schedule (1, 3, 7 and 15 days).

**Problem:** students track progress in scattered notes and spreadsheets, so they can't tell which subjects are weak or when a topic needs revising.

## Features
- **Auth:** register and login with JWT and bcrypt; session restored on reload; expired tokens log the user out.
- **Topics:** create, edit, delete, search and filter by subject or status. Each topic has a 0-100% progress bar (0 = not started, 100 = completed) and shows when it was last updated.
- **Revision scheduler:** completing a topic schedules revisions after 1, 3, 7 and 15 days. After the fourth it is "mastered". A *Revise today* list on the dashboard shows what is due.
- **Exam setup:** choose your exam (GATE CSE, ECE, EE, ME, CE, CH, IN or DA, JEE Main, NEET UG, Campus placements, or your own) and an exam date. The dashboard shows a countdown, and you can import an editable starter syllabus. Everything stays optional.
- **Notifications:** a bell with an unread badge. It reminds you about topics due for revision (and overdue ones), the exam countdown over the last 30 days, subjects averaging under 50%, a mock test after 14 quiet days, and syllabus milestones. Optional browser pop-ups for revision and exam alerts.
- **Mock test log:** enter marks per subject; the server computes totals and percent.
- **Dashboard:** subject progress, score trend chart, and weak areas ranked by weighted average (MongoDB aggregation).

## Tech stack
| Layer | Tools |
|---|---|
| Database | MongoDB, Mongoose |
| API | Node.js, Express, Zod (validation), JWT, bcryptjs, helmet, rate limiting |
| Frontend | React 18, Vite, React Router, Axios, Recharts |
| Tests | Jest, Supertest, mongodb-memory-server |

## Project structure
```
preptrack/
├── server/
│   ├── app.js               Express app (no listen, so tests can import it)
│   ├── server.js            Loads env, connects to MongoDB, starts listening
│   ├── config/db.js
│   ├── models/              User, Topic, TestAttempt
│   ├── validators/schemas.js  Zod schemas for every request
│   ├── middleware/          auth (JWT), validate, errorHandler
│   ├── controllers/         auth, topics, tests, analytics
│   ├── routes/
│   ├── utils/               revision.js (pure scheduling logic), AppError, asyncHandler, token
│   ├── scripts/seed.js      Demo data
│   └── tests/               revision and notifications (unit), api and workflows (integration)
├── client/
│   └── src/
│       ├── api/client.js    Axios instance, token handling, error helpers
│       ├── context/         AuthContext, ToastContext
│       ├── components/      Layout, shared UI
│       ├── pages/           AuthPage, Dashboard, Topics, Tests
│       └── utils/format.js
└── docs/                    Code0 usage log, testing notes, interview notes
```

## Run it locally
Requirements: Node 18+ and MongoDB (local install or a free Atlas cluster).

```bash
# 1. API
cd server
cp .env.example .env        # set MONGO_URI and a long random JWT_SECRET
npm install
npm run seed                # optional demo account: demo@preptrack.dev / Demo@1234
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173 (proxies /api to port 5000)
```

## API
All responses are `{ "success": true, "data": ... }` or `{ "success": false, "message": "...", "errors": [{ "field", "message" }] }`.
Everything except register and login needs `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account, returns token |
| POST | `/api/auth/login` | Log in, returns token |
| GET | `/api/auth/me` | Current user |
| GET | `/api/topics?subject=&status=&q=` | List with filters |
| POST | `/api/topics` | Create |
| GET | `/api/topics/subjects` | Distinct subjects (for forms and filters) |
| GET | `/api/topics/due?before=<ISO date>` | Topics due for revision (default: end of today) |
| PATCH | `/api/topics/:id` | Update fields or status |
| POST | `/api/topics/:id/revise` | Record a revision, schedule the next |
| DELETE | `/api/topics/:id` | Delete |
| GET | `/api/tests` | List mock tests |
| POST | `/api/tests` | Log a test (`name`, `date`, `subjectScores[]`) |
| DELETE | `/api/tests/:id` | Delete |
| GET | `/api/analytics/summary` | Totals, subject progress, score trend, weak areas |
| GET | `/api/notifications?today=&before=` | Notifications calculated from current data, most urgent first |
| PATCH | `/api/auth/profile` | Set or clear `examName` and `examDate` (send `null` to clear) |
| GET | `/api/templates` | Available starter syllabi with topic counts |
| POST | `/api/templates/:id/apply` | Add a template's topics; existing ones are skipped |

## Design decisions
- **Revision logic is a pure module** (`utils/revision.js`), so it is unit-tested without a database. `revisionStage` counts finished revisions; `nextRevisionDate` is null once mastered.
- **Weak areas use a weighted average** (sum of marks / sum of maximum), so a 10-mark quiz does not count the same as a 100-mark paper.
- **Totals are derived on the server** from `subjectScores`, so the client can never save inconsistent totals.
- **Ownership is enforced in the query** (`{ _id, user }`). Another user's topic returns 404, which does not reveal that it exists.
- **Errors are centralised.** Controllers throw; one middleware maps Zod, Mongoose, duplicate-key and JWT errors to consistent JSON.
- **"Due today" uses the browser's timezone.** The client sends the end of its local day as `before`.
- **Security basics:** bcrypt (cost 12), helmet, CORS restricted to the client origin, JSON body limit, rate limit on login and register, same error for wrong email and wrong password.

## Testing
```bash
cd server && npm test
```
70 tests: unit tests for the scheduler and the notification builder, plus API integration tests (auth, validation, ownership, revision flow, analytics checked against hand-calculated numbers, and a full student journey). Details and the manual checklist are in [docs/TESTING.md](docs/TESTING.md).

## Known limitations
- No email or mobile push notifications. Notifications appear in the app, and the optional browser pop-ups only fire while a PrepTrack tab is open.
- Notifications are calculated on request and not stored. "Read" is remembered per browser, so another device shows them as unread.
- Revision intervals are fixed (1, 3, 7, 15 days), not adaptive to how well you remembered.
- JWT is stored in `localStorage` (simple, but exposed to XSS). A production version would use httpOnly cookies.
- No password reset or email verification.
- Subjects are free text, so "OS" and "Operating Systems" count as different subjects.
- Test scores cannot be edited, only deleted and re-entered.
- No pagination on topics and tests (fine for hundreds of items, not thousands).
- Starter syllabi are a general guide, not an official syllabus, and only eleven are included.
- No offline support or multi-device conflict handling.
- The frontend has no automated tests; it was checked manually.
- The API accepts a revision before it is due, so direct API calls can master a topic in one day (the UI only offers due topics).
- Duplicate checks are case-sensitive: "Deadlocks" and "deadlocks" can both be added by hand.

## Ideas for next steps
Adaptive intervals based on a self-rated recall score, editable test entries, a subject master list, CSV export, and React component tests.
