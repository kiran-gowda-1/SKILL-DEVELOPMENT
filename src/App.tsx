import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { AuthPage } from './components/AuthPage';
import { DashboardPage } from './components/DashboardPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HistoryPage } from './components/HistoryPage';
import { HomePage } from './components/HomePage';
import { QuizBuilderPage } from './components/QuizBuilderPage';
import { ResultPage } from './components/ResultPage';
import { TakeQuizPage } from './components/TakeQuizPage';
import { TopBar } from './components/TopBar';
import { auth, googleProvider } from './lib/firebase';
import {
  deleteAttempt,
  deleteQuizWithQuestions,
  fetchAccessibleQuizzes,
  fetchUserAttempts,
  getUserProfile,
  saveUserProfile,
  seedStarterQuizzes,
} from './services/quizService';
import { AppPage, Question, Quiz, QuizAttempt, UserProfile } from './types/quiz';

function TriviaForgeWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isRegisteringNew, setIsRegisteringNew] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [pendingPage, setPendingPage] = useState<AppPage | null>(null);

  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [takeSessionKey, setTakeSessionKey] = useState(0);
  const [lastAttempt, setLastAttempt] = useState<QuizAttempt | null>(null);
  const [lastAttemptQuestions, setLastAttemptQuestions] = useState<Question[]>([]);

  const loadWorkspaceData = useCallback(async (uid: string) => {
    setDataLoading(true);
    try {
      const [loadedQuizzes, loadedAttempts] = await Promise.all([
        fetchAccessibleQuizzes(uid),
        fetchUserAttempts(uid),
      ]);
      setQuizzes(loadedQuizzes);
      setAttempts(loadedAttempts);
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);

      if (!user) {
        setProfile(null);
        setQuizzes([]);
        setAttempts([]);
        setIsRegisteringNew(false);
        setAuthReady(true);
        return;
      }

      try {
        const existingProfile = await getUserProfile(user.uid);
        if (!existingProfile) {
          setIsRegisteringNew(true);
          setProfile(null);
          setCurrentPage('auth');
        } else {
          setIsRegisteringNew(false);
          setProfile(existingProfile);
          await loadWorkspaceData(user.uid);
        }
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [loadWorkspaceData]);

  const handleNavigate = (page: AppPage) => {
    if (page === 'home' || page === 'auth') {
      setCurrentPage(page);
      return;
    }

    if (!firebaseUser) {
      setPendingPage(page);
      setCurrentPage('auth');
      return;
    }

    if (isRegisteringNew) {
      setPendingPage(page);
      setCurrentPage('auth');
      return;
    }

    if (page === 'create') {
      setEditingQuiz(null);
    }
    setCurrentPage(page);
  };

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const existingProfile = await getUserProfile(cred.user.uid);
      if (!existingProfile) {
        setIsRegisteringNew(true);
        setCurrentPage('auth');
      } else {
        setProfile(existingProfile);
        setIsRegisteringNew(false);
        await loadWorkspaceData(cred.user.uid);
        setCurrentPage(pendingPage || 'dashboard');
        setPendingPage(null);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setAuthError(message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfile = async (displayName: string, studyTrack: string) => {
    if (!firebaseUser) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const saved = await saveUserProfile(
        firebaseUser.uid,
        firebaseUser.email || '',
        displayName,
        studyTrack,
        isRegisteringNew,
      );
      const wasNew = isRegisteringNew;
      setProfile(saved);
      setIsRegisteringNew(false);
      await loadWorkspaceData(firebaseUser.uid);
      if (wasNew) {
        setCurrentPage(pendingPage || 'dashboard');
        setPendingPage(null);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setPendingPage(null);
    setEditingQuiz(null);
    setActiveQuiz(null);
    setLastAttempt(null);
    setCurrentPage('home');
  };

  const handleQuizSaved = (savedQuiz: Quiz) => {
    setQuizzes((prev) => {
      const exists = prev.some((q) => q.id === savedQuiz.id);
      if (exists) {
        return prev.map((q) => (q.id === savedQuiz.id ? savedQuiz : q));
      }
      return [savedQuiz, ...prev];
    });
  };

  const handleDeleteQuiz = async (quizId: string) => {
    await deleteQuizWithQuestions(quizId);
    setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
  };

  const handleSeedStarterQuizzes = async () => {
    if (!firebaseUser) return;
    setIsSeeding(true);
    try {
      const name = profile?.displayName || firebaseUser.displayName || 'Quiz Member';
      await seedStarterQuizzes(firebaseUser.uid, name);
      await loadWorkspaceData(firebaseUser.uid);
    } finally {
      setIsSeeding(false);
    }
  };

  const handleStartQuiz = (quiz: Quiz) => {
    setActiveQuiz(quiz);
    setTakeSessionKey((prev) => prev + 1);
    setCurrentPage('take');
  };

  const handleQuizCompleted = (attempt: QuizAttempt, questions: Question[]) => {
    setAttempts((prev) => [attempt, ...prev]);
    setLastAttempt(attempt);
    setLastAttemptQuestions(questions);
    setCurrentPage('result');
  };

  const handleDeleteAttempt = async (attemptId: string) => {
    await deleteAttempt(attemptId);
    setAttempts((prev) => prev.filter((a) => a.id !== attemptId));
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm text-slate-600">Loading workspace...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        currentPage={currentPage}
        isAuthenticated={Boolean(firebaseUser)}
        userDisplayName={profile?.displayName || firebaseUser?.displayName || null}
        onNavigate={handleNavigate}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            isAuthenticated={Boolean(firebaseUser && !isRegisteringNew)}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'auth' && (
          <AuthPage
            firebaseUser={firebaseUser}
            profile={profile}
            isRegisteringNew={isRegisteringNew}
            authError={authError}
            isBusy={authBusy}
            onGoogleSignIn={handleGoogleSignIn}
            onSaveProfile={handleSaveProfile}
            onSignOut={handleSignOut}
            onContinueDashboard={() => setCurrentPage('dashboard')}
          />
        )}

        {currentPage === 'dashboard' && firebaseUser && (
          <DashboardPage
            currentUid={firebaseUser.uid}
            quizzes={quizzes}
            attempts={attempts}
            isLoading={dataLoading}
            isSeeding={isSeeding}
            onCreateQuiz={() => {
              setEditingQuiz(null);
              setCurrentPage('create');
            }}
            onEditQuiz={(quiz) => {
              setEditingQuiz(quiz);
              setCurrentPage('create');
            }}
            onTakeQuiz={handleStartQuiz}
            onDeleteQuiz={handleDeleteQuiz}
            onSeedStarterQuizzes={handleSeedStarterQuizzes}
            onViewHistory={() => setCurrentPage('history')}
          />
        )}

        {currentPage === 'create' && firebaseUser && (
          <QuizBuilderPage
            currentUid={firebaseUser.uid}
            creatorName={profile?.displayName || firebaseUser.displayName || 'Member'}
            editingQuiz={editingQuiz}
            onQuizSaved={handleQuizSaved}
            onBackDashboard={() => setCurrentPage('dashboard')}
            onTakeQuiz={handleStartQuiz}
          />
        )}

        {currentPage === 'take' && firebaseUser && activeQuiz && (
          <TakeQuizPage
            key={`${activeQuiz.id}-${takeSessionKey}`}
            currentUid={firebaseUser.uid}
            quiz={activeQuiz}
            onExit={() => setCurrentPage('dashboard')}
            onCompleted={handleQuizCompleted}
          />
        )}

        {currentPage === 'result' && activeQuiz && lastAttempt && (
          <ResultPage
            quiz={activeQuiz}
            attempt={lastAttempt}
            questions={lastAttemptQuestions}
            onRestartQuiz={() => handleStartQuiz(activeQuiz)}
            onBackDashboard={() => setCurrentPage('dashboard')}
            onViewHistory={() => setCurrentPage('history')}
          />
        )}

        {currentPage === 'history' && firebaseUser && (
          <HistoryPage
            attempts={attempts}
            quizzes={quizzes}
            isLoading={dataLoading}
            onRetakeQuiz={handleStartQuiz}
            onDeleteAttempt={handleDeleteAttempt}
            onGoDashboard={() => setCurrentPage('dashboard')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>TriviaForge · Multiple-Choice Quiz Builder</span>
          <span>Create quizzes, evaluate answers, and track score history.</span>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TriviaForgeWorkspace />
    </ErrorBoundary>
  );
}
