import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Send,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import api from '../services/api';

function ScoreRing({ score }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 75 ? '#10b981' : clamped >= 50 ? '#f59e0b' : '#f43f5e';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88">
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          strokeWidth="7"
          className="stroke-zinc-200 dark:stroke-white/[0.08]"
        />
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          stroke={strokeColor}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-lg font-bold font-mono leading-none">{clamped}%</div>
        <div className="text-[10px] font-mono uppercase text-zinc-500 dark:text-zinc-400 mt-0.5">
          Match
        </div>
      </div>
    </div>
  );
}

function QuestionCard({ question, index, sessionId, onEvaluated }) {
  const [expanded, setExpanded] = useState(true);
  const [showHint, setShowHint] = useState(false);
  const [answer, setAnswer] = useState(question.userAnswer || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setAnswer(question.userAnswer || '');
  }, [question.userAnswer]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!answer.trim()) return;
    setError('');
    setSubmitting(true);

    try {
      const { data } = await api.post(`/sessions/${sessionId}/answer`, {
        questionId: question.id || question._id,
        userAnswer: answer.trim(),
      });
      onEvaluated(data.session);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to evaluate answer.');
    } finally {
      setSubmitting(false);
    }
  };

  const isEvaluated = question.score !== null && question.score !== undefined;

  return (
    <div className="rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-6 py-4 flex items-start justify-between gap-4 text-left hover:bg-zinc-50/80 dark:hover:bg-white/[0.02] transition-colors"
      >
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono text-zinc-400">
              0{index + 1}
            </span>
            <span
              className={`text-[11px] font-mono uppercase px-2.5 py-0.5 rounded-full border ${
                question.type === 'technical'
                  ? 'bg-violet-500/10 text-violet-600 dark:text-violet-300 border-violet-500/30'
                  : 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/30'
              }`}
            >
              {question.type}
            </span>
            {isEvaluated && (
              <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                Score: {question.score}/10
              </span>
            )}
          </div>
          <h3 className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100 leading-snug">
            {question.question}
          </h3>
        </div>
        <span className="text-zinc-400 mt-1 shrink-0">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {expanded && (
        <div className="px-6 pb-6 pt-3 border-t border-zinc-100 dark:border-white/[0.06] space-y-4">
          {question.hint && (
            <div>
              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {showHint ? 'Hide coaching hint' : 'Show coaching hint'}
              </button>
              {showHint && (
                <p className="mt-2 text-xs text-zinc-700 dark:text-zinc-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-xl px-3.5 py-2.5">
                  {question.hint}
                </p>
              )}
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <textarea
              rows={4}
              required
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Write your mock interview answer here..."
              className="w-full rounded-xl border border-zinc-300 dark:border-white/[0.1] bg-white dark:bg-zinc-950/70 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-violet-500/60"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || !answer.trim()}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 px-4 py-2 text-xs sm:text-sm font-medium text-white shadow-md shadow-violet-500/20 transition-all"
              >
                {submitting ? (
                  <>
                    <span className="h-3.5 w-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    Evaluating...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    {isEvaluated ? 'Re-evaluate Answer' : 'Submit Answer'}
                  </>
                )}
              </button>
            </div>
          </form>

          {isEvaluated && (
            <div className="mt-4 space-y-3 pt-4 border-t border-zinc-200/80 dark:border-white/[0.06]">
              <div className="rounded-xl border border-zinc-200/80 dark:border-white/[0.08] bg-zinc-50/80 dark:bg-zinc-950/60 p-4">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    AI Critique
                  </span>
                  <span className="text-xs font-mono font-bold text-violet-600 dark:text-violet-400">
                    {question.score} / 10
                  </span>
                </div>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {question.feedback}
                </p>
              </div>

              {question.improvedAnswer && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-500/25 bg-emerald-50/70 dark:bg-emerald-500/10 p-4">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Stronger Rephrased Answer
                    </span>
                  </div>
                  <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed whitespace-pre-line">
                    {question.improvedAnswer}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function SessionPage() {
  const { id } = useParams();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const { data } = await api.get(`/sessions/${id}`);
        if (active) setSession(data.session);
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message || 'Could not load this prep session.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSession();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="min-h-screen war-room-bg">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-500 dark:text-zinc-400 hover:text-violet-600 dark:hover:text-violet-400 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        {loading ? (
          <div className="py-16 text-center text-sm font-mono text-zinc-500">
            Loading War Room...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        ) : (
          session && (
            <div className="space-y-8">
              {/* Header + Radial Match Score */}
              <section className="rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl p-6 sm:p-7 shadow-xl shadow-zinc-900/5 dark:shadow-black/30">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-violet-600 dark:text-violet-400 mb-1">
                      {session.company || 'Target Role'}
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                      {session.jobTitle}
                    </h1>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5">
                      Created {new Date(session.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <ScoreRing score={session.matchScore} />
                  </div>
                </div>

                <p className="mt-5 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed border-t border-zinc-100 dark:border-white/[0.06] pt-4">
                  {session.summary}
                </p>

                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-500/20 bg-emerald-50/40 dark:bg-emerald-500/[0.05] p-4">
                    <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-3">
                      <CheckCircle2 className="w-4 h-4" />
                      Matched Skills ({session.matchedSkills?.length || 0})
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(session.matchedSkills || []).map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-amber-200/70 dark:border-amber-500/20 bg-amber-50/40 dark:bg-amber-500/[0.05] p-4">
                    <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-3">
                      <AlertTriangle className="w-4 h-4" />
                      Missing / Gap Skills ({session.missingSkills?.length || 0})
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(session.missingSkills || []).map((skill, idx) => (
                        <span
                          key={idx}
                          className="text-xs px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* Mock Interview Questions */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">
                    Mock Interview Questions ({session.questions?.length || 0})
                  </h2>
                  <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-white/[0.06] text-zinc-500 dark:text-zinc-400">
                    3 Technical • 2 HR
                  </span>
                </div>

                {(session.questions || []).map((q, idx) => (
                  <QuestionCard
                    key={q._id || q.id}
                    question={q}
                    index={idx}
                    sessionId={session._id}
                    onEvaluated={(updatedSession) => setSession(updatedSession)}
                  />
                ))}
              </section>
            </div>
          )
        )}
      </main>
    </div>
  );
}
