# SiLPJ BOS Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership & Email Verification**: Only authenticated users with `request.auth.token.email_verified == true` may read or write their own `/users/{userId}` and `/workspaces/{workspaceId}` documents (`ownerId == request.auth.uid`).
2. **Master Gate Integrity**: Every subcollection document under `/workspaces/{workspaceId}` (`budgetItems`, `transactions`, `honorRecipients`) requires parent workspace ownership verification via `get(/databases/$(database)/documents/workspaces/$(workspaceId)).data.ownerId == request.auth.uid` as well as `ownerId == request.auth.uid` matching `request.auth.uid`.
3. **Path Variable Hardening**: Every single-document ID (`userId`, `workspaceId`, `itemId`, `txId`, `honorId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
4. **Immutable Ownership & Temporal Integrity**: `ownerId` and `createdAt` cannot be changed after creation. `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
5. **Schema & Volumetric Bounds**: All fields are strictly allowlisted with `hasAll` / `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, numeric non-negativity checks, enum checks, regex patterns, and bounded string `.size()` constraints.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unverified Email Spoof**: Request with `request.auth.uid = 'userA'` and `email_verified = false` trying to create `/workspaces/userA`.
2. **Identity Spoofing on Create**: User `userA` attempting to create `/workspaces/userA` with `ownerId: 'userB'`.
3. **Cross-Tenant Subcollection Write**: User `userB` attempting to create `/workspaces/userA/transactions/tx-1` even with `ownerId: 'userB'`.
4. **Orphaned Subcollection Write**: User `userA` attempting to create `/workspaces/nonexistent/budgetItems/item-1` before `/workspaces/nonexistent` exists.
5. **Shadow / Ghost Field Injection**: User `userA` attempting to create or update a `budgetItems` doc with an unexpected field `isAdmin: true` or `extraField: 'x'`.
6. **Immutable `ownerId` Hijack**: User `userA` attempting to update `/workspaces/userA` to change `ownerId` to `'userB'`.
7. **Timestamp Forgery on Create**: User `userA` sending a hardcoded client timestamp string/millis instead of `request.time` for `createdAt`.
8. **Immutable `createdAt` Tampering**: User `userA` attempting to alter `createdAt` during an `update` on a `transactions` doc.
9. **Path ID Poisoning**: User `userA` attempting to write `/workspaces/userA/transactions/bad.id$with/chars` or an ID exceeding 128 characters.
10. **Value / Type Poisoning**: User `userA` attempting to write `nominal: -5000` or `triwulan: 9` or `uraian` longer than 600 chars into `/workspaces/userA/transactions/tx-1`.
11. **PII Cross-User Read**: User `userB` attempting `get` on `/users/userA`.
12. **Unfiltered Collection List Scraping**: User `userB` attempting `list` on `/workspaces` without `where('ownerId', '==', 'userB')`.
