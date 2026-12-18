import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  addQuestion,
  createQuiz,
  deleteQuestion,
  fetchQuizQuestions,
  updateQuestion,
  updateQuiz,
} from '../services/quizService';
import {
  DIFFICULTY_LEVELS,
  Question,
  Quiz,
  QUIZ_CATEGORIES,
  QuizDifficulty,
  VALIDATION_LIMITS,
} from '../types/quiz';

interface QuizBuilderPageProps {
  currentUid: string;
  creatorName: string;
  editingQuiz: Quiz | null;
  onQuizSaved: (savedQuiz: Quiz) => void;
  onBackDashboard: () => void;
  onTakeQuiz: (quiz: Quiz) => void;
}

export function QuizBuilderPage({
  currentUid,
  creatorName,
  editingQuiz,
  onQuizSaved,
  onBackDashboard,
  onTakeQuiz,
}: QuizBuilderPageProps) {
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(editingQuiz);
  const [title, setTitle] = useState(editingQuiz?.title ?? '');
  const [description, setDescription] = useState(editingQuiz?.description ?? '');
  const [category, setCategory] = useState<string>(
    editingQuiz?.category ?? QUIZ_CATEGORIES[0],
  );
  const [difficulty, setDifficulty] = useState<QuizDifficulty>(
    editingQuiz?.difficulty ?? 'Beginner',
  );
  const [timeLimitMinutes, setTimeLimitMinutes] = useState<number>(
    editingQuiz?.timeLimitMinutes ?? 5,
  );
  const [isPublished, setIsPublished] = useState<boolean>(
    editingQuiz?.isPublished ?? true,
  );

  const [quizSaving, setQuizSaving] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [quizSuccess, setQuizSuccess] = useState<string | null>(null);

  // Questions state
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [options, setOptions] = useState<string[]>(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState<number>(0);
  const [explanation, setExplanation] = useState('');
  const [questionSaving, setQuestionSaving] = useState(false);
  const [questionError, setQuestionError] = useState<string | null>(null);

  useEffect(() => {
    setActiveQuiz(editingQuiz);
    setTitle(editingQuiz?.title ?? '');
    setDescription(editingQuiz?.description ?? '');
    setCategory(editingQuiz?.category ?? QUIZ_CATEGORIES[0]);
    setDifficulty(editingQuiz?.difficulty ?? 'Beginner');
    setTimeLimitMinutes(editingQuiz?.timeLimitMinutes ?? 5);
    setIsPublished(editingQuiz?.isPublished ?? true);
    setQuizError(null);
    setQuizSuccess(null);
    resetQuestionForm();

    if (editingQuiz) {
      setLoadingQuestions(true);
      fetchQuizQuestions(editingQuiz.id)
        .then((loaded) => setQuestions(loaded))
        .finally(() => setLoadingQuestions(false));
    } else {
      setQuestions([]);
    }
  }, [editingQuiz]);

  const resetQuestionForm = () => {
    setEditingQuestionId(null);
    setPrompt('');
    setOptions(['', '', '', '']);
    setCorrectIndex(0);
    setExplanation('');
    setQuestionError(null);
  };

  const handleSaveQuiz = async (e: FormEvent) => {
    e.preventDefault();
    setQuizError(null);
    setQuizSuccess(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length < VALIDATION_LIMITS.QUIZ_TITLE_MIN) {
      setQuizError(`Quiz title must be at least ${VALIDATION_LIMITS.QUIZ_TITLE_MIN} characters.`);
      return;
    }

    setQuizSaving(true);
    try {
      const payload = {
        title: trimmedTitle,
        description: description.trim(),
        category,
        difficulty,
        timeLimitMinutes: Number(timeLimitMinutes) || 0,
        isPublished,
      };

      if (!activeQuiz) {
        const created = await createQuiz(currentUid, creatorName, payload);
        setActiveQuiz(created);
        onQuizSaved(created);
        setQuizSuccess('Quiz created. Now add your multiple-choice questions below.');
      } else {
        await updateQuiz(activeQuiz.id, creatorName, payload);
        const updated: Quiz = {
          ...activeQuiz,
          ...payload,
          creatorName,
          updatedAt: new Date(),
        };
        setActiveQuiz(updated);
        onQuizSaved(updated);
        setQuizSuccess('Quiz settings updated.');
      }
    } finally {
      setQuizSaving(false);
    }
  };

  const handleOptionChange = (idx: number, value: string) => {
    setOptions((prev) => {
      const next = [...prev];
      next[idx] = value;
      return next;
    });
  };

  const handleAddOptionSlot = () => {
    if (options.length < 4) {
      setOptions((prev) => [...prev, '']);
    }
  };

  const handleRemoveOptionSlot = (idx: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== idx));
    if (correctIndex === idx) {
      setCorrectIndex(0);
    } else if (correctIndex > idx) {
      setCorrectIndex((prev) => Math.max(0, prev - 1));
    }
  };

  const handleSaveQuestion = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeQuiz) return;
    setQuestionError(null);

    const trimmedPrompt = prompt.trim();
    if (trimmedPrompt.length < VALIDATION_LIMITS.QUESTION_PROMPT_MIN) {
      setQuestionError(
        `Question prompt must be at least ${VALIDATION_LIMITS.QUESTION_PROMPT_MIN} characters.`,
      );
      return;
    }

    const cleanedOptions = options.map((opt) => opt.trim());
    if (cleanedOptions.some((opt) => opt.length === 0)) {
      setQuestionError('Please fill in all visible answer choices or remove unused slots.');
      return;
    }

    if (
      !editingQuestionId &&
      questions.length >= VALIDATION_LIMITS.MAX_QUESTIONS_PER_QUIZ
    ) {
      setQuestionError(`A quiz can contain up to ${VALIDATION_LIMITS.MAX_QUESTIONS_PER_QUIZ} questions.`);
      return;
    }

    setQuestionSaving(true);
    try {
      if (editingQuestionId) {
        const existing = questions.find((q) => q.id === editingQuestionId);
        const order = existing ? existing.order : 0;
        const input = {
          prompt: trimmedPrompt,
          options: cleanedOptions,
          correctIndex,
          explanation: explanation.trim(),
          order,
        };
        await updateQuestion(activeQuiz.id, editingQuestionId, input);
        setQuestions((prev) =>
          prev.map((q) =>
            q.id === editingQuestionId ? { ...q, ...input, updatedAt: new Date() } : q,
          ),
        );
        resetQuestionForm();
      } else {
        const nextOrder =
          questions.length > 0
            ? Math.max(...questions.map((q) => q.order)) + 1
            : 0;
        const created = await addQuestion(
          activeQuiz.id,
          currentUid,
          {
            prompt: trimmedPrompt,
            options: cleanedOptions,
            correctIndex,
            explanation: explanation.trim(),
            order: nextOrder,
          },
          questions.length,
        );
        const nextQuestions = [...questions, created];
        setQuestions(nextQuestions);
        const updatedQuiz: Quiz = {
          ...activeQuiz,
          questionCount: nextQuestions.length,
          updatedAt: new Date(),
        };
        setActiveQuiz(updatedQuiz);
        onQuizSaved(updatedQuiz);
        resetQuestionForm();
      }
    } finally {
      setQuestionSaving(false);
    }
  };

  const handleStartEditQuestion = (q: Question) => {
    setEditingQuestionId(q.id);
    setPrompt(q.prompt);
    setOptions(q.options.length >= 2 ? [...q.options] : ['', '']);
    setCorrectIndex(q.correctIndex);
    setExplanation(q.explanation);
    setQuestionError(null);
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!activeQuiz) return;
    await deleteQuestion(activeQuiz.id, questionId, questions.length);
    const nextQuestions = questions.filter((q) => q.id !== questionId);
    setQuestions(nextQuestions);
    const updatedQuiz: Quiz = {
      ...activeQuiz,
      questionCount: nextQuestions.length,
      updatedAt: new Date(),
    };
    setActiveQuiz(updatedQuiz);
    onQuizSaved(updatedQuiz);
    if (editingQuestionId === questionId) {
      resetQuestionForm();
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBackDashboard}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {activeQuiz ? 'Manage Quiz & Questions' : 'Create New Quiz'}
          </h1>
        </div>

        {activeQuiz && questions.length > 0 && (
          <button
            type="button"
            onClick={() => onTakeQuiz({ ...activeQuiz, questionCount: questions.length })}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>Preview &amp; Take Quiz</span>
          </button>
        )}
      </div>

      {/* Section 1: Quiz Details Form */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-200 pb-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            01. Quiz Details
          </h2>
          <p className="text-sm text-slate-500">
            Configure the title, subject category, timing, and visibility.
          </p>
        </div>

        {quizError && (
          <div role="alert" className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800">
            {quizError}
          </div>
        )}
        {quizSuccess && (
          <div className="p-3.5 rounded-lg border border-emerald-200 bg-emerald-50 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{quizSuccess}</span>
          </div>
        )}

        <form onSubmit={handleSaveQuiz} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="quiz-title" className="block text-sm font-medium text-slate-700">
                Quiz Title
              </label>
              <input
                id="quiz-title"
                type="text"
                required
                maxLength={VALIDATION_LIMITS.QUIZ_TITLE_MAX}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Operating Systems & Concurrency Quiz"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor="quiz-description" className="block text-sm font-medium text-slate-700">
                Description (Optional)
              </label>
              <textarea
                id="quiz-description"
                rows={2}
                maxLength={VALIDATION_LIMITS.QUIZ_DESC_MAX}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Summarize the topics covered in this quiz..."
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="quiz-category" className="block text-sm font-medium text-slate-700">
                Category
              </label>
              <select
                id="quiz-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              >
                {QUIZ_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="quiz-difficulty" className="block text-sm font-medium text-slate-700">
                Difficulty
              </label>
              <select
                id="quiz-difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as QuizDifficulty)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              >
                {DIFFICULTY_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="quiz-time" className="block text-sm font-medium text-slate-700">
                Time Limit (Minutes, 0 for Untimed)
              </label>
              <input
                id="quiz-time"
                type="number"
                min={VALIDATION_LIMITS.TIME_LIMIT_MIN}
                max={VALIDATION_LIMITS.TIME_LIMIT_MAX}
                value={timeLimitMinutes}
                onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="quiz-visibility" className="block text-sm font-medium text-slate-700">
                Visibility
              </label>
              <select
                id="quiz-visibility"
                value={isPublished ? 'published' : 'draft'}
                onChange={(e) => setIsPublished(e.target.value === 'published')}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
              >
                <option value="published">Published (Visible on Dashboard)</option>
                <option value="draft">Draft (Private to You)</option>
              </select>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={quizSaving}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:bg-slate-400 transition-colors cursor-pointer"
            >
              {quizSaving
                ? 'Saving...'
                : activeQuiz
                  ? 'Save Quiz Settings'
                  : 'Create Quiz & Continue'}
            </button>
          </div>
        </form>
      </section>

      {/* Section 2: Question Builder & List */}
      {activeQuiz && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Question Editor Form */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  {editingQuestionId ? 'Edit Question' : '02. Add Question'}
                </h2>
                <p className="text-xs text-slate-500">
                  Provide 2–4 answer choices and select the correct answer.
                </p>
              </div>
              {editingQuestionId && (
                <button
                  type="button"
                  onClick={resetQuestionForm}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Cancel Edit</span>
                </button>
              )}
            </div>

            {questionError && (
              <div role="alert" className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800">
                {questionError}
              </div>
            )}

            <form onSubmit={handleSaveQuestion} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="question-prompt" className="block text-sm font-medium text-slate-700">
                  Question Prompt
                </label>
                <textarea
                  id="question-prompt"
                  rows={3}
                  required
                  maxLength={VALIDATION_LIMITS.QUESTION_PROMPT_MAX}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Enter your multiple-choice question..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">
                    Multiple-Choice Options (Select Correct Answer)
                  </span>
                  {options.length < 4 && (
                    <button
                      type="button"
                      onClick={handleAddOptionSlot}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Choice</span>
                    </button>
                  )}
                </div>

                {options.map((opt, idx) => {
                  const isCorrect = correctIndex === idx;
                  const letter = String.fromCharCode(65 + idx);
                  return (
                    <div key={idx} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCorrectIndex(idx)}
                        aria-label={`Mark option ${letter} as correct answer`}
                        className={`min-h-[40px] px-3 py-2 text-xs font-mono font-semibold rounded-lg border transition-colors shrink-0 cursor-pointer ${
                          isCorrect
                            ? 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-slate-50 text-slate-600 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {isCorrect ? `${letter} · Correct` : letter}
                      </button>

                      <input
                        type="text"
                        required
                        maxLength={VALIDATION_LIMITS.OPTION_MAX}
                        value={opt}
                        onChange={(e) => handleOptionChange(idx, e.target.value)}
                        placeholder={`Choice ${letter}`}
                        className="flex-1 min-w-0 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                      />

                      {options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveOptionSlot(idx)}
                          aria-label={`Remove choice ${letter}`}
                          className="p-2 text-slate-400 hover:text-red-700 rounded-lg cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="question-explanation" className="block text-sm font-medium text-slate-700">
                  Answer Explanation (Optional)
                </label>
                <input
                  id="question-explanation"
                  type="text"
                  maxLength={VALIDATION_LIMITS.EXPLANATION_MAX}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Shown on the result review page..."
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                />
              </div>

              <button
                type="submit"
                disabled={questionSaving}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:bg-slate-400 transition-colors cursor-pointer"
              >
                {questionSaving
                  ? 'Saving Question...'
                  : editingQuestionId
                    ? 'Update Question'
                    : 'Add Question to Quiz'}
              </button>
            </form>
          </div>

          {/* Saved Questions List */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Questions ({questions.length})
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                Max {VALIDATION_LIMITS.MAX_QUESTIONS_PER_QUIZ}
              </span>
            </div>

            {loadingQuestions ? (
              <div className="space-y-3 animate-pulse">
                <div className="h-16 bg-slate-100 rounded-lg" />
                <div className="h-16 bg-slate-100 rounded-lg" />
              </div>
            ) : questions.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm font-medium text-slate-800">
                  No questions added yet
                </p>
                <p className="text-xs text-slate-500">
                  Use the form on the left to add your first multiple-choice question.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {questions.map((q, idx) => (
                  <div key={q.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-medium text-slate-900 leading-snug">
                        <span className="font-mono text-xs text-slate-500 mr-2">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        {q.prompt}
                      </p>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEditQuestion(q)}
                          aria-label={`Edit question ${idx + 1}`}
                          className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id)}
                          aria-label={`Delete question ${idx + 1}`}
                          className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                      {q.options.map((opt, optIdx) => {
                        const isAns = optIdx === q.correctIndex;
                        return (
                          <li
                            key={optIdx}
                            className={`px-2.5 py-1.5 rounded border flex items-center gap-2 ${
                              isAns
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-medium'
                                : 'border-slate-200 bg-slate-50 text-slate-600'
                            }`}
                          >
                            <span className="font-mono text-[11px] shrink-0">
                              {String.fromCharCode(65 + optIdx)}.
                            </span>
                            <span className="truncate">{opt}</span>
                            {isAns && (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 ml-auto" />
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
