// Saytni shu server uchun qayta yigʻadi (dist-local/). Server ishlab tursa ham boʻladi: soʻng sahifani yangilang.
// Ishlatish: npm run server:build
import { secrets, buildSite } from './lib.mjs';

buildSite(secrets());
