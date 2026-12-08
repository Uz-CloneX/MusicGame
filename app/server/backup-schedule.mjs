// Har kuni avtomatik zaxira nusxa: Windows «Vazifalar rejalashtiruvchisi»ga vazifa qoʻshadi (administrator huquqi kerak emas).
// Ishlatish: npm run server:backup-schedule [-- 18:00]     boshqa vaqt: qayta ishga tushiring; oʻchirish: -- off
// Kompyuter oʻsha paytda oʻchiq boʻlsa, nusxa keyingi safar yoqilganda olinadi. Oyna ochilmaydi (wscript orqali).
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { HOME, APP, LOGS, BACKUPS } from './lib.mjs';

const TASK = 'Musiqiy kvest - zaxira nusxa';
const at = (process.argv[2] || '18:00').trim();
const ps = cmd => execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const q = v => `'${String(v).replace(/'/g, "''")}'`; // PowerShell satri

if (at === 'off') {
  try { ps(`Unregister-ScheduledTask -TaskName ${q(TASK)} -Confirm:$false -ErrorAction Stop`); console.log('Kunlik zaxira nusxa oʻchirildi.'); }
  catch { console.log('Bunday vazifa yoʻq.'); }
  process.exit(0);
}
if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(at)) { console.error('Vaqtni SS:DD koʻrinishida yozing, masalan: npm run server:backup-schedule -- 18:00'); process.exit(1); }

// wscript node'ni oynasiz ishga tushiradi. Fayl UTF-16 (BOM bilan): yoʻllarda har qanday harf boʻlishi mumkin.
const vbs = join(HOME, 'backup-task.vbs');
const lit = v => `"${String(v).replace(/"/g, '""')}"`; // VBScript satri
writeFileSync(vbs, '﻿' + [
  "' Musiqiy kvest: kunlik zaxira nusxa. Uni server/backup-schedule.mjs yaratgan.",
  'Set sh = CreateObject("WScript.Shell")',
  `sh.CurrentDirectory = ${lit(APP)}`,
  `sh.Run ${lit(`"${process.execPath}" "${join(APP, 'server', 'backup.mjs')}"`)}, 0, True`
].join('\r\n') + '\r\n', 'utf16le');

try {
  ps([
    `$a = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument ${q(`"${vbs}"`)}`,
    `$t = New-ScheduledTaskTrigger -Daily -At ${q(at)}`,
    '$s = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 15)',
    `Register-ScheduledTask -TaskName ${q(TASK)} -Action $a -Trigger $t -Settings $s -Description ${q(`Musiqiy kvest bazasining kunlik zaxira nusxasi (${BACKUPS})`)} -Force | Out-Null`
  ].join('; '));
} catch (e) { console.error('Vazifa qoʻshilmadi:', String(e.stderr || e.message).trim()); process.exit(1); }
console.log(`Tayyor: har kuni soat ${at} da zaxira nusxa olinadi (vazifa: «${TASK}»). Natijalar: ${join(LOGS, 'backup.log')}`);
