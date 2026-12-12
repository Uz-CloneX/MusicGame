// Universal AI ulagichi. Qaysi AI ishlatilishi Supabase secrets orqali tanlanadi (kod oʻzgarmaydi):
//
//   AI_PROVIDER=anthropic   — Claude (rasmiy SDK, ai/index.ts ichida). Kalit: ANTHROPIC_API_KEY
//   AI_PROVIDER=gemini      — Google Gemini (bepul tarifi bor).        Kalit: AI_API_KEY, model: AI_MODEL
//   AI_PROVIDER=groq        — Groq (ochiq modellar, bepul limit).       Kalit: AI_API_KEY, model: AI_MODEL
//   AI_PROVIDER=openrouter  — OpenRouter (":free" modellar).            Kalit: AI_API_KEY, model: AI_MODEL
//   AI_PROVIDER=ollama      — oʻz kompyuterdagi Ollama (kalitsiz).      Model: AI_MODEL
//   AI_PROVIDER=openai      — istalgan OpenAI-mos API.                  AI_BASE_URL, AI_API_KEY, AI_MODEL
//
// AI_PROVIDER berilmasa: ANTHROPIC_API_KEY boʻlsa — anthropic, AI_API_KEY boʻlsa — openai.
// Model nomlari tez-tez yangilanadi, shuning uchun AI_MODEL ni provayder saytidagi joriy roʻyxatdan oling.
// Sof JS (Deno va Node): testlar soxta fetch bilan tekshiradi.

export const PRESETS = {
  gemini: 'https://generativelanguage.googleapis.com/v1beta/openai',
  groq: 'https://api.groq.com/openai/v1',
  openrouter: 'https://openrouter.ai/api/v1',
  ollama: 'http://127.0.0.1:11434/v1',
  openai: 'https://api.openai.com/v1'
};

export class LlmError extends Error {
  /** @param {'busy' | 'ai_not_configured' | 'ai_error' | 'refused' | 'empty'} code */
  constructor(code, status = 0, detail = '') { super(code); this.code = code; this.status = status; this.detail = detail; }
}

/**
 * @param {(name: string) => string | undefined} env
 * @returns {{ provider: string, model: string, baseUrl?: string, apiKey?: string } | null}
 */
export function aiConfig(env) {
  const g = k => (env(k) || '').trim();
  let provider = g('AI_PROVIDER').toLowerCase();
  if (!provider) provider = g('ANTHROPIC_API_KEY') ? 'anthropic' : g('AI_API_KEY') ? 'openai' : '';
  if (!provider) return null;
  if (provider === 'anthropic' || provider === 'claude') {
    return g('ANTHROPIC_API_KEY') ? { provider: 'anthropic', model: g('AI_MODEL') || g('ANTHROPIC_MODEL') || 'claude-opus-5-5' } : null;
  }
  const baseUrl = (g('AI_BASE_URL') || PRESETS[provider] || '').replace(/\/+$/, '');
  const apiKey = g('AI_API_KEY'), model = g('AI_MODEL');
  if (!baseUrl || !model || (!apiKey && provider !== 'ollama')) return null;
  return { provider, baseUrl, apiKey, model };
}

/**
 * OpenAI-mos /chat/completions.
 * @param {{ provider: string, model: string, baseUrl?: string, apiKey?: string }} cfg
 * @param {{ system?: string, messages: { role: string, content: string }[], maxTokens?: number }} req
 * @param {typeof fetch} [fetchFn]
 * @returns {Promise<string>}
 */
export async function openaiChat(cfg, { system, messages, maxTokens = 2000 }, fetchFn = globalThis.fetch) {
  const headers = { 'Content-Type': 'application/json' };
  if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;
  if (cfg.provider === 'openrouter') { headers['X-Title'] = 'Musiqiy ertaklar olamiga sayohat'; }
  let r;
  try {
    r = await fetchFn(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: cfg.model,
        max_tokens: maxTokens,
        messages: [...(system ? [{ role: 'system', content: system }] : []), ...messages]
      })
    });
  } catch (e) {
    throw new LlmError('busy', 0, e instanceof Error ? e.message : String(e));
  }
  if (!r.ok) {
    const detail = (await r.text().catch(() => '')).slice(0, 300);
    if (r.status === 429 || r.status >= 500) throw new LlmError('busy', r.status, detail);
    if (r.status === 401 || r.status === 403) throw new LlmError('ai_not_configured', r.status, detail);
    throw new LlmError('ai_error', r.status, detail);
  }
  const data = await r.json().catch(() => null);
  const ch = data?.choices?.[0];
  if (ch?.finish_reason === 'content_filter') throw new LlmError('refused', 200);
  const c = ch?.message?.content;
  const text = (Array.isArray(c) ? c.map(p => p?.text || '').join('') : String(c ?? '')).trim();
  if (!text) throw new LlmError('empty', 200);
  return text;
}
