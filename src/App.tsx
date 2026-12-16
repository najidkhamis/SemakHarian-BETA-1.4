import { useEffect, useRef, useState } from 'react';
import {
  createTemplateTasksForChild,
  INITIAL_CHILDREN,
  INITIAL_DAILY_TASKS,
  INITIAL_PARENTS,
  MAX_CHILDREN,
  MAX_PARENTS,
  MAX_TASKS_PER_CHILD,
  PHOTO_PRESETS,
} from './data/initialTasks';
import {
  DailyTask,
  FamilyProfile,
  ReminderOffsetMinutes,
  ScreenView,
  UserRole,
} from './types';
import { ModeSelectScreen } from './components/ModeSelectScreen';
import { ChildChecklistScreen } from './components/ChildChecklistScreen';
import { ParentMonitorScreen } from './components/ParentMonitorScreen';
import { ActivityDetailScreen } from './components/ActivityDetailScreen';
import { AuthGateScreen } from './components/AuthGateScreen';
import { ParentPasswordScreen } from './components/ParentPasswordScreen';
import { useFirebaseAuth } from './components/FirebaseProvider';
import {
  addChildInFirestore,
  addParentInFirestore,
  addTasksInFirestore,
  completeTaskInFirestore,
  deleteTaskInFirestore,
  ensureUserSeeded,
  removeProfileInFirestore,
  renameProfileInFirestore,
  resetDemoInFirestore,
  saveParentPasscodeHashInFirestore,
  selectProfileInFirestore,
  subscribeToFamilyData,
  toggleAcknowledgeInFirestore,
  updateReminderInFirestore,
  updateTaskInFirestore,
} from './services/familyFirestore';
import { isTaskReminderDue, sortTasksByScheduledTime } from './utils/time';
import {
  attachAudioUnlockListeners,
  playAlarmPulse,
  unlockAlarmAudio,
} from './utils/alarmSound';
import { hashParentPassword, verifyParentPassword } from './utils/passcode';

const STATE_STORAGE_KEY = 'semakharian_family_state_v2';
const LEGACY_TASKS_KEY = 'semakharian_tasks_v1';

export type NotificationStatus =
  | 'unsupported'
  | 'default'
  | 'granted'
  | 'denied';

interface PersistedFamilyState {
  children: FamilyProfile[];
  parents: FamilyProfile[];
  activeChildId: string;
  activeParentId: string;
  parentPasscodeHash?: string;
  tasks: DailyTask[];
}

function formatMalayTime(date: Date): string {
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const displayHour = hours % 12 || 12;
  let period = 'pagi';
  if (hours >= 12 && hours < 19) {
    period = 'petang';
  } else if (hours >= 19 || hours < 5) {
    period = 'malam';
  }
  return `${displayHour}:${minutes} ${period}`;
}

function normalizeTask(
  task: Partial<DailyTask>,
  fallbackChild: FamilyProfile
): DailyTask {
  return {
    id: task.id || `task-${Date.now()}`,
    childId: task.childId || fallbackChild.id,
    childName: task.childName || fallbackChild.name,
    title: task.title || 'Aktiviti harian',
    scheduledTime: task.scheduledTime || '8:00 pagi',
    completed: Boolean(task.completed),
    completedAt: task.completedAt,
    completedByName:
      task.completedByName ||
      (task.completed ? task.childName || fallbackChild.name : undefined),
    note: task.note,
    photoUrl: task.photoUrl,
    defaultPhotoUrl: task.defaultPhotoUrl || PHOTO_PRESETS[2].url,
    defaultNotePlaceholder:
      task.defaultNotePlaceholder || 'Aktiviti telah selesai dijalankan.',
    acknowledgedByParent: Boolean(task.acknowledgedByParent),
    acknowledgedByName: task.acknowledgedByName,
    parentReply: task.parentReply,
    reminderEnabled:
      typeof task.reminderEnabled === 'boolean' ? task.reminderEnabled : true,
    reminderOffsetMinutes:
      task.reminderOffsetMinutes === 0 ||
      task.reminderOffsetMinutes === 10 ||
      task.reminderOffsetMinutes === 15 ||
      task.reminderOffsetMinutes === 30
        ? task.reminderOffsetMinutes
        : 10,
  };
}

function loadFamilyState(): PersistedFamilyState {
  try {
    const rawV2 = window.localStorage.getItem(STATE_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<PersistedFamilyState>;
      const children =
        Array.isArray(parsed.children) && parsed.children.length > 0
          ? parsed.children.slice(0, MAX_CHILDREN)
          : INITIAL_CHILDREN;
      const parents =
        Array.isArray(parsed.parents) && parsed.parents.length > 0
          ? parsed.parents.slice(0, MAX_PARENTS)
          : INITIAL_PARENTS;
      const activeChildId = children.some((c) => c.id === parsed.activeChildId)
        ? (parsed.activeChildId as string)
        : children[0].id;
      const activeParentId = parents.some((p) => p.id === parsed.activeParentId)
        ? (parsed.activeParentId as string)
        : parents[0].id;
      const tasks =
        Array.isArray(parsed.tasks) && parsed.tasks.length > 0
          ? sortTasksByScheduledTime(
              parsed.tasks.map((t) => normalizeTask(t, children[0]))
            )
          : sortTasksByScheduledTime(INITIAL_DAILY_TASKS);

      const parentPasscodeHash =
        typeof parsed.parentPasscodeHash === 'string'
          ? parsed.parentPasscodeHash
          : undefined;

      return {
        children,
        parents,
        activeChildId,
        activeParentId,
        parentPasscodeHash,
        tasks,
      };
    }

    const rawV1 = window.localStorage.getItem(LEGACY_TASKS_KEY);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1);
      if (Array.isArray(parsedV1) && parsedV1.length > 0) {
        return {
          children: INITIAL_CHILDREN,
          parents: INITIAL_PARENTS,
          activeChildId: INITIAL_CHILDREN[0].id,
          activeParentId: INITIAL_PARENTS[0].id,
          tasks: sortTasksByScheduledTime(
            parsedV1.map((t) => normalizeTask(t, INITIAL_CHILDREN[0]))
          ),
        };
      }
    }
  } catch {
    // Fallback to initial defaults
  }

  return {
    children: INITIAL_CHILDREN,
    parents: INITIAL_PARENTS,
    activeChildId: INITIAL_CHILDREN[0].id,
    activeParentId: INITIAL_PARENTS[0].id,
    tasks: sortTasksByScheduledTime(INITIAL_DAILY_TASKS),
  };
}

function getInitialNotificationStatus(): NotificationStatus {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export default function App() {
  const {
    authReady,
    user,
    authLoading,
    authError,
    signInWithGoogle,
    signOutUser,
  } = useFirebaseAuth();

  const [useLocalMode, setUseLocalMode] = useState(false);
  const [localFamilyState, setLocalFamilyState] =
    useState<PersistedFamilyState>(loadFamilyState);
  const [cloudFamilyState, setCloudFamilyState] =
    useState<PersistedFamilyState>({
      children: INITIAL_CHILDREN,
      parents: INITIAL_PARENTS,
      activeChildId: INITIAL_CHILDREN[0].id,
      activeParentId: INITIAL_PARENTS[0].id,
      tasks: [],
    });
  const [cloudLoading, setCloudLoading] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [screen, setScreen] = useState<ScreenView>('mode-select');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [parentUnlocked, setParentUnlocked] = useState(false);
  const [pendingParentGate, setPendingParentGate] = useState<
    'enter-parent' | 'reset-demo' | null
  >(null);
  const [previewedReminderIds, setPreviewedReminderIds] = useState<string[]>([]);
  const [now, setNow] = useState<Date>(() => new Date());
  const [notificationStatus, setNotificationStatus] =
    useState<NotificationStatus>(getInitialNotificationStatus);
  const notifiedIdsRef = useRef<Set<string>>(new Set());

  const isCloudSynced = Boolean(authReady && user && user.emailVerified);
  const uid = isCloudSynced ? user!.uid : null;

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setCloudLoading(false);
      return;
    }

    let active = true;
    let unsubscribe: (() => void) | undefined;

    setCloudLoading(true);
    setUseLocalMode(false);
    setParentUnlocked(false);
    setPendingParentGate(null);

    ensureUserSeeded(user)
      .then(() => {
        if (!active) return;
        let receivedProfiles = false;
        let receivedTasks = false;

        const maybeFinishLoading = () => {
          if (receivedProfiles && receivedTasks) {
            setCloudLoading(false);
          }
        };

        unsubscribe = subscribeToFamilyData(user.uid, {
          onUserSelection: (
            activeChildId,
            activeParentId,
            parentPasscodeHash
          ) => {
            setCloudFamilyState((prev) => ({
              ...prev,
              activeChildId,
              activeParentId,
              parentPasscodeHash,
            }));
          },
          onProfiles: (nextChildren, nextParents) => {
            receivedProfiles = true;
            setCloudFamilyState((prev) => ({
              ...prev,
              children:
                nextChildren.length > 0
                  ? nextChildren.slice(0, MAX_CHILDREN)
                  : prev.children,
              parents:
                nextParents.length > 0
                  ? nextParents.slice(0, MAX_PARENTS)
                  : prev.parents,
            }));
            maybeFinishLoading();
          },
          onTasks: (nextTasks) => {
            receivedTasks = true;
            setCloudFamilyState((prev) => ({
              ...prev,
              tasks: nextTasks,
            }));
            maybeFinishLoading();
          },
          onError: (err) => {
            setCloudLoading(false);
            setFatalError(err);
          },
        });
      })
      .catch((err) => {
        if (!active) return;
        setCloudLoading(false);
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      });

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [authReady, user]);

  useEffect(() => {
    if (isCloudSynced) return;
    try {
      window.localStorage.setItem(
        STATE_STORAGE_KEY,
        JSON.stringify(localFamilyState)
      );
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [localFamilyState, isCloudSynced]);

  useEffect(() => {
    return attachAudioUnlockListeners();
  }, []);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 15000);
    return () => window.clearInterval(interval);
  }, []);

  const familyState = isCloudSynced ? cloudFamilyState : localFamilyState;
  const { children, parents, activeChildId, activeParentId, tasks } =
    familyState;

  const activeChild =
    children.find((c) => c.id === activeChildId) ?? children[0];
  const activeParent =
    parents.find((p) => p.id === activeParentId) ?? parents[0];

  const childTasks = tasks.filter((t) => t.childId === activeChild.id);

  // Reminder alarm remains active until BOTH child completes AND parent approves
  const dueChildReminderTasks = childTasks.filter((task) => {
    if (task.completed && task.acknowledgedByParent) return false;
    if (previewedReminderIds.includes(task.id)) return true;
    return isTaskReminderDue(task, now);
  });

  const dueParentReminderTasks = tasks.filter((task) => {
    if (task.completed && task.acknowledgedByParent) return false;
    if (previewedReminderIds.includes(task.id)) return true;
    return isTaskReminderDue(task, now);
  });

  const inApp = authReady && (isCloudSynced || useLocalMode);
  const hasActiveAlarm =
    inApp && !cloudLoading && dueParentReminderTasks.length > 0;

  useEffect(() => {
    if (!hasActiveAlarm) return;
    playAlarmPulse();
    const alarmInterval = window.setInterval(() => {
      playAlarmPulse();
    }, 2600);
    return () => window.clearInterval(alarmInterval);
  }, [hasActiveAlarm]);

  useEffect(() => {
    if (notificationStatus !== 'granted') return;
    dueParentReminderTasks.forEach((task) => {
      if (notifiedIdsRef.current.has(task.id)) return;
      notifiedIdsRef.current.add(task.id);
      try {
        new Notification('SemakHarian · Peringatan Aktiviti', {
          body: `${task.childName}: ${task.title} (${task.scheduledTime})`,
        });
      } catch {
        // Ignore notification errors in restricted iframes
      }
    });
  }, [dueParentReminderTasks, notificationStatus]);

  const activeTask = tasks.find((t) => t.id === selectedTaskId) ?? null;

  function runCloudMutation(task: () => Promise<void>) {
    task().catch((err) => {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    });
  }

  function handleSelectChildProfile(childId: string) {
    if (uid) {
      runCloudMutation(() => selectProfileInFirestore(uid, 'child', childId));
      return;
    }
    setLocalFamilyState((prev) => ({ ...prev, activeChildId: childId }));
  }

  function handleSelectParentProfile(parentId: string) {
    if (uid) {
      runCloudMutation(() => selectProfileInFirestore(uid, 'parent', parentId));
      return;
    }
    setLocalFamilyState((prev) => ({ ...prev, activeParentId: parentId }));
  }

  function handleAddChild(name: string) {
    const trimmed = name.trim();
    if (!trimmed || children.length >= MAX_CHILDREN) return;
    if (uid) {
      runCloudMutation(() => addChildInFirestore(uid, trimmed));
      return;
    }
    setLocalFamilyState((prev) => {
      if (prev.children.length >= MAX_CHILDREN) return prev;
      const newChild: FamilyProfile = {
        id: `child-${Date.now()}`,
        name: trimmed,
        role: 'child',
      };
      const newTasks = createTemplateTasksForChild(
        newChild.id,
        newChild.name,
        false
      );
      return {
        ...prev,
        children: [...prev.children, newChild],
        activeChildId: newChild.id,
        tasks: sortTasksByScheduledTime([...prev.tasks, ...newTasks]),
      };
    });
  }

  function handleAddParent(name: string) {
    const trimmed = name.trim();
    if (!trimmed || parents.length >= MAX_PARENTS) return;
    if (uid) {
      runCloudMutation(() => addParentInFirestore(uid, trimmed));
      return;
    }
    setLocalFamilyState((prev) => {
      if (prev.parents.length >= MAX_PARENTS) return prev;
      const newParent: FamilyProfile = {
        id: `parent-${Date.now()}`,
        name: trimmed,
        role: 'parent',
      };
      return {
        ...prev,
        parents: [...prev.parents, newParent],
        activeParentId: newParent.id,
      };
    });
  }

  function handleRenameProfile(
    role: UserRole,
    profileId: string,
    newName: string
  ) {
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (uid) {
      runCloudMutation(() =>
        renameProfileInFirestore(uid, role, profileId, trimmed, tasks)
      );
      return;
    }
    setLocalFamilyState((prev) => {
      if (role === 'child') {
        return {
          ...prev,
          children: prev.children.map((c) =>
            c.id === profileId ? { ...c, name: trimmed } : c
          ),
          tasks: prev.tasks.map((t) =>
            t.childId === profileId ? { ...t, childName: trimmed } : t
          ),
        };
      }
      return {
        ...prev,
        parents: prev.parents.map((p) =>
          p.id === profileId ? { ...p, name: trimmed } : p
        ),
      };
    });
  }

  function handleRemoveProfile(role: UserRole, profileId: string) {
    if (uid) {
      if (role === 'child') {
        if (children.length <= 1) return;
        const nextChildren = children.filter((c) => c.id !== profileId);
        const nextActiveChildId =
          activeChildId === profileId ? nextChildren[0].id : null;
        runCloudMutation(() =>
          removeProfileInFirestore(
            uid,
            'child',
            profileId,
            nextActiveChildId,
            tasks
          )
        );
      } else {
        if (parents.length <= 1) return;
        const nextParents = parents.filter((p) => p.id !== profileId);
        const nextActiveParentId =
          activeParentId === profileId ? nextParents[0].id : null;
        runCloudMutation(() =>
          removeProfileInFirestore(
            uid,
            'parent',
            profileId,
            nextActiveParentId,
            tasks
          )
        );
      }
      return;
    }

    setLocalFamilyState((prev) => {
      if (role === 'child') {
        if (prev.children.length <= 1) return prev;
        const nextChildren = prev.children.filter((c) => c.id !== profileId);
        const nextActiveChildId =
          prev.activeChildId === profileId
            ? nextChildren[0].id
            : prev.activeChildId;
        return {
          ...prev,
          children: nextChildren,
          activeChildId: nextActiveChildId,
          tasks: prev.tasks.filter((t) => t.childId !== profileId),
        };
      }

      if (prev.parents.length <= 1) return prev;
      const nextParents = prev.parents.filter((p) => p.id !== profileId);
      const nextActiveParentId =
        prev.activeParentId === profileId
          ? nextParents[0].id
          : prev.activeParentId;
      return {
        ...prev,
        parents: nextParents,
        activeParentId: nextActiveParentId,
      };
    });
  }

  function handleSelectRole(role: UserRole) {
    setSelectedTaskId(null);
    if (role === 'child') {
      setParentUnlocked(false);
      setPendingParentGate(null);
      setScreen('child-checklist');
      return;
    }
    if (parentUnlocked) {
      setScreen('parent-monitor');
      return;
    }
    setPendingParentGate('enter-parent');
  }

  function handleBackToModeSelect() {
    setSelectedTaskId(null);
    setParentUnlocked(false);
    setPendingParentGate(null);
    setScreen('mode-select');
  }

  function handleCompleteTask(taskId: string) {
    unlockAlarmAudio();
    const timestamp = formatMalayTime(new Date());
    if (uid) {
      runCloudMutation(() =>
        completeTaskInFirestore(uid, taskId, timestamp, activeChild.name)
      );
      return;
    }
    setLocalFamilyState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId && !task.completed
          ? {
              ...task,
              completed: true,
              completedAt: timestamp,
              completedByName: activeChild.name,
            }
          : task
      ),
    }));
  }

  function handleOpenDetail(taskId: string) {
    setSelectedTaskId(taskId);
    setScreen('parent-detail');
  }

  function handleApproveTask(taskId: string) {
    const target = tasks.find((t) => t.id === taskId);
    if (!target || !target.completed || target.acknowledgedByParent) return;
    setPreviewedReminderIds((prev) => prev.filter((id) => id !== taskId));
    if (uid) {
      runCloudMutation(() =>
        toggleAcknowledgeInFirestore(uid, target, activeParent.name)
      );
      return;
    }
    setLocalFamilyState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              acknowledgedByParent: true,
              acknowledgedByName: activeParent.name,
            }
          : task
      ),
    }));
  }

  function handleToggleAcknowledge(taskId: string, parentReply?: string) {
    const target = tasks.find((t) => t.id === taskId);
    const willBeApproved =
      typeof parentReply === 'string' || Boolean(target && !target.acknowledgedByParent);
    if (willBeApproved) {
      setPreviewedReminderIds((prev) => prev.filter((id) => id !== taskId));
    }

    if (uid) {
      if (!target) return;
      runCloudMutation(() =>
        toggleAcknowledgeInFirestore(uid, target, activeParent.name, parentReply)
      );
      return;
    }
    setLocalFamilyState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== taskId) return task;
        if (typeof parentReply === 'string') {
          const trimmedReply = parentReply.trim();
          return {
            ...task,
            acknowledgedByParent: true,
            acknowledgedByName: activeParent.name,
            parentReply: trimmedReply || undefined,
          };
        }
        const nextAck = !task.acknowledgedByParent;
        return {
          ...task,
          acknowledgedByParent: nextAck,
          acknowledgedByName: nextAck ? activeParent.name : undefined,
        };
      }),
    }));
  }

  function handleAddTask(
    title: string,
    scheduledTime: string,
    reminderEnabled: boolean,
    reminderOffsetMinutes: ReminderOffsetMinutes,
    targetChildId: string,
    defaultPhotoUrl?: string,
    defaultNotePlaceholder?: string
  ) {
    if (uid) {
      const targetChildren =
        targetChildId === 'all'
          ? children
          : children.filter((c) => c.id === targetChildId);

      const eligibleChildren = targetChildren.filter(
        (child) =>
          tasks.filter((t) => t.childId === child.id).length <
          MAX_TASKS_PER_CHILD
      );

      if (eligibleChildren.length === 0) return;

      runCloudMutation(() =>
        addTasksInFirestore(
          uid,
          eligibleChildren,
          title,
          scheduledTime,
          reminderEnabled,
          reminderOffsetMinutes,
          defaultPhotoUrl,
          defaultNotePlaceholder
        )
      );
      return;
    }

    const fallbackPreset = defaultPhotoUrl || PHOTO_PRESETS[2].url;
    const notePlaceholder =
      defaultNotePlaceholder || `Aktiviti "${title}" telah selesai dijalankan.`;
    setLocalFamilyState((prev) => {
      const targetChildren =
        targetChildId === 'all'
          ? prev.children
          : prev.children.filter((c) => c.id === targetChildId);

      const eligibleChildren = targetChildren.filter(
        (child) =>
          prev.tasks.filter((t) => t.childId === child.id).length <
          MAX_TASKS_PER_CHILD
      );

      if (eligibleChildren.length === 0) return prev;

      const newTasks: DailyTask[] = eligibleChildren.map((child, idx) => ({
        id: `task-${Date.now()}-${idx}`,
        childId: child.id,
        childName: child.name,
        title,
        scheduledTime,
        completed: false,
        defaultPhotoUrl: fallbackPreset,
        defaultNotePlaceholder: notePlaceholder,
        acknowledgedByParent: false,
        reminderEnabled,
        reminderOffsetMinutes,
      }));

      return {
        ...prev,
        tasks: sortTasksByScheduledTime([...prev.tasks, ...newTasks]),
      };
    });
  }

  function handleUpdateTask(
    taskId: string,
    title: string,
    scheduledTime: string,
    reminderEnabled: boolean,
    reminderOffsetMinutes: ReminderOffsetMinutes
  ) {
    if (uid) {
      runCloudMutation(() =>
        updateTaskInFirestore(
          uid,
          taskId,
          title,
          scheduledTime,
          reminderEnabled,
          reminderOffsetMinutes
        )
      );
      return;
    }

    setLocalFamilyState((prev) => ({
      ...prev,
      tasks: sortTasksByScheduledTime(
        prev.tasks.map((task) =>
          task.id === taskId
            ? {
                ...task,
                title,
                scheduledTime,
                reminderEnabled,
                reminderOffsetMinutes,
              }
            : task
        )
      ),
    }));
  }

  function handleUpdateReminder(
    taskId: string,
    reminderEnabled: boolean,
    reminderOffsetMinutes: ReminderOffsetMinutes
  ) {
    if (uid) {
      runCloudMutation(() =>
        updateReminderInFirestore(
          uid,
          taskId,
          reminderEnabled,
          reminderOffsetMinutes
        )
      );
      return;
    }

    setLocalFamilyState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) =>
        task.id === taskId
          ? { ...task, reminderEnabled, reminderOffsetMinutes }
          : task
      ),
    }));
  }

  function handleDeleteTask(taskId: string) {
    if (uid) {
      runCloudMutation(() => deleteTaskInFirestore(uid, taskId));
      setPreviewedReminderIds((prev) => prev.filter((id) => id !== taskId));
      if (selectedTaskId === taskId) {
        setSelectedTaskId(null);
      }
      return;
    }

    setLocalFamilyState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((task) => task.id !== taskId),
    }));
    setPreviewedReminderIds((prev) => prev.filter((id) => id !== taskId));
    if (selectedTaskId === taskId) {
      setSelectedTaskId(null);
    }
  }

  function handlePreviewReminder(taskId: string) {
    unlockAlarmAudio();
    playAlarmPulse();
    setPreviewedReminderIds((prev) =>
      prev.includes(taskId) ? prev : [...prev, taskId]
    );
    const task = tasks.find((t) => t.id === taskId);
    if (task && notificationStatus === 'granted') {
      try {
        new Notification('SemakHarian · Penggera Peringatan', {
          body: `${task.childName}: ${task.title} (${task.scheduledTime})`,
        });
      } catch {
        // Ignore restricted notification environments
      }
    }
  }

  async function handleRequestNotifications() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotificationStatus('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotificationStatus(result);
    } catch {
      setNotificationStatus('denied');
    }
  }

  function executeResetDemo() {
    setPreviewedReminderIds([]);

    if (uid) {
      runCloudMutation(() =>
        resetDemoInFirestore(uid, [...children, ...parents], tasks)
      );
      return;
    }

    setLocalFamilyState((prev) => ({
      children: INITIAL_CHILDREN,
      parents: INITIAL_PARENTS,
      activeChildId: INITIAL_CHILDREN[0].id,
      activeParentId: INITIAL_PARENTS[0].id,
      parentPasscodeHash: prev.parentPasscodeHash,
      tasks: sortTasksByScheduledTime(INITIAL_DAILY_TASKS),
    }));
  }

  function handleResetDemo() {
    if (familyState.parentPasscodeHash && !parentUnlocked) {
      setPendingParentGate('reset-demo');
      return;
    }
    executeResetDemo();
  }

  async function handleSetupParentPassword(password: string) {
    const newHash = await hashParentPassword(password);
    if (uid) {
      await saveParentPasscodeHashInFirestore(uid, newHash);
    } else {
      setLocalFamilyState((prev) => ({
        ...prev,
        parentPasscodeHash: newHash,
      }));
    }
    setParentUnlocked(true);
    const gate = pendingParentGate;
    setPendingParentGate(null);
    if (gate === 'reset-demo') {
      executeResetDemo();
    } else {
      setScreen('parent-monitor');
    }
  }

  async function handleVerifyParentPassword(password: string): Promise<boolean> {
    const storedHash = familyState.parentPasscodeHash;
    if (!storedHash) return false;
    const ok = await verifyParentPassword(password, storedHash);
    if (!ok) return false;

    const gate = pendingParentGate;
    setPendingParentGate(null);
    if (gate === 'reset-demo') {
      executeResetDemo();
    } else {
      setParentUnlocked(true);
      setScreen('parent-monitor');
    }
    return true;
  }

  async function handleChangeParentPassword(
    currentPassword: string,
    newPassword: string
  ): Promise<boolean> {
    const storedHash = familyState.parentPasscodeHash;
    if (storedHash) {
      const ok = await verifyParentPassword(currentPassword, storedHash);
      if (!ok) return false;
    }
    const newHash = await hashParentPassword(newPassword);
    if (uid) {
      await saveParentPasscodeHashInFirestore(uid, newHash);
    } else {
      setLocalFamilyState((prev) => ({
        ...prev,
        parentPasscodeHash: newHash,
      }));
    }
    return true;
  }

  if (!authReady || (isCloudSynced && cloudLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface text-on-surface px-5">
        <p className="text-sm font-medium text-on-surface-variant">
          Memuatkan SemakHarian...
        </p>
      </div>
    );
  }

  if (!user && !useLocalMode) {
    return (
      <AuthGateScreen
        authLoading={authLoading}
        authError={authError}
        onSignInGoogle={() => {
          void signInWithGoogle();
        }}
        onContinueLocal={() => setUseLocalMode(true)}
      />
    );
  }

  const needsParentGate =
    pendingParentGate !== null ||
    ((screen === 'parent-monitor' || screen === 'parent-detail') &&
      !parentUnlocked);

  if (needsParentGate) {
    return (
      <ParentPasswordScreen
        mode={familyState.parentPasscodeHash ? 'unlock' : 'setup'}
        purpose={pendingParentGate ?? 'enter-parent'}
        parentName={activeParent.name}
        onCancel={() => {
          setPendingParentGate(null);
          if (screen === 'parent-monitor' || screen === 'parent-detail') {
            setScreen('mode-select');
          }
        }}
        onSetupPassword={handleSetupParentPassword}
        onVerifyPassword={handleVerifyParentPassword}
      />
    );
  }

  if (screen === 'child-checklist') {
    return (
      <ChildChecklistScreen
        activeChild={activeChild}
        childrenList={children}
        onSwitchChild={handleSelectChildProfile}
        tasks={childTasks}
        dueReminderTasks={dueChildReminderTasks}
        notificationStatus={notificationStatus}
        onRequestNotifications={handleRequestNotifications}
        onBackToModeSelect={handleBackToModeSelect}
        onCompleteTask={handleCompleteTask}
      />
    );
  }

  if (screen === 'parent-monitor') {
    return (
      <ParentMonitorScreen
        activeParent={activeParent}
        parentsList={parents}
        onSwitchParent={handleSelectParentProfile}
        childrenList={children}
        tasks={tasks}
        dueReminderTasks={dueParentReminderTasks}
        notificationStatus={notificationStatus}
        onRequestNotifications={handleRequestNotifications}
        onApproveTask={handleApproveTask}
        onPreviewReminder={handlePreviewReminder}
        onUpdateReminder={handleUpdateReminder}
        onBackToModeSelect={handleBackToModeSelect}
        onOpenDetail={handleOpenDetail}
        onAddTask={handleAddTask}
        onUpdateTask={handleUpdateTask}
        onDeleteTask={handleDeleteTask}
        onChangeParentPassword={handleChangeParentPassword}
      />
    );
  }

  if (screen === 'parent-detail' && activeTask) {
    return (
      <ActivityDetailScreen
        task={activeTask}
        activeParent={activeParent}
        onBackToMonitor={() => setScreen('parent-monitor')}
        onSwitchMode={handleBackToModeSelect}
        onToggleAcknowledge={handleToggleAcknowledge}
      />
    );
  }

  return (
    <ModeSelectScreen
      childrenList={children}
      parentsList={parents}
      activeChildId={activeChild.id}
      activeParentId={activeParent.id}
      tasks={tasks}
      onSelectChild={handleSelectChildProfile}
      onSelectParent={handleSelectParentProfile}
      onAddChild={handleAddChild}
      onAddParent={handleAddParent}
      onRenameProfile={handleRenameProfile}
      onRemoveProfile={handleRemoveProfile}
      onSelectRole={handleSelectRole}
      onResetDemo={handleResetDemo}
      userEmail={user?.email}
      userDisplayName={user?.displayName}
      isCloudSynced={isCloudSynced}
      hasParentPassword={Boolean(familyState.parentPasscodeHash)}
      authLoading={authLoading}
      onSignInGoogle={() => {
        void signInWithGoogle();
      }}
      onSignOut={() => {
        setParentUnlocked(false);
        setPendingParentGate(null);
        setUseLocalMode(false);
        setScreen('mode-select');
        void signOutUser();
      }}
    />
  );
}
