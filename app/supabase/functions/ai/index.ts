// Edge Function «ai»: oʻyindagi barcha AI agentlar shu yerda.
//   tip     — ertak qahramoni bolaning javobiga izoh beradi           (bola sessiyasi, pedagog, ota-ona)
//   chat    — gapiradigan agent: qahramon bilan suhbat                (bola sessiyasi, pedagog, ota-ona)
//   kid     — bitta bola natijalari tahlili                           (pedagog / admin)
//   group   — guruh boʻyicha umumlashtirilgan xulosa                  (pedagog / admin)
//   report  — murabbiy agenti: oʻqish jarayoni hisoboti               (pedagog / admin / ota-ona)
//   gen     — kontent agenti: bekat uchun yangi topshiriqlar          (admin)
//   station — kontent agenti: butun bekat (hikoya + aralash oʻyinlar) (admin)
//   facts   — «Oʻrganish»: mavzu boʻyicha qiziqarli maʼlumotlar        (pedagog / admin)
//   explain — «Oʻrganish»: material uchun AI izoh                     (pedagog / admin)
// Qaysi AI ishlashi secrets orqali tanlanadi (universal ulagich): _shared/llm.js ga qarang.
// Kalitlar faqat serverda saqlanadi va brauzerga hech qachon chiqmaydi.
// Maʼlumotlar foydalanuvchining oʻz JWT si bilan oʻqiladi, shuning uchun RLS qoidalari amal qiladi.
import Anthropic from "npm:@anthropic-ai/sdk@1.18.0";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import {
  chatPrompt, cleanKidText, cleanNote, evalAnswer, explainPrompt, factsPrompt, genPrompt, groupPrompt, kidPrompt, parseChat,
  parseFacts, parseStation, parseTasks, reportPrompt, stationPrompt, tipPrompt,
} from "../_shared/prompts.js";
import { notesText } from "../_shared/notes.js";
import { HER, TYPES } from "../_shared/content.js";
import { coachSummary } from "../_shared/coach.js";
import { aiConfig, chatWithFallback, LlmError } from "../_shared/llm.js";

const CFG = aiConfig((k) => Deno.env.get(k));
const ORIGINS = (Deno.env.get("ALLOWED_ORIGINS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
class HttpError extends Error {
  constructor(public status: number, public code: string, public extra: Record<string, unknown> = {}) {
    super(code);
  }
}

// Claude: ANTHROPIC_API_KEY (va ixtiyoriy ANTHROPIC_BASE_URL) muhit oʻzgaruvchisidan; birinchi soʻrovda yaratiladi
let anthropic: Anthropic | null = null;
const claude = () => (anthropic ??= new Anthropic());

type Effort = "low" | "medium" | "high";
type Msg = { role: "user" | "assistant"; content: string };
type Prompt = { system: string; user?: string; messages?: Msg[] };

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  const allow = ORIGINS.length === 0 ? "*" : ORIGINS.includes(origin) ? origin : ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

const isUuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

function cleanAssess(a: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (a && typeof a === "object") {
    for (const [k, v] of Object.entries(a as Record<string, unknown>)) {
      if (/^c[1-5]$/.test(k) && [1, 2, 3].includes(Number(v))) out[k] = Number(v);
    }
  }
  return out;
}

const mapResult = (r: Record<string, unknown>) => ({
  student: r.student_id as string,
  station: r.station_id as string,
  score: r.score as number,
  best: r.best as number,
  tries: r.tries as number,
  ts: r.ts as number[],
  hist: (r.hist as { at: number; score: number }[]) ?? [],
  at: Date.parse(String(r.updated_at ?? "")) || 0,
});

// Tanlangan AI ga bitta soʻrov. Javob — oddiy matn.
// fast — bola kutib turgan soʻrovlar (suhbat, izoh): tez modellar birinchi
async function ask(p: Prompt, effort: Effort, maxTokens: number, fast = false): Promise<string> {
  if (!CFG) throw new HttpError(500, "ai_not_configured");
  const messages: Msg[] = p.messages ?? [{ role: "user", content: p.user ?? "" }];
  if (CFG.provider !== "anthropic") return await chatWithFallback(CFG, { system: p.system, messages, maxTokens, effort }, { fast });
  const msg = await claude().beta.messages.create({
    model: CFG.model,
    max_tokens: maxTokens,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort },
    system: p.system,
    messages,
  });
  if (msg.stop_reason === "refusal") throw new HttpError(422, "refused");
  const text = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
  if (!text) throw new HttpError(502, "empty");
  return text;
}

Deno.serve(async (req) => {
  const headers = { ...cors(req), "Content-Type": "application/json" };
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });

  try {
    const auth = req.headers.get("Authorization");
    if (!auth?.startsWith("Bearer ")) throw new HttpError(401, "auth_required");
    const raw = await req.text();
    if (raw.length > 16_000) throw new HttpError(413, "too_large");
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(raw);
    } catch {
      throw new HttpError(400, "bad_json");
    }
    if (!CFG) throw new HttpError(500, "ai_not_configured");

    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!,
      { global: { headers: { Authorization: auth } }, auth: { persistSession: false, autoRefreshToken: false } },
    );

    // Rol va kunlik limit bazada tekshiriladi (ai_consume)
    const { data: quota, error: qErr } = await db.rpc("ai_consume");
    if (qErr) throw new HttpError(401, "auth_required");
    if (!quota?.ok) {
      throw quota?.error === "daily_limit"
        ? new HttpError(429, "daily_limit", { limit: quota.limit })
        : new HttpError(403, "forbidden");
    }
    const role: string = quota.role;
    const staff = role === "teacher" || role === "admin";

    switch (body.kind) {
      case "tip": {
        const stationId = String(body.station ?? "").slice(0, 40), step = Number(body.step);
        const { data: st } = await db.from("stations").select("id,title,hero,tasks").eq("id", stationId).maybeSingle();
        const t = st && Array.isArray(st.tasks) && Number.isInteger(step) ? st.tasks[step] : null;
        if (!t) throw new HttpError(400, "bad_task");
        const answer = (body.answer ?? {}) as Record<string, unknown>;
        const text = await ask(tipPrompt(st, t, answer), "low", 4000, true);
        return reply(200, { text, score: evalAnswer(t, answer).score });
      }

      case "chat": {
        const message = cleanKidText(body.message);
        if (!message) throw new HttpError(400, "empty");
        let station = null, task = null;
        if (body.station != null) {
          const { data: st } = await db.from("stations").select("id,title,hero,speech,tasks").eq("id", String(body.station).slice(0, 40)).maybeSingle();
          station = st;
          const step = Number(body.step);
          if (st && Array.isArray(st.tasks) && Number.isInteger(step) && step >= 0) task = st.tasks[step] ?? null;
        }
        // «Oʻrganish» mavzusi: matn bazadan olinadi (RLS: bolaga faqat faol mavzular koʻrinadi)
        let topic = null;
        if (!station && isUuid(body.topic)) {
          const [{ data: t }, { data: f }] = await Promise.all([
            db.from("topics").select("id,title,summary,hero").eq("id", body.topic).maybeSingle(),
            db.from("topic_items").select("data").eq("topic_id", body.topic).eq("kind", "fact").order("ord").limit(6),
          ]);
          if (t) topic = { ...t, facts: (f ?? []).map((x) => String((x.data as { text?: unknown })?.text ?? "")).filter(Boolean) };
        }
        const hero = station?.hero ?? (HER[String(body.hero) as keyof typeof HER] ? String(body.hero) : topic && HER[topic.hero as keyof typeof HER] ? topic.hero : "aziza");
        const history = (Array.isArray(body.history) ? body.history : []).slice(-8)
          .filter((m): m is { role: string; text: string } => !!m && typeof m === "object" && typeof (m as { text?: unknown }).text === "string")
          .map((m) => ({ role: m.role === "hero" ? "hero" : "kid", text: m.text }));
        // bola turgan boʻlim (bekat yoki mavzu boʻlmasa): nomi va qisqa taʼrifi brauzerdan keladi — faqat maʼlumot sifatida
        const pg = (body.page ?? null) as { title?: unknown; about?: unknown } | null;
        const page = !station && !topic && pg && typeof pg === "object" && pg.title ? { title: cleanKidText(pg.title, 80), about: cleanKidText(pg.about, 500) } : null;
        const p = chatPrompt({ hero, station, task, topic, page, history, message });
        const out = parseChat(await ask(p, "medium", 3000, true));
        // Bolaning suhbati pedagog va ota-onaga koʻrinadi (60 kun saqlanadi)
        if (quota.student) await db.rpc("chat_log_add", { hero, kid_text: message, hero_text: out.text });
        return reply(200, { ...out, hero });
      }

      case "kid": {
        if (!staff) throw new HttpError(403, "forbidden");
        if (!isUuid(body.student)) throw new HttpError(400, "bad_student");
        const { data: s } = await db.from("students").select("id,assess").eq("id", body.student).maybeSingle();
        if (!s) throw new HttpError(404, "not_found"); // RLS: begona bola koʻrinmaydi
        const [{ data: stations }, { data: res }] = await Promise.all([
          db.from("stations").select("id,title,tasks").eq("active", true).eq("map", "asosiy").order("ord"),
          db.from("results").select("student_id,station_id,score,best,tries,ts").eq("student_id", s.id),
        ]);
        const assess = body.assess ? cleanAssess(body.assess) : cleanAssess(s.assess);
        const text = await ask(kidPrompt(stations ?? [], (res ?? []).map(mapResult), assess), "medium", 8000);
        return reply(200, { text });
      }

      case "report": {
        if (!staff && role !== "parent") throw new HttpError(403, "forbidden");
        if (!isUuid(body.student)) throw new HttpError(400, "bad_student");
        const { data: s } = await db.from("students").select("id").eq("id", body.student).maybeSingle();
        if (!s) throw new HttpError(404, "not_found"); // RLS: faqat oʻz bolasi yoki farzandi
        const [{ data: stations }, { data: res }, { data: act }] = await Promise.all([
          db.from("stations").select("id,title,tasks").eq("active", true).eq("map", "asosiy").order("ord"),
          db.from("results").select("student_id,station_id,score,best,tries,ts,hist,updated_at").eq("student_id", s.id),
          db.from("activity").select("station_id,task_idx,task_type,score,ms,at").eq("student_id", s.id).order("at", { ascending: false }).limit(1000),
        ]);
        const sum = coachSummary({
          stations: stations ?? [],
          results: (res ?? []).map(mapResult),
          activity: (act ?? []).map((a) => ({ station: a.station_id, i: a.task_idx, type: a.task_type, score: Number(a.score), ms: a.ms, at: Date.parse(a.at) })),
        });
        const audience = role === "parent" || body.audience === "parent" ? "parent" : "teacher";
        const text = await ask(reportPrompt(sum, audience, stations ?? []), "medium", 8000);
        return reply(200, { text });
      }

      case "group": {
        if (!staff) throw new HttpError(403, "forbidden");
        let gq = db.from("groups").select("id,name");
        if (body.group != null) {
          if (!isUuid(body.group)) throw new HttpError(400, "bad_group");
          gq = gq.eq("id", body.group);
        }
        const { data: groups } = await gq;
        if (body.group != null && !groups?.length) throw new HttpError(404, "not_found");
        const gids = (groups ?? []).map((g) => g.id);
        const [{ data: stations }, { data: students }, { data: res }] = await Promise.all([
          db.from("stations").select("id,title,tasks").eq("active", true).eq("map", "asosiy").order("ord"),
          gids.length ? db.from("students").select("id,group_id,assess").in("group_id", gids).limit(2000) : Promise.resolve({ data: [] }),
          body.group != null
            ? db.from("results").select("student_id,station_id,score,best,tries,ts,students!inner(group_id)").eq("students.group_id", body.group).limit(20000)
            : db.from("results").select("student_id,station_id,score,best,tries,ts").limit(20000),
        ]);
        const label = body.group != null ? groups![0].name : "";
        const p = groupPrompt({ stations: stations ?? [], students: students ?? [], results: (res ?? []).map(mapResult), label });
        return reply(200, { text: await ask(p, "medium", 8000) });
      }

      case "gen": {
        if (role !== "admin") throw new HttpError(403, "forbidden");
        const type = String(body.type) in TYPES ? String(body.type) : "quiz";
        const n = Math.min(5, Math.max(1, Math.round(Number(body.n) || 3)));
        const topic = String(body.topic ?? "").trim().slice(0, 500);
        const tasks = parseTasks(await ask(genPrompt(topic, type, n), "medium", 12000), type, n);
        if (!tasks.length) throw new HttpError(502, "invalid_json");
        return reply(200, { tasks });
      }

      case "station": {
        if (role !== "admin") throw new HttpError(403, "forbidden");
        const n = Math.min(8, Math.max(2, Math.round(Number(body.n) || 5)));
        const topic = String(body.topic ?? "").trim().slice(0, 500);
        const types = (Array.isArray(body.types) ? body.types : []).map(String).filter((t) => t in TYPES);
        const station = parseStation(await ask(stationPrompt(topic, n, types.length ? types : Object.keys(TYPES)), "medium", 16000), n);
        if (!station) throw new HttpError(502, "invalid_json");
        return reply(200, { station });
      }

      case "facts": {
        if (!staff) throw new HttpError(403, "forbidden");
        if (!isUuid(body.topic)) throw new HttpError(400, "bad_topic");
        const n = Math.min(6, Math.max(1, Math.round(Number(body.n) || 4)));
        const [{ data: t }, { data: have }] = await Promise.all([
          db.from("topics").select("id,title,summary,body").eq("id", body.topic).maybeSingle(),
          db.from("topic_items").select("data").eq("topic_id", body.topic).eq("kind", "fact").limit(20),
        ]);
        if (!t) throw new HttpError(404, "not_found");
        const old = (have ?? []).map((x) => String((x.data as { text?: unknown })?.text ?? "")).filter(Boolean);
        const facts = parseFacts(await ask(factsPrompt(t, n, old), "medium", 6000), n);
        if (!facts.length) throw new HttpError(502, "invalid_json");
        return reply(200, { facts });
      }

      case "explain": {
        if (!staff) throw new HttpError(403, "forbidden");
        if (!isUuid(body.item)) throw new HttpError(400, "bad_item");
        const { data: it } = await db.from("topic_items").select("id,topic_id,kind,title,data").eq("id", body.item).maybeSingle();
        if (!it) throw new HttpError(404, "not_found");
        const { data: t } = await db.from("topics").select("id,title,summary,body").eq("id", it.topic_id).maybeSingle();
        if (!t) throw new HttpError(404, "not_found");
        const notes = it.kind === "notes" && Array.isArray((it.data as { notes?: unknown })?.notes) ? notesText((it.data as { notes: (number | null)[] }).notes) : "";
        const text = cleanNote(await ask(explainPrompt(t, it, notes), "low", 4000));
        if (!text) throw new HttpError(502, "ai_error");
        return reply(200, { text });
      }

      default:
        throw new HttpError(400, "bad_kind");
    }
  } catch (e) {
    if (e instanceof HttpError) return reply(e.status, { error: e.code, ...e.extra });
    if (e instanceof LlmError) {
      console.error("AI xatosi:", CFG?.provider, e.code, e.status, e.detail);
      const st = ({ busy: 503, ai_not_configured: 500, refused: 422, empty: 502, ai_error: 502 } as Record<string, number>)[e.code] ?? 502;
      return reply(st, { error: e.code === "empty" ? "ai_error" : e.code });
    }
    if (e instanceof Anthropic.RateLimitError || e instanceof Anthropic.OverloadedError) return reply(503, { error: "busy" });
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
      console.error("Anthropic kaliti ishlamadi:", e.status);
      return reply(500, { error: "ai_not_configured" });
    }
    if (e instanceof Anthropic.APIError) {
      console.error("Anthropic API xatosi:", e.status, e.message);
      return reply(502, { error: "ai_error" });
    }
    console.error("Kutilmagan xato:", e instanceof Error ? e.message : e);
    return reply(500, { error: "internal" });
  }
});
