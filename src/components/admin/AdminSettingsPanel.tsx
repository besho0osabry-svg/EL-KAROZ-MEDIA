import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  CONFIGURABLE_FIELD_LABELS,
  DEPARTMENT_ORDER,
  REFERENCE_FORM_REVIEW_CHECKLIST,
  REFERENCE_GOOGLE_FORM_URL,
} from '../../data/defaultConfig';
import { savePortalConfig } from '../../lib/portalService';
import {
  CustomQuestion,
  DepartmentKey,
  PortalConfig,
  QuestionType,
} from '../../types/portal';

interface AdminSettingsPanelProps {
  config: PortalConfig;
  currentUser: User;
  onConfigSaved: (nextConfig: PortalConfig) => void;
}

export const AdminSettingsPanel: React.FC<AdminSettingsPanelProps> = ({
  config,
  currentUser,
  onConfigSaved,
}) => {
  const [draft, setDraft] = useState<PortalConfig>(() =>
    JSON.parse(JSON.stringify(config))
  );
  const [newSpecByDept, setNewSpecByDept] = useState<Record<DepartmentKey, string>>({
    social_media: '',
    bani_el_nour: '',
    nour_we_melh: '',
  });
  const [newStatus, setNewStatus] = useState('');
  const [newQuestion, setNewQuestion] = useState<{
    label: string;
    type: QuestionType;
    required: boolean;
    optionsText: string;
    department_scope: 'all' | DepartmentKey;
    source: 'original_form' | 'admin_custom';
  }>({
    label: '',
    type: 'text',
    required: false,
    optionsText: '',
    department_scope: 'all',
    source: 'admin_custom',
  });

  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const handleAddSpec = (deptKey: DepartmentKey) => {
    const val = newSpecByDept[deptKey].trim();
    if (!val) return;
    setDraft((prev) => {
      const existing = prev.departments[deptKey].specializations;
      if (existing.includes(val)) return prev;
      return {
        ...prev,
        departments: {
          ...prev.departments,
          [deptKey]: {
            ...prev.departments[deptKey],
            specializations: [...existing, val],
          },
        },
      };
    });
    setNewSpecByDept((prev) => ({ ...prev, [deptKey]: '' }));
  };

  const handleRemoveSpec = (deptKey: DepartmentKey, spec: string) => {
    setDraft((prev) => ({
      ...prev,
      departments: {
        ...prev.departments,
        [deptKey]: {
          ...prev.departments[deptKey],
          specializations: prev.departments[deptKey].specializations.filter(
            (s) => s !== spec
          ),
        },
      },
    }));
  };

  const handleAddStatus = () => {
    const val = newStatus.trim();
    if (!val || draft.statuses.includes(val)) return;
    setDraft((prev) => ({
      ...prev,
      statuses: [...prev.statuses, val],
    }));
    setNewStatus('');
  };

  const handleRemoveStatus = (status: string) => {
    if (status === 'جديد' || draft.statuses.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      statuses: prev.statuses.filter((s) => s !== status),
    }));
  };

  const handleAddQuestion = () => {
    const label = newQuestion.label.trim();
    if (!label) return;
    const options =
      newQuestion.type === 'select' || newQuestion.type === 'radio'
        ? newQuestion.optionsText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    const item: CustomQuestion = {
      id: `q_${Date.now().toString(36)}`,
      label,
      type: newQuestion.type,
      required: newQuestion.required,
      options,
      department_scope: newQuestion.department_scope,
      source: newQuestion.source,
    };

    setDraft((prev) => ({
      ...prev,
      custom_questions: [...prev.custom_questions, item],
    }));
    setNewQuestion({
      label: '',
      type: 'text',
      required: false,
      optionsText: '',
      department_scope: 'all',
      source: 'admin_custom',
    });
  };

  const handleRemoveQuestion = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      custom_questions: prev.custom_questions.filter((q) => q.id !== id),
    }));
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setSaveMessage('');
    setSaveError('');
    try {
      await savePortalConfig(draft, currentUser);
      onConfigSaved(draft);
      setSaveMessage('تم حفظ جميع إعدادات النظام وتحديث البوابة بنجاح.');
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'تعذر حفظ الإعدادات في قاعدة البيانات.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#14243A]">
            إعدادات النظام والنموذج الديناميكي
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            تعديل بيانات الخدمة، القطاعات والتخصصات، الحقول الإلزامية، حالات
            الطلب، وإضافة أسئلة النموذج المرجعي.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveAll}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#14243A] text-white text-sm font-semibold hover:bg-[#1e3554] disabled:opacity-60 cursor-pointer shrink-0"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>حفظ كافة التغييرات</span>
        </button>
      </div>

      {saveMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}
      {saveError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {saveError}
        </div>
      )}

      {/* 1. Branding & Contact Info */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h3 className="font-display text-lg font-bold text-[#14243A] border-b border-slate-200 pb-3">
          أولاً: هوية الخدمة وبيانات التواصل ورسالة التأكيد
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              اسم الخدمة
            </label>
            <input
              type="text"
              value={draft.service_name}
              onChange={(e) =>
                setDraft((p) => ({ ...p, service_name: e.target.value }))
              }
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              رابط الشعار (اختياري)
            </label>
            <input
              type="url"
              dir="ltr"
              value={draft.logo_url}
              onChange={(e) =>
                setDraft((p) => ({ ...p, logo_url: e.target.value }))
              }
              placeholder="https://... أو /api/uploads/..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-right"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              الوصف التعريفي للخدمة
            </label>
            <input
              type="text"
              value={draft.service_subtitle}
              onChange={(e) =>
                setDraft((p) => ({ ...p, service_subtitle: e.target.value }))
              }
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              البريد الإلكتروني للتواصل
            </label>
            <input
              type="email"
              dir="ltr"
              value={draft.contact_email}
              onChange={(e) =>
                setDraft((p) => ({ ...p, contact_email: e.target.value }))
              }
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-right"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              رقم هاتف التواصل (اختياري)
            </label>
            <input
              type="tel"
              dir="ltr"
              value={draft.contact_phone}
              onChange={(e) =>
                setDraft((p) => ({ ...p, contact_phone: e.target.value }))
              }
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-right"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              رسالة التأكيد التي تظهر للمتقدم بعد التسجيل
            </label>
            <textarea
              rows={3}
              value={draft.confirmation_message}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  confirmation_message: e.target.value,
                }))
              }
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>
      </section>

      {/* 2. Departments & Specializations */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <h3 className="font-display text-lg font-bold text-[#14243A] border-b border-slate-200 pb-3">
          ثانياً: وصف القطاعات وإدارة التخصصات
        </h3>

        <div className="grid grid-cols-1 gap-6">
          {DEPARTMENT_ORDER.map((deptKey) => {
            const dept = draft.departments[deptKey];
            return (
              <div
                key={deptKey}
                className="p-5 rounded-xl bg-[#F4F7FA] border border-slate-200 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="font-display font-bold text-base text-[#14243A]">
                    {dept.title_ar} ({dept.title_en})
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-500">
                    {dept.specializations.length} تخصص
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    وصف القطاع
                  </label>
                  <textarea
                    rows={2}
                    value={dept.description}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        departments: {
                          ...prev.departments,
                          [deptKey]: {
                            ...prev.departments[deptKey],
                            description: e.target.value,
                          },
                        },
                      }))
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                </div>

                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-2">
                    قائمة التخصصات المتاحة
                  </div>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {dept.specializations.map((spec) => (
                      <div
                        key={spec}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-[#14243A]"
                      >
                        <span>{spec}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSpec(deptKey, spec)}
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label={`حذف ${spec}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newSpecByDept[deptKey]}
                      onChange={(e) =>
                        setNewSpecByDept((p) => ({
                          ...p,
                          [deptKey]: e.target.value,
                        }))
                      }
                      placeholder={`إضافة تخصص جديد في ${dept.short_label}...`}
                      className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddSpec(deptKey)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#19B7B0] text-[#14243A] text-xs font-bold hover:bg-[#22cfc7] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Required Fields & Statuses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#14243A] border-b border-slate-200 pb-3">
            ثالثاً: التحكم في الحقول الإلزامية
          </h3>
          <div className="divide-y divide-slate-100">
            {CONFIGURABLE_FIELD_LABELS.map((field) => {
              const isReq = Boolean(draft.required_fields[field.key]);
              return (
                <label
                  key={field.key}
                  className="py-2.5 flex items-center justify-between gap-4 text-sm cursor-pointer"
                >
                  <span className="text-[#14243A]">{field.label}</span>
                  <input
                    type="checkbox"
                    disabled={field.coreLocked}
                    checked={isReq}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        required_fields: {
                          ...prev.required_fields,
                          [field.key]: e.target.checked,
                        },
                      }))
                    }
                    className="w-4 h-4 rounded border-slate-300 text-[#19B7B0] focus:ring-[#19B7B0]"
                  />
                </label>
              );
            })}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#14243A] border-b border-slate-200 pb-3">
            رابعاً: حالات مراجعة الطلبات
          </h3>
          <div className="space-y-2">
            {draft.statuses.map((st) => (
              <div
                key={st}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#F4F7FA] border border-slate-200 text-sm"
              >
                <span className="font-medium text-[#14243A]">{st}</span>
                {st !== 'جديد' && (
                  <button
                    type="button"
                    onClick={() => handleRemoveStatus(st)}
                    className="text-slate-400 hover:text-red-600 cursor-pointer"
                    aria-label={`حذف حالة ${st}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-2">
            <input
              type="text"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              placeholder="إضافة حالة طلب جديدة..."
              className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <button
              type="button"
              onClick={handleAddStatus}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#14243A] text-white text-xs font-semibold hover:bg-[#1e3554] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة</span>
            </button>
          </div>
        </section>
      </div>

      {/* 4. Custom Questions Builder & Original Google Form Reference Checklist */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#14243A]">
              خامساً: الأسئلة الإضافية وأسئلة النموذج المرجعي
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              أضف هنا أي أسئلة من نموذج Google Forms المرجعي أو أسئلة تنظيمية جديدة
              بنفس النص والاختيارات.
            </p>
          </div>
          <a
            href={REFERENCE_GOOGLE_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#14243A] hover:bg-[#F4F7FA] shrink-0"
          >
            <span>فتح نموذج Google المرجعي</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Review Checklist */}
        <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 space-y-2.5">
          <div className="text-xs font-bold text-[#14243A]">
            بيانات النموذج المرجعي التي تحتاج إلى مراجعة وإضافة:
          </div>
          {REFERENCE_FORM_REVIEW_CHECKLIST.map((item) => (
            <div key={item.id} className="text-xs text-slate-600 leading-relaxed">
              <strong className="text-[#14243A]">• {item.title}:</strong> {item.note}
            </div>
          ))}
        </div>

        {/* Existing Custom Questions */}
        {draft.custom_questions.length > 0 && (
          <div className="space-y-3">
            {draft.custom_questions.map((q, idx) => (
              <div
                key={q.id}
                className="p-4 rounded-lg border border-slate-200 flex items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-[#14243A]">
                    <span className="font-mono-tabular text-[#19B7B0] ml-1.5">
                      {idx + 1}.
                    </span>
                    {q.label}
                  </div>
                  <div className="text-xs text-slate-500">
                    النوع: {q.type} ·{' '}
                    {q.required ? 'إلزامي' : 'اختياري'} · النطاق:{' '}
                    {q.department_scope === 'all'
                      ? 'جميع القطاعات'
                      : draft.departments[q.department_scope]?.short_label}
                    {q.options.length > 0 && ` · الاختيارات: ${q.options.join(' / ')}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveQuestion(q.id)}
                  className="text-slate-400 hover:text-red-600 p-1 cursor-pointer"
                  aria-label="حذف السؤال"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Add New Question Form */}
        <div className="p-5 rounded-xl border border-slate-200 bg-[#F4F7FA] space-y-4">
          <div className="text-sm font-bold text-[#14243A]">
            إضافة سؤال جديد إلى استمارة التقديم
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                نص السؤال
              </label>
              <input
                type="text"
                value={newQuestion.label}
                onChange={(e) =>
                  setNewQuestion((p) => ({ ...p, label: e.target.value }))
                }
                placeholder="اكتب نص السؤال كما هو في النموذج المرجعي..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                نوع الإجابة
              </label>
              <select
                value={newQuestion.type}
                onChange={(e) =>
                  setNewQuestion((p) => ({
                    ...p,
                    type: e.target.value as QuestionType,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
              >
                <option value="text">إجابة قصيرة (سطر واحد)</option>
                <option value="textarea">فقرة نصية طويلة</option>
                <option value="select">قائمة منسدلة (اختيارات)</option>
                <option value="radio">اختيار متعدد (أزرار)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                القطاع المستهدف
              </label>
              <select
                value={newQuestion.department_scope}
                onChange={(e) =>
                  setNewQuestion((p) => ({
                    ...p,
                    department_scope: e.target.value as 'all' | DepartmentKey,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
              >
                <option value="all">جميع القطاعات</option>
                <option value="social_media">قطاع السوشيال ميديا فقط</option>
                <option value="bani_el_nour">قطاع بني النور فقط</option>
                <option value="nour_we_melh">قطاع نور وملح فقط</option>
              </select>
            </div>

            {(newQuestion.type === 'select' || newQuestion.type === 'radio') && (
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  الاختيارات المتاحة (اكتب كل اختيار في سطر مستقل)
                </label>
                <textarea
                  rows={3}
                  value={newQuestion.optionsText}
                  onChange={(e) =>
                    setNewQuestion((p) => ({
                      ...p,
                      optionsText: e.target.value,
                    }))
                  }
                  placeholder={'الاختيار الأول\nالاختيار الثاني\nالاختيار الثالث'}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                />
              </div>
            )}

            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#14243A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newQuestion.required}
                  onChange={(e) =>
                    setNewQuestion((p) => ({ ...p, required: e.target.checked }))
                  }
                  className="w-4 h-4 rounded border-slate-300 text-[#19B7B0]"
                />
                <span>سؤال إلزامي</span>
              </label>

              <button
                type="button"
                onClick={handleAddQuestion}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#19B7B0] text-[#14243A] text-xs font-bold hover:bg-[#22cfc7] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة السؤال للقائمة</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
