import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { fetchQuizQuestions, submitQuizAttempt } from '../services/quizService';
import { Question, Quiz, QuizAttempt } from '../types/quiz';

interface TakeQuizPageProps {
  currentUid: string;
  quiz: Quiz;
  onExit: () => void;
  onCompleted: (attempt: QuizAttempt, questions: Question[]) => void;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TakeQuizPage({
  currentUid,
  quiz,
  onExit,
  onCompleted,
}: TakeQuizPageProps) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmEarlySubmit, setConfirmEarlySubmit] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);
  const submittedRef = useRef(false);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    submittedRef.current = false;
    setIsLoading(true);
    setCurrentIndex(0);
    setElapsedSeconds(0);
    setConfirmEarlySubmit(false);
    setAsyncError(null);

    fetchQuizQuestions(quiz.id)
      .then((loaded) => {
        setQuestions(loaded);
        setSelectedAnswers(new Array(loaded.length).fill(-1));
      })
      .catch((err) => {
        setAsyncError(err instanceof Error ? err : new Error(String(err)));
      })
      .finally(() => setIsLoading(false));
  }, [quiz.id]);

  const handleSubmit = useCallback(async () => {
    if (submittedRef.current || questions.length === 0) return;
    submittedRef.current = true;
    setIsSubmitting(true);
    try {
      const attempt = await submitQuizAttempt(
        currentUid,
        quiz,
        questions,
        selectedAnswers,
        elapsedSeconds,
      );
      onCompleted(attempt, questions);
    } catch (err) {
      submittedRef.current = false;
      setIsSubmitting(false);
      setAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  }, [currentUid, elapsedSeconds, onCompleted, questions, quiz, selectedAnswers]);

  useEffect(() => {
    if (isLoading || questions.length === 0 || isSubmitting) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isLoading, isSubmitting, questions.length]);

  const totalLimitSeconds = quiz.timeLimitMinutes > 0 ? quiz.timeLimitMinutes * 60 : 0;
  const remainingSeconds = totalLimitSeconds > 0 ? totalLimitSeconds - elapsedSeconds : 0;

  useEffect(() => {
    if (totalLimitSeconds > 0 && remainingSeconds <= 0 && !isLoading && questions.length > 0) {
      void handleSubmit();
    }
  }, [handleSubmit, isLoading, questions.length, remainingSeconds, totalLimitSeconds]);

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-4 animate-pulse">
          <div className="h-6 bg-slate-200 rounded w-1/2" />
          <div className="h-4 bg-slate-100 rounded w-1/3" />
          <div className="h-32 bg-slate-100 rounded w-full" />
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <h1 className="font-display text-xl font-semibold text-slate-900">
            No questions found in this quiz
          </h1>
          <p className="text-sm text-slate-600">
            Add at least one multiple-choice question before taking this quiz.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = selectedAnswers.filter((a) => a !== -1).length;
  const unansweredCount = questions.length - answeredCount;
  const isLast = currentIndex === questions.length - 1;

  const handleSelectChoice = (optIdx: number) => {
    setConfirmEarlySubmit(false);
    setSelectedAnswers((prev) => {
      const next = [...prev];
      next[currentIndex] = optIdx;
      return next;
    });
  };

  const handleTrySubmit = () => {
    if (unansweredCount > 0 && !confirmEarlySubmit) {
      setConfirmEarlySubmit(true);
      return;
    }
    void handleSubmit();
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Top Quiz Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Exit Quiz</span>
          </button>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            {quiz.title}
          </h1>
          <p className="text-xs text-slate-500">
            {quiz.category} · {quiz.difficulty}
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-2 px-3.5 py-2 bg-white border rounded-lg font-mono text-sm font-semibold tabular-nums ${
            totalLimitSeconds > 0 && remainingSeconds <= 30
              ? 'border-red-300 text-red-700'
              : 'border-slate-200 text-slate-900'
          }`}
        >
          <Clock className="w-4 h-4 text-slate-500" />
          <span>
            {totalLimitSeconds > 0
              ? `${formatClock(remainingSeconds)} left`
              : formatClock(elapsedSeconds)}
          </span>
        </div>
      </div>

      {/* Progress & Question Navigator */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
          <span>
            Question {currentIndex + 1} of {questions.length}
          </span>
          <span>
            {answeredCount} of {questions.length} answered
          </span>
        </div>
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-700 transition-transform origin-left"
            style={{
              width: `${Math.round(((currentIndex + 1) / questions.length) * 100)}%`,
            }}
          />
        </div>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const isAnswered = selectedAnswers[idx] !== -1;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  setConfirmEarlySubmit(false);
                  setCurrentIndex(idx);
                }}
                className={`w-8 h-8 rounded-md text-xs font-mono font-medium transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-blue-700 text-white'
                    : isAnswered
                      ? 'bg-blue-50 text-blue-800 border border-blue-200'
                      : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 leading-snug">
          <span className="font-mono text-sm text-slate-500 mr-2.5">
            {String(currentIndex + 1).padStart(2, '0')}.
          </span>
          {currentQuestion.prompt}
        </h2>

        <div className="space-y-3">
          {currentQuestion.options.map((option, optIdx) => {
            const isSelected = selectedAnswers[currentIndex] === optIdx;
            return (
              <button
                key={optIdx}
                type="button"
                onClick={() => handleSelectChoice(optIdx)}
                className={`w-full min-h-[52px] px-4 py-3 text-left border rounded-xl transition-colors flex items-center gap-3.5 cursor-pointer ${
                  isSelected
                    ? 'border-blue-700 bg-blue-50 text-blue-950 font-medium'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-md font-mono text-xs font-semibold flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {String.fromCharCode(65 + optIdx)}
                </span>
                <span className="text-sm sm:text-base leading-snug">{option}</span>
                {isSelected && (
                  <CheckCircle2 className="w-4 h-4 text-blue-700 ml-auto shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {confirmEarlySubmit && (
          <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-3">
            <span>
              You have {unansweredCount} unanswered{' '}
              {unansweredCount === 1 ? 'question' : 'questions'}. Submit anyway?
            </span>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleSubmit()}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 cursor-pointer"
            >
              {isSubmitting ? 'Submitting...' : 'Confirm Submit'}
            </button>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-3">
            {!isLast ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))
                }
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleTrySubmit}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:bg-slate-400 transition-colors cursor-pointer"
              >
                {isSubmitting ? 'Evaluating...' : 'Submit Quiz'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
