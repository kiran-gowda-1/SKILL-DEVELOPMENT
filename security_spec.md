# Security Specification: TriviaForge

## 1. Data Invariants
1. **User Isolation (PII)**: `users/{userId}` contains `email` and is readable/writable ONLY by the authenticated owner whose `request.auth.uid == userId`. Role is immutable and fixed to `"member"`.
2. **Quiz Ownership**: `quizzes/{quizId}` can only be created by a verified signed-in user with `creatorId == request.auth.uid`. Only the creator can edit or delete the quiz.
3. **Quiz Visibility**: Published quizzes (`isPublished == true`) can be read and listed by signed-in users; unpublished drafts (`isPublished == false`) are strictly restricted to `creatorId == request.auth.uid`.
4. **Question Master Gate**: `quizzes/{quizId}/questions/{questionId}` derives write permissions from the parent `/quizzes/{quizId}` document (`creatorId == request.auth.uid`) and enforces `quizId == quizId` path consistency and `correctIndex < options.size()`.
5. **Attempt Integrity**: `attempts/{attemptId}` can only be created by the authenticated owner (`userId == request.auth.uid`) referencing an existing accessible quiz, with `0 <= score <= totalQuestions`, `0 <= percentage <= 100`, and `answers.size() == totalQuestions`. Attempts are immutable once recorded (`update: false`).
6. **Temporal Integrity**: All `createdAt`, `updatedAt`, and `completedAt` fields must equal `request.time`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field on User Create**: `{ uid: "u1", email: "a@b.com", displayName: "A", studyTrack: "", role: "member", isAdmin: true, createdAt: serverTimestamp, updatedAt: serverTimestamp }`
2. **Privilege Escalation on User Create**: `{ uid: "u1", email: "a@b.com", displayName: "A", studyTrack: "", role: "admin", createdAt: serverTimestamp, updatedAt: serverTimestamp }`
3. **Cross-User PII Read**: User `u2` calls `get(/users/u1)`.
4. **Identity Spoofing on Quiz Create**: User `u2` creates `/quizzes/q1` with `creatorId: "u1"`.
5. **Resource Poisoning via Oversized Document ID**: User `u1` writes `/quizzes/${"a".repeat(200)}`.
6. **Blanket Unauthenticated Quiz List**: Unauthenticated user queries `/quizzes`.
7. **Reading Draft Quiz by Non-Owner**: User `u2` reads `/quizzes/draft1` where `isPublished == false` and `creatorId == "u1"`.
8. **Unauthorized Question Injection**: User `u2` creates `/quizzes/q1/questions/ques1` where `q1.creatorId == "u1"`.
9. **Out-of-Bounds Answer Index**: User `u1` creates question with 4 options and `correctIndex: 5`.
10. **Array Element Type Poisoning**: User `u1` creates question with `options: [123, 456]`.
11. **Forged Score Exceeding Total Questions**: User `u1` creates attempt with `score: 10, totalQuestions: 5`.
12. **Client-Spoofed Timestamp**: User `u1` creates quiz with `createdAt: Timestamp(2020-01-01)` instead of `request.time`.
