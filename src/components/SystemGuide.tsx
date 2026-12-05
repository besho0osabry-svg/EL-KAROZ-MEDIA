import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Lock,
  Settings,
  Share2,
} from 'lucide-react';
import {
  PRIMARY_ADMIN_EMAIL,
  REFERENCE_FORM_REVIEW_CHECKLIST,
  REFERENCE_GOOGLE_FORM_URL,
} from '../data/defaultConfig';

interface SystemGuideProps {
  onGoRegister: () => void;
  onGoAdmin: () => void;
}

export const SystemGuide: React.FC<SystemGuideProps> = ({
  onGoRegister,
  onGoAdmin,
}) => {
  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 mb-8">
        <p className="text-xs font-medium text-[#19B7B0] mb-2">
          التوثيق الفني والتشغيلي
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14243A] mb-3">
          دليل تشغيل وإعداد بوابة خدمة الكاروز
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
          يشرح هذا الدليل خطوات استقبال الطلبات، إدارة الخدام عبر لوحة أمين الخدمة،
          تصدير ملفات Excel، واستكمال مراجعة الأسئلة من النموذج المرجعي.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-[#14243A]/5 text-[#14243A] flex items-center justify-center">
              <Share2 className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#14243A]">
              1. مشاركة رابط التسجيل العام
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            يمكن نشر رابط البوابة مباشرة في مجموعات الكنيسة أو على صفحات التواصل،
            ويعمل بكفاءة على الهواتف الذكية وأجهزة الكمبيوتر دون اشتراط تسجيل دخول
            للمتقدمين.
          </p>
          <button
            type="button"
            onClick={onGoRegister}
            className="text-sm font-semibold text-[#19B7B0] hover:underline cursor-pointer"
          >
            الانتقال إلى نموذج التسجيل ←
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-[#14243A]/5 text-[#14243A] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#14243A]">
              2. صلاحيات أمين الخدمة والخصوصية
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed mb-4">
            جميع بيانات المتقدمين محمية بقواعد أمان Firebase Firestore ولا يمكن لأي
            متقدم الاطلاع على طلبات الآخرين. يدخل أمين الخدمة بحساب Google المصرّح
            له (<span dir="ltr" className="font-mono-tabular">{PRIMARY_ADMIN_EMAIL}</span>)
            أو أي أمين خدمة تتم إضافته من داخل اللوحة.
          </p>
          <button
            type="button"
            onClick={onGoAdmin}
            className="text-sm font-semibold text-[#19B7B0] hover:underline cursor-pointer"
          >
            الانتقال إلى لوحة الإدارة ←
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-[#14243A]/5 text-[#14243A] flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#14243A]">
              3. التصدير الحقيقي إلى Excel (XLSX)
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            من لوحة الإدارة يمكن الضغط على زر <strong>EXPORT TO EXCEL</strong> لتنزيل
            ملف XLSX حقيقي قابل للتعديل، يتضمن ورقة إحصائيات Dashboard، وورقة رئيسية
            لكل المتقدمين، وورقة مستقلة لكل قطاع مع دعم RTL وتثبيت الصف الأول
            وتفعيل الفلاتر تلقائيًا.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-[#14243A]/5 text-[#14243A] flex items-center justify-center">
              <Settings className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-[#14243A]">
              4. تخصيص التخصصات والحقول والأسئلة
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            من تبويب «إعدادات النظام والنموذج» يستطيع أمين الخدمة تعديل اسم الخدمة،
            الشعار، وصف القطاعات، إضافة أو تعديل التخصصات، التحكم في الحقول
            الإلزامية، وتعديل رسالة التأكيد وحالات الطلبات.
          </p>
        </div>
      </div>

      {/* Transparent Google Form Review Notice */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-4">
          <Database className="w-5 h-5 text-[#D4AF37]" />
          <h2 className="font-display text-xl font-bold text-[#14243A]">
            قائمة المراجعة الخاصة بنموذج Google Forms المرجعي
          </h2>
        </div>
        <p className="text-sm text-slate-600 leading-relaxed mb-4">
          الرابط المرجعي ({' '}
          <a
            href={REFERENCE_GOOGLE_FORM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#19B7B0] underline break-all"
          >
            فتح النموذج الأصلي
          </a>{' '}
          ) يتطلب تسجيل الدخول بحساب Google، لذلك لم يتم سحب الأسئلة تلقائيًا حفاظًا
          على الدقة وعدم اختراع أي بيانات. بعد تسجيل دخول أمين الخدمة، يمكنك استخدام
          قسم <strong>«إعدادات النظام ← الأسئلة المخصصة»</strong> لإضافة أي سؤال من
          النموذج الأصلي بنفس نصه وترتيبه واختياراته:
        </p>

        <div className="space-y-3">
          {REFERENCE_FORM_REVIEW_CHECKLIST.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-lg bg-[#F4F7FA] border border-slate-200 flex items-start gap-3"
            >
              <CheckCircle2 className="w-4 h-4 text-[#19B7B0] shrink-0 mt-1" />
              <div>
                <div className="text-sm font-semibold text-[#14243A] mb-1">
                  {item.title}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{item.note}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 flex items-center gap-2 text-xs text-slate-500">
          <BookOpen className="w-4 h-4 text-slate-400" />
          <span>
            يتم حفظ جميع إجابات الأسئلة المضافة في قاعدة البيانات وتصديرها كأعمدة
            مستقلة في ملف Excel تلقائيًا.
          </span>
        </div>
      </div>
    </div>
  );
};
