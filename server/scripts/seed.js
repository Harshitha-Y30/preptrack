/** Fills the database with a demo account so the dashboard looks alive. Run: npm run seed */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Topic = require('../models/Topic');
const TestAttempt = require('../models/TestAttempt');
const { applyStatus, advanceRevision } = require('../utils/revision');

const daysAgo = (n) => new Date(Date.now() - n * 24 * 3600 * 1000);

const TOPICS = {
  'Data Structures': [['Arrays and Strings', 'completed', 8], ['Linked Lists', 'completed', 4], ['Trees and BST', 'completed', 1], ['Graphs', 'in_progress'], ['Dynamic Programming', 'not_started']],
  'Operating Systems': [['Process Scheduling', 'completed', 2], ['Deadlocks', 'in_progress'], ['Memory Management', 'not_started']],
  'Computer Networks': [['OSI and TCP/IP', 'completed', 16], ['Routing Algorithms', 'in_progress'], ['Network Security', 'not_started']],
  Mathematics: [['Linear Algebra', 'in_progress'], ['Probability', 'not_started']],
};

const TESTS = [
  ['Mock Test 1', 28, [['Data Structures', 14, 25], ['Operating Systems', 12, 20], ['Computer Networks', 9, 20], ['Mathematics', 6, 15]]],
  ['Mock Test 2', 21, [['Data Structures', 17, 25], ['Operating Systems', 13, 20], ['Computer Networks', 11, 20], ['Mathematics', 7, 15]]],
  ['Mock Test 3', 14, [['Data Structures', 19, 25], ['Operating Systems', 12, 20], ['Computer Networks', 14, 20], ['Mathematics', 8, 15]]],
  ['Mock Test 4', 7, [['Data Structures', 20, 25], ['Operating Systems', 15, 20], ['Computer Networks', 14, 20], ['Mathematics', 9, 15]]],
  ['Mock Test 5', 2, [['Data Structures', 22, 25], ['Operating Systems', 15, 20], ['Computer Networks', 16, 20], ['Mathematics', 9, 15]]],
];

(async () => {
  await connectDB();
  const email = 'demo@preptrack.dev';
  await User.deleteOne({ email });
  const user = await User.create({ name: 'Demo Student', email, passwordHash: await bcrypt.hash('Demo@1234', 12) });
  await Topic.deleteMany({ user: user._id });
  await TestAttempt.deleteMany({ user: user._id });

  for (const [subject, items] of Object.entries(TOPICS)) {
    for (const [title, status, completedDaysAgo] of items) {
      const topic = new Topic({ user: user._id, subject, title });
      if (status === 'completed') {
        const completedAt = daysAgo(completedDaysAgo);
        applyStatus(topic, 'completed', completedAt);
        // Simulate revisions already done so some topics are overdue and some are mid-schedule.
        if (completedDaysAgo >= 4) advanceRevision(topic, daysAgo(completedDaysAgo - 1));
      } else {
        applyStatus(topic, status);
      }
      await topic.save();
    }
  }

  for (const [name, ago, scores] of TESTS) {
    await TestAttempt.create({ user: user._id, name, date: daysAgo(ago), subjectScores: scores.map(([subject, marks, max]) => ({ subject, marks, max })) });
  }

  console.log(`Seeded. Log in with ${email} / Demo@1234`);
  await mongoose.disconnect();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
