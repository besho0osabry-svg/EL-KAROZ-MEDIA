import { DepartmentKey, PortalConfig } from '../types/portal';

export const PRIMARY_ADMIN_EMAIL = 'besho0osabry@gmail.com';

export const REFERENCE_GOOGLE_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSfzqzmSwa-JqUoURn9Q1X_2yhNGCdUK0ErzjAgBLqlkpo-cSg/viewform?usp=header';

export const REFERENCE_FORM_REVIEW_CHECKLIST = [
  {
    id: 'ref_1',
    title: 'مطابقة الأسئلة الروحية والكنسية الأصلية (الكنيسة / الإيبارشية / أب الاعتراف)',
    note: 'تعذر الوصول الآلي للنموذج المرجعي لأنه يتطلب تسجيل الدخول بحساب Google. يرجى مراجعة أسئلة البيانات الكنسية في النموذج وإضافتها عبر منشئ الأسئلة أدناه إذا كانت موجودة.',
  },
  {
    id: 'ref_2',
    title: 'ترتيب الأسئلة وأنواع الإجابات (إلزامي / اختياري) والتفرعات',
    note: 'تحقق من تطابق صياغة الأسئلة الإضافية وترتيبها وأقسامها مع النموذج الأصلي، واستخدم أداة "إضافة سؤال مخصص" لإدراجها بنفس النص والاختيارات.',
  },
  {
    id: 'ref_3',
    title: 'حقول التقييم أو الأسئلة الخاصة بكل قطاع في النموذج الأصلي',
    note: 'يتيح النظام ربط أي سؤال مضاف بقطاع محدد (السوشيال ميديا، بني النور، نور وملح) أو إظهاره لجميع المتقدمين.',
  },
];

export const DEFAULT_STATUSES: string[] = [
  'جديد',
  'قيد المراجعة',
  'مطلوب استكمال بيانات',
  'مقابلة أو تواصل',
  'مقبول',
  'غير مقبول',
  'مؤجل',
];

export const EGYPT_GOVERNORATES: string[] = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'القليوبية',
  'الدقهلية',
  'الشرقية',
  'الغربية',
  'المنوفية',
  'البحيرة',
  'كفر الشيخ',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'الوادي الجديد',
  'مطروح',
  'شمال سيناء',
  'جنوب سيناء',
  'خارج مصر (المهجر)',
];

export const DEPARTMENT_ORDER: DepartmentKey[] = [
  'social_media',
  'bani_el_nour',
  'nour_we_melh',
];

export const DEFAULT_PORTAL_CONFIG: PortalConfig = {
  service_name: 'خدمة الكاروز للميديا – EL KAROZ MEDIA',
  service_subtitle:
    'بوابة التسجيل الرسمية للانضمام إلى خدمة الكاروز للميديا المسيحية القبطية الأرثوذكسية',
  logo_url: '',
  contact_email: 'besho0osabry@gmail.com',
  contact_phone: '',
  contact_address: 'خدمة الكاروز للميديا المسيحية القبطية الأرثوذكسية',
  confirmation_message:
    'تم استلام طلب انضمامك إلى خدمة الكاروز للميديا بنجاح. سيقوم أمين الخدمة وفريق المتابعة بمراجعة بياناتك والتواصل معك عبر الهاتف أو WhatsApp في أقرب وقت.',
  departments: {
    social_media: {
      key: 'social_media',
      title_ar: 'قطاع السوشيال ميديا',
      title_en: 'Social Media Department',
      short_label: 'السوشيال ميديا',
      description:
        'قطاع متخصص في الإنتاج الإعلامي الرقمي، التصميم الجرافيكي، المونتاج، صناعة المحتوى، والتسويق الرقمي لنشر الرسالة الكرازية باحترافية معاصرة.',
      image_url: '/src/assets/images/dept_social_media_1796472491148.jpg',
      specializations: [
        'التصميم الجرافيكي',
        'مونتاج الفيديو',
        'التصوير الفوتوغرافي',
        'تصوير الفيديو',
        'كتابة المحتوى',
        'التدبير الكاروزي',
        'إدارة صفحات التواصل الاجتماعي',
        'التسويق الرقمي',
        'إعداد وتصميم عروض PowerPoint',
        'التعليق الصوتي',
        'الترجمة والتدقيق اللغوي',
        'البرمجة وتطوير المواقع',
        'الذكاء الاصطناعي والإنتاج الرقمي',
        'تخصص آخر',
      ],
    },
    bani_el_nour: {
      key: 'bani_el_nour',
      title_ar: 'قطاع بني النور',
      title_en: 'Bani El Nour Department',
      short_label: 'بني النور',
      description:
        'قطاع مخصص لخدمة القرى والكنائس البعيدة التي تحتاج إلى دعم روحي وتعليمي وإعلامي من خلال إعداد المناهج، الوسائل التعليمية، والافتقاد.',
      image_url: '/src/assets/images/dept_bani_elnour_1796472490218.jpg',
      specializations: [
        'مدارس الأحد',
        'التربية الكنسية',
        'إعداد المناهج التعليمية',
        'شرح الكتاب المقدس',
        'إعداد الأنشطة والمسابقات',
        'إعداد الوسائل التعليمية',
        'خدمة الأطفال',
        'خدمة الشباب',
        'الافتقاد والتواصل',
        'التعليم عن بُعد',
        'التصوير والتوثيق',
        'تخصص آخر',
      ],
    },
    nour_we_melh: {
      key: 'nour_we_melh',
      title_ar: 'قطاع نور وملح',
      title_en: 'Nour & Melh Department',
      short_label: 'نور وملح',
      description:
        'قطاع متخصص في التعريف بالطقوس الكنسية القبطية الأرثوذكسية وشرحها بأساليب حديثة ومبسطة عبر المحتوى التعليمي المرئي والصوتي والبحثي.',
      image_url: '/src/assets/images/dept_nour_melh_1796472491238.jpg',
      specializations: [
        'دراسة الطقوس الكنسية',
        'إعداد المحتوى الطقسي',
        'شرح القداسات',
        'شرح الألحان والتسبحة',
        'شرح الأيقونات والرموز الكنسية',
        'إعداد المناهج الطقسية للأطفال',
        'التصميم التعليمي',
        'إنتاج الفيديوهات التعليمية',
        'الرسوم التوضيحية والإنفوجرافيك',
        'إعداد المحتوى الصوتي',
        'البحث والتوثيق الكنسي',
        'تخصص آخر',
      ],
    },
  },
  custom_questions: [],
  required_fields: {
    full_name: true,
    phone: true,
    whatsapp: false,
    email: true,
    governorate: true,
    birth_date: false,
    education: true,
    occupation: false,
    previous_service: true,
    department: true,
    specialization: true,
    skills: true,
    software_tools: false,
    experience: false,
    weekly_hours: true,
    availability: true,
    bio: true,
    motivation: true,
    portfolio_url: false,
  },
  statuses: DEFAULT_STATUSES,
};

export const CONFIGURABLE_FIELD_LABELS: Array<{ key: string; label: string; coreLocked?: boolean }> = [
  { key: 'full_name', label: 'الاسم بالكامل', coreLocked: true },
  { key: 'phone', label: 'رقم الهاتف الأساسي', coreLocked: true },
  { key: 'whatsapp', label: 'رقم WhatsApp' },
  { key: 'email', label: 'البريد الإلكتروني' },
  { key: 'governorate', label: 'المحافظة ومكان الإقامة', coreLocked: true },
  { key: 'birth_date', label: 'تاريخ الميلاد' },
  { key: 'education', label: 'المؤهل الدراسي' },
  { key: 'occupation', label: 'الوظيفة الحالية' },
  { key: 'previous_service', label: 'الخدمة السابقة في مجال مشابه' },
  { key: 'skills', label: 'المهارات الشخصية والفنية' },
  { key: 'software_tools', label: 'البرامج والتطبيقات التي يجيدها' },
  { key: 'experience', label: 'الخبرات السابقة' },
  { key: 'weekly_hours', label: 'عدد الساعات المتاحة أسبوعيًا' },
  { key: 'availability', label: 'أوقات التفرغ' },
  { key: 'bio', label: 'نبذة عن المتقدم' },
  { key: 'motivation', label: 'سبب الرغبة في الانضمام للخدمة' },
  { key: 'portfolio_url', label: 'رابط نماذج الأعمال' },
];
