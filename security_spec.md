# CraftCV Security Specification

## 1. Data Invariants
1. Every document in `resumes`, `coverLetters`, and `jobApplications` MUST carry `ownerId == request.auth.uid` on creation, and `ownerId` is immutable on update.
2. Users may only read or write their own `/users/{userId}` document; `list` on `/users` is strictly denied to prevent PII enumeration.
3. All `list` queries on `resumes`, `coverLetters`, and `jobApplications` MUST be constrained in rules by `resource.data.ownerId == request.auth.uid`.
4. All document IDs (`userId`, `resumeId`, `coverLetterId`, `jobId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
5. `createdAt` must equal `request.time` on creation and remain immutable on update; `updatedAt` must equal `request.time` on creation and update.
6. Every write requires `request.auth != null && request.auth.token.email_verified == true`.
7. No shadow/extra fields are allowed on any document (`keys().hasAll(...) && keys().hasOnly(...)`).
8. All arrays (`experience`, `education`, `skills`, `projects`, `languages`, `certifications`, `sectionOrder`, `hiddenSections`) are strictly bounded in size and first-element type-checked.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated create on `/resumes/res_1` -> `PERMISSION_DENIED`
2. Unverified email user creating `/resumes/res_1` -> `PERMISSION_DENIED`
3. Spoofed `ownerId` (`ownerId != request.auth.uid`) on `/resumes/res_1` -> `PERMISSION_DENIED`
4. Cross-user `get` on `/users/other_uid` -> `PERMISSION_DENIED`
5. Blanket `list` on `/users` -> `PERMISSION_DENIED`
6. Unfiltered `list` on `/resumes` without `where('ownerId', '==', uid)` -> `PERMISSION_DENIED`
7. Shadow field injection (`isAdmin: true`) on `/users/{uid}` create -> `PERMISSION_DENIED`
8. Self-upgrading or mutating `uid` or `createdAt` on `/users/{uid}` update -> `PERMISSION_DENIED`
9. Client-forged `createdAt` / `updatedAt` timestamp (not `request.time`) -> `PERMISSION_DENIED`
10. Oversized ID poisoning (`resumeId` > 128 chars or containing invalid chars) -> `PERMISSION_DENIED`
11. Unbounded array poisoning (`skills` array > 50 items or wrong element type) -> `PERMISSION_DENIED`
12. Invalid `status` enum value on `/jobApplications/{jobId}` (`status: 'hacked'`) -> `PERMISSION_DENIED`
