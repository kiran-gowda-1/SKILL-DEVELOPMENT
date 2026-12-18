export type QuizDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export const QUIZ_CATEGORIES = [
  'Computer Science',
  'Science & Nature',
  'World Geography',
  'History',
  'Mathematics',
  'Literature & Arts',
  'General Knowledge',
] as const;

export const DIFFICULTY_LEVELS: QuizDifficulty[] = [
  'Beginner',
  'Intermediate',
  'Advanced',
];

export const VALIDATION_LIMITS = {
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 60,
  STUDY_TRACK_MAX: 80,
  QUIZ_TITLE_MIN: 3,
  QUIZ_TITLE_MAX: 120,
  QUIZ_DESC_MAX: 500,
  CATEGORY_MIN: 2,
  CATEGORY_MAX: 40,
  TIME_LIMIT_MIN: 0,
  TIME_LIMIT_MAX: 120,
  MAX_QUESTIONS_PER_QUIZ: 50,
  QUESTION_PROMPT_MIN: 3,
  QUESTION_PROMPT_MAX: 400,
  OPTION_MIN: 1,
  OPTION_MAX: 200,
  EXPLANATION_MAX: 400,
} as const;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  studyTrack: string;
  role: 'member';
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: QuizDifficulty;
  timeLimitMinutes: number;
  questionCount: number;
  isPublished: boolean;
  creatorId: string;
  creatorName: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface QuizInput {
  title: string;
  description: string;
  category: string;
  difficulty: QuizDifficulty;
  timeLimitMinutes: number;
  isPublished: boolean;
}

export interface Question {
  id: string;
  quizId: string;
  creatorId: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  order: number;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface QuestionInput {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  order: number;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  quizId: string;
  quizTitle: string;
  quizCategory: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  answers: number[];
  timeSpentSeconds: number;
  completedAt?: Date | null;
}

export type AppPage =
  | 'home'
  | 'auth'
  | 'dashboard'
  | 'create'
  | 'take'
  | 'result'
  | 'history';
