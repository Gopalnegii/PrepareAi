import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['technical', 'hr'],
      required: true,
    },
    question: {
      type: String,
      required: true,
    },
    hint: {
      type: String,
      default: '',
    },
    userAnswer: {
      type: String,
      default: '',
    },
    score: {
      type: Number,
      min: 1,
      max: 10,
      default: null,
    },
    feedback: {
      type: String,
      default: '',
    },
    improvedAnswer: {
      type: String,
      default: '',
    },
  },
  { _id: true }
);

const prepSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    jobTitle: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
    },
    company: {
      type: String,
      trim: true,
      default: '',
    },
    jobDescription: {
      type: String,
      required: [true, 'Job description is required'],
    },
    resumeText: {
      type: String,
      required: [true, 'Resume text is required'],
    },
    matchScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    matchedSkills: {
      type: [String],
      default: [],
    },
    missingSkills: {
      type: [String],
      default: [],
    },
    summary: {
      type: String,
      required: true,
    },
    questions: {
      type: [questionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const PrepSession = mongoose.model('PrepSession', prepSessionSchema);

export default PrepSession;
