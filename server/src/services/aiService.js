import { GoogleGenAI } from '@google/genai';

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

/**
 * Collects configured Gemini API keys in priority order:
 * GEMINI_API_KEY, GEMINI_API_KEY_2, GEMINI_API_KEY_3.
 * Ignores empty values and unedited "replace_with_*" dummy placeholders.
 */
function getGeminiApiKeys() {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3,
  ];

  const keys = candidates
    .map((k) => (typeof k === 'string' ? k.trim() : ''))
    .filter((k) => k && !k.startsWith('replace_with_'));

  return [...new Set(keys)];
}

/**
 * Calls Gemini using the configured keys in order, automatically falling back
 * to the next key if the current one fails or its quota is exhausted.
 */
async function generateWithFallback({ contents, config }) {
  const keys = getGeminiApiKeys();
  if (keys.length === 0) {
    throw new Error('No valid GEMINI_API_KEY configured in server/.env.');
  }

  let lastError = null;

  for (let i = 0; i < keys.length; i += 1) {
    const keyLabel = `Key #${i + 1}`;
    try {
      const ai = new GoogleGenAI({ apiKey: keys[i] });
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents,
        config,
      });
      return response;
    } catch (error) {
      lastError = error;
      console.warn(
        `[AI FALLBACK] ${keyLabel} failed (${error.message}). ${
          i < keys.length - 1 ? `Trying Key #${i + 2}...` : 'No more keys left.'
        }`
      );
    }
  }

  throw lastError || new Error('All configured Gemini API keys failed.');
}

/**
 * Safely parses JSON returned by Gemini.
 * Strips accidental markdown code fences (```json ... ```) before JSON.parse,
 * and throws a clean error if parsing fails.
 */
function parseStrictJson(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty response received from AI service.');
  }

  let cleaned = rawText.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch (err) {
    throw new Error(`AI returned invalid JSON: ${err.message}`);
  }
}

/**
 * Analyzes a candidate's resume against a Job Description and generates
 * a gap analysis + 5 tailored interview questions (3 technical, 2 HR).
 */
export async function analyzeResumeAgainstJD({
  jobTitle,
  company,
  jobDescription,
  resumeText,
}) {
  const prompt = `You are an expert technical recruiter and engineering hiring manager.
Analyze the candidate's resume against the target Job Description and produce a strict JSON object.

Target Role: ${jobTitle}${company ? ` at ${company}` : ''}

Job Description:
"""
${jobDescription}
"""

Candidate Resume:
"""
${resumeText}
"""

Return ONLY a valid JSON object matching this exact schema:
{
  "matchScore": <integer from 0 to 100>,
  "matchedSkills": [<array of strings: skills/technologies from JD clearly evidenced in resume>],
  "missingSkills": [<array of strings: key skills/requirements from JD missing or weak in resume>],
  "summary": "<2-3 sentence honest, constructive gap analysis>",
  "questions": [
    {
      "id": "q1",
      "type": "technical",
      "question": "<tailored technical interview question probing their stack or a gap>",
      "hint": "<concise 1-sentence coaching hint on what a strong answer covers>"
    }
  ]
}

Requirements:
- "questions" MUST contain exactly 5 items: 3 with "type": "technical" and 2 with "type": "hr".
- Use ids "q1", "q2", "q3", "q4", "q5".
- Keep "matchScore" realistic and grounded in the actual overlap.`;

  try {
    const response = await generateWithFallback({
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
    });

    const data = parseStrictJson(response.text);

    const matchScore = Math.max(
      0,
      Math.min(100, Math.round(Number(data.matchScore) || 0))
    );
    const matchedSkills = Array.isArray(data.matchedSkills)
      ? data.matchedSkills.map(String)
      : [];
    const missingSkills = Array.isArray(data.missingSkills)
      ? data.missingSkills.map(String)
      : [];
    const summary =
      typeof data.summary === 'string' && data.summary.trim()
        ? data.summary.trim()
        : 'Gap analysis completed.';

    if (!Array.isArray(data.questions) || data.questions.length === 0) {
      throw new Error('AI response did not include interview questions.');
    }

    const questions = data.questions.slice(0, 5).map((q, idx) => ({
      id: q.id ? String(q.id) : `q${idx + 1}`,
      type: q.type === 'hr' ? 'hr' : 'technical',
      question: String(q.question || '').trim(),
      hint: String(q.hint || '').trim(),
    }));

    return {
      matchScore,
      matchedSkills,
      missingSkills,
      summary,
      questions,
    };
  } catch (error) {
    console.error('[AI SERVICE ERROR - analyzeResumeAgainstJD]:', error.message);
    throw new Error(
      error.message.startsWith('AI')
        ? error.message
        : 'Failed to analyze resume with Gemini AI. Please verify your GEMINI_API_KEY(s) and try again.'
    );
  }
}

/**
 * Evaluates a candidate's mock interview answer against the question and JD.
 */
export async function evaluateInterviewAnswer({
  jobTitle,
  company,
  jobDescription,
  question,
  questionType,
  userAnswer,
}) {
  const prompt = `You are an experienced interviewer conducting a mock interview for ${jobTitle}${
    company ? ` at ${company}` : ''
  }.

Job Description Context:
"""
${jobDescription}
"""

Interview Question (${questionType}):
"${question}"

Candidate's Answer:
"""
${userAnswer}
"""

Evaluate the candidate's answer and return ONLY a valid JSON object matching this exact schema:
{
  "score": <integer from 1 to 10>,
  "feedback": "<concise 2-3 sentence critique highlighting strengths and concrete gaps>",
  "improvedAnswer": "<a stronger, well-structured, authentic version of their answer>"
}`;

  try {
    const response = await generateWithFallback({
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
    });

    const data = parseStrictJson(response.text);

    const score = Math.max(1, Math.min(10, Math.round(Number(data.score) || 5)));
    const feedback =
      typeof data.feedback === 'string' && data.feedback.trim()
        ? data.feedback.trim()
        : 'Evaluation completed.';
    const improvedAnswer =
      typeof data.improvedAnswer === 'string' && data.improvedAnswer.trim()
        ? data.improvedAnswer.trim()
        : '';

    return { score, feedback, improvedAnswer };
  } catch (error) {
    console.error('[AI SERVICE ERROR - evaluateInterviewAnswer]:', error.message);
    throw new Error(
      error.message.startsWith('AI')
        ? error.message
        : 'Failed to evaluate answer with Gemini AI. Please verify your GEMINI_API_KEY(s) and try again.'
    );
  }
}
