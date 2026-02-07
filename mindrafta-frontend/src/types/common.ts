export interface User {
  id: string;
  name: string;
  email: string;
  course?: string;
  stats?: {
    notes: number;
    recordings: number;
    totalNotes: number;
    totalFlashcards: number;
    totalQuizzes: number;
    studyStreak: number;
    totalStudyTime: number;
  };
}

export interface DashboardResponse {
  recentNotes: Note[];
  recentQuizzes: Quiz[];
  recentFlashcards: Flashcard[];
  stats: User['stats'];
  upcomingDeadlines: Array<{ id: string; title: string; date: string; type: string }>;
  achievements: Array<{ id: string; title: string; description: string; unlockedAt: string }>;
  studySessions: StudySession[];
}

export interface Note {
  id: string;
  title: string;
  subject?: string;
  createdAt: string;
  extractedText?: string;
  processedContent?: string;
  aiProcessed?: boolean;
  content?: string; // For backward compatibility
  _id?: string; // For MongoDB compatibility
}

export interface Quiz {
  id: string;
  title: string;
  questions: QuizQuestion[];
  questionsCount?: number; // Add this for dashboard compatibility
  difficulty: string;
  subject?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  answer?: string; // for backward compatibility
  explanation?: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  difficulty: string;
  subject?: string;
  category?: string;
  hints?: string;
  reviewCount?: number;
  correctCount?: number;
}

export interface Friend {
  id: string;
  name: string;
  email: string;
  course?: string;
  friendshipDate?: string;
}

export interface Classroom {
  id: string;
  name: string;
  description: string;
  subject?: string;
  inviteCode?: string;
  members: string[];
  createdAt?: string;
}

export interface ConceptMap {
  id: string;
  title: string;
  subject?: string;
  data: any;
  mapData?: any;
  createdAt?: string;
}

export interface StudySession {
  id: string;
  type: string;
  resourceId: string;
  startTime: string;
  endTime?: string;
  score?: number;
}

export interface HistoryItem {
  id: string;
  userId: string;
  action: string;
  timestamp: string;
  details?: any;
}

export interface APIResponse<T> {
  success: boolean;
  data: T;
  msg?: string;
  count?: number;
}

// AI Response types
export interface EnhanceResponse {
  result: string;
}

export interface FlashcardsResponse {
  flashcards?: Flashcard[];
  data?: Flashcard[];
  notes?: string;
}

export interface QuizResponse {
  quiz?: Quiz;
  data?: Quiz;
  questions?: QuizQuestion[];
}

export interface ConceptMapResponse {
  map?: ConceptMap;
  data?: ConceptMap;
  root?: any;
}