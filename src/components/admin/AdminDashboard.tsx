import React, { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  ArrowUpDown,
  BarChart3,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  History,
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { DEPARTMENT_ORDER, PRIMARY_ADMIN_EMAIL } from '../../data/defaultConfig';
import {
  exportApplicantsToExcel,
  formatArabicDateTime,
  toJsDate,
} from '../../lib/excelExport';
import { auth, googleProvider } from '../../lib/firebase';
import {
  addAdminUser,
  checkIsUserAdmin,
  deleteApplicantRecord,
  fetchAdminUsers,
  fetchApplicants,
  fetchAuditLogs,
  removeAdminUser,
  updateApplicantStatusAndNotes,
  writeAuditLog,
} from '../../lib/portalService';
import {
  AdminUserRecord,
  ApplicantRecord,
  AuditLogRecord,
  DepartmentKey,
  PortalConfig,
} from '../../types/portal';
import { AdminSettingsPanel } from './AdminSettingsPanel';
import { ApplicantModal } from './ApplicantModal';

type AdminTab = 'overview' | 'export' | 'settings' | 'audit';

interface AdminDashboardProps {
  config: PortalConfig;
  onConfigUpdated: (nextConfig: PortalConfig) => void;
}

function getStatusColorClass(status: string): string {
  if (status === 'مقبول') return 'text-emerald-700 font-semibold';
  if (status === 'غير مقبول') return 'text-red-700 font-semibold';
  if (status === 'جديد') return 'text-[#19B7B0] font-semibold';
  if (status === 'مقابلة أو تواصل') return 'text-amber-700 font-semibold';
  return 'text-[#14243A] font-medium';
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  config,
  onConfigUpdated,
}) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [applicants, setApplicants] = useState<ApplicantRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState<'all' | DepartmentKey>('all');
  const [specFilter, setSpecFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  // Modals & export state
  const [selectedApplicant, setSelectedApplicant] =
    useState<ApplicantRecord | null>(null);
  const [modalEditMode, setModalEditMode] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ApplicantRecord | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState('');
  const [exportDept, setExportDept] = useState<DepartmentKey>('social_media');
  const [exportStatus, setExportStatus] = useState<string>('جديد');

  // New admin form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const ok = await checkIsUserAdmin(u);
        setIsAdmin(ok);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadDashboardData = async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    try {
      const [apps, logs, admins] = await Promise.all([
        fetchApplicants(500),
        fetchAuditLogs(100),
        fetchAdminUsers(),
      ]);
      setApplicants(apps);
      setAuditLogs(logs);
      setAdminUsers(admins);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (authReady && isAdmin) {
      loadDashboardData();
    }
  }, [authReady, isAdmin]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'تعذر تسجيل الدخول بحساب Google.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const availableSpecializations = useMemo(() => {
    if (deptFilter !== 'all') {
      return config.departments[deptFilter]?.specializations || [];
    }
    const set = new Set<string>();
    DEPARTMENT_ORDER.forEach((dk) => {
      config.departments[dk]?.specializations.forEach((s) => set.add(s));
    });
    return Array.from(set);
  }, [deptFilter, config]);

  const filteredApplicants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = applicants.filter((item) => {
      if (deptFilter !== 'all' && item.department !== deptFilter) return false;
      if (specFilter !== 'all' && item.specialization !== specFilter)
        return false;
      if (statusFilter !== 'all' && item.application_status !== statusFilter)
        return false;
      if (q) {
        const matchName = item.full_name.toLowerCase().includes(q);
        const matchPhone = item.phone.toLowerCase().includes(q);
        const matchId = item.applicant_id.toLowerCase().includes(q);
        if (!matchName && !matchPhone && !matchId) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      const da = toJsDate(a.submission_date)?.getTime() || 0;
      const dbTime = toJsDate(b.submission_date)?.getTime() || 0;
      return sortOrder === 'desc' ? dbTime - da : da - dbTime;
    });

    return list;
  }, [applicants, searchQuery, deptFilter, specFilter, statusFilter, sortOrder]);

  // Statistics calculations
  const stats = useMemo(() => {
    const total = applicants.length;
    const socialMedia = applicants.filter(
      (a) => a.department === 'social_media'
    ).length;
    const baniElNour = applicants.filter(
      (a) => a.department === 'bani_el_nour'
    ).length;
    const nourWeMelh = applicants.filter(
      (a) => a.department === 'nour_we_melh'
    ).length;
    const newCount = applicants.filter(
      (a) => a.application_status === 'جديد'
    ).length;
    const reviewingCount = applicants.filter(
      (a) => a.application_status === 'قيد المراجعة'
    ).length;
    const acceptedCount = applicants.filter(
      (a) => a.application_status === 'مقبول'
    ).length;
    const rejectedCount = applicants.filter(
      (a) => a.application_status === 'غير مقبول'
    ).length;

    const specMap = new Map<string, number>();
    applicants.forEach((a) => {
      const key =
        a.specialization === 'تخصص آخر' && a.other_specialization
          ? `${a.specialization} (${a.other_specialization})`
          : a.specialization;
      specMap.set(key, (specMap.get(key) || 0) + 1);
    });
    const topSpecializations = Array.from(specMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    return {
      total,
      socialMedia,
      baniElNour,
      nourWeMelh,
      newCount,
      reviewingCount,
      acceptedCount,
      rejectedCount,
      topSpecializations,
    };
  }, [applicants]);

  const handleQuickStatusChange = async (
    item: ApplicantRecord,
    nextStatus: string
  ) => {
    if (!user) return;
    await updateApplicantStatusAndNotes(
      item.id || item.applicant_id,
      item.full_name,
      nextStatus,
      item.admin_notes || '',
      user
    );
    setApplicants((prev) =>
      prev.map((a) =>
        (a.id || a.applicant_id) === (item.id || item.applicant_id)
          ? { ...a, application_status: nextStatus }
          : a
      )
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !user) return;
    await deleteApplicantRecord(
      deleteTarget.id || deleteTarget.applicant_id,
      deleteTarget.full_name,
      user
    );
    setDeleteTarget(null);
    await loadDashboardData();
  };

  const handleExportExcel = async (
    scope: 'all' | 'filtered' | 'department' | 'status',
    scopeValue?: string
  ) => {
    if (!user) return;
    setExporting(true);
    setExportMessage('');
    try {
      const fileName = await exportApplicantsToExcel({
        allApplicants: applicants,
        filteredApplicants,
        scope,
        scopeValue,
        config,
      });
      await writeAuditLog(
        {
          action: 'EXPORT_EXCEL',
          target_id: scope,
          target_label: fileName,
          details: `تم تصدير ملف Excel بصيغة XLSX (${scope}${scopeValue ? `: ${scopeValue}` : ''}).`,
        },
        user
      );
      setExportMessage(`تم تنزيل ملف Excel بنجاح: ${fileName}`);
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadJsonBackup = async () => {
    if (!user) return;
    const backup = {
      exported_at: new Date().toISOString(),
      service_name: config.service_name,
      config,
      applicants,
      audit_logs: auditLogs,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    });
    const dateTag = new Date().toISOString().slice(0, 10);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EL_KAROZ_Backup_${dateTag}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    await writeAuditLog(
      {
        action: 'BACKUP_JSON',
        target_id: 'full_backup',
        target_label: `EL_KAROZ_Backup_${dateTag}.json`,
        details: `تم تنزيل نسخة احتياطية كاملة (${applicants.length} طلب).`,
      },
      user
    );
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newAdminUid.trim() || !newAdminEmail.trim() || !newAdminName.trim()) {
      return;
    }
    setAddingAdmin(true);
    try {
      await addAdminUser(newAdminUid, newAdminEmail, newAdminName, user);
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      await loadDashboardData();
    } finally {
      setAddingAdmin(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#19B7B0]" />
      </div>
    );
  }

  // Login Gate
  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#14243A] text-[#D4AF37] flex items-center justify-center mx-auto mb-5">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#14243A] mb-3">
            دخول لوحة تحكم أمين الخدمة
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            للحفاظ على سرية بيانات المتقدمين، يقتصر الدخول على أمين الخدمة
            والمسؤولين المعتمدين عبر حساب Google المصرّح به.
          </p>

          {authError && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full py-3 px-5 rounded-lg bg-[#14243A] text-white text-sm font-semibold hover:bg-[#1e3554] transition-colors cursor-pointer"
          >
            تسجيل الدخول بحساب Google
          </button>
        </div>
      </div>
    );
  }

  // Unauthorized Signed-In User Gate
  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <h1 className="font-display text-xl font-bold text-[#14243A] mb-3">
            الحساب غير مصرح له بإدارة البوابة
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            تم تسجيل الدخول بالبريد{' '}
            <strong dir="ltr" className="font-mono-tabular">
              {user.email}
            </strong>{' '}
            ولكنه غير مدرج ضمن قائمة أمناء الخدمة المعتمدين.
          </p>
          <div className="p-3 rounded-lg bg-[#F4F7FA] border border-slate-200 text-xs text-slate-600 mb-6">
            معرّف المستخدم (UID) لمنح الصلاحية من أمين الخدمة الرئيسي:{' '}
            <div dir="ltr" className="font-mono-tabular font-bold text-[#14243A] mt-1 select-all">
              {user.uid}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-[#14243A] hover:bg-[#F4F7FA] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8">
      {/* Admin Top Workspace Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#19B7B0] font-medium mb-1">
            لوحة تحكم أمين الخدمة · {user.email}
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-[#14243A]">
            إدارة طلبات الانضمام إلى خدمة الكاروز
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={loadDashboardData}
            disabled={loadingData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm font-medium text-[#14243A] hover:bg-[#F4F7FA] cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>

          <button
            type="button"
            onClick={() =>
              handleExportExcel(
                filteredApplicants.length !== applicants.length ? 'filtered' : 'all'
              )
            }
            disabled={exporting || applicants.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#19B7B0] text-[#14243A] text-xs sm:text-sm font-bold hover:bg-[#22cfc7] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {exporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="w-4 h-4" />
            )}
            <span>EXPORT TO EXCEL</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm font-medium text-slate-600 hover:text-red-600 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>خروج</span>
          </button>
        </div>
      </div>

      {exportMessage && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between gap-4">
          <span>{exportMessage}</span>
          <button
            type="button"
            onClick={() => setExportMessage('')}
            className="text-xs underline cursor-pointer"
          >
            إخفاء
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-3 space-y-1">
          {[
            { id: 'overview' as AdminTab, label: 'الطلبات والإحصائيات', icon: Users },
            {
              id: 'export' as AdminTab,
              label: 'تصدير Excel والنسخ الاحتياطي',
              icon: FileSpreadsheet,
            },
            {
              id: 'settings' as AdminTab,
              label: 'إعدادات النظام والنموذج',
              icon: Settings,
            },
            {
              id: 'audit' as AdminTab,
              label: 'سجل النشاط والصلاحيات',
              icon: History,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#14243A] text-white font-semibold'
                    : 'text-[#14243A] hover:bg-[#F4F7FA]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#19B7B0]' : 'text-slate-500'}`} />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Viewport */}
        <div className="lg:col-span-9 space-y-6">
          {activeTab === 'overview' && (
            <>
              {/* KPI Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500 mb-1">إجمالي المتقدمين</div>
                  <div className="font-display text-3xl font-bold text-[#14243A] tabular-nums">
                    {stats.total}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500 mb-1">طلبات جديدة</div>
                  <div className="font-display text-3xl font-bold text-[#19B7B0] tabular-nums">
                    {stats.newCount}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500 mb-1">قيد المراجعة</div>
                  <div className="font-display text-3xl font-bold text-amber-600 tabular-nums">
                    {stats.reviewingCount}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500 mb-1">المقبولون / غير المقبولين</div>
                  <div className="font-display text-2xl font-bold tabular-nums">
                    <span className="text-emerald-700">{stats.acceptedCount}</span>
                    <span className="text-slate-300 mx-1.5">/</span>
                    <span className="text-red-700">{stats.rejectedCount}</span>
                  </div>
                </div>
              </div>

              {/* Departments & Specializations Analytics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#14243A] mb-4">
                    <BarChart3 className="w-4 h-4 text-[#19B7B0]" />
                    <span>توزيع المتقدمين حسب القطاع</span>
                  </div>
                  <div className="space-y-4">
                    {[
                      {
                        label: config.departments.social_media.title_ar,
                        count: stats.socialMedia,
                      },
                      {
                        label: config.departments.bani_el_nour.title_ar,
                        count: stats.baniElNour,
                      },
                      {
                        label: config.departments.nour_we_melh.title_ar,
                        count: stats.nourWeMelh,
                      },
                    ].map((row) => {
                      const pct =
                        stats.total > 0
                          ? Math.round((row.count / stats.total) * 100)
                          : 0;
                      return (
                        <div key={row.label}>
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="font-medium text-[#14243A]">
                              {row.label}
                            </span>
                            <span className="font-mono-tabular text-slate-600">
                              {row.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 bg-[#F4F7FA] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#14243A]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="text-sm font-bold text-[#14243A] mb-4">
                    توزيع المتقدمين حسب التخصص
                  </div>
                  {stats.topSpecializations.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      لا توجد بيانات تخصصات مسجلة بعد.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {stats.topSpecializations.map(([spec, count]) => (
                        <div
                          key={spec}
                          className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-none"
                        >
                          <span className="text-[#14243A] font-medium truncate">
                            {spec}
                          </span>
                          <span className="font-mono-tabular font-semibold text-[#19B7B0] shrink-0">
                            {count}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Search, Filters & Applicants Interactive Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-5 border-b border-slate-200 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="font-display text-lg font-bold text-[#14243A]">
                      سجل المتقدمين ({filteredApplicants.length})
                    </h2>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'))
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-[#14243A] hover:bg-[#F4F7FA] cursor-pointer"
                      >
                        <ArrowUpDown className="w-3.5 h-3.5" />
                        <span>
                          {sortOrder === 'desc' ? 'الأحدث أولاً' : 'الأقدم أولاً'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleExportExcel('filtered')}
                        disabled={exporting || filteredApplicants.length === 0}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14243A] text-white text-xs font-semibold hover:bg-[#1e3554] disabled:opacity-50 cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-[#19B7B0]" />
                        <span>تصدير المفلتر Excel</span>
                      </button>
                    </div>
                  </div>

                  {/* Filter Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="بحث بالاسم، الهاتف، رقم الطلب..."
                        className="w-full pr-9 pl-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm"
                      />
                    </div>

                    <select
                      value={deptFilter}
                      onChange={(e) => {
                        setDeptFilter(e.target.value as 'all' | DepartmentKey);
                        setSpecFilter('all');
                      }}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
                    >
                      <option value="all">كل القطاعات</option>
                      {DEPARTMENT_ORDER.map((dk) => (
                        <option key={dk} value={dk}>
                          {config.departments[dk].title_ar}
                        </option>
                      ))}
                    </select>

                    <select
                      value={specFilter}
                      onChange={(e) => setSpecFilter(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
                    >
                      <option value="all">كل التخصصات</option>
                      {availableSpecializations.map((sp) => (
                        <option key={sp} value={sp}>
                          {sp}
                        </option>
                      ))}
                    </select>

                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm bg-white"
                    >
                      <option value="all">كل الحالات</option>
                      {config.statuses.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Data Table */}
                {loadingData ? (
                  <div className="p-12 text-center text-slate-500 text-sm">
                    <Loader2 className="w-6 h-6 animate-spin text-[#19B7B0] mx-auto mb-2" />
                    <span>جاري تحميل طلبات المتقدمين...</span>
                  </div>
                ) : filteredApplicants.length === 0 ? (
                  <div className="p-12 text-center text-slate-500 text-sm">
                    لا توجد طلبات مطابقة لمعايير البحث والتصفية الحالية.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse">
                      <thead>
                        <tr className="bg-[#F4F7FA] border-b border-slate-200 text-xs font-semibold text-slate-600">
                          <th className="py-3 px-4 whitespace-nowrap">رقم الطلب</th>
                          <th className="py-3 px-4 whitespace-nowrap">الاسم</th>
                          <th className="py-3 px-4 whitespace-nowrap">الهاتف</th>
                          <th className="py-3 px-4 whitespace-nowrap">القطاع</th>
                          <th className="py-3 px-4 whitespace-nowrap">التخصص</th>
                          <th className="py-3 px-4 whitespace-nowrap">تاريخ التقديم</th>
                          <th className="py-3 px-4 whitespace-nowrap">الحالة</th>
                          <th className="py-3 px-4 whitespace-nowrap">الإجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                        {filteredApplicants.map((item) => (
                          <tr
                            key={item.id || item.applicant_id}
                            className="hover:bg-[#F4F7FA]/60 transition-colors"
                          >
                            <td
                              dir="ltr"
                              className="py-3 px-4 font-mono-tabular text-xs font-semibold text-[#14243A] whitespace-nowrap text-right"
                            >
                              {item.applicant_id}
                            </td>
                            <td className="py-3 px-4 font-semibold text-[#14243A] whitespace-nowrap">
                              {item.full_name}
                            </td>
                            <td
                              dir="ltr"
                              className="py-3 px-4 font-mono-tabular text-slate-600 whitespace-nowrap text-right"
                            >
                              {item.phone}
                            </td>
                            <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                              {config.departments[item.department]?.short_label ||
                                item.department}
                            </td>
                            <td className="py-3 px-4 text-slate-700 max-w-[180px] truncate">
                              {item.specialization}
                              {item.other_specialization
                                ? ` (${item.other_specialization})`
                                : ''}
                            </td>
                            <td className="py-3 px-4 font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                              {formatArabicDateTime(item.submission_date)}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <select
                                value={item.application_status}
                                onChange={(e) =>
                                  handleQuickStatusChange(item, e.target.value)
                                }
                                aria-label={`تغيير حالة ${item.full_name}`}
                                className={`px-2 py-1 rounded border border-slate-200 bg-white text-xs ${getStatusColorClass(
                                  item.application_status
                                )}`}
                              >
                                {config.statuses.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModalEditMode(false);
                                    setSelectedApplicant(item);
                                  }}
                                  title="عرض التفاصيل الكاملة"
                                  className="p-1.5 rounded border border-slate-200 hover:bg-white text-[#14243A] cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModalEditMode(true);
                                    setSelectedApplicant(item);
                                  }}
                                  title="تعديل البيانات"
                                  className="p-1.5 rounded border border-slate-200 hover:bg-white text-[#19B7B0] cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(item)}
                                  title="حذف الطلب"
                                  className="p-1.5 rounded border border-slate-200 hover:bg-red-50 text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'export' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#14243A]">
                    تصدير البيانات إلى Excel (XLSX)
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    يُنتج التصدير ملف XLSX حقيقيًا قابلًا للتعديل، داعمًا للغة العربية
                    واتجاه RTL، مع تثبيت الصف الأول، تفعيل الفلاتر، ورقة لوحة
                    الإحصائيات، ورقة رئيسية لكل المتقدمين، وورقة مستقلة لكل قطاع.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-5 rounded-xl bg-[#F4F7FA] border border-slate-200 flex flex-col justify-between gap-4">
                    <div>
                      <h3 className="font-display font-bold text-base text-[#14243A] mb-1">
                        تصدير جميع المتقدمين ({applicants.length})
                      </h3>
                      <p className="text-xs text-slate-600">
                        يشمل كافة السجلات والقطاعات الثلاثة والأسئلة المخصصة.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={exporting || applicants.length === 0}
                      onClick={() => handleExportExcel('all')}
                      className="w-full py-2.5 rounded-lg bg-[#19B7B0] text-[#14243A] text-sm font-bold hover:bg-[#22cfc7] disabled:opacity-50 cursor-pointer"
                    >
                      EXPORT TO EXCEL (الكل)
                    </button>
                  </div>

                  <div className="p-5 rounded-xl bg-[#F4F7FA] border border-slate-200 flex flex-col justify-between gap-4">
                    <div>
                      <h3 className="font-display font-bold text-base text-[#14243A] mb-1">
                        تصدير النتائج المفلترة ({filteredApplicants.length})
                      </h3>
                      <p className="text-xs text-slate-600">
                        تصدير نتائج البحث والفلاتر المطبّقة حاليًا في الجدول.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={exporting || filteredApplicants.length === 0}
                      onClick={() => handleExportExcel('filtered')}
                      className="w-full py-2.5 rounded-lg bg-[#14243A] text-white text-sm font-semibold hover:bg-[#1e3554] disabled:opacity-50 cursor-pointer"
                    >
                      EXPORT TO EXCEL (المفلترة)
                    </button>
                  </div>

                  <div className="p-5 rounded-xl bg-[#F4F7FA] border border-slate-200 space-y-3">
                    <h3 className="font-display font-bold text-base text-[#14243A]">
                      تصدير قطاع محدد
                    </h3>
                    <select
                      value={exportDept}
                      onChange={(e) =>
                        setExportDept(e.target.value as DepartmentKey)
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    >
                      {DEPARTMENT_ORDER.map((dk) => (
                        <option key={dk} value={dk}>
                          {config.departments[dk].title_ar}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={exporting}
                      onClick={() => handleExportExcel('department', exportDept)}
                      className="w-full py-2.5 rounded-lg bg-[#14243A] text-white text-sm font-semibold hover:bg-[#1e3554] cursor-pointer"
                    >
                      تصدير القطاع المختار
                    </button>
                  </div>

                  <div className="p-5 rounded-xl bg-[#F4F7FA] border border-slate-200 space-y-3">
                    <h3 className="font-display font-bold text-base text-[#14243A]">
                      تصدير حسب حالة الطلب
                    </h3>
                    <select
                      value={exportStatus}
                      onChange={(e) => setExportStatus(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    >
                      {config.statuses.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={exporting}
                      onClick={() => handleExportExcel('status', exportStatus)}
                      className="w-full py-2.5 rounded-lg bg-[#14243A] text-white text-sm font-semibold hover:bg-[#1e3554] cursor-pointer"
                    >
                      تصدير الحالة المختارة
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#14243A]">
                    النسخ الاحتياطي الكامل لقاعدة البيانات (JSON)
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    تنزيل نسخة احتياطية شاملة تتضمن بيانات المتقدمين وإعدادات
                    النظام وسجل النشاط الإداري.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadJsonBackup}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-[#14243A] hover:bg-[#F4F7FA] cursor-pointer shrink-0"
                >
                  <Download className="w-4 h-4 text-[#19B7B0]" />
                  <span>تنزيل نسخة احتياطية</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <AdminSettingsPanel
              config={config}
              currentUser={user}
              onConfigSaved={onConfigUpdated}
            />
          )}

          {activeTab === 'audit' && (
            <div className="space-y-6">
              {/* Admins Management */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#14243A]">
                  أمناء الخدمة المصرّح لهم بالدخول
                </h2>
                <div className="p-3.5 rounded-lg bg-[#F4F7FA] border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-[#14243A]">
                      أمين الخدمة الرئيسي:
                    </span>{' '}
                    <span dir="ltr" className="font-mono-tabular">
                      {PRIMARY_ADMIN_EMAIL}
                    </span>
                  </div>
                  <span className="text-[#19B7B0] font-semibold">صلاحية دائمة</span>
                </div>

                {adminUsers.length > 0 && (
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                    {adminUsers.map((adm) => (
                      <div
                        key={adm.uid}
                        className="p-3.5 flex items-center justify-between gap-4 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-[#14243A]">
                            {adm.name}
                          </div>
                          <div dir="ltr" className="font-mono-tabular text-slate-500">
                            {adm.email} · {adm.uid}
                          </div>
                        </div>
                        {adm.uid !== user.uid && (
                          <button
                            type="button"
                            onClick={async () => {
                              await removeAdminUser(adm.uid, adm.email, user);
                              loadDashboardData();
                            }}
                            className="text-red-600 hover:underline cursor-pointer"
                          >
                            إزالة
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={handleAddAdmin}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2"
                >
                  <input
                    type="text"
                    required
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    placeholder="الاسم"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs"
                  />
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="Email"
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs text-right"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      dir="ltr"
                      value={newAdminUid}
                      onChange={(e) => setNewAdminUid(e.target.value)}
                      placeholder="Firebase UID"
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs text-right"
                    />
                    <button
                      type="submit"
                      disabled={addingAdmin}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#14243A] text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>إضافة</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Immutable Audit Logs */}
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="font-display text-lg font-bold text-[#14243A] mb-4">
                  سجل التغييرات الإدارية ({auditLogs.length})
                </h2>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    لا توجد إجراءات إدارية مسجلة بعد.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {auditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <span className="font-mono-tabular font-semibold text-[#19B7B0] ml-2">
                            [{log.action}]
                          </span>
                          <span className="font-semibold text-[#14243A]">
                            {log.target_label}
                          </span>
                          <p className="text-slate-600 mt-0.5">{log.details}</p>
                        </div>
                        <div className="text-slate-500 font-mono-tabular shrink-0 text-left">
                          <div>{log.actor_email}</div>
                          <div>{formatArabicDateTime(log.created_at)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* View / Edit Applicant Modal */}
      {selectedApplicant && (
        <ApplicantModal
          applicant={selectedApplicant}
          config={config}
          currentUser={user}
          initialEditMode={modalEditMode}
          onClose={() => setSelectedApplicant(null)}
          onUpdated={loadDashboardData}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#14243A]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[#14243A]">
              تأكيد حذف الطلب نهائيًا
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              هل أنت متأكد من حذف طلب <strong>{deleteTarget.full_name}</strong> (
              <span dir="ltr" className="font-mono-tabular">
                {deleteTarget.applicant_id}
              </span>
              )؟ لا يمكن التراجع عن هذا الإجراء وسيتم تسجيله في سجل النشاط.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-medium text-slate-700 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs sm:text-sm font-semibold hover:bg-red-700 cursor-pointer"
              >
                نعم، حذف الطلب
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
