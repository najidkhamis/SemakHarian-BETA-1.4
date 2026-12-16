export type UserRole = 'child' | 'parent';

export type ScreenView =
  | 'mode-select'
  | 'child-checklist'
  | 'parent-monitor'
  | 'parent-detail';

export type ReminderOffsetMinutes = 0 | 10 | 15 | 30;

export interface FamilyProfile {
  id: string;
  name: string;
  role: UserRole;
}

export interface DailyTask {
  id: string;
  childId: string;
  childName: string;
  title: string;
  scheduledTime: string;
  completed: boolean;
  completedAt?: string;
  completedByName?: string;
  note?: string;
  photoUrl?: string;
  defaultPhotoUrl: string;
  defaultNotePlaceholder: string;
  acknowledgedByParent: boolean;
  acknowledgedByName?: string;
  parentReply?: string;
  reminderEnabled: boolean;
  reminderOffsetMinutes: ReminderOffsetMinutes;
}

export interface PhotoPreset {
  id: string;
  label: string;
  url: string;
}

export interface ActivityPreset {
  id: string;
  title: string;
  defaultTime: string;
  defaultPhotoUrl: string;
  defaultNotePlaceholder: string;
}
