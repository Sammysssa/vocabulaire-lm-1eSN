// Test du retour des erreurs de grammaire (révision espacée des questions ratées).
// À lancer depuis la racine du projet : node tools/tests/erreurs.mjs
// Un élève rate des questions, puis revient les jours suivants (horloge du navigateur avancée) :
// la question doit revenir le lendemain, puis 3 jours et 7 jours après, puis sortir de la liste ;
// une nouvelle erreur la fait repartir du lendemain ; l'état voyage avec la progression (fusion de deux appareils).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = process.cwd(), DAY = 86400000;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
let bad = 0; const ok = (c, t) => { console.log((c ? '  ok   ' : '  NON  ') + t); if (!c) bad++; };
const server = createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[\\/]+/, '') || 'index.html';
  try {
    let b = await readFile(join(ROOT, p));
    if (p === 'app.js') b = b.toString().replace(/\}\)\(\);\s*$/, 'window.__t = { state, Store, gramDue, gramList, gramKey, buildGrammarPool, mergeProgress, grammarLessons, todayQueue };})();');
    res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }); res.end(b);
  } catch { res.writeHead(404); res.end(); }
}).listen(0);
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e)));
await page.route(/gstatic/, r => r.abort());
const T0 = new Date('2027-01-05T18:00:00+01:00').getTime();
await page.addInitScript(() => { try { localStorage.setItem('vocab-arabe-announce-seen', 'x'); localStorage.setItem('vocab-arabe-welcome', '1'); } catch (e) {} });
const go = async (days, hash = '') => { await page.clock.setFixedTime(new Date(T0 + days * DAY)); await page.goto('about:blank'); await page.goto('http://localhost:' + server.address().port + '/index.html' + hash); await page.waitForFunction(() => window.__t && window.__t.state.loaded); };
const due = () => page.evaluate(() => window.__t.gramDue().length);
const total = () => page.evaluate(() => window.__t.gramList().length);
/* Répond à toute la séance ; wrong(i) dit s'il faut se tromper à la question i. */
const play = async wrong => {
  for (let i = 0; ; i++){
    const n = await page.evaluate(() => { const s = window.__t.state.session; return s && !s.finished ? s.queue[s.idx].choices.map(c => !!c.ok) : null; });
    if (!n) return i;
    await page.click('[data-action="gpick"][data-i="' + n.findIndex(x => x === !wrong(i)) + '"]'); await page.click('[data-action="gnext"]');
  }
};

await go(0, '#grammaire-passe'); await page.click('[data-action="lesson-train"]');
ok(await play(i => i < 4) === 10, 'une séance de 10 questions, 4 erreurs');
ok(/reviennent demain/.test(await page.textContent('#view')), 'la fin de séance annonce le retour');
ok(await total() === 4 && await due() === 0, '4 questions gardées, aucune à revoir le jour même');
await page.click('[data-action="gretry"]'); await play(() => false);
ok(await due() === 0 && await total() === 4, 'refaire ses erreurs tout de suite ne les fait pas sortir');

await go(1); ok(await due() === 4, 'le lendemain : 4 à revoir');
ok(/4 questions de grammaire/.test(await page.textContent('.today')), 'l’accueil les annonce');
await page.evaluate(() => { const { state, Store } = window.__t; for (const w of state.words) for (const d of ['arfr', 'frar']) Store.setSrs(w.id, d, { ivl: 90, ease: 2.5, reps: 5, lapses: 0, due: Date.now() + 90 * 86400000, last: Date.now() }); });
await go(1); ok(/4 questions à revoir/.test(await page.textContent('.today')), 'vocabulaire à jour : la révision du jour propose la grammaire');
await page.click('.today [data-action="gram-review"]');
ok(await play(i => i === 0) === 4, 'les 4 questions sont bien posées');
ok(await due() === 0, 'plus rien à revoir ce jour-là');
await go(2); ok(await due() === 1, 'J+2 : seule celle ratée de nouveau revient');
await page.click('[data-action="gram-review"]'); await play(() => false);
await go(4); ok(await due() === 3, 'J+4 : les 3 réussies reviennent (3 jours après)');
await page.click('[data-action="gram-review"]'); await play(() => false);
await go(5); ok(await due() === 1, 'J+5 : la dernière revient');
await page.click('[data-action="gram-review"]'); await play(() => false);
await go(11); ok(await due() === 3, 'J+11 : 7 jours après');
await page.click('[data-action="gram-review"]'); await play(() => false);
ok(await total() === 1, 'trois bonnes réponses espacées : 3 questions sorties de la liste');

const sync = await page.evaluate(() => {
  const { mergeProgress } = window.__t;
  const a = { 'g:passe:x': { g: { last: 10, due: 99, ivl: 0, lapses: 1 } } }, b = { 'g:passe:x': { g: { last: 20, due: 300, ivl: 3, lapses: 1 } } };
  return [mergeProgress(a, b).merged['g:passe:x'].g.ivl, Object.keys(mergeProgress(b, a).upload).length, Object.keys(mergeProgress(a, b).upload).length];
});
ok(sync.join() === '3,1,0', 'deux appareils : le plus récent l’emporte');

/* Toutes les questions gardées se retrouvent, quelle que soit la leçon. */
await go(12);
const lost = await page.evaluate(() => {
  const t = window.__t, seen = new Set(), dup = [];
  for (const l of t.grammarLessons()){ const { rules, app } = t.buildGrammarPool(l.id, { num: 'all' }); for (const q of rules.concat(app)){ const k = t.gramKey(q); if (!k || seen.has(k)) dup.push(k || q.key); seen.add(k); } }
  return { n: seen.size, dup };
});
ok(!lost.dup.length, lost.n + ' questions, chacune avec sa clé' + (lost.dup.length ? ' (doublons : ' + lost.dup.slice(0, 5).join(', ') + ')' : ''));
ok(!errors.length, 'aucune erreur JavaScript ' + errors.join(' ; '));
await browser.close(); server.close();
console.log(bad ? bad + ' problème(s).' : 'Tout est bon.'); process.exit(bad ? 1 : 0);
