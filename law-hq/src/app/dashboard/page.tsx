"use client";

import React from "react";
import Link from "next/link";
import { db } from "@/lib/db";
import { collection, getDocs } from "@/lib/db";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { navLinks } from "@/lib/nav";
import { OFFICE } from "@/lib/office";
import {
  AlertTriangle, ArrowUpLeft, CalendarClock, CheckCircle2, FileDigit, FileSignature, Gavel, PlusCircle, Receipt, Scale, Users, Wallet,
} from "lucide-react";
import { dueInfo, type Task } from "@/app/tasks/model";
import { HEARING_KIND, dueOf, fmtTime, isOpen, money, sameDay, type Case, type Hearing } from "@/app/cases/model";
import { POA_TONE, displayName, poaAlerts, type Client } from "@/app/clients/model";

interface Inv { id: string; invoiceNumber?: string; clientName?: string; clientCompany?: string; total?: number; status?: string; dueDate?: string }

type Alert = { key: string; href: string; icon: React.ElementType; text: string; meta?: string; urgent?: boolean };
const dayMs = 86400000;

export default function DashboardPage() {
  const [loading, setLoading] = React.useState(true);
  const [cases, setCases] = React.useState<Case[]>([]);
  const [hearings, setHearings] = React.useState<Hearing[]>([]);
  const [clients, setClients] = React.useState<Client[]>([]);
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [invoices, setInvoices] = React.useState<Inv[]>([]);
  const [now, setNow] = React.useState<Date | null>(null);

  React.useEffect(() => {
    setNow(new Date());
    const get = <T,>(c: string) => getDocs(collection(db, c)).then((s) => s.docs.map((d) => ({ ...(d.data() as object), id: d.id }) as T)).catch(() => [] as T[]);
    Promise.all([get<Case>("cases"), get<Hearing>("hearings"), get<Client>("clients"), get<Task>("tasks"), get<Inv>("invoices")])
      .then(([c, h, cl, t, i]) => { setCases(c); setHearings(h); setClients(cl); setTasks(t.map((x) => ({ ...x, subTasks: x.subTasks || [] }))); setInvoices(i); })
      .finally(() => setLoading(false));
  }, []);

  const today = now ?? new Date();
  const start = new Date(today); start.setHours(0, 0, 0, 0);
  const upcoming = hearings
    .filter((h) => h.status === "scheduled" && new Date(h.date) >= start)
    .sort((a, b) => a.date.localeCompare(b.date));
  const todays = upcoming.filter((h) => sameDay(new Date(h.date), today));
  const week = upcoming.filter((h) => new Date(h.date).getTime() < start.getTime() + 8 * dayMs);
  const pastPending = hearings.filter((h) => h.status === "scheduled" && new Date(h.date) < start);
  const openCases = cases.filter(isOpen);
  const feesDue = cases.reduce((s, c) => s + dueOf(c), 0);
  const unpaid = invoices.filter((i) => i.status !== "paid");
  const poa = poaAlerts(clients);
  const lateTasks = tasks.filter((t) => t.status !== "done").map((t) => ({ t, due: dueInfo(t.dueDate) })).filter((x) => x.due?.tone === "late");

  const alerts: Alert[] = [];
  pastPending.forEach((h) => alerts.push({ key: `p${h.id}`, href: `/cases/${h.caseId}`, icon: Gavel, text: `${HEARING_KIND[h.kind]} ${h.caseName}`, meta: "فاتت، سجّل وش صار فيها", urgent: true }));
  poa.forEach(({ client, poa: p, state, days }) => alerts.push({ key: `a${client.id}${p.id}`, href: "/clients", icon: Users, text: `وكالة ${displayName(client)}${p.number ? ` رقم ${p.number}` : ""}`, meta: POA_TONE[state].label(days), urgent: state === "expired" }));
  lateTasks.forEach(({ t, due }) => alerts.push({ key: `t${t.id}`, href: "/tasks", icon: CheckCircle2, text: t.title, meta: due!.text, urgent: true }));
  unpaid.filter((i) => i.dueDate && new Date(i.dueDate) < start).forEach((i) => alerts.push({ key: `i${i.id}`, href: `/tools/invoice-generator?id=${i.id}`, icon: Receipt, text: `فاتورة ${i.invoiceNumber ?? ""} · ${i.clientCompany || i.clientName || ""}`, meta: `متأخرة · ${money(Number(i.total))} ريال` }));

  const hour = today.getHours();
  const greeting = hour < 12 ? "صباح الخير" : hour < 18 ? "مساء الخير" : "مساء النور";
  const dateText = now?.toLocaleDateString("ar-SA-u-nu-arab-ca-gregory", { weekday: "long", day: "numeric", month: "long" }) ?? "";
  const hijriText = now?.toLocaleDateString("ar-SA-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }) ?? "";

  const tiles = [
    { href: "/hearings", icon: CalendarClock, label: "جلسات اليوم", value: money(todays.length), sub: `${money(week.length)} خلال ٧ أيام`, dark: true },
    { href: "/cases", icon: Scale, label: "قضايا مفتوحة", value: money(openCases.length), sub: `${money(cases.length - openCases.length)} منتهية` },
    { href: "/clients", icon: Users, label: "وكالات تحتاج تجديد", value: money(poa.length), sub: poa.length ? "منتهية أو قريبة الانتهاء" : "كل الوكالات سارية", warn: poa.some((x) => x.state === "expired") },
    { href: "/cases", icon: Wallet, label: "أتعاب متبقية", value: <>{money(feesDue)} <span className="saudi-riyal">&#xea;</span></>, sub: `${money(unpaid.length)} فاتورة غير مدفوعة` },
  ];

  const quick = [
    { href: "/hearings?new=1", label: "جلسة" },
    { href: "/cases?new=1", label: "قضية" },
    { href: "/clients?new=1", label: "موكّل" },
    { href: "/tools/invoice-generator", label: "فاتورة" },
    { href: "/tools/contract-builder", label: "اتفاقية أتعاب" },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 text-right">
      <header className="mb-6 flex flex-col gap-4 border-b pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{dateText}{hijriText ? ` · ${hijriText}` : ""}</p>
          <h1 className="mt-1 text-3xl font-bold md:text-4xl">{greeting}{OFFICE.firstName ? ` يا ${OFFICE.firstName}` : ""}</h1>
          <p className="mt-1 text-muted-foreground">
            {loading ? "…" : todays.length ? `عندك ${money(todays.length)} ${todays.length === 1 ? "جلسة" : "جلسات"} اليوم.` : alerts.length ? `ما عندك جلسات اليوم، وفيه ${money(alerts.length)} ${alerts.length === 1 ? "شي يحتاجك" : "أشياء تحتاجك"}.` : "ما عندك جلسات اليوم، وكل شي تمام."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {quick.map((q) => (
            <Link key={q.label} href={q.href} className="flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors hover:border-foreground hover:bg-muted">
              <PlusCircle className="h-4 w-4" /> {q.label}
            </Link>
          ))}
        </div>
      </header>

      <div className="mb-6 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className={cn("group rounded-2xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-md", t.dark ? "bg-foreground text-background" : "bg-card hover:border-foreground/40", t.warn && "border-destructive/40")}>
            <div className="flex items-center justify-between">
              <p className={cn("text-xs", t.dark ? "opacity-80" : "text-muted-foreground")}>{t.label}</p>
              <t.icon className={cn("h-4 w-4", t.dark ? "opacity-70" : "text-muted-foreground")} />
            </div>
            {loading ? <Skeleton className="mt-2 h-7 w-2/3" /> : <p className="mt-1 text-xl font-bold md:text-2xl">{t.value}</p>}
            <p className={cn("text-[11px]", t.dark ? "opacity-70" : t.warn ? "font-semibold text-destructive" : "text-muted-foreground")}>{loading ? "" : t.sub}</p>
          </Link>
        ))}
      </div>

      <div className="mb-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border bg-card">
          <div className="flex items-center justify-between border-b p-4">
            <h2 className="flex items-center gap-2 font-bold"><CalendarClock className="h-4 w-4" /> جدول الأسبوع</h2>
            <Link href="/hearings" className="text-xs text-muted-foreground hover:text-foreground">كل الجلسات ←</Link>
          </div>
          {loading ? <div className="space-y-2 p-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          : week.length ? (
            <ul className="divide-y">
              {week.slice(0, 8).map((h) => {
                const d = new Date(h.date);
                const isToday = sameDay(d, today);
                return (
                  <li key={h.id}>
                    <Link href={`/cases/${h.caseId}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50">
                      <span className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-xl text-center leading-tight", isToday ? "bg-foreground text-background" : "bg-muted")}>
                        <span><b className="block text-base">{d.toLocaleDateString("ar-SA-u-ca-gregory", { day: "numeric" })}</b><span className="text-[10px]">{isToday ? "اليوم" : d.toLocaleDateString("ar-SA-u-ca-gregory", { weekday: "short" })}</span></span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{HEARING_KIND[h.kind]} · {h.caseName}</span>
                        <span className="block truncate text-xs text-muted-foreground">{fmtTime(h.date)}{h.place ? ` · ${h.place}` : ""}{h.clientName ? ` · ${h.clientName}` : ""}</span>
                      </span>
                      <ArrowUpLeft className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : <p className="p-10 text-center text-sm text-muted-foreground">ما فيه جلسات خلال الأسبوع الجاي.</p>}
        </section>

        <section className="rounded-2xl border bg-card">
          <div className="flex items-center justify-between border-b p-4">
            <h2 className="flex items-center gap-2 font-bold"><AlertTriangle className="h-4 w-4" /> يحتاج انتباهك</h2>
            {!loading && <span className="text-xs text-muted-foreground">{money(alerts.length)}</span>}
          </div>
          {loading ? <div className="space-y-2 p-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          : alerts.length ? (
            <ul className="divide-y">
              {alerts.slice(0, 8).map((a) => (
                <li key={a.key}>
                  <Link href={a.href} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50">
                    <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", a.urgent ? "bg-destructive/10 text-destructive" : "bg-muted")}><a.icon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{a.text}</span><span className={cn("block truncate text-xs", a.urgent ? "text-destructive" : "text-muted-foreground")}>{a.meta}</span></span>
                    <ArrowUpLeft className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="p-10 text-center text-sm text-muted-foreground">ولا شي متأخر أو ينتظرك.</p>}
        </section>
      </div>

      <section className="space-y-6">
        {navLinks.map((group) => (
          <div key={group.category}>
            <h2 className="mb-3 text-sm font-bold text-muted-foreground">{group.category}</h2>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {group.links.map((l) => (
                <Link key={l.href} href={l.href} className="group flex flex-col items-center gap-2 rounded-2xl border bg-card p-3 text-center transition-all hover:-translate-y-0.5 hover:border-foreground/40 hover:shadow-md">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-muted transition-colors group-hover:bg-foreground group-hover:text-background"><l.icon className="h-5 w-5" /></span>
                  <span className="text-xs font-semibold leading-snug">{l.name}</span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
