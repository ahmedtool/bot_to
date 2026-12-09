"use client";

import * as React from "react";
import Link from "next/link";
import { db } from "@/lib/db";
import { collection, deleteDoc, doc, getDocs } from "@/lib/db";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { AlertTriangle, CalendarClock, Landmark, MoreHorizontal, PlusCircle } from "lucide-react";
import { HEARING_KIND, HEARING_STATUS, fmtDay, fmtTime, hijri, money, sameDay, type Case, type Hearing } from "@/app/cases/model";
import { HearingDialog } from "./hearing-dialog";

type View = "upcoming" | "pending" | "past";
const dayMs = 86400000;

export default function HearingsPage() {
  const { toast } = useToast();
  const [hearings, setHearings] = React.useState<Hearing[]>([]);
  const [cases, setCases] = React.useState<Case[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [view, setView] = React.useState<View>("upcoming");
  const [editing, setEditing] = React.useState<Hearing | "new" | null>(null);

  const load = React.useCallback(async () => {
    try {
      const [hs, cs] = await Promise.all([getDocs(collection(db, "hearings")), getDocs(collection(db, "cases"))]);
      setHearings(hs.docs.map((d) => ({ ...(d.data() as Omit<Hearing, "id">), id: d.id })));
      setCases(cs.docs.map((d) => ({ ...(d.data() as Omit<Case, "id">), id: d.id })));
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "ما قدرنا نجيب الجلسات" });
    } finally {
      setLoading(false);
    }
  }, [toast]);
  React.useEffect(() => {
    load();
    if (new URLSearchParams(location.search).get("new") === "1") setEditing("new");
  }, [load]);

  const remove = async (h: Hearing) => {
    if (!confirm(`تحذف ${HEARING_KIND[h.kind]} «${h.caseName}»؟`)) return;
    setHearings((xs) => xs.filter((x) => x.id !== h.id));
    await deleteDoc(doc(db, "hearings", h.id)).catch(() => load());
  };

  const start = new Date(); start.setHours(0, 0, 0, 0);
  const upcoming = hearings.filter((h) => h.status === "scheduled" && new Date(h.date) >= start).sort((a, b) => a.date.localeCompare(b.date));
  const pending = hearings.filter((h) => h.status === "scheduled" && new Date(h.date) < start).sort((a, b) => b.date.localeCompare(a.date));
  const past = hearings.filter((h) => h.status !== "scheduled").sort((a, b) => b.date.localeCompare(a.date));
  const list = view === "upcoming" ? upcoming : view === "pending" ? pending : past;

  // Group by day
  const groups: { key: string; date: Date; items: Hearing[] }[] = [];
  list.forEach((h) => {
    const d = new Date(h.date);
    const key = d.toDateString();
    const g = groups.find((x) => x.key === key);
    if (g) g.items.push(h); else groups.push({ key, date: d, items: [h] });
  });
  const label = (d: Date) => {
    const diff = Math.round((new Date(d.toDateString()).getTime() - start.getTime()) / dayMs);
    return diff === 0 ? "اليوم" : diff === 1 ? "بكرة" : diff === -1 ? "أمس" : diff > 1 && diff < 7 ? `بعد ${money(diff)} أيام` : "";
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 text-right">
      <PageHeader title="الجلسات والمواعيد" description="جدول جلساتك ومهلك النظامية ومواعيدك، بالتاريخين الميلادي والهجري.">
        <Button onClick={() => setEditing("new")}><PlusCircle className="me-2 h-4 w-4" /> جلسة أو موعد</Button>
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        {[
          { label: "اليوم", value: upcoming.filter((h) => sameDay(new Date(h.date), new Date())).length },
          { label: "خلال ٧ أيام", value: upcoming.filter((h) => new Date(h.date).getTime() < start.getTime() + 8 * dayMs).length },
          { label: "كل القادمة", value: upcoming.length },
          { label: "تحتاج تسجيل نتيجة", value: pending.length, warn: pending.length > 0 },
        ].map((s) => (
          <div key={s.label} className={cn("rounded-2xl border bg-card p-4", s.warn && "border-amber-400/60")}>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-2xl font-bold">{loading ? "…" : money(s.value)}</p>
          </div>
        ))}
      </div>

      <div className="mb-5 inline-flex max-w-full overflow-x-auto rounded-xl bg-muted p-1">
        {([["upcoming", "القادمة", upcoming.length], ["pending", "فاتت بدون نتيجة", pending.length], ["past", "السابقة", past.length]] as const).map(([k, l, n]) => (
          <button key={k} type="button" onClick={() => setView(k)}
            className={cn("whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors", view === k ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground", k === "pending" && n > 0 && view !== k && "text-amber-700 dark:text-amber-400")}>
            {l} <span className="text-xs text-muted-foreground">({money(n)})</span>
          </button>
        ))}
      </div>

      {view === "pending" && pending.length > 0 && (
        <p className="mb-4 flex items-center gap-2 rounded-xl border border-amber-400/60 bg-amber-50 p-3 text-sm dark:bg-amber-900/10">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" /> هذي جلسات فات موعدها وما سجلت وش صار فيها. افتحها وسجّل النتيجة والجلسة القادمة.
        </p>
      )}

      {loading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
      ) : groups.length ? (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.key}>
              <h2 className="mb-2 flex flex-wrap items-baseline gap-x-3 text-sm">
                <b className="text-base">{fmtDay(g.date.toISOString())}</b>
                <span className="text-muted-foreground">{hijri(g.date.toISOString())}</span>
                {label(g.date) && <span className="rounded-full bg-foreground px-2 py-0.5 text-[11px] font-bold text-background">{label(g.date)}</span>}
              </h2>
              <ul className="space-y-2">
                {g.items.map((h) => {
                  const st = HEARING_STATUS[h.status] ?? HEARING_STATUS.scheduled;
                  return (
                    <li key={h.id} className="flex items-center gap-3 rounded-2xl border bg-card p-4">
                      <span className="grid w-14 shrink-0 place-items-center rounded-xl bg-muted py-2 text-center">
                        <b className="text-sm">{fmtTime(h.date)}</b>
                        <span className="text-[10px] text-muted-foreground">{HEARING_KIND[h.kind]}</span>
                      </span>
                      <button type="button" onClick={() => setEditing(h)} className="min-w-0 flex-1 text-start">
                        <p className="truncate font-bold">{h.caseName}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {h.clientName}{h.place ? <> · <Landmark className="inline h-3 w-3" /> {h.place}</> : null}
                        </p>
                        {(h.outcome || h.next) && <p className="mt-1 line-clamp-1 text-xs">{h.outcome || `المطلوب: ${h.next}`}</p>}
                      </button>
                      <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold", st.tone)}>{st.label}</span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditing(h)}>{h.status === "scheduled" ? "سجّل النتيجة أو عدّل" : "تعديل"}</DropdownMenuItem>
                          <DropdownMenuItem asChild><Link href={`/cases/${h.caseId}`}>فتح ملف القضية</Link></DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-destructive" onClick={() => remove(h)}>حذف</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className="flex min-h-[35vh] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed text-center">
          <CalendarClock className="h-8 w-8 text-muted-foreground" />
          <h3 className="text-xl font-bold">{view === "upcoming" ? "ما فيه جلسات قادمة" : view === "pending" ? "كل الجلسات متسجلة نتيجتها" : "ما فيه جلسات سابقة"}</h3>
          {view === "upcoming" && <Button onClick={() => setEditing("new")}><PlusCircle className="me-2 h-4 w-4" /> جلسة أو موعد</Button>}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && <HearingDialog value={editing === "new" ? null : editing} cases={cases} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
      </Dialog>
    </div>
  );
}
