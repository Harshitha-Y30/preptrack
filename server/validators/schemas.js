const { z } = require('zod');

const STATUSES = ['not_started', 'in_progress', 'completed'];

const text = (label, max) =>
  z
    .string({ required_error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

const register = z.object({
  name: text('Name', 60),
  email: z.string({ required_error: 'Email is required' }).trim().toLowerCase().email('Enter a valid email address'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/\d/, 'Password must contain a number'),
});

const login = z.object({
  email: z.string({ required_error: 'Email is required' }).trim().toLowerCase().email('Enter a valid email address'),
  password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
});

const profile = z
  .object({
    examName: z.string().trim().min(1, 'Exam name is required').max(60, 'Exam name must be at most 60 characters').nullable().optional(),
    examDate: z.coerce
      .date({ errorMap: () => ({ message: 'Enter a valid date' }) })
      .refine((d) => d.getTime() >= Date.now() - 48 * 3600 * 1000, 'Exam date cannot be in the past')
      .nullable()
      .optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: 'Provide an exam name or date' });

const topicFields = {
  subject: text('Subject', 60),
  title: text('Title', 120),
  status: z.enum(STATUSES, { errorMap: () => ({ message: `Status must be one of ${STATUSES.join(', ')}` }) }),
  notes: z.string().trim().max(500, 'Notes must be at most 500 characters'),
  progress: z
    .number({ invalid_type_error: 'Progress must be a number' })
    .int('Progress must be a whole number')
    .min(0, 'Progress cannot be below 0')
    .max(100, 'Progress cannot be above 100'),
};

const createTopic = z.object({
  subject: topicFields.subject,
  title: topicFields.title,
  status: topicFields.status.optional(),
  notes: topicFields.notes.optional(),
  progress: topicFields.progress.optional(),
});

const updateTopic = z
  .object({
    subject: topicFields.subject.optional(),
    title: topicFields.title.optional(),
    status: topicFields.status.optional(),
    notes: topicFields.notes.optional(),
    progress: topicFields.progress.optional(),
  })
  .refine((body) => Object.keys(body).length > 0, { message: 'Provide at least one field to update' });

const topicQuery = z.object({
  subject: z.string().trim().max(60).optional(),
  status: z.enum(STATUSES).optional(),
  q: z.string().trim().max(100).optional(),
});

const dueQuery = z.object({
  // Client sends the end of ITS local day so "due today" respects the user's timezone.
  before: z.coerce.date().optional(),
});

const notificationQuery = z.object({
  // The client's local date and end of day, so reminders follow its timezone.
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'today must be YYYY-MM-DD').optional(),
  before: z.coerce.date().optional(),
});

// Accepts numbers and numeric strings only. z.coerce would turn "" and null into 0.
const numeric = (schema) => z.preprocess((v) => (typeof v === 'string' && v.trim() !== '' ? Number(v) : v), schema);

const subjectScore = z
  .object({
    subject: text('Subject', 60),
    marks: numeric(z.number({ required_error: 'Enter the marks scored', invalid_type_error: 'Enter the marks scored' }).min(0, 'Marks cannot be negative')),
    max: numeric(z.number({ required_error: 'Enter the maximum marks', invalid_type_error: 'Enter the maximum marks' }).min(1, 'Max marks must be at least 1')),
  })
  .refine((s) => s.marks <= s.max, (s) => ({ message: `Marks for ${s.subject || 'a subject'} cannot exceed the maximum`, path: ['marks'] }));

const createTest = z.object({
  name: text('Test name', 100),
  // Only strings are dates here: z.coerce would turn null into 1 January 1970.
  date: z.preprocess(
    (v) => (typeof v === 'string' ? v : undefined),
    z.coerce.date({ errorMap: () => ({ message: 'Enter a valid date' }) }).refine((d) => d.getTime() <= Date.now() + 24 * 3600 * 1000, 'Date cannot be in the future')
  ),
  subjectScores: z
    .array(subjectScore)
    .min(1, 'Add at least one subject score')
    .max(12, 'At most 12 subjects per test')
    .superRefine((rows, ctx) => {
      const seen = new Set();
      rows.forEach((row, i) => {
        const key = row.subject.toLowerCase();
        if (seen.has(key)) ctx.addIssue({ code: 'custom', message: `${row.subject} is listed twice`, path: [i, 'subject'] });
        seen.add(key);
      });
    }),
});

module.exports = { register, login, profile, notificationQuery, createTopic, updateTopic, topicQuery, dueQuery, createTest };
