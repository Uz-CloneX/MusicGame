// «Oʻrganish» boʻlimi: mavzular, materiallar va fayllar (Supabase Storage «learn» savati).
import { sb, cacheGet, cacheSet, NET, reachable } from './supabase.js';
import { fileInfo } from './learnfile.js';
export { KINDS, MAX_FILE, ACCEPT, fileInfo } from './learnfile.js';
export { SECTIONS, SECTION, secOf, ACTIVITIES, validHref } from '../../supabase/functions/_shared/learn-sec.js';

export const publicUrl = path => sb.storage.from('learn').getPublicUrl(path).data.publicUrl;

/** Faylni yuklaydi: <mavzu>/<uuid>.<kengaytma>. Qaytaradi: maʼlumot (topic_items.data uchun). */
export async function uploadFile(topicId, file) {
  const f = fileInfo(file.name, file.type, file.size);
  if (f.error) throw new Error(f.error);
  const path = `${topicId}/${crypto.randomUUID()}.${f.ext}`;
  // ArrayBuffer: soʻrov tanasi xom fayl boʻladi (FormData emas)
  const { error } = await sb.storage.from('learn').upload(path, await file.arrayBuffer(), { contentType: f.mime, upsert: false, cacheControl: '31536000' });
  if (error) throw error;
  return { kind: f.kind, data: { path, mime: f.mime, size: file.size, name: String(file.name).slice(0, 120) } };
}
export async function removeFiles(paths) {
  const p = paths.filter(Boolean);
  if (p.length) await sb.storage.from('learn').remove(p);
}

const TOPIC_COLS = 'id, section, title, summary, hero, icon, color, ord, active';
/** Internet yoʻq deb belgilangan boʻlsa — tez (3 s) qayta tekshiradi; hali ham yoʻq boʻlsa serverni kutmaymiz */
async function stillOffline() {
  if (!NET.offline) return false;
  NET.offline = !(await reachable(3000));
  return NET.offline;
}
const offlineErr = () => Object.assign(new Error('offline'), { status: 0 });
/** Mavzular roʻyxati. all — pedagog uchun yashirinlari ham. */
export async function loadTopics({ all = false } = {}) {
  if (await stillOffline()) { const c = cacheGet(all ? 'topics-all' : 'topics'); if (c) return c; throw offlineErr(); }
  let q = sb.from('topics').select(TOPIC_COLS + (all ? ', body, created_by, updated_at' : '')).order('ord').order('created_at');
  if (!all) q = q.eq('active', true);
  const { data, error } = await q;
  const key = all ? 'topics-all' : 'topics';
  if (error) { const c = cacheGet(key); if (c) return c; throw error; }
  cacheSet(key, data || []);
  return data || [];
}
/** Bitta mavzu va uning materiallari (internet boʻlmasa — keshdan) */
export async function loadTopic(id) {
  if (await stillOffline()) { const c = cacheGet('topic:' + id); if (c) return c; throw offlineErr(); }
  const [t, it] = await Promise.all([
    sb.from('topics').select(TOPIC_COLS + ', body').eq('id', id).maybeSingle(),
    sb.from('topic_items').select('id, kind, title, data, ai_note, ord').eq('topic_id', id).order('ord').order('created_at')
  ]);
  const key = 'topic:' + id;
  if (t.error || it.error) { const c = cacheGet(key); if (c) return c; throw t.error || it.error; }
  if (!t.data) return null;
  const v = { ...t.data, items: it.data || [] };
  cacheSet(key, v);
  return v;
}
