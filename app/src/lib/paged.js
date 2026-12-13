// Supabase (PostgREST) bitta soʻrovga koʻpi bilan max_rows (standart 1000) qator qaytaradi va
// .limit(20000) ni jimgina 1000 ga qisqartiradi. selectAll jadvalni sahifalab toʻliq oʻqiydi.
// mk(opts) — har safar yangi soʻrov quruvchi: opts .select() ning ikkinchi argumentiga beriladi.
// Saralash barqaror va yangi qatorlar oxiriga tushadigan boʻlsin (masalan, .order('id')),
// aks holda oʻqish paytida qoʻshilgan qator sahifalarni siljitadi.
export async function selectAll(mk, { page = 1000, max = 200000, par = 4 } = {}) {
  const first = await mk({ count: 'exact' }).range(0, page - 1);
  if (first.error) return { data: null, error: first.error };
  const rows = [...(first.data || [])];
  const total = Math.min(first.count ?? rows.length, max);
  const step = rows.length; // server sahifasi soʻralgandan kichik boʻlishi mumkin
  if (!step || step >= total) return { data: rows, error: null };
  const starts = [];
  for (let f = step; f < total; f += step) starts.push(f);
  for (let i = 0; i < starts.length; i += par) {
    const res = await Promise.all(starts.slice(i, i + par).map(f => mk().range(f, Math.min(f + step, total) - 1)));
    for (const r of res) {
      if (r.error) return { data: null, error: r.error };
      rows.push(...(r.data || []));
    }
  }
  return { data: rows, error: null };
}
