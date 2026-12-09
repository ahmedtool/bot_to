/**
 * Firebase-Storage-style helpers on top of Supabase Storage.
 * Everything lives in the PRIVATE "files" bucket (see supabase/migrations): legal documents are
 * never public. Links are signed and expire after an hour; pages re-sign stored paths when they load.
 */
import { supabase } from "./supabase";

const BUCKET = "files";

export interface StorageHandle { bucket: string }
export interface StorageReference { bucket: string; fullPath: string; name: string }

export const storage: StorageHandle = { bucket: BUCKET };

// Supabase Storage only accepts ASCII-safe keys, but many file names here are Arabic.
const SAFE_SEGMENT = /^[A-Za-z0-9_!\-.*'() &$@=;:+,?]+$/;

function hash(text: string) {
  let h = 0x811c9dc5; // FNV-1a
  for (const ch of new TextEncoder().encode(text)) {
    h ^= ch;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** Deterministically turns a path segment into a key Supabase accepts. */
export function safeSegment(segment: string) {
  if (SAFE_SEGMENT.test(segment)) return segment;
  const dot = segment.lastIndexOf(".");
  const ext = dot > 0 ? segment.slice(dot).replace(/[^A-Za-z0-9.]/g, "") : "";
  const base = (dot > 0 ? segment.slice(0, dot) : segment).replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "");
  return `${base || "file"}-${hash(segment)}${ext}`;
}

export function ref(handle: StorageHandle, path: string): StorageReference {
  const segments = path.replace(/^\/+/, "").split("/").filter(Boolean);
  const fullPath = segments.map(safeSegment).join("/");
  return { bucket: handle.bucket, fullPath, name: segments[segments.length - 1] ?? fullPath };
}

export async function uploadBytes(r: StorageReference, file: Blob | File) {
  const contentType = (file as File).type || undefined;
  const bucket = supabase.storage.from(r.bucket);
  // Try a plain upload first (visitors may only insert), then overwrite if it already exists.
  let { error } = await bucket.upload(r.fullPath, file, { contentType, upsert: false });
  if (error && /exists|duplicate/i.test(error.message)) {
    ({ error } = await bucket.upload(r.fullPath, file, { contentType, upsert: true }));
  }
  if (error) throw new Error(`uploadBytes(${r.fullPath}): ${error.message}`);
  return { ref: r };
}

const SIGN_SECONDS = 60 * 60;

/** A signed link valid for one hour. */
export async function getDownloadURL(r: StorageReference): Promise<string> {
  const { data, error } = await supabase.storage.from(r.bucket).createSignedUrl(r.fullPath, SIGN_SECONDS);
  if (error || !data) throw new Error(`getDownloadURL(${r.fullPath}): ${error?.message}`);
  return data.signedUrl;
}

/** Fresh signed links for many stored paths (as saved, before key-safing), keyed by that path. */
export async function signedUrls(paths: string[]): Promise<Record<string, string>> {
  const list = paths.filter(Boolean);
  if (!list.length) return {};
  const keys = list.map((p) => ref(storage, p).fullPath);
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(keys, SIGN_SECONDS);
  if (error || !data) return {};
  const out: Record<string, string> = {};
  data.forEach((d, i) => { if (d.signedUrl) out[list[i]] = d.signedUrl; });
  return out;
}

export async function deleteObject(r: StorageReference) {
  const { error } = await supabase.storage.from(r.bucket).remove([r.fullPath]);
  if (error) throw new Error(`deleteObject(${r.fullPath}): ${error.message}`);
}
