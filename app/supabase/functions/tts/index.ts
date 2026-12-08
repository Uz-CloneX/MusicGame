// Edge Function «tts»: matnni ovozga aylantirish uchun ulanish nuqtasi.
// Hozircha hech qanday ovoz provayderi ulanmagan: funksiya 501 qaytaradi va brauzer
// boshqa manbaga (claude.ai ichida Claude ovozi yoki brauzerning oʻz ovozi) oʻtadi.
//
// Yangi ovoz AI (masalan, oʻzbek tilini biladigan TTS xizmati) qoʻshish:
//   1) PROVIDERS ga yangi funksiya yozing: (text, voice) => Promise<Response bilan qaytadigan audio>
//   2) supabase secrets set TTS_PROVIDER=<nomi> va provayder kaliti
//   3) Brauzerda .env ga VITE_VOICE_PROVIDERS=remote,claude,browser yozing
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

type Synth = (text: string, voice: string) => Promise<{ body: ArrayBuffer; type: string }>;

// Qahramon → ovoz turi (provayder oʻz ovoz nomlariga moslaydi)
const VOICES: Record<string, string> = {
  aziza: "girl", zumrad: "girl", dehqon: "old_man", bobo: "old_man", chol: "old_man", usta: "man",
};

const PROVIDERS: Record<string, Synth> = {
  // misol:
  // myvoice: async (text, voice) => {
  //   const r = await fetch("https://api.example.com/tts", {
  //     method: "POST",
  //     headers: { Authorization: `Bearer ${Deno.env.get("MYVOICE_API_KEY")}`, "Content-Type": "application/json" },
  //     body: JSON.stringify({ text, voice, language: "uz" }),
  //   });
  //   if (!r.ok) throw new Error(`tts ${r.status}`);
  //   return { body: await r.arrayBuffer(), type: r.headers.get("Content-Type") ?? "audio/mpeg" };
  // },
};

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

Deno.serve(async (req) => {
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  const synth = PROVIDERS[Deno.env.get("TTS_PROVIDER") ?? ""];
  if (!synth) return json(501, { error: "tts_not_configured" });

  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return json(401, { error: "auth_required" });
  let body: { text?: unknown; hero?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "bad_json" });
  }
  const text = String(body.text ?? "").trim().slice(0, 1200);
  if (!text) return json(400, { error: "empty" });

  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!,
    { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data: quota, error } = await db.rpc("ai_consume"); // AI bilan umumiy kunlik limit
  if (error) return json(401, { error: "auth_required" });
  if (!quota?.ok) return json(quota?.error === "daily_limit" ? 429 : 403, { error: quota?.error ?? "forbidden" });

  try {
    const audio = await synth(text, VOICES[String(body.hero ?? "")] ?? "girl");
    return new Response(audio.body, { headers: { ...cors(req), "Content-Type": audio.type, "Cache-Control": "private, max-age=86400" } });
  } catch (e) {
    console.error("TTS xatosi:", e instanceof Error ? e.message : e);
    return json(502, { error: "tts_error" });
  }
});
