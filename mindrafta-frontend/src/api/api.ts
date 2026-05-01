import axios from 'axios';
import { User, Note, Quiz, Flashcard, Friend, Classroom, ConceptMap, HistoryItem, APIResponse } from '../types/common';
import toast from 'react-hot-toast';

// Updated API URL to use Render deployment
const API_URL = process.env.REACT_APP_API_URL || 'https://mindrafta-backend.onrender.com/api';
const api = axios.create({
  baseURL: API_URL,
  timeout: 180000, // 3 minutes for Render cold starts and file processing
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    console.log(`Making ${config.method?.toUpperCase()} request to ${config.url}`);
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor with Render-specific error handling
api.interceptors.response.use(
  (response) => {
    console.log(`Response from ${response.config.url}:`, response.status);
    return response;
  },
  (error) => {
    console.error('API Error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      message: error.message,
      data: error.response?.data
    });

    if (error.code === 'ECONNREFUSED' || error.code === 'NETWORK_ERROR') {
      toast.error('Cannot connect to server. The backend service may be starting up on Render (cold start).');
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
      toast.error('Session expired. Please login again.');
      window.location.href = '/login';
    } else if (error.response?.status >= 500) {
      toast.error('Server error. Please try again later.');
    } else if (error.response?.status === 0 || error.message.includes('timeout')) {
      toast.error('Request timeout. Render services may be starting up. Please wait a moment and try again.');
    }
    return Promise.reject(error);
  }
);

// Auth API calls
export const apiLogin = (email: string, password: string) => {
  return api.post<APIResponse<{ user: User; token: string }>>('/auth/login', { email, password });
};

export const apiSignup = (
  name: string,
  email: string,
  password: string,
  course?: string,
  college?: string,
  university?: string,
  learningStyle?: string
) => {
  return api.post<APIResponse<{ user: User; token: string }>>('/auth/signup', {
    name, email, password, course, college, university, learningStyle
  });
};

export const apiGetUser = () => {
  return api.get<APIResponse<User>>('/auth/user');
};

export const apiVerifyToken = () => {
  return api.get<APIResponse<User>>('/auth/user');
};

// Gamification API calls
export const apiGetStreakData = () => {
  return api.get<APIResponse<{
    currentStreak: number;
    longestStreak: number;
    totalXP: number;
    badges: Array<{ id: string; name: string; description: string }>;
    lastActivityDate: string | null;
  }>>('/users/streak');
};

export const apiRecordActivity = (activityType: string, xpAmount?: number) => {
  return api.post<APIResponse<{
    xpAwarded: number;
    currentStreak: number;
    totalXP: number;
    newBadges?: Array<{ id: string; name: string; description: string }>;
  }>>('/users/activity', { activityType, xpAmount });
};

// Content API calls
export const apiUploadFile = (formData: FormData) => {
  console.log('Uploading file with FormData to Render');
  return api.post<APIResponse<Note>>('/content/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    timeout: 600000 // 10 minutes for large audio files on Render
  });
};

export const apiTranscribeAudio = (audioFile: File | Blob, language: string = 'en') => {
  const formData = new FormData();
  formData.append('audio', audioFile);
  formData.append('language', language);

  return api.post<APIResponse<{
    transcript: string;
    language: string;
    duration: number | null;
    isMock: boolean;
  }>>('/ai/transcribe', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    },
    timeout: 300000 // 5 minutes for transcription
  });
};

export const apiGetNotes = (params?: { page?: number; limit?: number; search?: string; subject?: string }) => {
  return api.get<APIResponse<Note[]>>('/content/notes', { params });
};

export const apiGetNote = (id: string) => {
  return api.get<APIResponse<Note>>(`/content/notes/${id}`);
};

export const apiUpdateNote = (id: string, data: Partial<Note>) => {
  return api.put<APIResponse<Note>>(`/content/notes/${id}`, data);
};

export const apiDeleteNote = (id: string) => {
  return api.delete<APIResponse<void>>(`/content/notes/${id}`);
};

export const apiProcessNote = (id: string) => {
  return api.post<APIResponse<Note>>(`/content/notes/${id}/process`);
};

// Alias functions for backward compatibility
export const apiFetchNotes = apiGetNotes;

// AI API calls
export const apiEnhanceContent = (prompt: string, userContext?: string) => {
  return api.post<APIResponse<{ result: string }>>('/ai/generate', { prompt, userContext });
};

export const apiGenerateSmartNotes = (noteContent: string, userContext?: any) => {
  return api.post<APIResponse<{ analytical: any; pedagogical: string; combined_view: any }>>('/ai/generate-notes', {
    noteContent,
    userContext
  });
};

export const apiGenerateFlashcards = (noteContent: string, count?: number, difficulty?: string) => {
  return api.post<APIResponse<{ flashcards: Flashcard[] }>>('/study/flashcards/generate', {
    noteContent,
    count,
    difficulty
  });
};

export const apiGenerateQuiz = (noteContent: string, questionCount?: number, difficulty?: string) => {
  return api.post<APIResponse<{ quiz: Quiz }>>('/study/quizzes/generate', {
    noteContent,
    questionCount,
    difficulty
  });
};

export const apiGenerateConceptMap = (noteText: string, userContext?: string) => {
  return api.post<APIResponse<{ root: ConceptMap }>>('/ai/concept-map', { noteText, userContext });
};

export const apiGetFlashcards = (params?: { subject?: string; difficulty?: string; noteId?: string }) => {
  return api.get<APIResponse<Flashcard[]>>('/study/flashcards', { params });
};

// Spaced Repetition API calls
export const apiGetDueFlashcards = () => {
  return api.get<APIResponse<Flashcard[]>>('/study/flashcards/due');
};

export const apiGetFlashcardStats = () => {
  return api.get<APIResponse<{
    totalCards: number;
    dueToday: number;
    reviewedToday: number;
    masteredCards: number;
    learningCards: number;
    newCards: number;
    averageEaseFactor: number;
    totalReviews: number;
    accuracy: number;
  }>>('/study/flashcards/stats');
};

export const apiReviewFlashcard = (cardId: string, quality: number) => {
  return api.post<APIResponse<Flashcard & { nextReview: { date: string; interval: number; text: string } }>>(`/study/flashcards/${cardId}/review`, { quality });
};

export const apiGetQuizzes = (params?: { subject?: string; difficulty?: string; noteId?: string }) => {
  return api.get<APIResponse<Quiz[]>>('/study/quizzes', { params });
};

// Alias functions for backward compatibility
export const apiFetchFlashcards = apiGetFlashcards;
export const apiFetchQuizzes = apiGetQuizzes;

export interface ConceptMapListItem {
  noteId: string;
  title: string;
  subject: string;
  graph: { root: ConceptMap; meta?: { tier?: string } } | null;
  nodeCount: number;
  createdAt: string;
  updatedAt: string;
}

export const apiFetchConceptMaps = () => {
  return api.get<APIResponse<ConceptMapListItem[]>>('/study/concept-maps');
};

export const apiSaveConceptMap = (noteId: string, noteText: string) => {
  return api.post<APIResponse<{ root: ConceptMap; meta?: { tier?: string } }>>('/ai/concept-map', { noteId, noteText });
};

export const apiGetAIStatus = () => {
  return api.get<APIResponse<{
    tier: 'cloud' | 'local' | 'heuristic' | 'unknown';
    cloud: { ok: boolean; error: string | null; providers: { gemini: boolean; openai: boolean } };
    local: { ok: boolean; error: string | null; modelsCached?: string[] };
    heuristic: { ok: boolean };
    checkedAt: string;
  }>>('/ai/status');
};

export const apiExplain = (concept: string, levels?: Array<'eli5' | 'intermediate' | 'expert'>) => {
  return api.post<APIResponse<{
    eli5?: string; intermediate?: string; expert?: string;
    meta?: { tier?: string };
  }>>('/ai/explain', { concept, levels });
};

export const apiGetStudyPlan = () => {
  return api.get<APIResponse<{
    focus: string;
    suggestions: Array<{ icon?: string; action: string; priority?: string; link?: string }>;
    dailyByte: { title: string; content: string; source?: string } | null;
    streak: number;
    dueFlashcards: number;
    upcoming: Array<{ id: string; front: string; subject: string; difficulty: string }>;
  }>>('/users/study-plan');
};

export const apiChangePassword = (currentPassword: string, newPassword: string) => {
  return api.put<APIResponse<{ ok: true }>>('/auth/password', { currentPassword, newPassword });
};

// User API calls
export const apiGetDashboard = () => {
  return api.get<APIResponse<any>>('/users/dashboard');
};

export const apiGetProfile = () => {
  return api.get<APIResponse<User>>('/users/profile');
};

export const apiUpdateProfile = (data: {
  name?: string; course?: string; college?: string; university?: string; learningStyle?: string;
}) => {
  return api.put<APIResponse<User>>('/users/profile', data);
};

export const apiGetHistory = (params?: { page?: number; limit?: number }) => {
  return api.get<APIResponse<HistoryItem[]>>('/users/history', { params });
};

// Alias functions for backward compatibility
export const apiFetchDashboardData = apiGetDashboard;
export const apiFetchProfile = apiGetProfile;
export const apiFetchHistory = apiGetHistory;

// Social API calls
export const apiGetFriends = () => {
  return api.get<APIResponse<Friend[]>>('/social/friends');
};

export const apiSendFriendRequest = (email: string) => {
  return api.post<APIResponse<void>>('/social/friends/request', { email });
};

export const apiGetFriendRequests = () => {
  return api.get<APIResponse<any[]>>('/social/friends/requests');
};

export const apiRespondToFriendRequest = (requestId: string, action: 'accept' | 'decline') => {
  return api.post<APIResponse<void>>(`/social/friends/requests/${requestId}/respond`, { action });
};

export const apiGetClassrooms = () => {
  return api.get<APIResponse<Classroom[]>>('/social/classrooms');
};

export const apiCreateClassroom = (data: { name: string; description?: string; subject?: string; isPrivate?: boolean }) => {
  return api.post<APIResponse<Classroom>>('/social/classrooms', data);
};

export const apiJoinClassroom = (inviteCode: string) => {
  return api.post<APIResponse<Classroom>>('/social/classrooms/join', { inviteCode });
};

// Note Sharing API calls
export const apiShareNote = (noteId: string, shareWith: string[], shareType: 'friends' | 'classroom' = 'friends') => {
  return api.post<APIResponse<void>>('/social/notes/share', { noteId, shareWith, shareType });
};

export const apiGetSharedNotes = () => {
  return api.get<APIResponse<Array<{
    shareId: string;
    note: { id: string; title: string; subject: string; processedContent?: string; createdAt: string };
    sharedBy: { id: string; name: string; email: string };
    sharedAt: string;
    permissions: string[];
  }>>>('/social/notes/shared');
};

// Alias functions for backward compatibility
export const apiFetchFriends = apiGetFriends;
export const apiFetchClassrooms = apiGetClassrooms;

export default api;