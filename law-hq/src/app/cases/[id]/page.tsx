"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { db } from "@/lib/db";
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, query, updateDoc, where } from "@/lib/db";
import { storage, ref, uploadBytes, deleteObject, signedUrls } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  ArrowRight, CalendarClock, CheckCircle2, Circle, Download, FileDigit, FileSignature, FileText, Landmark, Loader2, MoreHorizontal, Pencil, Phone,
  PlusCircle, Scale, Trash2, Upload, Wallet,
} from "lucide-react";
import {
  DOC_KINDS, HEARING_KIND, HEARING_STATUS, STAGES, STAGE_ORDER, dueOf, fmtShort, fmtTime, hijri, money, paidOf, stageOf,
  type Case, type CaseDoc, type CaseStage, type Hearing, type Payment,
} from "../model";
import { displayName, type Client } from "@/app/clients/model";
import { type Task } from "@/app/tasks/model";
import { CaseDialog } from "../case-dialog";
import { HearingDialog } from "@/app/hearings/hearing-dialog";

type Tab = "hearings" | "docs" | "fees" | "tasks" | "notes";
const nowIso = () => new Date().toISOString();
const nf1 = new Intl.NumberFormat("ar-SA", { maximumFractionDigits: 1 });
const size = (b: number) => (b > 1048576 ? `${nf1.format(b / 1048576)} م.ب` : `${nf1.format(Math.max(1, Math.round(b / 1024)))} ك.ب`);

export default function CasePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const [c, setC] = React.useState<Case | null>(null);
  const [client, setClient] = React.useState<Client | null>(null);
  const [clients, setClients] = React.useState<Client[]>([]);
  const [hearings, setHearings] = React.useState<Hearing[]>([]);
  const [docs, setDocs] = React.useState<(CaseDoc & { url?: string })[]>([]);
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [missing, setMissing] = React.useState(false);
  const [tab, setTab] = React.useState<Tab>("hearings");
  const [editing, setEditing] = React.useState(false);
  const [hearing, setHearing] = React.useState<Hearing | "new" | null>(null);

  const load = React.useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, "cases", id));
      if (!snap.exists()) { setMissing(true); return; }
      const cs = { ...(snap.data() as Omit<Case, "id">), id: snap.id };
      setC(cs);
      const [cl, hs, ds, ts] = await Promise.all([
        getDocs(collection(db, "clients")),
        getDocs(query(collection(db, "hearings"), where("caseId", "==", id))),
        getDocs(query(collection(db, "case_docs"), where("caseId", "==", id))),
        getDocs(query(collection(db, "tasks"), where("projectId", "==", id))),
      ]);
      const all = cl.docs.map((d) => ({ ...(d.data() as Omit<Client, "id">), id: d.id }));
      setClients(all);
      setClient(all.find((x) => x.id === cs.clientId) || null);
      setHearings(hs.docs.map((d) => ({ ...(d.data() as Omit<Hearing, "id">), id: d.id })).sort((a, b) => b.date.localeCompare(a.date)));
      const list = ds.docs.map((d) => ({ ...(d.data() as Omit<CaseDoc, "id">), id: d.id })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const signed = await signedUrls(list.map((d) => d.path));
      setDocs(list.map((d) => ({ ...d, url: signed[d.path] })));
      setTasks(ts.docs.map((d) => ({ ...(d.data() as Task), id: d.id, subTasks: (d.data() as Task).subTasks || [] })));
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "ما قدرنا نفتح ملف القضية" });
    } finally {
      setLoading(false);
    }
  }, [id, toast]);
  React.useEffect(() => { load(); }, [load]);

  const patch = async (data: Partial<Case>) => {
    if (!c) return;
    const next = { ...data, updatedAt: nowIso() };
    setC({ ...c, ...next });
    try { await updateDoc(doc(db, "cases", c.id), next); } catch (e) { console.error(e); toast({ variant: "destructive", title: "ما انحفظ" }); load(); }
  };

  const removeCase = async () => {
    if (!c || !confirm(`تحذف ملف «${c.name}» بالكامل؟ تنحذف جلساته ومستنداته بعد.`)) return;
    try {
      for (const h of hearings) await deleteDoc(doc(db, "hearings", h.id));
      for (const d of docs) { await deleteObject(ref(storage, d.path)).catch(() => {}); await deleteDoc(doc(db, "case_docs", d.id)); }
      await deleteDoc(doc(db, "cases", c.id));
      toast({ title: "انحذف ملف القضية" });
      router.push("/cases");
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "ما انحذف" });
    }
  };

  if (missing) return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 p-8 text-center">
      <Scale className="h-8 w-8 text-muted-foreground" /><h1 className="text-xl font-bold">ما لقينا هالقضية</h1>
      <Button asChild variant="outline"><Link href="/cases">رجوع للقضايا</Link></Button>
    </div>
  );
  if (loading || !c) return <div className="space-y-4 p-4 sm:p-6 lg:p-8"><Skeleton className="h-32 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /></div>;

  const st = stageOf(c);
  const upcoming = hearings.filter((h) => h.status === "scheduled" && new Date(h.date) >= new Date(new Date().toDateString())).sort((a, b) => a.date.localeCompare(b.date));
  const next = upcoming[0];
  const paid = paidOf(c);
  const due = dueOf(c);
  const tabs: { key: Tab; label: string; n?: number }[] = [
    { key: "hearings", label: "الجلسات", n: hearings.length },
    { key: "docs", label: "المستندات", n: docs.length },
    { key: "fees", label: "الأتعاب" },
    { key: "tasks", label: "المهام", n: tasks.filter((t) => t.status !== "done").length },
    { key: "notes", label: "الملخص والملاحظات" },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 text-right">
      <Link href="/cases" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowRight className="h-4 w-4" /> القضايا</Link>

      {/* Header */}
      <header className="mb-6 rounded-2xl border bg-card p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold md:text-3xl">{c.name}</h1>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><button type="button" className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", st.tone)}>{st.label}</button></DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuLabel>مرحلة القضية</DropdownMenuLabel>
                  {STAGE_ORDER.map((s) => <DropdownMenuItem key={s} onClick={() => patch({ stage: s as CaseStage, ...(s === "closed" && !c.endDate ? { endDate: nowIso().slice(0, 10) } : {}) })}>{STAGES[s].label}</DropdownMenuItem>)}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {c.caseNumber && <span dir="ltr">#{c.caseNumber} </span>}{c.type ? `· ${c.type} ` : ""}· فُتح الملف {fmtShort(c.startDate)}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="outline" onClick={() => setEditing(true)}><Pencil className="me-2 h-4 w-4" /> تعديل</Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild><Link href="/tools/contract-builder"><FileSignature className="me-2 h-4 w-4" /> اتفاقية أتعاب</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link href="/tools/invoice-generator"><FileDigit className="me-2 h-4 w-4" /> فاتورة</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive" onClick={removeCase}><Trash2 className="me-2 h-4 w-4" /> حذف الملف</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <dl className="mt-5 grid gap-3 border-t pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="text-xs text-muted-foreground">الموكّل</dt><dd className="font-semibold">{client ? <Link href={`/cases?client=${client.id}`} className="hover:underline">{displayName(client)}</Link> : c.clientName || "—"}{c.role ? <span className="font-normal text-muted-foreground"> ({c.role})</span> : null}{client?.phone && <a href={`tel:${client.phone}`} className="ms-2 inline-flex align-middle text-muted-foreground hover:text-foreground" title="اتصال"><Phone className="h-3.5 w-3.5" /></a>}</dd></div>
          <div><dt className="text-xs text-muted-foreground">الخصم</dt><dd className="font-semibold">{c.opponent || "—"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">المحكمة</dt><dd className="font-semibold">{[c.court, c.circuit].filter(Boolean).join(" · ") || "—"}</dd></div>
          <div><dt className="text-xs text-muted-foreground">الجلسة القادمة</dt><dd className="font-semibold">{next ? `${fmtShort(next.date)} · ${fmtTime(next.date)}` : "ما فيه جلسة محددة"}</dd></div>
        </dl>
      </header>

      {/* Tabs */}
      <div className="mb-5 inline-flex max-w-full overflow-x-auto rounded-xl bg-muted p-1">
        {tabs.map((t) => (
          <button key={t.key} type="button" onClick={() => setTab(t.key)}
            className={cn("whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors", tab === t.key ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>
            {t.label}{t.n !== undefined && <span className="text-xs text-muted-foreground"> ({money(t.n)})</span>}
          </button>
        ))}
      </div>

      {tab === "hearings" && (
        <section className="space-y-2">
          <div className="flex justify-end"><Button onClick={() => setHearing("new")}><PlusCircle className="me-2 h-4 w-4" /> جلسة أو موعد</Button></div>
          {hearings.length ? hearings.map((h) => {
            const s = HEARING_STATUS[h.status] ?? HEARING_STATUS.scheduled;
            const late = h.status === "scheduled" && new Date(h.date) < new Date(new Date().toDateString());
            return (
              <button key={h.id} type="button" onClick={() => setHearing(h)} className={cn("flex w-full items-start gap-3 rounded-2xl border bg-card p-4 text-start transition-colors hover:border-foreground/40", late && "border-s-4 border-s-amber-500")}>
                <span className="grid w-16 shrink-0 place-items-center rounded-xl bg-muted py-2 text-center">
                  <b className="text-sm">{new Date(h.date).toLocaleDateString("ar-SA-u-ca-gregory", { day: "numeric", month: "short" })}</b>
                  <span className="text-[10px] text-muted-foreground">{fmtTime(h.date)}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2"><b>{HEARING_KIND[h.kind]}</b><span className="text-xs text-muted-foreground">{hijri(h.date)}</span></span>
                  {h.place && <span className="block truncate text-xs text-muted-foreground"><Landmark className="inline h-3 w-3" /> {h.place}</span>}
                  {h.outcome && <span className="mt-1 block text-sm">{h.outcome}</span>}
                  {h.next && <span className="mt-1 block text-xs text-muted-foreground">المطلوب: {h.next}</span>}
                  {late && <span className="mt-1 block text-xs font-semibold text-amber-700">فات موعدها، سجّل وش صار فيها</span>}
                </span>
                <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold", s.tone)}>{s.label}</span>
              </button>
            );
          }) : <Empty icon={CalendarClock} text="ما فيه جلسات لهالقضية للحين." />}
        </section>
      )}

      {tab === "docs" && <DocsTab c={c} docs={docs} reload={load} />}
      {tab === "fees" && <FeesTab c={c} paid={paid} due={due} onPatch={patch} />}

      {tab === "tasks" && (
        <section className="space-y-2">
          <div className="flex justify-end"><Button asChild variant="outline"><Link href="/tasks"><PlusCircle className="me-2 h-4 w-4" /> مهمة للقضية</Link></Button></div>
          {tasks.length ? tasks.map((t) => (
            <div key={t.id} className="flex items-center gap-3 rounded-2xl border bg-card p-3">
              {t.status === "done" ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <Circle className="h-5 w-5 text-muted-foreground" />}
              <span className={cn("flex-1 text-sm", t.status === "done" && "text-muted-foreground line-through")}>{t.title}</span>
              {t.dueDate && <span className="text-xs text-muted-foreground">{fmtShort(t.dueDate)}</span>}
            </div>
          )) : <Empty icon={CheckCircle2} text="ما فيه مهام مربوطة. أضف مهمة من صفحة المهام واختر «مهمة قضية»." />}
        </section>
      )}

      {tab === "notes" && <NotesTab c={c} onPatch={patch} />}

      <Dialog open={editing} onOpenChange={setEditing}>
        {editing && <CaseDialog value={c} clients={clients} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); load(); }} />}
      </Dialog>
      <Dialog open={!!hearing} onOpenChange={(o) => !o && setHearing(null)}>
        {hearing && <HearingDialog value={hearing === "new" ? null : hearing} cases={[c]} fixedCase={c} onClose={() => setHearing(null)} onSaved={() => { setHearing(null); load(); }} />}
      </Dialog>
    </div>
  );
}

const Empty = ({ icon: Icon, text }: { icon: React.ElementType; text: string }) => (
  <div className="flex min-h-[25vh] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
    <Icon className="h-7 w-7" />{text}
  </div>
);

/* Documents (private storage, signed links) ------------------------------------ */
function DocsTab({ c, docs, reload }: { c: Case; docs: (CaseDoc & { url?: string })[]; reload: () => void }) {
  const { toast } = useToast();
  const [kind, setKind] = React.useState(DOC_KINDS[0]);
  const [busy, setBusy] = React.useState(false);
  const input = React.useRef<HTMLInputElement>(null);

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const file of Array.from(files)) {
        const path = `cases/${c.id}/${crypto.randomUUID()}-${file.name}`;
        await uploadBytes(ref(storage, path), file);
        await addDoc(collection(db, "case_docs"), { caseId: c.id, name: file.name, kind, path, size: file.size, createdAt: nowIso() });
      }
      toast({ title: files.length > 1 ? `انرفعت ${money(files.length)} ملفات` : "انرفع المستند" });
      reload();
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "ما انرفع الملف" });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };
  const remove = async (d: CaseDoc) => {
    if (!confirm(`تحذف «${d.name}»؟`)) return;
    await deleteObject(ref(storage, d.path)).catch(() => {});
    await deleteDoc(doc(db, "case_docs", d.id));
    reload();
  };

  const groups = DOC_KINDS.map((k) => ({ k, items: docs.filter((d) => d.kind === k) })).filter((g) => g.items.length);
  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center">
        <p className="flex-1 text-sm text-muted-foreground">المستندات خاصة ومحمية، وتنفتح بروابط مؤقتة لك أنت بس.</p>
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger className="sm:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>{DOC_KINDS.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent>
        </Select>
        <Button onClick={() => input.current?.click()} disabled={busy}>{busy ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Upload className="me-2 h-4 w-4" />} رفع مستند</Button>
        <input ref={input} type="file" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
      </div>
      {groups.length ? groups.map((g) => (
        <div key={g.k}>
          <h3 className="mb-2 text-sm font-bold text-muted-foreground">{g.k}</h3>
          <ul className="space-y-2">
            {g.items.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-2xl border bg-card p-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-muted"><FileText className="h-5 w-5" /></span>
                <a href={d.url} target="_blank" rel="noopener" className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold hover:underline">{d.name}</span>
                  <span className="text-xs text-muted-foreground">{fmtShort(d.createdAt)} · {size(d.size)}</span>
                </a>
                {d.url && <Button variant="ghost" size="icon" className="h-8 w-8" asChild><a href={d.url} download={d.name} target="_blank" rel="noopener" title="تحميل"><Download className="h-4 w-4" /></a></Button>}
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => remove(d)} title="حذف"><Trash2 className="h-4 w-4" /></Button>
              </li>
            ))}
          </ul>
        </div>
      )) : <Empty icon={FileText} text="ارفع لائحة الدعوى والمذكرات والأحكام وصك الوكالة، كل شي في ملف القضية." />}
    </section>
  );
}

/* Fees and payments ------------------------------------------------------------- */
function FeesTab({ c, paid, due, onPatch }: { c: Case; paid: number; due: number; onPatch: (d: Partial<Case>) => Promise<void> }) {
  const { toast } = useToast();
  const [amount, setAmount] = React.useState("");
  const [date, setDate] = React.useState(nowIso().slice(0, 10));
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const payments = c.payments || [];
  const total = Number(c.budget) || 0;
  const pct = total ? Math.min(100, Math.round((paid / total) * 100)) : 0;

  const add = async () => {
    const a = Number(amount);
    if (!a || a <= 0) return toast({ variant: "destructive", title: "اكتب المبلغ" });
    setBusy(true);
    try {
      const p: Payment = { id: crypto.randomUUID(), amount: a, date, note: note.trim() };
      const list = [...payments, p];
      await onPatch({ payments: list, amountPaid: list.reduce((s, x) => s + x.amount, 0) });
      // Also count it as income in the finance overview.
      await addDoc(collection(db, "transactions"), { type: "income", amount: a, category: "أتعاب قضايا", description: `أتعاب: ${c.name}${c.clientName ? ` · ${c.clientName}` : ""}`, date: new Date(date + "T12:00:00").toISOString(), caseId: c.id, paymentId: p.id });
      setAmount(""); setNote("");
      toast({ title: "انسجلت الدفعة", description: "وانضافت كدخل في المالية." });
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "ما انسجلت الدفعة" });
    } finally {
      setBusy(false);
    }
  };
  const remove = async (p: Payment) => {
    if (!confirm(`تحذف دفعة ${money(p.amount)} ريال؟`)) return;
    const list = payments.filter((x) => x.id !== p.id);
    await onPatch({ payments: list, amountPaid: list.reduce((s, x) => s + x.amount, 0) });
    const tx = await getDocs(query(collection(db, "transactions"), where("paymentId", "==", p.id))).catch(() => null);
    for (const d of tx?.docs || []) await deleteDoc(doc(db, "transactions", d.id)).catch(() => {});
  };

  return (
    <section className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="space-y-4">
        <div className="rounded-2xl border bg-foreground p-5 text-background">
          <p className="text-xs opacity-70">الأتعاب المتفق عليها</p>
          <p className="mt-1 text-3xl font-bold">{money(total)} <span className="saudi-riyal">&#xea;</span></p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-background/20"><div className="h-full rounded-full bg-background" style={{ width: `${pct}%` }} /></div>
          <div className="mt-2 flex justify-between text-xs opacity-80"><span>مدفوع {money(paid)}</span><span>متبقي {money(due)}</span></div>
        </div>
        <div className="space-y-3 rounded-2xl border bg-card p-4">
          <p className="font-bold">تسجيل دفعة</p>
          <div className="grid grid-cols-2 gap-2">
            <Input type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="المبلغ" />
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="ملاحظة (تحويل، نقدًا، الدفعة الثانية…)" />
          <Button onClick={add} disabled={busy} className="w-full">{busy ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Wallet className="me-2 h-4 w-4" />} تسجيل</Button>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" className="flex-1"><Link href="/tools/contract-builder"><FileSignature className="me-2 h-4 w-4" /> اتفاقية أتعاب</Link></Button>
          <Button asChild variant="outline" className="flex-1"><Link href="/tools/invoice-generator"><FileDigit className="me-2 h-4 w-4" /> فاتورة</Link></Button>
        </div>
      </div>
      <div className="rounded-2xl border bg-card">
        <p className="border-b p-4 font-bold">الدفعات ({money(payments.length)})</p>
        {payments.length ? (
          <ul className="divide-y">
            {[...payments].sort((a, b) => b.date.localeCompare(a.date)).map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-muted"><Wallet className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1"><b>{money(p.amount)} ريال</b><span className="block truncate text-xs text-muted-foreground">{fmtShort(p.date)}{p.note ? ` · ${p.note}` : ""}</span></span>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => remove(p)} title="حذف"><Trash2 className="h-4 w-4" /></Button>
              </li>
            ))}
          </ul>
        ) : <p className="p-8 text-center text-sm text-muted-foreground">ما انسجلت أي دفعة للحين.</p>}
      </div>
    </section>
  );
}

/* Summary and notes ---------------------------------------------------------------- */
function NotesTab({ c, onPatch }: { c: Case; onPatch: (d: Partial<Case>) => Promise<void> }) {
  const [description, setDescription] = React.useState(c.description || "");
  const [notes, setNotes] = React.useState(c.notes || "");
  const [saving, setSaving] = React.useState(false);
  const dirty = description !== (c.description || "") || notes !== (c.notes || "");
  return (
    <section className="space-y-4">
      <div className="rounded-2xl border bg-card p-4">
        <p className="mb-2 font-bold">ملخص الوقائع والطلبات</p>
        <Textarea rows={7} value={description} onChange={(e) => setDescription(e.target.value)} className="leading-7" />
      </div>
      <div className="rounded-2xl border bg-card p-4">
        <p className="mb-2 font-bold">ملاحظات داخلية</p>
        <Textarea rows={6} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="نقاط الدفاع، الأسانيد النظامية، أسماء الشهود…" className="leading-7" />
      </div>
      <Button disabled={!dirty || saving} onClick={async () => { setSaving(true); await onPatch({ description, notes }); setSaving(false); }}>
        {saving && <Loader2 className="me-2 h-4 w-4 animate-spin" />} حفظ
      </Button>
    </section>
  );
}
