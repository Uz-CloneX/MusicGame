// «Oʻrganish»: material turlari va yuklanadigan fayllarni tekshirish (brauzersiz ham ishlaydi — testlar uchun).
export const KINDS = { image: 'Rasm', audio: 'Audio', video: 'Video', pdf: 'PDF hujjat', notes: 'Nota', fact: 'Qiziqarli maʼlumot', link: 'Mashq (oʻyinga havola)' };
export const MAX_FILE = 20 * 1024 * 1024;
// kengaytma → [tur, MIME]. SVG va HTML ataylab yoʻq (ichida skript boʻlishi mumkin).
// Roʻyxat server/gateway.mjs (LEARN_TYPES) va migratsiyadagi savat sozlamasi bilan mos boʻlishi kerak.
const EXT = {
  png: ['image', 'image/png'], jpg: ['image', 'image/jpeg'], jpeg: ['image', 'image/jpeg'], webp: ['image', 'image/webp'], gif: ['image', 'image/gif'],
  pdf: ['pdf', 'application/pdf'],
  mp3: ['audio', 'audio/mpeg'], ogg: ['audio', 'audio/ogg'], wav: ['audio', 'audio/wav'], m4a: ['audio', 'audio/mp4'],
  mp4: ['video', 'video/mp4'], webm: ['video', 'video/webm']
};
export const ACCEPT = Object.keys(EXT).map(e => '.' + e).join(',');

/** Fayl turini aniqlaydi: { kind, ext, mime } yoki { error } */
export function fileInfo(name, type = '', size = 0) {
  const n = String(name || '').toLowerCase();
  let ext = n.includes('.') ? n.split('.').pop() : '';
  if (ext === 'jpeg') ext = 'jpg';
  const e = EXT[ext];
  if (!e) return { error: 'Bu turdagi fayl qabul qilinmaydi. Mumkin: rasm (PNG, JPG, WEBP, GIF), PDF, audio (MP3, OGG, WAV, M4A), video (MP4, WEBM).' };
  if (size > MAX_FILE) return { error: `Fayl juda katta (${(size / 1048576).toFixed(1)} MB). Koʻpi bilan 20 MB.` };
  if (!size) return { error: 'Fayl boʻsh.' };
  // .webm ham audio, ham video boʻlishi mumkin
  if (ext === 'webm' && String(type).startsWith('audio/')) return { kind: 'audio', ext: 'weba', mime: 'audio/webm' };
  return { kind: e[0], ext, mime: e[1] };
}
