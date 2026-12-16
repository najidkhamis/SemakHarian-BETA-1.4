import { BellRing, X } from 'lucide-react';
import { DailyTask } from '../types';
import { getReminderTimeLabel } from '../utils/time';

interface ReminderBannerProps {
  tasks: DailyTask[];
  showChildName?: boolean;
  onDismiss: (taskId: string) => void;
  onActionTask?: (taskId: string) => void;
  actionLabel?: string;
}

export function ReminderBanner({
  tasks,
  showChildName = false,
  onDismiss,
  onActionTask,
  actionLabel = 'Buat Sekarang!',
}: ReminderBannerProps) {
  if (tasks.length === 0) return null;

  return (
    <section aria-label="Peringatan Aktiviti" className="mb-5 flex flex-col gap-2.5">
      {tasks.map((task) => {
        const reminderTime = getReminderTimeLabel(
          task.scheduledTime,
          task.reminderOffsetMinutes
        );
        return (
          <div
            key={task.id}
            role="status"
            aria-live="polite"
            className="bg-primary-fixed/55 border border-primary/25 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
                <BellRing className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-primary">
                  {showChildName ? `${task.childName} · ` : ''}
                  Peringatan Aktiviti · {reminderTime}
                </p>
                <p className="text-sm font-semibold text-on-surface leading-snug mt-0.5">
                  {task.title}
                </p>
                <p className="text-xs text-on-surface-variant tabular-nums mt-0.5">
                  Dijadualkan pada {task.scheduledTime}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              {onActionTask && (
                <button
                  type="button"
                  onClick={() => onActionTask(task.id)}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container active:scale-95 transition-all whitespace-nowrap"
                >
                  {actionLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => onDismiss(task.id)}
                aria-label={`Tutup peringatan ${task.title}`}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-lowest/70 transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
