/* Quelle voyelle finale entend-on dans un son arabe ? Juge les prises SILMA mieux que Whisper, qui n'écrit pas les voyelles.
     npm install --no-save onnxruntime-node        (une fois ; il faut aussi ffmpeg)
     node tools/silma/fins.mjs prises.json         { "كَتَبْتَ": ["prise 0.wav", "prise 1.wav"], … }
   Pour chaque prise : ce qui est entendu, « flou » (0 = parfait), l'écart avec une autre voyelle finale et avec aucune
   voyelle (négatif = mauvais signe). Garde la meilleure dans prises-choix.json.
   Limite : le modèle (ecoute/, appris sur la récitation du Coran) s'attend à une pause en fin de mot. Il entend donc mal le
   ن du tanwîn final et parfois une voyelle courte pourtant dite : c'est un classement entre prises, pas un verdict. */
import { readFileSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import * as ort from 'onnxruntime-node';
import { sons, mot, ligne, ids, score } from '../../ecoute/suivi.js';
/* Du son aux probabilités de sons : adapté de Tilawa (github.com/yazinsai/tilawa, licence MIT), comme ecoute/moteur.js. */
const RATE = 16000, WIN = 400, HOP = 160, NFFT = 512, MELS = 80, EPS = 1.1920928955078125e-7;
const mel = hz => 1127 * Math.log(1 + hz / 700);
const povey = Float64Array.from({ length: WIN }, (_, i) => Math.pow(.5 - .5 * Math.cos(2 * Math.PI * i / (WIN - 1)), .85));
const bank = (() => {
  const lo = mel(20), step = (mel(RATE / 2 - 400) - lo) / (MELS + 1);
  return Array.from({ length: MELS }, (_, m) => {
    const l = lo + m * step, c = l + step, r = c + step, w = []; let start = -1;
    for (let k = 0; k < NFFT / 2; k++){ const f = mel(k * RATE / NFFT), v = Math.min((f - l) / (c - l), (r - f) / (r - c)); if (v > 0){ if (start < 0) start = k; w.push(v); } }
    return { start: Math.max(0, start), w: Float64Array.from(w) };
  });
})();
const COS = Float64Array.from({ length: NFFT / 2 }, (_, k) => Math.cos(-2 * Math.PI * k / NFFT)), SIN = Float64Array.from({ length: NFFT / 2 }, (_, k) => Math.sin(-2 * Math.PI * k / NFFT));
const REV = Uint16Array.from({ length: NFFT }, (_, i) => { let r = 0; for (let b = 1, x = i; b < NFFT; b <<= 1, x >>= 1) r = r << 1 | x & 1; return r; });
function fft(re, im){
  for (let i = 0; i < NFFT; i++){ const j = REV[i]; if (i < j){ const r = re[i]; re[i] = re[j]; re[j] = r; } }
  for (let len = 2; len <= NFFT; len <<= 1){
    const half = len >> 1, st = NFFT / len;
    for (let k = 0; k < half; k++){ const wr = COS[k * st], wi = SIN[k * st];
      for (let a = k; a < NFFT; a += len){ const b = a + half, xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; } }
  }
}
function fbank(){
  let pend = new Float32Array(0); const re = new Float64Array(NFFT), im = new Float64Array(NFFT);
  return x => {
    const buf = new Float32Array(pend.length + x.length); buf.set(pend); buf.set(x, pend.length);
    const out = []; let off = 0;
    for (; off + WIN <= buf.length; off += HOP){
      re.fill(0); im.fill(0); let mean = 0;
      for (let i = 0; i < WIN; i++) mean += buf[off + i];
      mean /= WIN; let prev = buf[off] - mean;
      for (let i = 0; i < WIN; i++){ const v = buf[off + i] - mean; re[i] = (v - .97 * prev) * povey[i]; prev = v; }
      fft(re, im);
      const f = new Float32Array(MELS);
      for (let m = 0; m < MELS; m++){ const { start, w } = bank[m]; let e = 0; for (let j = 0; j < w.length; j++){ const k = start + j; e += w[j] * (re[k] * re[k] + im[k] * im[k]); } f[m] = Math.log(Math.max(e, EPS)); }
      out.push(f);
    }
    pend = buf.slice(off); return out;
  };
}
const TOKENS = '|ءبتثجحخدذرزسشصضطظعغفقكلمنهويںaiuAIU~';
/* session = InferenceSession d'ONNX Runtime, man = fiche du modèle (états, fenêtre). */
function listener(ort, session, man){
  const fb = fbank(), S = man.window, H = man.shift; let feats = [], states = {}, chain = Promise.resolve();
  for (const s of man.states){ const n = s.shape.reduce((a, b) => a * b, 1); states[s.name] = new ort.Tensor(s.dtype, s.dtype === 'int64' ? new BigInt64Array(n) : new Float32Array(n), s.shape); }
  const names = ['log_probs', 'gem'].concat(man.states.map(s => 'new_' + s.name));
  async function step(rows, each){
    const x = new Float32Array(S * MELS); rows.forEach((f, i) => x.set(f, i * MELS));
    const out = await session.run(Object.assign({ x: new ort.Tensor('float32', x, [1, S, MELS]) }, states), names);
    for (const s of man.states) states[s.name] = out['new_' + s.name];
    const lp = out.log_probs.data, n = lp.length / 38, g = out.gem && out.gem.data;
    for (let t = 0; t < n; t++) each(lp.slice(t * 38, t * 38 + 38), g ? Math.max(g[t * 4 + 1] - g[t * 4], g[t * 4 + 3] - g[t * 4 + 2]) : 0);
  }
  const run = (x, end, each) => chain = chain.then(async () => {
    feats.push(...fb(x));
    if (end){ const pad = new Float32Array(MELS).fill(-23.0259); for (let i = 0; i < S + H; i++) feats.push(pad); }
    while (feats.length >= S){ await step(feats.slice(0, S), each); feats = feats.slice(H); }
  });
  return { push: (x, each) => run(x, false, each), end: each => run(new Float32Array(HOP * 8), true, each) };
}
const D = new URL('../../ecoute/', import.meta.url), man = JSON.parse(readFileSync(new URL('modele.json', D))), ses = await ort.InferenceSession.create(readFileSync(new URL('modele.onnx', D)));
async function entendre(f){
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-af', 'adelay=300,apad=pad_dur=0.5', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }), R = [], L = listener(ort, ses, man), e = r => R.push(ligne(r));
  await L.push(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length >> 2 << 2))), e); await L.end(e); return R;
}
const libre = E => { let p = 0, s = ''; for (const e of E){ const k = e[0] >= e.top ? 0 : e.id; if (k && k !== p) s += TOKENS[k - 1]; p = k; } return s; };
/* Toutes les voyelles dites, le premier mot avec son attaque (الْبَابُ seul commence par ءa). */
const plein = txt => { const w = txt.split(' '), S = sons([w])[0]; return w.map((x, i) => { const m = mot(x), f = i < w.length - 1 ? S[i][0] : m.plein; return i === 0 && m.wasl ? m.debut + f : f; }).join(''); };
const L = JSON.parse(readFileSync(process.argv[2])), choix = {};
for (const [t, prises] of Object.entries(L)){
  const F = plein(t), fin = /([aiuAIU])(ن?)$/.exec(F); let mieux = 1e9;
  for (const f of prises){
    const E = await entendre(f), S = s => score(E, 0, E.length, ids(s)); let max = 0, autre = 3, rien = 1; for (const e of E) max += Math.max(e[0], e.top);
    if (fin){ const c = F.slice(0, -fin[0].length), g = v => Math.max(S(c + v + fin[2]), S(c + v.toUpperCase() + fin[2])), v = fin[1].toLowerCase(); autre = g(v) - Math.max(...[...'aiu'].filter(x => x !== v).map(g)); rien = g(v) - S(c); }
    const flou = (max - S(F)) / F.length, note = flou - .15 * Math.min(autre, 3) - .2 * Math.max(-3, Math.min(rien, 1));
    if (note < mieux){ mieux = note; choix[t] = f; }
    console.log(t, '|', f.split('/').pop(), '| entendu', libre(E) || '(rien)', '| flou', flou.toFixed(2), '| autre voyelle', autre.toFixed(1), '| sans voyelle', rien.toFixed(1));
  }
}
writeFileSync(process.argv[2].replace(/\.json$/, '-choix.json'), JSON.stringify(choix, null, 1));
