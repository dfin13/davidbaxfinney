// Family archive: files. Checks the caller's own session token (issued by sign_in),
// then hands out one-time upload links or short-lived viewing links.
// The storage bucket 'family' is private; nothing in it is reachable without these links.
//
// Version 2 (deployed 2026-11-30) of the "family" function in project kmryovsejppojujxcpcr.
// Adds the action "dna" (marked NEW below): one raw DNA file from the DNA tab
// (tools/share.js FPShare.dna), stored under dna/<person>/ and recorded in private.submissions
// with kind 'dna', so it shows in the owner's list and in the sender's "What I have sent".
// No database change is needed: add_submission and my_submissions already carry any kind.
import { createClient } from "jsr:@supabase/supabase-js@2";

const ORIGINS = ["https://www.davidbaxfinney.com", "https://davidbaxfinney.com", "http://localhost:4173"];
const MAX_FILES = 10, MAX_BYTES = 50 * 1024 * 1024;
const OK_TYPES = /^(image\/|audio\/|video\/|application\/pdf$|text\/plain$|application\/(msword|vnd\.openxmlformats|vnd\.ms-|zip|x-gedcom|octet-stream))/;
// NEW: raw DNA exports. 23andMe, AncestryDNA, LivingDNA: .txt or .zip; MyHeritage: .csv or .zip; FamilyTreeDNA: .csv or .csv.gz.
const DNA_TYPES = /^(text\/(plain|csv|tab-separated-values)|application\/(zip|x-zip-compressed|gzip|x-gzip|octet-stream|vnd\.ms-excel)|)$/;
const DNA_NAMES = /\.(txt|csv|tsv|zip|gz)$/i;

const safe = (s: string) => String(s || "file").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9._-]+/g, "-").slice(-80) || "file";

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  const cors = {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Headers": "content-type, apikey, authorization",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return reply({ ok: false }, 405);

  let b: any;
  try { b = await req.json(); } catch { return reply({ ok: false, why: "bad request" }, 400); }
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: person } = await sb.rpc("session_person", { p_token: String(b.token || "") });
  if (!person) return reply({ ok: false, why: "signed out" }, 401);
  const bucket = sb.storage.from("family");

  const checkFile = (f: any) => f && typeof f.size === "number" && f.size > 0 && f.size <= MAX_BYTES && OK_TYPES.test(String(f.type || "application/octet-stream"));

  if (b.action === "submit") {
    const files = Array.isArray(b.files) ? b.files.slice(0, MAX_FILES) : [];
    if (files.some((f: any) => !checkFile(f))) return reply({ ok: false, why: "file" }, 400);
    if (!String(b.message || "").trim() && !files.length) return reply({ ok: false, why: "empty" }, 400);
    const stamp = Date.now().toString(36) + crypto.randomUUID().slice(0, 8);
    const listed = files.map((f: any, i: number) => ({ path: `submissions/${stamp}/${i + 1}-${safe(f.name)}`, name: String(f.name || "").slice(0, 200), type: String(f.type || ""), size: f.size }));
    const { data: id } = await sb.rpc("add_submission", { p_person: person, p_about: String(b.about || ""), p_kind: String(b.kind || ""), p_message: String(b.message || ""), p_files: listed });
    if (!id) return reply({ ok: false, why: "limit" }, 429);
    const uploads = [];
    for (const f of listed) {
      const { data, error } = await bucket.createSignedUploadUrl(f.path);
      if (error) return reply({ ok: false, why: "storage" }, 500);
      uploads.push(data.signedUrl);
    }
    return reply({ ok: true, id, uploads });
  }

  // NEW: one raw DNA file, kept apart from everything else under dna/<person>/, recorded as kind 'dna'.
  if (b.action === "dna") {
    const f = b.file;
    if (!f || typeof f.size !== "number" || f.size <= 0 || f.size > MAX_BYTES || !DNA_NAMES.test(String(f.name || "")) || !DNA_TYPES.test(String(f.type || "")))
      return reply({ ok: false, why: "file" }, 400);
    const path = `dna/${safe(person)}/${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}-${safe(f.name)}`;
    const listed = [{ path, name: String(f.name || "").slice(0, 200), type: String(f.type || ""), size: f.size }];
    const { data: id } = await sb.rpc("add_submission", { p_person: person, p_about: String(b.about || f.name || "").slice(0, 200), p_kind: "dna", p_message: "Raw DNA file", p_files: listed });
    if (!id) return reply({ ok: false, why: "limit" }, 429);
    const { data, error } = await bucket.createSignedUploadUrl(path);
    if (error) return reply({ ok: false, why: "storage" }, 500);
    return reply({ ok: true, id, upload: data.signedUrl });
  }

  if (b.action === "photo") {
    const f = b.file;
    if (!checkFile(f) || !/^image\//.test(f.type) || f.size > 8 * 1024 * 1024) return reply({ ok: false, why: "file" }, 400);
    const path = `profiles/${safe(person)}/${Date.now().toString(36)}-${safe(f.name)}`;
    const { data, error } = await bucket.createSignedUploadUrl(path);
    if (error) return reply({ ok: false, why: "storage" }, 500);
    await sb.rpc("set_photo", { p_person: person, p_path: path });
    return reply({ ok: true, upload: data.signedUrl });
  }

  if (b.action === "photos") {
    const { data: paths } = await sb.rpc("photo_paths");
    const names = Object.keys(paths || {});
    if (!names.length) return reply({ ok: true, photos: {} });
    const { data } = await bucket.createSignedUrls(names.map((n) => paths[n]), 3600);
    const photos: Record<string, string> = {};
    (data || []).forEach((d: any, i: number) => { if (d && d.signedUrl) photos[names[i]] = d.signedUrl; });
    return reply({ ok: true, photos });
  }

  return reply({ ok: false, why: "unknown action" }, 400);
});
