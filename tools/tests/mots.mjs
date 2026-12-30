/* Toucher un mot, et la liste personnelle : le parcours d'un élève connecté, de bout en bout (faux compte, rien n'est envoyé).
     npm install --no-save playwright   (ou CHROMIUM=<chemin d'un navigateur déjà installé>)
     node tools/tests/mots.mjs                      CODE=XXXXX-XXXXX pour vérifier aussi le texte du livre
     VUES=<dossier> SOMBRE=1 LARGEUR=360            pour garder des captures */
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path'; import { fileURLToPath } from 'node:url'; import { chromium } from 'playwright';
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), { CHROMIUM, CODE, VUES, SOMBRE, LARGEUR = '375' } = process.env;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp4': 'audio/mp4', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.webmanifest': 'application/manifest+json' };
const FAUX = `window.__envois=[];window.VocabCloud={saveLeaderboard:()=>Promise.resolve(),saveProfile:()=>Promise.resolve(),isAdmin:()=>Promise.resolve(false),pushSessions:()=>Promise.resolve(),pushSession:()=>Promise.resolve(),pushProgress:p=>{window.__envois.push(p);return Promise.resolve()}};
setTimeout(()=>{const e=d=>window.dispatchEvent(new CustomEvent('vocab-cloud',{detail:d}));window.__cloud=e;e({type:'ready'});e({type:'user',user:{uid:'moi',email:'a@b.c',name:'Élève'}});e({type:'progress',progress:{},resetAt:0,profile:null});},50)`;
const srv = createServer(async (q, r) => { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^[\\/]+/, '') || 'index.html'; try { const b = p === 'cloud.js' ? FAUX : await readFile(join(ROOT, p)); r.writeHead(200, { 'Content-Type': T[extname(p)] || 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise(ok => srv.listen(0, ok)); const url = `http://localhost:${srv.address().port}/index.html`;
const nav = await chromium.launch(Object.assign({ args: ['--autoplay-policy=no-user-gesture-required'] }, CHROMIUM ? { executablePath: CHROMIUM } : {}));
const ctx = await nav.newContext({ viewport: { width: +LARGEUR, height: 740 }, deviceScaleFactor: 1.5, colorScheme: SOMBRE ? 'dark' : 'light', hasTouch: true, isMobile: true, serviceWorkers: 'block' });
await ctx.route(/everyayah|gstatic|googleapis/, r => r.abort());
const p = await ctx.newPage(), err = []; p.on('pageerror', e => err.push(String(e)));
await p.addInitScript(() => { window.__sons = []; const jouer = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function(){ window.__sons.push(this.src); return jouer.call(this); }; localStorage.setItem('vocab-arabe-announce-seen', '2026-12-v124'); localStorage.setItem('vocab-arabe-welcome', '1'); });
let rate = 0, n = 0; const ok = (c, m) => { if (!c) rate++; console.log((c ? '  ok   ' : '  RATÉ ') + m); };
const vue = async (nom, tout) => { if (VUES) await p.screenshot({ path: join(VUES, String(++n).padStart(2, '0') + '-' + nom + '.png'), fullPage: !!tout }); };
const aller = async h => { await p.evaluate(x => { location.hash = ''; location.hash = x; }, h); await p.waitForTimeout(250); };
const texte = s => p.locator(s).first().innerText(), nb = s => p.locator(s).count();
const mot = (f, dans = '') => p.locator(dans + ' .mot', { hasText: f }).first();

await p.goto(url); await p.waitForSelector('.today'); await p.waitForFunction(() => window.__cloud);
console.log('Hadith');
await aller('grammaire-arkan'); await p.waitForSelector('.arlines .mot');
ok(await p.evaluate(() => [...document.querySelectorAll('.arl-box')].every(b => [...b.querySelectorAll('.arline-ar')].every(l => !l.querySelector('.mot') || [...l.childNodes].every(x => x.nodeType === 3 ? !x.data.trim() : x.matches('.mot'))))), 'chaque mot du hadith se touche');
ok(await nb('.arline.has-audio') === 10, 'chaque ligne a son bouton d’écoute'); await vue('hadith', true);
await mot('تَشْهَدَ').click(); await p.waitForSelector('#motSheet');
ok(/que tu attestes/.test(await texte('#motSheet')) && /attester, témoigner/.test(await texte('#motSheet')), 'le sens ici et la forme de base'); ok(await nb('#motSheet .ms-son') === 1 && await p.evaluate(() => window.__sons.length === 1), 'le mot touché se fait entendre'); await p.waitForTimeout(250); await vue('fiche');
await p.click('[data-action=mot-add]');
ok(/bonus/i.test(await texte('#motSheet .perso-chip')) && await nb('.mot.mine') === 1, 'ajouté, marqué bonus, souligné dans le texte'); await vue('ajoute');
await p.waitForTimeout(1700); ok(await p.evaluate(() => window.__envois.some(x => x['l-shahida'] && x['l-shahida'].p && x['l-shahida'].p.on === 1)), 'envoyé avec la progression');
await mot('رَسُولُ').click(); ok(/Vocabulaire de la classe, semaine 5/.test(await texte('#motSheet')) && !(await nb('[data-action=mot-add]')), 'un mot de la classe ne s’ajoute pas'); await vue('mot-classe');
await p.keyboard.press('Escape'); ok(!(await nb('#motSheet')), 'Échap ferme la fiche');
await mot('أَنْ').click(); await p.click('[data-action=mot-add]'); await mot('الصَّلَاةَ').click(); await p.click('[data-action=mot-add]');
await p.click('h1'); ok(!(await nb('#motSheet')), 'toucher ailleurs ferme la fiche');
console.log('Écoute du hadith');
if (await p.evaluate(() => fetch('audio/arkan-2.mp4').then(r => r.ok))) {
  await p.click('[data-action=arl-play][data-mode=tout]'); await p.waitForSelector('.arline.now'); ok(/Ligne 1 sur 5/.test(await texte('.arl-msg')), 'la ligne en cours s’allume'); await vue('ecoute');
  await p.click('.arline:nth-child(3) .icon-btn'); await p.waitForTimeout(300); ok(!(await nb('.arline.now')) && /Écouter tout/.test(await texte('.arl-tools')), 'un autre son arrête la lecture suivie');
  await p.click('[data-action=arl-play][data-mode=repete]'); await p.waitForFunction(() => /À toi/.test(document.querySelector('.arl-msg').textContent), null, { timeout: 20000 }); ok(true, 'un silence pour répéter');
  await p.waitForFunction(() => /Ligne 2/.test(document.querySelector('.arl-msg').textContent), null, { timeout: 25000 }); ok(true, 'puis la ligne suivante');
  await p.evaluate(() => window.__cloud({ type: 'progress', progress: {}, resetAt: 0, profile: null })); await p.waitForTimeout(200);
  await aller('reviser'); ok(await p.evaluate(() => !document.querySelector('.arline')), 'quitter la page arrête l’écoute');
} else console.log('  (sons du hadith absents)');
console.log('Liste personnelle');
await p.click('.tabs [data-tab=list]'); await p.click('[data-week=perso]'); await p.waitForSelector('.perso-week');
ok(await nb('.perso-week .row') === 3, 'trois mots dans « Ma liste personnelle »'); ok(await p.evaluate(() => { document.querySelector('.week-chips [data-week]:not([data-week=perso])').click(); const c = document.querySelectorAll('.week:not(.perso-week) .row'), ok = c.length && ![...c].some(x => x.dataset.id.startsWith('l-')); document.querySelector('[data-week=perso]').click(); return ok; }), 'aucun dans les semaines de la classe'); await vue('liste');
await p.click('.perso-week .row'); await p.waitForSelector('.perso-box'); ok(/Les piliers de l’islam/.test(await texte('.perso-box')) && await nb('.sheet-meta .perso-chip') === 1, 'la fiche dit d’où vient le mot, et qu’il est personnel'); await vue('fiche-mot', true);
await p.click('[data-action=close-detail]'); await p.click('.perso-week [data-action=review-week]'); await p.waitForSelector('.today');
ok(/Ma liste personnelle/.test(await texte('.tune summary')), 'réviser seulement sa liste'); ok(/^6\s+cartes/.test(await texte('.today-n')), 'trois mots, deux sens : six cartes'); await vue('accueil-perso');
await p.click('[data-action=start-srs]'); ok(await nb('.card .perso-chip') === 1, 'la carte porte l’étiquette'); await p.click('.answer-bar [data-action=reveal]'); await vue('carte');
await p.click('[data-r=good]'); await p.click('[data-action=quit]');
const file = await p.evaluate(() => JSON.parse(localStorage.getItem('vocab-arabe-history-v1') || localStorage.getItem('vocab-arabe-history') || '[]').at(-1)); ok(file && file.perso === 1, 'la séance note la bonne réponse hors classement');
await aller('reviser'); ok(/dont \d de ta liste perso/.test(await texte('.today-n')), 'la révision du jour annonce les mots personnels'); await vue('accueil');
await aller('examen'); const q = await texte('.lead'); ok(!/perso/.test(q), 'l’examen de la classe ne les compte pas : ' + q.trim());
console.log('Phrases des leçons');
await aller('grammaire-phrase'); await p.waitForSelector('.svo .mot'); ok(await p.evaluate(() => [...document.querySelectorAll('.svo .svo-w')].every(w => w.querySelector('.mot'))), 'chaque mot des phrases se touche');
await mot('أَكَلَتِ', '.svo').click(); ok(/elle a mangé/i.test(await texte('#motSheet .ms-s')), 'forme conjuguée reconnue : ' + await texte('#motSheet .ms-s')); await vue('phrase'); await p.keyboard.press('Escape');
const phrases = await p.evaluate(async () => (await (await fetch('grammar.json')).json()).traduction.phrases.map(x => x.ar));
await aller('traduction'); await p.waitForTimeout(200); await vue('traduction');
if (CODE) {
  console.log('Texte du livre'); await aller('lecture-a3-t1'); await p.waitForSelector('#classeForm'); await p.fill('#classeCode', CODE); await p.click('#classeForm button'); await p.waitForSelector('.lec-flow', { timeout: 30000 });
  await p.click('[data-name=lectab][data-value=comprendre]'); await p.waitForSelector('.lec-ar .mot');
  ok(await p.evaluate(() => [...document.querySelectorAll('.lec-ar')].every(l => !/[\u0621-\u064A]/.test([...l.childNodes].map(x => x.nodeType === 3 ? x.data : x.matches('.np') ? [...x.childNodes].filter(y => y.nodeType === 3).map(y => y.data).join('') : '').join('')))), 'chaque mot du texte se touche'); await vue('texte');
  await mot('أَبُوهُ', '.lec-list').click(); ok(/son père/.test(await texte('.ms-s')), 'sens ici : ' + await texte('.ms-s')); ok(/^blob:/.test(await p.evaluate(() => window.__sons.at(-1))), 'son du mot, chiffré avec le texte');
  ok(await p.evaluate(() => [...document.querySelectorAll('.lec-list .mot')].every(b => { const n = window.__sons.length; b.click(); const x = window.__sons.length > n; b.click(); return x; })), 'chaque mot du texte a un son'); await mot('أَبُوهُ', '.lec-list').click(); await p.waitForTimeout(300); await vue('texte-mot'); await p.click('[data-action=mot-add]');
  await p.click('[data-name=lectab][data-value=reciter]'); await p.waitForTimeout(300); ok(!(await nb('#motSheet')), 'changer d’onglet ferme la fiche');
  await p.click('.tabs [data-tab=list]'); await p.click('[data-week=perso]'); await p.waitForSelector('.perso-week'); ok(await nb('.perso-week .row') === 4, 'ajouté depuis le texte');
}
console.log('Retirer, et suivre le compte');
await p.click('.tabs [data-tab=list]'); await p.click('.perso-week .row >> nth=-1'); await p.click('[data-action=perso-off]'); await p.waitForTimeout(150);
ok(await nb('.perso-week .row') === (CODE ? 3 : 2), 'mot retiré');
await p.evaluate(() => window.__cloud({ type: 'progress', progress: { 'l-bayt': { p: { due: 0, last: Date.now(), on: 1, src: 'test' } }, 'l-an': { p: { due: 0, last: Date.now() + 5, on: 0 } } }, resetAt: 0, profile: null })); await p.waitForTimeout(300);
await p.click('.tabs [data-tab=review]'); await p.click('.tabs [data-tab=list]'); const ids = await p.evaluate(() => [...document.querySelectorAll('.perso-week .row')].map(x => x.dataset.id));
ok(ids.includes('l-bayt') && !ids.includes('l-an'), 'un ajout et un retrait faits sur un autre appareil arrivent ici : ' + ids.join(', '));
console.log('Coran : comprendre');
for (const h of ['fatiha', 'nas', 'naba-1']){ await aller('comprendre-' + h); await p.waitForSelector('.lec-ar.cor .mot'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), h + ' : rien ne déborde'); await vue('coran-' + h, true); }
await aller('comprendre-fatiha'); const auCoran = i => p.locator('.lec-list li:nth-child(5) .mot').nth(i);      /* par position : jamais de verset tapé à la main */
await auCoran(1).click(); await p.waitForSelector('#motSheet'); ok(/nous adorons/.test(await texte('.ms-s')) && /adorer/.test(await texte('.ms-base')), 'sens ici et forme de base'); await p.waitForTimeout(250); await vue('coran-mot');
await p.click('[data-action=mot-add]'); ok(await nb('.lec-ar .mot.mine') === 1, 'ajouté depuis la sourate');
await auCoran(0).click(); ok(!(await nb('[data-action=mot-add]')), 'un mot sans fiche montre seulement son sens'); await p.keyboard.press('Escape');
await p.click('.lec-list li:nth-child(4) .mot >> nth=1'); ok(/Vocabulaire de la classe/.test(await texte('#motSheet')), 'un mot de la classe est reconnu');
await p.click('[data-name=cortab][data-value=ecouter]'); await p.waitForTimeout(200); ok(!(await nb('#motSheet')) && await nb('.cor-text .ay') === 7, 'changer d’onglet ferme la fiche, « Écouter » est intact');
await p.click('.tabs [data-tab=list]'); await p.click('[data-week=perso]'); await p.click('.row[data-id=l-abada]'); ok(/Sourate Al-Fâtiha/.test(await texte('.perso-box')), 'la fiche dit de quelle sourate vient le mot'); await vue('coran-fiche', true);
await aller('grammaire-waqf'); await p.waitForSelector('.sign-verse mark .mot'); await p.click('.sign-verse mark .mot'); ok(await nb('#motSheet') === 1, 'les versets des signes d’arrêt se touchent aussi'); await p.keyboard.press('Escape'); await vue('signes', true);
ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rien ne déborde'); ok(!err.length, 'aucune erreur ' + err.join(' ; '));
await nav.close(); srv.close(); console.log(rate ? rate + ' point(s) à corriger.' : 'Tout est bon.'); process.exit(rate ? 1 : 0);
