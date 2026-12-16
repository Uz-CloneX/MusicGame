import { defineConfig, loadEnv } from 'vite';
import { resolve } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Hosting (Vercel) oʻzgaruvchisi .env.production dan ustun turadi. U URL boʻlmasa (masalan, kalit
  // adashib yozilgan) — fayldagi qiymatni olamiz va build logida ogohlantiramiz.
  const isUrl = v => /^https?:\/\/[^/]+/.test(v || '') || v === 'same-origin';
  const define = {};
  if (!isUrl(env.VITE_SUPABASE_URL)) {
    const file = resolve(import.meta.dirname, `.env.${mode}`);
    const fromFile = existsSync(file) && (readFileSync(file, 'utf8').match(/^VITE_SUPABASE_URL=(.*)$/m)?.[1] || '').trim();
    if (fromFile && isUrl(fromFile)) {
      if (env.VITE_SUPABASE_URL) console.warn(`[mq] VITE_SUPABASE_URL is not a URL (check hosting env vars); using .env.${mode} value.`);
      env.VITE_SUPABASE_URL = fromFile;
      define['import.meta.env.VITE_SUPABASE_URL'] = JSON.stringify(fromFile);
    }
  }
  let sb = '';
  try { sb = new URL(env.VITE_SUPABASE_URL).origin; } catch { /* sozlanmagan */ }
  const wss = sb.replace(/^https:/, 'wss:');

  // Content-Security-Policy faqat build uchun (dev rejimidagi HMR ga xalal bermasligi uchun)
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    // Supabase Storage: «Oʻrganish» boʻlimidagi rasm, audio va video fayllar
    `img-src 'self' data: blob: ${sb}`.trim(),
    `media-src 'self' blob: ${sb}`.trim(),
    `connect-src 'self' ${sb} ${wss}`.trim(),
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'"
  ].join('; ');

  return {
    // GitHub Pages: https://<user>.github.io/<repo>/ uchun BASE_PATH=/<repo>/ (workflow avtomatik qoʻyadi)
    base: env.BASE_PATH || '/',
    define,
    build: {
      target: 'es2022',
      rolldownOptions: {
        input: {
          main: resolve(import.meta.dirname, 'index.html'),
          admin: resolve(import.meta.dirname, 'admin.html'),
          parent: resolve(import.meta.dirname, 'ota-ona.html'),
          administrator: resolve(import.meta.dirname, 'administrator.html')
        }
      }
    },
    plugins: [{
      name: 'mq-csp',
      apply: 'build',
      transformIndexHtml: html => html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">`)
    }, {
      // Service worker: build natijasidagi barcha fayllar oldindan keshga olinadi (src/sw.js)
      name: 'mq-sw',
      apply: 'build',
      enforce: 'post',
      generateBundle(_, bundle) {
        const base = env.BASE_PATH || '/';
        const files = Object.keys(bundle).filter(f => !f.endsWith('.map')).sort();
        const precache = [...new Set([base, ...files.map(f => base + f), base + 'favicon.svg'])];
        const version = createHash('sha256').update(files.join('|') + Object.values(bundle).map(b => b.code || (typeof b.source === 'string' ? b.source : b.source?.length || '')).join('')).digest('hex').slice(0, 12);
        const src = readFileSync(resolve(import.meta.dirname, 'src/sw.js'), 'utf8');
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: `const VERSION = ${JSON.stringify(version)};\nconst BASE = ${JSON.stringify(base)};\nconst PRECACHE = ${JSON.stringify(precache)};\n${src}` });
      }
    }]
  };
});
