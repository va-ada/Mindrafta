export interface StudyNote {
  id: string;
  userId: string;
  title: string;
  content: string;
  originalSource: string;
  sourceType: 'audio' | 'pdf' | 'docx' | 'pptx' | 'text';
  aiGeneratedContent: {
    notes: string;
    summary: string;
    keyPoints: string[];
    concepts: string[];
  };
  createdAt: string;
  updatedAt: string;
  tags: string[];
  subject: string;
  shared: boolean;
  sharedWith: string[];
}

export interface Flashcard {
  id: string;
  noteId: string;
  userId: string;
  front: string;
  back: string;
  difficulty: 'easy' | 'medium' | 'hard';
  lastReviewed?: string;
  nextReview?: string;
  reviewCount: number;
  createdAt: string;
}

export interface Quiz {
  id: string;
  noteId: string;
  userId: string;
  title: string;
  questions: QuizQuestion[];
  createdAt: string;
  attempts: QuizAttempt[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface QuizAttempt {
  id: string;
  userId: string;
  quizId: string;
  answers: Record<string, string>;
  score: number;
  completedAt: string;
  timeSpent: number;
}

export interface ConceptMap {
  id: string;
  noteId: string;
  userId: string;
  title: string;
  nodes: ConceptNode[];
  edges: ConceptEdge[];
  createdAt: string;
}

export interface ConceptNode {
  id: string;
  label: string;
  x: number;
  y: number;
  level: number;
  color: string;
}

export interface ConceptEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface StudySession {
  id: string;
  userId: string;
  type: 'flashcards' | 'quiz' | 'notes' | 'concept-map';
  resourceId: string;
  startTime: string;
  endTime?: string;
  progress: number;
  score?: number;
}