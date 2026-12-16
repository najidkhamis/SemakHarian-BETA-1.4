import { BellRing, CheckCircle2, Clock } from 'lucide-react';
import { DailyTask, UserRole } from '../types';
import { getReminderTimeLabel } from '../utils/time';

interface ReminderBannerProps {
  mode: UserRole;
  tasks: DailyTask[];
  showChildName?: boolean;
  onActionTask?: (taskId: string) => void;
  onApproveTask?: (taskId: string) => void;
  onOpenDetail?: (taskId: string) => void;
  actionLabel?: string;
}

export function ReminderBanner({
  mode,
  tasks,
  showChildName = false,
  onActionTask,
  onApproveTask,
  onOpenDetail,
  actionLabel = 'Buat Sekarang!',
}: ReminderBannerProps) {
  if (tasks.length === 0) return null;

  return (
    <section
      aria-label="Penggera Peringatan Aktiviti"
      className="mb-5 flex flex-col gap-2.5"
    >
      {tasks.map((task) => {
        const reminderTime = getReminderTimeLabel(
          task.scheduledTime,
          task.reminderOffsetMinutes
        );
        const awaitingParentApprove =
          task.completed && !task.acknowledgedByParent;

        return (
          <div
            key={task.id}
            role="alert"
            aria-live="assertive"
            className={`rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border ${
              awaitingParentApprove
                ? 'bg-tertiary-fixed/55 border-tertiary/35'
                : 'bg-primary-fixed/55 border-primary/30'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 animate-pulse ${
                  awaitingParentApprove
                    ? 'bg-tertiary text-on-tertiary'
                    : 'bg-primary text-on-primary'
                }`}
              >
                <BellRing className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p
                  className={`text-xs font-semibold ${
                    awaitingParentApprove ? 'text-tertiary' : 'text-primary'
                  }`}
                >
                  {showChildName ? `${task.childName} · ` : ''}
                  Penggera Peringatan · {reminderTime}
                </p>
                <p className="text-sm font-semibold text-on-surface leading-snug mt-0.5">
                  {task.title}
                </p>
                <p className="text-xs text-on-surface-variant tabular-nums mt-0.5">
                  {awaitingParentApprove
                    ? `Anak telah selesai (${task.completedAt || task.scheduledTime}) · Penggera aktif sehingga ibu/bapa tekan Approve.`
                    : `Dijadualkan ${task.scheduledTime} · Penggera aktif sehingga anak selesai & ibu/bapa Approve.`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center">
              {mode === 'child' && !task.completed && onActionTask && (
                <button
                  type="button"
                  onClick={() => onActionTask(task.id)}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container active:scale-95 transition-all whitespace-nowrap"
                >
                  {actionLabel}
                </button>
              )}

              {mode === 'child' && awaitingParentApprove && (
                <span className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-tertiary/30 text-tertiary text-xs font-semibold whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Menunggu Approve Ibu/Bapa</span>
                </span>
              )}

              {mode === 'parent' && !task.completed && (
                <span className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-lowest border border-outline-variant text-on-surface-variant text-xs font-semibold whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Menunggu Anak Selesai</span>
                </span>
              )}

              {mode === 'parent' && awaitingParentApprove && (
                <>
                  {onOpenDetail && (
                    <button
                      type="button"
                      onClick={() => onOpenDetail(task.id)}
                      className="min-h-[40px] px-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container-low transition-colors whitespace-nowrap"
                    >
                      Lihat Penuh
                    </button>
                  )}
                  {onApproveTask && (
                    <button
                      type="button"
                      onClick={() => onApproveTask(task.id)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-secondary text-on-secondary text-xs font-semibold hover:brightness-95 active:scale-95 transition-all whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Approve</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
