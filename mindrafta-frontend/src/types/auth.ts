export interface User {
  id: string;
  name: string;
  email: string;
  course: string;
  yearOfStudy: string;
  university?: string;
  profilePicture?: string;
  createdAt: string;
  lastLogin: string;
  friends: string[];
  classrooms: string[];
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => Promise<void>;
  loading: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupData {
  name: string;
  email: string;
  password: string;
  course: string;
  yearOfStudy: string;
  university?: string;
}