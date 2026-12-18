import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  Question,
  QuestionInput,
  Quiz,
  QuizAttempt,
  QuizDifficulty,
  QuizInput,
  UserProfile,
  VALIDATION_LIMITS,
} from '../types/quiz';

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (value instanceof Date) {
    return value;
  }
  return null;
}

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function sanitizeQuizInput(input: QuizInput): QuizInput {
  const title = clampString(input.title, VALIDATION_LIMITS.QUIZ_TITLE_MAX);
  const description = clampString(input.description, VALIDATION_LIMITS.QUIZ_DESC_MAX);
  const category = clampString(input.category, VALIDATION_LIMITS.CATEGORY_MAX);
  const difficulty: QuizDifficulty = ['Beginner', 'Intermediate', 'Advanced'].includes(
    input.difficulty,
  )
    ? input.difficulty
    : 'Beginner';
  const timeLimitMinutes = Math.max(
    VALIDATION_LIMITS.TIME_LIMIT_MIN,
    Math.min(VALIDATION_LIMITS.TIME_LIMIT_MAX, Math.round(Number(input.timeLimitMinutes) || 0)),
  );
  return {
    title,
    description,
    category,
    difficulty,
    timeLimitMinutes,
    isPublished: Boolean(input.isPublished),
  };
}

function sanitizeQuestionInput(input: QuestionInput): QuestionInput {
  const prompt = clampString(input.prompt, VALIDATION_LIMITS.QUESTION_PROMPT_MAX);
  const options = input.options
    .slice(0, 4)
    .map((opt) => clampString(opt, VALIDATION_LIMITS.OPTION_MAX))
    .filter((opt) => opt.length >= VALIDATION_LIMITS.OPTION_MIN);
  const safeOptions = options.length >= 2 ? options : ['Option A', 'Option B'];
  const correctIndex = Math.max(0, Math.min(safeOptions.length - 1, Math.round(input.correctIndex)));
  const explanation = clampString(input.explanation, VALIDATION_LIMITS.EXPLANATION_MAX);
  const order = Math.max(0, Math.min(100, Math.round(input.order)));
  return {
    prompt,
    options: safeOptions,
    correctIndex,
    explanation,
    order,
  };
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) {
      return null;
    }
    const data = snap.data();
    return {
      uid: String(data.uid),
      email: String(data.email),
      displayName: String(data.displayName),
      studyTrack: String(data.studyTrack ?? ''),
      role: 'member',
      createdAt: toDate(data.createdAt),
      updatedAt: toDate(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  uid: string,
  email: string,
  displayName: string,
  studyTrack: string,
  isNew: boolean,
): Promise<UserProfile> {
  const path = `users/${uid}`;
  const cleanName = clampString(displayName || 'Quiz Member', VALIDATION_LIMITS.DISPLAY_NAME_MAX);
  const cleanTrack = clampString(studyTrack, VALIDATION_LIMITS.STUDY_TRACK_MAX);
  const cleanEmail = clampString(email, 254);

  try {
    const ref = doc(db, 'users', uid);
    if (isNew) {
      await setDoc(ref, {
        uid,
        email: cleanEmail,
        displayName: cleanName,
        studyTrack: cleanTrack,
        role: 'member',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        email: cleanEmail,
        displayName: cleanName,
        studyTrack: cleanTrack,
        updatedAt: serverTimestamp(),
      });
    }
    const updated = await getUserProfile(uid);
    if (updated) {
      return updated;
    }
    return {
      uid,
      email: cleanEmail,
      displayName: cleanName,
      studyTrack: cleanTrack,
      role: 'member',
    };
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function fetchAccessibleQuizzes(uid: string): Promise<Quiz[]> {
  const path = 'quizzes';
  try {
    const publishedQuery = query(
      collection(db, 'quizzes'),
      where('isPublished', '==', true),
      limit(50),
    );
    const mineQuery = query(
      collection(db, 'quizzes'),
      where('creatorId', '==', uid),
      limit(50),
    );

    const [publishedSnap, mineSnap] = await Promise.all([
      getDocs(publishedQuery),
      getDocs(mineQuery),
    ]);

    const merged = new Map<string, Quiz>();
    const mapDoc = (docSnap: typeof publishedSnap.docs[number]): Quiz => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        title: String(data.title ?? ''),
        description: String(data.description ?? ''),
        category: String(data.category ?? 'General Knowledge'),
        difficulty: (data.difficulty as QuizDifficulty) || 'Beginner',
        timeLimitMinutes: Number(data.timeLimitMinutes ?? 0),
        questionCount: Number(data.questionCount ?? 0),
        isPublished: Boolean(data.isPublished),
        creatorId: String(data.creatorId ?? ''),
        creatorName: String(data.creatorName ?? 'Member'),
        createdAt: toDate(data.createdAt),
        updatedAt: toDate(data.updatedAt),
      };
    };

    for (const d of publishedSnap.docs) {
      merged.set(d.id, mapDoc(d));
    }
    for (const d of mineSnap.docs) {
      merged.set(d.id, mapDoc(d));
    }

    return Array.from(merged.values()).sort((a, b) => {
      const ta = a.updatedAt ? a.updatedAt.getTime() : 0;
      const tb = b.updatedAt ? b.updatedAt.getTime() : 0;
      return tb - ta;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createQuiz(
  uid: string,
  creatorName: string,
  input: QuizInput,
): Promise<Quiz> {
  const clean = sanitizeQuizInput(input);
  const cleanCreatorName = clampString(creatorName || 'Member', VALIDATION_LIMITS.DISPLAY_NAME_MAX);
  const quizRef = doc(collection(db, 'quizzes'));
  const path = `quizzes/${quizRef.id}`;

  try {
    await setDoc(quizRef, {
      ...clean,
      questionCount: 0,
      creatorId: uid,
      creatorName: cleanCreatorName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: quizRef.id,
      ...clean,
      questionCount: 0,
      creatorId: uid,
      creatorName: cleanCreatorName,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateQuiz(
  quizId: string,
  creatorName: string,
  input: QuizInput,
): Promise<void> {
  const clean = sanitizeQuizInput(input);
  const cleanCreatorName = clampString(creatorName || 'Member', VALIDATION_LIMITS.DISPLAY_NAME_MAX);
  const path = `quizzes/${quizId}`;
  try {
    await updateDoc(doc(db, 'quizzes', quizId), {
      ...clean,
      creatorName: cleanCreatorName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuizWithQuestions(quizId: string): Promise<void> {
  const questionsPath = `quizzes/${quizId}/questions`;
  const quizPath = `quizzes/${quizId}`;
  try {
    const qSnap = await getDocs(query(collection(db, 'quizzes', quizId, 'questions'), limit(50)));
    if (!qSnap.empty) {
      const batch = writeBatch(db);
      for (const qDoc of qSnap.docs) {
        batch.delete(qDoc.ref);
      }
      await batch.commit();
    }
    await deleteDoc(doc(db, 'quizzes', quizId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${questionsPath} | ${quizPath}`);
  }
}

export async function fetchQuizQuestions(quizId: string): Promise<Question[]> {
  const path = `quizzes/${quizId}/questions`;
  try {
    const q = query(
      collection(db, 'quizzes', quizId, 'questions'),
      orderBy('order', 'asc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        quizId: String(data.quizId ?? quizId),
        creatorId: String(data.creatorId ?? ''),
        prompt: String(data.prompt ?? ''),
        options: Array.isArray(data.options) ? data.options.map(String) : [],
        correctIndex: Number(data.correctIndex ?? 0),
        explanation: String(data.explanation ?? ''),
        order: Number(data.order ?? 0),
        createdAt: toDate(data.createdAt),
        updatedAt: toDate(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addQuestion(
  quizId: string,
  creatorId: string,
  input: QuestionInput,
  currentQuestionCount: number,
): Promise<Question> {
  const clean = sanitizeQuestionInput(input);
  const questionRef = doc(collection(db, 'quizzes', quizId, 'questions'));
  const path = `quizzes/${quizId}/questions/${questionRef.id}`;

  try {
    const batch = writeBatch(db);
    batch.set(questionRef, {
      quizId,
      creatorId,
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'quizzes', quizId), {
      questionCount: Math.min(VALIDATION_LIMITS.MAX_QUESTIONS_PER_QUIZ, currentQuestionCount + 1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      id: questionRef.id,
      quizId,
      creatorId,
      ...clean,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateQuestion(
  quizId: string,
  questionId: string,
  input: QuestionInput,
): Promise<void> {
  const clean = sanitizeQuestionInput(input);
  const path = `quizzes/${quizId}/questions/${questionId}`;
  try {
    await updateDoc(doc(db, 'quizzes', quizId, 'questions', questionId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteQuestion(
  quizId: string,
  questionId: string,
  currentQuestionCount: number,
): Promise<void> {
  const path = `quizzes/${quizId}/questions/${questionId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'quizzes', quizId, 'questions', questionId));
    batch.update(doc(db, 'quizzes', quizId), {
      questionCount: Math.max(0, currentQuestionCount - 1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitQuizAttempt(
  userId: string,
  quiz: Quiz,
  questions: Question[],
  selectedAnswers: number[],
  timeSpentSeconds: number,
): Promise<QuizAttempt> {
  const totalQuestions = questions.length;
  let score = 0;
  const normalizedAnswers = questions.map((q, idx) => {
    const chosen = selectedAnswers[idx] ?? -1;
    if (chosen === q.correctIndex) {
      score += 1;
    }
    return chosen >= -1 && chosen <= 3 ? chosen : -1;
  });

  const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
  const attemptRef = doc(collection(db, 'attempts'));
  const path = `attempts/${attemptRef.id}`;
  const cleanTime = Math.max(0, Math.min(86400, Math.round(timeSpentSeconds)));

  try {
    await setDoc(attemptRef, {
      userId,
      quizId: quiz.id,
      quizTitle: clampString(quiz.title, VALIDATION_LIMITS.QUIZ_TITLE_MAX),
      quizCategory: clampString(quiz.category, VALIDATION_LIMITS.CATEGORY_MAX),
      score,
      totalQuestions,
      percentage,
      answers: normalizedAnswers,
      timeSpentSeconds: cleanTime,
      completedAt: serverTimestamp(),
    });

    return {
      id: attemptRef.id,
      userId,
      quizId: quiz.id,
      quizTitle: quiz.title,
      quizCategory: quiz.category,
      score,
      totalQuestions,
      percentage,
      answers: normalizedAnswers,
      timeSpentSeconds: cleanTime,
      completedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserAttempts(userId: string): Promise<QuizAttempt[]> {
  const path = 'attempts';
  try {
    const q = query(
      collection(db, 'attempts'),
      where('userId', '==', userId),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId ?? ''),
          quizId: String(data.quizId ?? ''),
          quizTitle: String(data.quizTitle ?? ''),
          quizCategory: String(data.quizCategory ?? ''),
          score: Number(data.score ?? 0),
          totalQuestions: Number(data.totalQuestions ?? 0),
          percentage: Number(data.percentage ?? 0),
          answers: Array.isArray(data.answers) ? data.answers.map(Number) : [],
          timeSpentSeconds: Number(data.timeSpentSeconds ?? 0),
          completedAt: toDate(data.completedAt),
        };
      })
      .sort((a, b) => {
        const ta = a.completedAt ? a.completedAt.getTime() : 0;
        const tb = b.completedAt ? b.completedAt.getTime() : 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteAttempt(attemptId: string): Promise<void> {
  const path = `attempts/${attemptId}`;
  try {
    await deleteDoc(doc(db, 'attempts', attemptId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterQuizzes(uid: string, creatorName: string): Promise<void> {
  const starterSets: { quiz: QuizInput; questions: Omit<QuestionInput, 'order'>[] }[] = [
    {
      quiz: {
        title: 'Computer Science Fundamentals',
        description:
          'Core data structures, time complexity, networking protocols, and web architecture concepts.',
        category: 'Computer Science',
        difficulty: 'Beginner',
        timeLimitMinutes: 5,
        isPublished: true,
      },
      questions: [
        {
          prompt: 'Which data structure follows the Last-In, First-Out (LIFO) principle?',
          options: ['Queue', 'Stack', 'Linked List', 'Hash Table'],
          correctIndex: 1,
          explanation: 'A stack pushes and pops elements from the top, making the most recently added item the first removed.',
        },
        {
          prompt: 'What is the average time complexity of binary search on a sorted array of n elements?',
          options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
          correctIndex: 1,
          explanation: 'Binary search halves the remaining search space on every comparison, yielding O(log n) time.',
        },
        {
          prompt: 'Which HTTP status code indicates that a new resource was successfully created?',
          options: ['200 OK', '201 Created', '304 Not Modified', '404 Not Found'],
          correctIndex: 1,
          explanation: 'HTTP 201 Created confirms that the request succeeded and resulted in a newly created resource.',
        },
        {
          prompt: 'In relational databases, what uniquely identifies each row in a table?',
          options: ['Foreign Key', 'Primary Key', 'Composite Index', 'View Alias'],
          correctIndex: 1,
          explanation: 'A primary key uniquely identifies every record in a table and cannot contain NULL values.',
        },
        {
          prompt: 'Which protocol is responsible for translating domain names into IP addresses?',
          options: ['HTTP', 'SMTP', 'DNS', 'FTP'],
          correctIndex: 2,
          explanation: 'The Domain Name System (DNS) resolves human-readable hostnames to numeric IP addresses.',
        },
      ],
    },
    {
      quiz: {
        title: 'Science & Natural Phenomena',
        description:
          'Essential physics, chemistry, and Earth science principles tested in concise multiple-choice format.',
        category: 'Science & Nature',
        difficulty: 'Intermediate',
        timeLimitMinutes: 5,
        isPublished: true,
      },
      questions: [
        {
          prompt: 'Which gas makes up approximately 78% of Earth’s atmosphere?',
          options: ['Oxygen', 'Carbon Dioxide', 'Nitrogen', 'Argon'],
          correctIndex: 2,
          explanation: 'Dry air consists of about 78% nitrogen, 21% oxygen, and trace amounts of argon and other gases.',
        },
        {
          prompt: 'What is the chemical symbol for the element Potassium?',
          options: ['Pt', 'Po', 'K', 'P'],
          correctIndex: 2,
          explanation: 'Potassium uses the symbol K from its Neo-Latin name, kalium.',
        },
        {
          prompt: 'Which organelle is primarily responsible for producing ATP in eukaryotic cells?',
          options: ['Ribosome', 'Golgi Apparatus', 'Mitochondrion', 'Lysosome'],
          correctIndex: 2,
          explanation: 'Mitochondria generate most of the cell’s supply of adenosine triphosphate (ATP) via cellular respiration.',
        },
        {
          prompt: 'What is the SI unit of electrical resistance?',
          options: ['Volt', 'Ampere', 'Watt', 'Ohm'],
          correctIndex: 3,
          explanation: 'Electrical resistance is measured in Ohms (Ω), named after physicist Georg Simon Ohm.',
        },
      ],
    },
  ];

  for (const item of starterSets) {
    const createdQuiz = await createQuiz(uid, creatorName, item.quiz);
    const batch = writeBatch(db);
    item.questions.forEach((qItem, idx) => {
      const qRef = doc(collection(db, 'quizzes', createdQuiz.id, 'questions'));
      batch.set(qRef, {
        quizId: createdQuiz.id,
        creatorId: uid,
        prompt: qItem.prompt,
        options: qItem.options,
        correctIndex: qItem.correctIndex,
        explanation: qItem.explanation,
        order: idx,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    batch.update(doc(db, 'quizzes', createdQuiz.id), {
      questionCount: item.questions.length,
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `quizzes/${createdQuiz.id}/questions`);
    }
  }
}
