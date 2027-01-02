/* Les contenus en préparation (lecture/plus.bin) : invisibles sans la clé, ouverts par leur lien sur un compte connecté, à part de tout le reste.
   Faux compte et lot inventé, rien n'est envoyé.
     node tools/tests/avance.mjs          CHROMIUM=<chemin> si besoin ; VUES=<dossier> SOMBRE=1 LARGEUR=360 pour des captures
     CODE=… node tools/tests/avance.mjs   le vrai lot : chaque lien s'ouvre, chaque mot touché a un son (MUET=1 : l'accepter) */
import { createServer } from 'node:http'; import { readFile, writeFile, mkdir, mkdtemp, copyFile } from 'node:fs/promises'; import { execFileSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { extname, join, normalize } from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), { CHROMIUM, VUES, SOMBRE, LARGEUR = '375', MUET } = process.env, REEL = !!process.env.CODE, CODE = process.env.CODE || 'ESSAI2-ESSAI2-ESSAI2-ESSAI2';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp4': 'audio/mp4', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json' };
const tmp = await mkdtemp(join(tmpdir(), 'lot-')); let bin = join(ROOT, 'lecture/plus.bin');
if (!REEL){
  await mkdir(join(tmp, 'sons')); await copyFile(join(ROOT, 'audio/s1-kitab.mp4'), join(tmp, 'sons/un.mp4')); const cor = JSON.parse(await readFile(join(ROOT, 'coran.json'), 'utf8')).passages.find(p => p.id === 'nas');
  const mots = [['x-un', 'قَلَمٌ', 'un stylo'], ['x-deux', 'وَرَقَةٌ', 'une feuille'], ['x-trois', 'طَاوِلَةٌ', 'une table'], ['s1-kitab', 'كِتَابٌ', 'un livre']].map(([id, ar, fr]) => ({ id, ar, fr, type: 'nom', audio: 'av/un.mp4' })); mots.push({ id: 'x-bonus', ar: 'دَرْسٌ', fr: 'leçon', type: 'nom' });   /* déjà dans lexique.json, donc « bonus » pour les autres */
  await writeFile(join(tmp, 'lot.json'), JSON.stringify({ note: 'Essai.', mots, lexique: [{ id: 'l-essai', ar: 'بُسْتَانٌ', fr: 'un verger', type: 'nom', audio: 'av/un.mp4' }], formes: { 'الْبُسْتَانُ': 'av/un.mp4' }, fiches: {}, passages: [{ ...cor, id: 'essai', credit: 'Essai de crédit' }],
    textes: [{ id: 'essai', livre: 'Essai', court: 'Texte d’essai', titre: 'نَصٌّ', fr: 'Essai', semaine: 11, objectif: 60, para: [], notes: [], urls: ['av/un.mp4'], motsSons: { 'كَبُرَ': 'av/un.mp4' }, phrases: [{ ar: 'كَبُرَ الْبُسْتَانُ', fr: 'Essai.', m: [['كَبُرَ', '', 'a grandi', ''], ['الْبُسْتَانُ', 'بُسْتَانٌ', 'le verger', 'l-essai'], '.'] }] }],
    lecons: [{ id: 'essai', section: 'tarbiya', week: 11, title: 'Leçon d’essai', short: 'Essai', subtitle: 'Essai', intro: 'Essai.', blocks: [{ type: 'arlines', listen: true, lines: [{ ar: 'الْبُسْتَانُ', fr: 'Le verger', audio: 'av/un.mp4', mots: [['الْبُسْتَانُ', 'l-essai', 'le verger']] }] }], retenir: [{ week: 11, text: 'Essai.' }] }],
    regles: [1, 2, 3, 4].map(i => ({ lesson: 'essai', q: 'Question ' + i, a: 'Oui', wrong: ['Non', 'Peut-être', 'Jamais'], why: 'Essai.' })),
    items: [['essai-c', '#coran-essai'], ['essai-t', '#lecture-essai'], ['essai-l', '#grammaire-essai'], ['essai-v', '#avance'], ['deja', '#coran-nas']].map(([id, lien]) => ({ id, titre: id, detail: 'Essai', lien, lienTexte: 'Ouvrir' })) }));
  bin = join(tmp, 'plus.bin'); execFileSync('node', [join(ROOT, 'tools/avance.mjs'), tmp], { env: { ...process.env, CODE, FICHIER: bin }, stdio: 'inherit' });
}
const FAUX = `window.__envois=[];window.__profils=[];window.__classement=[];window.VocabCloud={saveLeaderboard:(...a)=>{window.__classement.push(a);return Promise.resolve()},saveProfile:p=>{window.__profils.push(p);return Promise.resolve()},isAdmin:()=>Promise.resolve(false),pushSessions:()=>Promise.resolve(),pushSession:()=>Promise.resolve(),pushProgress:p=>{window.__envois.push(p);return Promise.resolve()}};
window.__cloud=d=>window.dispatchEvent(new CustomEvent('vocab-cloud',{detail:d}));window.__entrer=(uid,profile,progress={})=>{__cloud({type:'user',user:{uid,email:uid+'@b.c',name:uid}});__cloud({type:'progress',progress,resetAt:0,profile});};
setTimeout(()=>{__cloud({type:'ready'});const c=sessionStorage.getItem('compte');if(c){const[u,pr,pg]=JSON.parse(c);__entrer(u,pr,pg)}else __cloud({type:'user',user:null});},50)`;
const lus = []; const srv = createServer(async (q, r) => { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^[\\/]+/, '') || 'index.html'; if (/plus/.test(p)) lus.push(p); try { const b = p === 'cloud.js' ? FAUX : await readFile(p === join('lecture', 'plus.bin') ? bin : join(ROOT, p)); r.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(ok => srv.listen(0, ok)); const url = `http://localhost:${srv.address().port}/index.html`;
const nav = await chromium.launch(Object.assign({ args: ['--autoplay-policy=no-user-gesture-required'] }, CHROMIUM ? { executablePath: CHROMIUM } : {}));
let rate = 0, n = 0; const ok = (c, m) => { if (!c) rate++; console.log((c ? '  ok   ' : '  RATÉ ') + m); }, err = [];
const page = async () => { const ctx = await nav.newContext({ viewport: { width: +LARGEUR, height: 740 }, deviceScaleFactor: VUES ? 2 : 1, colorScheme: SOMBRE ? 'dark' : 'light', hasTouch: true, isMobile: true, serviceWorkers: 'block' }); await ctx.route(/everyayah|gstatic|googleapis/, r => r.abort()); const p = await ctx.newPage(); p.on('pageerror', e => err.push(String(e)));
  await p.addInitScript(() => { if (location.protocol === 'about:') return; window.__sons = []; const j = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function(){ window.__sons.push(this.src); return j.call(this); }; localStorage.setItem('vocab-arabe-announce-seen', '2026-12-v124'); localStorage.setItem('vocab-arabe-welcome', '1'); }); return p; };
const ouvrir = async (p, compte, h = '') => { await p.goto('about:blank'); await p.goto(url); await p.evaluate(c => c ? sessionStorage.setItem('compte', JSON.stringify(c)) : sessionStorage.removeItem('compte'), compte); await p.goto('about:blank'); await p.goto(url + h); await p.waitForFunction(() => window.__cloud && document.querySelector('#view, main')); await p.waitForTimeout(700); };
let p = await page();
const aller = async h => { await p.evaluate(x => { location.hash = ''; location.hash = x; }, h); await p.waitForTimeout(350); }, nb = s => p.locator(s).count(), txt = s => p.locator(s).first().innerText();
const vue = async (nom, tout) => { if (VUES) await p.screenshot({ path: join(VUES, String(++n).padStart(2, '0') + '-' + nom + '.png'), fullPage: !!tout }); };
const rien = async quoi => { await aller('reviser'); const a = await nb('.avance'); await p.click('.tabs [data-tab=list]'); const b = await nb('[data-week=avance]'); await aller('coran'); const c = await p.locator('main').innerText(); await aller('avance'); ok(!a && !b && !/En avance/.test(c) && !(await nb('.avance')), quoi); };

console.log('Sans la clé');
await ouvrir(p, ['autre', null]); await rien('un autre élève ne voit rien'); ok(!lus.length, 'et son téléphone ne télécharge rien');
await ouvrir(p, ['autre', null], '#avance-ABCDEF-ABCDEF-ABCDEF-ABCDEF'); await p.waitForTimeout(1500); await rien('un mauvais code n’ouvre rien');
ok(await p.evaluate(() => !localStorage.getItem('vocab-arabe-plus') && !window.__profils.some(x => x && x.avance)), 'et rien n’est gardé');
console.log('Le lien, avant la connexion');
await ouvrir(p, null, '#avance-' + CODE); ok(!(await nb('.avance')), 'déconnecté : rien ne s’ouvre'); ok(!(await p.evaluate(() => location.href + history.length)).includes(CODE), 'le code quitte l’adresse');
await p.evaluate(() => __entrer('moi', null)); await p.waitForSelector('.avance', { timeout: 15000 }).catch(() => {}); ok(await nb('.avance') === 1, 'après la connexion : ouvert'); await p.waitForTimeout(300);
const cle = await p.evaluate(() => localStorage.getItem('vocab-arabe-plus')); ok(!!cle && await p.evaluate(k => window.__profils.some(x => x.avance === k), cle), 'la clé est rangée dans le compte');
await vue('accueil', true);
const liens = await p.evaluate(() => [...document.querySelectorAll('.avance .dv-link')].map(a => a.getAttribute('href'))); ok(liens.length > 3 && !liens.includes('#coran-nas'), 'la suite du programme, sans ce qui est déjà dans les devoirs : ' + liens.length);
await p.locator('.avance .dv-check').first().click(); await p.waitForTimeout(1800); ok(await p.evaluate(() => document.querySelector('.avance .dv-check').getAttribute('aria-checked') === 'true' && window.__envois.some(x => Object.keys(x).some(k => k.startsWith('d:avance:')))), 'coché, et gardé avec le compte');
console.log('À part du reste');
const classe = JSON.parse(await readFile(join(ROOT, 'words.json'), 'utf8')), nClasse = (Array.isArray(classe) ? classe : classe.words).length;
await p.click('.tabs [data-tab=list]'); await p.click('[data-week=avance]'); await p.waitForTimeout(200); const nAv = await nb('.week .row'); ok(nAv >= 3, 'la liste « En avance » : ' + nAv + ' mots'); if (!REEL) ok(nAv === 4, 'un mot déjà publié pour la classe n’y est plus'); await vue('liste');
await p.click('.week .row'); await p.waitForTimeout(200); ok(/En avance/.test(await txt('.sheet-meta')), 'la fiche le dit'); await vue('fiche', true); await p.click('[data-action=close-detail]');
await p.click('[data-action=review-week]'); await p.waitForSelector('.today'); ok(/En avance/.test(await txt('.tune summary')), 'réviser seulement ces mots'); await vue('reviser');
await p.click('[data-action=start-srs]'); ok(await nb('.card .perso-chip') === 1, 'la carte porte l’étiquette'); await p.click('.answer-bar [data-action=reveal]'); await vue('carte'); await p.click('[data-r=good]'); await p.click('[data-action=quit]');
const h = await p.evaluate(() => JSON.parse(localStorage.getItem('vocab-arabe-history-v1') || localStorage.getItem('vocab-arabe-history') || '[]').at(-1)); ok(h && h.perso === 1, 'sans points au classement');
await p.evaluate(() => { const t = document.querySelector('.tune'); if (t) t.open = true; }); await p.evaluate(() => { const s = [...document.querySelectorAll('select')].find(x => [...x.options].some(o => o.value === 'avance')); s.value = 'all'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(200);
await p.click('[data-action=start-srs]'); ok(!(await nb('.card .perso-chip')), 'la révision du jour n’en contient pas'); await p.click('[data-action=quit]');
await p.click('.tabs [data-tab=grammar]').catch(() => {}); await p.waitForTimeout(200); for (const l of liens.filter(x => /^#grammaire/.test(x))) ok(!(await nb('[data-id="' + l.slice(11) + '"]')), 'la leçon n’est pas dans la liste des leçons');
console.log('Chaque lien');
for (const l of liens){
  await aller(l.slice(1)); await p.waitForTimeout(300); const id = l.replace(/^#\w+-?/, '');
  if (/^#coran/.test(l)){ await p.click('[data-name=cortab][data-value=comprendre]').catch(() => {}); await p.waitForTimeout(200); ok(await nb('.mot') > 3 && !/QuranEnc\.com<\/a>/.test(await p.innerHTML('main')), id + ' : verset par verset, avec sa propre source'); await vue('coran-' + id, true); }
  else if (/^#lecture/.test(l)){ ok(await nb('.lec-flow .ph') > 0, id + ' : le texte s’affiche sans code de classe'); await vue('texte', true); await p.click('[data-name=lectab][data-value=comprendre]'); await p.waitForTimeout(200); await vue('texte-sens', true); }
  else if (/^#grammaire/.test(l)){ await vue('lecon', true); }
  else { ok(await nb('.week .row') === nAv, 'la liste de mots'); continue; }
  const muets = await p.evaluate(async cor => { const out = [], a = [...document.querySelectorAll('main .mot')]; for (const b of a){ b.click(); await new Promise(r => setTimeout(r, 30)); const s = document.querySelector('#motSheet'); if (!s) out.push('pas de fiche : ' + b.textContent); else if (cor ? !s.querySelector('.ms-s').textContent.trim() : (!s.querySelector('[data-action=lplay],[data-action=speak]') && !/[ﷺ]/.test(b.textContent))) out.push(b.textContent); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); } return [a.length, out]; }, /^#coran/.test(l));
  ok(muets[0] > 0 && (MUET || !muets[1].length), id + ' : ' + muets[0] + ' mots touchés' + (muets[1].length ? ', sans son : ' + muets[1].join(' ') : ''));
  if (/^#grammaire/.test(l)){ const b = p.locator('[data-action=lesson-train]').first(); ok(await b.count() === 1, 'la leçon a ses exercices'); if (await b.count()){ await b.click(); await p.waitForTimeout(300); ok(await nb('[data-action=quit]') === 1 && !/ sur [1-3]$/.test((await txt('.session-top .count')).trim()), 'et ils s’ouvrent : ' + await txt('.session-top .count')); await vue('exercice'); await p.click('[data-action=quit]'); } }
}
if (!REEL){ console.log('Un mot bonus entré dans le vocabulaire'); const bonus = { 'l-dars': { p: { on: 1, due: 0, last: 5 }, arfr: { due: Date.now() + 9e8, last: 5, reps: 3, ivl: 9 } } }, lire = () => p.evaluate(() => [document.querySelectorAll('[data-week=perso]').length, document.querySelector('[data-week=avance]') ? 1 : 0]);
  p = await page(); await ouvrir(p, ['autre', null, bonus]); await p.click('.tabs [data-tab=list]'); ok((await lire()).join() === '1,0', 'sans la clé : il reste bonus'); await p.click('[data-week=perso]'); await p.click('.week .row'); ok(/bonus/.test(await txt('.sheet-meta')), 'avec son étiquette');
  p = await page(); await ouvrir(p, ['moi', { avance: cle }, bonus]); await p.waitForTimeout(500); await p.click('.tabs [data-tab=list]'); ok((await lire()).join() === '0,1', 'avec la clé : il quitte la liste personnelle');
  await p.click('[data-week=avance]'); await p.locator('.week .row', { hasText: 'دَرْسٌ' }).click(); ok(!/bonus/.test(await txt('.sheet-meta')) && !(await nb('.perso-box')), 'il n’est plus marqué bonus'); ok((await p.locator('main').innerText()).split('pas encore révisé').length === 2, 'et garde sa progression'); await vue('ancien-bonus'); }
console.log('Le compte');
await ouvrir(p, ['moi', { avance: cle }]); ok(await nb('.avance') === 1, 'toujours là au retour');
await p.evaluate(() => { __cloud({ type: 'user', user: null }); }); await p.waitForTimeout(400); await rien('déconnecté : tout disparaît');
p = await page(); await ouvrir(p, ['moi', { avance: cle }]); await p.waitForTimeout(600); ok(await nb('.avance') === 1, 'un autre appareil, même compte : ouvert sans code');
await p.evaluate(() => { __entrer('autre', null); }); await p.waitForTimeout(500); await rien('un autre compte sur cet appareil : rien');
ok(!err.length, 'aucune erreur' + (err.length ? ' : ' + err.join(' | ') : '')); await nav.close(); srv.close(); console.log(rate ? rate + ' à corriger' : 'Tout est bon'); process.exit(rate ? 1 : 0);
