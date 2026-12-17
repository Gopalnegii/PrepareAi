import { createRequire } from 'module';
import mongoose from 'mongoose';
import PrepSession from '../models/PrepSession.js';
import {
  analyzeResumeAgainstJD,
  evaluateInterviewAnswer,
} from '../services/aiService.js';

const require = createRequire(import.meta.url);
// Import internal lib directly to avoid pdf-parse's index.js self-test trigger in ESM
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

/**
 * Checks whether the current user owns the session or is an admin.
 */
function hasSessionAccess(session, user) {
  return (
    session.userId.toString() === user.id || user.role === 'admin'
  );
}

/**
 * POST /api/sessions/analyze
 * Accepts either a PDF resume upload (req.file) or pasted resumeText,
 * runs Gemini JD-to-Resume analysis, and persists a PrepSession.
 */
export async function createAndAnalyzeSession(req, res, next) {
  try {
    const { jobTitle, company = '', jobDescription } = req.body;
    let resumeText = req.body.resumeText || '';

    if (!jobTitle || !jobTitle.trim()) {
      return res.status(400).json({ message: 'Job Title is required.' });
    }

    if (!jobDescription || !jobDescription.trim()) {
      return res.status(400).json({ message: 'Job Description is required.' });
    }

    if (req.file) {
      try {
        const parsed = await pdfParse(req.file.buffer);
        resumeText = parsed.text || '';
      } catch (pdfError) {
        return res.status(400).json({
          message: `Failed to extract text from PDF: ${pdfError.message}`,
        });
      }
    }

    if (!resumeText || !resumeText.trim()) {
      return res.status(400).json({
        message: 'Resume content is required (upload a PDF or paste resume text).',
      });
    }

    const analysis = await analyzeResumeAgainstJD({
      jobTitle: jobTitle.trim(),
      company: company.trim(),
      jobDescription: jobDescription.trim(),
      resumeText: resumeText.trim(),
    });

    const session = await PrepSession.create({
      userId: req.user.id,
      jobTitle: jobTitle.trim(),
      company: company.trim(),
      jobDescription: jobDescription.trim(),
      resumeText: resumeText.trim(),
      matchScore: analysis.matchScore,
      matchedSkills: analysis.matchedSkills,
      missingSkills: analysis.missingSkills,
      summary: analysis.summary,
      questions: analysis.questions,
    });

    return res.status(201).json({ session });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/sessions
 * Lists all prep sessions belonging to the logged-in user.
 */
export async function listMySessions(req, res, next) {
  try {
    const sessions = await PrepSession.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .select('jobTitle company matchScore matchedSkills missingSkills summary questions createdAt updatedAt');

    return res.status(200).json({ sessions });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/sessions/:id
 * Returns a single prep session after verifying resource ownership.
 */
export async function getSessionById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid session ID.' });
    }

    const session = await PrepSession.findById(id);
    if (!session) {
      return res.status(404).json({ message: 'Prep session not found.' });
    }

    if (!hasSessionAccess(session, req.user)) {
      return res.status(403).json({
        message: 'Forbidden: you do not have access to this prep session.',
      });
    }

    return res.status(200).json({ session });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/sessions/:id
 * Deletes a prep session after verifying resource ownership.
 */
export async function deleteSession(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid session ID.' });
    }

    const session = await PrepSession.findById(id);
    if (!session) {
      return res.status(404).json({ message: 'Prep session not found.' });
    }

    if (!hasSessionAccess(session, req.user)) {
      return res.status(403).json({
        message: 'Forbidden: you do not have permission to delete this session.',
      });
    }

    await session.deleteOne();
    return res.status(200).json({ message: 'Prep session deleted.' });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/sessions/:id/answer
 * Evaluates a user's answer to a specific question using Gemini AI and
 * saves the answer, score, feedback, and improvedAnswer inside MongoDB.
 */
export async function submitQuestionAnswer(req, res, next) {
  try {
    const { id } = req.params;
    const { questionId, userAnswer } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid session ID.' });
    }

    if (!questionId || !userAnswer || !userAnswer.trim()) {
      return res
        .status(400)
        .json({ message: 'questionId and userAnswer are required.' });
    }

    const session = await PrepSession.findById(id);
    if (!session) {
      return res.status(404).json({ message: 'Prep session not found.' });
    }

    if (!hasSessionAccess(session, req.user)) {
      return res.status(403).json({
        message: 'Forbidden: you do not have access to this prep session.',
      });
    }

    const targetQuestion = session.questions.find(
      (q) => q.id === questionId || q._id.toString() === questionId
    );

    if (!targetQuestion) {
      return res.status(404).json({ message: 'Question not found in session.' });
    }

    const evaluation = await evaluateInterviewAnswer({
      jobTitle: session.jobTitle,
      company: session.company,
      jobDescription: session.jobDescription,
      question: targetQuestion.question,
      questionType: targetQuestion.type,
      userAnswer: userAnswer.trim(),
    });

    targetQuestion.userAnswer = userAnswer.trim();
    targetQuestion.score = evaluation.score;
    targetQuestion.feedback = evaluation.feedback;
    targetQuestion.improvedAnswer = evaluation.improvedAnswer;

    await session.save();

    return res.status(200).json({
      question: targetQuestion,
      session,
    });
  } catch (error) {
    next(error);
  }
}
