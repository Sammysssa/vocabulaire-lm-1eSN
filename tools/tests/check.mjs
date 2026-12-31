// Vérifie l'app avant de publier : à lancer depuis la racine du projet.
//   npm install --no-save playwright && npx playwright install chromium   (une seule fois)
//   node tools/tests/check.mjs
// Le script sert le dossier en local, ouvre l'app dans Chromium (taille téléphone) et contrôle :
// - aucun fichier audio référencé ne manque ;
// - aucun mot, aucune case de tableau, aucun signe ni aucune phrase de leçon sans son ;
// - le lexique (sens des mots touchés) est complet et l'arabe découpé mot à mot redonne la ligne exacte ;
// - aucune erreur JavaScript, sur chaque écran principal ;
// - chaque exercice de grammaire et de conjugaison a une seule bonne réponse, des choix distincts
//   et aucun texte « undefined » ;
// - les phrases à traduire générées et les tableaux du conjugueur sont complets.
// Il s'arrête avec le code 1 au moindre problème.
import { createServer } from 'node:http';
import { readFile, access } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = process.cwd();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp4': 'audio/mp4', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const problems = [];
const fail = (...a) => { problems.push(a.join(' ')); };

// 1. Audio files referenced in the data.
const words = JSON.parse(await readFile(join(ROOT, 'words.json'), 'utf8'));
const grammar = JSON.parse(await readFile(join(ROOT, 'grammar.json'), 'utf8'));
const audio = new Set();
const walk = x => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { if (typeof v === 'string' && v.startsWith('audio/')) audio.add(v); else walk(v); } };
for (const s of grammar.lessons.flatMap(l => l.blocks || []).filter(b => b.type === 'signs').flatMap(b => b.items))      // a sign's Quran example must really carry the sign
  if (s.ex && !(s.ex.ar && s.ex.ar.includes(s.ex.signe) && s.ex.fr && s.ex.nom)) fail('exemple du Coran incomplet ou sans son signe :', s.name);
const lexique = JSON.parse(await readFile(join(ROOT, 'lexique.json'), 'utf8'));
walk(words); walk(grammar); walk(lexique);
for (const a of audio) await access(join(ROOT, a)).catch(() => fail('audio manquant :', a));

// 1 bis. Le sens des mots : identifiants uniques, renvois qui existent, et l'arabe découpé redonne la ligne exacte.
const classe = new Set(words.words.map(w => w.id)), lex = new Set(lexique.mots.map(w => w.id)), connu = id => classe.has(id) || lex.has(id);
if (lex.size !== lexique.mots.length || [...lex].some(id => !/^l-[a-z-]+$/.test(id) || classe.has(id))) fail('lexique : identifiant en double, ou qui n’est pas de la forme l-mot');
for (const w of lexique.mots){
  if (!w.ar || !w.fr || !w.type || (w.pres && !(w.frPast && w.frPres)) || (w.plural && !w.frPlural)) fail('lexique : fiche incomplète', w.id);
  if (w.classe && !classe.has(w.classe)) fail('lexique : mot de la classe introuvable', w.id);
}
for (const [f, x] of Object.entries(lexique.formes)) if (!connu(x[0])) fail('lexique : forme sans fiche', f);
for (const l of grammar.lessons) for (const b of (l.blocks || []).filter(b => b.type === 'arlines')) for (const li of b.lines.filter(li => li.mots)){
  if (li.mots.map(m => m[0]).join(' ') !== li.ar) fail('mots à toucher différents de la ligne :', l.id, li.ar);
  for (const m of li.mots) if (!(m[2] || m[1]) || (m[1] && !connu(m[1]))) fail('mot sans sens ou sans fiche :', l.id, m[0]);
}

// 1 ter. Phrases à trou : l'arabe va dans « phrase », jamais dans la question en français, où le « … » se place mal.
for (const r of grammar.rules){
  if (/[\u0600-\u06FF]\s*…\s*[\u0600-\u06FF]/.test(r.q)) fail('phrase à trou dans la question, à mettre dans « phrase » :', r.q);
  if (r.phrase && (r.phrase.split('…').length !== 2 || /[A-Za-z,]/.test(r.phrase))) fail('« phrase » doit être en arabe avec un seul … :', r.phrase);
}

// 2. The app in a headless browser.
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[\\/]+/, '') || 'index.html';
  try { const body = await readFile(join(ROOT, path)); res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 375, height: 760 }, timezoneId: 'Europe/Paris', locale: 'fr-FR' });
page.on('pageerror', e => fail('erreur JS :', e.message));
// Expose the app internals to the test only (app.js stays unchanged on the site).
await page.route('**/app.js', async route => {
  const r = await route.fetch(); let body = await r.text();
  const i = body.lastIndexOf('})();');
  body = body.slice(0, i) + 'window.__T = { state, hijri, sonDe, REC, render, buildGrammarPool, trMixed, trCourse, conjVerbs, conjugate, presForm, blankItems };\n' + body.slice(i);
  await route.fulfill({ response: r, body });
});
await page.goto(`http://localhost:${port}/index.html`);
await page.waitForFunction(() => window.__T && window.__T.state.loaded && window.__T.state.grammar, null, { timeout: 15000 });
// First visit: the welcome steps must lead to the first cards, then to the home screen.
if (!await page.$('.welcome')) fail('premier accueil : écran absent à la première visite');
else {
  for (let i = 0; i < 3 && await page.$('[data-action="welcome-next"]'); i++) await page.click('[data-action="welcome-next"]');
  await page.click('[data-action="welcome-start"]');
  if ((await page.textContent('.session-top .count')) !== '1 sur 10') fail('premier accueil : la première séance n’a pas 10 cartes');
  await page.click('[data-action="quit"]');
}
// Close the "what's new" window shown at the first visit.
await page.waitForTimeout(800);
await page.evaluate(() => document.querySelectorAll('#newFeature').forEach(e => e.remove()));

const res = await page.evaluate(() => {
  const T = window.__T; const out = [];
  const lessons = T.state.grammar.lessons.map(l => l.id).concat(['sec:grammaire', 'sec:conjugaison', 'sec:coran', 'sec:tarbiya', 'sec:lettres']);
  let n = 0;
  for (const L of lessons) for (const num of (L === 'passe' ? ['s', 'd', 'p', 'all'] : ['all'])) for (let rep = 0; rep < 3; rep++){
    const { rules, app } = T.buildGrammarPool(L, { num });
    for (const q of rules.concat(app)){
      n++;
      const texts = q.choices.map(c => c.text);
      if (q.choices.filter(c => c.ok).length !== 1) out.push(`${L} ${q.kind} ${q.key} : pas exactement une bonne réponse`);
      if (new Set(texts).size !== texts.length) out.push(`${L} ${q.kind} ${q.key} : choix en double ${JSON.stringify(texts)}`);
      if (texts.some(t => !t || /undefined|null|NaN/.test(t)) || /undefined|null/.test(q.prompt + (q.why || '') + JSON.stringify(q.reveal || {}))) out.push(`${L} ${q.kind} ${q.key} : texte vide ou undefined`);
    }
  }
  const mixed = []; for (let i = 0; i < 30; i++) mixed.push(...T.trMixed(10));
  mixed.filter(m => !m.fr || !m.ar || /undefined|null|NaN/.test(JSON.stringify(m))).slice(0, 5).forEach(m => out.push('traduction incomplète : ' + JSON.stringify(m)));
  if (!T.trCourse().length) out.push('aucune phrase du cours à traduire');
  // Les mots touchés dans les phrases des leçons et des traductions : chacun a un son (un nouveau mot ou verbe peut en demander d'autres).
  const dits = [...mixed, ...T.trMixed(300)].flatMap(m => m.words ? m.words.map(w => w.ar) : m.ar.split(' ')).concat(T.trCourse().flatMap(m => m.ar.split(' ')), T.state.grammar.lessons.flatMap(l => l.blocks || []).filter(b => b.type === 'svo').flatMap(b => b.words.map(w => w.ar)));
  for (const f of new Set(dits)) if (!T.sonDe(f)) out.push('mot à toucher sans son (lexique.json, sons) : ' + f);
  return { out, n, mixed: mixed.length, verbs: T.conjVerbs().map(v => v.id) };
});
res.out.forEach(p => fail(p));

// Date hégirienne : dates connues du calendrier Umm al-Qura, douze mois nommés, affichée sur l'accueil.
for (const [d, attendu] of [['2026-12-10', '1er rajab 1448'], ['2026-12-30', '21 rajab 1448'], ['2027-02-08', '1er ramadan 1448']]){
  const lu = await page.evaluate(d => (window.__T.hijri(new Date(d + 'T12:00:00').getTime()) || {}).fr, d);
  if (lu !== attendu) fail('date hégirienne :', d, lu, 'au lieu de', attendu);
}
if (await page.evaluate(() => { const s = new Set(); for (let i = 0; i < 360; i++) s.add((window.__T.hijri(Date.now() + i * 864e5) || {}).ar); return s.size !== 12 || s.has(undefined); })) fail('date hégirienne : un mois manque');
if (!await page.$('.today-hijri')) fail('date hégirienne absente de l’accueil');

// 3. Every screen renders without error.
const clickIf = async sel => { const el = await page.$(sel); if (el) await el.click(); return !!el; };
const viewHasUndefined = async where => { const t = await page.textContent('#view'); if (/undefined|NaN/.test(t)) fail('« undefined » affiché :', where); };
for (const tab of ['review', 'list', 'grammar', 'reader', 'stats']){ await page.click(`.tabs button[data-tab="${tab}"]`); await viewHasUndefined('onglet ' + tab); }
await page.click('.tabs button[data-tab="grammar"]');
// Pas de case muette (demande de Sammy, 29 décembre) : chaque mot, case de tableau, signe ou phrase d'une leçon s'écoute.
const muettes = async ou => { for (const x of await page.evaluate(() => [...document.querySelectorAll('.conj-cell, .pt-cell, .sign, .svo, .arline, .lesson-rows li')].filter(e => e.innerText.trim() && !e.matches('[data-src]') && !e.querySelector('[data-src], [data-action="speak"]')).map(e => e.innerText.replace(/\s+/g, ' ').slice(0, 60)))) fail('case sans son :', ou, x); };
for (const f of await page.evaluate(() => window.__T.state.grammar.lessons.flatMap(l => l.blocks || []).filter(b => b.type === 'arlines').flatMap(b => b.lines).flatMap(l => l.mots || []).map(m => m[0]).filter(f => !window.__T.sonDe(f)))) fail('mot à toucher sans son (lexique.json, sons) :', f);
for (const w of words.words.concat(lexique.mots)){ if (!w.audio) fail('mot sans son :', w.id); if (w.plural && !w.pluralAudio) fail('pluriel sans son :', w.id); if (w.pres && !w.presAudio && !((grammar.conjugueur.audio[w.id] || {}).p3m)) fail('présent sans son :', w.id); }
await clickIf('[data-action="opt"][data-name="gsection"][data-value="conjugaison"]');
for (const id of res.verbs){
  await page.click(`[data-action="conj-verb"][data-id="${id}"]`); await viewHasUndefined('conjugueur ' + id); await muettes('conjugueur ' + id);
  await page.click('[data-action="conj-back"]');
}
for (const l of grammar.lessons){
  await page.click(`.tabs button[data-tab="grammar"]`);
  await clickIf(`[data-action="opt"][data-name="gsection"][data-value="${l.section || 'grammaire'}"]`);
  await page.click(`[data-action="lesson"][data-id="${l.id}"]`); await viewHasUndefined('leçon ' + l.id); await muettes('leçon ' + l.id);
  await page.click('[data-action="lesson-back"]');
}
await page.click('.tabs button[data-tab="reader"]');
await page.click('[data-action="practice"][data-value="traduction"]');
await page.click('[data-action="tr-start"]'); await page.click('[data-action="tr-reveal"]'); await viewHasUndefined('traduction');
await page.click('[data-action="quit"]');
await page.click('.tabs button[data-tab="reader"]');
await page.click('[data-action="practice"][data-value="feuille"]');
await page.click('[data-action="blank-start"]'); await page.click('[data-action="blank-check"]'); await page.click('[data-action="blank-done"]'); await viewHasUndefined('feuille blanche');
await page.evaluate(() => { window.__T.state.session = null; window.__T.render(); });      // a finished session ignores links: the pages below would not open
for (const p of ['ressources', 'chrono', 'lecture', 'coran']){
  await page.evaluate(h => { location.hash = h; }, '#' + p); await page.waitForTimeout(400);
  if (!await page.$('[data-action="practice-back"]') || await page.evaluate(() => window.__T.state.practice) !== p) fail('page introuvable :', p);
  await viewHasUndefined('pratique ' + p);
}

for (const x of JSON.parse(await readFile(join(ROOT, 'coran.json'), 'utf8')).passages){      // reciting a passage: every word of the mushaf is on screen
  const mots = (x.basmala ? [x.basmala] : []).concat(x.versets).join(' '), lus = await page.evaluate(async ([h, fini]) => { location.hash = h; await new Promise(r => setTimeout(r, 300)); if (!document.querySelector('[data-name=cortab][data-value=reciter]')) return 'onglet absent'; if (fini){ window.__T.REC.have = true; window.__T.render(); } return [...document.querySelectorAll('.rec-flow .w')].map(e => e.textContent).join(' '); }, ['#reciter-' + x.id, true]);
  if (lus !== mots) fail('réciter : texte affiché différent du mushaf :', x.id, lus.slice(0, 80)); await viewHasUndefined('réciter ' + x.id);
}

// 4. The book texts are never readable without the class code.
const lecture = JSON.parse(await readFile(join(ROOT, 'lecture.json'), 'utf8'));
for (const x of lecture.textes){
  const b = await readFile(join(ROOT, 'lecture', x.id + '.bin')).catch(() => null);
  if (!b) fail('texte de lecture manquant :', x.id); else if (/[\u0600-\u06FF]{4}|"phrases"/.test(b.toString('utf8'))) fail('texte de lecture non chiffré :', x.id);
  if (Object.keys(x).some(k => !['id', 'livre', 'court', 'titre', 'fr', 'semaine', 'objectif', 'added', 'phrases'].includes(k)) || typeof x.phrases !== 'number') fail('lecture.json contient plus que le titre :', x.id);
}

// 5. Quran passages: every verse is there, exactly as written by tools/coran.mjs, and the homework links lead somewhere.
const coran = JSON.parse(await readFile(join(ROOT, 'coran.json'), 'utf8')).passages, dv = JSON.parse(await readFile(join(ROOT, 'devoirs.json'), 'utf8'));
for (const x of coran){
  if (x.versets.length !== x.a - x.de + 1 || x.versets.some(v => !v.trim() || /[^\u0600-\u06FF\u0870-\u08FF ]/.test(v))) fail('passage du Coran incomplet ou avec un caractère étranger :', x.id);
  if (x.de === 1 && ![1, 9].includes(x.sourate) && !x.basmala) fail('basmala manquante :', x.id);
}
// Translations are copied by tools/traduire.mjs: one meaning per word, a translation for every verse, credits on screen, and every card exists.
{
  const D = JSON.parse(await readFile(join(ROOT, 'coran.json'), 'utf8')), compte = t => t.split(' ').filter(w => !/^[\u06D6-\u06DC\u06DE\u06E9]$/.test(w)).length;
  const complet = (ou, ar, t) => { if (!t || !t.fr || !t.mots || t.mots.length !== compte(ar) || t.mots.some(m => !m)) fail('verset sans traduction ou mot sans sens :', ou); };
  if (!D.traduction || !D.traduction.nom || !D.traduction.source || !D.traduction.version) fail('coran.json : source ou version de la traduction absente');
  for (const x of D.passages){ if (x.basmala) complet(x.id + ' basmala', x.basmala, x.basmalaTr); x.versets.forEach((v, i) => complet(x.id + ' ' + (x.de + i), v, (x.tr || [])[i])); }
  const ex = grammar.lessons.flatMap(l => l.blocks || []).filter(b => b.type === 'signs').flatMap(b => b.items).map(s => s.ex).filter(Boolean);
  for (const e of ex) complet('signe ' + e.sourate + ':' + e.verset, e.ar, e);
  const formes = new Set(D.passages.flatMap(x => x.versets.concat(x.basmala || [])).concat(ex.map(e => e.ar)).flatMap(v => v.split(' ')));
  for (const [f, id] of Object.entries(D.fiches)){ if (!connu(id)) fail('fiches du Coran : identifiant inconnu', id); if (!formes.has(f)) fail('fiches du Coran : forme absente des versets', f); }
  for (const x of D.passages){
    const vu = await page.evaluate(async h => { location.hash = h; await new Promise(r => setTimeout(r, 300)); return { ar: [...document.querySelectorAll('.lec-ar .mot')].map(e => e.textContent).join(' '), fr: [...document.querySelectorAll('.lec-fr')].map(e => e.textContent).join('|'), t: document.querySelector('#view').textContent }; }, '#comprendre-' + x.id);
    if (vu.ar !== (x.basmala ? [x.basmala] : []).concat(x.versets).join(' ')) fail('comprendre : texte affiché différent du mushaf :', x.id);
    if (vu.fr.replace(/\u00a0/g, ' ') !== (x.basmala ? [x.basmalaTr] : []).concat(x.tr).map(t => t.fr).join('|')) fail('comprendre : traduction affichée différente :', x.id);
    if (!vu.t.includes('QuranEnc') || !vu.t.includes('Nonnenmacher')) fail('comprendre : sources non citées :', x.id);
    await viewHasUndefined('comprendre ' + x.id);
  }
}
for (const i of dv.items) { const m = /^#(coran|lecture)-([\w-]+)$/.exec(i.lien || ''); if (m && !(m[1] === 'coran' ? coran : lecture.textes).some(x => x.id === m[2])) fail('lien de devoir sans destination :', i.lien); }

await browser.close(); server.close();
console.log(`${audio.size} fichiers audio, ${res.n} questions, ${res.mixed} phrases générées, ${res.verbs.length} verbes vérifiés.`);
if (problems.length){ console.log(problems.length + ' problème(s) :'); problems.slice(0, 40).forEach(p => console.log(' - ' + p)); process.exit(1); }
console.log('Tout est bon.');
