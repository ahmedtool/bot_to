"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { db } from "@/lib/db";
import { collection, getDocs } from "@/lib/db";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { CalendarClock, PlusCircle, Scale, Search, X } from "lucide-react";
import { dueOf, fmtShort, isOpen, money, stageOf, type Case, type Hearing } from "./model";
import { displayName, type Client } from "@/app/clients/model";
import { CaseDialog } from "./case-dialog";

type Filter = "open" | "closed" | "all";

export default function CasesPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [cases, setCases] = React.useState<Case[]>([]);
  const [clients, setClients] = React.useState<Client[]>([]);
  const [hearings, setHearings] = React.useState<Hearing[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter] = React.useState<Filter>("open");
  const [type, setType] = React.useState("");
  const [clientFilter, setClientFilter] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [presetClient, setPresetClient] = React.useState<string | undefined>();

  const load = React.useCallback(async () => {
    try {
      const [cs, cl, hs] = await Promise.all(["cases", "clients", "hearings"].map((c) => getDocs(collection(db, c))));
      setCases(cs.docs.map((d) => ({ ...(d.data() as Omit<Case, "id">), id: d.id })).sort((a, b) => (b.updatedAt || b.startDate || "").localeCompare(a.updatedAt || a.startDate || "")));
      setClients(cl.docs.map((d) => ({ ...(d.data() as Omit<Client, "id">), id: d.id })));
      setHearings(hs.docs.map((d) => ({ ...(d.data() as Omit<Hearing, "id">), id: d.id })));
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "ما قدرنا نجيب القضايا" });
    } finally {
      setLoading(false);
    }
  }, [toast]);
  React.useEffect(() => {
    load();
    const p = new URLSearchParams(location.search);
    const cl = p.get("client") || "";
    if (cl) setClientFilter(cl);
    if (p.get("new") === "1") { setPresetClient(cl || undefined); setCreating(true); }
  }, [load]);

  const nextHearing = (c: Case) => hearings
    .filter((h) => h.caseId === c.id && h.status === "scheduled" && new Date(h.date) >= new Date(new Date().toDateString()))
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const q = search.trim().toLowerCase();
  const shown = cases
    .filter((c) => (filter === "all" ? true : filter === "open" ? isOpen(c) : !isOpen(c)))
    .filter((c) => !type || c.type === type)
    .filter((c) => !clientFilter || c.clientId === clientFilter)
    .filter((c) => !q || [c.name, c.caseNumber, c.clientName, c.opponent, c.court].some((x) => (x || "").toLowerCase().includes(q)));
  const types = Array.from(new Set(cases.map((c) => c.type).filter(Boolean))) as string[];
  const open = cases.filter(isOpen);
  const fmt = money;
  const clientName = clientFilter ? (() => { const c = clients.find((x) => x.id === clientFilter); return c ? displayName(c) : ""; })() : "";

  return (
    <div className="p-4 sm:p-6 lg:p-8 text-right">
      <PageHeader title="القضايا" description="ملف لكل قضية: بياناتها، جلساتها، مستنداتها، وأتعابها.">
        <Button onClick={() => { setPresetClient(clientFilter || undefined); setCreating(true); }}><PlusCircle className="me-2 h-4 w-4" /> قضية جديدة</Button>
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
        {[
          { label: "قضايا مفتوحة", value: fmt(open.length), sub: `${fmt(cases.length)} إجمالي الملفات` },
          { label: "منظورة أمام المحاكم", value: fmt(cases.filter((c) => ["active", "appeal"].includes(c.stage ?? "active")).length), sub: `${fmt(cases.filter((c) => c.stage === "execution").length)} في التنفيذ` },
          { label: "جلسات قادمة", value: fmt(hearings.filter((h) => h.status === "scheduled" && new Date(h.date) >= new Date()).length), sub: "في كل القضايا" },
          { label: "أتعاب متبقية", value: <>{fmt(cases.reduce((s, c) => s + dueOf(c), 0))} <span className="saudi-riyal">&#xea;</span></>, sub: `من ${fmt(cases.reduce((s, c) => s + (Number(c.budget) || 0), 0))} متفق عليها` },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border bg-card p-4">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="mt-1 text-2xl font-bold">{loading ? "…" : s.value}</p>
            <p className="text-[11px] text-muted-foreground">{s.sub}</p>
          </div>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex max-w-full overflow-x-auto rounded-xl bg-muted p-1">
          {([["open", "المفتوحة", open.length], ["closed", "المنتهية", cases.length - open.length], ["all", "الكل", cases.length]] as const).map(([k, l, n]) => (
            <button key={k} type="button" onClick={() => setFilter(k)}
              className={cn("whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors", filter === k ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              {l} <span className="text-xs text-muted-foreground">({fmt(n)})</span>
            </button>
          ))}
        </div>
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث بالعنوان أو الرقم أو الموكّل أو الخصم" className="ps-9" />
        </div>
      </div>
      {(types.length > 1 || clientFilter) && (
        <div className="mb-5 flex flex-wrap gap-2">
          {clientFilter && (
            <button type="button" onClick={() => { setClientFilter(""); router.replace("/cases"); }} className="flex items-center gap-1 rounded-full bg-foreground px-3 py-1 text-xs font-semibold text-background">
              الموكّل: {clientName || "…"} <X className="h-3 w-3" />
            </button>
          )}
          {types.length > 1 && ["", ...types].map((t) => (
            <button key={t || "all"} type="button" onClick={() => setType(t)} className={cn("rounded-full border px-3 py-1 text-xs font-semibold", type === t ? "border-foreground bg-foreground text-background" : "hover:border-foreground")}>{t || "كل الأنواع"}</button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : shown.length ? (
        <ul className="space-y-2">
          {shown.map((c) => {
            const st = stageOf(c);
            const next = nextHearing(c);
            const due = dueOf(c);
            return (
              <li key={c.id}>
                <Link href={`/cases/${c.id}`} className="flex items-center gap-3 rounded-2xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-foreground/40 hover:shadow-md">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-muted"><Scale className="h-5 w-5" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-bold">{c.name}</p>
                      {c.caseNumber && <span className="shrink-0 text-xs text-muted-foreground" dir="ltr">#{c.caseNumber}</span>}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {c.clientName || "بدون موكّل"}{c.role ? ` (${c.role})` : ""}{c.opponent ? ` ضد ${c.opponent}` : ""}{c.court ? ` · ${c.court}` : ""}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                      {next ? <span className="flex items-center gap-1 font-semibold text-foreground"><CalendarClock className="h-3 w-3" /> الجلسة القادمة {fmtShort(next.date)}</span> : isOpen(c) ? <span>ما فيه جلسة محددة</span> : null}
                      {due > 0 && <span>متبقي {money(due)} ريال</span>}
                      {c.type && <span>{c.type}</span>}
                    </p>
                  </div>
                  <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold", st.tone)}>{st.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex min-h-[35vh] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed text-center">
          <Scale className="h-8 w-8 text-muted-foreground" />
          <h3 className="text-xl font-bold">{cases.length ? "ما فيه قضايا هنا" : "افتح أول ملف قضية"}</h3>
          {!cases.length && <Button onClick={() => setCreating(true)}><PlusCircle className="me-2 h-4 w-4" /> قضية جديدة</Button>}
        </div>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        {creating && <CaseDialog value={null} clients={clients} presetClientId={presetClient} onClose={() => setCreating(false)} onSaved={(c) => { setCreating(false); router.push(`/cases/${c.id}`); }} />}
      </Dialog>
    </div>
  );
}

