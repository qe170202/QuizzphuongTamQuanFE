export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'employee';
  avatar?: string;
  department?: string;
  employeeCode?: string;
}

export interface Department {
  id: number;
  departmentCode: string;
  departmentName: string;
  isActive?: boolean;
  employeeCount?: number;
  subDepartments?: Department[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Employee {
  id: number;
  employeeCode: string;
  fullName: string;
  departmentId: number;
  departmentName?: string;
  email?: string;
  phoneNumber?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Exam {
  id: string;
  code: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'published' | 'drafting' | 'ended' | 'pending';
  passingScore: number;
  totalQuestions: number;
  attempts?: number;
  totalAttempts?: number;
}

export interface Question {
  id: string;
  text: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
}

export interface AssessmentResult {
  score: number;
  total: number;
  passed: boolean;
  skills: {
    name: string;
    percentage: number;
  }[];
}
