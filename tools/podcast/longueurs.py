"""Voyelles longues vraiment longues : règle la durée de chaque son d'une prise arabe, sans la réenregistrer.

  python tools/podcast/longueurs.py <dossier de travail>     arabe-brut.json -> ar/*.wav et arabe.json
  node tools/silma/fins.mjs <dossier>/finales.json           choisit la coupe où la brève finale s'entend brève (lu par monter.py)
  python tools/podcast/longueurs.py <dossier> "mot|mot"        ces mots-là : seulement ralentis (imposes.json, prioritaire)

Pourquoi : SILMA donne presque la même durée à كَتَبْنَ et كَتَبْنَا (longue 145 ms, brève 70 ms, parfois 60 ms pour une longue).
Comment : 1. le modèle Nabra-82M dit le même mot avec des durées connues ; 2. un alignement (DTW) reporte ses bornes sur la prise ;
3. Praat (PSOLA) étire les longues vers 360 ms, garde les brèves vers 100 ms, ralentit un peu les consonnes ; une brève
finale est coupée en douceur, sinon elle sonne longue. Deux passes.
Installer (Python 3.12) : torch transformers scipy soundfile praat-parselmouth huggingface_hub loguru attrs, et « kokoro » avec --no-deps ; node, ffmpeg.
Modèle de référence : huggingface.co/oddadmix/Nabra-82M-v0.1 (Apache-2.0). Il articule moins bien que SILMA : il ne sert que de repère.
"""
import glob, hashlib, importlib.util, json, os, subprocess, sys, types
import numpy as np, parselmouth, soundfile as sf, torch
from parselmouth.praat import call
from scipy.fft import dct
from loguru import logger; logger.remove()
HERE = os.path.dirname(os.path.abspath(__file__)); SR = 24000

# ---- La voix de référence ----
k = types.ModuleType('kokoro'); k.__path__ = [importlib.util.find_spec('kokoro').submodule_search_locations[0]]; sys.modules['kokoro'] = k
from kokoro.model import KModel
def modele():
    from huggingface_hub import hf_hub_download as h
    R = 'oddadmix/Nabra-82M-v0.1'; f = {n: h(R, n) for n in ('config.json', 'kokoro_arabic.pth', 'af_msa.pt')}
    m = KModel(repo_id=R, config=f['config.json'], model=f['kokoro_arabic.pth']).eval()
    for part, s in torch.load(f['kokoro_arabic.pth'], weights_only=True, map_location='cpu').items():   # noms de poids d'une autre version de torch
        getattr(m, part).load_state_dict({x.removeprefix('module.').replace('parametrizations.weight.original0', 'weight_g').replace('parametrizations.weight.original1', 'weight_v'): v for x, v in s.items()}, strict=False)
    m.vocab.update({'ʕ': 7, 'ħ': 8}); return m, torch.load(f['af_msa.pt'], weights_only=True)
M, V = modele()
IPA = dict(zip('ءبتثجحخدذرزسشصضطظعغفقكلمنهوي', ['ʔ', 'b', 't', 'θ', 'dʒ', 'ħ', 'x', 'd', 'ð', 'r', 'z', 's', 'ʃ', 's', 'd', 't', 'ð', 'ʕ', 'ɣ', 'f', 'q', 'k', 'l', 'm', 'n', 'h', 'w', 'j']))
IPA.update({'a': 'a', 'i': 'i', 'u': 'u', 'A': 'aː', 'I': 'iː', 'U': 'uː', '~': 'l'})

JS = '''import { readFileSync } from 'node:fs'; import { sons, mot } from '%s'; const o = {};
for (const t of JSON.parse(readFileSync(0))){ const w = t.split(' '), S = sons([w])[0]; o[t] = w.map((x, i) => { const m = mot(x), f = i < w.length - 1 ? S[i][0] : m.plein; return i === 0 && m.wasl ? m.debut + f : f; }); }
console.log(JSON.stringify(o));''' % os.path.join(HERE, '../../ecoute/suivi.js')
def sons(L): return json.loads(subprocess.run(['node', '--input-type=module', '-e', JS], input=json.dumps(L), capture_output=True, text=True, check=True).stdout)

def accent(m):
    v = [i for i, c in enumerate(m) if c in 'aiuAIU']
    if not v: return -1
    q = len(m) - 1 - v[-1]
    if len(v) == 1 or (m[v[-1]] in 'AIU' and q >= 1) or q >= 2: return v[-1]
    return v[-2] if len(v) == 2 or m[v[-2]] in 'AIU' or v[-1] - v[-2] - 1 >= 2 else v[-3]
def phon(mots):
    """Mots (sons de ecoute/suivi.js) -> [(symbole, genre)] : c consonne, d consonne double, b brève, l longue, s accent, e espace."""
    out = []
    for n, m in enumerate(mots):
        if n: out.append((' ', 'e'))
        s = accent(m)
        for i, c in enumerate(m):
            if i == s: out.append(('ˈ', 's'))
            dbl = c not in 'aiuAIU' and (i and m[i - 1] == c or i + 1 < len(m) and m[i + 1] == c)
            out += [(x, 'l' if c in 'AIU' else 'b' if c in 'aiu' else 'd' if dbl else 'c') for x in IPA[c]]
    return [p for p in out + [('.', 'p')] if p[0] in M.vocab]
@torch.no_grad()
def reference(mots):
    ph = phon(mots); ids = torch.LongTensor([[0] + [M.vocab[p[0]] for p in ph] + [0]]); r = V[len(ph) - 1]; r = r if r.dim() == 2 else r[None]; s = r[:, 128:]
    L = torch.full((1,), ids.shape[1], dtype=torch.long); mask = torch.zeros((1, ids.shape[1]), dtype=torch.bool)
    d = M.predictor.text_encoder(M.bert_encoder(M.bert(ids, attention_mask=(~mask).int())).transpose(-1, -2), s, L, mask); x, _ = M.predictor.lstm(d)
    D = (torch.sigmoid(M.predictor.duration_proj(x)).sum(-1)[0] / .8).round().clamp(min=1).long(); vs = [j for j, p in enumerate(ph) if p[1] in 'bl' and p[0] != 'ː']
    for j in vs:
        if ph[j][1] == 'b': D[j + 1] = min(max(int(D[j + 1]), 3), 5 if j == vs[-1] else 4)
        else: t = max(13, int(D[j + 1] + D[j + 2])); D[j + 1] = t - t // 2; D[j + 2] = t // 2
    idx = torch.repeat_interleave(torch.arange(ids.shape[1]), D); A = torch.zeros((1, ids.shape[1], len(idx))); A[0, idx, torch.arange(len(idx))] = 1
    F0, N = M.predictor.F0Ntrain(d.transpose(-1, -2) @ A, s); a = M.decoder(M.text_encoder(ids, L, mask) @ A, F0, N, r[:, :128]).squeeze().numpy().astype('float64')
    t = int(D[0]) * .025; B = []
    for p, x in zip(ph, D[1:]): B.append([p[1], p[0], t, t + int(x) * .025]); t += int(x) * .025
    return a, B

# ---- L'alignement ----
def banc(nb=40, nfft=1024):
    m = lambda f: 2595 * np.log10(1 + f / 700); p = 700 * (10 ** (np.linspace(m(80), m(7600), nb + 2) / 2595) - 1); fr = np.fft.rfftfreq(nfft, 1 / SR)
    return np.stack([np.clip(np.minimum((fr - p[i]) / (p[i + 1] - p[i]), (p[i + 2] - fr) / (p[i + 2] - p[i + 1])), 0, None) for i in range(nb)])
FB = banc()
def traits(a, hop=120):
    a = np.pad(a, (300, 300)); n = (len(a) - 600) // hop + 1; F = np.stack([np.abs(np.fft.rfft(a[i * hop:i * hop + 600] * np.hanning(600), 1024)) ** 2 for i in range(n)])
    C = dct(np.log(F @ FB.T + 1e-7), axis=1, norm='ortho')[:, :14]; C = (C - C.mean(0)) / (C.std(0) + 1e-6); C[:, 0] *= 1.5; return np.hstack([C, 2 * np.gradient(C, axis=0)])
def dtw(X, Y):
    D = ((X[:, None] - Y[None]) ** 2).sum(-1) ** .5; n, m = D.shape; A = np.full((n + 1, m + 1), 1e18); A[0, 0] = 0; B = np.zeros((n + 1, m + 1), int)
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            d = D[i - 1, j - 1]; c = (A[i - 1, j - 1] + d, A[i - 1, j] + d * 1.15, A[i, j - 1] + d * 1.15); q = int(np.argmin(c)); A[i, j] = c[q]; B[i, j] = q
    i, j, P = n, m, {}
    while i > 0 and j > 0: P.setdefault(i - 1, []).append(j - 1); q = B[i, j]; i, j = (i - 1, j - 1) if q == 0 else (i - 1, j) if q == 1 else (i, j - 1)
    return P
def aligner(a, ref):
    r, B = ref; X = traits(r); P = dtw(X, traits(a)); pos = lambda s: np.mean(P[min(max(int(s / .005), 0), len(X) - 1)]) * .005; G = []
    for g, s, u, v in B:
        if s == 'ː': G[-1][3] = pos(v)
        elif g != 's': G.append([g, s, pos(u), pos(v)])
    return G

# ---- Le réglage ----
def rogner(a):
    h = SR // 100; n = len(a) // h; e = np.sqrt((a[:n * h].reshape(n, h) ** 2).mean(1)); on = np.where(e > e.max() * .012)[0]; return a[max(0, on[0] * h - 240):min(len(a), (on[-1] + 1) * h + 480)]
def regler(a, G, breve=.12, longue=.36, finale=.17, cons=1.3, double=1.55, doux=.6):
    snd = parselmouth.Sound(a, SR); T = len(a) / SR; m = call(snd, 'To Manipulation', .005, 75, 400); dt = call('Create DurationTier', 'd', 0, T); der = [i for i, g in enumerate(G) if g[0] in 'bl' + 'cd'][-1]; P = {}
    for i, (g, s, u, v) in enumerate(G):
        d = max(v - u, .02)
        if v - u < .012: continue
        f = max(1, min(longue / max(d, .09), 2.6)) if g == 'l' else min(max(1 + ((finale if i == der else breve) / max(d, .05) - 1) * doux, .75), 1.7) if g == 'b' else double if g == 'd' else cons
        P[round(u + .004, 4)] = f; P[round(v - .004, 4)] = f
    for t in sorted(P):
        if 0 < t < T: call(dt, 'Add point', t, P[t])
    call([m, dt], 'Replace duration tier'); return call(m, 'Get resynthesis (overlap-add)').values[0]
GARDES = (.01, .04, .07, .10, .135)   # de la plus courte à la plus longue : à égalité, fins.mjs garde la première
def finir(a, G, garde, fondu=.05):
    """Une voyelle brève en fin de mot traîne souvent jusqu'à sonner longue : on la coupe en douceur, `garde` secondes après son début estimé."""
    g = [x for x in G if x[0] in 'bcdl'][-1]; n = min(len(a), int((g[2] + garde) * SR)); x = a[:n].copy(); h = int(fondu * SR); x[-h:] *= np.cos(np.linspace(0, np.pi / 2, h)) ** 2; return x
def lire(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, 'float32').astype('float64')
def mesurer(G, g): return [round((v - u) * 1000) for x, s, u, v in G if x == g]

def uniforme(W, mots, f=1.3):
    """Quand l'alignement s'est trompé (fins.mjs entend mieux la prise d'origine) : ralentir tout le son d'un même facteur."""
    A = json.load(open(W + '/arabe-brut.json')); g = W + '/imposes.json'; I = json.load(open(g)) if os.path.exists(g) else {}
    for t in mots:
        a = rogner(lire(A[t])); m = call(parselmouth.Sound(a, SR), 'To Manipulation', .005, 75, 400); d = call('Create DurationTier', 'd', 0, len(a) / SR); call(d, 'Add point', 0, f); call([m, d], 'Replace duration tier')
        I[t] = f"{W}/ar/uni-{hashlib.md5(t.encode()).hexdigest()[:12]}.wav"; sf.write(I[t], call(m, 'Get resynthesis (overlap-add)').values[0], SR)
    json.dump(I, open(g, 'w'), ensure_ascii=False)

if __name__ == '__main__' and len(sys.argv) > 2: uniforme(os.path.abspath(sys.argv[1]), sys.argv[2].split('|')); sys.exit()
if __name__ == '__main__':
    W = os.path.abspath(sys.argv[1]); A = json.load(open(W + '/arabe-brut.json')); os.makedirs(W + '/ar', exist_ok=True); S = sons(list(A)); O = {}; FIN = {}; avant = {'l': [], 'b': []}; apres = {'l': [], 'b': []}
    for t, f in A.items():
        out = f"{W}/ar/{hashlib.md5((t + f).encode()).hexdigest()[:12]}.wav"; O[t] = out
        if os.path.exists(out): continue
        ref = reference(S[t]); a = rogner(lire(f)); G = aligner(a, ref); b = regler(a, G); H = aligner(b, ref)
        if any(x < 290 for x in mesurer(H, 'l')): b = regler(b, [[g if g == 'l' else 'n', s, u, v] for g, s, u, v in H], cons=1); H = aligner(b, ref)
        if [x for x in H if x[0] in 'bcdl'][-1][0] == 'b':   # plusieurs coupes : fins.mjs dira laquelle s'entend vraiment brève
            FIN[t] = []
            for i, k in enumerate(GARDES): v = out.replace('.wav', f'~{i}.wav'); sf.write(v, finir(b, H, k), SR); FIN[t].append(v)
            b = finir(b, H, GARDES[-1])
        for g in 'lb': avant[g] += mesurer(G, g); apres[g] += mesurer(H, g)
        sf.write(out, b, SR); print(t, '| longues', mesurer(G, 'l'), '->', mesurer(H, 'l'), '| brèves', mesurer(H, 'b'), '|', round(len(a) / SR, 2), '->', round(len(b) / SR, 2), 's', flush=True)
    # Terminaisons seules (« ـهُ »), découpées dans un mot déjà réglé : DECOUPES du script = { "ـهُ": ("كِتَابُهُ", nombre de sons) }
    for t, (mot, n) in (json.load(open(W + '/decoupes.json')) if os.path.exists(W + '/decoupes.json') else {}).items():
        out = f"{W}/ar/fin-{hashlib.md5((t + O[mot]).encode()).hexdigest()[:12]}.wav"; O[t] = out
        a, _ = sf.read(O[mot]); G = [g for g in aligner(a, reference(S[mot])) if g[0] in 'bcdl']; h = SR // 80; FIN.pop(t, None)
        if n > 0: x = a[max(0, int((G[-n][2] - .02) * SR)):].copy(); x[:h] *= np.linspace(0, 1, h)
        else: x = a[:int(G[-n - 1][3] * SR)].copy(); x[-2 * h:] *= np.linspace(1, 0, 2 * h)   # n négatif : les premiers sons du mot
        sf.write(out, x, SR)
    json.dump(O, open(W + '/arabe.json', 'w'), ensure_ascii=False, indent=0)
    json.dump(FIN, open(W + '/finales.json', 'w'), ensure_ascii=False)   # puis : node tools/silma/fins.mjs <dossier>/finales.json
    if avant['b']: print('médianes : longue', np.median(avant['l'] or [0]), '->', np.median(apres['l'] or [0]), 'ms ; brève', np.median(avant['b']), '->', np.median(apres['b']), 'ms')
