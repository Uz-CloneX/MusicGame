// Edge Function «tts»: qahramon gapini oʻzbekcha ovozga aylantiradi (Gemini TTS) va umumiy keshga qoʻyadi.
//   · ovoz: qahramon → Gemini ovozi (_shared/voicekey.js); fayl nomi — ovoz + matn kaliti;
//   · kesh: Storage «tts» ombori (ochiq). Brauzer avval ilova ovoz paketini, keyin keshni tekshiradi,
//     topilmasa shu funksiyani chaqiradi — natija MP3 qaytadi va keshga yoziladi;
//   · limit: tts_consume() (AI suhbat limitidan alohida).
// Sozlash: AI_PROVIDER=gemini va AI_API_KEY (ai funksiyasi bilan umumiy) yoki alohida GEMINI_TTS_KEY.
// TTS_PROVIDER=off — oʻchirish.
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { Mp3Encoder } from "npm:@breezystack/lamejs@1.2.7";
import { TTS_MODEL, voiceOf, voiceKey, voiceText } from "../_shared/voicekey.js";
import { liveTts } from "../_shared/livetts.js";
import { HER } from "../_shared/content.js";

const KEY = Deno.env.get("GEMINI_TTS_KEY") ?? (Deno.env.get("AI_PROVIDER") === "gemini" ? Deno.env.get("AI_API_KEY") : undefined);
const ENABLED = !!KEY && Deno.env.get("TTS_PROVIDER") !== "off";

const ORIGINS = (Deno.env.get("ALLOWED_ORIGINS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ORIGINS.length === 0 ? "*" : ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

async function gemini(text: string, voice: string): Promise<{ pcm: Int16Array; sr: number }> {
  for (let k = 0; k < 3; k++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${TTS_MODEL}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": KEY!, "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text }] }],
        generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
      }),
    });
    if (r.status === 503 || r.status >= 500) { await new Promise((res) => setTimeout(res, 1500 * (k + 1))); continue; }
    if (r.status === 429) throw Object.assign(new Error("busy"), { code: "busy" });
    if (!r.ok) throw new Error(`gemini ${r.status}`);
    const j = await r.json();
    const part = j.candidates?.[0]?.content?.parts?.find((p: { inlineData?: unknown }) => p.inlineData);
    if (!part) continue;
    const sr = Number(/rate=(\d+)/.exec(part.inlineData.mimeType)?.[1] ?? 24000);
    const bin = Uint8Array.from(atob(part.inlineData.data), (c) => c.charCodeAt(0));
    return { pcm: new Int16Array(bin.buffer, 0, bin.length >> 1), sr };
  }
  throw Object.assign(new Error("busy"), { code: "busy" });
}

function mp3(pcm: Int16Array, sr: number): Uint8Array {
  const thr = 300, pad = Math.round(sr * 0.08);
  let a = 0, b = pcm.length - 1;
  while (a < b && Math.abs(pcm[a]) < thr) a++;
  while (b > a && Math.abs(pcm[b]) < thr) b--;
  const s = pcm.subarray(Math.max(0, a - pad), Math.min(pcm.length, b + pad));
  const enc = new Mp3Encoder(1, sr, 40), parts: Uint8Array[] = [];
  for (let i = 0; i < s.length; i += 1152) { const d = enc.encodeBuffer(s.subarray(i, i + 1152)); if (d.length) parts.push(new Uint8Array(d)); }
  const e = enc.flush(); if (e.length) parts.push(new Uint8Array(e));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

Deno.serve(async (req) => {
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });
  if (!ENABLED) return json(501, { error: "tts_not_configured" });

  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return json(401, { error: "auth_required" });
  let body: { text?: unknown; hero?: unknown; cache?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "bad_json" });
  }
  const text = voiceText(body.text);
  if (!text) return json(400, { error: "empty" });
  if (text.length > 600) return json(413, { error: "too_long" });
  const hero = HER[String(body.hero ?? "") as keyof typeof HER] ? String(body.hero) : "aziza";
  const voice = voiceOf(hero), key = voiceKey(voice, text), path = `${key}.mp3`;
  const url = Deno.env.get("SUPABASE_URL")!;
  const head = { ...cors(req), "Content-Type": "audio/mpeg", "Cache-Control": body.cache === false ? "no-store" : "public, max-age=604800" };

  // kesh: boshqa bola allaqachon eshitgan boʻlsa — limit sarflanmaydi
  // cache: false — AI suhbat javobi: bolaning suhbatiga oid gap ochiq omborga yozilmaydi
  const cache = body.cache !== false;
  const hit = !cache ? null : await fetch(`${url}/storage/v1/object/public/tts/${path}`).catch(() => null);
  if (hit?.ok) return new Response(await hit.arrayBuffer(), { headers: head });

  const db = createClient(url, Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!, {
    global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: quota, error } = await db.rpc("tts_consume");
  if (error) return json(401, { error: "auth_required" });
  if (!quota?.ok) return json(quota?.error === "daily_limit" ? 429 : 403, { error: quota?.error ?? "forbidden" });

  try {
    // avval Live ovoz modeli (bepul limiti katta), ishlamasa — oddiy TTS
    const { pcm, sr } = await liveTts({ key: KEY!, text, voice, hero, timeoutMs: 45000 }).catch((e) => {
      console.error("Live TTS:", e instanceof Error ? e.message : e);
      return gemini(text, voice);
    });
    const audio = mp3(pcm, sr);
    // umumiy keshga yozish (service role); xato boʻlsa ham ovoz qaytariladi
    const svc = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (svc && cache) {
      const admin = createClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } });
      const { error: upErr } = await admin.storage.from("tts").upload(path, audio, { contentType: "audio/mpeg", upsert: true, cacheControl: "604800" });
      if (upErr) console.error("TTS kesh:", upErr.message);
    }
    return new Response(audio, { headers: head });
  } catch (e) {
    const code = (e as { code?: string }).code === "busy" ? "busy" : "tts_error";
    console.error("TTS xatosi:", e instanceof Error ? e.message : e);
    return json(code === "busy" ? 503 : 502, { error: code });
  }
});
