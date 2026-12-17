const mongoose = require('mongoose');

const subjectScoreSchema = new mongoose.Schema(
  {
    subject: { type: String, required: true, trim: true, maxlength: 60 },
    marks: { type: Number, required: true, min: 0 },
    max: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const testAttemptSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    date: { type: Date, required: true, default: Date.now },
    subjectScores: {
      type: [subjectScoreSchema],
      validate: [(v) => v.length > 0, 'At least one subject score is required'],
    },
    // Derived from subjectScores so the client can never send inconsistent totals.
    totalScore: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 },
  },
  { timestamps: true }
);

testAttemptSchema.pre('validate', function (next) {
  this.totalScore = this.subjectScores.reduce((sum, s) => sum + s.marks, 0);
  this.maxScore = this.subjectScores.reduce((sum, s) => sum + s.max, 0);
  next();
});

testAttemptSchema.index({ user: 1, date: -1 });

testAttemptSchema.virtual('percent').get(function () {
  return this.maxScore ? Math.round((this.totalScore / this.maxScore) * 1000) / 10 : 0;
});

testAttemptSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('TestAttempt', testAttemptSchema);
