"""Des prises SILMA aux sons de l'app : choisit, règle les voyelles longues, encode, réécoute. Prend la suite de gen.py.

  python tools/silma/finir.py <prises> <éléments.json> <travail>      écrit <travail>/mp4/<id>.mp4 (à copier dans audio/)
  python tools/silma/finir.py --encoder <son.wav> <sortie.mp4>        encode seulement un son choisi à la main

Éléments : [{"id", "say"}], prises <id>__0.wav, <id>__1.wav… (celles de gen.py). Pour chaque texte :
1. fins.mjs classe les prises ; 2. longueurs.py allonge les voyelles longues ; 3. fins.mjs compare la prise et sa version
réglée, la réglée passe si elle s'entend au moins aussi bien ; 4. encodage ; 5. fins.mjs réécoute le .mp4, car un encodage
peut rogner une fin. Les lignes « À VOIR » sont à refaire (gen.py --k0 3 --takes 3), à réécouter avec Whisper (pick.py),
ou à dire dans un groupe de mots puis à couper : voir docs/audio/voix.md.
Il faut l'environnement SILMA, celui de longueurs.py, ffmpeg, et « npm install --no-save onnxruntime-node » dans le dépôt."""
import glob, json, os, re, subprocess, sys, tempfile
import numpy as np, soundfile as sf
ICI = os.path.dirname(os.path.abspath(__file__)); DEPOT = os.path.dirname(os.path.dirname(ICI))
lire = lambda p: json.load(open(p, encoding='utf-8'))
def ecrire(p, o): json.dump(o, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
def encoder(f, mp4):
    """Gain fixe et coupe prudente. loudnorm et silenceremove rognaient les voyelles finales faibles et le n du tanwîn."""
    x, sr = sf.read(f, dtype='float32'); x = x if x.ndim == 1 else x.mean(1); h = int(sr * .01)
    e = np.array([np.sqrt(np.mean(x[k:k + h] ** 2)) for k in range(0, len(x) - h + 1, h)]); on = np.where(e > np.abs(x).max() * 10 ** (-52 / 20))[0]
    x = x[max(0, on[0] * h - int(.02 * sr)):min(len(x), (on[-1] + 1) * h + int(.05 * sr))].copy(); n = int(.008 * sr); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    v = e[e > e.max() * .05]; g = min(10 ** (-17 / 20) / np.sqrt(np.mean(v ** 2)), 10 ** (-1.5 / 20) / np.abs(x).max())
    w = os.path.join(tempfile.mkdtemp(), 'x.wav'); sf.write(w, np.concatenate([np.zeros(int(.08 * sr)), x * g, np.zeros(int(.2 * sr))]), sr)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ar', '44100', '-ac', '1', '-c:a', 'aac', '-b:a', '64k', mp4], check=True)
def ecouter(p):
    """fins.mjs sur { texte: [sons] } : le choix, et pour chaque son (entendu, flou, écart sans voyelle finale)."""
    s = subprocess.run(['node', os.path.join(ICI, 'fins.mjs'), p], capture_output=True, text=True, encoding='utf-8', cwd=DEPOT)
    if s.returncode: sys.exit(s.stderr[-800:])
    N = {}
    for l in s.stdout.splitlines():
        m = re.match(r'(.*?) \| (.+?) \| entendu (.*?) \| flou (\S+) \| autre voyelle (\S+) \| sans voyelle (\S+)', l)
        if m: N[(m[1], m[2])] = (m[3], float(m[4]), float(m[6]))
    return lire(p[:-5] + '-choix.json'), N
if __name__ == '__main__':
    if sys.argv[1:2] == ['--encoder']: encoder(sys.argv[2], sys.argv[3]); sys.exit()
    if len(sys.argv) != 4: sys.exit(__doc__)
    prises, W = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[3]); os.makedirs(W + '/mp4', exist_ok=True); ids = {}; P = {}
    for x in lire(sys.argv[2]):
        L = sorted(glob.glob(os.path.join(glob.escape(prises), x['id'] + '__*.wav')))
        if L: ids[x['say']] = x['id']; P[x['say']] = L
        else: print('aucune prise :', x['id'])
    nom = os.path.basename
    ecrire(W + '/prises.json', P); brut, _ = ecouter(W + '/prises.json'); ecrire(W + '/arabe-brut.json', brut); ecrire(W + '/decoupes.json', {})
    subprocess.run([sys.executable, os.path.join(DEPOT, 'tools', 'podcast', 'longueurs.py'), W], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    regle, fin = lire(W + '/arabe.json'), lire(W + '/finales.json')
    ecrire(W + '/compare.json', {t: [brut[t], regle[t]] + fin.get(t, []) for t in ids}); choix, N = ecouter(W + '/compare.json'); garde = {}
    for t in ids:
        r, c, k = N[(t, nom(brut[t]))], N[(t, nom(choix[t]))], N[(t, nom(regle[t]))]
        garde[t] = regle[t] if k[1] <= min(r[1], c[1]) + .05 and k[2] >= r[2] - .3 else choix[t]; encoder(garde[t], f'{W}/mp4/{ids[t]}.mp4')
    ecrire(W + '/fini.json', {t: [f'{W}/mp4/{ids[t]}.mp4'] for t in ids}); _, F = ecouter(W + '/fini.json')
    for t, i in ids.items():
        e, flou, sans = F[(t, i + '.mp4')]; print('À VOIR' if flou > .6 or sans < -2 else 'ok    ', i, t, '| entendu', e, '| flou', flou, '| réglé' if garde[t] == regle[t] else '| brut')
