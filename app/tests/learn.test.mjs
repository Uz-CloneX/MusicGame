// «Oʻrganish» boʻlimi: nota matni, fayl turlari, AI promptlari
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNotes, notesText, validSong, songEvents, STEPS } from '../supabase/functions/_shared/notes.js';
import { fileInfo, MAX_FILE, ACCEPT } from '../src/lib/learnfile.js';
import { factsPrompt, parseFacts, explainPrompt, cleanNote, chatPrompt } from '../supabase/functions/_shared/prompts.js';

test('parseNotes: nomlar, choʻzish, pauza va takt chizigʻi', () => {
  const { notes, bad } = parseNotes('Do Re Mi - | Fa Sol Lya Si | Do2 - p p');
  assert.deepEqual(bad, []);
  assert.equal(notes.length, STEPS);
  assert.deepEqual(notes.slice(0, 12), [0, 1, 2, -1, 3, 4, 5, 6, 7, -1, null, null]);
  assert.ok(notes.slice(12).every(d => d === null));
  assert.ok(validSong(notes));
  assert.deepEqual(songEvents(notes).slice(0, 3), [[0, 0, 1], [1, 1, 1], [2, 2, 2]]);
});

test('parseNotes: katta-kichik harf, Lya/La, Do², notoʻgʻri belgilar', () => {
  const { notes, bad } = parseNotes('do LA lya do² xyz');
  assert.deepEqual(notes.slice(0, 4), [0, 5, 5, 7]);
  assert.deepEqual(bad, ['xyz']);
});

test('parseNotes: takt boshida yoki pauzadan keyin «-» qabul qilinmaydi', () => {
  const a = parseNotes('Do Re Mi Fa - Sol');
  assert.equal(a.notes[4], 4); // «-» 5-qadamda (takt boshi) — tashlab ketildi
  assert.deepEqual(a.bad, ['-']);
  const b = parseNotes('p -');
  assert.deepEqual(b.bad, ['-']);
  assert.ok(validSong(a.notes) && validSong(b.notes));
});

test('parseNotes: 16 qadamdan ortigʻi tashlanadi', () => {
  const { notes, bad } = parseNotes(Array(20).fill('Mi').join(' '));
  assert.equal(notes.length, 16);
  assert.equal(bad.length, 4);
});

test('notesText ↔ parseNotes: aylanma', () => {
  const src = [4, 4, 4, -1, 4, 4, 4, -1, 4, 6, 2, 3, 4, -1, null, null];
  const t = notesText(src);
  assert.match(t, /^Sol Sol Sol - \| /);
  assert.deepEqual(parseNotes(t).notes, src);
  assert.equal(notesText(null), '');
});

test('fileInfo: ruxsat etilgan turlar', () => {
  assert.deepEqual(fileInfo('Dutor.JPEG', 'image/jpeg', 1000), { kind: 'image', ext: 'jpg', mime: 'image/jpeg' });
  assert.deepEqual(fileInfo('alla.mp3', '', 5000), { kind: 'audio', ext: 'mp3', mime: 'audio/mpeg' });
  assert.deepEqual(fileInfo('dars.pdf', 'application/pdf', 5000), { kind: 'pdf', ext: 'pdf', mime: 'application/pdf' });
  assert.deepEqual(fileInfo('rolik.webm', 'video/webm', 5000), { kind: 'video', ext: 'webm', mime: 'video/webm' });
  assert.deepEqual(fileInfo('ovoz.webm', 'audio/webm', 5000), { kind: 'audio', ext: 'weba', mime: 'audio/webm' });
  assert.match(ACCEPT, /\.png/);
  assert.doesNotMatch(ACCEPT, /svg|html/);
});

test('fileInfo: xavfli, katta va boʻsh fayllar rad etiladi', () => {
  assert.ok(fileInfo('rasm.svg', 'image/svg+xml', 100).error);
  assert.ok(fileInfo('sahifa.html', 'text/html', 100).error);
  assert.ok(fileInfo('nomsiz', '', 100).error);
  assert.ok(fileInfo('katta.mp4', 'video/mp4', MAX_FILE + 1).error);
  assert.ok(fileInfo('bosh.png', 'image/png', 0).error);
});

test('factsPrompt / parseFacts', () => {
  const p = factsPrompt({ title: 'Milliy cholgʻular', summary: 'Dutor, doira, nay', body: '' }, 3, ['Bilasizmi, doira qadimiy.']);
  assert.match(p.user, /Milliy cholgʻular/);
  assert.match(p.user, /3 ta qiziqarli/);
  assert.match(p.user, /takrorlama/);
  assert.match(p.system, /JSON massiv/);
  const f = parseFacts('Mana: ["Bilasizmi, dutorning ikki tori bor!", "**Nay** — puflab chalinadi.", "qisqa", {"text":"Doira — zarbli cholgʻu."}]', 5);
  assert.deepEqual(f, ['Bilasizmi, dutorning ikki tori bor!', 'Nay — puflab chalinadi.', 'Doira — zarbli cholgʻu.']);
  assert.deepEqual(parseFacts('javob yoʻq'), []);
});

test('explainPrompt: material turi va notalar', () => {
  const t = { title: 'Allalar', summary: '', body: '' };
  const p = explainPrompt(t, { kind: 'notes', title: 'Alla kuyi', data: {} }, 'Lya Lya Sol Fa');
  assert.match(p.user, /nota yozuvi/);
  assert.match(p.user, /Lya Lya Sol Fa/);
  const q = explainPrompt(t, { kind: 'fact', title: '', data: { text: 'Alla — beshik qoʻshigʻi.' } });
  assert.match(q.user, /beshik qoʻshigʻi/);
  assert.equal(cleanNote('«**Bu** rasmda   dutor bor.»'), 'Bu rasmda dutor bor.');
});

test('chatPrompt: mavzu konteksti va faktlar', () => {
  const p = chatPrompt({ hero: 'aziza', topic: { title: 'Navroʻz qoʻshiqlari', summary: 'Bahor bayrami', facts: ['Bilasizmi, sumalak tunda pishiriladi.'] }, message: 'Salom' });
  assert.match(p.system, /«Oʻrganish» boʻlimida «Navroʻz qoʻshiqlari»/);
  assert.match(p.system, /sumalak/);
  // bekat boʻlsa — mavzu emas, bekat konteksti
  const s = chatPrompt({ station: { title: 'Dutor bekati', speech: [] }, topic: { title: 'X' }, message: 'Salom' });
  assert.match(s.system, /Dutor bekati/);
  assert.doesNotMatch(s.system, /Oʻrganish/);
});
