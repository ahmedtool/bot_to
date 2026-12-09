"use client";

import * as React from "react";
import Link from "next/link";
import { db } from "@/lib/db";
import { addDoc, collection, deleteDoc, doc, getDocs, updateDoc } from "@/lib/db";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Field, IconInput, KindPicker } from "@/components/app/form-bits";
import { Building2, FileBadge, IdCard, Loader2, Mail, MapPin, MessageCircle, MoreHorizontal, Phone, PlusCircle, Scale, Search, Trash2, User, Users } from "lucide-react";
import { POA_TONE, clientKind, daysLeft, displayName, initials, poaState, waNumber, type Client, type ClientKind, type Poa } from "./model";
import { isOpen, type Case } from "@/app/cases/model";

type Filter = "all" | "individual" | "company" | "poa";
const nowIso = () => new Date().toISOString();
const fmt = (x: number) => new Intl.NumberFormat("ar-SA").format(x);

export default function ClientsPage() {
  const { toast } = useToast();
  const [clients, setClients] = React.useState<Client[]>([]);
  const [cases, setCases] = React.useState<Case[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [filter, setFilter] = React.useState<Filter>("all");
  const [search, setSearch] = React.useState("");
  const [editing, setEditing] = React.useState<Client | "new" | null>(null);

  const load = React.useCallback(async () => {
    try {
      const [cl, cs] = await Promise.all([getDocs(collection(db, "clients")), getDocs(collection(db, "cases"))]);
      setClients(cl.docs.map((d) => ({ ...(d.data() as Omit<Client, "id">), id: d.id })).sort((a, b) => displayName(a).localeCompare(displayName(b), "ar")));
      setCases(cs.docs.map((d) => ({ ...(d.data() as Omit<Case, "id">), id: d.id })));
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "ما قدرنا نجيب الموكّلين" });
    } finally {
      setLoading(false);
    }
  }, [toast]);
  React.useEffect(() => {
    load();
    if (new URLSearchParams(location.search).get("new") === "1") setEditing("new");
  }, [load]);

  const remove = async (c: Client) => {
    const linked = cases.filter((x) => x.clientId === c.id).length;
    if (!confirm(`تحذف الموكّل «${displayName(c)}»؟${linked ? `\nمربوط بـ ${fmt(linked)} قضية، والقضايا ما تنحذف.` : ""}`)) return;
    setClients((xs) => xs.filter((x) => x.id !== c.id));
    await deleteDoc(doc(db, "clients", c.id)).catch(() => load());
  };

  const alertsOf = (c: Client) => (c.poas || []).filter((p) => ["expired", "soon"].includes(poaState(p)));
  const q = search.trim().toLowerCase();
  const shown = clients
    .filter((c) => filter === "all" || (filter === "poa" ? alertsOf(c).length > 0 : clientKind(c) === filter))
    .filter((c) => !q || [c.name, c.company, c.phone, c.nationalId, c.crNumber, ...(c.poas || []).map((p) => p.number)].some((x) => (x || "").toLowerCase().includes(q)));
  const poaCount = clients.filter((c) => alertsOf(c).length).length;
  const tabs: { key: Filter; label: string; n: number }[] = [
    { key: "all", label: "الكل", n: clients.length },
    { key: "individual", label: "أفراد", n: clients.filter((c) => clientKind(c) === "individual").length },
    { key: "company", label: "جهات وشركات", n: clients.filter((c) => clientKind(c) === "company").length },
    { key: "poa", label: "وكالات تحتاج تجديد", n: poaCount },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 text-right">
      <PageHeader title="الموكّلين والوكالات" description="بيانات الموكّلين ووكالاتهم، مع تنبيه قبل انتهاء أي وكالة بشهر.">
        <Button onClick={() => setEditing("new")}><PlusCircle className="me-2 h-4 w-4" /> موكّل جديد</Button>
      </PageHeader>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex max-w-full overflow-x-auto rounded-xl bg-muted p-1">
          {tabs.map((t) => (
            <button key={t.key} type="button" onClick={() => setFilter(t.key)}
              className={cn("whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors", filter === t.key ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground", t.key === "poa" && t.n > 0 && filter !== "poa" && "text-amber-700 dark:text-amber-400")}>
              {t.label} <span className="text-xs text-muted-foreground">({fmt(t.n)})</span>
            </button>
          ))}
        </div>
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث بالاسم أو الجوال أو رقم الوكالة" className="ps-9" />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}</div>
      ) : shown.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((c) => {
            const mine = cases.filter((x) => x.clientId === c.id);
            const open = mine.filter(isOpen).length;
            const company = clientKind(c) === "company";
            const wa = waNumber(c.phone);
            return (
              <div key={c.id} className="flex flex-col rounded-2xl border bg-card p-4">
                <div className="flex items-start gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted text-sm font-bold">{company ? <Building2 className="h-5 w-5" /> : initials(displayName(c))}</span>
                  <button type="button" onClick={() => setEditing(c)} className="min-w-0 flex-1 text-start">
                    <p className="truncate font-bold">{displayName(c)}</p>
                    <p className="truncate text-xs text-muted-foreground">{company ? (c.name && c.name !== c.company ? `ممثلها: ${c.name}` : "جهة") : "فرد"}{c.city ? ` · ${c.city}` : ""}</p>
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setEditing(c)}>تعديل والوكالات</DropdownMenuItem>
                      <DropdownMenuItem asChild><Link href={`/cases?new=1&client=${c.id}`}><Scale className="me-2 h-4 w-4" /> قضية جديدة له</Link></DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-destructive" onClick={() => remove(c)}>حذف</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {(c.poas || []).length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {(c.poas || []).map((p) => {
                      const st = poaState(p);
                      return (
                        <li key={p.id} className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-xs">
                          <span className="flex min-w-0 items-center gap-1.5"><FileBadge className="h-3.5 w-3.5 shrink-0" /><span className="truncate">وكالة <span dir="ltr">{p.number || "—"}</span></span></span>
                          <span className={cn("shrink-0 rounded-full px-2 py-0.5 font-bold", POA_TONE[st].tone)}>{POA_TONE[st].label(daysLeft(p.expiresAt))}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div className="mt-auto flex items-center gap-2 pt-4">
                  <Link href={`/cases?client=${c.id}`} className="flex-1 rounded-lg bg-muted px-3 py-2 text-xs font-semibold hover:bg-foreground hover:text-background">
                    {mine.length ? `${fmt(mine.length)} قضية${open ? ` · ${fmt(open)} مفتوحة` : ""}` : "ما له قضايا"}
                  </Link>
                  {c.phone && <Button variant="outline" size="icon" className="h-8 w-8" asChild><a href={`tel:${c.phone}`} title="اتصال"><Phone className="h-4 w-4" /></a></Button>}
                  {wa && <Button variant="outline" size="icon" className="h-8 w-8" asChild><a href={`https://wa.me/${wa}`} target="_blank" rel="noopener" title="واتساب"><MessageCircle className="h-4 w-4" /></a></Button>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex min-h-[35vh] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed text-center">
          <Users className="h-8 w-8 text-muted-foreground" />
          <h3 className="text-xl font-bold">{clients.length ? "ما فيه موكّلين هنا" : "أضف أول موكّل"}</h3>
          {!clients.length && <Button onClick={() => setEditing("new")}><PlusCircle className="me-2 h-4 w-4" /> موكّل جديد</Button>}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && <ClientDialog client={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
      </Dialog>
    </div>
  );
}

/* Add / edit ---------------------------------------------------------------- */
function ClientDialog({ client, onClose, onSaved }: { client: Client | null; onClose: () => void; onSaved: (c: Client) => void }) {
  const { toast } = useToast();
  const [kind, setKind] = React.useState<ClientKind | null>(client ? clientKind(client) : null);
  const [f, setF] = React.useState<Partial<Client>>(client ?? {});
  const [poas, setPoas] = React.useState<Poa[]>(client?.poas ?? []);
  const [saving, setSaving] = React.useState(false);
  const set = (k: keyof Client) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const setPoa = (id: string, patch: Partial<Poa>) => setPoas((xs) => xs.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  if (!kind) {
    return (
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader><DialogTitle>موكّل جديد</DialogTitle><DialogDescription>الموكّل فرد، ولا جهة؟</DialogDescription></DialogHeader>
        <KindPicker<ClientKind> onPick={setKind} options={[
          { kind: "individual", icon: User, title: "فرد", text: "شخص يوكّلك باسمه.", points: ["رقم الهوية", "الجوال والإيميل", "وكالاته وتواريخها"] },
          { kind: "company", icon: Building2, title: "جهة أو شركة", text: "منشأة يمثلها شخص.", points: ["اسم الجهة والسجل التجاري", "اسم الممثل", "وكالاتها وتواريخها"] },
        ]} />
      </DialogContent>
    );
  }
  const company = kind === "company";

  const save = async () => {
    const name = (f.name || "").trim() || (company ? (f.company || "").trim() : "");
    if (company ? !f.company?.trim() : !name) return toast({ variant: "destructive", title: company ? "اكتب اسم الجهة" : "اكتب اسم الموكّل" });
    setSaving(true);
    try {
      const data = {
        kind, name, company: company ? f.company?.trim() || "" : "",
        nationalId: f.nationalId?.trim() || "", crNumber: company ? f.crNumber?.trim() || "" : "",
        phone: f.phone?.trim() || "", email: f.email?.trim() || "", city: f.city?.trim() || "", notes: f.notes || "",
        poas: poas.filter((p) => p.number.trim() || p.expiresAt).map((p) => ({ ...p, number: p.number.trim() })),
      };
      if (client) { await updateDoc(doc(db, "clients", client.id), data); onSaved({ ...client, ...data }); }
      else { const r = await addDoc(collection(db, "clients"), { ...data, createdAt: nowIso() }); onSaved({ ...data, id: r.id }); }
      toast({ title: client ? "انحفظ التعديل" : "انضاف الموكّل" });
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "ما انحفظ" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>{client ? "تعديل الموكّل" : company ? "جهة جديدة" : "موكّل جديد"}</DialogTitle>
        <DialogDescription>البيانات تبقى سرية في نظامك، ما يشوفها أحد غيرك.</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 py-2 sm:grid-cols-2">
        {company && <Field label="اسم الجهة"><IconInput icon={Building2} value={f.company || ""} onChange={set("company")} placeholder="شركة …" /></Field>}
        {company && <Field label="السجل التجاري"><IconInput icon={IdCard} dir="ltr" value={f.crNumber || ""} onChange={set("crNumber")} /></Field>}
        <Field label={company ? "اسم الممثل" : "الاسم الكامل"}><IconInput icon={User} value={f.name || ""} onChange={set("name")} /></Field>
        <Field label={company ? "هوية الممثل (اختياري)" : "رقم الهوية / الإقامة"}><IconInput icon={IdCard} dir="ltr" value={f.nationalId || ""} onChange={set("nationalId")} /></Field>
        <Field label="الجوال"><IconInput icon={Phone} dir="ltr" type="tel" value={f.phone || ""} onChange={set("phone")} placeholder="05xxxxxxxx" /></Field>
        <Field label="الإيميل"><IconInput icon={Mail} dir="ltr" type="email" value={f.email || ""} onChange={set("email")} /></Field>
        <Field label="المدينة"><IconInput icon={MapPin} value={f.city || ""} onChange={set("city")} /></Field>
      </div>

      <div className="space-y-2 rounded-2xl border p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 font-bold"><FileBadge className="h-4 w-4" /> الوكالات</p>
          <Button type="button" size="sm" variant="outline" onClick={() => setPoas((xs) => [...xs, { id: crypto.randomUUID(), number: "", issuedAt: "", expiresAt: "", scope: "" }])}><PlusCircle className="me-1.5 h-4 w-4" /> وكالة</Button>
        </div>
        {poas.length ? poas.map((p) => (
          <div key={p.id} className="grid gap-2 rounded-xl bg-muted/50 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <Field label="رقم الوكالة"><Input dir="ltr" value={p.number} onChange={(e) => setPoa(p.id, { number: e.target.value })} /></Field>
            <Field label="تاريخ الإصدار"><Input type="date" value={p.issuedAt || ""} onChange={(e) => setPoa(p.id, { issuedAt: e.target.value })} /></Field>
            <Field label="تاريخ الانتهاء"><Input type="date" value={p.expiresAt || ""} onChange={(e) => setPoa(p.id, { expiresAt: e.target.value })} /></Field>
            <Button type="button" variant="ghost" size="icon" className="self-end" onClick={() => setPoas((xs) => xs.filter((x) => x.id !== p.id))} aria-label="حذف الوكالة"><Trash2 className="h-4 w-4" /></Button>
            <Field label="نطاقها (اختياري)" className="sm:col-span-4"><Input value={p.scope || ""} onChange={(e) => setPoa(p.id, { scope: e.target.value })} placeholder="المرافعة والمدافعة في القضايا العمالية…" /></Field>
          </div>
        )) : <p className="text-sm text-muted-foreground">ما فيه وكالات. أضفها عشان يجيك تنبيه قبل انتهائها بشهر.</p>}
      </div>

      <Field label="ملاحظات"><Textarea rows={2} value={f.notes || ""} onChange={set("notes")} /></Field>
      <DialogFooter className="gap-2 sm:justify-start">
        <Button onClick={save} disabled={saving}>{saving && <Loader2 className="me-2 h-4 w-4 animate-spin" />} حفظ</Button>
        <Button variant="ghost" onClick={onClose}>إلغاء</Button>
      </DialogFooter>
    </DialogContent>
  );
}
