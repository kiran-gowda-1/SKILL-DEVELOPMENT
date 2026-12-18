import { useMemo, useState } from 'react';
import { History, Play, Trash2 } from 'lucide-react';
import { Quiz, QuizAttempt } from '../types/quiz';

interface HistoryPageProps {
  attempts: QuizAttempt[];
  quizzes: Quiz[];
  isLoading: boolean;
  onRetakeQuiz: (quiz: Quiz) => void;
  onDeleteAttempt: (attemptId: string) => Promise<void>;
  onGoDashboard: () => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatDate(date: Date | null | undefined): string {
  if (!date) return 'Just now';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function HistoryPage({
  attempts,
  quizzes,
  isLoading,
  onRetakeQuiz,
  onDeleteAttempt,
  onGoDashboard,
}: HistoryPageProps) {
  const [search, setSearch] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const quizById = useMemo(() => {
    const map = new Map<string, Quiz>();
    for (const q of quizzes) {
      map.set(q.id, q);
    }
    return map;
  }, [quizzes]);

  const filteredAttempts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return attempts;
    return attempts.filter(
      (a) =>
        a.quizTitle.toLowerCase().includes(q) ||
        a.quizCategory.toLowerCase().includes(q),
    );
  }, [attempts, search]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Previous Quiz Results
          </h1>
          <p className="text-sm text-slate-600">
            Review past scores, completion times, and retake any available quiz.
          </p>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by quiz or category..."
          aria-label="Filter attempt history"
          className="w-full sm:w-72 px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
        />
      </div>

      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-3 animate-pulse">
          <div className="h-5 bg-slate-200 rounded w-1/3" />
          <div className="h-10 bg-slate-100 rounded w-full" />
          <div className="h-10 bg-slate-100 rounded w-full" />
        </div>
      ) : filteredAttempts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <History className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {attempts.length === 0 ? 'No quiz attempts recorded yet' : 'No matching attempts'}
            </h2>
            <p className="text-sm text-slate-600">
              {attempts.length === 0
                ? 'Take any quiz from the dashboard and your evaluated score will be stored here.'
                : 'Try clearing the search input to view all past results.'}
            </p>
          </div>
          {attempts.length === 0 && (
            <button
              type="button"
              onClick={onGoDashboard}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
            >
              Browse Quizzes
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
                  <th className="py-3.5 px-5">Quiz</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4 text-right">Score</th>
                  <th className="py-3.5 px-4 text-right">Accuracy</th>
                  <th className="py-3.5 px-4 text-right">Time</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAttempts.map((attempt) => {
                  const linkedQuiz = quizById.get(attempt.quizId);
                  const passed = attempt.percentage >= 60;
                  return (
                    <tr key={attempt.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5 font-medium text-slate-900">
                        {attempt.quizTitle}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {attempt.quizCategory}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-900 tabular-nums whitespace-nowrap">
                        {attempt.score} / {attempt.totalQuestions}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          passed ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {attempt.percentage}%
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDuration(attempt.timeSpentSeconds)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                        {formatDate(attempt.completedAt)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {linkedQuiz && linkedQuiz.questionCount > 0 && (
                            <button
                              type="button"
                              onClick={() => onRetakeQuiz(linkedQuiz)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>Retake</span>
                            </button>
                          )}
                          {confirmId === attempt.id ? (
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteAttempt(attempt.id);
                                setConfirmId(null);
                              }}
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-700 rounded-md hover:bg-red-800 cursor-pointer"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmId(attempt.id)}
                              aria-label={`Delete attempt for ${attempt.quizTitle}`}
                              className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
