export type DepartmentKey = 'social_media' | 'bani_el_nour' | 'nour_we_melh';

export type QuestionType = 'text' | 'textarea' | 'select' | 'radio' | 'checkbox';

export interface CustomQuestion {
  id: string;
  label: string;
  type: QuestionType;
  required: boolean;
  options: string[];
  department_scope: 'all' | DepartmentKey;
  source?: 'original_form' | 'admin_custom';
  placeholder?: string;
}

export interface DepartmentConfig {
  key: DepartmentKey;
  title_ar: string;
  title_en: string;
  short_label: string;
  description: string;
  image_url: string;
  specializations: string[];
}

export interface PortalConfig {
  service_name: string;
  service_subtitle: string;
  logo_url: string;
  contact_email: string;
  contact_phone: string;
  contact_address: string;
  confirmation_message: string;
  departments: Record<DepartmentKey, DepartmentConfig>;
  custom_questions: CustomQuestion[];
  required_fields: Record<string, boolean>;
  statuses: string[];
  updated_at?: unknown;
  updated_by?: string;
}

export interface ApplicantRecord {
  id?: string;
  applicant_id: string;
  submission_date: unknown;
  updated_at: unknown;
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
  application_status: string;
  admin_notes: string;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  name: string;
  role: 'super_admin' | 'admin';
  added_at: unknown;
  added_by: string;
}

export interface AuditLogRecord {
  id?: string;
  action: string;
  target_id: string;
  target_label: string;
  details: string;
  actor_uid: string;
  actor_email: string;
  created_at: unknown;
}

export const FIELD_LIMITS = {
  applicant_id: { min: 8, max: 32 },
  full_name: { min: 2, max: 120 },
  phone: { min: 8, max: 25 },
  whatsapp: { max: 25 },
  email: { max: 160 },
  governorate: { min: 2, max: 120 },
  birth_date: { max: 30 },
  education: { max: 150 },
  occupation: { max: 150 },
  previous_service: { max: 600 },
  specialization: { min: 2, max: 150 },
  other_specialization: { max: 150 },
  skills: { max: 1200 },
  software_tools: { max: 1200 },
  experience: { max: 2000 },
  weekly_hours: { max: 60 },
  availability: { max: 400 },
  bio: { max: 2000 },
  motivation: { max: 2000 },
  portfolio_url: { max: 500 },
  attachment_url: { max: 500 },
  attachment_name: { max: 200 },
  application_status: { min: 2, max: 60 },
  admin_notes: { max: 2000 },
} as const;
