/**
 * Payload-First Security TDD specification & verifier for SemakHarian Firestore Rules.
 * Covers all 12 adversarial payloads ("Dirty Dozen") defined in security_spec.md.
 */

export interface AuthContext {
  uid: string;
  emailVerified: boolean;
}

export interface DirtyDozenCase {
  id: number;
  name: string;
  auth: AuthContext | null;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  existing?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read/Write',
    auth: null,
    operation: 'get',
    path: '/users/userA',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Spoof',
    auth: { uid: 'userA', emailVerified: false },
    operation: 'create',
    path: '/users/userA',
    payload: {
      uid: 'userA',
      displayName: 'User A',
      email: 'usera@example.com',
      activeChildId: 'child-1',
      activeParentId: 'parent-1',
      seededDemo: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-User PII Leak',
    auth: { uid: 'userB', emailVerified: true },
    operation: 'get',
    path: '/users/userA',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-User Profile/Task Tampering',
    auth: { uid: 'userB', emailVerified: true },
    operation: 'create',
    path: '/users/userA/tasks/task-1',
    payload: {
      ownerId: 'userB',
      childId: 'child-1',
      childName: 'Anak 1',
      title: 'Hack task',
      scheduledTime: '8:00 pagi',
      completed: false,
      defaultPhotoUrl: '/src/assets/images/math_homework_1797310050736.jpg',
      defaultNotePlaceholder: 'Done',
      acknowledgedByParent: false,
      reminderEnabled: true,
      reminderOffsetMinutes: 10,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Blanket List Scraping',
    auth: { uid: 'userB', emailVerified: true },
    operation: 'list',
    path: '/users/userA/tasks',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow / Ghost Field Injection',
    auth: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: '/users/userA/profiles/child-1',
    payload: {
      ownerId: 'userA',
      name: 'Anak 1',
      role: 'child',
      isAdmin: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'ID Poisoning Attack',
    auth: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: '/users/userA/tasks/task$bad!',
    payload: {
      ownerId: 'userA',
      childId: 'child-1',
      childName: 'Anak 1',
      title: 'Valid title',
      scheduledTime: '8:00 pagi',
      completed: false,
      defaultPhotoUrl: '/src/assets/images/math_homework_1797310050736.jpg',
      defaultNotePlaceholder: 'Done',
      acknowledgedByParent: false,
      reminderEnabled: true,
      reminderOffsetMinutes: 10,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Orphaned Task Creation',
    auth: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: '/users/userA/tasks/task-orphan',
    payload: {
      ownerId: 'userA',
      childId: 'nonexistent-child',
      childName: 'Ghost',
      title: 'Orphan task',
      scheduledTime: '8:00 pagi',
      completed: false,
      defaultPhotoUrl: '/src/assets/images/math_homework_1797310050736.jpg',
      defaultNotePlaceholder: 'Done',
      acknowledgedByParent: false,
      reminderEnabled: true,
      reminderOffsetMinutes: 10,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Timestamp Spoofing',
    auth: { uid: 'userA', emailVerified: true },
    operation: 'create',
    path: '/users/userA/profiles/child-2',
    payload: {
      ownerId: 'userA',
      name: 'Anak 2',
      role: 'child',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Role Escalation / Immutable Field Mutation',
    auth: { uid: 'userA', emailVerified: true },
    operation: 'update',
    path: '/users/userA/profiles/child-1',
    existing: {
      ownerId: 'userA',
      name: 'Anak 1',
      role: 'child',
    },
    payload: {
      ownerId: 'userA',
      name: 'Anak 1',
      role: 'parent',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Terminal Completion Reversal',
    auth: { uid: 'userA', emailVerified: true },
    operation: 'update',
    path: '/users/userA/tasks/task-1',
    existing: {
      ownerId: 'userA',
      childId: 'child-1',
      completed: true,
      completedAt: '7:30 pagi',
    },
    payload: {
      completed: false,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Value Poisoning / Oversized Payload',
    auth: { uid: 'userA', emailVerified: true },
    operation: 'update',
    path: '/users/userA/tasks/task-1',
    existing: {
      ownerId: 'userA',
      childId: 'child-1',
      completed: true,
    },
    payload: {
      parentReply: 'x'.repeat(500),
      reminderOffsetMinutes: 99,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
];
