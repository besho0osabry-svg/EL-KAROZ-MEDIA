import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Edit3,
  ExternalLink,
  Loader2,
  Paperclip,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { DEPARTMENT_ORDER } from '../../data/defaultConfig';
import { formatArabicDateTime } from '../../lib/excelExport';
import {
  deleteApplicantRecord,
  updateApplicantDetails,
  updateApplicantStatusAndNotes,
} from '../../lib/portalService';
import { ApplicantRecord, DepartmentKey, PortalConfig } from '../../types/portal';

interface ApplicantModalProps {
  applicant: ApplicantRecord;
  config: PortalConfig;
  currentUser: User;
  initialEditMode?: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export const ApplicantModal: React.FC<ApplicantModalProps> = ({
  applicant,
  config,
  currentUser,
  initialEditMode = false,
  onClose,
  onUpdated,
}) => {
  const [editMode, setEditMode] = useState(initialEditMode);
  const [status, setStatus] = useState(applicant.application_status);
  const [notes, setNotes] = useState(applicant.admin_notes || '');
  const [formEdit, setFormEdit] = useState<ApplicantRecord>({ ...applicant });
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const deptLabel =
    config.departments[applicant.department]?.title_ar || applicant.department;

  const handleQuickSave = async () => {
    setSaving(true);
    setErrorMsg('');
    try {
      await updateApplicantStatusAndNotes(
        applicant.id || applicant.applicant_id,
        applicant.full_name,
        status,
        notes,
        currentUser
      );
      onUpdated();
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'تعذر تحديث الحالة والملاحظات.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleFullEditSave = async () => {
    setSaving(true);
    setErrorMsg('');
    try {
      await updateApplicantDetails(
        applicant.id || applicant.applicant_id,
        formEdit,
        currentUser
      );
      onUpdated();
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'تعذر حفظ التعديلات.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    setErrorMsg('');
    try {
      await deleteApplicantRecord(
        applicant.id || applicant.applicant_id,
        applicant.full_name,
        currentUser
      );
      onUpdated();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر حذف الطلب.');
    } finally {
      setSaving(false);
    }
  };

  const editDeptConfig = config.departments[formEdit.department];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#14243A]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-[#F4F7FA]">
          <div>
            <div className="text-xs font-mono-tabular text-[#19B7B0] font-semibold">
              {applicant.applicant_id} · {formatArabicDateTime(applicant.submission_date)}
            </div>
            <h3 className="font-display text-lg font-bold text-[#14243A]">
              {applicant.full_name}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditMode((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#14243A] hover:bg-slate-50 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{editMode ? 'عرض الملخص' : 'تعديل البيانات'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="w-9 h-9 rounded-lg border border-slate-300 bg-white flex items-center justify-center text-slate-600 hover:text-[#14243A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs">
              {errorMsg}
            </div>
          )}

          {!editMode ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F4F7FA] border border-slate-200 rounded-xl p-4">
                <div>
                  <span className="text-xs text-slate-500 block">الهاتف الأساسي</span>
                  <span dir="ltr" className="font-mono-tabular font-semibold text-[#14243A]">
                    {applicant.phone}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">WhatsApp</span>
                  <span dir="ltr" className="font-mono-tabular font-semibold text-[#14243A]">
                    {applicant.whatsapp || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">البريد الإلكتروني</span>
                  <span dir="ltr" className="font-medium text-[#14243A]">
                    {applicant.email || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">المحافظة والإقامة</span>
                  <span className="font-medium text-[#14243A]">{applicant.governorate}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">القطاع المطلوب</span>
                  <span className="font-semibold text-[#14243A]">{deptLabel}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">التخصص المطلوب</span>
                  <span className="font-semibold text-[#19B7B0]">
                    {applicant.specialization}
                    {applicant.other_specialization
                      ? ` (${applicant.other_specialization})`
                      : ''}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">المؤهل الدراسي</span>
                  <span className="text-[#14243A]">{applicant.education || '—'}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">الوظيفة الحالية</span>
                  <span className="text-[#14243A]">{applicant.occupation || '—'}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">تاريخ الميلاد</span>
                  <span className="text-[#14243A] tabular-nums">
                    {applicant.birth_date || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">التفرغ الأسبوعي</span>
                  <span className="text-[#14243A]">
                    {applicant.weekly_hours || '—'}{' '}
                    {applicant.availability ? `(${applicant.availability})` : ''}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-1">
                    خدمة سابقة في مجال مشابه
                  </div>
                  <p className="text-[#14243A] bg-white border border-slate-200 rounded-lg p-3">
                    {applicant.previous_service || '—'}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-500 mb-1">
                      المهارات الشخصية والفنية
                    </div>
                    <p className="text-[#14243A] bg-white border border-slate-200 rounded-lg p-3 whitespace-pre-wrap">
                      {applicant.skills || '—'}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-500 mb-1">
                      البرامج والتطبيقات
                    </div>
                    <p className="text-[#14243A] bg-white border border-slate-200 rounded-lg p-3 whitespace-pre-wrap">
                      {applicant.software_tools || '—'}
                    </p>
                  </div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-1">
                    الخبرات السابقة
                  </div>
                  <p className="text-[#14243A] bg-white border border-slate-200 rounded-lg p-3 whitespace-pre-wrap">
                    {applicant.experience || '—'}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-1">
                    نبذة عن المتقدم
                  </div>
                  <p className="text-[#14243A] bg-white border border-slate-200 rounded-lg p-3 whitespace-pre-wrap">
                    {applicant.bio || '—'}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500 mb-1">
                    سبب الرغبة في الانضمام إلى خدمة الكاروز
                  </div>
                  <p className="text-[#14243A] bg-white border border-slate-200 rounded-lg p-3 whitespace-pre-wrap">
                    {applicant.motivation || '—'}
                  </p>
                </div>

                {(applicant.portfolio_url || applicant.attachment_url) && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {applicant.portfolio_url && (
                      <a
                        href={applicant.portfolio_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#14243A] hover:bg-[#F4F7FA]"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#19B7B0]" />
                        <span>فتح رابط نماذج الأعمال</span>
                      </a>
                    )}
                    {applicant.attachment_url && (
                      <a
                        href={applicant.attachment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#14243A] hover:bg-[#F4F7FA]"
                      >
                        <Paperclip className="w-3.5 h-3.5 text-[#19B7B0]" />
                        <span>عرض المرفق ({applicant.attachment_name || 'ملف'})</span>
                      </a>
                    )}
                  </div>
                )}

                {applicant.custom_answers &&
                  Object.keys(applicant.custom_answers).length > 0 && (
                    <div className="border-t border-slate-200 pt-4 space-y-2">
                      <div className="text-xs font-bold text-[#14243A]">
                        إجابات الأسئلة الإضافية
                      </div>
                      {Object.entries(applicant.custom_answers).map(([qId, ans]) => {
                        const qLabel =
                          config.custom_questions.find((q) => q.id === qId)?.label ||
                          qId;
                        return (
                          <div
                            key={qId}
                            className="p-3 rounded-lg bg-[#F4F7FA] border border-slate-200 text-xs"
                          >
                            <div className="font-semibold text-slate-700 mb-1">
                              {qLabel}
                            </div>
                            <div className="text-[#14243A]">{ans || '—'}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
              </div>

              {/* Admin Status & Notes */}
              <div className="border-t border-slate-200 pt-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#14243A] mb-1.5">
                      حالة الطلب
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                    >
                      {config.statuses.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#14243A] mb-1.5">
                    ملاحظات أمين الخدمة
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="أضف ملاحظات المتابعة أو نتيجة المقابلة..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                </div>
              </div>
            </>
          ) : (
            /* Full Edit Form */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  الاسم بالكامل
                </label>
                <input
                  type="text"
                  value={formEdit.full_name}
                  onChange={(e) =>
                    setFormEdit((p) => ({ ...p, full_name: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  الهاتف الأساسي
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={formEdit.phone}
                  onChange={(e) =>
                    setFormEdit((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-right"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  WhatsApp
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={formEdit.whatsapp}
                  onChange={(e) =>
                    setFormEdit((p) => ({ ...p, whatsapp: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-right"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={formEdit.email}
                  onChange={(e) =>
                    setFormEdit((p) => ({ ...p, email: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm text-right"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  القطاع
                </label>
                <select
                  value={formEdit.department}
                  onChange={(e) => {
                    const nextDept = e.target.value as DepartmentKey;
                    setFormEdit((p) => ({
                      ...p,
                      department: nextDept,
                      specialization:
                        config.departments[nextDept]?.specializations[0] || '',
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {DEPARTMENT_ORDER.map((dk) => (
                    <option key={dk} value={dk}>
                      {config.departments[dk].title_ar}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  التخصص
                </label>
                <select
                  value={formEdit.specialization}
                  onChange={(e) =>
                    setFormEdit((p) => ({ ...p, specialization: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {editDeptConfig?.specializations.map((sp) => (
                    <option key={sp} value={sp}>
                      {sp}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  المحافظة والإقامة
                </label>
                <input
                  type="text"
                  value={formEdit.governorate}
                  onChange={(e) =>
                    setFormEdit((p) => ({ ...p, governorate: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  الحالة
                </label>
                <select
                  value={formEdit.application_status}
                  onChange={(e) =>
                    setFormEdit((p) => ({
                      ...p,
                      application_status: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {config.statuses.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  المهارات
                </label>
                <textarea
                  rows={2}
                  value={formEdit.skills}
                  onChange={(e) =>
                    setFormEdit((p) => ({ ...p, skills: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ملاحظات أمين الخدمة
                </label>
                <textarea
                  rows={2}
                  value={formEdit.admin_notes}
                  onChange={(e) =>
                    setFormEdit((p) => ({ ...p, admin_notes: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 bg-[#F4F7FA] flex flex-wrap items-center justify-between gap-3">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-white text-red-600 text-xs font-semibold hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف الطلب</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-red-700">
                تأكيد الحذف النهائي؟
              </span>
              <button
                type="button"
                disabled={saving}
                onClick={handleDelete}
                className="px-3 py-1.5 rounded bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
              >
                نعم، احذف
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 rounded border border-slate-300 bg-white text-xs text-slate-700 cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              إغلاق
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={editMode ? handleFullEditSave : handleQuickSave}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#14243A] text-white text-xs sm:text-sm font-semibold hover:bg-[#1e3554] disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{editMode ? 'حفظ تعديلات البيانات' : 'حفظ الحالة والملاحظات'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
