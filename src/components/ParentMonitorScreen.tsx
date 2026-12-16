import { useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Check,
  CheckCircle2,
  KeyRound,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { TopBar } from './TopBar';
import { ActivityImage } from './ActivityImage';
import { ReminderBanner } from './ReminderBanner';
import { DailyTask, FamilyProfile, ReminderOffsetMinutes } from '../types';
import {
  ACTIVITY_PRESETS,
  MAX_TASKS_PER_CHILD,
  REMINDER_OFFSET_OPTIONS,
} from '../data/initialTasks';
import { getReminderTimeLabel } from '../utils/time';
import {
  MAX_SCHEDULED_TIME_LENGTH,
  MAX_TASK_TITLE_LENGTH,
} from '../utils/firestoreValidation';
import {
  MAX_PARENT_PASSWORD_LENGTH,
  MIN_PARENT_PASSWORD_LENGTH,
} from '../utils/passcode';
import { NotificationStatus } from '../App';

interface ParentMonitorScreenProps {
  activeParent: FamilyProfile;
  parentsList: FamilyProfile[];
  onSwitchParent: (parentId: string) => void;
  childrenList: FamilyProfile[];
  tasks: DailyTask[];
  dueReminderTasks: DailyTask[];
  notificationStatus: NotificationStatus;
  onRequestNotifications: () => void;
  onApproveTask: (taskId: string) => void;
  onPreviewReminder: (taskId: string) => void;
  onUpdateReminder: (
    taskId: string,
    reminderEnabled: boolean,
    reminderOffsetMinutes: ReminderOffsetMinutes
  ) => void;
  onBackToModeSelect: () => void;
  onOpenDetail: (taskId: string) => void;
  onAddTask: (
    title: string,
    scheduledTime: string,
    reminderEnabled: boolean,
    reminderOffsetMinutes: ReminderOffsetMinutes,
    targetChildId: string,
    defaultPhotoUrl?: string,
    defaultNotePlaceholder?: string
  ) => void;
  onUpdateTask: (
    taskId: string,
    title: string,
    scheduledTime: string,
    reminderEnabled: boolean,
    reminderOffsetMinutes: ReminderOffsetMinutes
  ) => void;
  onDeleteTask: (taskId: string) => void;
  onChangeParentPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<boolean>;
}

type FilterOption = 'all' | 'completed' | 'pending';

const QUICK_TIMES = [
  '8:00 pagi',
  '2:00 petang',
  '4:30 petang',
  '8:00 malam',
];

export function ParentMonitorScreen({
  activeParent,
  parentsList,
  onSwitchParent,
  childrenList,
  tasks,
  dueReminderTasks,
  notificationStatus,
  onRequestNotifications,
  onApproveTask,
  onPreviewReminder,
  onUpdateReminder,
  onBackToModeSelect,
  onOpenDetail,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onChangeParentPassword,
}: ParentMonitorScreenProps) {
  const [filter, setFilter] = useState<FilterOption>('all');
  const [childFilter, setChildFilter] = useState<string>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newParentPassword, setNewParentPassword] = useState('');
  const [confirmParentPassword, setConfirmParentPassword] = useState('');
  const [passwordStatusMsg, setPasswordStatusMsg] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('4:30 petang');
  const [newPhotoUrl, setNewPhotoUrl] = useState<string | undefined>(undefined);
  const [newNotePlaceholder, setNewNotePlaceholder] = useState<
    string | undefined
  >(undefined);
  const [newTargetChildId, setNewTargetChildId] = useState<string>('all');
  const [newReminderEnabled, setNewReminderEnabled] = useState(true);
  const [newReminderOffset, setNewReminderOffset] =
    useState<ReminderOffsetMinutes>(10);

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editReminderEnabled, setEditReminderEnabled] = useState(true);
  const [editReminderOffset, setEditReminderOffset] =
    useState<ReminderOffsetMinutes>(10);

  const scopedTasks =
    childFilter === 'all'
      ? tasks
      : tasks.filter((t) => t.childId === childFilter);

  const completedTasks = scopedTasks.filter((t) => t.completed);
  const pendingTasks = scopedTasks.filter((t) => !t.completed);
  const activeReminderTasks = scopedTasks.filter(
    (t) => !(t.completed && t.acknowledgedByParent) && t.reminderEnabled
  );
  const acknowledgedCount = completedTasks.filter(
    (t) => t.acknowledgedByParent
  ).length;

  const orderedTasks = [...[...completedTasks].reverse(), ...pendingTasks];

  const visibleTasks = orderedTasks.filter((task) => {
    if (filter === 'completed') return task.completed;
    if (filter === 'pending') return !task.completed;
    return true;
  });

  const completionPercent =
    scopedTasks.length > 0
      ? Math.round((completedTasks.length / scopedTasks.length) * 100)
      : 0;

  const effectiveTargetChildId =
    childrenList.length === 1 ? childrenList[0].id : newTargetChildId;

  const targetChildrenForNew =
    effectiveTargetChildId === 'all'
      ? childrenList
      : childrenList.filter((c) => c.id === effectiveTargetChildId);

  const hasAvailableSlot = targetChildrenForNew.some(
    (child) =>
      tasks.filter((t) => t.childId === child.id).length < MAX_TASKS_PER_CHILD
  );

  const singleTargetChildTaskCount =
    effectiveTargetChildId !== 'all'
      ? tasks.filter((t) => t.childId === effectiveTargetChildId).length
      : null;

  const existingTitlesForTarget = new Set(
    tasks
      .filter((t) =>
        effectiveTargetChildId === 'all'
          ? true
          : t.childId === effectiveTargetChildId
      )
      .map((t) => t.title.trim().toLowerCase())
  );

  function handleSelectActivityPreset(presetId: string) {
    const preset = ACTIVITY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setNewTitle(preset.title);
    setNewTime(preset.defaultTime);
    setNewPhotoUrl(preset.defaultPhotoUrl);
    setNewNotePlaceholder(preset.defaultNotePlaceholder);
  }

  function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!hasAvailableSlot) return;
    const cleanTitle = newTitle.trim();
    const cleanTime = newTime.trim() || '5:00 petang';
    if (!cleanTitle) return;
    onAddTask(
      cleanTitle,
      cleanTime,
      newReminderEnabled,
      newReminderOffset,
      effectiveTargetChildId,
      newPhotoUrl,
      newNotePlaceholder
    );
    setSelectedPresetId(null);
    setNewTitle('');
    setNewTime('4:30 petang');
    setNewPhotoUrl(undefined);
    setNewNotePlaceholder(undefined);
    setNewReminderEnabled(true);
    setNewReminderOffset(10);
    setShowAddForm(false);
  }

  function startEditing(task: DailyTask) {
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditTime(task.scheduledTime);
    setEditReminderEnabled(task.reminderEnabled);
    setEditReminderOffset(task.reminderOffsetMinutes);
  }

  function handleSaveEdit(e: React.FormEvent, taskId: string) {
    e.preventDefault();
    const cleanTitle = editTitle.trim();
    const cleanTime = editTime.trim();
    if (!cleanTitle || !cleanTime) return;
    onUpdateTask(
      taskId,
      cleanTitle,
      cleanTime,
      editReminderEnabled,
      editReminderOffset
    );
    setEditingTaskId(null);
  }

  async function handleSubmitPasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setPasswordStatusMsg(null);
    if (newParentPassword.length < MIN_PARENT_PASSWORD_LENGTH) {
      setPasswordStatusMsg({
        type: 'error',
        text: `Kata laluan baharu mestilah sekurang-kurangnya ${MIN_PARENT_PASSWORD_LENGTH} aksara.`,
      });
      return;
    }
    if (newParentPassword !== confirmParentPassword) {
      setPasswordStatusMsg({
        type: 'error',
        text: 'Pengesahan kata laluan baharu tidak sepadan.',
      });
      return;
    }
    setSavingPassword(true);
    try {
      const ok = await onChangeParentPassword(
        currentPassword,
        newParentPassword
      );
      if (!ok) {
        setPasswordStatusMsg({
          type: 'error',
          text: 'Kata laluan semasa tidak sah.',
        });
        return;
      }
      setCurrentPassword('');
      setNewParentPassword('');
      setConfirmParentPassword('');
      setPasswordStatusMsg({
        type: 'success',
        text: 'Kata laluan ibu/bapa telah dikemas kini.',
      });
    } catch {
      setPasswordStatusMsg({
        type: 'error',
        text: 'Gagal menukar kata laluan. Sila cuba lagi.',
      });
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      <TopBar
        title="SemakHarian"
        showBack
        onBack={onBackToModeSelect}
        rightLabel="Tukar Mod"
        onRightAction={onBackToModeSelect}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-5 pt-5 pb-10">
        <section className="mb-5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-[28px] leading-[36px] tracking-[-0.02em] font-bold text-on-surface">
              Pantauan Hari Ini
            </h1>
            <div className="flex flex-wrap items-center gap-2 mt-1.5 text-sm font-medium text-on-surface">
              <CheckCircle2
                className="w-4 h-4 text-secondary shrink-0"
                aria-hidden="true"
              />
              <span className="tabular-nums">
                {completedTasks.length} daripada {scopedTasks.length} selesai
              </span>
              <span aria-hidden="true" className="text-outline-variant">
                ·
              </span>
              <span className="text-on-surface-variant">
                Log masuk: {activeParent.name}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {parentsList.length > 1 && (
              <div
                role="group"
                aria-label="Tukar profil ibu bapa"
                className="inline-flex items-center gap-1 p-1 bg-surface-container-low rounded-lg border border-outline-variant/60"
              >
                {parentsList.map((parent) => {
                  const active = parent.id === activeParent.id;
                  return (
                    <button
                      key={parent.id}
                      type="button"
                      onClick={() => onSwitchParent(parent.id)}
                      className={`min-h-[36px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-surface-container-lowest text-primary border border-outline-variant/60'
                          : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                    >
                      {parent.name}
                    </button>
                  );
                })}
              </div>
            )}

            <div
              role="group"
              aria-label="Tapis aktiviti"
              className="inline-flex items-center gap-1 p-1 bg-surface-container-low rounded-lg border border-outline-variant/60"
            >
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'completed', label: 'Selesai' },
                  { id: 'pending', label: 'Belum' },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-surface-container-lowest text-on-surface border border-outline-variant/60'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowPasswordForm((prev) => !prev);
                setPasswordStatusMsg(null);
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors whitespace-nowrap"
            >
              <KeyRound className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>Kata Laluan</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container active:scale-95 transition-all whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Tambah Aktiviti</span>
            </button>
          </div>
        </section>

        {childrenList.length > 1 && (
          <section
            aria-label="Tapis mengikut anak"
            className="mb-5 flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => setChildFilter('all')}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                childFilter === 'all'
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container-low'
              }`}
            >
              Semua Anak ({childrenList.length})
            </button>
            {childrenList.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => setChildFilter(child.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                  childFilter === child.id
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container-low'
                }`}
              >
                {child.name}
              </button>
            ))}
          </section>
        )}

        <ReminderBanner
          mode="parent"
          tasks={dueReminderTasks}
          showChildName={childrenList.length > 1}
          onApproveTask={onApproveTask}
          onOpenDetail={onOpenDetail}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section
            aria-label="Senarai aktiviti harian"
            className="lg:col-span-7 relative"
          >
            {visibleTasks.length === 0 ? (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 text-center">
                <p className="text-sm font-medium text-on-surface">
                  Tiada aktiviti dalam kategori ini.
                </p>
                <p className="text-xs text-on-surface-variant mt-1">
                  Pilih tapisan lain untuk melihat senarai penuh hari ini.
                </p>
              </div>
            ) : (
              <>
                <div
                  aria-hidden="true"
                  className="absolute left-[15px] top-6 bottom-6 w-[1px] bg-outline-variant/60 pointer-events-none"
                />
                <div className="flex flex-col gap-3">
                  {visibleTasks.map((task) => {
                    const isEditing = editingTaskId === task.id;
                    const reminderTimeLabel = getReminderTimeLabel(
                      task.scheduledTime,
                      task.reminderOffsetMinutes
                    );
                    const senderName = task.completedByName || task.childName;

                    if (task.completed) {
                      return (
                        <article key={task.id} className="relative pl-9">
                          <span
                            aria-hidden="true"
                            className="absolute left-[10px] top-6 w-[11px] h-[11px] rounded-full bg-secondary ring-4 ring-background"
                          />
                          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4">
                            <div className="flex items-start justify-between gap-3 mb-2">
                              <div className="min-w-0">
                                <h2 className="text-base font-semibold text-on-surface leading-snug">
                                  {task.title}
                                </h2>
                                <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                                  Dihantar oleh {senderName} ·{' '}
                                  {task.completedAt || task.scheduledTime}
                                  {task.acknowledgedByParent ? (
                                    <span>
                                      {' '}
                                      · Approved{' '}
                                      {task.acknowledgedByName ||
                                        activeParent.name}
                                    </span>
                                  ) : (
                                    <span className="text-tertiary font-medium">
                                      {' '}
                                      · Menunggu Approve
                                    </span>
                                  )}
                                </p>
                              </div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-secondary-container/50 text-on-secondary-container text-xs font-semibold shrink-0 whitespace-nowrap">
                                <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                                <span>Selesai</span>
                              </span>
                            </div>

                            <div className="flex gap-3 mt-3">
                              <ActivityImage
                                src={task.photoUrl || task.defaultPhotoUrl}
                                alt={`Bukti gambar untuk ${task.title}`}
                                className="w-20 h-20 rounded-lg object-cover shrink-0 border border-outline-variant bg-surface-container-low"
                              />
                              <div className="flex flex-col justify-between min-w-0 flex-1">
                                <p className="text-sm text-on-surface-variant line-clamp-2">
                                  {task.note
                                    ? `"${task.note}"`
                                    : `Ditanda selesai oleh ${senderName}.`}
                                </p>
                                {task.parentReply && (
                                  <p className="text-xs text-secondary font-medium mt-1 truncate">
                                    {task.acknowledgedByName || activeParent.name}: "
                                    {task.parentReply}"
                                  </p>
                                )}
                                <div className="mt-2 flex flex-wrap items-center gap-3">
                                  {!task.acknowledgedByParent && (
                                    <button
                                      type="button"
                                      onClick={() => onApproveTask(task.id)}
                                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-on-secondary text-xs font-semibold hover:brightness-95 active:scale-95 transition-all"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                      <span>Approve</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => onOpenDetail(task.id)}
                                    className="min-h-[36px] inline-flex items-center font-medium text-sm text-primary hover:underline active:scale-95 transition-transform duration-150"
                                  >
                                    Lihat Penuh
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    }

                    return (
                      <article key={task.id} className="relative pl-9">
                        <span
                          aria-hidden="true"
                          className="absolute left-[10px] top-6 w-[11px] h-[11px] rounded-full bg-outline-variant ring-4 ring-background"
                        />
                        <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4">
                          {isEditing ? (
                            <form
                              onSubmit={(e) => handleSaveEdit(e, task.id)}
                              className="flex flex-col gap-3"
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <input
                                  type="text"
                                  required
                                  maxLength={MAX_TASK_TITLE_LENGTH}
                                  value={editTitle}
                                  onChange={(e) => setEditTitle(e.target.value)}
                                  aria-label="Nama aktiviti"
                                  className="h-10 px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:border-primary focus:outline-none"
                                />
                                <input
                                  type="text"
                                  required
                                  maxLength={MAX_SCHEDULED_TIME_LENGTH}
                                  value={editTime}
                                  onChange={(e) => setEditTime(e.target.value)}
                                  aria-label="Masa dijadualkan"
                                  className="h-10 px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-sm text-on-surface focus:border-primary focus:outline-none"
                                />
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditReminderEnabled((prev) => !prev)
                                  }
                                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                    editReminderEnabled
                                      ? 'bg-secondary-container text-on-secondary-container'
                                      : 'bg-surface-container text-on-surface-variant'
                                  }`}
                                >
                                  {editReminderEnabled
                                    ? 'Peringatan Aktif'
                                    : 'Tiada Peringatan'}
                                </button>
                                {editReminderEnabled &&
                                  REMINDER_OFFSET_OPTIONS.map((opt) => (
                                    <button
                                      key={opt.value}
                                      type="button"
                                      onClick={() =>
                                        setEditReminderOffset(opt.value)
                                      }
                                      className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                                        editReminderOffset === opt.value
                                          ? 'bg-primary-fixed text-on-primary-fixed'
                                          : 'bg-surface-container-lowest text-on-surface-variant'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                              </div>

                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingTaskId(null)}
                                  className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-on-surface-variant hover:bg-surface-container"
                                >
                                  Batal
                                </button>
                                <button
                                  type="submit"
                                  className="min-h-[36px] px-3.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container"
                                >
                                  Simpan
                                </button>
                              </div>
                            </form>
                          ) : (
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h2 className="text-base font-semibold text-on-surface leading-snug">
                                  {task.title}
                                </h2>
                                <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                                  {childrenList.length > 1 && (
                                    <span>{task.childName} · </span>
                                  )}
                                  Dijadualkan {task.scheduledTime}
                                  <span>
                                    {' '}
                                    ·{' '}
                                    {task.reminderEnabled
                                      ? `Peringatan ${reminderTimeLabel}`
                                      : 'Tiada peringatan'}
                                  </span>
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateReminder(
                                      task.id,
                                      !task.reminderEnabled,
                                      task.reminderOffsetMinutes
                                    )
                                  }
                                  aria-label={
                                    task.reminderEnabled
                                      ? `Matikan peringatan ${task.title}`
                                      : `Aktifkan peringatan ${task.title}`
                                  }
                                  className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors ${
                                    task.reminderEnabled
                                      ? 'text-primary hover:bg-surface-container'
                                      : 'text-outline hover:text-on-surface hover:bg-surface-container'
                                  }`}
                                >
                                  {task.reminderEnabled ? (
                                    <Bell className="w-4 h-4" aria-hidden="true" />
                                  ) : (
                                    <BellOff className="w-4 h-4" aria-hidden="true" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startEditing(task)}
                                  aria-label={`Sunting ${task.title}`}
                                  className="w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
                                >
                                  <Pencil className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteTask(task.id)}
                                  aria-label={`Padam ${task.title}`}
                                  className="w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:text-error hover:bg-error-container/50 transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-surface-container text-on-surface-variant text-xs font-medium whitespace-nowrap">
                                  Belum selesai
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          <aside className="lg:col-span-5 flex flex-col gap-4">
            {showPasswordForm && (
              <form
                onSubmit={handleSubmitPasswordChange}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-on-surface">
                    Tukar Kata Laluan Ibu/Bapa
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowPasswordForm(false)}
                    aria-label="Tutup borang kata laluan"
                    className="w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-low"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="current-parent-password"
                    className="text-xs font-medium text-on-surface"
                  >
                    Kata laluan semasa
                  </label>
                  <input
                    id="current-parent-password"
                    type="password"
                    required
                    maxLength={MAX_PARENT_PASSWORD_LENGTH}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg bg-surface border border-outline-variant text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="new-parent-password"
                    className="text-xs font-medium text-on-surface"
                  >
                    Kata laluan baharu
                  </label>
                  <input
                    id="new-parent-password"
                    type="password"
                    required
                    minLength={MIN_PARENT_PASSWORD_LENGTH}
                    maxLength={MAX_PARENT_PASSWORD_LENGTH}
                    value={newParentPassword}
                    onChange={(e) => setNewParentPassword(e.target.value)}
                    placeholder={`Minimum ${MIN_PARENT_PASSWORD_LENGTH} aksara`}
                    className="w-full h-11 px-3 rounded-lg bg-surface border border-outline-variant text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="confirm-parent-password"
                    className="text-xs font-medium text-on-surface"
                  >
                    Sahkan kata laluan baharu
                  </label>
                  <input
                    id="confirm-parent-password"
                    type="password"
                    required
                    minLength={MIN_PARENT_PASSWORD_LENGTH}
                    maxLength={MAX_PARENT_PASSWORD_LENGTH}
                    value={confirmParentPassword}
                    onChange={(e) => setConfirmParentPassword(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg bg-surface border border-outline-variant text-sm text-on-surface focus:border-primary focus:outline-none"
                  />
                </div>

                {passwordStatusMsg && (
                  <p
                    role="status"
                    className={`text-xs font-medium rounded-lg px-3 py-2 ${
                      passwordStatusMsg.type === 'error'
                        ? 'text-error bg-error-container/50'
                        : 'text-secondary bg-secondary-container/40'
                    }`}
                  >
                    {passwordStatusMsg.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingPassword}
                  className="w-full min-h-[44px] mt-1 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container disabled:opacity-60 transition-colors"
                >
                  {savingPassword ? 'Menyimpan...' : 'Simpan Kata Laluan'}
                </button>
              </form>
            )}

            {showAddForm && (
              <form
                onSubmit={handleCreateTask}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-semibold text-on-surface">
                      Tambah Aktiviti Baharu
                    </h2>
                    {singleTargetChildTaskCount !== null && (
                      <p className="text-xs text-on-surface-variant tabular-nums">
                        {singleTargetChildTaskCount}/{MAX_TASKS_PER_CHILD}{' '}
                        aktiviti didaftarkan
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    aria-label="Tutup borang"
                    className="w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container-low"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {childrenList.length > 1 && (
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="new-task-child"
                      className="text-xs font-medium text-on-surface"
                    >
                      Untuk anak
                    </label>
                    <select
                      id="new-task-child"
                      value={newTargetChildId}
                      onChange={(e) => setNewTargetChildId(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg bg-surface border border-outline-variant text-sm text-on-surface focus:border-primary focus:outline-none"
                    >
                      <option value="all">Semua Anak ({childrenList.length})</option>
                      {childrenList.map((child) => {
                        const count = tasks.filter(
                          (t) => t.childId === child.id
                        ).length;
                        return (
                          <option key={child.id} value={child.id}>
                            {child.name} ({count}/{MAX_TASKS_PER_CHILD})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-on-surface">
                      Pilihan aktiviti pantas ({ACTIVITY_PRESETS.length})
                    </span>
                    <span className="text-[11px] text-on-surface-variant">
                      Ketik untuk isi automatik
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {ACTIVITY_PRESETS.map((preset) => {
                      const isSelected = selectedPresetId === preset.id;
                      const alreadyAdded = existingTitlesForTarget.has(
                        preset.title.toLowerCase()
                      );
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectActivityPreset(preset.id)}
                          className={`text-left px-2.5 py-2 rounded-lg border transition-colors flex flex-col gap-0.5 ${
                            isSelected
                              ? 'bg-primary-fixed border-primary/50 text-on-primary-fixed'
                              : 'bg-surface border-outline-variant/80 text-on-surface hover:bg-surface-container-low'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-semibold leading-snug line-clamp-1">
                              {preset.title}
                            </span>
                            {alreadyAdded && (
                              <Check
                                className="w-3.5 h-3.5 text-secondary shrink-0"
                                aria-label="Sudah ada dalam senarai"
                              />
                            )}
                          </div>
                          <span className="text-[11px] text-on-surface-variant tabular-nums">
                            {preset.defaultTime}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="new-task-title"
                    className="text-xs font-medium text-on-surface"
                  >
                    Nama aktiviti
                  </label>
                  <input
                    id="new-task-title"
                    type="text"
                    required
                    maxLength={MAX_TASK_TITLE_LENGTH}
                    value={newTitle}
                    onChange={(e) => {
                      setNewTitle(e.target.value);
                      setSelectedPresetId(null);
                      setNewPhotoUrl(undefined);
                      setNewNotePlaceholder(undefined);
                    }}
                    placeholder="Contoh: Kemas bilik"
                    className="w-full h-11 px-3 rounded-lg bg-surface border border-outline-variant text-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="new-task-time"
                    className="text-xs font-medium text-on-surface"
                  >
                    Masa dijadualkan
                  </label>
                  <input
                    id="new-task-time"
                    type="text"
                    required
                    maxLength={MAX_SCHEDULED_TIME_LENGTH}
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    placeholder="Contoh: 4:30 petang"
                    className="w-full h-11 px-3 rounded-lg bg-surface border border-outline-variant text-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {QUICK_TIMES.map((timeLabel) => (
                      <button
                        key={timeLabel}
                        type="button"
                        onClick={() => setNewTime(timeLabel)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium tabular-nums transition-colors ${
                          newTime === timeLabel
                            ? 'bg-primary-fixed text-on-primary-fixed'
                            : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        {timeLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-on-surface">
                      Peringatan
                    </span>
                    <button
                      type="button"
                      onClick={() => setNewReminderEnabled((prev) => !prev)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                        newReminderEnabled
                          ? 'bg-secondary-container text-on-secondary-container'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {newReminderEnabled ? 'Aktif' : 'Dimatikan'}
                    </button>
                  </div>
                  {newReminderEnabled && (
                    <div className="flex flex-wrap gap-1.5">
                      {REMINDER_OFFSET_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setNewReminderOffset(opt.value)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                            newReminderOffset === opt.value
                              ? 'bg-primary-fixed text-on-primary-fixed'
                              : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {!hasAvailableSlot && (
                  <p className="text-xs font-medium text-error">
                    Had maksimum {MAX_TASKS_PER_CHILD} aktiviti telah dicapai.
                    Padam aktiviti sedia ada untuk menambah yang baharu.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!hasAvailableSlot}
                  className="w-full min-h-[44px] mt-1 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container disabled:opacity-50 transition-colors"
                >
                  Simpan ke Senarai
                </button>
              </form>
            )}

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-on-surface">
                  Ringkasan Aktiviti{' '}
                  {childFilter === 'all'
                    ? childrenList.length > 1
                      ? 'Semua Anak'
                      : childrenList[0]?.name
                    : childrenList.find((c) => c.id === childFilter)?.name}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Kemajuan harian dan pengesahan bukti gambar
                </p>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-display font-bold text-on-surface tabular-nums">
                  {completionPercent}%
                </span>
                <span className="text-xs text-on-surface-variant tabular-nums">
                  {completedTasks.length}/{scopedTasks.length} aktiviti
                </span>
              </div>

              <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
                <div
                  className="h-full bg-secondary rounded-full transition-all duration-300"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>

              <div className="pt-3 border-t border-outline-variant/60 flex flex-col gap-2 text-xs text-on-surface-variant">
                <div className="flex items-center justify-between">
                  <span>Bukti sudah dilihat</span>
                  <span className="font-semibold text-on-surface tabular-nums">
                    {acknowledgedCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Menunggu semakan</span>
                  <span className="font-semibold text-on-surface tabular-nums">
                    {completedTasks.length - acknowledgedCount}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Masih belum selesai</span>
                  <span className="font-semibold text-on-surface tabular-nums">
                    {pendingTasks.length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Peringatan aktif</span>
                  <span className="font-semibold text-primary tabular-nums">
                    {activeReminderTasks.length}
                  </span>
                </div>
              </div>

              {(notificationStatus === 'default' ||
                activeReminderTasks.length > 0) && (
                <div className="pt-3 border-t border-outline-variant/60 flex flex-wrap gap-2">
                  {notificationStatus === 'default' && (
                    <button
                      type="button"
                      onClick={onRequestNotifications}
                      className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-primary-fixed text-on-primary-fixed text-xs font-semibold hover:brightness-95 transition-all whitespace-nowrap"
                    >
                      <BellRing className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Aktifkan Notifikasi</span>
                    </button>
                  )}
                  {activeReminderTasks.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onPreviewReminder(activeReminderTasks[0].id)
                      }
                      className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant/70 text-xs font-medium text-on-surface hover:bg-surface-container transition-colors whitespace-nowrap"
                    >
                      <Bell className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                      <span>Uji Peringatan</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
