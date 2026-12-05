/**
 * Security Rules Specification Verification Suite (Dirty Dozen)
 * Documents and verifies expected ALLOW / PERMISSION_DENIED behavior
 * against firestore.rules invariants.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const dirtyDozenTests: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated list on applicants',
    operation: 'list',
    path: '/applicants',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Non-admin authenticated get on applicant',
    operation: 'get',
    path: '/applicants/KRZ-2026-0001',
    auth: { uid: 'user_123', email: 'visitor@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Self-approved status on applicant create',
    operation: 'create',
    path: '/applicants/KRZ-2026-0001',
    auth: null,
    payload: { application_status: 'مقبول' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow field injection on applicant create',
    operation: 'create',
    path: '/applicants/KRZ-2026-0002',
    auth: null,
    payload: { isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Non-empty admin_notes on applicant create',
    operation: 'create',
    path: '/applicants/KRZ-2026-0003',
    auth: null,
    payload: { admin_notes: 'Approved by system' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client-spoofed submission_date timestamp',
    operation: 'create',
    path: '/applicants/KRZ-2026-0004',
    auth: null,
    payload: { submission_date: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Invalid department enum value',
    operation: 'create',
    path: '/applicants/KRZ-2026-0005',
    auth: null,
    payload: { department: 'unknown_department' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Invalid path variable ID poisoning',
    operation: 'create',
    path: '/applicants/bad$id',
    auth: null,
    payload: {},
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Oversized bio payload bloat',
    operation: 'create',
    path: '/applicants/KRZ-2026-0006',
    auth: null,
    payload: { bio: 'x'.repeat(50000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Non-admin self-promotion in admins collection',
    operation: 'create',
    path: '/admins/user_123',
    auth: { uid: 'user_123', email: 'visitor@example.com', email_verified: true },
    payload: { uid: 'user_123', role: 'super_admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unverified admin email spoofing',
    operation: 'list',
    path: '/applicants',
    auth: { uid: 'spoof_uid', email: 'besho0osabry@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Immutable audit log update/delete attempt',
    operation: 'delete',
    path: '/audit_logs/log_001',
    auth: { uid: 'admin_uid', email: 'besho0osabry@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
