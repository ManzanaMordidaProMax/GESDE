export enum Role {
  ADMIN = 'ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN', // Can manage groups
  USER = 'USER'
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: Role;
  groupId: string;
}

export interface Group {
  id: string;
  name: string;
  description: string;
}

export interface TaskType {
  id: string;
  name: string;
  defaultDurationDays: number; // Auto assignment logic
  groupId: string;
}

export enum TaskStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED'
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assigneeId: string;
  typeId: string;
  groupId: string;
  status: TaskStatus;
  createdAt: string; // ISO Date
  deadline: string; // ISO Date
  completedAt?: string;
}

// Helper to determine visual urgency
export enum UrgencyLevel {
  GREEN = 'GREEN',   // Plenty of time
  YELLOW = 'YELLOW', // Warning (< 2 days)
  RED = 'RED'        // Overdue or < 4 hours
}