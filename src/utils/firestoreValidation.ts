import blueprint from '../../firebase-blueprint.json';
import { ReminderOffsetMinutes } from '../types';

const userProps = blueprint.entities.UserAccount.properties;
const profileProps = blueprint.entities.FamilyProfile.properties;
const taskProps = blueprint.entities.DailyTask.properties;

export const ID_PATTERN = new RegExp(userProps.uid.pattern);
export const MAX_ID_LENGTH = userProps.uid.maxLength;
export const MAX_DISPLAY_NAME_LENGTH = userProps.displayName.maxLength;
export const MAX_EMAIL_LENGTH = userProps.email.maxLength;
export const MAX_PARENT_PASSCODE_HASH_LENGTH =
  userProps.parentPasscodeHash.maxLength;
export const MAX_PROFILE_NAME_LENGTH = profileProps.name.maxLength;
export const MAX_TASK_TITLE_LENGTH = taskProps.title.maxLength;
export const MAX_SCHEDULED_TIME_LENGTH = taskProps.scheduledTime.maxLength;
export const MAX_NOTE_LENGTH = taskProps.note.maxLength;
export const MAX_PHOTO_URL_LENGTH = taskProps.defaultPhotoUrl.maxLength;
export const MAX_NOTE_PLACEHOLDER_LENGTH =
  taskProps.defaultNotePlaceholder.maxLength;
export const MAX_REPLY_LENGTH = taskProps.parentReply.maxLength;
export const ALLOWED_REMINDER_OFFSETS =
  taskProps.reminderOffsetMinutes.enum as ReminderOffsetMinutes[];

export function sanitizeString(
  value: string,
  maxLength: number,
  fallback = ''
): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLength);
}

export function isValidFirestoreId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= MAX_ID_LENGTH &&
    ID_PATTERN.test(id)
  );
}

export function sanitizeReminderOffset(
  offset: ReminderOffsetMinutes
): ReminderOffsetMinutes {
  return ALLOWED_REMINDER_OFFSETS.includes(offset) ? offset : 10;
}
