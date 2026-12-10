export type Role = 'parent' | 'child';

export const SUBJECTS = [
  '국어',
  '수학',
  '영어',
  '과학',
  '사회',
  '독서',
  '예체능',
  '기타',
] as const;

export type Subject = (typeof SUBJECTS)[number];

export type Mood = 'great' | 'good' | 'okay' | 'tired';

export type Stamp = 'none' | 'star' | 'heart' | 'clap' | 'trophy';

export const LIMITS = {
  DISPLAY_NAME_MAX: 50,
  FAMILY_NAME_MAX: 60,
  PARENT_NAME_MAX: 40,
  CHILD_NAME_MAX: 40,
  TASK_TITLE_MAX: 120,
  MEMO_MAX: 200,
  POMODORO_LABEL_MAX: 80,
  NOTE_MAX: 500,
  DAILY_GOAL_MIN: 10,
  DAILY_GOAL_MAX: 720,
  TASK_MIN_MINUTES: 5,
  TASK_MAX_MINUTES: 360,
  LOG_MIN_MINUTES: 1,
  LOG_MAX_MINUTES: 600,
  POMO_MIN_MINUTES: 1,
  POMO_MAX_MINUTES: 180,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  familyId: string;
  role: Role;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Family {
  id: string;
  name: string;
  ownerId: string;
  inviteCode: string;
  parentName: string;
  childName: string;
  dailyGoalMinutes: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FamilyMember {
  uid: string;
  familyId: string;
  displayName: string;
  role: Role;
  inviteCode: string;
  joinedAt?: unknown;
  updatedAt?: unknown;
}

export interface StudyTask {
  id: string;
  familyId: string;
  dateKey: string;
  title: string;
  subject: Subject;
  targetMinutes: number;
  completed: boolean;
  assignedBy: Role;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudyLog {
  id: string;
  familyId: string;
  dateKey: string;
  subject: Subject;
  minutes: number;
  memo: string;
  recordedByRole: Role;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PomodoroLog {
  id: string;
  familyId: string;
  dateKey: string;
  label: string;
  focusMinutes: number;
  authorId: string;
  createdAt?: unknown;
}

export interface DayNote {
  dateKey: string;
  familyId: string;
  childMood: Mood;
  childReflection: string;
  parentPraise: string;
  stamp: Stamp;
  updatedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type NavSection = 'today' | 'pomodoro' | 'weekly' | 'settings';
