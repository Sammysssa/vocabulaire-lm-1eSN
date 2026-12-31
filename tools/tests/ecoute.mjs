/* Test du suivi de lecture (ecoute/suivi.js), avec des sons simulés : node tools/tests/ecoute.mjs
   À lancer après toute modification de ecoute/. Les mesures sur de vraies voix sont dans docs/pratique/reciter.md. */
import { readFile } from 'node:fs/promises';
import { sons, sonsCoran, mot, lecture, ids, couper, lettre, voix as duree, rythme } from '../../ecoute/suivi.js';
let bad = 0; const ok = (c, m) => { if (!c){ bad++; console.log('✗ ' + m); } };

/* 1. Du texte aux sons. */
const T = { 'كِتَابٌ': 'كiتAبuن كiتAب', 'كِتَابًا': 'كiتAبaن كiتAبA', 'مَدْرَسَةٌ': 'مaدرaسaتuن مaدرaسaه', 'الْقَلَمُ': 'لقaلaمu لقaلaم', 'الشَّمْسُ': 'شaمسu شaمس', 'وَالشَّمْسُ': 'وaشaمسu وaشaمس', 'بِالْقَلَمِ': 'بiلقaلaمi بiلقaلaم',
  'اللَّهُ': 'لAهu لAه', 'لِلَّهِ': 'لiلAهi لiلAه', 'هَذَا': 'هAذA هAذA', 'ذَلِكَ': 'ذAلiكa ذAلiك', 'أُولَئِكَ': 'ءuلAءiكa ءuلAءiك', 'الرَّحْمَنِ': 'رaحمAنi رaحمAن', 'يَقُولُ': 'يaقUلu يaقUل', 'فِي': 'فI فI', 'بَيْتٌ': 'بaيتuن بaيت',
  'كَتَبُوا': 'كaتaبU كaتaبU', 'آمَنَ': 'ءAمaنa ءAمaن', 'هُدًى': 'هuدaن هuدA', 'سَيِّدٌ': 'سaيiدuن سaيiد', 'هُوَ': 'هuوa هU', 'سَأَلَ': 'سaءaلa سaءaل' };
for (const [w, x] of Object.entries(T)){ const m = mot(w); ok(m.plein + ' ' + m.arret === x, w + ' : ' + m.plein + ' ' + m.arret + ' au lieu de ' + x); }
ok(mot('اذْهَبْ').debut === 'ءi' && mot('اكْتُبْ').debut === 'ءu' && mot('الْبَيْتُ').debut === 'ءa', 'alif d’union au début');
ok(sons([['فِي', 'الْبَيْتِ']])[0][0][0] === 'فi', 'فِي devant ال : i court');

/* 2. Le suivi. Une voix simulée : chaque son dure deux images, puis un court silence. */
const P = ['أَكَلَ التَّاجِرُ الدَّجَاجَةَ', 'كَتَبَ الْكَاتِبُ كِتَابًا', 'فَتَحَ الْوَلَدُ الْبَابَ', 'ذَهَبَ الرَّجُلُ إِلَى السُّوقِ'].map(x => x.split(' ')), S = sons(P), M = P.flatMap((l, i) => l.map((w, j) => ({ w, formes: S[i][j] })));
const img = k => { const r = new Float32Array(38).fill(-9); r[k] = -.02; return r; };
const voix = txt => txt.split(' ').flatMap(x => x === '_' ? Array(15).fill(0).map(() => img(0)) : ids(x).flatMap(k => [img(k), img(k), img(0)]));
const dit = L => L.map(i => M[i].formes[0]).join(' '), A = M.map((_, i) => i);
const run = txt => { const L = lecture(M); let vus = []; for (const r of voix(txt)){ L.entendre(r); const e = L.etat(false); if (e.ici >= 0 && e.ici !== vus[vus.length - 1]) vus.push(e.ici); } const d = L.etat(false); return { o: L.etat(true).mots, vus, bout: d.bout }; };
const etats = r => A.map(i => (r.o[i] || { s: 0 }).s).join('');
const n = M.length, un = '1'.repeat(n); let r = run(dit(A) + ' _ _ _');
ok(etats(r) === un, 'lecture juste : ' + etats(r)); ok(r.vus.join() === A.join(), 'surlignage dans l’ordre : ' + r.vus.join()); ok(r.bout, 'fin reconnue après un silence');
r = run('_ ' + dit(A)); ok(r.vus[0] === 0 && etats(r) === un, 'silence avant de commencer');
r = run(dit(A.filter(i => i !== 4))); ok(etats(r) === '1111311111111'.slice(0, n), 'mot sauté : ' + etats(r));
r = run(dit(A.filter(i => i < 3 || i > 5))); ok(etats(r).startsWith('111333111'), 'phrase sautée : ' + etats(r));
r = run(dit([3, 4, 5])); ok(etats(r) === '000111' + '0'.repeat(n - 6), 'commencer au milieu : ' + etats(r));
r = run(dit([0, 1, 2, 3, 4]) + ' _ ' + dit([3, 4, 5, 6, 7, 8, 9, 10, 11, 12])); ok(etats(r) === un, 'phrase reprise du début : ' + etats(r));
r = run(dit([0]) + ' تaت ' + dit(A.slice(1))); ok(etats(r) === un, 'hésitation avant un mot : ' + etats(r));
r = run(dit([0, 1, 2, 3]) + ' مuعaلiمuنA ' + dit(A.slice(5))); ok(r.o[4] && r.o[4].s > 1 && etats(r).replace(/[234]/, '1') === un, 'mot remplacé par un autre : ' + etats(r));
r = run(dit([0, 1, 2]) + ' كaتiبa ' + dit(A.slice(4))); ok(r.o[3].s === 2 && r.o[3].de === 'a' && r.o[3].a === 'i', 'voyelle fausse : ' + JSON.stringify(r.o[3]));
r = run(dit([0]) + ' تAجiرa ' + dit(A.slice(2))); ok(r.o[1].s === 2, 'terminaison fausse : ' + JSON.stringify(r.o[1]));
r = run('ءaكaل تAجiر دaجAجaه كaتaب ءaلكAتiب كiتAبA ' + dit(A.slice(6))); ok(etats(r) === un, 'mot à mot, avec arrêt sur chacun : ' + etats(r));

/* 2 bis. Le Coran : tous les mots de coran.json (lus tels quels, jamais tapés ici) ont des sons, et une récitation juste passe sans alerte. */
/* Rythme : chaque phrase dure autant que dans la voix modèle, une demi-seconde entre deux, et le tout se resserre sur un but. */
{ const R = [{ i: -1, formes: ['ءa'] }, { i: 0, formes: ['بaبa'] }, { i: 0, formes: ['بAبA'] }, { i: 1, formes: ['بu'] }], p = rythme(R, [5, 2]), q = rythme(R, [5, 2], 15), v = x => Math.round(x * 1000) / 1000;
  ok(p[0] === null && p[1].d === 0 && v(p[1].f) === 2 && v(p[2].f) === 5 && p[3].d === 5.5 && v(p[3].f) === 7.5, 'rythme : ' + JSON.stringify(p));
  ok(v(q[3].f) === 15 && v(q[1].f) === 4, 'rythme avec un but : ' + JSON.stringify(q));
  const s = new Float32Array(48000); for (let i = 16000; i < 32000; i++) s[i] = Math.sin(i / 5) * .3; ok(Math.abs(duree(s, 16000) - 1) < .02, 'durée de la voix sans les silences : ' + duree(s, 16000));
  const L = lecture(M), vu = {}; for (const r of voix(dit(A))){ L.entendre(r); const e = L.etat(false); if (e.ici >= 0) vu[e.ici] = e.depuis; }
  let k = 0; const faux = A.filter(i => { const d = Math.max(0, k * 120 - 240); k += ids(M[i].formes[0]).length; return i && Math.abs(vu[i] - d) > 130; }); ok(!faux.length, 'début du mot en cours mal placé : ' + faux.map(i => M[i].w + ' ' + vu[i]).join(', ')); }
const passages = JSON.parse(await readFile(new URL('../../coran.json', import.meta.url), 'utf8')).passages, connus = new Set('|ءبتثجحخدذرزسشصضطظعغفقكلمنهويںaiuAIU~');
for (const p of passages){
  const V = p.versets.map(v => v.split(' ')), C = sonsCoran(V).flatMap((l, i) => l.map((formes, j) => ({ w: V[i][j], formes })));
  for (const m of C) ok(m.formes && m.formes.length && m.formes.every(f => f && [...f].every(c => connus.has(c))) && !/[aiuAIU]{2}/.test(m.formes.join(' ')), p.id + ' : sons de ' + m.w + ' : ' + m.formes);
  const L = lecture(C); for (const r of voix(C.map(m => m.formes[0]).join(' ') + ' _ _ _')) L.entendre(r); const e = L.etat(true).mots;
  ok(C.every((m, i) => e[i] && e[i].s === 1), p.id + ' : récitation juste, mots signalés : ' + C.filter((m, i) => !e[i] || e[i].s !== 1).map(m => m.w).join(' '));
}
const fat = passages.find(p => p.id === 'fatiha').versets.map(v => v.split(' ')), sf = sonsCoran(fat);
ok(sf[5][0].includes('ءiهدiنa') && sf[6][8][0] === 'ضAلIن' && sf[0][2][0] === 'رaحمAنi', 'Al-Fâtiha : ' + [sf[5][0], sf[6][8], sf[0][2]].join(' ; '));

/* 2 ter. Isoler un mot : deux bouffées de voix séparées par un silence ; la place de chaque mot est connue à la fin. */
{ const x = new Float32Array(16000 * 3); for (const [d, f] of [[.5, 1], [1.6, 2.2]]) for (let i = d * 16000; i < f * 16000; i++) x[i] = Math.sin(i / 5) * .4;
  const [a, z] = couper(x, 16000, .7 / .04, 1.8 / .04), [c, e] = couper(x, 16000, 1.8 / .04, -1);
  ok(a > .4 && a <= .5 && z >= 1 && z <= 1.12 && c > 1.5 && c <= 1.6 && e >= 2.2 && e < 2.34, 'mots isolés : ' + [a, z, c, e].join(' ')); 
  const o = run(dit(A) + ' _ _ _').o; ok(A.every(i => o[i].d >= 0 && (i === n - 1 ? o[i].z === -1 : o[i].z > o[i].d)), 'place de chaque mot dans le son'); }

/* 2 quater. La lettre en cause dans le mot écrit, et le mot tel qu'entendu. */
{ const L = (w, f, i, a) => { const r = lettre(w, f, i, a); return r && [r.av, r.l, r.ap, r.autre].join('|'); };
  ok(L('صَغِيرًا', 'صaغIرA', 0, 'س') === '|صَ|غِيرًا|سَ', 'lettre : ' + L('صَغِيرًا', 'صaغIرA', 0, 'س'));
  ok(L('عُمَرُ', 'عuمaر', 1, 'a') === '|عُ|مَرُ|عَ' && L('الشَّمْسُ', 'ءaشaمس', 3, 'i') === 'ال|شَّ|مْسُ|شِّ', 'voyelle en cause');
  ok(L('اللَّهِ', 'لAه', 2, 'ح') === 'اللَّ|هِ||' && L('الشَّمْسُ', 'ءaشaمس', 1, 'i') === null, 'nom d’Allah jamais déformé, son non écrit ignoré'); }

/* 3. Les fichiers annoncés dans l'app existent, avec la bonne taille ; le modèle est l'original. */
const root = new URL('../../', import.meta.url), app = await readFile(new URL('app.js', root), 'utf8'), list = eval('(' + /const REC_FILES = (\{[^}]*\})/.exec(app)[1] + ')');
for (const [f, size] of Object.entries(list)){ const b = await readFile(new URL(f, root)).catch(() => null); ok(b && b.length === size, f + ' : ' + (b ? b.length : 'absent') + ' au lieu de ' + size); }
const { createHash } = await import('node:crypto'), fiche = JSON.parse(await readFile(new URL('ecoute/modele.json', root))); ok(createHash('sha256').update(await readFile(new URL('ecoute/modele.onnx', root))).digest('hex') === fiche.sha256, 'empreinte du modèle');
console.log(bad ? bad + ' erreur(s).' : 'Tout est bon.'); process.exit(bad ? 1 : 0);
