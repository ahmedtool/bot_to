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
import { Landmark, Loader2 } from "lucide-react";
import { HEARING_KIND, HEARING_STATUS, isOpen, type Case, type Hearing, type HearingKind, type HearingStatus } from "@/app/cases/model";

const pad = (x: number) => String(x).padStart(2, "0");
const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const toIso = (date: string, time: string) => new Date(`${date}T${time || "09:00"}`).toISOString();

const KINDS = Object.keys(HEARING_KIND) as HearingKind[];
const STATUSES = Object.keys(HEARING_STATUS) as HearingStatus[];

/**
 * Add a hearing/deadline/appointment, or edit one: record what happened and, when it was
 * postponed or another session was set, create the next hearing in the same step.
 */
export function HearingDialog({ value, cases, fixedCase, onClose, onSaved }: {
  value: Hearing | null; cases: Case[]; fixedCase?: Case; onClose: () => void; onSaved: () => void;
}) {
  const { toast } = useToast();
  const d0 = value ? new Date(value.date) : (() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d; })();
  const [caseId, setCaseId] = React.useState(value?.caseId || fixedCase?.id || "");
  const [kind, setKind] = React.useState<HearingKind>(value?.kind || "hearing");
  const [date, setDate] = React.useState(localDate(d0));
  const [time, setTime] = React.useState(localTime(d0));
  const [place, setPlace] = React.useState(value?.place ?? "");
  const [status, setStatus] = React.useState<HearingStatus>(value?.status || "scheduled");
  const [outcome, setOutcome] = React.useState(value?.outcome || "");
  const [next, setNext] = React.useState(value?.next || "");
  const [nextDate, setNextDate] = React.useState("");
  const [nextTime, setNextTime] = React.useState("09:00");
  const [saving, setSaving] = React.useState(false);

  const theCase = fixedCase || cases.find((c) => c.id === caseId);
  React.useEffect(() => {
    if (!value && theCase && !place) setPlace([theCase.court, theCase.circuit].filter(Boolean).join(" - "));
  }, [theCase, value, place]);

  const recording = !!value && status !== "scheduled";

  const save = async () => {
    if (!theCase) return toast({ variant: "destructive", title: "اختر القضية" });
    if (!date) return toast({ variant: "destructive", title: "حدد التاريخ" });
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const data = {
        caseId: theCase.id, caseName: theCase.name, clientName: theCase.clientName || "",
        kind, date: toIso(date, time), place: place.trim(), status, outcome: outcome.trim(), next: next.trim(),
      };
      if (value) await updateDoc(doc(db, "hearings", value.id), data);
      else await addDoc(collection(db, "hearings"), { ...data, createdAt: now });
      if (nextDate) {
        await addDoc(collection(db, "hearings"), {
          caseId: theCase.id, caseName: theCase.name, clientName: theCase.clientName || "",
          kind: "hearing", date: toIso(nextDate, nextTime), place: place.trim(), status: "scheduled", outcome: "", next: next.trim(), createdAt: now,
        });
      }
      await updateDoc(doc(db, "cases", theCase.id), { updatedAt: now }).catch(() => {});
      toast({ title: value ? "انحفظت الجلسة" : `انضافت ${HEARING_KIND[kind]}`, description: nextDate ? "وانضافت الجلسة القادمة." : undefined });
      onSaved();
    } catch (e) {
      console.error(e);
      toast({ variant: "destructive", title: "ما انحفظت" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>{value ? `${HEARING_KIND[kind]} ${theCase?.name ?? ""}` : "جلسة أو موعد جديد"}</DialogTitle>
        <DialogDescription>{value ? "عدّل الموعد، أو سجّل وش صار فيها وحدد الجلسة القادمة." : "الجلسات والمهل النظامية تطلع لك في الرئيسية قبل موعدها."}</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 py-2 sm:grid-cols-2">
        {!fixedCase && (
          <Field label="القضية" className="sm:col-span-2">
            <Select value={caseId} onValueChange={setCaseId}>
              <SelectTrigger><SelectValue placeholder={cases.length ? "اختر القضية" : "افتح ملف قضية أول"} /></SelectTrigger>
              <SelectContent>{cases.filter((c) => isOpen(c) || c.id === caseId).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}{c.clientName ? ` · ${c.clientName}` : ""}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
        )}
        <Field label="النوع" className="sm:col-span-2"><Choices value={HEARING_KIND[kind]} onChange={(v) => setKind(KINDS.find((k) => HEARING_KIND[k] === v) || "hearing")} options={KINDS.map((k) => HEARING_KIND[k])} /></Field>
        <Field label="التاريخ"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="الوقت"><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
        <Field label="المكان" hint="المحكمة والدائرة، أو رابط الجلسة المرئية" className="sm:col-span-2"><IconInput icon={Landmark} value={place} onChange={(e) => setPlace(e.target.value)} /></Field>
        {value && (
          <Field label="الحالة" className="sm:col-span-2"><Choices value={HEARING_STATUS[status].label} onChange={(v) => setStatus(STATUSES.find((s) => HEARING_STATUS[s].label === v) || "scheduled")} options={STATUSES.map((s) => HEARING_STATUS[s].label)} /></Field>
        )}
        {recording && (
          <Field label="وش صار في الجلسة" className="sm:col-span-2"><Textarea rows={3} value={outcome} onChange={(e) => setOutcome(e.target.value)} placeholder="قدّم الخصم مذكرة رد، وطلبت الدائرة…" /></Field>
        )}
        <Field label="المطلوب قبل الموعد" className="sm:col-span-2"><Textarea rows={2} value={next} onChange={(e) => setNext(e.target.value)} placeholder="تجهيز مذكرة تعقيب، إحضار أصل العقد…" /></Field>
        {recording && status !== "cancelled" && (
          <div className="grid gap-3 rounded-xl bg-muted/60 p-3 sm:col-span-2 sm:grid-cols-2">
            <p className="text-sm font-semibold sm:col-span-2">الجلسة القادمة (اختياري)</p>
            <Field label="التاريخ"><Input type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} /></Field>
            <Field label="الوقت"><Input type="time" value={nextTime} onChange={(e) => setNextTime(e.target.value)} /></Field>
          </div>
        )}
      </div>
      <DialogFooter className="gap-2 sm:justify-start">
        <Button onClick={save} disabled={saving}>{saving && <Loader2 className="me-2 h-4 w-4 animate-spin" />} حفظ</Button>
        <Button variant="ghost" onClick={onClose}>إلغاء</Button>
      </DialogFooter>
    </DialogContent>
  );
}
