import axios, { AxiosProgressEvent } from 'axios';
import { ApiResponse, PaginatedResponse, UploadProgressEvent } from '../types/api';
import { User, LoginCredentials, SignupData } from '../types/auth';
import { StudyNote, Flashcard, Quiz, ConceptMap } from '../types/study';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 300000, // 5 minutes for file processing
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authApi = {
  login: (credentials: LoginCredentials): Promise<ApiResponse<{ user: User; token: string }>> =>
    api.post('/auth/login', credentials),
  
  signup: (data: SignupData): Promise<ApiResponse<{ user: User; token: string }>> =>
    api.post('/auth/signup', data),
  
  verifyToken: (): Promise<ApiResponse<User>> =>
    api.get('/auth/verify'),
  
  refreshToken: (): Promise<ApiResponse<{ token: string }>> =>
    api.post('/auth/refresh'),
};

// Study content endpoints
export const studyApi = {
  // File upload with progress tracking
  uploadFile: (
    file: File,
    onProgress?: (progress: UploadProgressEvent) => void
  ): Promise<ApiResponse<{ processId: string }>> => {
    const formData = new FormData();
    formData.append('file', file);
    
    return api.post('/study/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent: AxiosProgressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentage = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress({
            loaded: progressEvent.loaded,
            total: progressEvent.total,
            percentage,
          });
        }
      },
    });
  },

  // Audio transcription and processing
  processAudio: (
    audioBlob: Blob,
    onProgress?: (progress: UploadProgressEvent) => void
  ): Promise<ApiResponse<{ processId: string }>> => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.webm');
    
    return api.post('/study/process-audio', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent: AxiosProgressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentage = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress({
            loaded: progressEvent.loaded,
            total: progressEvent.total,
            percentage,
          });
        }
      },
    });
  },

  // Get processing status
  getProcessingStatus: (processId: string): Promise<ApiResponse<any>> =>
    api.get(`/study/process-status/${processId}`),

  // Notes management
  getNotes: (params?: { page?: number; limit?: number; search?: string }): Promise<PaginatedResponse<StudyNote>> =>
    api.get('/study/notes', { params }),
  
  getNote: (id: string): Promise<ApiResponse<StudyNote>> =>
    api.get(`/study/notes/${id}`),
  
  updateNote: (id: string, data: Partial<StudyNote>): Promise<ApiResponse<StudyNote>> =>
    api.put(`/study/notes/${id}`, data),
  
  deleteNote: (id: string): Promise<ApiResponse<void>> =>
    api.delete(`/study/notes/${id}`),

  // Generate study materials
  generateFlashcards: (noteId: string): Promise<ApiResponse<Flashcard[]>> =>
    api.post(`/study/notes/${noteId}/flashcards`),
  
  generateQuiz: (noteId: string, questionCount?: number): Promise<ApiResponse<Quiz>> =>
    api.post(`/study/notes/${noteId}/quiz`, { questionCount }),
  
  generateConceptMap: (noteId: string): Promise<ApiResponse<ConceptMap>> =>
    api.post(`/study/notes/${noteId}/concept-map`),

  // Study materials
  getFlashcards: (noteId?: string): Promise<ApiResponse<Flashcard[]>> =>
    api.get('/study/flashcards', { params: { noteId } }),
  
  updateFlashcard: (id: string, data: Partial<Flashcard>): Promise<ApiResponse<Flashcard>> =>
    api.put(`/study/flashcards/${id}`, data),
  
  getQuizzes: (): Promise<ApiResponse<Quiz[]>> =>
    api.get('/study/quizzes'),
  
  submitQuizAttempt: (quizId: string, answers: Record<string, string>): Promise<ApiResponse<any>> =>
    api.post(`/study/quizzes/${quizId}/attempt`, { answers }),

  // Sharing and collaboration
  shareNote: (noteId: string, userIds: string[]): Promise<ApiResponse<void>> =>
    api.post(`/study/notes/${noteId}/share`, { userIds }),
  
  getSharedNotes: (): Promise<ApiResponse<StudyNote[]>> =>
    api.get('/study/shared-notes'),
};

// User and social endpoints
export const userApi = {
  getProfile: (): Promise<ApiResponse<User>> =>
    api.get('/user/profile'),
  
  updateProfile: (data: Partial<User>): Promise<ApiResponse<User>> =>
    api.put('/user/profile', data),
  
  getDashboard: (): Promise<ApiResponse<any>> =>
    api.get('/user/dashboard'),
  
  getHistory: (params?: { page?: number; limit?: number }): Promise<PaginatedResponse<any>> =>
    api.get('/user/history', { params }),

  // Friends and social
  searchUsers: (query: string): Promise<ApiResponse<User[]>> =>
    api.get('/user/search', { params: { q: query } }),
  
  sendFriendRequest: (userId: string): Promise<ApiResponse<void>> =>
    api.post('/user/friend-request', { userId }),
  
  acceptFriendRequest: (requestId: string): Promise<ApiResponse<void>> =>
    api.post('/user/friend-request/accept', { requestId }),
  
  getFriends: (): Promise<ApiResponse<User[]>> =>
    api.get('/user/friends'),
};

export default api;