import { BellRing, Check, MessageSquareHeart } from 'lucide-react';
import { TopBar } from './TopBar';
import { ActivityImage } from './ActivityImage';
import { ReminderBanner } from './ReminderBanner';
import { DailyTask, FamilyProfile } from '../types';
import { getReminderTimeLabel } from '../utils/time';
import { NotificationStatus } from '../App';

interface ChildChecklistScreenProps {
  activeChild: FamilyProfile;
  childrenList: FamilyProfile[];
  onSwitchChild: (childId: string) => void;
  tasks: DailyTask[];
  dueReminderTasks: DailyTask[];
  notificationStatus: NotificationStatus;
  onRequestNotifications: () => void;
  onBackToModeSelect: () => void;
  onCompleteTask: (taskId: string) => void;
}

export function ChildChecklistScreen({
  activeChild,
  childrenList,
  onSwitchChild,
  tasks,
  dueReminderTasks,
  notificationStatus,
  onRequestNotifications,
  onBackToModeSelect,
  onCompleteTask,
}: ChildChecklistScreenProps) {

  const totalCount = tasks.length;
  const completedCount = tasks.filter((t) => t.completed).length;
  const activeReminderCount = tasks.filter(
    (t) => !(t.completed && t.acknowledgedByParent) && t.reminderEnabled
  ).length;
  const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
  const nextPendingId = tasks.find((t) => !t.completed)?.id;

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <TopBar
        title="SemakHarian"
        showBack
        onBack={onBackToModeSelect}
        rightLabel="Tukar Mod"
        onRightAction={onBackToModeSelect}
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-5 pt-5 pb-10">
        {childrenList.length > 1 && (
          <div
            role="tablist"
            aria-label="Pilih profil anak"
            className="flex flex-wrap items-center gap-1.5 mb-4"
          >
            {childrenList.map((child) => {
              const selected = child.id === activeChild.id;
              return (
                <button
                  key={child.id}
                  role="tab"
                  aria-selected={selected}
                  type="button"
                  onClick={() => onSwitchChild(child.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container-low'
                  }`}
                >
                  {child.name}
                </button>
              );
            })}
          </div>
        )}

        <section className="mb-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3 mb-2">
            <h1 className="font-display text-[28px] leading-[36px] tracking-[-0.02em] font-bold text-on-surface">
              Hai {activeChild.name}
            </h1>
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-on-surface-variant tabular-nums shrink-0">
                {completedCount} daripada {totalCount} selesai
              </span>
              {notificationStatus === 'default' && (
                <button
                  type="button"
                  onClick={onRequestNotifications}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-fixed text-on-primary-fixed text-xs font-semibold hover:brightness-95 transition-all whitespace-nowrap"
                >
                  <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Aktifkan Notifikasi</span>
                </button>
              )}
              {notificationStatus === 'granted' && (
                <span className="text-xs font-medium text-secondary whitespace-nowrap">
                  Notifikasi aktif ({activeReminderCount})
                </span>
              )}
            </div>
          </div>

          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={totalCount}
            aria-valuenow={completedCount}
            aria-label="Kemajuan senarai semak harian"
            className="w-full h-2.5 bg-surface-container-high rounded-full overflow-hidden"
          >
            <div
              className="h-full bg-primary rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {totalCount > 0 && completedCount === totalCount && (
            <p className="text-sm font-medium text-secondary mt-3">
              Syabas {activeChild.name}! Semua aktiviti hari ini telah selesai.
            </p>
          )}
          <p className="text-xs text-on-surface-variant mt-2">
            Senarai aktiviti ditetapkan oleh ibu bapa. Tekan butang Buat Sekarang! apabila aktiviti siap.
          </p>
        </section>

        <ReminderBanner
          mode="child"
          tasks={dueReminderTasks}
          onActionTask={onCompleteTask}
          actionLabel="Buat Sekarang!"
        />

        {tasks.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 text-center">
            <p className="text-sm font-medium text-on-surface">
              Belum ada aktiviti untuk {activeChild.name} hari ini.
            </p>
            <p className="text-xs text-on-surface-variant mt-1">
              Minta ibu bapa menambah tugasan harian dalam Mod Ibu Bapa.
            </p>
          </div>
        ) : (
          <section
            aria-label="Senarai Semak Harian"
            className="grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            {tasks.map((task) => {
              const isNext = task.id === nextPendingId;
              const reminderLabel = getReminderTimeLabel(
                task.scheduledTime,
                task.reminderOffsetMinutes
              );

              return (
                <article
                  key={task.id}
                  className={`bg-surface-container-lowest border rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors ${
                    isNext ? 'border-primary/60' : 'border-outline-variant'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {task.completed && (
                        <ActivityImage
                          src={task.photoUrl || task.defaultPhotoUrl}
                          alt={task.title}
                          className="w-12 h-12 rounded-lg object-cover shrink-0 border border-outline-variant/80"
                        />
                      )}
                      <div className="flex flex-col gap-0.5 min-w-0">
                        {isNext && (
                          <span className="text-[11px] font-semibold text-primary">
                            Seterusnya
                          </span>
                        )}
                        <h2 className="text-base font-medium text-on-surface leading-snug">
                          {task.title}
                        </h2>
                        <p className="text-sm text-on-surface-variant tabular-nums">
                          {task.completed && task.completedAt
                            ? `Selesai ${task.completedAt} · ${
                                task.completedByName || task.childName
                              }`
                            : task.scheduledTime}
                          {!task.completed && (
                            <span className="text-xs text-on-surface-variant">
                              {' '}
                              ·{' '}
                              {task.reminderEnabled
                                ? `Peringatan ${reminderLabel}`
                                : 'Peringatan dimatikan'}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {task.completed ? (
                        <span className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary-container text-on-secondary-container text-xs font-semibold whitespace-nowrap">
                          <span>Selesai</span>
                          <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onCompleteTask(task.id)}
                          className="min-h-[48px] px-4 py-2.5 rounded-xl bg-primary text-on-primary font-semibold text-sm hover:bg-primary-container active:scale-95 transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          Buat Sekarang!
                        </button>
                      )}
                    </div>
                  </div>

                  {task.completed && (
                    <div className="pt-2.5 border-t border-outline-variant/50 flex items-start gap-2 text-xs text-on-surface-variant">
                      <MessageSquareHeart
                        className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                          task.acknowledgedByParent
                            ? 'text-secondary'
                            : 'text-tertiary'
                        }`}
                        aria-hidden="true"
                      />
                      {task.parentReply ? (
                        <p className="leading-snug text-on-surface">
                          <span className="font-medium text-secondary">
                            {task.acknowledgedByName || 'Ibu Bapa'}:
                          </span>{' '}
                          "{task.parentReply}"
                        </p>
                      ) : task.acknowledgedByParent ? (
                        <span>
                          Approved oleh {task.acknowledgedByName || 'ibu bapa'}
                        </span>
                      ) : (
                        <span className="text-tertiary font-medium">
                          Menunggu Approve daripada ibu/bapa
                        </span>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}
