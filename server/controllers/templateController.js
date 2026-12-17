const TEMPLATES = require('../data/templates');
const Topic = require('../models/Topic');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const countTopics = (tpl) => tpl.subjects.reduce((n, s) => n + s.topics.length, 0);

exports.list = (_req, res) => {
  const templates = TEMPLATES.map((tpl) => ({
    id: tpl.id,
    name: tpl.name,
    group: tpl.group,
    branch: tpl.branch,
    fullName: tpl.description.split('.')[0],
    description: tpl.description,
    subjectCount: tpl.subjects.length,
    topicCount: countTopics(tpl),
  }));
  res.json({ success: true, data: { templates } });
};

/** Adds the template's topics for this user. Topics they already have are skipped, so it is safe to repeat. */
exports.apply = asyncHandler(async (req, res) => {
  const tpl = TEMPLATES.find((t) => t.id === req.params.id);
  if (!tpl) throw new AppError('Template not found', 404);

  const existing = await Topic.find({ user: req.user._id }, 'subject title').lean();
  const have = new Set(existing.map((t) => `${t.subject.toLowerCase()}|${t.title.toLowerCase()}`));

  const docs = [];
  tpl.subjects.forEach(({ subject, topics }) =>
    topics.forEach((title) => {
      if (!have.has(`${subject.toLowerCase()}|${title.toLowerCase()}`)) docs.push({ user: req.user._id, subject, title });
    })
  );
  if (docs.length) await Topic.insertMany(docs, { ordered: false });

  res.status(201).json({ success: true, data: { created: docs.length, skipped: countTopics(tpl) - docs.length } });
});
