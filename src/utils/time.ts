import { DailyTask, ReminderOffsetMinutes } from '../types';

export function parseMalayTimeToMinutes(timeStr: string): number {
  const normalized = timeStr.trim().toLowerCase();
  const match = normalized.match(/(\d{1,2})(?:[:.](\d{2}))?/);
  if (!match) {
    return Number.MAX_SAFE_INTEGER;
  }

  let hours = parseInt(match[1], 10);
  const minutes = match[2] ? parseInt(match[2], 10) : 0;

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return Number.MAX_SAFE_INTEGER;
  }

  const isMorning = /\b(pagi|am)\b/.test(normalized);
  const isNoon = /\b(tengah\s*hari|tengahari)\b/.test(normalized);
  const isAfternoonOrNight = /\b(petang|malam|pm)\b/.test(normalized);

  if (isMorning) {
    if (hours === 12) hours = 0;
  } else if (isNoon) {
    if (hours < 12) hours += 12;
  } else if (isAfternoonOrNight) {
    if (normalized.includes('malam') && hours === 12) {
      hours = 24;
    } else if (hours < 12) {
      hours += 12;
    }
  }

  return hours * 60 + minutes;
}

export function formatMinutesToMalayTime(totalMinutes: number): string {
  const wrapped = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
  const hours24 = Math.floor(wrapped / 60);
  const minutes = wrapped % 60;
  const displayHour = hours24 % 12 || 12;
  const paddedMin = minutes.toString().padStart(2, '0');

  let period = 'pagi';
  if (hours24 === 12) {
    period = 'tengah hari';
  } else if (hours24 > 12 && hours24 < 19) {
    period = 'petang';
  } else if (hours24 >= 19 || hours24 < 5) {
    period = 'malam';
  }

  return `${displayHour}:${paddedMin} ${period}`;
}

export function getReminderTriggerMinutes(
  scheduledTime: string,
  offsetMinutes: ReminderOffsetMinutes
): number | null {
  const scheduled = parseMalayTimeToMinutes(scheduledTime);
  if (scheduled === Number.MAX_SAFE_INTEGER) return null;
  return scheduled - offsetMinutes;
}

export function getReminderTimeLabel(
  scheduledTime: string,
  offsetMinutes: ReminderOffsetMinutes
): string {
  const triggerMinutes = getReminderTriggerMinutes(scheduledTime, offsetMinutes);
  if (triggerMinutes === null) return scheduledTime;
  return formatMinutesToMalayTime(triggerMinutes);
}

export function isTaskReminderDue(task: DailyTask, now: Date): boolean {
  if ((task.completed && task.acknowledgedByParent) || !task.reminderEnabled) {
    return false;
  }
  const triggerMinutes = getReminderTriggerMinutes(
    task.scheduledTime,
    task.reminderOffsetMinutes ?? 10
  );
  if (triggerMinutes === null) return false;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return nowMinutes >= triggerMinutes;
}

export function sortTasksByScheduledTime(tasks: DailyTask[]): DailyTask[] {
  return [...tasks].sort(
    (a, b) =>
      parseMalayTimeToMinutes(a.scheduledTime) -
      parseMalayTimeToMinutes(b.scheduledTime)
  );
}
