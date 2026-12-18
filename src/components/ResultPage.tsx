import {
  CheckCircle2,
  History,
  LayoutDashboard,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { Question, Quiz, QuizAttempt } from '../types/quiz';

interface ResultPageProps {
  quiz: Quiz;
  attempt: QuizAttempt;
  questions: Question[];
  onRestartQuiz: () => void;
  onBackDashboard: () => void;
  onViewHistory: () => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ResultPage({
  attempt,
  questions,
  onRestartQuiz,
  onBackDashboard,
  onViewHistory,
}: ResultPageProps) {
  const passed = attempt.percentage >= 60;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Score Summary Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-500">
              {attempt.quizCategory} · Evaluation Complete
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {attempt.quizTitle}
            </h1>
          </div>

          <div
            className={`inline-flex items-center gap-2 text-sm font-semibold whitespace-nowrap shrink-0 ${
              passed ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {passed ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <XCircle className="w-5 h-5" />
            )}
            <span>{passed ? 'Passed (60%+)' : 'Review Recommended'}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border border-slate-200 rounded-lg">
          <div className="p-5 space-y-1">
            <p className="text-xs font-medium text-slate-500">Final Score</p>
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {attempt.score} / {attempt.totalQuestions}
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-xs font-medium text-slate-500">Percentage</p>
            <p className="font-mono text-2xl font-bold text-blue-700 tabular-nums">
              {attempt.percentage}%
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-xs font-medium text-slate-500">Time Taken</p>
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {formatDuration(attempt.timeSpentSeconds)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={onRestartQuiz}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Quiz</span>
          </button>
          <button
            type="button"
            onClick={onBackDashboard}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>
          <button
            type="button"
            onClick={onViewHistory}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <History className="w-4 h-4" />
            <span>View Score History</span>
          </button>
        </div>
      </section>

      {/* Answer Breakdown */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Answer Breakdown
        </h2>
        <div className="space-y-4">
          {questions.map((q, idx) => {
            const chosen = attempt.answers[idx] ?? -1;
            const isCorrect = chosen === q.correctIndex;
            return (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <p className="text-base font-medium text-slate-900 leading-snug">
                    <span className="font-mono text-sm text-slate-500 mr-2">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    {q.prompt}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                      isCorrect ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Correct</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        <span>{chosen === -1 ? 'Skipped' : 'Incorrect'}</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                  {q.options.map((opt, optIdx) => {
                    const isRightAnswer = optIdx === q.correctIndex;
                    const isUserPick = optIdx === chosen;

                    let boxClass = 'border-slate-200 bg-slate-50 text-slate-600';
                    if (isRightAnswer) {
                      boxClass =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 font-medium';
                    } else if (isUserPick && !isRightAnswer) {
                      boxClass = 'border-red-400 bg-red-50 text-red-900';
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`px-3.5 py-2.5 rounded-lg border flex items-center justify-between gap-2 ${boxClass}`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-xs shrink-0">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          <span className="truncate">{opt}</span>
                        </div>
                        {isRightAnswer && (
                          <span className="text-[11px] font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                            Correct Answer
                          </span>
                        )}
                        {isUserPick && !isRightAnswer && (
                          <span className="text-[11px] font-semibold text-red-700 whitespace-nowrap shrink-0">
                            Your Choice
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {q.explanation && (
                  <p className="text-xs text-slate-600 leading-relaxed pt-1 border-t border-slate-100">
                    Explanation: {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
