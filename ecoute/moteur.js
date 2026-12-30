/* Travailleur d'écoute : la voix (par le micro) -> sons -> place dans le texte. Tout se passe sur le téléphone.
   Modèle : Tilawa v3 lite ; calcul : ONNX Runtime Web (voir LICENCES.txt). Extraction du son et rééchantillonnage
   adaptés de Tilawa (licence MIT). Le suivi lui-même est dans suivi.js.
   Reçoit { load }, { start: mots }, { pcm, rate }, { stop } ; répond { ready }, { etat }, { fini }, { erreur }.
   Après la lecture, pour comparer : { phrase } (le son juste d'une phrase) et { mot } (à isoler), { vite } passe un mot devant ;
   répond { clip }. La voix de l'élève reste ici, en mémoire, jusqu'à la lecture suivante ou la fin du travailleur. */
import * as ort from './ort.wasm.min.mjs';
import { lecture, isoler } from './suivi.js';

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
/* 44,1 ou 48 kHz -> 16 kHz, avec un filtre pour ne pas replier les aigus. Les poids du filtre sont calculés une fois,
   pour 64 décalages : sinon ce seul calcul prend autant de temps que le modèle. */
function resampler(from){
  if (from === RATE) return x => x;
  const ratio = from / RATE, cut = Math.min(1, RATE / from) * .95, taps = Math.ceil(16 / cut), P = 64, W = 2 * taps; let hist = new Float32Array(0), pos = 0;
  const poids = Array.from({ length: P + 1 }, (_, q) => { const w = new Float32Array(W); let n = 0; for (let i = 0; i < W; i++){ const d = i - taps + 1 - q / P, x = d * cut; n += w[i] = (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)) * (.5 + .5 * Math.cos(Math.PI * d / (taps + 1))); } return w.map(v => v / n); });
  return input => {
    const buf = new Float32Array(hist.length + input.length); buf.set(hist); buf.set(input, hist.length);
    const out = new Float32Array(Math.max(0, Math.ceil((buf.length - taps - pos) / ratio))); let m = 0;
    for (; pos + taps < buf.length; pos += ratio){
      const c = Math.floor(pos), w = poids[Math.round((pos - c) * P)], a = c - taps + 1; let s = 0;
      for (let i = Math.max(0, -a); i < W; i++) s += buf[a + i] * w[i];
      out[m++] = s;
    }
    const keep = Math.max(0, Math.floor(pos) - taps); hist = buf.slice(keep); pos -= keep;
    return out.subarray(0, m);
  };
}

let man = null, ses = null, job = null;
async function load(){
  if (ses) return;
  const get = async f => { const r = await fetch(new URL(f, import.meta.url)); if (!r.ok) throw new Error(f + ' ' + r.status); return r; };
  man = await (await get('modele.json')).json();
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { mjs: new URL('ort-wasm-simd-threaded.mjs', import.meta.url).href };
  ort.env.wasm.wasmBinary = await (await get('ort-wasm-simd-threaded.wasm')).arrayBuffer();
  ses = await ort.InferenceSession.create(new Uint8Array(await (await get('modele.onnx')).arrayBuffer()), { executionProviders: ['wasm'] });
  await oreille().push(new Float32Array(RATE), () => {});          /* un tour à vide : le premier calcul est le plus long */
}
function oreille(){
  const fb = fbank(), S = man.window, H = man.shift; let feats = [], st = {};
  for (const s of man.states){ const n = s.shape.reduce((a, b) => a * b, 1); st[s.name] = new ort.Tensor(s.dtype, s.dtype === 'int64' ? new BigInt64Array(n) : new Float32Array(n), s.shape); }
  const want = ['log_probs'].concat(man.states.map(s => 'new_' + s.name));
  return { async push(x, each){
    feats.push(...fb(x));
    while (feats.length >= S){
      const w = new Float32Array(S * MELS); for (let i = 0; i < S; i++) w.set(feats[i], i * MELS);
      const out = await ses.run(Object.assign({ x: new ort.Tensor('float32', w, [1, S, MELS]) }, st), want);
      for (const s of man.states) st[s.name] = out['new_' + s.name];
      const lp = out.log_probs.data; for (let t = 0; t + 38 <= lp.length; t += 38) each(lp.subarray(t, t + 38));
      feats = feats.slice(H);
    }
  } };
}

/* Une lecture en cours : les paquets du micro sont traités l'un après l'autre. */
function seance(mots){
  const L = lecture(mots), or = oreille(), each = r => L.entendre(r); let sous = null, rate = 0, chain = Promise.resolve(), recu = 0, fait = 0, clos = false; const voix = [];
  return {
    pcm(x, r){
      if (r !== rate){ rate = r; sous = resampler(r); }
      const ms = x.length / r * 1000; recu += ms;
      chain = chain.then(async () => { if (clos) return; const y = sous(x); voix.push(Int16Array.from(y, v => Math.max(-1, Math.min(1, v)) * 32767)); await or.push(y, each); fait += ms; postMessage({ etat: Object.assign(L.etat(false), { retard: Math.round(recu - fait) }) }); }).catch(e => postMessage({ erreur: String(e && e.message || e) }));
    },
    async stop(){ await chain; await or.push(new Float32Array(RATE * .6), each); clos = true; return L.etat(true); },
    /* Le son dit autour d'un mot : on ne ressort que ces secondes-là. */
    extrait(d, z){
      const de = Math.max(0, Math.floor((d * .04 - 1) * RATE)), a = Math.floor((z < 0 ? d * .04 + 5 : z * .04 + .5) * RATE), out = []; let at = 0;
      for (const c of voix){ if (at + c.length > de && at < a) for (let i = Math.max(0, de - at); i < Math.min(c.length, a - at); i++) out.push(c[i] / 32767); at += c.length; }
      return { x: Float32Array.from(out), de: de / RATE / .04 };
    }
  };
}

/* Après la lecture : isoler les mots à comparer, un par un, sans jamais gêner une nouvelle lecture. */
let passe = null, phrases = {}, file = [], enCours = false;
const ecouter = async x => { const L = []; await oreille().push(x, r => L.push(Float32Array.from(r))); return L; };
async function aligner(p){
  if (p.mots_) return p; const s = resampler(p.rate); const n = new Float32Array(p.pcm.length + p.rate * .8); n.set(p.pcm); p.x = s(n); delete p.pcm;
  const L = lecture(p.mots); await oreille().push(p.x, r => L.entendre(r)); p.mots_ = L.etat(true).mots; return p;
}
async function isolerMot(m){
  if (m.phrase != null){
    const p = await aligner(phrases[m.phrase]), o = p.mots_[m.w]; if (!o || o.d == null) return null;
    const [a, z] = await isoler(p.x, RATE, o.d, o.z, p.mots[m.w].formes, ecouter); return { a, z };
  }
  const { x, de } = passe.extrait(m.d, m.z);
  if (x.length < RATE * .1) return null;
  const [a, z] = await isoler(x, RATE, m.d - de, m.z < 0 ? -1 : m.z - de, m.formes, ecouter); return { pcm: x.slice(a * RATE, z * RATE), rate: RATE };
}
async function vider(){
  if (enCours) return; enCours = true;
  while (file.length){ const m = file.shift(), f = file; let c = null; try { c = await isolerMot(m); } catch (e) {} if (f === file) postMessage({ clip: Object.assign({ k: m.k, rate: 0 }, c) }); await new Promise(r => setTimeout(r)); }
  enCours = false;
}
onmessage = async ({ data: m }) => {
  try {
    if (m.load){ await load(); postMessage({ ready: true }); }
    else if (m.start){ file = []; phrases = {}; passe = null; job = seance(m.start); }
    else if (m.pcm){ if (job) job.pcm(m.pcm, m.rate); }
    else if (m.stop){ const j = job; job = null; if (j){ const e = await j.stop(); if (!job) passe = j; postMessage({ fini: e }); } }
    else if (m.phrase) phrases[m.phrase.i] = m.phrase;
    else if (m.mot){ file.push(m.mot); vider(); }
    else if (m.vite){ const i = file.findIndex(x => x.k === m.vite); if (i > 0) file.unshift(file.splice(i, 1)[0]); }
  } catch (e) { postMessage({ erreur: String(e && e.message || e) }); }
};
