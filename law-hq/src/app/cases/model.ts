/**
 * القضايا، الجلسات، المستندات.
 * - cases: ملف القضية + الأتعاب المتفق عليها (budget) والمدفوع (amountPaid).
 *   (نفس أسماء حقول "المشاريع" القديمة عشان الفواتير والعقود والمهام تشتغل معها.)
 * - hearings: الجلسات والمواعيد والمهل، كل وحدة مربوطة بقضية.
 * - case_docs: مستندات القضية في تخزين خاص (روابط موقّعة مؤقتة).
 */
export type CaseStage = "consult" | "filing" | "active" | "appeal" | "execution" | "closed";

export interface Payment { id: string; amount: number; date: string; note?: string }

export interface Case {
  id: string;
  name: string; // عنوان القضية
  caseNumber?: string;
  court?: string;
  circuit?: string;
  type?: string;
  role?: string; // صفة الموكّل
  opponent?: string;
  clientId?: string | null;
  clientName?: string | null;
  stage?: CaseStage;
  description: string;
  budget: number; // الأتعاب المتفق عليها
  amountPaid?: number;
  payments?: Payment[];
  startDate: string;
  endDate?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export const CASE_TYPES = ["عمالية", "تجارية", "أحوال شخصية", "جزائية", "إدارية", "عامة", "تنفيذ", "استشارة"];
export const ROLES = ["مدعي", "مدعى عليه", "مستأنِف", "مستأنَف ضده", "طالب تنفيذ", "منفَّذ ضده", "استشارة"];

export const STAGES: Record<CaseStage, { label: string; tone: string }> = {
  consult: { label: "استشارة", tone: "bg-muted text-foreground" },
  filing: { label: "قيد الرفع", tone: "bg-amber-100 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200" },
  active: { label: "منظورة", tone: "bg-sky-100 text-sky-900 dark:bg-sky-900/30 dark:text-sky-200" },
  appeal: { label: "استئناف", tone: "bg-violet-100 text-violet-900 dark:bg-violet-900/30 dark:text-violet-200" },
  execution: { label: "تنفيذ", tone: "bg-orange-100 text-orange-900 dark:bg-orange-900/30 dark:text-orange-200" },
  closed: { label: "منتهية", tone: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-200" },
};
export const STAGE_ORDER: CaseStage[] = ["consult", "filing", "active", "appeal", "execution", "closed"];
export const stageOf = (c: Case) => STAGES[c.stage && c.stage in STAGES ? c.stage : "active"];
export const isOpen = (c: Case) => (c.stage ?? "active") !== "closed";
export const paidOf = (c: Case) => (c.payments?.length ? c.payments.reduce((s, p) => s + (Number(p.amount) || 0), 0) : Number(c.amountPaid) || 0);
export const dueOf = (c: Case) => Math.max(0, (Number(c.budget) || 0) - paidOf(c));

/* Hearings ------------------------------------------------------------------ */
export type HearingKind = "hearing" | "deadline" | "meeting";
export type HearingStatus = "scheduled" | "done" | "postponed" | "cancelled";
export interface Hearing {
  id: string;
  caseId: string;
  caseName: string;
  clientName?: string;
  kind: HearingKind;
  date: string; // ISO datetime
  place?: string; // المحكمة / القاعة / رابط الجلسة
  status: HearingStatus;
  outcome?: string; // ما تم في الجلسة
  next?: string; // المطلوب قبل الجلسة القادمة
  createdAt?: string;
}
export const HEARING_KIND: Record<HearingKind, string> = { hearing: "جلسة", deadline: "مهلة نظامية", meeting: "موعد" };
export const HEARING_STATUS: Record<HearingStatus, { label: string; tone: string }> = {
  scheduled: { label: "قادمة", tone: "bg-sky-100 text-sky-900 dark:bg-sky-900/30 dark:text-sky-200" },
  done: { label: "انعقدت", tone: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-200" },
  postponed: { label: "تأجلت", tone: "bg-amber-100 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200" },
  cancelled: { label: "ملغاة", tone: "bg-muted text-muted-foreground" },
};

/* Documents ------------------------------------------------------------------ */
export interface CaseDoc { id: string; caseId: string; name: string; kind: string; path: string; size: number; createdAt: string }
export const DOC_KINDS = ["لائحة دعوى", "مذكرة", "حكم", "وكالة", "عقد", "مستند إثبات", "مراسلة", "أخرى"];

/* Dates ---------------------------------------------------------------------- */
export const fmtDay = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("ar-SA-u-ca-gregory", { weekday: "long", day: "numeric", month: "long" }) : "");
export const fmtShort = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("ar-SA-u-ca-gregory", { day: "numeric", month: "short", year: "numeric" }) : "");
export const fmtTime = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString("ar-SA", { hour: "numeric", minute: "2-digit" }) : "");
export const hijri = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("ar-SA-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }) : "");
export const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
export const money = (n: number) => new Intl.NumberFormat("ar-SA").format(Math.round(n || 0));
