# Security Specification — EL KAROZ MEDIA Portal

## 1. Data Invariants
1. **PII Isolation**: Applicant records (`/applicants/{applicantId}`) contain PII (phone, whatsapp, email, residence, bio). Only verified admins may `get`, `list`, `update`, or `delete` applicant documents. Public visitors may only `create` a new applicant document.
2. **Initial Status & Notes Lock**: Upon public creation, `application_status` MUST equal `'جديد'` and `admin_notes` MUST be empty (`''`). Applicants cannot pre-approve themselves or inject administrative notes.
3. **Temporal Integrity**: `submission_date`, `updated_at`, and `created_at` MUST equal `request.time` on creation, and `submission_date` is immutable on updates.
4. **Strict Schema Enforcement**: Every collection enforces `hasAll(...)` and `hasOnly(...)` key allowlists plus `.size()` limits on all strings, maps, and arrays to prevent shadow fields and payload bloat.
5. **Verified Admin Gate**: Admin checks require `request.auth != null && request.auth.token.email_verified == true` AND either the primary owner email (`besho0osabry@gmail.com`) or an existing document in `/admins/{request.auth.uid}`.
6. **Immutable Audit Trail**: `/audit_logs/{logId}` allows `read` and `create` only for verified admins with `actor_uid == request.auth.uid`, and forbids all updates and deletes.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Applicant List**: Unauthenticated `list` on `/applicants` -> `PERMISSION_DENIED`.
2. **Non-Admin Authenticated Get**: Signed-in non-admin user attempts `get` on `/applicants/KRZ-2026-0001` -> `PERMISSION_DENIED`.
3. **Self-Approved Status on Create**: Public `create` with `application_status: 'مقبول'` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Public `create` adding `isVerified: true` -> `PERMISSION_DENIED`.
5. **Admin Notes Spoofing on Create**: Public `create` with non-empty `admin_notes` -> `PERMISSION_DENIED`.
6. **Timestamp Spoofing**: Public `create` with backdated `submission_date` != `request.time` -> `PERMISSION_DENIED`.
7. **Invalid Department Enum**: Public `create` with `department: 'invalid_dept'` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Public `create` with oversized or special-char `applicantId` (e.g., `../../evil`) -> `PERMISSION_DENIED`.
9. **Denial-of-Wallet String Bloat**: Public `create` with 100KB `bio` string -> `PERMISSION_DENIED`.
10. **Self-Promotion to Admin**: Non-admin user attempts `create` on `/admins/{uid}` -> `PERMISSION_DENIED`.
11. **Unverified Email Spoofing**: Admin email with `email_verified: false` attempts `list` on `/applicants` -> `PERMISSION_DENIED`.
12. **Audit Log Tampering**: Even an admin attempts `update` or `delete` on `/audit_logs/{logId}` -> `PERMISSION_DENIED`.
