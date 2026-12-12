# SiLPJ BOS Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Authorized Sessions (Anonymous + Verified Accounts)**: All operations require `request.auth != null` AND either `request.auth.token.firebase.sign_in_provider == 'anonymous'` (explicitly supported for instant login-free device sync) or `request.auth.token.email_verified == true`.
2. **Workspace Membership & JoinKey Gate**: Cross-device access to `/workspaces/{workspaceId}` and its subcollections requires verified membership in `/workspaces/{workspaceId}/members/{request.auth.uid}` (or being `ownerId`). Joining a workspace as an `editor` requires presenting the exact 16–64 char `joinKey` matching the parent workspace document.
3. **Path Variable Hardening**: Every single-document ID (`userId`, `workspaceId`, `memberId`, `itemId`, `txId`, `honorId`, `staffId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
4. **Immutable Ownership, JoinKey & Temporal Integrity**: `ownerId`, `joinKey`, `workspaceId`, `createdBy`, and `createdAt` cannot be changed after creation. `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
5. **Schema & Volumetric Bounds**: All fields are strictly allowlisted with `hasAll` / `hasOnly` on create, `affectedKeys().hasOnly(...)` on update, numeric non-negativity checks, enum checks, regex patterns, and bounded string `.size()` constraints.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Write**: Request with `request.auth == null` trying to create `/workspaces/ws-1`.
2. **Unverified Non-Anonymous Email Spoof**: Request with `uid = 'userA'`, `sign_in_provider = 'password'`, `email_verified = false` trying to create `/workspaces/ws-1`.
3. **Wrong JoinKey Hijack**: Anonymous device `anonB` attempting to join `/workspaces/ws-1/members/anonB` with wrong `joinKey`.
4. **Cross-Tenant Subcollection Write**: Device `anonB` (not a member of `ws-1`) attempting to create `/workspaces/ws-1/transactions/tx-1`.
5. **Orphaned Subcollection Write**: Device `anonA` attempting to create `/workspaces/nonexistent/budgetItems/item-1` before `/workspaces/nonexistent` exists.
6. **Shadow / Ghost Field Injection**: Member `anonA` attempting to create or update a `budgetItems` doc with an unexpected field `isAdmin: true`.
7. **Immutable `joinKey` / `ownerId` Tampering**: Member `anonB` attempting to update `/workspaces/ws-1` to overwrite `ownerId` or `joinKey`.
8. **Timestamp Forgery on Create**: Member `anonA` sending a hardcoded client timestamp string instead of `request.time` for `createdAt`.
9. **Immutable `createdAt` / `createdBy` Tampering**: Member attempting to alter `createdAt` or `createdBy` during an `update` on a `transactions` doc.
10. **Path ID Poisoning**: Member attempting to write `/workspaces/ws-1/transactions/bad.id$chars`.
11. **Value / Type Poisoning**: Member attempting to write `nominal: -5000`, `triwulan: 9`, or `uraian` > 600 chars.
12. **Unfiltered Collection List Scraping**: Unauthorized user attempting `list` on `/workspaces` or `/workspaces/ws-1/transactions` without membership.
