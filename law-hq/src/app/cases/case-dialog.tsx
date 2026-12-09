"use client";

import * as React from "react";
import { db } from "@/lib/db";
import { addDoc, collection, doc, updateDoc } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Choices, Field, IconInput } from "@/components/app/form-bits";
import { Gavel, Hash, Landmark, Loader2, Scale, Swords, Wallet } from "lucide-react";
import { CASE_TYPES, ROLES, STAGES, STAGE_ORDER, type Case, type CaseStage } from "./model";
import { displayName, type Client } from "@/app/clients/model";

const nowIso = () => new Date().toISOString();

/** Add or edit a case file. */
export function CaseDialog({ value, clients, presetClientId, onClose, onSaved }: {
  value: Case | null; clients: Client[]; presetClientId?: string; onClose: () => void; onSaved: (c: Case) => void;
}) {
  const { toast } = useToast();
  const [f, setF] = React.useState<Partial<Case>>(value ?? { stage: "active", type: "عامة", role: "مدعي", clientId: presetClientId || null, startDate: nowIso().slice(0, 10) });
  const [saving, setSaving] = React.useState(false);
  const set = (k: keyof Case) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const save = async () => {
    if (!f.name?.trim()) return toast({ variant: "destructive", title: "اكتب عنوان القضية" });
    setSaving(true);
    try {
      const cl = clients.find((c) => c.id === f.clientId);
      const data = {
        name: f.name.trim(), caseNumber: f.caseNumber?.trim() || "", court: f.court?.trim() || "", circuit: f.circuit?.trim() || "",
        type: f.type || "", role: f.role || "", opponent: f.opponent?.trim() || "",
        clientId: cl?.id ?? null, clientName: cl ? displayName(cl) : f.clientName || null,
        stage: (f.stage || "active") as CaseStage, description: f.description || "", notes: f.notes || "",
        budget: Number(f.budget) || 0, startDate: f.startDate || nowIso().slice(0, 10), endDate: f.stage === "closed" ? f.endDate || nowIso().slice(0, 10) : f.endDate || "",
        updatedAt: nowIso(),
      };
      let saved: Case;
      if (value) { await updateDoc(doc(db, "cases", value.id), data); saved = { ...value, ...data }; }
      else { const r = await addDoc(collection(db, "cases"), { ...data, payments: [], createdAt: nowIso() }); saved = { ...data, payments: [], id: r.id } as Case; }
      toast({ title: value ? "انحفظ التعديل" : "انفتح ملف القضية" });
      onSaved(saved);
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "ما انحفظت القضية" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>{value ? "تعديل القضية" : "قضية جديدة"}</DialogTitle>
        <DialogDescription>بيانات ملف القضية. الجلسات والمستندات والدفعات تضيفها من داخل الملف.</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 py-2 sm:grid-cols-2">
        <Field label="عنوان القضية" className="sm:col-span-2"><IconInput icon={Scale} value={f.name || ""} onChange={set("name")} placeholder="مطالبة بمستحقات نهاية الخدمة" /></Field>
        <Field label="الموكّل" className="sm:col-span-2">
          <Select value={f.clientId || ""} onValueChange={(v) => setF((x) => ({ ...x, clientId: v }))}>
            <SelectTrigger><SelectValue placeholder={clients.length ? "اختر الموكّل" : "أضف موكّلين من صفحة الموكّلين"} /></SelectTrigger>
            <SelectContent>{clients.map((c) => <SelectItem key={c.id} value={c.id}>{displayName(c)}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <Field label="صفة الموكّل" className="sm:col-span-2"><Choices value={f.role || ""} onChange={(v) => setF((x) => ({ ...x, role: v }))} options={ROLES} /></Field>
        <Field label="الخصم"><IconInput icon={Swords} value={f.opponent || ""} onChange={set("opponent")} /></Field>
        <Field label="رقم القضية"><IconInput icon={Hash} dir="ltr" value={f.caseNumber || ""} onChange={set("caseNumber")} /></Field>
        <Field label="المحكمة / الجهة"><IconInput icon={Landmark} value={f.court || ""} onChange={set("court")} placeholder="المحكمة العمالية بالرياض" /></Field>
        <Field label="الدائرة"><IconInput icon={Gavel} value={f.circuit || ""} onChange={set("circuit")} placeholder="الدائرة الثالثة" /></Field>
        <Field label="نوع القضية" className="sm:col-span-2"><Choices value={f.type || ""} onChange={(v) => setF((x) => ({ ...x, type: v }))} options={CASE_TYPES} /></Field>
        <Field label="المرحلة" className="sm:col-span-2"><Choices value={STAGES[(f.stage || "active") as CaseStage].label} onChange={(v) => setF((x) => ({ ...x, stage: STAGE_ORDER.find((s) => STAGES[s].label === v) }))} options={STAGE_ORDER.map((s) => STAGES[s].label)} /></Field>
        <Field label="الأتعاب المتفق عليها (ريال)"><IconInput icon={Wallet} type="number" min={0} value={f.budget || ""} onChange={set("budget")} /></Field>
        <Field label="تاريخ فتح الملف"><Input type="date" value={(f.startDate || "").slice(0, 10)} onChange={set("startDate")} /></Field>
        <Field label="ملخص الوقائع والطلبات" className="sm:col-span-2"><Textarea rows={4} value={f.description || ""} onChange={set("description")} /></Field>
      </div>
      <DialogFooter className="gap-2 sm:justify-start">
        <Button onClick={save} disabled={saving}>{saving && <Loader2 className="me-2 h-4 w-4 animate-spin" />} حفظ</Button>
        <Button variant="ghost" onClick={onClose}>إلغاء</Button>
      </DialogFooter>
    </DialogContent>
  );
}
