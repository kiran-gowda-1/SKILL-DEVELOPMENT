import { useMemo, useState } from 'react';
import {
  BookOpen,
  Edit3,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Quiz, QuizAttempt, QUIZ_CATEGORIES } from '../types/quiz';

interface DashboardPageProps {
  currentUid: string;
  quizzes: Quiz[];
  attempts: QuizAttempt[];
  isLoading: boolean;
  isSeeding: boolean;
  onCreateQuiz: () => void;
  onEditQuiz: (quiz: Quiz) => void;
  onTakeQuiz: (quiz: Quiz) => void;
  onDeleteQuiz: (quizId: string) => Promise<void>;
  onSeedStarterQuizzes: () => Promise<void>;
  onViewHistory: () => void;
}

export function DashboardPage({
  currentUid,
  quizzes,
  attempts,
  isLoading,
  isSeeding,
  onCreateQuiz,
  onEditQuiz,
  onTakeQuiz,
  onDeleteQuiz,
  onSeedStarterQuizzes,
  onViewHistory,
}: DashboardPageProps) {
  const [scopeTab, setScopeTab] = useState<'all' | 'mine'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const myQuizzesCount = useMemo(
    () => quizzes.filter((q) => q.creatorId === currentUid).length,
    [quizzes, currentUid],
  );

  const averageScore = useMemo(() => {
    if (attempts.length === 0) return 0;
    const total = attempts.reduce((sum, item) => sum + item.percentage, 0);
    return Math.round(total / attempts.length);
  }, [attempts]);

  const filteredQuizzes = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return quizzes.filter((quiz) => {
      if (scopeTab === 'mine' && quiz.creatorId !== currentUid) return false;
      if (categoryFilter !== 'ALL' && quiz.category !== categoryFilter) return false;
      if (
        qLower &&
        !quiz.title.toLowerCase().includes(qLower) &&
        !quiz.description.toLowerCase().includes(qLower) &&
        !quiz.category.toLowerCase().includes(qLower)
      ) {
        return false;
      }
      return true;
    });
  }, [quizzes, scopeTab, currentUid, categoryFilter, searchQuery]);

  const handleConfirmDelete = async (quizId: string) => {
    setDeletingId(quizId);
    try {
      await onDeleteQuiz(quizId);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Quiz Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Select a quiz to start testing, or create and manage your own question sets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={isSeeding}
            onClick={onSeedStarterQuizzes}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isSeeding ? 'Loading Starters...' : 'Load Starter Quizzes'}
          </button>
          <button
            type="button"
            onClick={onCreateQuiz}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Quiz</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200">
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Quizzes Available</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {quizzes.length}
          </p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Created by You</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {myQuizzesCount}
          </p>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Completed Attempts</p>
          <button
            type="button"
            onClick={onViewHistory}
            className="font-mono text-2xl font-semibold text-blue-700 hover:underline tabular-nums cursor-pointer text-left"
          >
            {attempts.length}
          </button>
        </div>
        <div className="p-5 space-y-1">
          <p className="text-xs font-medium text-slate-500">Average Score</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {attempts.length > 0 ? `${averageScore}%` : '—'}
          </p>
        </div>
      </div>

      {/* Toolbar: Segmented Tabs + Search + Category Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setScopeTab('all')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              scopeTab === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Quizzes
          </button>
          <button
            type="button"
            onClick={() => setScopeTab('mine')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              scopeTab === 'mine'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Quizzes ({myQuizzesCount})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 md:max-w-lg">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search quizzes..."
              aria-label="Search quizzes"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
          >
            <option value="ALL">All Categories</option>
            {QUIZ_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quiz Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((skeleton) => (
            <div
              key={skeleton}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 animate-pulse"
            >
              <div className="h-5 bg-slate-200 rounded w-2/3" />
              <div className="h-4 bg-slate-100 rounded w-full" />
              <div className="h-3 bg-slate-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : filteredQuizzes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              {quizzes.length === 0 ? 'No quizzes in your workspace yet' : 'No matching quizzes'}
            </h2>
            <p className="text-sm text-slate-600">
              {quizzes.length === 0
                ? 'Create your own multiple-choice quiz from scratch, or load starter quizzes to test immediately.'
                : 'Try adjusting your search keywords or switching the category filter.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onCreateQuiz}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Quiz</span>
            </button>
            {quizzes.length === 0 && (
              <button
                type="button"
                disabled={isSeeding}
                onClick={onSeedStarterQuizzes}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
              >
                {isSeeding ? 'Loading...' : 'Load Starter Quizzes'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredQuizzes.map((quiz) => {
            const isCreator = quiz.creatorId === currentUid;
            const hasQuestions = quiz.questionCount > 0;
            const isConfirming = confirmDeleteId === quiz.id;

            return (
              <article
                key={quiz.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-lg font-semibold text-slate-900 leading-snug">
                      {quiz.title}
                    </h2>
                    {!quiz.isPublished && (
                      <span className="text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
                        Draft
                      </span>
                    )}
                  </div>

                  {quiz.description && (
                    <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {quiz.description}
                    </p>
                  )}

                  {/* Clean unboxed metadata with typographic separators */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 pt-1">
                    <span>{quiz.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{quiz.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {quiz.questionCount}{' '}
                      {quiz.questionCount === 1 ? 'question' : 'questions'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {quiz.timeLimitMinutes > 0
                        ? `${quiz.timeLimitMinutes} min`
                        : 'Untimed'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>By {quiz.creatorName}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={!hasQuestions}
                    onClick={() => onTakeQuiz(quiz)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{hasQuestions ? 'Take Quiz' : 'Add Questions First'}</span>
                  </button>

                  {isCreator && (
                    <div className="flex items-center gap-2">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            disabled={deletingId === quiz.id}
                            onClick={() => handleConfirmDelete(quiz.id)}
                            className="px-3 py-2 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {deletingId === quiz.id ? 'Deleting...' : 'Confirm Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onEditQuiz(quiz)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Manage</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(quiz.id)}
                            aria-label={`Delete ${quiz.title}`}
                            className="inline-flex items-center justify-center w-8 h-8 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
