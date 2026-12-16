import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  createTemplateTasksForChild,
  INITIAL_CHILDREN,
  INITIAL_DAILY_TASKS,
  INITIAL_PARENTS,
  PHOTO_PRESETS,
} from '../data/initialTasks';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DailyTask,
  FamilyProfile,
  ReminderOffsetMinutes,
  UserRole,
} from '../types';
import {
  isValidFirestoreId,
  MAX_DISPLAY_NAME_LENGTH,
  MAX_EMAIL_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_NOTE_PLACEHOLDER_LENGTH,
  MAX_PARENT_PASSCODE_HASH_LENGTH,
  MAX_PHOTO_URL_LENGTH,
  MAX_PROFILE_NAME_LENGTH,
  MAX_REPLY_LENGTH,
  MAX_SCHEDULED_TIME_LENGTH,
  MAX_TASK_TITLE_LENGTH,
  sanitizeReminderOffset,
  sanitizeString,
} from '../utils/firestoreValidation';
import { sortTasksByScheduledTime } from '../utils/time';

function buildTaskPayload(
  uid: string,
  task: DailyTask
): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    childId: task.childId,
    childName: sanitizeString(task.childName, MAX_PROFILE_NAME_LENGTH, 'Anak'),
    title: sanitizeString(task.title, MAX_TASK_TITLE_LENGTH, 'Aktiviti harian'),
    scheduledTime: sanitizeString(
      task.scheduledTime,
      MAX_SCHEDULED_TIME_LENGTH,
      '8:00 pagi'
    ),
    completed: Boolean(task.completed),
    defaultPhotoUrl: sanitizeString(
      task.defaultPhotoUrl || PHOTO_PRESETS[2].url,
      MAX_PHOTO_URL_LENGTH,
      PHOTO_PRESETS[2].url
    ),
    defaultNotePlaceholder: sanitizeString(
      task.defaultNotePlaceholder || 'Aktiviti telah selesai dijalankan.',
      MAX_NOTE_PLACEHOLDER_LENGTH,
      'Aktiviti telah selesai dijalankan.'
    ),
    acknowledgedByParent: Boolean(task.acknowledgedByParent),
    reminderEnabled: Boolean(task.reminderEnabled),
    reminderOffsetMinutes: sanitizeReminderOffset(task.reminderOffsetMinutes),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (task.completedAt) {
    payload.completedAt = sanitizeString(
      task.completedAt,
      MAX_SCHEDULED_TIME_LENGTH
    );
  }
  if (task.completedByName) {
    payload.completedByName = sanitizeString(
      task.completedByName,
      MAX_PROFILE_NAME_LENGTH
    );
  }
  if (task.note) {
    payload.note = sanitizeString(task.note, MAX_NOTE_LENGTH);
  }
  if (task.photoUrl && !task.photoUrl.startsWith('data:')) {
    payload.photoUrl = sanitizeString(task.photoUrl, MAX_PHOTO_URL_LENGTH);
  }
  if (task.acknowledgedByName) {
    payload.acknowledgedByName = sanitizeString(
      task.acknowledgedByName,
      MAX_PROFILE_NAME_LENGTH
    );
  }
  if (task.parentReply) {
    payload.parentReply = sanitizeString(task.parentReply, MAX_REPLY_LENGTH);
  }

  return payload;
}

export async function ensureUserSeeded(user: User): Promise<void> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (snap.exists()) {
    return;
  }

  const batch = writeBatch(db);
  batch.set(userRef, {
    uid,
    displayName: sanitizeString(
      user.displayName || 'Keluarga',
      MAX_DISPLAY_NAME_LENGTH,
      'Keluarga'
    ),
    email: sanitizeString(
      user.email || 'keluarga@example.com',
      MAX_EMAIL_LENGTH,
      'keluarga@example.com'
    ),
    activeChildId: INITIAL_CHILDREN[0].id,
    activeParentId: INITIAL_PARENTS[0].id,
    seededDemo: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  for (const profile of [...INITIAL_CHILDREN, ...INITIAL_PARENTS]) {
    const profileRef = doc(db, 'users', uid, 'profiles', profile.id);
    batch.set(profileRef, {
      ownerId: uid,
      name: sanitizeString(
        profile.name,
        MAX_PROFILE_NAME_LENGTH,
        profile.role === 'child' ? 'Anak' : 'Ibu Bapa'
      ),
      role: profile.role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const task of INITIAL_DAILY_TASKS) {
    const taskRef = doc(db, 'users', uid, 'tasks', task.id);
    batch.set(taskRef, buildTaskPayload(uid, task));
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export interface FamilySnapshotCallbacks {
  onUserSelection: (
    activeChildId: string,
    activeParentId: string,
    parentPasscodeHash?: string
  ) => void;
  onProfiles: (children: FamilyProfile[], parents: FamilyProfile[]) => void;
  onTasks: (tasks: DailyTask[]) => void;
  onError: (error: Error) => void;
}

export function subscribeToFamilyData(
  uid: string,
  callbacks: FamilySnapshotCallbacks
): () => void {
  const userPath = `users/${uid}`;
  const profilesPath = `users/${uid}/profiles`;
  const tasksPath = `users/${uid}/tasks`;

  const unsubUser = onSnapshot(
    doc(db, 'users', uid),
    (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data();
      const activeChildId =
        typeof data.activeChildId === 'string'
          ? data.activeChildId
          : INITIAL_CHILDREN[0].id;
      const activeParentId =
        typeof data.activeParentId === 'string'
          ? data.activeParentId
          : INITIAL_PARENTS[0].id;
      const parentPasscodeHash =
        typeof data.parentPasscodeHash === 'string'
          ? data.parentPasscodeHash
          : undefined;
      callbacks.onUserSelection(
        activeChildId,
        activeParentId,
        parentPasscodeHash
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, userPath);
      } catch (wrapped) {
        callbacks.onError(
          wrapped instanceof Error ? wrapped : new Error(String(wrapped))
        );
      }
    }
  );

  const profilesQuery = query(
    collection(db, 'users', uid, 'profiles'),
    where('ownerId', '==', uid),
    limit(20)
  );

  const unsubProfiles = onSnapshot(
    profilesQuery,
    (snapshot) => {
      const childrenList: FamilyProfile[] = [];
      const parentsList: FamilyProfile[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const role: UserRole = data.role === 'parent' ? 'parent' : 'child';
        const profile: FamilyProfile = {
          id: docSnap.id,
          name: typeof data.name === 'string' ? data.name : 'Profil',
          role,
        };
        if (role === 'child') {
          childrenList.push(profile);
        } else {
          parentsList.push(profile);
        }
      });
      callbacks.onProfiles(childrenList, parentsList);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, profilesPath);
      } catch (wrapped) {
        callbacks.onError(
          wrapped instanceof Error ? wrapped : new Error(String(wrapped))
        );
      }
    }
  );

  const tasksQuery = query(
    collection(db, 'users', uid, 'tasks'),
    where('ownerId', '==', uid),
    limit(100)
  );

  const unsubTasks = onSnapshot(
    tasksQuery,
    (snapshot) => {
      const nextTasks: DailyTask[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const rawOffset = data.reminderOffsetMinutes;
        const reminderOffsetMinutes: ReminderOffsetMinutes =
          rawOffset === 0 ||
          rawOffset === 10 ||
          rawOffset === 15 ||
          rawOffset === 30
            ? rawOffset
            : 10;
        nextTasks.push({
          id: docSnap.id,
          childId: typeof data.childId === 'string' ? data.childId : 'child-1',
          childName:
            typeof data.childName === 'string' ? data.childName : 'Anak',
          title:
            typeof data.title === 'string' ? data.title : 'Aktiviti harian',
          scheduledTime:
            typeof data.scheduledTime === 'string'
              ? data.scheduledTime
              : '8:00 pagi',
          completed: Boolean(data.completed),
          completedAt:
            typeof data.completedAt === 'string' ? data.completedAt : undefined,
          completedByName:
            typeof data.completedByName === 'string'
              ? data.completedByName
              : undefined,
          note: typeof data.note === 'string' ? data.note : undefined,
          photoUrl:
            typeof data.photoUrl === 'string' ? data.photoUrl : undefined,
          defaultPhotoUrl:
            typeof data.defaultPhotoUrl === 'string'
              ? data.defaultPhotoUrl
              : PHOTO_PRESETS[2].url,
          defaultNotePlaceholder:
            typeof data.defaultNotePlaceholder === 'string'
              ? data.defaultNotePlaceholder
              : 'Aktiviti telah selesai dijalankan.',
          acknowledgedByParent: Boolean(data.acknowledgedByParent),
          acknowledgedByName:
            typeof data.acknowledgedByName === 'string'
              ? data.acknowledgedByName
              : undefined,
          parentReply:
            typeof data.parentReply === 'string' ? data.parentReply : undefined,
          reminderEnabled:
            typeof data.reminderEnabled === 'boolean'
              ? data.reminderEnabled
              : true,
          reminderOffsetMinutes,
        });
      });
      callbacks.onTasks(sortTasksByScheduledTime(nextTasks));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, tasksPath);
      } catch (wrapped) {
        callbacks.onError(
          wrapped instanceof Error ? wrapped : new Error(String(wrapped))
        );
      }
    }
  );

  return () => {
    unsubUser();
    unsubProfiles();
    unsubTasks();
  };
}

export async function saveParentPasscodeHashInFirestore(
  uid: string,
  passcodeHash: string
): Promise<void> {
  const cleanHash = sanitizeString(
    passcodeHash,
    MAX_PARENT_PASSCODE_HASH_LENGTH
  );
  if (!cleanHash) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      parentPasscodeHash: cleanHash,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function selectProfileInFirestore(
  uid: string,
  role: UserRole,
  profileId: string
): Promise<void> {
  if (!isValidFirestoreId(profileId)) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...(role === 'child'
        ? { activeChildId: profileId }
        : { activeParentId: profileId }),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addChildInFirestore(
  uid: string,
  name: string
): Promise<void> {
  const cleanName = sanitizeString(name, MAX_PROFILE_NAME_LENGTH);
  if (!cleanName) return;
  const childId = `child-${Date.now()}`;
  const path = `users/${uid}/profiles/${childId}`;

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', uid, 'profiles', childId), {
    ownerId: uid,
    name: cleanName,
    role: 'child',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const templateTasks = createTemplateTasksForChild(childId, cleanName, false);
  for (const task of templateTasks) {
    batch.set(
      doc(db, 'users', uid, 'tasks', task.id),
      buildTaskPayload(uid, task)
    );
  }

  batch.update(doc(db, 'users', uid), {
    activeChildId: childId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addParentInFirestore(
  uid: string,
  name: string
): Promise<void> {
  const cleanName = sanitizeString(name, MAX_PROFILE_NAME_LENGTH);
  if (!cleanName) return;
  const parentId = `parent-${Date.now()}`;
  const path = `users/${uid}/profiles/${parentId}`;

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', uid, 'profiles', parentId), {
    ownerId: uid,
    name: cleanName,
    role: 'parent',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', uid), {
    activeParentId: parentId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function renameProfileInFirestore(
  uid: string,
  role: UserRole,
  profileId: string,
  newName: string,
  tasks: DailyTask[]
): Promise<void> {
  const cleanName = sanitizeString(newName, MAX_PROFILE_NAME_LENGTH);
  if (!cleanName || !isValidFirestoreId(profileId)) return;
  const path = `users/${uid}/profiles/${profileId}`;

  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid, 'profiles', profileId), {
    name: cleanName,
    updatedAt: serverTimestamp(),
  });

  if (role === 'child') {
    for (const task of tasks) {
      if (task.childId === profileId) {
        batch.update(doc(db, 'users', uid, 'tasks', task.id), {
          childName: cleanName,
          updatedAt: serverTimestamp(),
        });
      }
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeProfileInFirestore(
  uid: string,
  role: UserRole,
  profileId: string,
  nextActiveId: string | null,
  tasks: DailyTask[]
): Promise<void> {
  if (!isValidFirestoreId(profileId)) return;
  const path = `users/${uid}/profiles/${profileId}`;

  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', uid, 'profiles', profileId));

  if (role === 'child') {
    for (const task of tasks) {
      if (task.childId === profileId) {
        batch.delete(doc(db, 'users', uid, 'tasks', task.id));
      }
    }
    if (nextActiveId && isValidFirestoreId(nextActiveId)) {
      batch.update(doc(db, 'users', uid), {
        activeChildId: nextActiveId,
        updatedAt: serverTimestamp(),
      });
    }
  } else if (nextActiveId && isValidFirestoreId(nextActiveId)) {
    batch.update(doc(db, 'users', uid), {
      activeParentId: nextActiveId,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function completeTaskInFirestore(
  uid: string,
  taskId: string,
  completedAt: string,
  completedByName: string
): Promise<void> {
  if (!isValidFirestoreId(taskId)) return;
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      completed: true,
      completedAt: sanitizeString(
        completedAt,
        MAX_SCHEDULED_TIME_LENGTH,
        '8:00 pagi'
      ),
      completedByName: sanitizeString(
        completedByName,
        MAX_PROFILE_NAME_LENGTH,
        'Anak'
      ),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleAcknowledgeInFirestore(
  uid: string,
  task: DailyTask,
  activeParentName: string,
  parentReply?: string
): Promise<void> {
  if (!isValidFirestoreId(task.id)) return;
  const path = `users/${uid}/tasks/${task.id}`;
  const cleanParentName = sanitizeString(
    activeParentName,
    MAX_PROFILE_NAME_LENGTH,
    'Ibu Bapa'
  );

  try {
    if (typeof parentReply === 'string') {
      const trimmedReply = sanitizeString(parentReply, MAX_REPLY_LENGTH);
      await updateDoc(doc(db, 'users', uid, 'tasks', task.id), {
        acknowledgedByParent: true,
        acknowledgedByName: cleanParentName,
        parentReply: trimmedReply ? trimmedReply : deleteField(),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const nextAck = !task.acknowledgedByParent;
    await updateDoc(doc(db, 'users', uid, 'tasks', task.id), {
      acknowledgedByParent: nextAck,
      acknowledgedByName: nextAck ? cleanParentName : deleteField(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addTasksInFirestore(
  uid: string,
  eligibleChildren: FamilyProfile[],
  title: string,
  scheduledTime: string,
  reminderEnabled: boolean,
  reminderOffsetMinutes: ReminderOffsetMinutes,
  defaultPhotoUrl?: string,
  defaultNotePlaceholder?: string
): Promise<void> {
  if (eligibleChildren.length === 0) return;
  const cleanTitle = sanitizeString(title, MAX_TASK_TITLE_LENGTH);
  const cleanTime = sanitizeString(
    scheduledTime,
    MAX_SCHEDULED_TIME_LENGTH,
    '5:00 petang'
  );
  if (!cleanTitle) return;

  const fallbackPreset = sanitizeString(
    defaultPhotoUrl || PHOTO_PRESETS[2].url,
    MAX_PHOTO_URL_LENGTH,
    PHOTO_PRESETS[2].url
  );
  const notePlaceholder = sanitizeString(
    defaultNotePlaceholder || `Aktiviti "${cleanTitle}" telah selesai dijalankan.`,
    MAX_NOTE_PLACEHOLDER_LENGTH
  );

  const batch = writeBatch(db);
  const baseTs = Date.now();
  eligibleChildren.forEach((child, idx) => {
    const taskId = `task-${baseTs}-${idx}`;
    const newTask: DailyTask = {
      id: taskId,
      childId: child.id,
      childName: child.name,
      title: cleanTitle,
      scheduledTime: cleanTime,
      completed: false,
      defaultPhotoUrl: fallbackPreset,
      defaultNotePlaceholder: notePlaceholder,
      acknowledgedByParent: false,
      reminderEnabled,
      reminderOffsetMinutes: sanitizeReminderOffset(reminderOffsetMinutes),
    };
    batch.set(
      doc(db, 'users', uid, 'tasks', taskId),
      buildTaskPayload(uid, newTask)
    );
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/tasks`);
  }
}

export async function updateTaskInFirestore(
  uid: string,
  taskId: string,
  title: string,
  scheduledTime: string,
  reminderEnabled: boolean,
  reminderOffsetMinutes: ReminderOffsetMinutes
): Promise<void> {
  if (!isValidFirestoreId(taskId)) return;
  const cleanTitle = sanitizeString(title, MAX_TASK_TITLE_LENGTH);
  const cleanTime = sanitizeString(scheduledTime, MAX_SCHEDULED_TIME_LENGTH);
  if (!cleanTitle || !cleanTime) return;

  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      title: cleanTitle,
      scheduledTime: cleanTime,
      reminderEnabled,
      reminderOffsetMinutes: sanitizeReminderOffset(reminderOffsetMinutes),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateReminderInFirestore(
  uid: string,
  taskId: string,
  reminderEnabled: boolean,
  reminderOffsetMinutes: ReminderOffsetMinutes
): Promise<void> {
  if (!isValidFirestoreId(taskId)) return;
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      reminderEnabled,
      reminderOffsetMinutes: sanitizeReminderOffset(reminderOffsetMinutes),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTaskInFirestore(
  uid: string,
  taskId: string
): Promise<void> {
  if (!isValidFirestoreId(taskId)) return;
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resetDemoInFirestore(
  uid: string,
  existingProfiles: FamilyProfile[],
  existingTasks: DailyTask[]
): Promise<void> {
  const path = `users/${uid}`;

  if (existingTasks.length > 0 || existingProfiles.length > 0) {
    const deleteBatch = writeBatch(db);
    for (const task of existingTasks) {
      deleteBatch.delete(doc(db, 'users', uid, 'tasks', task.id));
    }
    for (const profile of existingProfiles) {
      deleteBatch.delete(doc(db, 'users', uid, 'profiles', profile.id));
    }
    try {
      await deleteBatch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  const createBatch = writeBatch(db);
  for (const profile of [...INITIAL_CHILDREN, ...INITIAL_PARENTS]) {
    createBatch.set(doc(db, 'users', uid, 'profiles', profile.id), {
      ownerId: uid,
      name: sanitizeString(profile.name, MAX_PROFILE_NAME_LENGTH),
      role: profile.role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const task of INITIAL_DAILY_TASKS) {
    createBatch.set(
      doc(db, 'users', uid, 'tasks', task.id),
      buildTaskPayload(uid, task)
    );
  }

  createBatch.update(doc(db, 'users', uid), {
    activeChildId: INITIAL_CHILDREN[0].id,
    activeParentId: INITIAL_PARENTS[0].id,
    seededDemo: true,
    updatedAt: serverTimestamp(),
  });

  try {
    await createBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
