process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';

const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../app');
const Topic = require('../models/Topic');
const User = require('../models/User');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Promise.all([User.init(), Topic.init()]); // build unique indexes before tests run
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});
afterEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});

const signup = async (email = 'ada@example.com') => {
  const res = await request(app).post('/api/auth/register').send({ name: 'Ada', email, password: 'Secret123' });
  return { token: res.body.data.token, auth: { Authorization: `Bearer ${res.body.data.token}` }, res };
};
const addTopic = (auth, body) => request(app).post('/api/topics').set(auth).send(body);

describe('auth', () => {
  test('register returns a token and never exposes the password hash', async () => {
    const { res } = await signup();
    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('duplicate email -> 409', async () => {
    await signup();
    const res = await request(app).post('/api/auth/register').send({ name: 'Ada 2', email: 'ADA@example.com', password: 'Secret123' });
    expect(res.status).toBe(409);
  });

  test('weak password and bad email -> 400 with field errors', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'X', email: 'nope', password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['email', 'password']));
  });

  test('login works, wrong password gives 401', async () => {
    await signup();
    const ok = await request(app).post('/api/auth/login').send({ email: 'ada@example.com', password: 'Secret123' });
    expect(ok.status).toBe(200);
    const bad = await request(app).post('/api/auth/login').send({ email: 'ada@example.com', password: 'Wrong123' });
    expect(bad.status).toBe(401);
  });

  test('protected routes need a valid token', async () => {
    expect((await request(app).get('/api/topics')).status).toBe(401);
    expect((await request(app).get('/api/topics').set('Authorization', 'Bearer garbage')).status).toBe(401);
  });
});

describe('topics', () => {
  test('create, list, filter, update and delete', async () => {
    const { auth } = await signup();
    const created = await addTopic(auth, { subject: 'OS', title: 'Deadlocks' });
    expect(created.status).toBe(201);
    expect(created.body.data.topic.status).toBe('not_started');
    await addTopic(auth, { subject: 'CN', title: 'Routing' });

    const all = await request(app).get('/api/topics').set(auth);
    expect(all.body.data.topics).toHaveLength(2);
    const onlyOs = await request(app).get('/api/topics?subject=OS').set(auth);
    expect(onlyOs.body.data.topics).toHaveLength(1);
    const search = await request(app).get('/api/topics?q=dead').set(auth);
    expect(search.body.data.topics[0].title).toBe('Deadlocks');

    const id = created.body.data.topic._id;
    const patched = await request(app).patch(`/api/topics/${id}`).set(auth).send({ status: 'in_progress' });
    expect(patched.body.data.topic.status).toBe('in_progress');
    expect((await request(app).delete(`/api/topics/${id}`).set(auth)).status).toBe(200);
    expect((await request(app).get('/api/topics').set(auth)).body.data.topics).toHaveLength(1);
  });

  test('validation: missing title, bad status, empty patch, bad id', async () => {
    const { auth } = await signup();
    expect((await addTopic(auth, { subject: 'OS' })).status).toBe(400);
    expect((await addTopic(auth, { subject: 'OS', title: 'A', status: 'done' })).status).toBe(400);
    const { body } = await addTopic(auth, { subject: 'OS', title: 'A' });
    expect((await request(app).patch(`/api/topics/${body.data.topic._id}`).set(auth).send({})).status).toBe(400);
    expect((await request(app).patch('/api/topics/not-an-id').set(auth).send({ title: 'x' })).status).toBe(400);
  });

  test('duplicate title in the same subject -> 409', async () => {
    const { auth } = await signup();
    await addTopic(auth, { subject: 'OS', title: 'Deadlocks' });
    expect((await addTopic(auth, { subject: 'OS', title: 'Deadlocks' })).status).toBe(409);
  });

  test('users cannot see or change each other\'s topics', async () => {
    const a = await signup('a@example.com');
    const b = await signup('b@example.com');
    const { body } = await addTopic(a.auth, { subject: 'OS', title: 'Private' });
    expect((await request(app).get('/api/topics').set(b.auth)).body.data.topics).toHaveLength(0);
    expect((await request(app).patch(`/api/topics/${body.data.topic._id}`).set(b.auth).send({ title: 'Hacked' })).status).toBe(404);
    expect((await request(app).delete(`/api/topics/${body.data.topic._id}`).set(b.auth)).status).toBe(404);
  });
});

describe('topic progress', () => {
  test('progress drives status; status drives progress', async () => {
    const { auth } = await signup();
    const half = await addTopic(auth, { subject: 'OS', title: 'Deadlocks', progress: 50 });
    expect(half.body.data.topic).toMatchObject({ status: 'in_progress', progress: 50 });
    expect(half.body.data.topic.updatedAt).toBeTruthy();

    const id = half.body.data.topic._id;
    const done = await request(app).patch(`/api/topics/${id}`).set(auth).send({ progress: 100 });
    expect(done.body.data.topic).toMatchObject({ status: 'completed', progress: 100 });
    expect(done.body.data.topic.nextRevisionDate).toBeTruthy();

    const back = await request(app).patch(`/api/topics/${id}`).set(auth).send({ progress: 0 });
    expect(back.body.data.topic).toMatchObject({ status: 'not_started', progress: 0, nextRevisionDate: null });

    const viaStatus = await request(app).patch(`/api/topics/${id}`).set(auth).send({ status: 'completed' });
    expect(viaStatus.body.data.topic.progress).toBe(100);
  });

  test('progress outside 0-100 or not a whole number -> 400', async () => {
    const { auth } = await signup();
    expect((await addTopic(auth, { subject: 'OS', title: 'A', progress: 150 })).status).toBe(400);
    expect((await addTopic(auth, { subject: 'OS', title: 'B', progress: -5 })).status).toBe(400);
    expect((await addTopic(auth, { subject: 'OS', title: 'C', progress: 12.5 })).status).toBe(400);
  });
});

describe('revision workflow', () => {
  test('completed topic is scheduled, becomes due, and reaches mastery after 4 revisions', async () => {
    const { auth } = await signup();
    const { body } = await addTopic(auth, { subject: 'OS', title: 'Paging', status: 'completed' });
    const id = body.data.topic._id;
    expect(body.data.topic.nextRevisionDate).toBeTruthy();

    // Not due today (first revision is tomorrow)...
    expect((await request(app).get('/api/topics/due').set(auth)).body.data.topics).toHaveLength(0);
    // ...but due when the client asks about "before 3 days from now".
    const soon = new Date(Date.now() + 3 * 86400000).toISOString();
    expect((await request(app).get(`/api/topics/due?before=${soon}`).set(auth)).body.data.topics).toHaveLength(1);

    let topic;
    for (let i = 0; i < 4; i += 1) topic = (await request(app).post(`/api/topics/${id}/revise`).set(auth)).body.data.topic;
    expect(topic.revisionStage).toBe(4);
    expect(topic.nextRevisionDate).toBeNull();
    expect(topic.isMastered).toBe(true);
    expect((await request(app).post(`/api/topics/${id}/revise`).set(auth)).status).toBe(400);
  });

  test('cannot revise a topic that is not completed', async () => {
    const { auth } = await signup();
    const { body } = await addTopic(auth, { subject: 'OS', title: 'Paging' });
    expect((await request(app).post(`/api/topics/${body.data.topic._id}/revise`).set(auth)).status).toBe(400);
  });
});

describe('mock tests and analytics', () => {
  const makeTest = (auth, name, scores, date = '2026-01-10') => request(app).post('/api/tests').set(auth).send({ name, date, subjectScores: scores });

  test('server computes totals; marks above max are rejected', async () => {
    const { auth } = await signup();
    const ok = await makeTest(auth, 'T1', [{ subject: 'OS', marks: 15, max: 20 }, { subject: 'CN', marks: 5, max: 10 }]);
    expect(ok.status).toBe(201);
    expect(ok.body.data.test.totalScore).toBe(20);
    expect(ok.body.data.test.maxScore).toBe(30);
    expect(ok.body.data.test.percent).toBe(66.7);

    const bad = await makeTest(auth, 'T2', [{ subject: 'OS', marks: 25, max: 20 }]);
    expect(bad.status).toBe(400);
    const dup = await makeTest(auth, 'T3', [{ subject: 'OS', marks: 1, max: 2 }, { subject: 'os', marks: 1, max: 2 }]);
    expect(dup.status).toBe(400);
  });

  test('analytics summary matches hand-calculated values', async () => {
    const { auth } = await signup();
    await addTopic(auth, { subject: 'OS', title: 'A', status: 'completed' });
    await addTopic(auth, { subject: 'OS', title: 'B', status: 'in_progress' });
    await addTopic(auth, { subject: 'CN', title: 'C' });

    // OS: (15+10)/(20+20) = 62.5% | CN: (5+9)/(10+10) = 70%
    await makeTest(auth, 'T1', [{ subject: 'OS', marks: 15, max: 20 }, { subject: 'CN', marks: 5, max: 10 }], '2026-01-01');
    await makeTest(auth, 'T2', [{ subject: 'OS', marks: 10, max: 20 }, { subject: 'CN', marks: 9, max: 10 }], '2026-01-08');

    const res = await request(app).get('/api/analytics/summary').set(auth);
    expect(res.status).toBe(200);
    const d = res.body.data;

    expect(d.totals).toMatchObject({ topics: 3, completed: 1, inProgress: 1, notStarted: 1, tests: 2 });
    expect(d.subjectProgress.find((s) => s.subject === 'OS')).toMatchObject({ total: 2, completed: 1, percent: 50 });
    expect(d.weakAreas.map((w) => [w.subject, w.avgPercent])).toEqual([['OS', 62.5], ['CN', 70]]);
    // T1 = 20/30 = 66.7, T2 = 19/30 = 63.3, in date order
    expect(d.scoreTrend.map((t) => t.percent)).toEqual([66.7, 63.3]);
    expect(d.totals.averageScore).toBe(65);
  });

  test('analytics for a brand-new user is empty, not an error', async () => {
    const { auth } = await signup();
    const res = await request(app).get('/api/analytics/summary').set(auth);
    expect(res.body.data.totals).toMatchObject({ topics: 0, tests: 0, averageScore: null });
    expect(res.body.data.weakAreas).toEqual([]);
  });
});

describe('exam profile and starter templates', () => {
  const future = (days) => new Date(Date.now() + days * 86400000).toISOString();

  test('set, update and clear the exam name and date', async () => {
    const { auth } = await signup();
    const set = await request(app).patch('/api/auth/profile').set(auth).send({ examName: 'GATE CSE', examDate: future(60) });
    expect(set.status).toBe(200);
    expect(set.body.data.user.exam.name).toBe('GATE CSE');
    expect(set.body.data.user.exam.date).toBeTruthy();

    const me = await request(app).get('/api/auth/me').set(auth);
    expect(me.body.data.user.exam.name).toBe('GATE CSE');

    const cleared = await request(app).patch('/api/auth/profile').set(auth).send({ examName: null, examDate: null });
    expect(cleared.status).toBe(200);
    expect(cleared.body.data.user.exam?.name).toBeUndefined();
  });

  test('profile validation: empty body, blank name, past date, bad date, no token', async () => {
    const { auth } = await signup();
    const patch = (body) => request(app).patch('/api/auth/profile').set(auth).send(body);
    expect((await patch({})).status).toBe(400);
    expect((await patch({ examName: '   ' })).status).toBe(400);
    expect((await patch({ examDate: '2020-01-01' })).status).toBe(400);
    expect((await patch({ examDate: 'not-a-date' })).status).toBe(400);
    expect((await request(app).patch('/api/auth/profile').send({ examName: 'X' })).status).toBe(401);
  });

  test('lists templates with counts', async () => {
    const { auth } = await signup();
    const res = await request(app).get('/api/templates').set(auth);
    expect(res.status).toBe(200);
    const gate = res.body.data.templates.find((t) => t.id === 'gate-cse');
    expect(gate.name).toBe('GATE CSE');
    expect(gate).toMatchObject({ group: 'GATE', branch: 'CSE', fullName: 'Computer Science and Information Technology' });
    const jee = res.body.data.templates.find((t) => t.id === 'jee-main');
    expect(jee).toMatchObject({ group: 'JEE Main', branch: null });
    expect(res.body.data.templates.filter((t) => t.group === 'GATE')).toHaveLength(8);
    expect(gate.topicCount).toBeGreaterThan(40);
    expect(gate.subjectCount).toBe(11);
  });

  test('applying a template creates topics; repeating it skips duplicates; other users are unaffected', async () => {
    const a = await signup('a@example.com');
    const b = await signup('b@example.com');
    const first = await request(app).post('/api/templates/campus-placements/apply').set(a.auth);
    expect(first.status).toBe(201);
    expect(first.body.data.created).toBe(19);
    expect(first.body.data.skipped).toBe(0);

    const topics = (await request(app).get('/api/topics').set(a.auth)).body.data.topics;
    expect(topics).toHaveLength(19);
    expect(topics.every((t) => t.status === 'not_started' && t.progress === 0)).toBe(true);

    const again = await request(app).post('/api/templates/campus-placements/apply').set(a.auth);
    expect(again.body.data).toEqual({ created: 0, skipped: 19 });
    expect((await request(app).get('/api/topics').set(b.auth)).body.data.topics).toHaveLength(0);
  });

  test('every template is well formed (ids, lengths, no duplicate topics)', () => {
    const templates = require('../data/templates');
    const ids = templates.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(expect.arrayContaining(['gate-cse', 'gate-ece', 'gate-ee', 'gate-me', 'gate-ce', 'gate-ch', 'gate-in', 'gate-da']));
    templates.forEach((tpl) => {
      const seen = new Set();
      expect(tpl.subjects.length).toBeGreaterThanOrEqual(3);
      tpl.subjects.forEach(({ subject, topics }) => {
        expect(subject.length).toBeLessThanOrEqual(60);
        expect(topics.length).toBeGreaterThan(0);
        topics.forEach((title) => {
          expect(title.length).toBeLessThanOrEqual(120);
          const key = `${subject}|${title}`.toLowerCase();
          expect(seen.has(key)).toBe(false);
          seen.add(key);
        });
      });
    });
  });

  test('applying a GATE branch template creates exactly its topic count', async () => {
    const { auth } = await signup();
    const list = (await request(app).get('/api/templates').set(auth)).body.data.templates;
    const ece = list.find((t) => t.id === 'gate-ece');
    const res = await request(app).post('/api/templates/gate-ece/apply').set(auth);
    expect(res.body.data.created).toBe(ece.topicCount);
    expect((await request(app).get('/api/topics').set(auth)).body.data.topics).toHaveLength(ece.topicCount);
  });

  test('a topic the user already has is skipped, unknown template -> 404', async () => {
    const { auth } = await signup();
    await addTopic(auth, { subject: 'Aptitude', title: 'Verbal ability' });
    const res = await request(app).post('/api/templates/campus-placements/apply').set(auth);
    expect(res.body.data).toEqual({ created: 18, skipped: 1 });
    expect((await request(app).post('/api/templates/nope/apply').set(auth)).status).toBe(404);
  });
});

describe('notifications API', () => {
  const day = new Date().toISOString().slice(0, 10);
  const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString();
  const get = (auth, query = '') => request(app).get(`/api/notifications?today=${day}${query}`).set(auth);

  test('requires login and a valid "today"', async () => {
    expect((await request(app).get('/api/notifications')).status).toBe(401);
    const { auth } = await signup();
    expect((await request(app).get('/api/notifications?today=17-12-2026').set(auth)).status).toBe(400);
  });

  test('empty account has no notifications', async () => {
    const { auth } = await signup();
    const res = await get(auth);
    expect(res.status).toBe(200);
    expect(res.body.data.notifications).toEqual([]);
  });

  test('combines revision, exam countdown, weak area and milestone, most urgent first', async () => {
    const { auth } = await signup();
    await request(app).patch('/api/auth/profile').set(auth).send({ examName: 'GATE ECE', examDate: inDays(5) });
    for (const title of ['A', 'B', 'C', 'D', 'E']) await addTopic(auth, { subject: 'OS', title, status: 'completed' });
    await request(app).post('/api/tests').set(auth).send({ name: 'T1', date: day, subjectScores: [{ subject: 'Networks', marks: 8, max: 20 }] });

    // Completed topics come back for revision tomorrow, so ask about "before 3 days from now".
    const res = await get(auth, `&before=${encodeURIComponent(inDays(3))}`);
    const list = res.body.data.notifications;
    const types = list.map((n) => n.type);
    expect(types).toEqual(expect.arrayContaining(['revision', 'exam', 'weak', 'milestone']));
    expect(list.find((n) => n.type === 'revision').title).toBe('5 topics to revise today');
    expect(list.find((n) => n.type === 'exam')).toMatchObject({ id: 'exam-7', title: '5 days until GATE ECE', severity: 'warning' });
    expect(list.find((n) => n.type === 'weak').title).toBe('Focus on Networks');
    expect(list.find((n) => n.type === 'milestone').id).toBe('milestone-100');

    const order = { urgent: 0, warning: 1, info: 2, success: 3 };
    const ranks = list.map((n) => order[n.severity]);
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });

  test('another user never sees these notifications', async () => {
    const a = await signup('a@example.com');
    const b = await signup('b@example.com');
    await request(app).patch('/api/auth/profile').set(a.auth).send({ examName: 'X', examDate: inDays(2) });
    expect((await get(a.auth)).body.data.notifications.length).toBeGreaterThan(0);
    expect((await get(b.auth)).body.data.notifications).toEqual([]);
  });
});

describe('error handling', () => {
  test('unknown route -> 404 JSON, malformed JSON -> 400', async () => {
    const { auth } = await signup();
    const nf = await request(app).get('/api/nothing').set(auth);
    expect(nf.status).toBe(404);
    expect(nf.body.success).toBe(false);
    const bad = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{oops');
    expect(bad.status).toBe(400);
  });
});
