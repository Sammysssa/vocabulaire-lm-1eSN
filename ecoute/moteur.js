/* Travailleur d'écoute : la voix (par le micro) -> sons -> place dans le texte. Tout se passe sur le téléphone.
   Modèle : Tilawa v3 lite ; calcul : ONNX Runtime Web (voir LICENCES.txt). Extraction du son et rééchantillonnage
   adaptés de Tilawa (licence MIT). Le suivi lui-même est dans suivi.js.
   Reçoit { load }, { start: mots }, { pcm, rate }, { stop } ; répond { ready }, { etat }, { fini }, { erreur }. */
import * as ort from './ort.wasm.min.mjs';
import { lecture } from './suivi.js';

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
  const L = lecture(mots), or = oreille(), each = r => L.entendre(r); let sous = null, rate = 0, chain = Promise.resolve(), recu = 0, fait = 0, clos = false;
  return {
    pcm(x, r){
      if (r !== rate){ rate = r; sous = resampler(r); }
      const ms = x.length / r * 1000; recu += ms;
      chain = chain.then(async () => { if (clos) return; await or.push(sous(x), each); fait += ms; postMessage({ etat: Object.assign(L.etat(false), { retard: Math.round(recu - fait) }) }); }).catch(e => postMessage({ erreur: String(e && e.message || e) }));
    },
    async stop(){ await chain; await or.push(new Float32Array(RATE * .6), each); clos = true; return L.etat(true); }
  };
}
onmessage = async ({ data: m }) => {
  try {
    if (m.load){ await load(); postMessage({ ready: true }); }
    else if (m.start) job = seance(m.start);
    else if (m.pcm){ if (job) job.pcm(m.pcm, m.rate); }
    else if (m.stop){ const j = job; job = null; if (j) postMessage({ fini: await j.stop() }); }
  } catch (e) { postMessage({ erreur: String(e && e.message || e) }); }
};
