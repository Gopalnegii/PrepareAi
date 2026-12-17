import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Upload,
  FileText,
  Trash2,
  ArrowUpRight,
  AlertCircle,
  Clock,
  Briefcase,
  Target,
  Award,
  Layers,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import api from '../services/api';

export default function DashboardPage() {
  const navigate = useNavigate();

  // Form state
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [resumeMode, setResumeMode] = useState('pdf');
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [formError, setFormError] = useState('');

  // History state
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);

  const fetchSessions = async () => {
    try {
      const { data } = await api.get('/sessions');
      setSessions(data.sessions || []);
    } catch (err) {
      console.error('Failed to load sessions:', err);
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const stats = useMemo(() => {
    if (sessions.length === 0) {
      return { total: 0, avg: 0, best: 0 };
    }
    const scores = sessions.map((s) => Number(s.matchScore) || 0);
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    const best = Math.max(...scores);
    return { total: sessions.length, avg, best };
  }, [sessions]);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setFormError('');

    if (resumeMode === 'pdf' && !resumeFile) {
      setFormError('Please select a PDF resume or switch to Paste Resume Text.');
      return;
    }

    if (resumeMode === 'text' && !resumeText.trim()) {
      setFormError('Please paste your resume text.');
      return;
    }

    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append('jobTitle', jobTitle.trim());
      formData.append('company', company.trim());
      formData.append('jobDescription', jobDescription.trim());

      if (resumeMode === 'pdf' && resumeFile) {
        formData.append('resumePdf', resumeFile);
      } else {
        formData.append('resumeText', resumeText.trim());
      }

      const { data } = await api.post('/sessions/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      navigate(`/session/${data.session._id}`);
    } catch (err) {
      setFormError(
        err.response?.data?.message || 'Failed to analyze resume. Please try again.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/sessions/${id}`);
      setSessions((prev) => prev.filter((s) => s._id !== id));
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const scoreBadge = (score) => {
    if (score >= 75) {
      return 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/30';
    }
    if (score >= 50) {
      return 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/30';
    }
    return 'text-rose-700 dark:text-rose-300 bg-rose-500/10 border-rose-500/30';
  };

  return (
    <div className="min-h-screen war-room-bg">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Hero Header + Quick Metrics */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono bg-violet-500/10 text-violet-600 dark:text-violet-300 border border-violet-500/20 mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              AI-Powered Interview Prep
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
              Interview War Room
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1.5 max-w-xl">
              Benchmark your resume against any Job Description, uncover skill gaps, and practice tailored mock questions with live AI coaching.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl px-4 py-3">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-zinc-500 dark:text-zinc-400">
                <Layers className="w-3.5 h-3.5 text-violet-500" />
                Sessions
              </div>
              <div className="text-xl font-bold font-mono mt-1">{stats.total}</div>
            </div>
            <div className="rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl px-4 py-3">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-zinc-500 dark:text-zinc-400">
                <Target className="w-3.5 h-3.5 text-cyan-500" />
                Avg Match
              </div>
              <div className="text-xl font-bold font-mono mt-1">{stats.avg}%</div>
            </div>
            <div className="rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl px-4 py-3">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-zinc-500 dark:text-zinc-400">
                <Award className="w-3.5 h-3.5 text-emerald-500" />
                Best
              </div>
              <div className="text-xl font-bold font-mono mt-1">{stats.best}%</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: New Prep Session Form */}
          <section className="lg:col-span-7 rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl p-6 sm:p-7 shadow-xl shadow-zinc-900/5 dark:shadow-black/30">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-base font-semibold">New Prep Session</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Generates gap analysis + 5 tailored questions
                  </p>
                </div>
              </div>
            </div>

            {formError && (
              <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAnalyze} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Backend Engineer"
                    className="w-full rounded-xl border border-zinc-300 dark:border-white/[0.1] bg-white dark:bg-zinc-950/70 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Company
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Stripe"
                    className="w-full rounded-xl border border-zinc-300 dark:border-white/[0.1] bg-white dark:bg-zinc-950/70 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/60"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                  Job Description *
                </label>
                <textarea
                  required
                  rows={5}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the full job description, responsibilities, and required qualifications..."
                  className="w-full rounded-xl border border-zinc-300 dark:border-white/[0.1] bg-white dark:bg-zinc-950/70 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/60"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Resume *
                  </label>
                  <div className="inline-flex rounded-full border border-zinc-200 dark:border-white/[0.08] bg-zinc-100 dark:bg-zinc-950/80 p-1">
                    <button
                      type="button"
                      onClick={() => setResumeMode('pdf')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                        resumeMode === 'pdf'
                          ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setResumeMode('text')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all ${
                        resumeMode === 'text'
                          ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-sm'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      Paste Text
                    </button>
                  </div>
                </div>

                {resumeMode === 'pdf' ? (
                  <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 dark:border-white/[0.12] bg-zinc-50/70 dark:bg-zinc-950/50 px-4 py-7 cursor-pointer hover:border-violet-500 dark:hover:border-violet-400 transition-colors">
                    <span className="p-2.5 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 mb-2">
                      <Upload className="w-5 h-5" />
                    </span>
                    <span className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
                      {resumeFile ? resumeFile.name : 'Click to upload your resume PDF'}
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      PDF up to 5 MB
                    </span>
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                    />
                  </label>
                ) : (
                  <textarea
                    rows={6}
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    placeholder="Paste your plain-text resume content here..."
                    className="w-full rounded-xl border border-zinc-300 dark:border-white/[0.1] bg-white dark:bg-zinc-950/70 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-violet-500/60"
                  />
                )}
              </div>

              <button
                type="submit"
                disabled={analyzing}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-60 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition-all"
              >
                {analyzing ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                    Analyzing JD & Generating Questions...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Analyze & Launch War Room
                  </>
                )}
              </button>
            </form>
          </section>

          {/* Right: Past Prep Sessions */}
          <section className="lg:col-span-5 rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl p-6 shadow-xl shadow-zinc-900/5 dark:shadow-black/30">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-zinc-400" />
                <h2 className="text-base font-semibold">Session History</h2>
              </div>
              <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-400">
                {sessions.length}
              </span>
            </div>

            {loadingSessions ? (
              <div className="py-12 text-center text-sm font-mono text-zinc-500">
                Loading your prep sessions...
              </div>
            ) : sessions.length === 0 ? (
              <div className="py-12 text-center rounded-xl border border-dashed border-zinc-200 dark:border-white/[0.1] px-4">
                <Briefcase className="w-7 h-7 text-zinc-400 mx-auto mb-2" />
                <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  No prep sessions yet
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  Submit a JD and resume to generate your first War Room.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {sessions.map((session) => (
                  <div
                    key={session._id}
                    className="group rounded-xl border border-zinc-200/80 dark:border-white/[0.07] bg-zinc-50/70 dark:bg-zinc-950/60 p-4 transition-all hover:border-violet-500/40 dark:hover:border-violet-400/40 hover:-translate-y-0.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/session/${session._id}`}
                          className="font-semibold text-sm text-zinc-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 truncate block transition-colors"
                        >
                          {session.jobTitle}
                        </Link>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                          {session.company || 'Target Role'} •{' '}
                          {new Date(session.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full border ${scoreBadge(
                          session.matchScore
                        )}`}
                      >
                        {session.matchScore}%
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between pt-2.5 border-t border-zinc-200/70 dark:border-white/[0.06]">
                      <Link
                        to={`/session/${session._id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 dark:text-violet-400 hover:underline"
                      >
                        Open War Room
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(session._id)}
                        aria-label="Delete session"
                        className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-rose-500 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
