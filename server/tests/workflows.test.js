// End-to-end API journey, plus checks for the areas api.test.js does not cover.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';

const jwt = require('jsonwebtoken');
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
  await Promise.all([User.init(), Topic.init()]);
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
  return { id: res.body.data.user._id, auth: { Authorization: `Bearer ${res.body.data.token}` } };
};
const addTest = (auth, body = {}) =>
  request(app)
    .post('/api/tests')
    .set(auth)
    .send({ name: 'Mock 1', date: '2026-01-10', subjectScores: [{ subject: 'OS', marks: 10, max: 20 }], ...body });
const listTests = async (auth) => (await request(app).get('/api/tests').set(auth)).body.data.tests;

test('student journey: register, study, revise, log a test, read the dashboard, delete', async () => {
  const { auth } = await signup();

  const topic = (await request(app).post('/api/topics').set(auth).send({ subject: 'OS', title: 'Deadlocks' })).body.data.topic;
  const done = await request(app).patch(`/api/topics/${topic._id}`).set(auth).send({ status: 'completed' });
  expect(done.body.data.topic.progress).toBe(100);

  const before = new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString();
  const due = await request(app).get('/api/topics/due').set(auth).query({ before });
  expect(due.body.data.topics.map((t) => t.title)).toEqual(['Deadlocks']);

  const revised = await request(app).post(`/api/topics/${topic._id}/revise`).set(auth);
  expect(revised.body.data.topic.revisionStage).toBe(1);

  const logged = await addTest(auth);
  expect(logged.status).toBe(201);
  const summary = (await request(app).get('/api/analytics/summary').set(auth)).body.data;
  expect(summary.totals).toMatchObject({ topics: 1, completed: 1, tests: 1, averageScore: 50 });

  expect((await request(app).delete(`/api/tests/${logged.body.data.test._id}`).set(auth)).status).toBe(200);
  expect((await request(app).delete(`/api/topics/${topic._id}`).set(auth)).status).toBe(200);
  const empty = (await request(app).get('/api/analytics/summary').set(auth)).body.data;
  expect(empty.totals).toMatchObject({ topics: 0, tests: 0, averageScore: null });
});

describe('mock test list and delete', () => {
  test('lists newest first with the computed percent', async () => {
    const { auth } = await signup();
    await addTest(auth, { name: 'Older', date: '2026-01-01' });
    await addTest(auth, { name: 'Newer', date: '2026-02-01' });
    const tests = await listTests(auth);
    expect(tests.map((t) => t.name)).toEqual(['Newer', 'Older']);
    expect(tests[0].percent).toBe(50);
  });

  test("users cannot see or delete each other's tests", async () => {
    const ada = await signup();
    const bob = await signup('bob@example.com');
    const id = (await addTest(ada.auth)).body.data.test._id;
    expect(await listTests(bob.auth)).toEqual([]);
    expect((await request(app).delete(`/api/tests/${id}`).set(bob.auth)).status).toBe(404);
    expect(await listTests(ada.auth)).toHaveLength(1);
  });

  test('bad id is 400, already deleted is 404', async () => {
    const { auth } = await signup();
    expect((await request(app).delete('/api/tests/abc').set(auth)).status).toBe(400);
    const id = (await addTest(auth)).body.data.test._id;
    await request(app).delete(`/api/tests/${id}`).set(auth);
    expect((await request(app).delete(`/api/tests/${id}`).set(auth)).status).toBe(404);
  });
});

describe('regressions: blank values must not become real data', () => {
  test.each([
    ['blank', ''],
    ['spaces', '  '],
    ['null', null],
    ['boolean', true],
    ['missing', undefined],
    ['not a number', 'abc'],
  ])('%s marks or max are rejected', async (_label, value) => {
    const { auth } = await signup();
    for (const row of [{ subject: 'OS', marks: value, max: 20 }, { subject: 'OS', marks: 5, max: value }]) {
      expect((await addTest(auth, { subjectScores: [row] })).status).toBe(400);
    }
    expect(await listTests(auth)).toEqual([]);
  });

  test('numeric strings from the form and a real zero are still accepted', async () => {
    const { auth } = await signup();
    const res = await addTest(auth, { subjectScores: [{ subject: 'OS', marks: '0', max: '20' }, { subject: 'CN', marks: '7.5', max: '10' }] });
    expect(res.status).toBe(201);
    expect(res.body.data.test).toMatchObject({ totalScore: 7.5, maxScore: 30 });
  });

  test.each([null, '', 0, 'yesterday', '2999-01-01'])('test date %p is rejected', async (date) => {
    const { auth } = await signup();
    expect((await addTest(auth, { date })).status).toBe(400);
  });
});

describe('sessions and lookups', () => {
  test('expired token and deleted account are both 401', async () => {
    const { id, auth } = await signup();
    const expired = jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: -10 });
    const res = await request(app).get('/api/auth/me').set({ Authorization: `Bearer ${expired}` });
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/expired/);

    await User.deleteOne({ _id: id });
    expect((await request(app).get('/api/auth/me').set(auth)).status).toBe(401);
  });

  test('subjects are distinct and sorted; search treats regex characters as text', async () => {
    const { auth } = await signup();
    for (const [subject, title] of [['OS', 'Paging'], ['Maths', 'f(x) limits'], ['OS', 'Threads']]) {
      await request(app).post('/api/topics').set(auth).send({ subject, title });
    }
    const subjects = await request(app).get('/api/topics/subjects').set(auth);
    expect(subjects.body.data.subjects).toEqual(['Maths', 'OS']);
    const found = await request(app).get('/api/topics').set(auth).query({ q: '(x)' });
    expect(found.body.data.topics.map((t) => t.title)).toEqual(['f(x) limits']);
  });
});
