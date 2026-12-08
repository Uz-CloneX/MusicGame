// Edge Function'larni oddiy Deno'da ishga tushirish: har bir funksiyaning Deno.serve chaqiruvini
// ushlab olib, bitta portda /<nom> yoʻli boʻyicha yoʻnaltiradi (Supabase edge-runtime oʻrniga).
type Handler = (req: Request) => Response | Promise<Response>;
const handlers: Record<string, Handler> = {};
let current = "";
const realServe = Deno.serve.bind(Deno);
// deno-lint-ignore no-explicit-any
(Deno as any).serve = (h: Handler) => { handlers[current] = h; return { finished: Promise.resolve() }; };

for (const name of ["ai", "tts"]) {
  current = name;
  await import(`../supabase/functions/${name}/index.ts`);
}

const port = Number(Deno.env.get("MQ_FN_PORT") ?? 54332);
realServe({ hostname: "127.0.0.1", port, onListen: () => console.log(`functions: 127.0.0.1:${port} (${Object.keys(handlers).join(", ")})`) }, (req) => {
  const name = new URL(req.url).pathname.split("/")[1] ?? "";
  const h = handlers[name];
  return h ? h(req) : new Response(JSON.stringify({ error: "not_found" }), { status: 404, headers: { "Content-Type": "application/json" } });
});
