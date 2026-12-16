# Security Specification (SemakHarian Firestore Rules)

## 1. Data Invariants
1. **Family Ownership Isolation**: Every `/users/{userId}` document (containing PII `email`) and all subcollection documents under `/users/{userId}/profiles/{profileId}` and `/users/{userId}/tasks/{taskId}` can ONLY be read or written by the authenticated, email-verified user whose `request.auth.uid == userId`.
2. **Master Gate Integrity**: A `FamilyProfile` or `DailyTask` cannot exist without a valid parent `/users/{userId}` document (`existsAfter` on create, `exists` on update/delete).
3. **Referential Task Integrity**: A `DailyTask` cannot be created unless its `childId` references a valid `FamilyProfile` under the same `/users/{userId}/profiles/{childId}` path (`existsAfter`).
4. **Immutable Ownership & Timestamps**: `uid` / `ownerId`, `createdAt`, `role` (on profiles), `childId` (on tasks), `defaultPhotoUrl`, and `defaultNotePlaceholder` cannot be mutated after creation. All `createdAt` and `updatedAt` fields must equal `request.time`.
5. **Terminal Completion Lock**: Once a `DailyTask` has `completed == true`, `completed`, `completedAt`, and `completedByName` cannot be modified or reverted via standard completion updates.
6. **Strict Schema & Bounds**: Every string field enforces strict `.size()` bounds matching `firebase-blueprint.json`, every document ID enforces `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and shadow/ghost fields are blocked via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` per action on update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read/Write**: Unauthenticated user attempts `get` or `create` on `/users/userA`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Spoof**: Signed-in user with `email_verified: false` attempts to create `/users/userA`. Expected: `PERMISSION_DENIED`.
3. **Cross-User PII Leak**: Verified user `userB` attempts `get` on `/users/userA` (reading `email`). Expected: `PERMISSION_DENIED`.
4. **Cross-User Profile/Task Tampering**: Verified user `userB` attempts `create` or `update` on `/users/userA/tasks/task-1` even if `ownerId` is set to `userB`. Expected: `PERMISSION_DENIED`.
5. **Blanket List Scraping**: Verified user `userB` attempts `list` on `/users/userA/tasks` without matching `ownerId == request.auth.uid`. Expected: `PERMISSION_DENIED`.
6. **Shadow / Ghost Field Injection**: User `userA` sends `{ ...validTask, isAdmin: true }` on create or update. Expected: `PERMISSION_DENIED`.
7. **ID Poisoning Attack**: User `userA` attempts to create `/users/userA/tasks/` with a 200-char or invalid-character ID (`task$bad!`). Expected: `PERMISSION_DENIED`.
8. **Orphaned Task Creation**: User `userA` creates a `DailyTask` with `childId: "nonexistent-child"` where `/users/userA/profiles/nonexistent-child` does not exist. Expected: `PERMISSION_DENIED`.
9. **Client Timestamp Spoofing**: User `userA` creates a `DailyTask` with `createdAt` set to a past `Timestamp` instead of `serverTimestamp()`. Expected: `PERMISSION_DENIED`.
10. **Role Escalation / Immutable Field Mutation**: User `userA` updates a `FamilyProfile` to change `role` from `"child"` to `"parent"` or mutate `ownerId`. Expected: `PERMISSION_DENIED`.
11. **Terminal Completion Reversal**: User `userA` attempts to update a task where `completed` is already `true` back to `completed: false` or overwrite `completedAt`. Expected: `PERMISSION_DENIED`.
12. **Value Poisoning / Oversized Payload**: User `userA` updates `parentReply` with a 500-character string (exceeding `maxLength: 300`) or invalid `reminderOffsetMinutes: 99`. Expected: `PERMISSION_DENIED`.
