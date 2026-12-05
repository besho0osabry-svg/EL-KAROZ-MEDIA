import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  Paperclip,
  Trash2,
  Upload,
} from 'lucide-react';
import { DEPARTMENT_ORDER, EGYPT_GOVERNORATES } from '../data/defaultConfig';
import { formatArabicDateTime } from '../lib/excelExport';
import { submitApplicantApplication } from '../lib/portalService';
import { DepartmentKey, FIELD_LIMITS, PortalConfig } from '../types/portal';

interface RegistrationWizardProps {
  config: PortalConfig;
  initialDepartment?: DepartmentKey;
  onBackHome: () => void;
}

interface FormState {
  full_name: string;
  phone: string;
  whatsapp: string;
  same_as_phone: boolean;
  email: string;
  governorate_select: string;
  residence_detail: string;
  birth_date: string;
  education: string;
  occupation: string;
  has_previous_service: 'نعم' | 'لا' | '';
  previous_service_details: string;
  experience: string;
  bio: string;
  department: DepartmentKey | '';
  specialization: string;
  other_specialization: string;
  skills: string;
  software_tools: string;
  weekly_hours: string;
  availability: string;
  motivation: string;
  portfolio_url: string;
  attachment_url: string;
  attachment_name: string;
  custom_answers: Record<string, string>;
  honeypot: string;
}

const TOTAL_STEPS = 4;

const STEP_TITLES = [
  'البيانات الأساسية والتواصل',
  'الخلفية الدراسية والخدمية',
  'القطاع والتخصص والمهارات',
  'الدافع ونماذج الأعمال والمراجعة',
];

export const RegistrationWizard: React.FC<RegistrationWizardProps> = ({
  config,
  initialDepartment,
  onBackHome,
}) => {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>({
    full_name: '',
    phone: '',
    whatsapp: '',
    same_as_phone: true,
    email: '',
    governorate_select: '',
    residence_detail: '',
    birth_date: '',
    education: '',
    occupation: '',
    has_previous_service: '',
    previous_service_details: '',
    experience: '',
    bio: '',
    department: initialDepartment || '',
    specialization: '',
    other_specialization: '',
    skills: '',
    software_tools: '',
    weekly_hours: '',
    availability: '',
    motivation: '',
    portfolio_url: '',
    attachment_url: '',
    attachment_name: '',
    custom_answers: {},
    honeypot: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedResult, setSubmittedResult] = useState<{
    applicant_id: string;
    submitted_at: Date;
    department: DepartmentKey;
    specialization: string;
    full_name: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const req = config.required_fields || {};

  const applicableCustomQuestions = useMemo(() => {
    return (config.custom_questions || []).filter(
      (q) => q.department_scope === 'all' || q.department_scope === form.department
    );
  }, [config.custom_questions, form.department]);

  // Calculate accurate form completion percentage
  const completionPct = useMemo(() => {
    const checkpoints = [
      form.full_name.trim().length >= 2,
      form.phone.trim().length >= 8,
      Boolean(form.governorate_select),
      !req.email || form.email.trim().length > 0,
      !req.education || form.education.trim().length > 0,
      !req.previous_service || Boolean(form.has_previous_service),
      Boolean(form.department),
      Boolean(form.specialization),
      !req.skills || form.skills.trim().length > 0,
      !req.weekly_hours || form.weekly_hours.trim().length > 0,
      !req.motivation || form.motivation.trim().length > 0,
    ];
    const doneCount = checkpoints.filter(Boolean).length;
    return Math.round((doneCount / checkpoints.length) * 100);
  }, [form, req]);

  const updateField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'phone' && prev.same_as_phone) {
        next.whatsapp = String(value);
      }
      if (key === 'same_as_phone' && value === true) {
        next.whatsapp = prev.phone;
      }
      if (key === 'department' && value !== prev.department) {
        next.specialization = '';
        next.other_specialization = '';
      }
      return next;
    });

    if (errors[key as string]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key as string];
        return copy;
      });
    }
  };

  const updateCustomAnswer = (qId: string, val: string) => {
    setForm((prev) => ({
      ...prev,
      custom_answers: { ...prev.custom_answers, [qId]: val },
    }));
    if (errors[`custom_${qId}`]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[`custom_${qId}`];
        return copy;
      });
    }
  };

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};

    if (targetStep === 1) {
      if (form.full_name.trim().length < 2) {
        nextErrors.full_name = 'يرجى إدخال الاسم بالكامل (حرفين على الأقل).';
      }
      const cleanPhone = form.phone.replace(/[\s-]/g, '');
      if (!/^[+\d]{8,20}$/.test(cleanPhone)) {
        nextErrors.phone = 'يرجى إدخال رقم هاتف صحيح (8 إلى 20 رقمًا).';
      }
      const effectiveWhatsapp = form.same_as_phone ? form.phone : form.whatsapp;
      if (req.whatsapp && effectiveWhatsapp.trim().length < 8) {
        nextErrors.whatsapp = 'يرجى إدخال رقم WhatsApp صحيح.';
      }
      if (
        (req.email || form.email.trim().length > 0) &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
      ) {
        nextErrors.email = 'يرجى إدخال بريد إلكتروني صحيح.';
      }
      if (!form.governorate_select) {
        nextErrors.governorate_select = 'يرجى اختيار المحافظة.';
      }
      if (req.birth_date && !form.birth_date) {
        nextErrors.birth_date = 'يرجى تحديد تاريخ الميلاد.';
      }
    }

    if (targetStep === 2) {
      if (req.education && form.education.trim().length < 2) {
        nextErrors.education = 'يرجى إدخال المؤهل الدراسي.';
      }
      if (req.occupation && form.occupation.trim().length < 2) {
        nextErrors.occupation = 'يرجى إدخال الوظيفة الحالية.';
      }
      if (req.previous_service && !form.has_previous_service) {
        nextErrors.has_previous_service =
          'يرجى تحديد ما إذا كان قد سبق لك الخدمة في مجال مشابه.';
      }
      if (
        form.has_previous_service === 'نعم' &&
        form.previous_service_details.trim().length < 2
      ) {
        nextErrors.previous_service_details =
          'يرجى كتابة نبذة مختصرة عن خدمتك السابقة.';
      }
      if (req.experience && form.experience.trim().length < 2) {
        nextErrors.experience = 'يرجى ذكر الخبرات السابقة.';
      }
      if (req.bio && form.bio.trim().length < 10) {
        nextErrors.bio = 'يرجى كتابة نبذة مختصرة عن نفسك (10 أحرف على الأقل).';
      }
    }

    if (targetStep === 3) {
      if (!form.department) {
        nextErrors.department = 'يرجى اختيار القطاع الذي ترغب في الخدمة من خلاله.';
      }
      if (!form.specialization) {
        nextErrors.specialization = 'يرجى اختيار التخصص المطلوب داخل القطاع.';
      }
      if (
        form.specialization === 'تخصص آخر' &&
        form.other_specialization.trim().length < 2
      ) {
        nextErrors.other_specialization = 'يرجى كتابة التخصص المطلوب.';
      }
      if (req.skills && form.skills.trim().length < 3) {
        nextErrors.skills = 'يرجى ذكر مهاراتك الشخصية والفنية.';
      }
      if (req.software_tools && form.software_tools.trim().length < 2) {
        nextErrors.software_tools = 'يرجى ذكر البرامج والتطبيقات التي تجيدها.';
      }
      if (req.weekly_hours && !form.weekly_hours) {
        nextErrors.weekly_hours = 'يرجى تحديد عدد الساعات المتاحة أسبوعيًا.';
      }
      if (req.availability && form.availability.trim().length < 2) {
        nextErrors.availability = 'يرجى توضيح أوقات التفرغ المناسبة.';
      }
    }

    if (targetStep === 4) {
      if (req.motivation && form.motivation.trim().length < 8) {
        nextErrors.motivation =
          'يرجى توضيح سبب رغبتك في الانضمام إلى خدمة الكاروز.';
      }
      if (form.portfolio_url.trim().length > 0) {
        try {
          const parsed = new URL(form.portfolio_url.trim());
          if (!['http:', 'https:'].includes(parsed.protocol)) {
            nextErrors.portfolio_url = 'يجب أن يبدأ الرابط بـ https:// أو http://';
          }
        } catch {
          nextErrors.portfolio_url = 'يرجى إدخال رابط صحيح (مثال: https://...)';
        }
      } else if (req.portfolio_url) {
        nextErrors.portfolio_url = 'يرجى إدخال رابط نماذج الأعمال.';
      }

      applicableCustomQuestions.forEach((q) => {
        if (q.required && !(form.custom_answers[q.id] || '').trim()) {
          nextErrors[`custom_${q.id}`] = 'هذا السؤال إلزامي، يرجى الإجابة عليه.';
        }
      });
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep((s) => Math.min(TOTAL_STEPS, s + 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrev = () => {
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');

    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      setUploadError(
        'نوع الملف غير مدعوم. يرجى اختيار صورة (JPG / PNG / WEBP) أو ملف PDF.'
      );
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('الحد الأقصى لحجم الملف هو 5 ميجابايت.');
      return;
    }

    setUploading(true);
    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('تعذر قراءة الملف.'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          base64Data,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تعذر رفع الملف.');
      }

      setForm((prev) => ({
        ...prev,
        attachment_url: data.url,
        attachment_name: data.name,
      }));
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'حدث خطأ أثناء رفع الملف.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!validateStep(4)) return;
    if (!form.department) return;

    setSubmitting(true);
    try {
      const governorateCombined = form.residence_detail.trim()
        ? `${form.governorate_select} - ${form.residence_detail.trim()}`
        : form.governorate_select;

      const previousServiceCombined =
        form.has_previous_service === 'نعم'
          ? `نعم: ${form.previous_service_details.trim()}`
          : form.has_previous_service || 'غير محدد';

      const result = await submitApplicantApplication({
        full_name: form.full_name,
        phone: form.phone,
        whatsapp: form.same_as_phone ? form.phone : form.whatsapp,
        email: form.email,
        governorate: governorateCombined,
        birth_date: form.birth_date,
        education: form.education,
        occupation: form.occupation,
        previous_service: previousServiceCombined,
        department: form.department,
        specialization: form.specialization,
        other_specialization:
          form.specialization === 'تخصص آخر' ? form.other_specialization : '',
        skills: form.skills,
        software_tools: form.software_tools,
        experience: form.experience,
        weekly_hours: form.weekly_hours,
        availability: form.availability,
        bio: form.bio,
        motivation: form.motivation,
        portfolio_url: form.portfolio_url,
        attachment_url: form.attachment_url,
        attachment_name: form.attachment_name,
        custom_answers: form.custom_answers,
        honeypot: form.honeypot,
      });

      setSubmittedResult({
        applicant_id: result.applicant_id,
        submitted_at: result.submitted_at,
        department: form.department,
        specialization:
          form.specialization === 'تخصص آخر' && form.other_specialization
            ? `${form.specialization} (${form.other_specialization})`
            : form.specialization,
        full_name: form.full_name,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'تعذر حفظ الطلب. يرجى التأكد من البيانات والمحاولة مرة أخرى.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const copyApplicationId = async () => {
    if (!submittedResult) return;
    try {
      await navigator.clipboard.writeText(submittedResult.applicant_id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  // Confirmation View after successful submission
  if (submittedResult) {
    const deptInfo = config.departments[submittedResult.department];
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 text-center">
          <div className="w-14 h-14 rounded-full bg-[#19B7B0]/15 text-[#19B7B0] flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-8 h-8" />
          </div>

          <p className="text-xs font-semibold text-[#19B7B0] mb-2">
            تم تسجيل طلب الانضمام بنجاح
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14243A] mb-4">
            شكرًا لك يا {submittedResult.full_name}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-8">
            {config.confirmation_message}
          </p>

          {/* Unique Registration ID Card */}
          <div className="bg-[#14243A] text-white rounded-xl p-6 mb-6">
            <div className="text-xs text-slate-300 mb-2">
              رقم الطلب الفريد الخاص بك (احتفظ به للمتابعة)
            </div>
            <div className="flex items-center justify-center gap-3">
              <span
                dir="ltr"
                className="font-mono-tabular text-2xl sm:text-3xl font-bold tracking-wider text-[#D4AF37]"
              >
                {submittedResult.applicant_id}
              </span>
              <button
                type="button"
                onClick={copyApplicationId}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 text-xs text-white transition-colors cursor-pointer"
              >
                {copiedId ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#19B7B0]" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="bg-[#F4F7FA] border border-slate-200 rounded-xl p-5 text-right space-y-3 text-sm mb-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <span className="text-slate-500">تاريخ ووقت التقديم</span>
              <span className="font-medium text-[#14243A] tabular-nums">
                {formatArabicDateTime(submittedResult.submitted_at)}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <span className="text-slate-500">القطاع المختار</span>
              <span className="font-medium text-[#14243A]">
                {deptInfo?.title_ar}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">التخصص المطلوب</span>
              <span className="font-medium text-[#14243A]">
                {submittedResult.specialization}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="px-6 py-3 rounded-lg bg-[#14243A] text-white text-sm font-semibold hover:bg-[#1e3554] transition-colors cursor-pointer"
            >
              العودة إلى الصفحة الرئيسية
            </button>
            <button
              type="button"
              onClick={() => {
                setSubmittedResult(null);
                setStep(1);
                setForm({
                  full_name: '',
                  phone: '',
                  whatsapp: '',
                  same_as_phone: true,
                  email: '',
                  governorate_select: '',
                  residence_detail: '',
                  birth_date: '',
                  education: '',
                  occupation: '',
                  has_previous_service: '',
                  previous_service_details: '',
                  experience: '',
                  bio: '',
                  department: '',
                  specialization: '',
                  other_specialization: '',
                  skills: '',
                  software_tools: '',
                  weekly_hours: '',
                  availability: '',
                  motivation: '',
                  portfolio_url: '',
                  attachment_url: '',
                  attachment_name: '',
                  custom_answers: {},
                  honeypot: '',
                });
              }}
              className="px-6 py-3 rounded-lg border border-slate-300 bg-white text-[#14243A] text-sm font-medium hover:bg-[#F4F7FA] transition-colors cursor-pointer"
            >
              تقديم طلب آخر
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeDepartmentConfig = form.department
    ? config.departments[form.department]
    : null;

  return (
    <div className="max-w-[940px] mx-auto px-4 sm:px-6 py-10">
      {/* Header & Progress Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-[#19B7B0] mb-1">
              استمارة انضمام خادم جديد · {config.service_name.split('–')[0].trim()}
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#14243A]">
              الخطوة {step} من {TOTAL_STEPS}: {STEP_TITLES[step - 1]}
            </h1>
          </div>
          <div className="text-left shrink-0">
            <div className="text-xs text-slate-500">نسبة إكمال التسجيل</div>
            <div className="font-mono-tabular text-xl font-bold text-[#19B7B0]">
              {completionPct}%
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 bg-[#F4F7FA] rounded-full overflow-hidden mb-5">
          <div
            className="h-full bg-[#19B7B0] transition-all duration-300"
            style={{ width: `${Math.max(12, (step / TOTAL_STEPS) * 100)}%` }}
          />
        </div>

        {/* Step Indicator Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STEP_TITLES.map((title, idx) => {
            const num = idx + 1;
            const isActive = num === step;
            const isDone = num < step;
            return (
              <button
                key={title}
                type="button"
                onClick={() => {
                  if (num < step) setStep(num);
                }}
                disabled={num > step}
                className={`text-right px-3 py-2 rounded-lg border text-xs transition-colors ${
                  isActive
                    ? 'bg-[#14243A] text-white border-[#14243A] font-semibold'
                    : isDone
                    ? 'bg-[#F4F7FA] text-[#14243A] border-slate-200 cursor-pointer hover:border-[#19B7B0]'
                    : 'bg-white text-slate-400 border-slate-200 cursor-not-allowed'
                }`}
              >
                <span className="font-mono-tabular ml-1">0{num}.</span>
                <span>{title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8"
      >
        {/* Honeypot anti-spam field */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="website_confirm">Confirm</label>
          <input
            id="website_confirm"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.honeypot}
            onChange={(e) => updateField('honeypot', e.target.value)}
          />
        </div>

        {/* STEP 1 */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  الاسم بالكامل <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.full_name.max}
                  value={form.full_name}
                  onChange={(e) => updateField('full_name', e.target.value)}
                  placeholder="الاسم الثلاثي أو الرباعي باللغة العربية"
                  className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                    errors.full_name ? 'border-red-500' : 'border-slate-300'
                  }`}
                />
                {errors.full_name && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.full_name}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  رقم الهاتف الأساسي <span className="text-red-600">*</span>
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  maxLength={FIELD_LIMITS.phone.max}
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="01012345678"
                  className={`w-full px-4 py-3 rounded-lg border text-sm text-right font-mono-tabular bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                    errors.phone ? 'border-red-500' : 'border-slate-300'
                  }`}
                />
                {errors.phone && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.phone}</span>
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-semibold text-[#14243A]">
                    رقم WhatsApp {req.whatsapp && <span className="text-red-600">*</span>}
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.same_as_phone}
                      onChange={(e) =>
                        updateField('same_as_phone', e.target.checked)
                      }
                      className="rounded border-slate-300 text-[#19B7B0] focus:ring-[#19B7B0]"
                    />
                    <span>نفس رقم الهاتف</span>
                  </label>
                </div>
                <input
                  type="tel"
                  dir="ltr"
                  disabled={form.same_as_phone}
                  maxLength={FIELD_LIMITS.whatsapp.max}
                  value={form.same_as_phone ? form.phone : form.whatsapp}
                  onChange={(e) => updateField('whatsapp', e.target.value)}
                  placeholder="01012345678"
                  className={`w-full px-4 py-3 rounded-lg border text-sm text-right font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                    form.same_as_phone
                      ? 'bg-[#F4F7FA] text-slate-500 border-slate-200'
                      : errors.whatsapp
                      ? 'bg-white border-red-500'
                      : 'bg-white border-slate-300'
                  }`}
                />
                {errors.whatsapp && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.whatsapp}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  البريد الإلكتروني {req.email && <span className="text-red-600">*</span>}
                </label>
                <input
                  type="email"
                  dir="ltr"
                  maxLength={FIELD_LIMITS.email.max}
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="name@example.com"
                  className={`w-full px-4 py-3 rounded-lg border text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                    errors.email ? 'border-red-500' : 'border-slate-300'
                  }`}
                />
                {errors.email && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.email}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  تاريخ الميلاد {req.birth_date && <span className="text-red-600">*</span>}
                </label>
                <input
                  type="date"
                  value={form.birth_date}
                  onChange={(e) => updateField('birth_date', e.target.value)}
                  className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                    errors.birth_date ? 'border-red-500' : 'border-slate-300'
                  }`}
                />
                {errors.birth_date && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.birth_date}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  المحافظة <span className="text-red-600">*</span>
                </label>
                <select
                  value={form.governorate_select}
                  onChange={(e) =>
                    updateField('governorate_select', e.target.value)
                  }
                  className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                    errors.governorate_select
                      ? 'border-red-500'
                      : 'border-slate-300'
                  }`}
                >
                  <option value="">اختر المحافظة...</option>
                  {EGYPT_GOVERNORATES.map((gov) => (
                    <option key={gov} value={gov}>
                      {gov}
                    </option>
                  ))}
                </select>
                {errors.governorate_select && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.governorate_select}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  المنطقة / مكان الإقامة (اختياري)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={form.residence_detail}
                  onChange={(e) =>
                    updateField('residence_detail', e.target.value)
                  }
                  placeholder="مثال: شبرا، مصر الجديدة، سموحة..."
                  className="w-full px-4 py-3 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0]"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  المؤهل الدراسي {req.education && <span className="text-red-600">*</span>}
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.education.max}
                  value={form.education}
                  onChange={(e) => updateField('education', e.target.value)}
                  placeholder="مثال: بكالوريوس فنون جميلة / طالب بكلية الهندسة"
                  className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                    errors.education ? 'border-red-500' : 'border-slate-300'
                  }`}
                />
                {errors.education && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.education}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  الوظيفة الحالية {req.occupation && <span className="text-red-600">*</span>}
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.occupation.max}
                  value={form.occupation}
                  onChange={(e) => updateField('occupation', e.target.value)}
                  placeholder="مثال: مصمم جرافيك / مدرس / طالب جامعي"
                  className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                    errors.occupation ? 'border-red-500' : 'border-slate-300'
                  }`}
                />
                {errors.occupation && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.occupation}</span>
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#14243A] mb-3">
                هل سبق لك الخدمة في مجال مشابه؟{' '}
                {req.previous_service && <span className="text-red-600">*</span>}
              </label>
              <div className="grid grid-cols-2 gap-3 max-w-sm">
                {(['نعم', 'لا'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => updateField('has_previous_service', opt)}
                    className={`py-3 px-4 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                      form.has_previous_service === opt
                        ? 'bg-[#14243A] text-white border-[#14243A]'
                        : 'bg-white text-[#14243A] border-slate-300 hover:bg-[#F4F7FA]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {errors.has_previous_service && (
                <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.has_previous_service}</span>
                </p>
              )}

              {form.has_previous_service === 'نعم' && (
                <div className="mt-4">
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    اذكر الكنيسة أو الخدمة السابقة والدور الذي قمت به{' '}
                    <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={550}
                    value={form.previous_service_details}
                    onChange={(e) =>
                      updateField('previous_service_details', e.target.value)
                    }
                    placeholder="مثال: خدمة الميديا بكنيسة ... لمدة سنتين في مجال المونتاج"
                    className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                      errors.previous_service_details
                        ? 'border-red-500'
                        : 'border-slate-300'
                    }`}
                  />
                  {errors.previous_service_details && (
                    <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.previous_service_details}</span>
                    </p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#14243A] mb-2">
                الخبرات السابقة {req.experience && <span className="text-red-600">*</span>}
              </label>
              <textarea
                rows={3}
                maxLength={FIELD_LIMITS.experience.max}
                value={form.experience}
                onChange={(e) => updateField('experience', e.target.value)}
                placeholder="اذكر أبرز المشاريع أو الأعمال التطوعية أو المهنية السابقة..."
                className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                  errors.experience ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {errors.experience && (
                <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.experience}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#14243A] mb-2">
                نبذة عن نفسك {req.bio && <span className="text-red-600">*</span>}
              </label>
              <textarea
                rows={3}
                maxLength={FIELD_LIMITS.bio.max}
                value={form.bio}
                onChange={(e) => updateField('bio', e.target.value)}
                placeholder="عرّفنا بنفسك وباهتماماتك في العمل الكنسي أو الإعلامي أو التعليمي..."
                className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                  errors.bio ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {errors.bio && (
                <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.bio}</span>
                </p>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: Dynamic Conditional Department & Specialization */}
        {step === 3 && (
          <div className="space-y-7">
            <div>
              <label className="block text-sm font-semibold text-[#14243A] mb-3">
                أي قطاع ترغب في الخدمة من خلاله؟{' '}
                <span className="text-red-600">*</span>
              </label>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {DEPARTMENT_ORDER.map((deptKey, idx) => {
                  const dept = config.departments[deptKey];
                  const selected = form.department === deptKey;
                  const letter = ['A', 'B', 'C'][idx];
                  return (
                    <button
                      key={deptKey}
                      type="button"
                      onClick={() => updateField('department', deptKey)}
                      className={`text-right rounded-xl border p-5 transition-colors cursor-pointer flex flex-col justify-between ${
                        selected
                          ? 'bg-[#14243A] text-white border-[#14243A]'
                          : 'bg-white text-[#14243A] border-slate-200 hover:border-[#19B7B0]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`text-xs font-mono-tabular ${
                              selected ? 'text-[#D4AF37]' : 'text-[#19B7B0]'
                            }`}
                          >
                            {letter}. {dept.title_en}
                          </span>
                          {selected && (
                            <CheckCircle2 className="w-4 h-4 text-[#19B7B0]" />
                          )}
                        </div>
                        <h3 className="font-display text-base font-bold mb-2">
                          {dept.title_ar}
                        </h3>
                        <p
                          className={`text-xs leading-relaxed ${
                            selected ? 'text-slate-300' : 'text-slate-600'
                          }`}
                        >
                          {dept.description}
                        </p>
                      </div>
                      <div
                        className={`mt-4 pt-3 border-t text-xs font-medium ${
                          selected
                            ? 'border-white/15 text-[#19B7B0]'
                            : 'border-slate-100 text-slate-500'
                        }`}
                      >
                        {dept.specializations.length} تخصصًا متاحًا
                      </div>
                    </button>
                  );
                })}
              </div>
              {errors.department && (
                <p className="mt-2 text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.department}</span>
                </p>
              )}
            </div>

            {/* Dynamic Conditional Specializations */}
            {activeDepartmentConfig && (
              <div className="p-5 rounded-xl bg-[#F4F7FA] border border-slate-200">
                <label className="block text-sm font-semibold text-[#14243A] mb-3">
                  التخصص المطلوب داخل {activeDepartmentConfig.title_ar}{' '}
                  <span className="text-red-600">*</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {activeDepartmentConfig.specializations.map((spec) => {
                    const isSelected = form.specialization === spec;
                    return (
                      <button
                        key={spec}
                        type="button"
                        onClick={() => updateField('specialization', spec)}
                        className={`text-right px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm font-medium transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-[#19B7B0] text-white border-[#19B7B0]'
                            : 'bg-white text-[#14243A] border-slate-200 hover:border-[#19B7B0]'
                        }`}
                      >
                        <span>{spec}</span>
                        {isSelected && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {errors.specialization && (
                  <p className="mt-2 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.specialization}</span>
                  </p>
                )}

                {form.specialization === 'تخصص آخر' && (
                  <div className="mt-4">
                    <label className="block text-xs font-semibold text-[#14243A] mb-2">
                      اكتب التخصص الذي ترغب في الخدمة به{' '}
                      <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.other_specialization.max}
                      value={form.other_specialization}
                      onChange={(e) =>
                        updateField('other_specialization', e.target.value)
                      }
                      placeholder="اكتب التخصص المقترح..."
                      className={`w-full px-4 py-2.5 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                        errors.other_specialization
                          ? 'border-red-500'
                          : 'border-slate-300'
                      }`}
                    />
                    {errors.other_specialization && (
                      <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{errors.other_specialization}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  المهارات الشخصية والفنية{' '}
                  {req.skills && <span className="text-red-600">*</span>}
                </label>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.skills.max}
                  value={form.skills}
                  onChange={(e) => updateField('skills', e.target.value)}
                  placeholder="مثال: العمل الجماعي، الإلقاء، إدارة الوقت، الرسم الرقمي..."
                  className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                    errors.skills ? 'border-red-500' : 'border-slate-300'
                  }`}
                />
                {errors.skills && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.skills}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  البرامج والتطبيقات التي تجيد استخدامها{' '}
                  {req.software_tools && <span className="text-red-600">*</span>}
                </label>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.software_tools.max}
                  value={form.software_tools}
                  onChange={(e) => updateField('software_tools', e.target.value)}
                  placeholder="مثال: Photoshop, Premiere Pro, PowerPoint, Canva, CapCut..."
                  className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                    errors.software_tools ? 'border-red-500' : 'border-slate-300'
                  }`}
                />
                {errors.software_tools && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.software_tools}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  عدد الساعات المتاحة أسبوعيًا{' '}
                  {req.weekly_hours && <span className="text-red-600">*</span>}
                </label>
                <select
                  value={form.weekly_hours}
                  onChange={(e) => updateField('weekly_hours', e.target.value)}
                  className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                    errors.weekly_hours ? 'border-red-500' : 'border-slate-300'
                  }`}
                >
                  <option value="">اختر عدد الساعات...</option>
                  <option value="أقل من 3 ساعات أسبوعيًا">أقل من 3 ساعات أسبوعيًا</option>
                  <option value="من 3 إلى 6 ساعات أسبوعيًا">من 3 إلى 6 ساعات أسبوعيًا</option>
                  <option value="من 6 إلى 10 ساعات أسبوعيًا">من 6 إلى 10 ساعات أسبوعيًا</option>
                  <option value="أكثر من 10 ساعات أسبوعيًا">أكثر من 10 ساعات أسبوعيًا</option>
                </select>
                {errors.weekly_hours && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.weekly_hours}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  أوقات التفرغ المناسبة{' '}
                  {req.availability && <span className="text-red-600">*</span>}
                </label>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.availability.max}
                  value={form.availability}
                  onChange={(e) => updateField('availability', e.target.value)}
                  placeholder="مثال: مساءً بعد الساعة 7، أو يومي الجمعة والسبت"
                  className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                    errors.availability ? 'border-red-500' : 'border-slate-300'
                  }`}
                />
                {errors.availability && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.availability}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-[#14243A] mb-2">
                سبب رغبتك في الانضمام إلى خدمة الكاروز{' '}
                {req.motivation && <span className="text-red-600">*</span>}
              </label>
              <textarea
                rows={4}
                maxLength={FIELD_LIMITS.motivation.max}
                value={form.motivation}
                onChange={(e) => updateField('motivation', e.target.value)}
                placeholder="ما الذي يدفعك للخدمة معنا وما الذي تتمنى تقديمه من خلال الكاروز؟"
                className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                  errors.motivation ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {errors.motivation && (
                <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.motivation}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  رابط نماذج أعمالك (إن وجد){' '}
                  {req.portfolio_url && <span className="text-red-600">*</span>}
                </label>
                <input
                  type="url"
                  dir="ltr"
                  maxLength={FIELD_LIMITS.portfolio_url.max}
                  value={form.portfolio_url}
                  onChange={(e) => updateField('portfolio_url', e.target.value)}
                  placeholder="https://behance.net/... أو Google Drive"
                  className={`w-full px-4 py-3 rounded-lg border text-sm text-right bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                    errors.portfolio_url ? 'border-red-500' : 'border-slate-300'
                  }`}
                />
                {errors.portfolio_url && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.portfolio_url}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#14243A] mb-2">
                  إرفاق ملف أو صورة لأعمالك (اختياري)
                </label>
                {!form.attachment_url ? (
                  <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg border border-dashed border-slate-300 bg-[#F4F7FA] hover:border-[#19B7B0] text-sm text-slate-700 cursor-pointer transition-colors">
                    {uploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#19B7B0]" />
                        <span>جاري رفع الملف...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 text-[#19B7B0]" />
                        <span>اختر ملفًا (JPG, PNG, WEBP, PDF · حد أقصى 5MB)</span>
                      </>
                    )}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      disabled={uploading}
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg border border-[#19B7B0] bg-[#19B7B0]/5">
                    <div className="flex items-center gap-2 min-w-0">
                      <Paperclip className="w-4 h-4 text-[#19B7B0] shrink-0" />
                      <a
                        href={form.attachment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-[#14243A] truncate underline"
                      >
                        {form.attachment_name || 'ملف مرفق'}
                      </a>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          attachment_url: '',
                          attachment_name: '',
                        }))
                      }
                      className="text-red-600 hover:text-red-700 p-1 cursor-pointer"
                      aria-label="إزالة الملف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
                {uploadError && (
                  <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{uploadError}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Dynamic Configurable Questions from Admin Settings */}
            {applicableCustomQuestions.length > 0 && (
              <div className="pt-4 border-t border-slate-200 space-y-5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#14243A]">
                  <FileText className="w-4 h-4 text-[#19B7B0]" />
                  <span>أسئلة إضافية مخصصة للخدمة</span>
                </div>

                {applicableCustomQuestions.map((q) => {
                  const val = form.custom_answers[q.id] || '';
                  const err = errors[`custom_${q.id}`];
                  return (
                    <div key={q.id}>
                      <label className="block text-sm font-semibold text-[#14243A] mb-2">
                        {q.label}{' '}
                        {q.required && <span className="text-red-600">*</span>}
                      </label>

                      {q.type === 'textarea' ? (
                        <textarea
                          rows={3}
                          value={val}
                          onChange={(e) =>
                            updateCustomAnswer(q.id, e.target.value)
                          }
                          placeholder={q.placeholder || 'اكتب إجابتك هنا...'}
                          className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                            err ? 'border-red-500' : 'border-slate-300'
                          }`}
                        />
                      ) : q.type === 'select' ? (
                        <select
                          value={val}
                          onChange={(e) =>
                            updateCustomAnswer(q.id, e.target.value)
                          }
                          className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                            err ? 'border-red-500' : 'border-slate-300'
                          }`}
                        >
                          <option value="">اختر إجابة...</option>
                          {q.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : q.type === 'radio' ? (
                        <div className="flex flex-wrap gap-2.5">
                          {q.options.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => updateCustomAnswer(q.id, opt)}
                              className={`px-4 py-2 rounded-lg border text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                                val === opt
                                  ? 'bg-[#14243A] text-white border-[#14243A]'
                                  : 'bg-white text-[#14243A] border-slate-300 hover:bg-[#F4F7FA]'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            updateCustomAnswer(q.id, e.target.value)
                          }
                          placeholder={q.placeholder || 'اكتب إجابتك هنا...'}
                          className={`w-full px-4 py-3 rounded-lg border text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#19B7B0]/30 focus:border-[#19B7B0] ${
                            err ? 'border-red-500' : 'border-slate-300'
                          }`}
                        />
                      )}

                      {err && (
                        <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{err}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick Summary Preview before submit */}
            <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 text-xs text-slate-600 space-y-1.5">
              <div className="font-bold text-[#14243A] text-sm mb-2">
                ملخص سريع قبل الإرسال
              </div>
              <div>
                الاسم: <strong className="text-[#14243A]">{form.full_name}</strong> · الهاتف:{' '}
                <strong dir="ltr" className="font-mono-tabular text-[#14243A]">
                  {form.phone}
                </strong>
              </div>
              <div>
                القطاع:{' '}
                <strong className="text-[#14243A]">
                  {activeDepartmentConfig?.title_ar}
                </strong>{' '}
                · التخصص:{' '}
                <strong className="text-[#14243A]">
                  {form.specialization === 'تخصص آخر' && form.other_specialization
                    ? `${form.specialization} (${form.other_specialization})`
                    : form.specialization}
                </strong>
              </div>
            </div>

            {submitError && (
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}
          </div>
        )}

        {/* Navigation Footer */}
        <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between gap-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={handlePrev}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white text-[#14243A] text-sm font-medium hover:bg-[#F4F7FA] transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>الخطوة السابقة</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium text-slate-600 hover:text-[#14243A] cursor-pointer"
            >
              <span>العودة للرئيسية</span>
            </button>
          )}

          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#14243A] text-white text-sm font-semibold hover:bg-[#1e3554] transition-colors cursor-pointer"
            >
              <span>الخطوة التالية</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting || uploading}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-lg bg-[#19B7B0] text-[#14243A] text-sm font-bold hover:bg-[#22cfc7] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جاري إرسال الطلب وحفظه...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>إرسال طلب الانضمام</span>
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
