import {
  CheckCircle2, Settings, FileText, Users, FileDigit, Repeat, Package, DollarSign, MessageCircle,
  LayoutGrid, BarChart3, Scale, CalendarClock, FileSignature,
} from "lucide-react";

/** Every dashboard section, grouped as on the dashboard page and in the mobile "more" sheet. */
export const navLinks = [
  {
    category: "المكتب",
    links: [
      { name: "الجلسات والمواعيد", href: "/hearings", icon: CalendarClock },
      { name: "القضايا", href: "/cases", icon: Scale },
      { name: "الموكّلين والوكالات", href: "/clients", icon: Users },
      { name: "المهام", href: "/tasks", icon: CheckCircle2 },
      { name: "المستندات", href: "/files", icon: FileText },
      { name: "المساعد الذكي", href: "/ai-assistant", icon: MessageCircle },
    ],
  },
  {
    category: "الأتعاب والمالية",
    links: [
      { name: "نظرة عامة مالية", href: "/finance", icon: DollarSign },
      { name: "الفواتير", href: "/finance/invoices", icon: FileDigit },
      { name: "إنشاء فاتورة", href: "/tools/invoice-generator", icon: FileDigit },
      { name: "اتفاقيات الأتعاب", href: "/tools/contract-builder", icon: FileSignature },
      { name: "الخدمات والأسعار", href: "/finance/products", icon: Package },
      { name: "مصاريف المكتب الثابتة", href: "/finance/subscriptions", icon: Repeat },
      { name: "التقارير", href: "/finance/reports", icon: BarChart3 },
    ],
  },
  {
    category: "النظام",
    links: [{ name: "الإعدادات", href: "/settings", icon: Settings }],
  },
];

/** The four tabs of the mobile bottom bar; everything else sits under "المزيد". */
export const mobileTabs = [
  { name: "الرئيسية", href: "/dashboard", icon: LayoutGrid },
  { name: "الجلسات", href: "/hearings", icon: CalendarClock },
  { name: "القضايا", href: "/cases", icon: Scale },
  { name: "الموكّلين", href: "/clients", icon: Users },
];

/** Kept for the mobile sheet and dashboard (no public pages in this system). */
export const navFor = (_inApp: boolean) => navLinks;
