# Security Specification: Haru Daybook (하루공책)

## 1. Data Invariants
1. **Owner-Only User Profile**: `/users/{userId}` can only be read or written by the authenticated, email-verified user whose `request.auth.uid == userId`. Listing `/users` is strictly denied.
2. **Master Gate Membership**: Every subcollection document under `/families/{familyId}/...` (`tasks`, `studyLogs`, `pomodoroLogs`, `dayNotes`, `members`) requires membership verified against `/families/{familyId}/members/$(request.auth.uid)`.
3. **Atomic Family Creation & Invite Verification**: Creating `/families/{familyId}` requires simultaneous creation of `/families/{familyId}/members/$(request.auth.uid)` via `existsAfter()`. Joining a family requires providing a valid `inviteCode` matching `getAfter(/databases/$(database)/documents/families/$(familyId)).data.inviteCode`.
4. **Non-Enumerable Invite Codes**: `/inviteLookup/{inviteCode}` strictly denies `list` queries (`allow list: if false`) so attackers cannot enumerate family invite codes.
5. **Immutable Identity & Server Timestamps**: `ownerId`, `authorId`, `createdAt`, `joinedAt`, `familyId`, and document IDs are immutable after creation. All `createdAt` / `updatedAt` timestamps must equal `request.time`.
6. **Strict Schema & Bounds**: Every string has bounded `.size()`, every enum is allowlisted, every numeric duration/goal has min/max bounds, and `keys().hasAll(...) && keys().hasOnly(...)` blocks shadow fields on create while `affectedKeys().hasOnly(...)` restricts update actions.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Reading `/families/fam1/tasks` with `auth == null`.
2. **Unverified Email Write**: Creating `/users/u1` with `auth.token.email_verified == false`.
3. **User Profile Enumeration**: Running a `list` query on `/users`.
4. **Invite Code Enumeration**: Running a `list` query on `/inviteLookup`.
5. **Cross-Family Task Read**: User B (not a member of `fam1`) reading `/families/fam1/tasks/t1`.
6. **Identity Spoofing on Task Create**: Member A creating a task with `authorId: "someone_else"`.
7. **Shadow Field Injection on Create**: Member A creating a study log with an unexpected extra key `{ ..., isAdmin: true }`.
8. **Fake Timestamp Forgery**: Creating a task with `createdAt` set to a client-chosen past date instead of `request.time`.
9. **ID Poisoning**: Creating `/families/fam1/tasks/invalid$id..with..dots` or a 200-char ID.
10. **Invite Code Bypass on Member Join**: User B attempting to create `/families/fam1/members/userB` with wrong `inviteCode: "GUESS1"`.
11. **Immutable Owner Tampering**: Non-owner or owner trying to change `ownerId` or `createdAt` on `/families/fam1`.
12. **Out-of-Bounds / Type Poisoning**: Creating a `studyLog` with `minutes: 99999` or `subject: "hacked"` or updating `completed` to `"yes"` (string instead of boolean).
