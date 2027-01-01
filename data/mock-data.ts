/*
 * ⚠️ بيانات وهمية بالكامل — FICTIONAL DATA ONLY
 *
 * كل ما في هذا الملف (البرامج، الشروط، المواعيد، أرقام الطلبات وحالاتها)
 * مختلَق لغرض العرض التجريبي فقط، وليس بيانات مؤسسة نبيه الحقيقية.
 *
 * Everything in this file (programs, requirements, dates, tracking numbers,
 * statuses) is made up for this demo. It is NOT real Nabyh data, and it
 * contains no personal information.
 */

export type ProgramStatus = "مفتوح" | "مغلق"; // open | closed (for registration)

export interface Program {
  id: string; // e.g. "P-001"
  name: string;
  nameEn: string;
  description: string;
  targetAudience: string; // الفئة المستهدفة
  requirements: string[]; // الشروط
  schedule: {
    applicationDeadline: string; // آخر موعد للتقديم
    startDate: string; // تاريخ البداية
    duration: string; // المدة
  };
  status: ProgramStatus;
  searchKeywords: string[]; // extra words that help search_programs find this program
}

export type ApplicationStatus =
  | "قيد المراجعة" // under review
  | "بانتظار استكمال المستندات" // waiting for documents
  | "مجدول للمقابلة" // interview scheduled
  | "مقبول" // accepted
  | "غير مقبول"; // not accepted

export interface Application {
  trackingNo: string; // format: NB-S-2026-000XX
  programName: string;
  status: ApplicationStatus;
  lastUpdated: string; // e.g. "22 ديسمبر 2026"
}

export const programs: Program[] = [
  {
    id: "P-001",
    name: "برنامج التدريب التعاوني لطلاب القانون",
    nameEn: "Co-op Training Program for Law Students",
    description:
      "تدريب عملي داخل إدارات المؤسسة ومع مكاتب محاماة شريكة، يعمل فيه الطالب على ملفات تدريبية تحت إشراف محامٍ مرخّص.",
    targetAudience: "طلاب وطالبات بكالوريوس القانون أو الشريعة في السنة الأخيرة",
    requirements: [
      "أن يكون التدريب التعاوني متطلباً للتخرج",
      "معدل تراكمي لا يقل عن 3.75 من 5",
      "خطاب تعريف من الجامعة",
      "التفرغ الكامل طوال مدة التدريب",
    ],
    schedule: {
      applicationDeadline: "28 فبراير 2027",
      startDate: "6 يونيو 2027",
      duration: "12 أسبوعاً",
    },
    status: "مفتوح",
    searchKeywords: ["طالب", "جامعي", "جامعة", "تدريب صيفي", "كوب", "students"],
  },
  {
    id: "P-002",
    name: "برنامج تأهيل المحامين الجدد",
    nameEn: "New Lawyers Qualification Program",
    description:
      "برنامج مسائي يجمع بين ورش مهارات المهنة (الصياغة، الترافع، إدارة الملفات) وإرشاد فردي من محامين ممارسين.",
    targetAudience: "خريجو القانون حديثاً (خلال آخر سنتين) والمحامون المتدربون",
    requirements: [
      "شهادة بكالوريوس في القانون أو الأنظمة",
      "ألا يكون قد مضى على التخرج أكثر من سنتين",
      "اجتياز المقابلة الشخصية",
    ],
    schedule: {
      applicationDeadline: "15 مارس 2027",
      startDate: "18 أبريل 2027",
      duration: "8 أسابيع (مسائي، 3 أيام في الأسبوع)",
    },
    status: "مفتوح",
    searchKeywords: ["خريج", "خريجين", "حديثي التخرج", "محامي متدرب", "graduates"],
  },
  {
    id: "P-003",
    name: "معسكر صياغة العقود التجارية",
    nameEn: "Commercial Contract Drafting Bootcamp",
    description:
      "معسكر حضوري مكثّف يركّز على صياغة ومراجعة العقود التجارية من خلال حالات عملية.",
    targetAudience: "المحامون والمستشارون القانونيون الممارسون",
    requirements: [
      "خبرة عملية لا تقل عن سنتين",
      "رخصة محاماة سارية أو خطاب من جهة العمل",
    ],
    schedule: {
      applicationDeadline: "30 نوفمبر 2026",
      startDate: "10 يناير 2027",
      duration: "5 أيام",
    },
    status: "مغلق",
    searchKeywords: ["محامي", "مستشار", "عقد", "ممارس", "lawyers", "practitioners"],
  },
  {
    id: "P-004",
    name: "برنامج التوعية القانونية لرواد الأعمال",
    nameEn: "Legal Awareness Program for Entrepreneurs",
    description:
      "سلسلة ورش عامة تعرّف رواد الأعمال بأساسيات تأسيس الشركات والعقود وحماية الملكية الفكرية. الورش تثقيفية عامة ولا تتضمن استشارات لحالات فردية.",
    targetAudience: "رواد الأعمال وأصحاب المنشآت الصغيرة والناشئة",
    requirements: [
      "أن يكون المتقدم مؤسساً أو شريكاً في منشأة قائمة أو تحت التأسيس",
      "الالتزام بحضور 4 ورش على الأقل من أصل 6",
    ],
    schedule: {
      applicationDeadline: "20 فبراير 2027",
      startDate: "7 مارس 2027",
      duration: "6 أسابيع (ورشة واحدة أسبوعياً)",
    },
    status: "مفتوح",
    searchKeywords: ["رائد أعمال", "ريادة", "شركة ناشئة", "منشأة", "مشروع", "startups", "businesses"],
  },
  {
    id: "P-005",
    name: "زمالة نبيه للبحث القانوني",
    nameEn: "Nabyh Legal Research Fellowship",
    description:
      "زمالة بحثية بدوام جزئي لإعداد ورقة بحثية قابلة للنشر في أحد مجالات الأنظمة التجارية، بإشراف أكاديمي.",
    targetAudience: "طلاب الدراسات العليا والباحثون في القانون",
    requirements: [
      "القيد في برنامج ماجستير أو دكتوراه في القانون، أو الحصول على إحدى الدرجتين",
      "مقترح بحثي لا يتجاوز 1500 كلمة",
      "نموذج كتابة سابق",
    ],
    schedule: {
      applicationDeadline: "15 ديسمبر 2026",
      startDate: "1 فبراير 2027",
      duration: "6 أشهر",
    },
    status: "مغلق",
    searchKeywords: ["باحث", "ماجستير", "دكتوراه", "بحث", "أكاديمي", "masters", "phd", "researchers"],
  },
  {
    id: "P-006",
    name: "برنامج المحكمة الصورية",
    nameEn: "Moot Court Program",
    description:
      "برنامج تدريبي تنافسي تتدرب فيه فرق طلابية على إعداد المذكرات والترافع الشفهي في قضية افتراضية أمام لجنة تحكيم.",
    targetAudience: "طلاب وطالبات القانون في الجامعات (فرق من 3 إلى 4 أعضاء)",
    requirements: [
      "التسجيل كفريق من 3 إلى 4 طلاب من الجامعة نفسها",
      "خطاب ترشيح من الكلية",
    ],
    schedule: {
      applicationDeadline: "31 يناير 2027",
      startDate: "21 فبراير 2027",
      duration: "4 أسابيع",
    },
    status: "مفتوح",
    searchKeywords: ["طالب", "جامعي", "مسابقة", "ترافع", "students", "competitions"],
  },
];

export const applications: Application[] = [
  { trackingNo: "NB-S-2026-00001", programName: "برنامج التدريب التعاوني لطلاب القانون", status: "قيد المراجعة", lastUpdated: "14 ديسمبر 2026" },
  { trackingNo: "NB-S-2026-00002", programName: "برنامج تأهيل المحامين الجدد", status: "مقبول", lastUpdated: "18 ديسمبر 2026" },
  { trackingNo: "NB-S-2026-00003", programName: "برنامج المحكمة الصورية", status: "بانتظار استكمال المستندات", lastUpdated: "22 ديسمبر 2026" },
  { trackingNo: "NB-S-2026-00004", programName: "برنامج التوعية القانونية لرواد الأعمال", status: "مقبول", lastUpdated: "9 ديسمبر 2026" },
  { trackingNo: "NB-S-2026-00005", programName: "معسكر صياغة العقود التجارية", status: "غير مقبول", lastUpdated: "5 ديسمبر 2026" },
  { trackingNo: "NB-S-2026-00006", programName: "زمالة نبيه للبحث القانوني", status: "قيد المراجعة", lastUpdated: "20 ديسمبر 2026" },
  { trackingNo: "NB-S-2026-00007", programName: "برنامج التدريب التعاوني لطلاب القانون", status: "مجدول للمقابلة", lastUpdated: "27 ديسمبر 2026" },
  { trackingNo: "NB-S-2026-00008", programName: "برنامج تأهيل المحامين الجدد", status: "قيد المراجعة", lastUpdated: "24 ديسمبر 2026" },
  { trackingNo: "NB-S-2026-00009", programName: "برنامج المحكمة الصورية", status: "مقبول", lastUpdated: "16 ديسمبر 2026" },
  { trackingNo: "NB-S-2026-00010", programName: "زمالة نبيه للبحث القانوني", status: "غير مقبول", lastUpdated: "11 ديسمبر 2026" },
];
