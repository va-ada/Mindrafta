export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UploadProgressEvent {
  loaded: number;
  total: number;
  percentage: number;
}

export interface ProcessingStatus {
  stage: 'uploading' | 'extracting' | 'generating' | 'synthesizing' | 'complete' | 'error';
  progress: number;
  message: string;
  estimatedTime?: number;
}