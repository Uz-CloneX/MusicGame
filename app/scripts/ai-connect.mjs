// AI kalitini tekshirish va Supabase'ga ulash. Kalit ekranga HECH QACHON chiqarilmaydi.
//   npm run ai:check     — deploy/supabase/ai.env dagi kalitni tekshiradi, modellar roʻyxatini oladi,
//                          AI_MODEL boʻsh boʻlsa mosini tanlab faylga yozadi, oʻzbekcha sinov savollari beradi
//   npm run ai:connect   — tekshiruvdan oʻtgach secrets'ni Supabase'ga yozadi va «ai» funksiyasini qayta joylaydi
// Fayl: deploy/supabase/ai.env (gitignore'da). Namuna: deploy/supabase/ai.env.example
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { aiConfig, openaiChat, PRESETS } from '../supabase/functions/_shared/llm.js';
import { chatPrompt, parseChat, genPrompt, parseTasks } from '../supabase/functions/_shared/prompts.js';

const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = resolve(APP, 'deploy/supabase/ai.env');
const connect = process.argv.includes('--connect');

if (!existsSync(FILE)) { console.error(`Fayl yoʻq: ${FILE}\nNamunadan nusxa oling: deploy/supabase/ai.env.example`); process.exit(1); }
const raw = readFileSync(FILE, 'utf8');
const env = Object.fromEntries(raw.split(/\r?\n/).map(l => l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/)).filter(Boolean).map(m => [m[1], m[2].replace(/^["']|["']$/g, '')]));
const provider = (env.AI_PROVIDER || '').toLowerCase();
const key = env.AI_API_KEY || '';
if (!PRESETS[provider] || provider === 'ollama') { console.error('AI_PROVIDER: gemini, groq, openrouter yoki openai boʻlishi kerak.'); process.exit(1); }
if (!key) { console.error('AI_API_KEY boʻsh. Kalitni ai.env fayliga qoʻying va saqlang (Ctrl+S).'); process.exit(1); }
if (/\s/.test(key) || key.length < 20) { console.error('AI_API_KEY notoʻgʻri koʻrinadi (boʻshliq bor yoki juda qisqa). Kalitni toʻliq nusxalang.'); process.exit(1); }
console.log(`Provayder: ${provider}; kalit: ${key.length} belgi (oʻzi koʻrsatilmaydi)`);

const base = (env.AI_BASE_URL || PRESETS[provider]).replace(/\/+$/, '');
const r = await fetch(`${base}/models`, { headers: { Authorization: `Bearer ${key}` } });
if (r.status === 401 || r.status === 403 || r.status === 400) { console.error(`Kalit qabul qilinmadi (HTTP ${r.status}). Kalitni qayta nusxalang yoki yangisini yarating.`); process.exit(1); }
if (!r.ok) { console.error(`Modellar roʻyxatini olib boʻlmadi: HTTP ${r.status}`); process.exit(1); }
const models = ((await r.json()).data || []).map(m => String(m.id).replace(/^models\//, ''));

// Mos modelni tanlash: tez va bepul tarifdagi umumiy matn modeli (preview/eksperimental/maxsus emas)
const skip = /(preview|exp|tts|image|audio|live|embed|vision|guard|whisper|native|thinking|learnlm|gemma|aqa|imagen|veo|lyria|robotics|computer|compound|search|-lite)/i;
const ver = id => (id.match(/(\d+(?:\.\d+)?)/) || [0, 0])[1] * 1;
const pick = () => {
  const ok = models.filter(m => !skip.test(m));
  if (provider === 'gemini') return ok.filter(m => /^gemini-\d.*flash$/.test(m)).sort((a, b) => ver(b) - ver(a))[0];
  if (provider === 'groq') return ok.filter(m => /llama|gpt-oss|qwen|kimi/i.test(m)).sort((a, b) => (/70b|120b|kimi/i.test(b) ? 1 : 0) - (/70b|120b|kimi/i.test(a) ? 1 : 0))[0];
  return ok[0];
};
let model = env.AI_MODEL || '';
if (model && !models.includes(model)) { console.error(`AI_MODEL=${model} bu kalit uchun mavjud emas. Faylda AI_MODEL ni boʻsh qoldiring — men tanlayman.`); process.exit(1); }
if (!model) {
  model = pick();
  if (!model) { console.error('Mos model topilmadi. Mavjudlari: ' + models.slice(0, 30).join(', ')); process.exit(1); }
  const next = /^\s*AI_MODEL\s*=/m.test(raw) ? raw.replace(/^\s*AI_MODEL\s*=.*$/m, `AI_MODEL=${model}`) : raw.replace(/\s*$/, `\nAI_MODEL=${model}\n`);
  writeFileSync(FILE, next);
  console.log(`Model tanlandi va faylga yozildi: ${model}`);
} else console.log(`Model: ${model}`);

const cfg = aiConfig(k => ({ ...env, AI_MODEL: model })[k]);
// ai/index.ts dagi ask() bilan bir xil: messages yoʻq boʻlsa user matnidan tuziladi
const req = (p, maxTokens) => ({ system: p.system, messages: p.messages ?? [{ role: 'user', content: p.user ?? '' }], maxTokens });
const t0 = Date.now();
const chat = parseChat(await openaiChat(cfg, req(chatPrompt({ hero: 'aziza', message: 'Dutor qanday cholgʻu?' }), 3000)));
const t1 = Date.now();
console.log(`\nSinov 1 — suhbat (${((t1 - t0) / 1000).toFixed(1)} s):\n  Bola: Dutor qanday cholgʻu?\n  Aziza: ${chat.text}`);
const tasks = parseTasks(await openaiChat(cfg, req(genPrompt('milliy cholgʻular', 'quiz', 2), 12000)), 'quiz', 2);
console.log(`\nSinov 2 — topshiriq yaratish (${((Date.now() - t1) / 1000).toFixed(1)} s): ${tasks.length} ta topshiriq`);
tasks.forEach((t, i) => console.log(`  ${i + 1}. ${t.q} — ${(t.opts || []).join(' / ')}`));
if (!chat.text || !tasks.length) { console.error('\nAI javobi yaroqsiz — ulanmadi.'); process.exit(1); }

if (!connect) { console.log('\nTekshiruv oʻtdi. Ulash uchun: npm run ai:connect'); process.exit(0); }
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const run = args => execFileSync(npx, ['--yes', 'supabase', ...args], { cwd: APP, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', shell: process.platform === 'win32' });
const tmp = resolve(APP, 'deploy/supabase/.ai-secrets.env');
writeFileSync(tmp, `AI_PROVIDER=${provider}\nAI_API_KEY=${key}\nAI_MODEL=${model}\n${env.AI_BASE_URL ? `AI_BASE_URL=${env.AI_BASE_URL}\n` : ''}`);
try {
  run(['secrets', 'set', '--env-file', 'deploy/supabase/.ai-secrets.env', '--yes']); // nisbiy yoʻl: «Rahmon aka» dagi boʻshliq shell'da boʻlinmasin
  console.log('\nSupabase secrets yozildi (AI_PROVIDER, AI_API_KEY, AI_MODEL).');
} finally { try { writeFileSync(tmp, ''); rmSync(tmp, { force: true }); } catch { /* */ } }
run(['functions', 'deploy', 'ai', '--yes']);
console.log('«ai» funksiyasi qayta joylandi. Tayyor.');
