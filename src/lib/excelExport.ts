import ExcelJS from 'exceljs';
import { DEPARTMENT_ORDER } from '../data/defaultConfig';
import { ApplicantRecord, DepartmentKey, PortalConfig } from '../types/portal';

export function toJsDate(ts: unknown): Date | null {
  if (!ts) return null;
  if (ts instanceof Date) return ts;
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate();
  }
  if (typeof ts === 'object' && ts !== null && 'seconds' in ts && typeof (ts as { seconds: number }).seconds === 'number') {
    return new Date((ts as { seconds: number }).seconds * 1000);
  }
  if (typeof ts === 'string' || typeof ts === 'number') {
    const d = new Date(ts);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export function formatArabicDateTime(ts: unknown): string {
  const d = toJsDate(ts);
  if (!d) return '—';
  return new Intl.DateTimeFormat('ar-EG', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

function buildApplicantSheet(
  workbook: ExcelJS.Workbook,
  sheetName: string,
  rows: ApplicantRecord[],
  config: PortalConfig
) {
  const ws = workbook.addWorksheet(sheetName, {
    views: [{ rightToLeft: true, state: 'frozen', ySplit: 1 }],
  });

  const customQuestions = config.custom_questions || [];

  const columns: Partial<ExcelJS.Column>[] = [
    { header: 'رقم الطلب', key: 'applicant_id', width: 20 },
    { header: 'تاريخ ووقت التقديم', key: 'submission_date', width: 22 },
    { header: 'الاسم بالكامل', key: 'full_name', width: 26 },
    { header: 'رقم الهاتف الأساسي', key: 'phone', width: 18 },
    { header: 'رقم WhatsApp', key: 'whatsapp', width: 18 },
    { header: 'البريد الإلكتروني', key: 'email', width: 26 },
    { header: 'المحافظة ومكان الإقامة', key: 'governorate', width: 22 },
    { header: 'تاريخ الميلاد', key: 'birth_date', width: 16 },
    { header: 'المؤهل الدراسي', key: 'education', width: 22 },
    { header: 'الوظيفة الحالية', key: 'occupation', width: 22 },
    { header: 'خدمة سابقة مشابهة', key: 'previous_service', width: 28 },
    { header: 'القطاع المطلوب', key: 'department_label', width: 24 },
    { header: 'التخصص المطلوب', key: 'specialization', width: 24 },
    { header: 'تخصص آخر (تفاصيل)', key: 'other_specialization', width: 22 },
    { header: 'المهارات الشخصية والفنية', key: 'skills', width: 32 },
    { header: 'البرامج والتطبيقات', key: 'software_tools', width: 30 },
    { header: 'الخبرات السابقة', key: 'experience', width: 34 },
    { header: 'الساعات المتاحة أسبوعيًا', key: 'weekly_hours', width: 18 },
    { header: 'أوقات التفرغ', key: 'availability', width: 26 },
    { header: 'نبذة عن المتقدم', key: 'bio', width: 36 },
    { header: 'سبب الرغبة في الانضمام', key: 'motivation', width: 36 },
    { header: 'رابط نماذج الأعمال', key: 'portfolio_url', width: 30 },
    { header: 'رابط الملف المرفق', key: 'attachment_url', width: 30 },
    { header: 'اسم الملف المرفق', key: 'attachment_name', width: 22 },
    { header: 'حالة الطلب', key: 'application_status', width: 20 },
    { header: 'ملاحظات أمين الخدمة', key: 'admin_notes', width: 34 },
  ];

  customQuestions.forEach((q) => {
    columns.push({
      header: q.label,
      key: `custom_${q.id}`,
      width: 28,
    });
  });

  ws.columns = columns;

  // Header Styling
  const headerRow = ws.getRow(1);
  headerRow.height = 30;
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF14243A' },
    };
    cell.font = {
      name: 'Cairo',
      size: 11,
      bold: true,
      color: { argb: 'FFFFFFFF' },
    };
    cell.alignment = {
      vertical: 'middle',
      horizontal: 'right',
      wrapText: true,
    };
    cell.border = {
      bottom: { style: 'medium', color: { argb: 'FFD4AF37' } },
      left: { style: 'thin', color: { argb: 'FF2A3D58' } },
      right: { style: 'thin', color: { argb: 'FF2A3D58' } },
    };
  });

  // Enable Excel AutoFilter across header columns
  if (columns.length > 0) {
    ws.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: columns.length },
    };
  }

  // Data Rows
  rows.forEach((item, index) => {
    const deptTitle =
      config.departments[item.department]?.title_ar || item.department;
    const submittedDate = toJsDate(item.submission_date);

    const rowData: Record<string, unknown> = {
      applicant_id: item.applicant_id,
      submission_date: submittedDate || '',
      full_name: item.full_name,
      phone: item.phone,
      whatsapp: item.whatsapp || '',
      email: item.email || '',
      governorate: item.governorate,
      birth_date: item.birth_date || '',
      education: item.education || '',
      occupation: item.occupation || '',
      previous_service: item.previous_service || '',
      department_label: deptTitle,
      specialization: item.specialization,
      other_specialization: item.other_specialization || '',
      skills: item.skills || '',
      software_tools: item.software_tools || '',
      experience: item.experience || '',
      weekly_hours: item.weekly_hours || '',
      availability: item.availability || '',
      bio: item.bio || '',
      motivation: item.motivation || '',
      portfolio_url: item.portfolio_url || '',
      attachment_url: item.attachment_url
        ? item.attachment_url.startsWith('/') && typeof window !== 'undefined'
          ? `${window.location.origin}${item.attachment_url}`
          : item.attachment_url
        : '',
      attachment_name: item.attachment_name || '',
      application_status: item.application_status,
      admin_notes: item.admin_notes || '',
    };

    customQuestions.forEach((q) => {
      rowData[`custom_${q.id}`] = item.custom_answers?.[q.id] || '';
    });

    const addedRow = ws.addRow(rowData);
    addedRow.height = 24;

    const dateCell = addedRow.getCell('submission_date');
    if (submittedDate) {
      dateCell.numFmt = 'yyyy-mm-dd hh:mm';
    }

    addedRow.eachCell((cell) => {
      cell.font = {
        name: 'IBM Plex Sans Arabic',
        size: 10,
        color: { argb: 'FF14243A' },
      };
      cell.alignment = {
        vertical: 'middle',
        horizontal: 'right',
        wrapText: true,
      };
      if (index % 2 === 1) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF4F7FA' },
        };
      }
      cell.border = {
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });
}

function buildDashboardSheet(
  workbook: ExcelJS.Workbook,
  allApplicants: ApplicantRecord[],
  exportedRows: ApplicantRecord[],
  exportScopeLabel: string,
  config: PortalConfig
) {
  const ws = workbook.addWorksheet('لوحة الإحصائيات', {
    views: [{ rightToLeft: true }],
  });

  ws.columns = [
    { key: 'metric', width: 38 },
    { key: 'value', width: 22 },
    { key: 'notes', width: 42 },
  ];

  const titleRow = ws.addRow([
    `${config.service_name} — تقرير إحصائيات المتقدمين`,
    '',
    `تاريخ التصدير: ${formatArabicDateTime(new Date())}`,
  ]);
  titleRow.height = 32;
  titleRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF14243A' } };
    cell.font = { name: 'Cairo', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle', horizontal: 'right' };
  });

  ws.addRow(['نطاق التصدير الحالي', exportScopeLabel, `إجمالي السجلات المصدرة: ${exportedRows.length}`]);
  ws.addRow([]);

  const section1 = ws.addRow(['أولاً: الإحصائيات العامة والقطاعات', 'العدد', 'النسبة المئوية']);
  section1.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF19B7B0' } };
    cell.font = { name: 'Cairo', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle', horizontal: 'right' };
  });

  const total = exportedRows.length || 1;
  ws.addRow(['إجمالي المتقدمين في هذا التقرير', exportedRows.length, '100%']);
  ws.addRow(['إجمالي جميع المتقدمين بقاعدة البيانات', allApplicants.length, '']);

  DEPARTMENT_ORDER.forEach((deptKey: DepartmentKey) => {
    const count = exportedRows.filter((a) => a.department === deptKey).length;
    const pct = `${Math.round((count / total) * 100)}%`;
    ws.addRow([config.departments[deptKey].title_ar, count, pct]);
  });

  ws.addRow([]);
  const section2 = ws.addRow(['ثانياً: توزيع حالات الطلبات', 'العدد', 'النسبة المئوية']);
  section2.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF14243A' } };
    cell.font = { name: 'Cairo', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { vertical: 'middle', horizontal: 'right' };
  });

  config.statuses.forEach((status) => {
    const count = exportedRows.filter((a) => a.application_status === status).length;
    const pct = `${Math.round((count / total) * 100)}%`;
    ws.addRow([status, count, pct]);
  });

  ws.addRow([]);
  const section3 = ws.addRow(['ثالثاً: توزيع المتقدمين حسب التخصص', 'العدد', 'القطاع']);
  section3.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD4AF37' } };
    cell.font = { name: 'Cairo', size: 11, bold: true, color: { argb: 'FF14243A' } };
    cell.alignment = { vertical: 'middle', horizontal: 'right' };
  });

  const specCounts = new Map<string, { count: number; dept: string }>();
  exportedRows.forEach((a) => {
    const label =
      a.specialization === 'تخصص آخر' && a.other_specialization
        ? `${a.specialization} (${a.other_specialization})`
        : a.specialization;
    const prev = specCounts.get(label);
    const deptName = config.departments[a.department]?.short_label || a.department;
    specCounts.set(label, { count: (prev?.count || 0) + 1, dept: deptName });
  });

  Array.from(specCounts.entries())
    .sort((a, b) => b[1].count - a[1].count)
    .forEach(([spec, info]) => {
      ws.addRow([spec, info.count, info.dept]);
    });
}

export async function exportApplicantsToExcel(options: {
  allApplicants: ApplicantRecord[];
  filteredApplicants: ApplicantRecord[];
  scope: 'all' | 'filtered' | 'department' | 'status';
  scopeValue?: string;
  config: PortalConfig;
}): Promise<string> {
  const { allApplicants, filteredApplicants, scope, scopeValue, config } = options;

  let targetRows = allApplicants;
  let scopeLabel = 'جميع المتقدمين';

  if (scope === 'filtered') {
    targetRows = filteredApplicants;
    scopeLabel = 'النتائج المفلترة الحالية';
  } else if (scope === 'department' && scopeValue) {
    targetRows = allApplicants.filter((a) => a.department === scopeValue);
    scopeLabel = config.departments[scopeValue as DepartmentKey]?.title_ar || scopeValue;
  } else if (scope === 'status' && scopeValue) {
    targetRows = allApplicants.filter((a) => a.application_status === scopeValue);
    scopeLabel = `حالة الطلب: ${scopeValue}`;
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = config.service_name;
  workbook.created = new Date();
  workbook.modified = new Date();

  // 1. Dashboard Summary Sheet
  buildDashboardSheet(workbook, allApplicants, targetRows, scopeLabel, config);

  // 2. Main Master Sheet (All exported applicants)
  buildApplicantSheet(workbook, 'جميع المتقدمين', targetRows, config);

  // 3. Dedicated Sheet per Department
  DEPARTMENT_ORDER.forEach((deptKey) => {
    const deptRows = targetRows.filter((a) => a.department === deptKey);
    const sheetTitle = config.departments[deptKey].short_label.slice(0, 30);
    buildApplicantSheet(workbook, sheetTitle, deptRows, config);
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const dateTag = new Date().toISOString().slice(0, 10);
  const fileName = `EL_KAROZ_Servants_${dateTag}.xlsx`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return fileName;
}
