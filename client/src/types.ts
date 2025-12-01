// client/src/types.ts

// User Roles
export const USER_ROLES = {
  ADMIN: "admin",
  COORDINATOR: "coordinator",
  TEACHER: "teacher",
  STUDENT: "student",
} as const;

export type UserRole = typeof USER_ROLES[keyof typeof USER_ROLES];

// Assessment Criteria
export const ASSESSMENT_CRITERIA = {
  ATTENDANCE: "attendance",
  PARTICIPATION: "participation",
  RESPONSIBILITY: "responsibility",
  SOCIABILITY: "sociability",
} as const;

export type AssessmentCriterion = typeof ASSESSMENT_CRITERIA[keyof typeof ASSESSMENT_CRITERIA];

// Question Types
export const QUESTION_TYPES = {
  MULTIPLE_CHOICE: "multiple_choice",
  ESSAY: "essay",
} as const;

export type QuestionType = typeof QUESTION_TYPES[keyof typeof QUESTION_TYPES];

// Difficulty Levels
export const DIFFICULTY_LEVELS = {
  EASY: "easy",
  MEDIUM: "medium",
  HARD: "hard",
} as const;

export type DifficultyLevel = typeof DIFFICULTY_LEVELS[keyof typeof DIFFICULTY_LEVELS];

// --- INTERFACES ATUALIZADAS ---

export interface User {
  id: string;
  name: string;
  email: string;
  role: string; // Simplificado para string para bater com o banco
  avatar?: string;
  createdAt: Date | string;
}

export interface Class {
  id: string;
  name: string;
  grade: string;
  year: number;
  teacherId: string;
  studentIds?: string[]; // Opcional agora pois vem do banco via relação
  createdAt: Date | string;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  classId: string;
  photo?: string | null;
  nickname?: string | null;
  photoConsent: boolean;
  createdAt: Date | string;
}

// ATUALIZADO: Estrutura plana para bater com o Prisma/Banco de Dados
export interface CarometerAssessment {
  id: string;
  carometerId: string;
  studentId: string;
  attendance: number;      // Agora direto na raiz
  participation: number;   // Agora direto na raiz
  responsibility: number;  // Agora direto na raiz
  sociability: number;     // Agora direto na raiz
  comments?: string | null;
  status: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface Carometer {
  id: string;
  classId: string;
  date: Date | string;
  createdById?: string;
  assessments: CarometerAssessment[];
  createdAt: Date | string;
}

export interface Question {
  id: string;
  type: string;
  content: string;
  options?: any; // JSON do banco
  correctAnswer?: string;
  tags: string[];
  difficulty: string;
  subject: string;
  createdById?: string;
  createdAt: Date | string;
  updatedAt?: Date | string;
}

export interface Exam {
  id: string;
  title: string;
  description?: string | null;
  classId: string;
  createdById: string;
  questions: any[]; // Simplificado para receber do include
  timeLimit?: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  startDate: Date | string;
  endDate: Date | string;
  createdAt: Date | string;
}

export interface ExamSubmission {
  id: string;
  examId: string;
  studentId: string;
  answers: any;
  score?: number;
  status: string;
  startedAt: Date | string;
  submittedAt?: Date | string;
  gradedAt?: Date | string;
}

export interface PerformanceReport {
  studentId: string;
  studentName?: string;
  className?: string;
  period: {
    start: Date | string;
    end: Date | string;
  };
  averageScore: number;
  // Carometro agora é um objeto simples com as médias
  carometer: {
    attendance: number;
    participation: number;
    responsibility: number;
    sociability: number;
  };
  exams: {
    examId: string;
    score: number;
    date: Date | string;
  }[];
  attendance: number;
  trend: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  resource: string;
  resourceId: string;
  details?: string;
  timestamp: Date | string;
  ipAddress?: string;
}

export interface DashboardStats {
  totalStudents: number;
  totalClasses: number;
  totalExams: number;
  averageScore: number;
  recentActivity: AuditLog[];
  alerts: {
    type: "warning" | "info" | "danger";
    message: string;
    studentId?: string;
  }[];
}