/* Suivre une lecture à voix haute, mot à mot. Sans dépendance : testé par tools/tests/ecoute.mjs.
   1. sons()      : du texte arabe vocalisé vers les sons attendus, avec toutes les façons admises de dire un mot
                    (lié au suivant, arrêt en soukoun, reprise après une pause, avec ou sans voyelle finale) ;
   2. suiveur()   : le meilleur chemin (Viterbi) dans ce texte, image par image (40 ms). Entre deux mots, on peut
                    enchaîner, sauter, revenir en arrière, ou dire autre chose (hésitation, mot faux) ;
   3. juger()     : le mot dit ressemble-t-il plus au mot écrit, ou au même mot avec un son changé ?
   Les sons sont ceux du modèle (inventaire « tilawa-atomic-v3 ») : une consonne doublée = un seul signe,
   a i u voyelles courtes, A I U longues, ء pour toute hamza. */

/* ---------- 1. Du texte aux sons ---------- */
const VOW = { '\u064E': 'a', '\u0650': 'i', '\u064F': 'u' }, TAN = { '\u064B': 'a', '\u064D': 'i', '\u064C': 'u' };
const LONG = { a: 'A', i: 'I', u: 'U' }, SHORT = { A: 'a', I: 'i', U: 'u' }, SUN = 'تثدذرزسشصضطظلن';
const CONS = { 'أ': 'ء', 'إ': 'ء', 'ؤ': 'ء', 'ئ': 'ء', 'ة': 'ت' }, SK = '\u0652', SH = '\u0651', DAG = '\u0670';
const MARKS = /[\u064B-\u0652\u0670]/;
export const nu = s => s.replace(/[\u064B-\u0652\u0670]/g, '');
/* Un alif long se prononce sans s'écrire dans quelques mots : هَذَا، ذَلِكَ، لَكِنْ، أُولَئِكَ، الرَّحْمَنِ، إِلَهٌ. Le nombre : groupes à compter. */
const HIDDEN = [[/^([وفبلك]?)(ه)(ذا|ذه|ذان|ذين|ؤلاء)$/, 2], [/^([وف]?[بلك]?)(ذ)(لك|لكم)$/, 2], [/^([وف]?)(ل)(كن|كنه|كنها|كنهم|كني|كنا)$/, 2], [/^([وف]?)(أول)(ئك)$/, 2], [/^([وفب]?ا?ل?رحم)()(ن)$/, 1], [/^([وفبلأ]?إل)()(ه|هي|هنا|هكم|هه)$/, 1]];
const uniq = x => [...new Set(x.filter(Boolean))];
export function mot(w){
  const L = []; for (const c of w) if (MARKS.test(c)){ if (L.length) L[L.length - 1].m += c; } else if (/[\u0621-\u064A]/.test(c) && c !== 'ـ') L.push({ c, m: '' });
  if (!L.length) return null;
  const B = L.map(x => x.c).join(''), allah = /^([وفبت]?ا?ل?لل?ه|ل?لله)$/.test(B) && B.includes('لله') || B === 'لله' || /^[وف]?لله$/.test(B);
  let hid = -1; for (const [re, g] of HIDDEN){ const m = re.exec(B); if (m){ hid = m[1].length + (g === 2 ? m[2].length : 0) - 1; break; } }
  let out = '', debut = '', wasl = false, i = 0, tail = '', arret = null;
  const pre = L.length > 2 && L[1].c === 'ا' && !L[1].m && 'وفبك'.includes(L[0].c) && VOW[L[0].m] && (L[2].c === 'ل' || L[2].m.includes(SK)) ? 1 : 0;
  if (L[0].c === 'ا'){                                   /* alif d'union : article, ou ابْن، اذْهَبْ */
    wasl = true; i = 1;
    debut = 'ء' + (VOW[L[0].m] || (L[1] && L[1].c === 'ل' && !VOW[L[1].m] ? 'a' : L[2] && L[2].m.includes('\u064F') ? 'u' : 'i'));
  }
  for (; i < L.length; i++){
    if (pre && i === 1) continue;
    const { c, m } = L[i], prev = out.slice(-1), last = i === L.length - 1, sh = m.includes(SH), v = [...m].map(x => VOW[x]).find(Boolean), t = [...m].map(x => TAN[x]).find(Boolean);
    if (c === 'آ'){ out += 'ءA'; continue; }
    if (c === 'ا' || c === 'ى'){
      if (t){ tail = 'n'; if (prev === 'a') out = out.slice(0, -1); arret = out + 'A'; out += 'aن'; }
      else if (!(prev === 'ن' && tail === 'n') && prev === 'a') out = out.slice(0, -1) + 'A';     /* sinon muet : ًا، وا */
      continue;
    }
    if (c === 'ل' && !m && L[i + 1] && L[i + 1].m.includes(SH) && (wasl || pre || i <= 2) && SUN.includes(L[i + 1].c)) continue;   /* lettre solaire */
    if (c === 'و' && !m && /^[وف]?أول(ئك|ئكم|و|ي)$/.test(B)) continue;                              /* أُولَئِكَ : و écrit, pas prononcé */
    if (c === 'و' && !sh && !v && !t && prev === 'u'){ out = out.slice(0, -1) + 'U'; continue; }
    if (c === 'ي' && !sh && !v && !t && prev === 'i'){ out = out.slice(0, -1) + 'I'; continue; }
    out += CONS[c] || c;
    if (t){ arret = c === 'ة' ? out.slice(0, -1) + 'ه' : t === 'a' ? out + 'A' : out; out += t + 'ن'; tail = 'n'; continue; }
    if (v){
      if (last){ arret = c === 'ة' ? out.slice(0, -1) + 'ه' : out; tail = v; }
      out += m.includes(DAG) || (allah && c === 'ل' && sh) ? LONG[v] : i === hid ? 'A' : v;
    } else if (m.includes(DAG)) out += 'A';
    else if (c === 'ة' && last) out = out.slice(0, -1) + 'ه';
  }
  if (arret !== null && tail && tail !== 'n' && !L[L.length - 1].m.includes(SH)) arret = arret.replace(/iي$/, 'I').replace(/uو$/, 'U');
  return { plein: out, debut, wasl, arret: arret === null ? out : arret };
}
/* phrases : [['كَانَ', 'عُمَرُ', …], …] -> pour chaque mot, la liste de ses prononciations, la plus attendue d'abord. */
export function sons(phrases){
  return phrases.map(P => { const W = P.map(mot); return W.map((x, i) => {
    if (!x) return null;
    const nx = W[i + 1]; let lie = x.plein;
    if (nx && nx.wasl && SHORT[lie.slice(-1)]) lie = lie.slice(0, -1) + SHORT[lie.slice(-1)];   /* فِي الصَّحْفَةِ : le i long s'abrège */
    const f = [lie, x.arret, x.plein, x.plein.replace(/([هك])u$/, '$1U').replace(/هi$/, 'هI')].concat(x.debut ? [x.debut + x.arret, x.debut + x.plein, x.debut + lie] : []);
    return uniq(i === W.length - 1 ? [x.arret].concat(f) : f);
  }); });
}

/* Le mushaf vers l'orthographe ordinaire, pour calculer les sons seulement : le verset affiché, lui, n'est jamais touché. */
export function ordinaire(w){
  return w.replace(/[\u0621-\u064A][\u06DF\u06E0]/g, '').replace(/[\u06D6-\u06DE\u06E9\u0653]/g, '').replace(/\u0671/g, 'ا').replace(/(.)\u0622/g, '$1ا')
    .replace(/\u06E1/g, SK).replace(/[\u08F0\u0657]/g, '\u064B').replace(/[\u08F1\u065E]/g, '\u064C').replace(/[\u08F2\u0656]/g, '\u064D').replace(/ن\u06E2|\u06E2/g, 'م' + SK)
    .replace(/ـ?\u0654/g, 'ء').replace(/\u06E5/g, 'و').replace(/[\u06E6\u06E7]/g, 'ي').replace(/(\u064E)[وى]\u0670/g, '$1ا');
}
/* Comme sons(), avec les liaisons de la récitation : le n final (نْ ou tanwin) se fond dans ي ن م و ل ر, et devient m devant ب.
   Les versets se suivent : on peut aussi lier la fin de l'un au début de l'autre. */
export function sonsCoran(phrases){
  const P = phrases.map(p => p.map(ordinaire)), S = sons(P), plat = S.flat(), W = P.flat().map(mot);
  plat.forEach((f, i) => {
    const y = W[i + 1], x = W[i]; if (!f || !y || !x || x.plein.slice(-1) !== 'ن') return;
    const c = y.plein[0], r = x.plein.slice(0, -1), plus = y.wasl ? [x.plein + 'i', x.plein + 'a'] : 'ينمولر'.includes(c) ? [r] : c === 'ب' ? [r + 'م'] : [];
    for (const z of plus) if (!f.includes(z)) f.push(z);
  });
  return S;
}

/* ---------- 2. Le chemin dans le texte ---------- */
export const TK = '|ءبتثجحخدذرزسشصضطظعغفقكلمنهويںaiuAIU~';
const ID = Object.fromEntries([...TK].map((c, i) => [c, i + 1])), BAS = -1e9, NUN = ID['ن'], IKHFA = ID['ں'];
export const ids = s => [...s].map(c => ID[c]).filter(Boolean);
/* Une ligne du modèle (38 scores) ; la frontière « | » compte comme un silence, le n nasal comme un n. */
export function ligne(r){
  const e = new Float32Array(38); let b = 0, v = BAS; e.set(r.subarray(0, 38)); e[0] = Math.max(r[0], r[1]); e[NUN] = Math.max(r[NUN], r[IKHFA]);
  for (let k = 2; k < 38; k++) if (e[k] > v){ v = e[k]; b = k; }
  e.top = v; e.id = b; return e;
}
const COUT = { saut: 7, sautPlus: 2, libre: .5, encore: 5, retour: 7, loin: 16, autre: 4, autreSon: 2.6, remplace: 1 };
/* mots : [{ formes: ['كAنa', …], libre: vrai si on peut l'omettre (ﷺ) }] */
export function suiveur(mots){
  const N = mots.length, F = [], C = COUT;
  mots.forEach((m, w) => m.formes.forEach((s, f) => { const p = ids(s); if (p.length){ const n = 2 * p.length + 1; F.push({ w, f, p, sc: new Float64Array(n).fill(BAS), st: new Int32Array(n), pv: new Int32Array(n).fill(-1) }); } }));
  const autre = { sc: new Float64Array(N + 1).fill(BAS), st: new Int32Array(N + 1), pv: new Int32Array(N + 1).fill(-1), id: new Int32Array(N + 1) };
  const fin = new Float64Array(N), finF = new Int32Array(N), en = new Float64Array(N + 1), enR = new Int32Array(N + 1);
  const cum = new Float64Array(N + 1); for (let i = 0; i < N; i++) cum[i + 1] = cum[i] + (mots[i].libre ? 0 : 1);
  const trou = (a, b) => { const n = cum[b] - cum[a]; return n ? C.saut + (n - 1) * C.sautPlus : b > a ? C.libre : 0; };
  let R = [], t = 0, best = null;
  function pas(e){
    let top = t ? BAS : 0, topI = -1; fin.fill(BAS); finF.fill(-1);
    F.forEach((x, k) => { const n = x.sc.length, v = Math.max(x.sc[n - 1], x.sc[n - 2]); if (v > fin[x.w]){ fin[x.w] = v; finF[x.w] = k; } });
    for (let i = 0; i < N; i++) if (fin[i] > top){ top = fin[i]; topI = i; }
    const seuil = (best ? best.score : 0) - 60, memo = new Map();
    const note = i => { if (i < 0) return -1; if (!memo.has(i)){ const x = F[finF[i]], n = x.sc.length, k = x.sc[n - 1] >= x.sc[n - 2] ? n - 1 : n - 2; R.push({ w: i, f: x.f, s: x.st[k], e: t, prev: x.pv[k] }); memo.set(i, R.length - 1); } return memo.get(i); };
    const noteA = j => { const k = -2 - j; if (!memo.has(k)){ R.push({ w: -1, at: j, s: autre.st[j], e: t, prev: autre.pv[j] }); memo.set(k, R.length - 1); } return memo.get(k); };
    for (let j = 0; j <= N; j++){
      let v = t ? top - C.loin : j ? -Math.min(trou(0, j), C.loin * .6) : 0, r = t ? topI : -1;
      for (let i = Math.max(0, j - 9); i < Math.min(N, j + 14); i++) if (fin[i] > BAS){ const s = fin[i] - (i < j ? trou(i + 1, j) : i === j ? C.encore : C.retour); if (s > v){ v = s; r = i; } }
      en[j] = v; enR[j] = r;
    }
    const a0 = autre.sc.slice(), enA = new Int32Array(N + 1).fill(-1);
    for (let j = 0; j < N; j++) if (a0[j] > en[j]){ en[j] = a0[j]; enA[j] = j; }
    for (let j = 1; j < N; j++) if (a0[j - 1] - C.remplace > en[j]){ en[j] = a0[j - 1] - C.remplace; enA[j] = j - 1; }
    const prevOf = j => enA[j] >= 0 ? noteA(enA[j]) : note(enR[j]);
    const prevs = new Int32Array(N + 1).fill(-9), prev = j => prevs[j] === -9 ? (prevs[j] = prevOf(j)) : prevs[j];
    let bs = BAS; best = null;
    const silence = e[0] >= e.top;
    for (let j = 0; j <= N; j++){
      let v = a0[j]; if (enA[j] < 0 && en[j] - C.autre > v && en[j] > seuil){ v = en[j] - C.autre; autre.st[j] = t; autre.pv[j] = prev(j); }
      if (v < BAS / 2){ autre.sc[j] = BAS; continue; }
      autre.sc[j] = v + (silence ? e[0] : e.top - (autre.id[j] === e.id ? 0 : C.autreSon)); autre.id[j] = silence ? 0 : e.id;
      if (autre.sc[j] > bs){ bs = autre.sc[j]; best = { w: -1, at: j, k: 0, score: bs, s: autre.st[j], prev: autre.pv[j] }; }
    }
    for (const x of F){
      const { p, sc, st, pv } = x, n = sc.length, v0 = en[x.w];
      for (let s = n - 1; s >= 0; s--){
        let v = sc[s], from = s;
        if (s > 0 && sc[s - 1] > v){ v = sc[s - 1]; from = s - 1; }
        if (s > 1 && s % 2 && p[(s - 1) >> 1] !== p[(s - 3) >> 1] && sc[s - 2] > v){ v = sc[s - 2]; from = s - 2; }
        if (s < 2 && v0 > v && v0 > seuil){ v = v0; st[s] = t; pv[s] = prev(x.w); } else if (from !== s){ st[s] = st[from]; pv[s] = pv[from]; }
        if (v < BAS / 2){ sc[s] = BAS; continue; }
        sc[s] = v + (s % 2 ? e[p[(s - 1) >> 1]] : e[0]);
        if (sc[s] > bs){ bs = sc[s]; best = { w: x.w, f: x.f, k: s, n, score: bs, s: st[s], prev: pv[s] }; }
      }
    }
    t++; if (R.length > 30000) range();
  }
  /* Ne garder que les étapes encore utiles à un chemin. */
  function range(){
    const m = new Int32Array(R.length).fill(-1), keep = [], see = r => { const q = []; while (r >= 0 && m[r] < 0){ m[r] = -2; q.push(r); r = R[r].prev; } while (q.length){ const k = q.pop(); m[k] = keep.length; keep.push(R[k]); } };
    for (const x of F) x.pv.forEach((r, k) => { if (x.sc[k] > BAS / 2) see(r); else x.pv[k] = -1; });
    autre.pv.forEach((r, k) => { if (autre.sc[k] > BAS / 2) see(r); else autre.pv[k] = -1; });
    for (const r of keep) if (r.prev >= 0) r.prev = m[r.prev];
    for (const x of F) for (let k = 0; k < x.pv.length; k++) if (x.pv[k] >= 0) x.pv[k] = m[x.pv[k]];
    for (let k = 0; k <= N; k++) if (autre.pv[k] >= 0) autre.pv[k] = m[autre.pv[k]];
    if (best && best.prev >= 0) best.prev = m[best.prev];
    R = keep;
  }
  /* [{ w, f, s, e }] dans l'ordre dit, e exclu ; w = -1 : autre chose, avant le mot « at ». */
  function chemin(){ if (!best) return []; const out = [{ w: best.w, f: best.f, at: best.at, s: best.s, e: t }]; let r = best.prev; while (r >= 0){ out.push(R[r]); r = R[r].prev; } return out.reverse(); }
  return { pas, chemin, get best(){ return best; }, get t(){ return t; }, get taille(){ return R.length; } };
}

/* ---------- 3. Le mot est-il bien dit ? ---------- */
/* Score du meilleur alignement d'une suite de sons sur les images s à e. */
export function score(E, s, e, p){
  const n = 2 * p.length + 1, a = new Float64Array(n).fill(BAS);
  for (let t = s; t < e; t++){ const m = E[t];
    for (let k = n - 1; k >= 0; k--){
      let v = a[k]; if (k > 0 && a[k - 1] > v) v = a[k - 1]; if (k > 1 && k % 2 && p[(k - 1) >> 1] !== p[(k - 3) >> 1] && a[k - 2] > v) v = a[k - 2];
      if (t === s && k < 2) v = 0; a[k] = v + (k % 2 ? m[p[(k - 1) >> 1]] : m[0]);
    } }
  return Math.max(a[n - 1], a[n - 2]);
}
const PROCHES = {}; for (const g of ['aiu', 'AIU', 'aA', 'iI', 'uU', 'قك', 'صس', 'ضد', 'طت', 'حه', 'عء', 'ذزد', 'ثست', 'ظذزض', 'خحغ', 'شس', 'هء']) for (const a of g) for (const b of g) if (a !== b) (PROCHES[a] = PROCHES[a] || new Set()).add(b);
export function voisins(f){ const out = []; [...f].forEach((c, i) => { for (const b of PROCHES[c] || []) out.push({ i, de: c, a: b, s: f.slice(0, i) + b + f.slice(i + 1) }); }); return out; }
/* ecart > 0 : la voix ressemble davantage au voisin « v » qu'au mot écrit. flou : distance à ce que le modèle entend. */
export function juger(E, s, e, formes){
  let A = BAS * 2, f = ''; for (const x of formes){ const v = score(E, s, e, ids(x)); if (v > A){ A = v; f = x; } }
  let libre = 0; for (let t = s; t < e; t++) libre += Math.max(E[t][0], E[t].top);
  const ok = new Set(formes); let V = BAS * 2, b = null;
  for (const x of voisins(f)) if (!ok.has(x.s)){ const v = score(E, s, e, ids(x.s)); if (v > V){ V = v; b = x; } }
  return { forme: f, ecart: V - A, v: b, flou: (libre - A) / Math.max(1, f.length) };
}
/* La terminaison (عُمَرُ dit عُمَرَ, يَدُهُ dit يَدُهَا). Elle touche le mot suivant : on juge les deux ensemble.
   suite = { e: fin du mot suivant, forme } ou null. Ne rien dire à la fin (arrêt) et allonger la voyelle sont admis. */
const FINS = ['a', 'i', 'u', 'A', 'I', 'U', 'aن', 'iن', 'uن'];
export function jugerFin(E, s, e, formes, suite){
  const vues = formes.map(f => /^(.*?)([aiu]ن|[aiuIU]|)$/.exec(f)), court = vues.map(m => m[1]).sort((a, b) => a.length - b.length)[0], racines = uniq(vues.filter(m => m[2]).map(m => m[1]));
  if (!racines.length || !court) return { ecart: BAS, a: '' };
  const fin = suite ? suite.e : e, p2 = suite ? suite.forme : ''; let A = BAS * 2, B = BAS * 2, a = '';
  for (const f of formes) A = Math.max(A, score(E, s, fin, ids(f + p2)));
  for (const r of racines){
    const ok = new Set(vues.filter(m => m[1] === r).map(m => m[2])); for (const v of 'aiu') if (ok.has(v) || ok.has(v + 'ن')){ ok.add(LONG[v]); ok.add(v); }
    for (const x of ok) A = Math.max(A, score(E, s, fin, ids(r + x + p2)));
    for (const x of FINS) if (!ok.has(x)){ const v = score(E, s, fin, ids(r + x + p2)); if (v > B){ B = v; a = x; } }
  }
  return { ecart: B - A, a };
}
/* Plus on lit vite, moins le modèle est sûr : on exige davantage avant de signaler. debit en sons par seconde.
   Mieux vaut laisser passer une faute que d'en inventer une : mesures dans docs/pratique/reciter.md. */
export const seuils = debit => { const mot = Math.max(3.6, Math.min(7.5, 3.6 + (debit - 7) * .9)); return { mot, fin: 2.8 + (mot - 3.6) * .5, flou: 5 }; };      /* une voyelle longue ou courte : 1,5 de plus, plus loin */

/* ---------- Isoler un mot dans le son ---------- */
/* Le modèle signale un son environ un quart de seconde après son début, parfois plus. On coupe large : mieux vaut entendre un bout
   du mot voisin que perdre le début ou la fin du mot (demande de Sammy, 31 décembre). Dans la plage permise, on coupe là où la voix
   est la plus faible, donc dans le silence s'il y en a un. Ne pas choisir la coupe d'après le texte attendu : pour un mot mal dit,
   cela enlevait justement le son en cause.
   a, z : images du premier son du mot et du mot suivant (z = -1 : fin). x : le son, à la fréquence rate. Rend [début, fin] en
   secondes. Mesures dans docs/pratique/reciter.md. */
const MARGE = { a0: .4, a1: .24, z0: .1, z1: -.02 };
export function couper(x, rate, a, z, M = MARGE){
  const H = Math.round(rate / 100), N = Math.floor(x.length / H), memo = new Map(), im = t => Math.round(t * 100);
  const v = k => { if (k < 0 || k >= N) return 0; if (!memo.has(k)){ let s = 0; for (let i = k * H; i < (k + 1) * H; i++) s += x[i] * x[i]; memo.set(k, Math.sqrt(s / H)); } return memo.get(k); };
  const creux = (de, a, pres) => { let b = pres, m = Infinity; for (let k = de; k <= a; k++){ const e = (v(k - 1) + v(k) + v(k + 1)) * (1 + Math.abs(k - pres) * .02) + Math.abs(k - pres) * 1e-7; if (e < m){ m = e; b = k; } } return b; };
  /* Un vrai silence (120 ms) juste avant un mot sépare mieux que tout calcul : [début, fin] du silence, ou null. */
  const pause = t => { let h = 0; for (let k = im(t - .6); k < im(t + .6); k++) h = Math.max(h, v(k)); let k = im(t), n = 0; for (; k >= im(t - .5); k--) if (v(k) < h * .03) n++; else if (n >= 12) break; else n = 0; return n >= 12 ? [k + 1, k + 1 + n] : null; };
  const A = a * .04, Z = z * .04, p = pause(A), q = z < 0 ? null : pause(Z);
  const s = Math.max(0, p ? p[1] - 6 : creux(im(A - M.a0), im(A - M.a1), im(A - M.a1))), e = z < 0 ? N : Math.min(N, Math.max(s + 20, q ? q[0] + 12 : creux(im(Z - M.z0), im(Z - M.z1), im(Z - M.z0))));
  /* Les silences des bords : un son faible (س, ف, ه) à la fin d'un mot n'en est pas un. */
  let haut = 0; for (let k = s; k < e; k++) haut = Math.max(haut, v(k)); const seuil = haut * .015;
  let i = s, j = e; while (i < j && v(i) < seuil) i++; while (j > i && v(j - 1) < seuil) j--;
  return [Math.max(0, s, i - 8) / 100, Math.min(e, j + 12) / 100];
}

/* Où est, dans le mot écrit, le son que l'app a entendu autrement ? forme : les sons retenus pour le mot, i : la place du son.
   Rend { av, l, ap } (le mot coupé autour de la lettre) et autre, la lettre telle qu'entendue ; null si la place n'est pas sûre. */
export function lettre(w, forme, i, a){
  const G = []; for (const m of w.matchAll(/([\u0621-\u064A\u0671])([^\u0621-\u064A\u0671]*)/g)) if (m[1] !== 'ـ') G.push({ c: m[1], m: m[2], at: m.index, n: m[0].length });
  const de = forme[i], voy = 'aiuAIU', V = { a: /[\u064E\u064B\u08F0\u0657\u0670]/, i: /[\u0650\u064D\u08F2\u0656]/, u: /[\u064F\u064C\u08F1\u065E]/ }, vo = /[\u064B-\u0650\u0670\u08F0-\u08F2\u0656\u0657\u065E]/;
  const union = /^[\u0627\u0671]/.test(w) && forme[0] === 'ء' ? 2 : 0; if (!G.length || i < union) return null;
  let g; const avant = forme.slice(union, i);
  if (voy.includes(de)){
    g = G.filter(x => !(x === G[0] && /[\u0627\u0671]/.test(x.c)) && vo.test(x.m))[[...avant].filter(c => voy.includes(c)).length]; if (!g || !V[de.toLowerCase()].test(g.m)) return null;
  } else {
    g = G.filter((x, k) => (CONS[x.c] || x.c) === de && !(x.c === 'ل' && !x.m && G[k + 1] && G[k + 1].m.includes(SH)))[[...avant].filter(c => c === de).length]; if (!g) return null;
  }
  const l = w.slice(g.at, g.at + g.n), bref = { a: '\u064E', i: '\u0650', u: '\u064F' };
  const autre = a === 'ء' || nu(w).includes('لله')     /* le nom d'Allah ne s'écrit que juste */ ? '' : !voy.includes(de) ? a + g.m : 'aiu'.includes(de) && 'aiu'.includes(a) && g.m.includes(bref[de]) ? l.replace(bref[de], bref[a]) : '';
  return { av: w.slice(0, g.at), l, ap: w.slice(g.at + g.n), autre };
}

/* ---------- Le rythme à suivre ---------- */
/* Durée de la voix dans un son, sans les silences du début et de la fin, en secondes. */
export function voix(x, rate){
  const H = Math.round(rate / 100), N = Math.floor(x.length / H), v = new Float32Array(N); let h = 0; for (let k = 0; k < N; k++){ let s = 0; for (let i = k * H; i < (k + 1) * H; i++) s += x[i] * x[i]; v[k] = Math.sqrt(s / H); h = Math.max(h, v[k]); }
  let i = 0, j = N; while (i < j && v[i] < h * .02) i++; while (j > i && v[j - 1] < h * .02) j--; return (j - i) / 100;
}
/* Quand dire chaque mot : { d, f } en secondes, ou null hors du modèle. mots : [{ i: phrase, formes }], durees : celle de chaque
   phrase dans la voix modèle, but : durée totale voulue (0 : celle du modèle). Dans une phrase, le temps se partage selon les sons,
   une voyelle longue comptant double : c'est une estimation, juste au début et à la fin de chaque phrase. */
export function rythme(mots, durees, but = 0){
  const poids = f => [...f].reduce((a, c) => a + ('AIU'.includes(c) ? 2 : 1), 0), P = mots.map(m => m.i < 0 ? 0 : poids(m.formes[0])), som = durees.map((_, i) => P.reduce((a, p, n) => a + (mots[n].i === i ? p : 0), 0));
  const deb = []; let t = 0; durees.forEach((d, i) => { deb[i] = t; t += d + .5; }); const k = but ? but / (t - .5) : 1, at = deb.slice();
  return mots.map((m, n) => { if (m.i < 0) return null; const d = at[m.i], f = at[m.i] = d + durees[m.i] * P[n] / som[m.i]; return { d: d * k, f: f * k }; });
}

/* ---------- Une lecture : le suivi et l'état de chaque mot ---------- */
/* mots : [{ formes, libre }]. entendre(ligne du modèle) à chaque image, puis etat(fini).
   À la fin, d et z situent dans le son ce que l'élève a dit (voir couper).
   État d'un mot : s = 1 bien lu, 2 à vérifier (de -> a : son écrit, son entendu ; fin : c'est la terminaison), 3 sauté,
   4 pas reconnu ; absent = pas encore lu. Un mot repris compte pour sa meilleure lecture. */
export function lecture(mots){
  const suivi = suiveur(mots), E = [], memo = new Map(), J = new Map();
  const jug = x => { const k = x.w + ':' + x.s + ':' + x.e; if (!J.has(k)) J.set(k, juger(E, x.s, x.e, mots[x.w].formes)); return J.get(k); };
  const debut = x => { for (let t = x.s; t < x.e; t++) if (E[t].top > E[t][0]) return t; return x.s; };      /* première image où l'on entend quelque chose */
  function etat(fini){
    const c = suivi.chemin(), b = suivi.best, out = {}, n = c.length; if (!n) return { ici: -1, depuis: 0, mots: out, bout: false, calme: 0, t: 0 };
    const dits = c.filter((x, i) => x.w >= 0 && (fini || i < n - 1)); let sons = 0, tps = 0; for (const x of dits){ sons += jug(x).forme.length; tps += Math.min(x.e - x.s, 40) * .04; }
    const T = seuils(tps ? sons / tps : 6); let ici = -1, haut = -1, prev = null, pi = -1;
    c.forEach((x, i) => {
      if (x.w < 0) return;
      const der = i === n - 1, y = c[i + 1]; if (der && !b.k) return;               /* pas encore commencé : on attend */
      ici = x.w; let v = null;
      if (der && !fini){ if (b.k >= b.n - 2) v = { s: 1 }; }                       /* mot en cours : pas encore de jugement */
      else if (i === n - 2 && !fini) v = { s: 1 };
      else {
        /* Un son bref entre deux mots est souvent la terminaison du premier : on le juge avec lui. */
        const j = jug(x), bref = y && y.w < 0 && y.e - y.s <= 6, z = bref ? c[i + 2] : y, e = bref ? y.e : x.e, suite = z && z.w === x.w + 1 && (fini || i + (bref ? 2 : 1) < n - 1) ? { e: z.e, forme: jug(z).forme } : null, k = x.w + ':' + x.s + ':' + e + ':' + (suite ? suite.e : '');
        if (!memo.has(k)) memo.set(k, jugerFin(E, x.s, e, mots[x.w].formes, suite)); const f = memo.get(k);
        v = j.v && j.ecart > T.mot + (LONG[j.v.de] === j.v.a || LONG[j.v.a] === j.v.de ? 1.5 : 0) ? { s: 2, de: j.v.de, a: j.v.a, f: j.forme, i: j.v.i } : f.ecart > T.fin ? { s: 2, fin: true, a: f.a } : j.flou > T.flou ? { s: 2 } : { s: 1 };
      }
      if (v){ if (fini) Object.assign(v, place(i, i)); const o = out[x.w]; if (!o || o.s > 2 || v.s < o.s) out[x.w] = v; }
      /* Les mots passés entre le précédent et celui-ci. */
      if (prev && x.w > prev.w + 1 && (!der || fini || b.k > 3)) for (let w = prev.w + 1; w < x.w; w++) if (!out[w] && !mots[w].libre) out[w] = x.w - prev.w === 2 && i - pi === 2 && c[i - 1].e - c[i - 1].s > 4 ? Object.assign({ s: 4 }, place(i - 1, i - 1)) : { s: 3 };
      prev = x; pi = i; haut = Math.max(haut, x.w);
    });
    /* Où est le mot dans le son : un bout non reconnu, juste avant ou juste après, peut être le sien. On le garde, une seconde au plus. */
    function place(i, j){
      const p = c[i - 1], y = c[j + 1], d = debut(c[i]), z = y ? debut(y) : -1;
      return { d: p && p.w < 0 ? Math.max(debut(p), d - 25) : d, z: y && y.w < 0 ? c[j + 2] ? Math.min(debut(c[j + 2]), z + 25) : -1 : z };
    }
    let calme = 0; for (let t = E.length - 1; t >= 0 && E[t][0] >= E[t].top; t--) calme++;
    /* Fin : le dernier mot du texte est dit, puis un silence. */
    /* depuis : moment où le mot en cours a commencé, en ms (le modèle l'entend un quart de seconde plus tard). */
    return { ici, depuis: prev && prev.w === ici ? Math.max(0, debut(prev) * 40 - 240) : pi < 0 && c[n - 1].w >= 0 ? Math.max(0, debut(c[n - 1]) * 40 - 240) : 0, mots: out, bout: haut === mots.length - 1 && b.w === haut && b.k >= b.n - 2 && calme * 40 > 1300, calme: calme * 40, t: E.length * 40 };
  }
  return { entendre(r){ const e = ligne(r); E.push(e); suivi.pas(e); }, etat };
}
