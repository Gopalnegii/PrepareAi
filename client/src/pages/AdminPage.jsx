import { useEffect, useState } from 'react';
import { Users, FileSpreadsheet, TrendingUp, ShieldCheck } from 'lucide-react';
import Navbar from '../components/Navbar';
import api from '../services/api';

export default function AdminPage() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadOverview() {
      try {
        const { data } = await api.get('/admin/overview');
        if (active) setOverview(data);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load admin overview.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadOverview();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen war-room-bg">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="flex items-center gap-3 mb-8">
          <span className="p-2.5 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Admin Overview</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Platform-wide usage metrics and recent prep sessions (RBAC protected).
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm font-mono text-zinc-500">
            Loading platform metrics...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        ) : (
          overview && (
            <div className="space-y-8">
              {/* Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl p-5 shadow-sm">
                  <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
                    <span className="text-xs font-mono uppercase">Total Users</span>
                    <Users className="w-4 h-4 text-violet-500" />
                  </div>
                  <div className="text-3xl font-bold font-mono">{overview.totalUsers}</div>
                </div>

                <div className="rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl p-5 shadow-sm">
                  <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
                    <span className="text-xs font-mono uppercase">Total Prep Sessions</span>
                    <FileSpreadsheet className="w-4 h-4 text-cyan-500" />
                  </div>
                  <div className="text-3xl font-bold font-mono">{overview.totalSessions}</div>
                </div>

                <div className="rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl p-5 shadow-sm">
                  <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400 mb-2">
                    <span className="text-xs font-mono uppercase">Avg Match Score</span>
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div className="text-3xl font-bold font-mono">
                    {overview.averageMatchScore}%
                  </div>
                </div>
              </div>

              {/* Recent Sessions Table */}
              <div className="rounded-2xl border border-zinc-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-zinc-200/80 dark:border-white/[0.08]">
                  <h2 className="text-base font-semibold">Recent Prep Sessions</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-zinc-50/80 dark:bg-zinc-950/60 text-xs font-mono uppercase text-zinc-500 dark:text-zinc-400 border-b border-zinc-200/80 dark:border-white/[0.08]">
                      <tr>
                        <th className="px-6 py-3">Job Title</th>
                        <th className="px-6 py-3">Company</th>
                        <th className="px-6 py-3">User</th>
                        <th className="px-6 py-3">Match Score</th>
                        <th className="px-6 py-3">Created</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200/70 dark:divide-white/[0.06]">
                      {overview.recentSessions.length === 0 ? (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-6 py-8 text-center text-zinc-500 dark:text-zinc-400"
                          >
                            No sessions created yet.
                          </td>
                        </tr>
                      ) : (
                        overview.recentSessions.map((s) => (
                          <tr
                            key={s._id}
                            className="hover:bg-zinc-50/70 dark:hover:bg-white/[0.02]"
                          >
                            <td className="px-6 py-3.5 font-medium">{s.jobTitle}</td>
                            <td className="px-6 py-3.5 text-zinc-500 dark:text-zinc-400">
                              {s.company || '—'}
                            </td>
                            <td className="px-6 py-3.5">
                              <div className="text-zinc-900 dark:text-zinc-100">
                                {s.userId?.name || 'Unknown'}
                              </div>
                              <div className="text-xs text-zinc-500">
                                {s.userId?.email || ''}
                              </div>
                            </td>
                            <td className="px-6 py-3.5 font-mono font-semibold">
                              {s.matchScore}%
                            </td>
                            <td className="px-6 py-3.5 text-zinc-500 dark:text-zinc-400">
                              {new Date(s.createdAt).toLocaleDateString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )
        )}
      </main>
    </div>
  );
}
