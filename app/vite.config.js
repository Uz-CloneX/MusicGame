import { defineConfig, loadEnv } from 'vite';
import { resolve } from 'node:path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  let sb = '';
  try { sb = new URL(env.VITE_SUPABASE_URL).origin; } catch { /* sozlanmagan */ }
  const wss = sb.replace(/^https:/, 'wss:');

  // Content-Security-Policy faqat build uchun (dev rejimidagi HMR ga xalal bermasligi uchun)
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    `connect-src 'self' ${sb} ${wss}`.trim(),
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'"
  ].join('; ');

  return {
    // GitHub Pages: https://<user>.github.io/<repo>/ uchun BASE_PATH=/<repo>/ (workflow avtomatik qoʻyadi)
    base: env.BASE_PATH || '/',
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
    }]
  };
});
