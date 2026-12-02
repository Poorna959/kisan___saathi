# Kisan Saathi — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict PII Ownership**: `users/{userId}` contains private farmer PII (`email`, `pmKisanId`, `village`). Only the authenticated user where `request.auth.uid == userId` may read, create, update, or delete their profile.
2. **Master Gate Parent Existence**: Subcollection records (`plots`, `advisories`, `conversations`) cannot be created or updated unless the parent `/users/{userId}` document exists and `request.auth.uid == userId`.
3. **Verified Email Writes**: All write operations require `request.auth.token.email_verified == true`.
4. **Immutable Ownership & Creation Timestamps**: `uid` / `ownerId` and `createdAt` can never be altered after creation. All `createdAt` and `updatedAt` timestamps must equal `request.time`.
5. **Terminal State Locking**: Once an advisory reaches `status == 'archived'`, no further mutations are permitted.
6. **Bounded Volumetric Limits**: Every string field enforces exact `maxLength` bounds matching `firebase-blueprint.json`, every array (`actionSteps`) enforces `size() <= 8`, and every single-document path ID enforces `isValidId()`.
7. **Query Enforcer**: Every `allow list` validates `resource.data.ownerId == request.auth.uid` without `get()` or `exists()` calls.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Cross-User Profile Read**: User B attempts `get` on `/users/userA`.
2. **Unverified Email Write**: User with `email_verified: false` attempts `create` on `/users/userA`.
3. **Shadow Field Injection (Profile)**: User A creates `/users/userA` with extra ghost key `isAdmin: true`.
4. **Identity Spoofing (Plot)**: User A creates `/users/userA/plots/plot1` with `ownerId: "userB"`.
5. **Orphaned Subcollection Write**: User A creates `/users/userA/plots/plot1` before parent `/users/userA` exists.
6. **ID Poisoning**: User A writes `/users/userA/plots/../../malicious$id` or a 200-char ID.
7. **Timestamp Forgery**: User A creates a plot with client-supplied `createdAt: "2020-01-01"` instead of `request.time`.
8. **Immutable Field Tampering**: User A updates `/users/userA/plots/plot1` changing `createdAt` or `ownerId`.
9. **Value Poisoning on Allowed Update Key**: User A updates `ndvi` to `999` (out of `[0, 1]`) or `name` to a 500-char string.
10. **Terminal State Bypass**: User A updates an advisory whose existing `status` is `'archived'` back to `'active'`.
11. **Unbounded Array Exhaustion**: User A creates an AI conversation entry with 15 `actionSteps` (exceeds max 8).
12. **Blanket Collection Listing**: User B attempts `list` on `/users/userA/plots` or `/users`.
