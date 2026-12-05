import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { DEFAULT_PORTAL_CONFIG, PRIMARY_ADMIN_EMAIL } from '../data/defaultConfig';
import {
  AdminUserRecord,
  ApplicantRecord,
  AuditLogRecord,
  DepartmentKey,
  FIELD_LIMITS,
  PortalConfig,
} from '../types/portal';
import { db, handleFirestoreError, OperationType } from './firebase';

function clampString(val: unknown, max: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, max);
}

export function generateApplicantId(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `KRZ-${yy}${mm}${dd}-${suffix}`;
}

export async function fetchPortalConfig(): Promise<PortalConfig> {
  const path = 'settings/portal_config';
  try {
    const snap = await getDoc(doc(db, 'settings', 'portal_config'));
    if (!snap.exists()) {
      return DEFAULT_PORTAL_CONFIG;
    }
    const data = snap.data() as Partial<PortalConfig>;
    return {
      ...DEFAULT_PORTAL_CONFIG,
      ...data,
      departments: {
        ...DEFAULT_PORTAL_CONFIG.departments,
        ...(data.departments || {}),
      },
      required_fields: {
        ...DEFAULT_PORTAL_CONFIG.required_fields,
        ...(data.required_fields || {}),
      },
      custom_questions: Array.isArray(data.custom_questions)
        ? data.custom_questions
        : DEFAULT_PORTAL_CONFIG.custom_questions,
      statuses:
        Array.isArray(data.statuses) && data.statuses.length > 0
          ? data.statuses
          : DEFAULT_PORTAL_CONFIG.statuses,
    };
  } catch (error) {
    console.warn('Falling back to default config due to read error:', error);
    return DEFAULT_PORTAL_CONFIG;
  }
}

export async function savePortalConfig(
  config: PortalConfig,
  actor: User
): Promise<void> {
  const path = 'settings/portal_config';
  const payload = {
    service_name: clampString(config.service_name, 150) || DEFAULT_PORTAL_CONFIG.service_name,
    service_subtitle: clampString(config.service_subtitle, 250),
    logo_url: clampString(config.logo_url, 500),
    contact_email: clampString(config.contact_email, 160),
    contact_phone: clampString(config.contact_phone, 40),
    contact_address: clampString(config.contact_address, 250),
    confirmation_message: clampString(config.confirmation_message, 1500),
    departments: config.departments,
    custom_questions: config.custom_questions.slice(0, 50),
    required_fields: config.required_fields,
    statuses: config.statuses.slice(0, 20),
    updated_at: serverTimestamp(),
    updated_by: actor.email || actor.uid,
  };

  try {
    await setDoc(doc(db, 'settings', 'portal_config'), payload);
    await writeAuditLog(
      {
        action: 'UPDATE_SETTINGS',
        target_id: 'portal_config',
        target_label: 'إعدادات النظام والنموذج',
        details: 'تم تحديث إعدادات الخدمة أو القطاعات أو الأسئلة المخصصة.',
      },
      actor
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface SubmitApplicantInput {
  full_name: string;
  phone: string;
  whatsapp: string;
  email: string;
  governorate: string;
  birth_date: string;
  education: string;
  occupation: string;
  previous_service: string;
  department: DepartmentKey;
  specialization: string;
  other_specialization: string;
  skills: string;
  software_tools: string;
  experience: string;
  weekly_hours: string;
  availability: string;
  bio: string;
  motivation: string;
  portfolio_url: string;
  attachment_url: string;
  attachment_name: string;
  custom_answers: Record<string, string>;
  honeypot?: string;
}

export async function submitApplicantApplication(
  input: SubmitApplicantInput
): Promise<{ applicant_id: string; submitted_at: Date }> {
  // 1. Server-side anti-spam & rate-limit validation
  const rateRes = await fetch('/api/check-submission', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: input.phone,
      full_name: input.full_name,
      department: input.department,
      honeypot: input.honeypot || '',
    }),
  });

  if (!rateRes.ok) {
    const errBody = await rateRes.json().catch(() => ({}));
    throw new Error(errBody.message || 'تعذر التحقق من الطلب. يرجى المحاولة لاحقًا.');
  }

  // 2. Sanitize and clamp fields to exact schema bounds
  const applicant_id = generateApplicantId();
  const safeCustomAnswers: Record<string, string> = {};
  const entries = Object.entries(input.custom_answers || {}).slice(0, 40);
  for (const [k, v] of entries) {
    if (typeof k === 'string' && k.trim()) {
      safeCustomAnswers[k.trim().slice(0, 80)] = clampString(String(v ?? ''), 1000);
    }
  }

  const payload = {
    applicant_id,
    submission_date: serverTimestamp(),
    updated_at: serverTimestamp(),
    full_name: clampString(input.full_name, FIELD_LIMITS.full_name.max),
    phone: clampString(input.phone, FIELD_LIMITS.phone.max),
    whatsapp: clampString(input.whatsapp, FIELD_LIMITS.whatsapp.max),
    email: clampString(input.email, FIELD_LIMITS.email.max),
    governorate: clampString(input.governorate, FIELD_LIMITS.governorate.max),
    birth_date: clampString(input.birth_date, FIELD_LIMITS.birth_date.max),
    education: clampString(input.education, FIELD_LIMITS.education.max),
    occupation: clampString(input.occupation, FIELD_LIMITS.occupation.max),
    previous_service: clampString(input.previous_service, FIELD_LIMITS.previous_service.max),
    department: input.department,
    specialization: clampString(input.specialization, FIELD_LIMITS.specialization.max),
    other_specialization: clampString(
      input.other_specialization,
      FIELD_LIMITS.other_specialization.max
    ),
    skills: clampString(input.skills, FIELD_LIMITS.skills.max),
    software_tools: clampString(input.software_tools, FIELD_LIMITS.software_tools.max),
    experience: clampString(input.experience, FIELD_LIMITS.experience.max),
    weekly_hours: clampString(input.weekly_hours, FIELD_LIMITS.weekly_hours.max),
    availability: clampString(input.availability, FIELD_LIMITS.availability.max),
    bio: clampString(input.bio, FIELD_LIMITS.bio.max),
    motivation: clampString(input.motivation, FIELD_LIMITS.motivation.max),
    portfolio_url: clampString(input.portfolio_url, FIELD_LIMITS.portfolio_url.max),
    attachment_url: clampString(input.attachment_url, FIELD_LIMITS.attachment_url.max),
    attachment_name: clampString(input.attachment_name, FIELD_LIMITS.attachment_name.max),
    custom_answers: safeCustomAnswers,
    application_status: 'جديد',
    admin_notes: '',
  };

  const docPath = `applicants/${applicant_id}`;
  try {
    await setDoc(doc(db, 'applicants', applicant_id), payload);
    return {
      applicant_id,
      submitted_at: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function checkIsUserAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchApplicants(maxRows = 500): Promise<ApplicantRecord[]> {
  const path = 'applicants';
  try {
    const q = query(
      collection(db, 'applicants'),
      orderBy('submission_date', 'desc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ApplicantRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateApplicantStatusAndNotes(
  docId: string,
  applicantLabel: string,
  application_status: string,
  admin_notes: string,
  actor: User
): Promise<void> {
  const path = `applicants/${docId}`;
  try {
    await updateDoc(doc(db, 'applicants', docId), {
      application_status: clampString(application_status, FIELD_LIMITS.application_status.max),
      admin_notes: clampString(admin_notes, FIELD_LIMITS.admin_notes.max),
      updated_at: serverTimestamp(),
    });
    await writeAuditLog(
      {
        action: 'UPDATE_STATUS',
        target_id: docId,
        target_label: applicantLabel,
        details: `تغيير الحالة إلى "${application_status}"${admin_notes ? ' مع تحديث الملاحظات.' : '.'}`,
      },
      actor
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateApplicantDetails(
  docId: string,
  updates: Partial<ApplicantRecord>,
  actor: User
): Promise<void> {
  const path = `applicants/${docId}`;
  try {
    const sanitized = {
      full_name: clampString(updates.full_name, FIELD_LIMITS.full_name.max),
      phone: clampString(updates.phone, FIELD_LIMITS.phone.max),
      whatsapp: clampString(updates.whatsapp, FIELD_LIMITS.whatsapp.max),
      email: clampString(updates.email, FIELD_LIMITS.email.max),
      governorate: clampString(updates.governorate, FIELD_LIMITS.governorate.max),
      birth_date: clampString(updates.birth_date, FIELD_LIMITS.birth_date.max),
      education: clampString(updates.education, FIELD_LIMITS.education.max),
      occupation: clampString(updates.occupation, FIELD_LIMITS.occupation.max),
      previous_service: clampString(updates.previous_service, FIELD_LIMITS.previous_service.max),
      department: updates.department || 'social_media',
      specialization: clampString(updates.specialization, FIELD_LIMITS.specialization.max),
      other_specialization: clampString(
        updates.other_specialization,
        FIELD_LIMITS.other_specialization.max
      ),
      skills: clampString(updates.skills, FIELD_LIMITS.skills.max),
      software_tools: clampString(updates.software_tools, FIELD_LIMITS.software_tools.max),
      experience: clampString(updates.experience, FIELD_LIMITS.experience.max),
      weekly_hours: clampString(updates.weekly_hours, FIELD_LIMITS.weekly_hours.max),
      availability: clampString(updates.availability, FIELD_LIMITS.availability.max),
      bio: clampString(updates.bio, FIELD_LIMITS.bio.max),
      motivation: clampString(updates.motivation, FIELD_LIMITS.motivation.max),
      portfolio_url: clampString(updates.portfolio_url, FIELD_LIMITS.portfolio_url.max),
      attachment_url: clampString(updates.attachment_url, FIELD_LIMITS.attachment_url.max),
      attachment_name: clampString(updates.attachment_name, FIELD_LIMITS.attachment_name.max),
      custom_answers: updates.custom_answers || {},
      application_status: clampString(
        updates.application_status,
        FIELD_LIMITS.application_status.max
      ),
      admin_notes: clampString(updates.admin_notes, FIELD_LIMITS.admin_notes.max),
      updated_at: serverTimestamp(),
    };

    await updateDoc(doc(db, 'applicants', docId), sanitized);
    await writeAuditLog(
      {
        action: 'EDIT_APPLICANT',
        target_id: docId,
        target_label: sanitized.full_name,
        details: `تم تعديل بيانات المتقدم (${docId}).`,
      },
      actor
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteApplicantRecord(
  docId: string,
  applicantLabel: string,
  actor: User
): Promise<void> {
  const path = `applicants/${docId}`;
  try {
    await deleteDoc(doc(db, 'applicants', docId));
    await writeAuditLog(
      {
        action: 'DELETE_APPLICANT',
        target_id: docId,
        target_label: applicantLabel,
        details: `تم حذف طلب الانضمام (${docId}) نهائيًا بصلاحية إدارية.`,
      },
      actor
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function writeAuditLog(
  entry: { action: string; target_id: string; target_label: string; details: string },
  actor: User
): Promise<void> {
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `audit_logs/${logId}`;
  try {
    await setDoc(doc(db, 'audit_logs', logId), {
      action: clampString(entry.action, 80),
      target_id: clampString(entry.target_id, 128),
      target_label: clampString(entry.target_label, 200),
      details: clampString(entry.details, 1000),
      actor_uid: actor.uid,
      actor_email: clampString(actor.email || '', 160),
      created_at: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Audit log write skipped/failed:', path, error);
  }
}

export async function fetchAuditLogs(maxRows = 100): Promise<AuditLogRecord[]> {
  const path = 'audit_logs';
  try {
    const q = query(
      collection(db, 'audit_logs'),
      orderBy('created_at', 'desc'),
      limit(maxRows)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AuditLogRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminUsers(): Promise<AdminUserRecord[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, 'admins'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AdminUserRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminUser(
  uid: string,
  email: string,
  name: string,
  actor: User
): Promise<void> {
  const cleanUid = uid.trim();
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: clampString(email, 160),
      name: clampString(name, 120),
      role: 'admin',
      added_at: serverTimestamp(),
      added_by: actor.uid,
    });
    await writeAuditLog(
      {
        action: 'ADD_ADMIN',
        target_id: cleanUid,
        target_label: email,
        details: `تم منح صلاحية أمين خدمة للمستخدم (${name}).`,
      },
      actor
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAdminUser(uid: string, email: string, actor: User): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
    await writeAuditLog(
      {
        action: 'REMOVE_ADMIN',
        target_id: uid,
        target_label: email,
        details: `تم إزالة صلاحية الإدارة عن (${email}).`,
      },
      actor
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
