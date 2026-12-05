import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Mail,
  MapPin,
  Phone,
  Share2,
} from 'lucide-react';
import { DEPARTMENT_ORDER } from '../data/defaultConfig';
import { DepartmentKey, PortalConfig } from '../types/portal';

interface LandingPageProps {
  config: PortalConfig;
  onStartRegistration: (preselectedDepartment?: DepartmentKey) => void;
  onOpenGuide: () => void;
  onOpenAdmin: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  config,
  onStartRegistration,
  onOpenGuide,
  onOpenAdmin,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?view=register`
      : '';

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <main className="bg-[#F4F7FA]">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs sm:text-sm font-medium text-[#19B7B0] mb-3">
                خدمة الكاروز للميديا المسيحية القبطية الأرثوذكسية · EL KAROZ MEDIA
              </p>
              <h1
                className="font-display font-bold text-[#14243A] leading-[1.25] mb-5"
                style={{
                  fontSize: 'clamp(2rem, 3.8vw, 3.35rem)',
                  textWrap: 'balance',
                }}
              >
                بوابة تسجيل وانضمام الخدام الجدد إلى خدمة الكاروز
              </h1>
              <p className="text-base text-slate-600 leading-[1.75] max-w-[62ch] mb-8">
                {config.service_subtitle} — انضم بمهاراتك الإعلامية أو التعليمية أو
                الطقسية للخدمة ضمن فرق متخصصة تعمل بروح كنسية منظمة لخدمة الكنيسة
                والمجتمع الرقمي والقرى المحتاجة.
              </p>

              <div className="flex flex-wrap items-center gap-4 mb-10">
                <button
                  type="button"
                  onClick={() => onStartRegistration()}
                  className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-lg bg-[#14243A] text-white text-sm sm:text-base font-semibold hover:bg-[#1e3554] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>ابدأ تسجيل طلب الانضمام</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <a
                  href="#departments"
                  className="inline-flex items-center px-5 py-3.5 rounded-lg border border-slate-300 bg-white text-[#14243A] text-sm sm:text-base font-medium hover:bg-[#F4F7FA] transition-colors whitespace-nowrap"
                >
                  استعراض القطاعات الثلاثة
                </a>
              </div>

              {/* Clean typographic summary strip (zero pills) */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200">
                <div>
                  <div className="font-display text-2xl font-bold text-[#14243A] tabular-nums">
                    3
                  </div>
                  <div className="text-xs text-slate-500 mt-1">قطاعات خدمة متخصصة</div>
                </div>
                <div>
                  <div className="font-display text-2xl font-bold text-[#14243A] tabular-nums">
                    {Object.values(config.departments).reduce(
                      (acc, d) => acc + d.specializations.length,
                      0
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">تخصصًا ومسارًا متاحًا</div>
                </div>
                <div>
                  <div className="font-display text-2xl font-bold text-[#19B7B0] tabular-nums">
                    4
                  </div>
                  <div className="text-xs text-slate-500 mt-1">خطوات واضحة للتسجيل</div>
                </div>
              </div>
            </div>

            {/* Visual Anchor Column */}
            <div className="lg:col-span-6 flex">
              <div className="relative w-full rounded-xl overflow-hidden border border-slate-200 bg-[#14243A] min-h-[280px] lg:min-h-[440px]">
                <img
                  src="/src/assets/images/hero_karoz_studio_1796472488997.jpg"
                  alt="استوديو الإنتاج الإعلامي لخدمة الكاروز للميديا"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover lg:h-full"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#14243A]/80 via-[#14243A]/15 to-transparent"
                />
                <div className="absolute bottom-5 right-5 left-5 text-white">
                  <p className="text-xs text-[#D4AF37] font-medium mb-1">
                    EL KAROZ – SERVANTS REGISTRATION PORTAL
                  </p>
                  <p className="text-sm sm:text-base font-medium leading-relaxed">
                    منظومة متكاملة لاستقبال طلبات الخدام وتوجيه كل موهبة إلى القطاع الأنسب.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The Three Departments Showcase */}
      <section id="departments" className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-[#19B7B0] mb-2">
              هيكل الخدمة والتخصصات
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14243A]">
              القطاعات الثلاثة لخدمة الكاروز
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-xl leading-relaxed">
            اختر القطاع الأقرب لموهبتك ودعوتك في الخدمة؛ عند بدء التسجيل ستظهر لك
            تخصصات القطاع الذي تختاره مباشرة.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {DEPARTMENT_ORDER.map((deptKey, idx) => {
            const dept = config.departments[deptKey];
            const previewSpecs = dept.specializations.slice(0, 5);
            const remainingCount = Math.max(
              0,
              dept.specializations.length - previewSpecs.length
            );

            return (
              <article
                key={dept.key}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#14243A] relative overflow-hidden">
                  <img
                    src={dept.image_url}
                    alt={dept.title_ar}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#14243A]/75 via-transparent to-transparent"
                  />
                  <div className="absolute bottom-3 right-4 left-4 flex items-center justify-between text-white">
                    <span className="text-xs font-mono-tabular text-[#D4AF37]">
                      0{idx + 1} · {dept.title_en}
                    </span>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col">
                  <h3 className="font-display text-xl font-bold text-[#14243A] mb-2">
                    {dept.title_ar}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-5">
                    {dept.description}
                  </p>

                  <div className="border-t border-slate-100 pt-4 mb-6 flex-1">
                    <div className="text-xs font-semibold text-slate-500 mb-2">
                      أبرز التخصصات المتاحة ({dept.specializations.length}):
                    </div>
                    <p className="text-xs text-slate-600 leading-7">
                      {previewSpecs.join(' · ')}
                      {remainingCount > 0 ? ` · +${remainingCount} تخصصات أخرى` : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartRegistration(dept.key)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#F4F7FA] hover:bg-[#19B7B0] text-[#14243A] hover:text-white border border-slate-200 hover:border-[#19B7B0] text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>التسجيل في {dept.short_label}</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Registration Flow & Public Share Link */}
      <section className="bg-white border-t border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium text-[#19B7B0] mb-2">
                آلية الانضمام والمتابعة
              </p>
              <h2 className="font-display text-2xl font-bold text-[#14243A] mb-6">
                رحلة المتقدم من تعبئة النموذج حتى الانضمام الفعلي
              </h2>

              <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
                <div className="py-5 flex gap-4">
                  <span className="font-mono-tabular text-sm font-semibold text-[#19B7B0] shrink-0 pt-0.5">
                    01.
                  </span>
                  <div>
                    <h3 className="font-display font-bold text-base text-[#14243A] mb-1">
                      تعبئة البيانات الشخصية واختيار القطاع والتخصص
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      نموذج منظم من 4 خطوات مع حفظ كامل للبيانات والتحقق الفوري من
                      الحقول الإلزامية وإمكانية إرفاق نماذج الأعمال.
                    </p>
                  </div>
                </div>

                <div className="py-5 flex gap-4">
                  <span className="font-mono-tabular text-sm font-semibold text-[#19B7B0] shrink-0 pt-0.5">
                    02.
                  </span>
                  <div>
                    <h3 className="font-display font-bold text-base text-[#14243A] mb-1">
                      إصدار رقم طلب فريد وتوثيق موعد التقديم
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      بمجرد الإرسال يتم حفظ الطلب في قاعدة البيانات الدائمة وإصدار رقم
                      متابعة فريد لك مع رسالة تأكيد فورية.
                    </p>
                  </div>
                </div>

                <div className="py-5 flex gap-4">
                  <span className="font-mono-tabular text-sm font-semibold text-[#19B7B0] shrink-0 pt-0.5">
                    03.
                  </span>
                  <div>
                    <h3 className="font-display font-bold text-base text-[#14243A] mb-1">
                      مراجعة أمين الخدمة والتواصل للمقابلة
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      يراجع أمين الخدمة الطلبات عبر لوحة الإدارة المحمية ويتواصل مع
                      المتقدمين لتحديد الخطوة التالية في الخدمة.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Public Share Link Card */}
            <div className="lg:col-span-5 bg-[#14243A] text-white rounded-xl p-7">
              <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-medium mb-3">
                <Share2 className="w-4 h-4" />
                <span>الرابط العام للتسجيل</span>
              </div>
              <h3 className="font-display text-xl font-bold mb-3">
                مشاركة بوابة التسجيل مع الراغبين في الخدمة
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed mb-6">
                يمكن فتح الرابط مباشرة من أي هاتف محمول أو كمبيوتر لإتمام التسجيل دون
                الحاجة لإنشاء حساب مسبق.
              </p>

              <div className="bg-white/10 border border-white/15 rounded-lg p-3 mb-4 flex items-center justify-between gap-2">
                <span
                  dir="ltr"
                  className="text-xs font-mono-tabular text-slate-200 truncate"
                >
                  {shareUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#19B7B0] text-[#14243A] text-xs font-semibold hover:bg-[#22cfc7] transition-colors shrink-0 cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ الرابط</span>
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => onStartRegistration()}
                className="w-full py-3 rounded-lg bg-[#D4AF37] text-[#14243A] text-sm font-bold hover:bg-[#e0be4e] transition-colors cursor-pointer"
              >
                فتح نموذج التسجيل الآن
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-[#14243A] text-slate-300">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-white/10">
            <div>
              <div className="font-display text-base font-bold text-white mb-2">
                {config.service_name}
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                بوابة تسجيل وإدارة الخدام الرسمية لخدمة الكاروز للميديا المسيحية
                القبطية الأرثوذكسية.
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-semibold text-white mb-2">بيانات التواصل</div>
              {config.contact_email && (
                <div className="flex items-center gap-2 text-slate-300">
                  <Mail className="w-3.5 h-3.5 text-[#19B7B0]" />
                  <span dir="ltr">{config.contact_email}</span>
                </div>
              )}
              {config.contact_phone && (
                <div className="flex items-center gap-2 text-slate-300">
                  <Phone className="w-3.5 h-3.5 text-[#19B7B0]" />
                  <span dir="ltr">{config.contact_phone}</span>
                </div>
              )}
              {config.contact_address && (
                <div className="flex items-center gap-2 text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-[#19B7B0]" />
                  <span>{config.contact_address}</span>
                </div>
              )}
            </div>

            <div className="flex flex-col items-start md:items-end justify-between gap-3 text-xs">
              <div className="flex flex-wrap gap-5">
                <button
                  type="button"
                  onClick={() => onStartRegistration()}
                  className="text-slate-300 hover:text-white cursor-pointer"
                >
                  نموذج التسجيل
                </button>
                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="text-slate-300 hover:text-white cursor-pointer"
                >
                  دليل التشغيل
                </button>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="text-[#D4AF37] hover:underline cursor-pointer"
                >
                  دخول أمين الخدمة
                </button>
              </div>
              <p className="text-slate-500">
                © {new Date().getFullYear()} خدمة الكاروز للميديا – EL KAROZ MEDIA
              </p>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
};
