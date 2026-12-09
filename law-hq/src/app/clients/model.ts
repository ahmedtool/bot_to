/**
 * الموكّلين: أفراد أو جهات، ولكل موكّل وكالات (رقم، تاريخ إصدار، تاريخ انتهاء، نطاق).
 */
export type ClientKind = "individual" | "company";

export interface Poa {
  id: string;
  number: string;
  issuedAt?: string; // yyyy-mm-dd
  expiresAt?: string; // yyyy-mm-dd
  scope?: string;
}

export interface Client {
  id: string;
  kind?: ClientKind;
  /** Individual: full name. Company: contact person (falls back to the company name). */
  name: string;
  company?: string;
  nationalId?: string;
  crNumber?: string;
  phone?: string;
  email?: string;
  city?: string;
  notes?: string;
  poas?: Poa[];
  createdAt?: string;
}

export const clientKind = (c: Pick<Client, "kind" | "company">): ClientKind =>
  c.kind ?? (c.company?.trim() ? "company" : "individual");

export const displayName = (c: Client) => (clientKind(c) === "company" && c.company?.trim() ? c.company : c.name);

/** Saudi numbers like 05xxxxxxxx become 9665xxxxxxxx for WhatsApp links. */
export const waNumber = (phone?: string) => {
  const d = (phone || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("966")) return d;
  if (d.startsWith("05")) return "966" + d.slice(1);
  if (d.startsWith("5") && d.length === 9) return "966" + d;
  return d;
};

export const initials = (s: string) => s.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");

export const POA_WARN_DAYS = 30;
const dayMs = 86400000;
export const daysLeft = (iso?: string) => (iso ? Math.ceil((new Date(iso + "T23:59:59").getTime() - Date.now()) / dayMs) : null);

export type PoaState = "expired" | "soon" | "ok" | "none";
export const poaState = (p: Poa): PoaState => {
  const d = daysLeft(p.expiresAt);
  if (d === null) return "none";
  if (d < 0) return "expired";
  if (d <= POA_WARN_DAYS) return "soon";
  return "ok";
};
export const POA_TONE: Record<PoaState, { label: (d: number | null) => string; tone: string }> = {
  expired: { label: () => "منتهية", tone: "bg-rose-100 text-rose-900 dark:bg-rose-900/30 dark:text-rose-200" },
  soon: { label: (d) => `تنتهي بعد ${new Intl.NumberFormat("ar-SA").format(d ?? 0)} يوم`, tone: "bg-amber-100 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200" },
  ok: { label: () => "سارية", tone: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/30 dark:text-emerald-200" },
  none: { label: () => "بدون تاريخ انتهاء", tone: "bg-muted text-muted-foreground" },
};

/** Every POA of every client that is expired or expiring soon, soonest first. */
export const poaAlerts = (clients: Client[]) =>
  clients.flatMap((c) => (c.poas || []).map((p) => ({ client: c, poa: p, state: poaState(p), days: daysLeft(p.expiresAt) })))
    .filter((x) => x.state === "expired" || x.state === "soon")
    .sort((a, b) => (a.days ?? 0) - (b.days ?? 0));
