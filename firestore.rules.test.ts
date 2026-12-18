/**
 * Security Rules Verification Specification for TriviaForge
 * Validates the Dirty Dozen payloads against DRAFT_firestore.rules / firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actorUid: string | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow field isAdmin on user registration',
    operation: 'create',
    path: 'users/u1',
    actorUid: 'u1',
    payload: { uid: 'u1', email: 'u1@example.com', displayName: 'User One', studyTrack: '', role: 'member', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Self-assigned admin role on user registration',
    operation: 'create',
    path: 'users/u1',
    actorUid: 'u1',
    payload: { uid: 'u1', email: 'u1@example.com', displayName: 'User One', studyTrack: '', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user PII read on users/{userId}',
    operation: 'get',
    path: 'users/u1',
    actorUid: 'u2',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Creator spoofing on quiz create',
    operation: 'create',
    path: 'quizzes/q1',
    actorUid: 'u2',
    payload: { title: 'Spoofed', creatorId: 'u1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Oversized path ID poisoning (> 128 chars)',
    operation: 'create',
    path: `quizzes/${'a'.repeat(200)}`,
    actorUid: 'u1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unauthenticated list query on quizzes',
    operation: 'list',
    path: 'quizzes',
    actorUid: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Non-owner reading unpublished draft quiz',
    operation: 'get',
    path: 'quizzes/draft1',
    actorUid: 'u2',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Non-creator injecting question into another user quiz',
    operation: 'create',
    path: 'quizzes/q1/questions/ques1',
    actorUid: 'u2',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Out-of-bounds correctIndex on question',
    operation: 'create',
    path: 'quizzes/q1/questions/ques1',
    actorUid: 'u1',
    payload: { options: ['A', 'B', 'C', 'D'], correctIndex: 5 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Non-string options array element',
    operation: 'create',
    path: 'quizzes/q1/questions/ques1',
    actorUid: 'u1',
    payload: { options: [123, 456], correctIndex: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Attempt score exceeding totalQuestions',
    operation: 'create',
    path: 'attempts/att1',
    actorUid: 'u1',
    payload: { score: 10, totalQuestions: 5, percentage: 200 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Client-spoofed createdAt timestamp',
    operation: 'create',
    path: 'quizzes/q1',
    actorUid: 'u1',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
];
