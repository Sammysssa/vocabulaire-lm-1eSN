// Test de la synchronisation des séances (cloud.js + app.js) avec une fausse base Firestore en mémoire
// (Firebase est remplacé dans le navigateur de test ; la vraie base n'est jamais touchée).
// À lancer depuis la racine du projet : node tools/tests/sync.mjs
// Deux « appareils » (deux navigateurs) partagent la fausse base. Le test compte les lectures facturées
// et vérifie : premier passage (lecture complète), réouverture (seulement les nouvelles séances),
// séance d'un autre appareil reçue en direct, séance faite déconnecté puis envoyée, changement de
// compte, devoirs cochés, et repli si les règles de sécurité refusaient le champ savedAt.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = process.cwd();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[\\/]+/, '') || 'index.html';
  try { const b = await readFile(join(ROOT, p)); res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'application/octet-stream' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const URL0 = `http://localhost:${server.address().port}/index.html`;

/* ---------- fake server (Node side) ---------- */
const DB = new Map();             // path -> data (savedAt stored as ms number under key savedAt)
let reads = 0, rejectSavedAt = false, clock = Date.parse('2026-12-02T12:00:00Z');
const tick = () => (clock += 1000);
// Comme Firestore avec { merge: true } : les objets sont fusionnés case par case, pas remplacés en bloc.
const plain = v => !!v && typeof v === 'object' && !Array.isArray(v) && !v.__st && !v.__ts;
const deep = (old, neu) => { const o = Object.assign({}, old); for (const k of Object.keys(neu)) o[k] = plain(neu[k]) && plain(o[k]) ? deep(o[k], neu[k]) : neu[k]; return o; };
function op(name, a){
  if (name === 'set'){
    if (rejectSavedAt && a.data && 'savedAt' in a.data) return { error: 'permission-denied' };
    const data = a.merge ? deep(DB.get(a.path) || {}, a.data) : Object.assign({}, a.data);
    for (const k of Object.keys(data)) if (data[k] && data[k].__st) data[k] = { __ts: tick() };
    DB.set(a.path, data); return { ok: true };
  }
  if (name === 'del'){ DB.delete(a.path); return { ok: true }; }
  if (name === 'get'){ reads++; return { data: DB.get(a.path) || null }; }
  if (name === 'query'){
    const out = [];
    for (const [path, data] of DB){
      const parts = path.split('/'); if (parts.slice(0, -1).join('/') !== a.col) continue;
      if (a.where){ const v = data[a.where.field]; if (!v || !v.__ts || !(v.__ts > a.where.value)) continue; }
      out.push({ id: parts[parts.length - 1], data });
    }
    return { docs: out };
  }
  if (name === 'bill'){ reads += a.n; return { ok: true }; }
}

const FAKE_APP = `export function initializeApp(c){ return { c }; }`;
const FAKE_AUTH = `
export function getAuth(){ return {}; }
export function onAuthStateChanged(auth, cb){ const uid = localStorage.getItem('__fakeuid'); setTimeout(() => cb(uid ? { uid, email: uid + '@test', displayName: uid } : null), 50); return () => {}; }
export class GoogleAuthProvider {}
export const signInWithPopup = async () => {}, signInWithEmailAndPassword = async () => {}, createUserWithEmailAndPassword = async () => {}, sendPasswordResetEmail = async () => {}, signOut = async () => {};`;
const FAKE_MSG = `export async function isSupported(){ return false; } export function getMessaging(){ return {}; } export async function getToken(){ return ''; }`;
const FAKE_FS = `
const call = (n, a) => window.__fs(n, a);
const ST = { __st: true };
export class Timestamp { constructor(ms){ this.ms = ms; } toMillis(){ return this.ms; } static fromMillis(ms){ return new Timestamp(ms); } }
export class FieldPath { constructor(...p){ this.p = p; } }
export const initializeFirestore = () => ({}), getFirestore = () => ({}), persistentLocalCache = () => ({}), persistentMultipleTabManager = () => ({});
export const serverTimestamp = () => ST, deleteField = () => null, orderBy = () => null, limit = () => null;
export const doc = (db, ...p) => ({ path: p.join('/') });
export const collection = (db, ...p) => ({ col: p.join('/') });
export const where = (field, opr, value) => ({ field, opr, value: value instanceof Timestamp ? value.ms : value });
export const query = (c, ...cs) => ({ col: c.col, where: cs.find(x => x && x.field) || null });
const clean = d => { const o = {}; for (const k of Object.keys(d)) o[k] = d[k] && d[k].__ts ? new Timestamp(d[k].__ts) : d[k]; return o; };
const strip = d => { const o = {}; for (const k of Object.keys(d)) if (d[k] !== undefined) o[k] = d[k]; return o; };
export async function setDoc(ref, data, opts){ const r = await call('set', { path: ref.path, data: strip(data), merge: !!(opts && opts.merge) }); if (r.error) throw { code: r.error }; }
export async function updateDoc(ref, data){ await call('set', { path: ref.path, data, merge: true }); }
export async function deleteDoc(ref){ await call('del', { path: ref.path }); }
export async function addDoc(c, data){ await call('set', { path: c.col + '/' + Math.random().toString(36).slice(2), data }); }
export async function getDoc(ref){ const r = await call('get', { path: ref.path }); return { exists: () => !!r.data, data: () => r.data ? clean(r.data) : undefined }; }
export async function getDocs(q){ const r = await call('query', { col: q.col, where: q.where || null }); await call('bill', { n: Math.max(1, r.docs.length) }); return { docs: r.docs.map(d => ({ id: d.id, ref: { path: q.col + '/' + d.id }, data: () => clean(d.data) })) }; }
export function writeBatch(){ const ops = []; return { set(ref, data){ ops.push([ref, data]); }, delete(ref){ ops.push([ref, null]); }, async commit(){ for (const [ref, data] of ops){ if (data) await setDoc(ref, data); else await deleteDoc(ref); } } }; }
export async function waitForPendingWrites(){}
const CACHE = '__fakecache';
const cacheGet = () => { try { return JSON.parse(localStorage.getItem(CACHE) || '{}'); } catch (e) { return {}; } };
export function onSnapshot(target, next){
  let stop = false, last = null;
  const isDoc = !!target.path;
  const snapDoc = (data, fromCache) => ({ exists: () => !!data, data: () => data ? clean(data) : undefined, metadata: { fromCache, hasPendingWrites: false } });
  const snapQ = (docs, fromCache) => ({ docs: docs.map(d => ({ id: d.id, data: () => clean(d.data), metadata: { hasPendingWrites: false } })), metadata: { fromCache } });
  const matches = (q, d) => !q.where || (d.data[q.where.field] && d.data[q.where.field].__ts > q.where.value);
  /* 1. Cache (what this "device" already received), 2. server (billed), 3. polling for changes (billed per changed doc). */
  setTimeout(async () => {
    if (isDoc) { next(snapDoc(cacheGet()[target.path] || null, true)); }
    else { const c = cacheGet(); next(snapQ(Object.keys(c).filter(p => p.startsWith(target.col + '/')).map(p => ({ id: p.split('/').pop(), data: c[p] })).filter(d => matches(target, d)), true)); }
    const poll = async first => {
      if (stop) return;
      if (isDoc){ const r = await call('get', { path: target.path }); const k = JSON.stringify(r.data); if (k !== last){ last = k; const c = cacheGet(); c[target.path] = r.data; localStorage.setItem(CACHE, JSON.stringify(c)); next(snapDoc(r.data, false)); } }
      else {
        const r = await call('query', { col: target.col, where: target.where });
        const prev = last ? JSON.parse(last) : {}; const now = {}; let changed = 0;
        for (const d of r.docs){ now[d.id] = JSON.stringify(d.data); if (prev[d.id] !== now[d.id]) changed++; }
        if (first || changed){ await call('bill', { n: first ? Math.max(1, r.docs.length) : changed }); last = JSON.stringify(now);
          const c = cacheGet(); for (const d of r.docs) c[target.col + '/' + d.id] = d.data; localStorage.setItem(CACHE, JSON.stringify(c));
          next(snapQ(r.docs, false)); }
      }
      setTimeout(() => poll(false), 300);
    };
    poll(true);
  }, 30);
  return () => { stop = true; };
}`;

const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const problems = [];
const ok = (cond, msg) => { console.log((cond ? '  ok   ' : '  FAIL ') + msg); if (!cond) problems.push(msg); };

async function device(name){
  const ctx = await browser.newContext({ viewport: { width: 375, height: 760 }, serviceWorkers: 'block', timezoneId: 'Europe/Paris', locale: 'fr-FR' });
  await ctx.exposeFunction('__fs', (n, a) => op(n, a));
  await ctx.route('https://www.gstatic.com/firebasejs/**', route => {
    const u = route.request().url();
    const body = u.endsWith('firebase-app.js') ? FAKE_APP : u.endsWith('firebase-auth.js') ? FAKE_AUTH : u.endsWith('firebase-messaging.js') ? FAKE_MSG : FAKE_FS;
    route.fulfill({ status: 200, contentType: 'text/javascript', body });
  });
  await ctx.route('**/app.js', async route => {
    const r = await route.fetch(); let body = await r.text();
    const i = body.lastIndexOf('})();');
    body = body.slice(0, i) + 'window.__T = { Store, Cloud, state, persoSet, gramNote, gramList, buildGrammarPool, LEC, lsSet, K_CLASSE, renderReview };\n' + body.slice(i);
    await route.fulfill({ response: r, body });
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => problems.push(name + ' erreur JS : ' + e.message));
  const open = async uid => {
    await page.goto(URL0);
    await page.evaluate(u => { if (u) localStorage.setItem('__fakeuid', u); else localStorage.removeItem('__fakeuid'); }, uid);
    await page.goto(URL0);
    await page.waitForFunction(() => window.__T && window.__T.state.loaded, null, { timeout: 15000 });
    await page.waitForTimeout(1500);
  };
  const hist = () => page.evaluate(() => window.__T.Store.history.length);
  const sync = () => page.evaluate(() => localStorage.getItem('vocab-ar:sessions-sync') || localStorage.getItem(Object.keys(localStorage).find(k => k.endsWith('sessions-sync')) || 'x'));
  const add = id => page.evaluate(id => window.__T.Store.putHistory(id, { type: 'review', at: Date.now(), day: '2026-12-02', secs: 60, answers: 5, fails: 0, cards: 5 }), id);
  return { ctx, page, open, hist, sync, add };
}
const serverIds = uid => [...DB.keys()].filter(p => p.startsWith('users/' + uid + '/sessions/')).map(p => p.split('/').pop());

// Legacy data: 300 sessions without savedAt on the server for u1.
for (let i = 0; i < 300; i++) DB.set('users/u1/sessions/old' + i, { type: 'review', at: Date.parse('2026-11-01T10:00:00Z') + i * 60000, day: '2026-11-01', secs: 30, answers: 3, fails: 0, cards: 3 });
DB.set('users/u1', { progress: {} });

console.log('1. Premier passage sur un appareil (A) : lecture complète');
const A = await device('A');
reads = 0; await A.open('u1');
ok(await A.hist() === 300, 'A a les 300 séances (' + await A.hist() + ')');
console.log('     lectures :', reads);
ok(/"uid":"u1"/.test(await A.sync() || ''), 'A retient où il en est : ' + await A.sync());

console.log('2. Réouverture de A : plus de relecture complète');
reads = 0; await A.open('u1');
ok(await A.hist() === 300, 'A a toujours 300 séances');
ok(reads < 10, 'lectures à la réouverture : ' + reads + ' (avant : plus de 300)');

console.log('3. Deuxième appareil (B), nouvelle séance sur B');
const B = await device('B');
await B.open('u1');
ok(await B.hist() === 300, 'B a les 300 séances');
await B.add('b1'); await B.page.waitForTimeout(500);
ok(serverIds('u1').includes('b1') && DB.get('users/u1/sessions/b1').savedAt && DB.get('users/u1/sessions/b1').savedAt.__ts, 'b1 est sur le serveur avec savedAt');
await A.page.waitForTimeout(1200);
ok(await A.page.evaluate(() => window.__T.Store.history.some(h => h.id === 'b1')), 'A reçoit b1 en direct');

console.log('4. Réouverture de A après la séance de B');
reads = 0; await A.open('u1');
ok(await A.hist() === 301, 'A a 301 séances (' + await A.hist() + ')');
ok(reads < 20, 'lectures (les deux appareils ouverts) : ' + reads);

console.log('5. Séance faite déconnecté sur A, puis reconnexion');
await A.open(null);
await A.add('a-offline'); await A.page.waitForTimeout(300);
ok(!serverIds('u1').includes('a-offline'), 'séance déconnectée pas encore envoyée');
await A.open('u1'); await A.page.waitForTimeout(800);
ok(serverIds('u1').includes('a-offline'), 'séance envoyée à la reconnexion');
await B.page.waitForTimeout(1200);
ok(await B.page.evaluate(() => window.__T.Store.history.some(h => h.id === 'a-offline')), 'B la reçoit');

console.log('6. Autre compte (u2) sur A : historique remplacé, lecture complète');
for (let i = 0; i < 5; i++) DB.set('users/u2/sessions/u2s' + i, { type: 'review', at: Date.parse('2026-11-05T10:00:00Z') + i * 60000, day: '2026-11-05', secs: 30, answers: 1, fails: 0, cards: 1 });
await A.open('u2'); await A.page.waitForTimeout(500);
const idsA = await A.page.evaluate(() => window.__T.Store.history.map(h => h.id));
ok(idsA.length === 5 && idsA.every(id => id.startsWith('u2s')), 'A n’a que les 5 séances de u2 (' + idsA.length + ')');
console.log('   retour de u1 sur A : relecture complète');
await A.open('u1'); await A.page.waitForTimeout(500);
ok(await A.hist() === 302, 'A a les 302 séances de u1 (' + await A.hist() + ')');
ok(!serverIds('u1').some(id => id.startsWith('u2s')), 'aucune séance de u2 envoyée chez u1');

console.log('7. Règles qui refuseraient savedAt : repli sans perte');
rejectSavedAt = true;
await B.add('b-refused'); await B.page.waitForTimeout(800);
ok(serverIds('u1').includes('b-refused'), 'séance enregistrée quand même');
ok(await B.sync() === 'off', 'B repasse en lecture complète (' + await B.sync() + ')');
reads = 0; await B.open('u1');
ok(await B.hist() === 303, 'B a toutes les séances (' + await B.hist() + ')');
ok(reads >= 303, 'lecture complète : ' + reads);
rejectSavedAt = false;

console.log('8. Erreurs de grammaire et accès aux textes de la classe : ils suivent le compte');
await A.page.evaluate(() => { const T = window.__T, { app } = T.buildGrammarPool('passe', { num: 'all' }); T.gramNote(app[0], false); T.gramNote(app[7], false); });
await A.page.waitForTimeout(3000);
ok(await B.page.evaluate(() => window.__T.gramList().length) === 2, 'B reçoit les 2 questions ratées sur A');
ok(await A.page.evaluate(() => window.__T.LEC.list && window.__T.LEC.list.textes.length > 0), 'la liste des textes est chargée');
console.log('9. Liste personnelle : elle suit le compte, et reste à lui');
const perso = d => d.page.evaluate(() => window.__T.state.perso.map(w => w.id).sort().join());
await A.page.evaluate(() => { window.__T.persoSet('l-bayt', true, 'test'); window.__T.persoSet('l-ab', true, 'test'); }); await A.page.waitForTimeout(3000);
ok(await perso(B) === 'l-ab,l-bayt', 'B reçoit les 2 mots ajoutés sur A (' + await perso(B) + ')');
await B.page.evaluate(() => window.__T.persoSet('l-ab', false)); await B.page.waitForTimeout(3000);
ok(await perso(A) === 'l-bayt', 'retiré sur B, retiré sur A (' + await perso(A) + ')');
ok(Object.keys(DB.get('users/u2').progress || {}).every(id => !id.startsWith('l-')), 'rien chez u2');
const D = await device('D'); await D.open('u2');
ok(await perso(D) === '', 'u2, sur son appareil, ne voit pas la liste de u1');
console.log('10. Devoirs : les coches suivent le compte, celles d’avant la 1.23.4 sont reprises');
// Horloge du navigateur calée avant la date « pour », sinon la liste n'est plus affichée et le test ne vérifie rien.
const dv = JSON.parse(await readFile(join(ROOT, 'devoirs.json'), 'utf8')), [i1, i2, i3] = dv.items.map(i => i.id);
const avant = new Date(Date.parse(dv.pour) - 5 * 86400000);
const E1 = await device('E1'), E2 = await device('E2'), E3 = await device('E3');
for (const x of [E1, E2, E3]) await x.page.clock.setFixedTime(avant);
const vieux = (x, ids) => x.page.evaluate(([id, dv, ids]) => {
  localStorage.setItem('vocab-arabe-devoirs-cache', JSON.stringify(dv));
  localStorage.setItem('vocab-arabe-devoirs-' + id, JSON.stringify(Object.fromEntries(ids.map(i => [i, true]))));
}, [dv.id, dv, ids]);
const coches = async x => { await x.page.evaluate(() => { const T = window.__T; T.state.welcome = null; T.state.devoirsOpen = true; T.state.tab = 'review'; T.state.reviseMode = 'vocab'; T.renderReview(); });
  return x.page.evaluate(() => [...document.querySelectorAll('.dv-check[aria-checked="true"]')].map(b => b.dataset.id).sort().join()); };
const clic = (x, id) => x.page.evaluate(id => { window.__T.state.devoirsOpen = true; window.__T.renderReview(); document.querySelector('.dv-check[data-id="' + id + '"]').click(); }, id);
const attendu = (...ids) => ids.sort().join();
DB.set('users/u5', { progress: {} });
await E1.page.goto(URL0); await vieux(E1, [i1]); await E2.page.goto(URL0); await vieux(E2, [i2]);
await E1.open('u5'); await E2.open('u5'); await E1.page.waitForTimeout(2500);
ok(await coches(E1) === attendu(i1, i2), 'téléphone : ses anciennes coches et celles de l’ordinateur (' + await coches(E1) + ')');
ok(await coches(E2) === attendu(i1, i2), 'ordinateur : pareil (' + await coches(E2) + ')');
await clic(E1, i3); await E2.page.waitForTimeout(3000);
ok(await coches(E2) === attendu(i1, i2, i3), 'coché sur le téléphone, coché sur l’ordinateur');
await clic(E2, i1); await E1.page.waitForTimeout(3000);
ok(await coches(E1) === attendu(i2, i3), 'décoché sur l’ordinateur, décoché sur le téléphone');
await E1.open('u5'); await E2.open('u5');
ok(await coches(E1) === attendu(i2, i3) && await coches(E2) === attendu(i2, i3), 'après réouverture, l’ancienne coche ne revient pas');
await E3.page.goto(URL0); await vieux(E3, [i1]); await E3.open(null);
ok(await coches(E3) === attendu(i1), 'sans compte : l’ancienne coche reste sur l’appareil');
await clic(E3, i2);
await E3.open(null);
ok(await coches(E3) === attendu(i1, i2), 'sans compte : les coches restent après réouverture');
await E1.page.evaluate(() => window.__T.Store.reset()); await E2.page.waitForTimeout(3500);
ok(await coches(E1) === attendu(i2, i3) && await coches(E2) === attendu(i2, i3), 'effacer la progression ne décoche pas les devoirs');
await E1.open('u2');
ok(await coches(E1) === '', 'un autre compte sur le même appareil ne reçoit pas ces coches');
ok(!Object.keys(DB.get('users/u2').progress || {}).some(id => id.startsWith('d:')), 'rien chez u2');
if (process.env.CODE){
  await A.page.evaluate(c => { location.hash = '#classe-' + c; }, process.env.CODE); await A.page.waitForTimeout(3500);
  ok(await A.page.evaluate(() => !!window.__T.LEC.key), 'le lien #classe-… ouvre les textes sur A');
  ok(!/classe/i.test(A.page.url()), 'le code disparaît de l’adresse');
  await B.open('u1');
  ok(await B.page.evaluate(() => !!window.__T.LEC.key), 'B les ouvre sans retaper le code');
  const C = await device('C'); await C.open(null);
  await C.page.evaluate(c => { localStorage.setItem('vocab-arabe-announce-seen', 'x'); document.querySelectorAll('#newFeature').forEach(e => e.remove()); window.__T.state.welcome = null; location.hash = '#classe-' + c; }, process.env.CODE); await C.page.waitForTimeout(2500);
  ok(await C.page.evaluate(() => !window.__T.LEC.key && !!document.querySelector('#view #accountBox') && !document.querySelector('.lec-flow')), 'C, non connecté : le bon code ne suffit pas, l’app demande la connexion');
  const event = user => C.page.evaluate(u => { window.dispatchEvent(new CustomEvent('vocab-cloud', { detail: { type: 'user', user: u } })); }, user);
  await event({ uid: 'u3', email: 'u3@test', name: 'u3' }); await C.page.waitForSelector('.lec-flow', { timeout: 8000 }).catch(() => {});
  ok(await C.page.evaluate(() => !!document.querySelector('.lec-flow')), 'C se connecte : le texte s’ouvre sans retaper le code');
  await event(null); await C.page.waitForTimeout(400);
  ok(await C.page.evaluate(() => !document.querySelector('.lec-flow') && !!document.querySelector('#view #accountBox')), 'C se déconnecte : le texte se referme');
} else console.log('  (CODE=… pour tester aussi l’ouverture des textes)');

await browser.close(); server.close();
console.log(problems.length ? '\n' + problems.length + ' problème(s) :\n - ' + problems.join('\n - ') : '\nTout est bon.');
process.exit(problems.length ? 1 : 0);
