import { useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { AppPage } from '../types/quiz';

interface HomePageProps {
  isAuthenticated: boolean;
  onNavigate: (page: AppPage) => void;
}

interface SampleQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const SAMPLE_QUESTIONS: SampleQuestion[] = [
  {
    prompt: 'Which protocol secures standard HTTP web traffic using encryption?',
    options: ['FTP', 'TLS / HTTPS', 'SMTP', 'ARP'],
    correctIndex: 1,
    explanation: 'HTTPS layers HTTP over Transport Layer Security (TLS) to encrypt client-server communication.',
  },
  {
    prompt: 'What is the worst-case time complexity of inserting into a hash table without resizing?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
    correctIndex: 2,
    explanation: 'In the worst case where all keys collide into one bucket, lookup or insertion degrades to O(n).',
  },
  {
    prompt: 'Which planet in our solar system has the highest average surface temperature?',
    options: ['Mercury', 'Venus', 'Mars', 'Jupiter'],
    correctIndex: 1,
    explanation: 'Venus has a dense carbon dioxide atmosphere creating a runaway greenhouse effect exceeding 460°C.',
  },
];

export function HomePage({ isAuthenticated, onNavigate }: HomePageProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [sampleAnswers, setSampleAnswers] = useState<number[]>([-1, -1, -1]);
  const [sampleSubmitted, setSampleSubmitted] = useState(false);

  const sampleScore = SAMPLE_QUESTIONS.reduce(
    (acc, q, idx) => (sampleAnswers[idx] === q.correctIndex ? acc + 1 : acc),
    0,
  );

  const handleSelectSample = (qIdx: number, optIdx: number) => {
    if (sampleSubmitted) return;
    setSampleAnswers((prev) => {
      const next = [...prev];
      next[qIdx] = optIdx;
      return next;
    });
  };

  const handleResetSample = () => {
    setSampleAnswers([-1, -1, -1]);
    setSampleSubmitted(false);
  };

  return (
    <div className="space-y-16 pb-16">
      {/* Split Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium tracking-wide text-blue-700">
              Trivia Quiz Builder &amp; Assessment Studio
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
              Build, share, and master custom trivia quizzes.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Author multiple-choice question sets, define correct answers and explanations, run timed or untimed quiz sessions, and review your saved score history from any device.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate(isAuthenticated ? 'dashboard' : 'auth')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{isAuthenticated ? 'Open Quiz Dashboard' : 'Sign In to Get Started'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#sample-quiz"
                className="inline-flex items-center px-4 py-3 text-sm font-medium text-slate-700 hover:text-slate-900 underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Try 3-Question Preview
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            {!imageFailed ? (
              <div className="h-full min-h-[260px] rounded-xl overflow-hidden border border-slate-200 bg-white">
                <img
                  src="/src/assets/images/hero_trivia_studio_1797577372345.jpg"
                  alt="Editorial flat-lay of study trivia index cards, fountain pen, and brass ruler on a clean desk"
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="h-full min-h-[260px] rounded-xl border border-slate-200 bg-white p-8 flex flex-col justify-between">
                <div className="text-xs font-mono text-slate-500">SAMPLE CARD 01 / 05</div>
                <div className="space-y-2">
                  <p className="font-display text-xl font-semibold text-slate-900">
                    Structured Question Authoring
                  </p>
                  <p className="text-sm text-slate-600">
                    Four-choice prompts, verified answer keys, and automatic score evaluation.
                  </p>
                </div>
                <div className="text-xs text-slate-500">TriviaForge Workspace</div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4-Column Workflow Strip */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="p-6 space-y-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              01. Account &amp; Profile
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Register with one click and keep your personal quizzes and attempt records synced securely.
            </p>
          </div>
          <div className="p-6 space-y-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              02. Build Quizzes
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Create quizzes by category and difficulty, then add, edit, or remove multiple-choice questions anytime.
            </p>
          </div>
          <div className="p-6 space-y-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              03. Take &amp; Evaluate
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Navigate questions cleanly with optional countdown timers and immediate automatic scoring.
            </p>
          </div>
          <div className="p-6 space-y-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              04. Review &amp; Restart
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Inspect answer-by-answer explanations, restart any quiz immediately, and track past results.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive 3-Question Preview */}
      <section id="sample-quiz" className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-slate-900">
                Interactive 3-Question Preview
              </h2>
              <p className="text-sm text-slate-500">
                General Knowledge · 3 questions · Instant evaluation
              </p>
            </div>
            {sampleSubmitted && (
              <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                Score: {sampleScore} / {SAMPLE_QUESTIONS.length} ({Math.round((sampleScore / SAMPLE_QUESTIONS.length) * 100)}%)
              </div>
            )}
          </div>

          <div className="space-y-8">
            {SAMPLE_QUESTIONS.map((q, qIdx) => {
              const selected = sampleAnswers[qIdx];
              const isCorrect = selected === q.correctIndex;
              return (
                <div key={q.prompt} className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-base font-medium text-slate-900">
                      <span className="font-mono text-sm text-slate-500 mr-2">
                        0{qIdx + 1}.
                      </span>
                      {q.prompt}
                    </p>
                    {sampleSubmitted && (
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
                            <span>Incorrect</span>
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((option, optIdx) => {
                      const isChosen = selected === optIdx;
                      const isAnswer = q.correctIndex === optIdx;
                      let optionStyle =
                        'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
                      if (sampleSubmitted) {
                        if (isAnswer) {
                          optionStyle =
                            'border-emerald-600 bg-emerald-50 text-emerald-900 font-medium';
                        } else if (isChosen && !isAnswer) {
                          optionStyle =
                            'border-red-500 bg-red-50 text-red-900';
                        }
                      } else if (isChosen) {
                        optionStyle =
                          'border-blue-700 bg-blue-50 text-blue-900 font-medium';
                      }

                      return (
                        <button
                          key={option}
                          type="button"
                          disabled={sampleSubmitted}
                          onClick={() => handleSelectSample(qIdx, optIdx)}
                          className={`min-h-[44px] px-4 py-2.5 text-left text-sm border rounded-lg transition-colors flex items-center gap-3 cursor-pointer disabled:cursor-default ${optionStyle}`}
                        >
                          <span className="font-mono text-xs text-slate-500 shrink-0">
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span>{option}</span>
                        </button>
                      );
                    })}
                  </div>

                  {sampleSubmitted && (
                    <p className="text-xs text-slate-600 leading-relaxed pt-1">
                      {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
            {!sampleSubmitted ? (
              <button
                type="button"
                disabled={sampleAnswers.some((a) => a === -1)}
                onClick={() => setSampleSubmitted(true)}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Check Sample Answers
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleResetSample}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Restart Sample</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate(isAuthenticated ? 'create' : 'auth')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
                >
                  <span>{isAuthenticated ? 'Create Your Own Quiz' : 'Sign In to Build Quizzes'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
            <span className="text-xs text-slate-500">
              {sampleSubmitted
                ? 'Sign in to save quiz scores and manage custom question sets.'
                : 'Select an answer for all 3 questions to evaluate.'}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
