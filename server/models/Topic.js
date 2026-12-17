const mongoose = require('mongoose');
const { MAX_STAGE } = require('../utils/revision');

const STATUSES = ['not_started', 'in_progress', 'completed'];

const topicSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subject: { type: String, required: true, trim: true, maxlength: 60 },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    status: { type: String, enum: STATUSES, default: 'not_started' },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    completedAt: { type: Date, default: null },
    revisionStage: { type: Number, default: 0, min: 0, max: MAX_STAGE },
    nextRevisionDate: { type: Date, default: null },
  },
  { timestamps: true }
);

// A user cannot have the same topic title twice inside one subject.
topicSchema.index({ user: 1, subject: 1, title: 1 }, { unique: true });
// Powers the "due for revision" query.
topicSchema.index({ user: 1, status: 1, nextRevisionDate: 1 });

topicSchema.virtual('isMastered').get(function () {
  return this.status === 'completed' && this.revisionStage >= MAX_STAGE;
});

topicSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.id;
    delete ret.__v;
    // Topics saved before the progress field existed get a sensible value.
    if (ret.status === 'completed') ret.progress = 100;
    else if (ret.status === 'not_started') ret.progress = 0;
    else if (!(ret.progress >= 1)) ret.progress = 25;
    return ret;
  },
});

module.exports = mongoose.model('Topic', topicSchema);
module.exports.STATUSES = STATUSES;
