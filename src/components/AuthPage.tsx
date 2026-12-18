import { FormEvent, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { CheckCircle2, LogIn, LogOut, UserCheck } from 'lucide-react';
import { UserProfile, VALIDATION_LIMITS } from '../types/quiz';

interface AuthPageProps {
  firebaseUser: User | null;
  profile: UserProfile | null;
  isRegisteringNew: boolean;
  authError: string | null;
  isBusy: boolean;
  onGoogleSignIn: () => Promise<void>;
  onSaveProfile: (displayName: string, studyTrack: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onContinueDashboard: () => void;
}

export function AuthPage({
  firebaseUser,
  profile,
  isRegisteringNew,
  authError,
  isBusy,
  onGoogleSignIn,
  onSaveProfile,
  onSignOut,
  onContinueDashboard,
}: AuthPageProps) {
  const [displayName, setDisplayName] = useState(
    profile?.displayName || firebaseUser?.displayName || '',
  );
  const [studyTrack, setStudyTrack] = useState(profile?.studyTrack || '');
  const [formError, setFormError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || firebaseUser?.displayName || '');
    setStudyTrack(profile?.studyTrack || '');
  }, [profile, firebaseUser]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavedBanner(false);

    const trimmedName = displayName.trim();
    if (trimmedName.length < VALIDATION_LIMITS.DISPLAY_NAME_MIN) {
      setFormError('Please enter a display name for your account.');
      return;
    }
    if (trimmedName.length > VALIDATION_LIMITS.DISPLAY_NAME_MAX) {
      setFormError(`Display name must be ${VALIDATION_LIMITS.DISPLAY_NAME_MAX} characters or less.`);
      return;
    }

    await onSaveProfile(trimmedName, studyTrack.trim());
    setSavedBanner(true);
  };

  if (!firebaseUser) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Sign in or register
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Use your Google account to create an account or sign back in. Your custom quizzes, multiple-choice questions, and score history are saved privately to your profile.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800"
            >
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={isBusy}
            onClick={onGoogleSignIn}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:bg-slate-400 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{isBusy ? 'Connecting...' : 'Continue with Google'}</span>
          </button>

          <div className="pt-4 border-t border-slate-200 text-xs text-slate-500 space-y-1">
            <p>First time signing in? You will confirm your display name in the next step.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {isRegisteringNew ? 'Complete Your Registration' : 'Account Profile'}
            </h1>
            <p className="text-sm text-slate-500">
              Signed in as {firebaseUser.email}
            </p>
          </div>
          <UserCheck className="w-6 h-6 text-blue-700 shrink-0" />
        </div>

        {(authError || formError) && (
          <div
            role="alert"
            className="p-3.5 rounded-lg border border-red-200 bg-red-50 text-xs text-red-800"
          >
            {formError || authError}
          </div>
        )}

        {savedBanner && (
          <div className="p-3.5 rounded-lg border border-emerald-200 bg-emerald-50 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Profile saved successfully.</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label
              htmlFor="profile-display-name"
              className="block text-sm font-medium text-slate-700"
            >
              Display Name
            </label>
            <input
              id="profile-display-name"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.DISPLAY_NAME_MAX}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Kiran Gowda"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
            <p className="text-xs text-slate-500">
              Shown as the author name on quizzes you publish.
            </p>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-study-track"
              className="block text-sm font-medium text-slate-700"
            >
              Study Focus or Department (Optional)
            </label>
            <input
              id="profile-study-track"
              type="text"
              maxLength={VALIDATION_LIMITS.STUDY_TRACK_MAX}
              value={studyTrack}
              onChange={(e) => setStudyTrack(e.target.value)}
              placeholder="e.g. Computer Science & Engineering"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={isBusy}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:bg-slate-400 transition-colors cursor-pointer"
              >
                {isBusy
                  ? 'Saving...'
                  : isRegisteringNew
                    ? 'Complete Registration'
                    : 'Save Profile'}
              </button>
              {!isRegisteringNew && (
                <button
                  type="button"
                  onClick={onContinueDashboard}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Open Dashboard
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
