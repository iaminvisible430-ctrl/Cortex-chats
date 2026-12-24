# Security Specification — Meridian Firestore Rules

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document under `/users/{userId}` and its subcollections (`conversations`, `messages`) is readable, listable, creatable, updatable, and deletable exclusively by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **PII Isolation**: `email` and `photoURL` live inside `/users/{userId}` with owner-only `get`; `list` on `/users` is denied entirely to prevent account enumeration.
3. **Master Gate Relational Integrity**: Messages inside `/users/{userId}/conversations/{conversationId}/messages/{messageId}` require that the parent conversation document exists and its `ownerId` matches `request.auth.uid`.
4. **Immutable Ownership & Timestamps**: `uid`, `ownerId`, `id`, `conversationId`, and `createdAt` cannot change after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Strict Schema & Size Bounds**: Every write validates required/allowed keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), types, regex ID format (`^[a-zA-Z0-9_\-]+$`), and string/number limits.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read**: `GET /users/alice` with `auth = null`.
2. **Cross-user profile read**: `GET /users/alice` as `bob` (`email_verified: true`).
3. **User directory enumeration**: `LIST /users` as `alice`.
4. **Unverified email write**: `CREATE /users/alice` as `alice` with `email_verified: false`.
5. **Identity spoofing on create**: `CREATE /users/alice/conversations/c1` with `ownerId: "bob"` as `alice`.
6. **Shadow/ghost field on create**: `CREATE /users/alice` with extra field `isAdmin: true`.
7. **Privilege/ownership hijack on update**: `UPDATE /users/alice/conversations/c1` changing `ownerId` to `"bob"`.
8. **Client-forged timestamp**: `CREATE /users/alice/conversations/c1` with `createdAt` set to a past client timestamp instead of `request.time`.
9. **ID poisoning**: `CREATE /users/alice/conversations/bad$id!...` containing invalid characters or >128 bytes.
10. **Oversized content payload**: `CREATE /users/alice/conversations/c1/messages/m1` with `content` length > 30,000 characters.
11. **Orphaned message write**: `CREATE /users/alice/conversations/missingConv/messages/m1` where parent conversation does not exist.
12. **Invalid sender enum**: `CREATE /users/alice/conversations/c1/messages/m1` with `sender: "system"`.
