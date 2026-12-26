"""Fabrique un podcast de révision à partir d'un script (script_rentree.py). Tout se fait hors du dépôt.

  python tools/podcast/monter.py <script> <dossier de travail> voix    voix française (Kokoro)
  python tools/podcast/monter.py <script> <dossier de travail> ecoute  Whisper réécoute chaque phrase française
  python tools/podcast/monter.py <script> <dossier de travail> son     montage : <dossier>/sortie/*.mp3 avec chapitres

Le dossier de travail contient arabe.json : { "texte vocalisé": "chemin du son" } (sons de l'app ou prises SILMA).
Voix française : Kokoro-82M (Apache-2.0), voix ff_siwis ; pip install onnxruntime soundfile numpy, apt install espeak-ng.
Modèle : model.onnx, voices.bin et tokens.txt de huggingface.co/csukuangfj/kokoro-multi-lang-v1_0 (dossier : variable KOKORO).
"""
import hashlib, importlib, json, os, subprocess, sys, time
import numpy as np, soundfile as sf
SR = 24000
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
S = importlib.import_module(sys.argv[1].replace('.py', '')); W = os.path.abspath(sys.argv[2]); os.makedirs(W + '/fr', exist_ok=True)
cle = lambda t: hashlib.md5(t.encode()).hexdigest()[:12]
fichier = lambda t: f'{W}/fr/{cle(t)}.wav'

def lire(ep):
    """Le script d'un épisode -> suite d'événements : ('fr', texte) ('ar', texte) ('p', s) ('ch', titre) ('bip',)."""
    E = []
    def fr(t): E.append(('fr', t)); E.append(('p', .35))
    def ar(t): E.append(('ar', t)); E.append(('p', .35))
    def p(s): E.append(('p', s))
    def ch(t): E.append(('p', 1.2)); E.append(('ch', t))
    def rep(t, s=2.6): E.extend([('p', .15), ('ar', t), ('p', s), ('ar', t), ('p', 1.5)])
    def reponse(t, s): E.extend([('bip',), ('p', s), ('ar', t), ('p', 1.9), ('ar', t), ('p', 1.4)])
    def q(f, a, s=4.5):
        for i, x in enumerate(f.split('|')):
            if not x.strip(): continue
            E.extend([('ar' if i % 2 else 'fr', x.strip()), ('p', .25)])
        reponse(a, s)
    def v(a, f, s=4.5): E.extend([('ar', a), ('p', .8), ('ar', a), ('p', .2), ('bip',), ('p', s), ('fr', f), ('p', .5), ('ar', a), ('p', 1.4)])
    # Les fonctions remplissent E dans l'ordre d'écriture : Python évalue la liste de gauche à droite.
    ep(ch, fr, ar, rep, q, v, p)
    return E
EPS = [(nom, titre, lire(ep)) for nom, titre, ep in S.EPISODES]
FR = list(dict.fromkeys(e[1] for _, _, E in EPS for e in E if e[0] == 'fr'))
AR = list(dict.fromkeys(e[1] for _, _, E in EPS for e in E if e[0] == 'ar'))

KOKORO = os.environ.get('KOKORO', '/home/claude/models/kokoro') + '/'   # model.onnx, voices.bin, tokens.txt

def sons_fr(t):
    """Texte français -> alphabet phonétique (espeak-ng), en gardant la ponctuation, qui donne l'intonation."""
    import re
    out = []
    for m in re.split(r'([.,:;!?]+)', t.replace('’', "'")):
        if not m.strip(): continue
        if re.fullmatch(r'[.,:;!?]+', m): out.append(m[0]); continue
        x = subprocess.run(['espeak-ng', '-q', '-v', 'fr-fr', '--ipa', m.strip()], capture_output=True, text=True).stdout
        out.append((' ' if out else '') + re.sub(r'\([a-z-]+\)', '', x).replace('\n', ' ').replace('-', '').replace('\u0361', '').replace('_', '').strip())
    return ''.join(out)

def voix():
    import onnxruntime as ort
    J = {}
    for l in open(KOKORO + 'tokens.txt', encoding='utf-8'): k, i = l.rstrip('\n').rsplit(' ', 1); J[k or ' '] = int(i)
    V = np.fromfile(KOKORO + 'voices.bin', 'float32').reshape(-1, 510, 256)[30]   # 30 = ff_siwis, la voix française
    o = ort.SessionOptions(); o.intra_op_num_threads = int(os.environ.get('FILS', '2')); m = ort.InferenceSession(KOKORO + 'model.onnx', o); n = 0
    for t in FR:
        if os.path.exists(fichier(t)): continue
        x = [J[c] for c in sons_fr(t) if c in J]
        a = m.run(None, {'tokens': np.array([[0] + x + [0]], 'int64'), 'style': V[min(len(x), 509)][None], 'speed': np.array([.9 if len(t) < 60 else .96], 'float32')})[0].reshape(-1)
        sf.write(fichier(t), a, SR); n += 1
    print(len(FR), 'phrases françaises, dont', n, 'nouvelles')

def ecoute():
    import re, difflib, sherpa_onnx, unicodedata
    D = os.environ.get('WHISPER', '/home/claude/models/sherpa-onnx-whisper-small'); f = [x for x in os.listdir(D)]
    g = lambda k: D + '/' + sorted([x for x in f if k in x], key=lambda x: 'int8' not in x)[0]
    r = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=g('encoder'), decoder=g('decoder'), tokens=g('tokens'), language='fr', num_threads=int(os.environ.get('FILS', '2')))
    N = lambda s: re.sub(r'[^a-z ]', '', unicodedata.normalize('NFD', s.lower().replace('’', "'").replace("'", ' ').replace('-', ' ')).encode('ascii', 'ignore').decode()).split()
    B = []
    for t in FR:
        a, sr = sf.read(fichier(t), dtype='float32'); s = r.create_stream(); s.accept_waveform(sr, np.concatenate([np.zeros(int(sr * .3), 'float32'), a, np.zeros(int(sr * .5), 'float32')])); r.decode_stream(s)
        x = s.result.text.strip(); n = difflib.SequenceMatcher(None, N(t), N(x)).ratio(); B.append((n, round(len(a) / sr, 1), t, x))
    B.sort(); json.dump(B, open(W + '/ecoute.json', 'w'), ensure_ascii=False, indent=0)
    for b in B:
        if b[0] < .8: print(round(b[0], 2), b[1], 's |', b[2], '=>', b[3])

def net(a, sr):
    """Coupe les silences des bords (sans toucher aux fins faibles) et met la voix au même niveau partout."""
    if sr != SR:
        a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-ar', str(SR), '-f', 'f32le', '-'], input=a.astype('float32').tobytes(), capture_output=True).stdout, 'float32').copy()
    h = SR // 100; n = len(a) // h; e = np.sqrt((a[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-9; pic = e.max(); on = np.where(e > pic * .012)[0]
    a = a[max(0, on[0] * h - SR // 20): min(len(a), (on[-1] + 1) * h + SR // 10)].copy(); k = SR // 100; a[:k] *= np.linspace(0, 1, k); a[-k:] *= np.linspace(1, 0, k)
    fort = e[e > pic * .12]; g = .11 / np.sqrt((fort ** 2).mean()); a *= g; m = np.abs(a).max(); return a * min(1, .92 / m)

def ouvrir(f):
    x = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout; return net(np.frombuffer(x, 'float32').copy(), SR)

def bip():
    t = np.arange(int(SR * .34)) / SR; f = lambda hz, d: np.where(t >= d, np.sin(2 * np.pi * hz * (t - d)) * np.exp(-(t - d) * 16), 0); x = .13 * (f(880, 0) + f(1318.5, .09)); x[-240:] *= np.linspace(1, 0, 240); return x.astype('float32')

def son():
    A = json.load(open(W + '/arabe.json')); manque = [t for t in AR if not os.path.exists(A.get(t, ''))]
    if manque: sys.exit('Sons arabes manquants : ' + ' | '.join(manque))
    C = {t: ouvrir(A[t]) for t in AR}; F = {t: net(*sf.read(fichier(t), dtype='float32')) for t in FR}; B = bip(); os.makedirs(W + '/sortie', exist_ok=True); plan = {}
    for num, (nom, titre, E) in enumerate(EPS, 1):
        morceaux, n, chaps, L = [], 0, [], []
        for e in E:
            x = np.zeros(int(e[1] * SR), 'float32') if e[0] == 'p' else B if e[0] == 'bip' else F[e[1]] if e[0] == 'fr' else C[e[1]] if e[0] == 'ar' else None
            if x is None: chaps.append((n / SR, e[1])); continue
            if e[0] in ('fr', 'ar'): L.append((round(n / SR, 2), round((n + len(x)) / SR, 2), e[0], e[1]))
            morceaux.append(x); n += len(x)
        a = np.concatenate(morceaux + [np.zeros(SR, 'float32')]); fin = len(a) / SR; brut = f'{W}/{nom}.wav'; sf.write(brut, a, SR)
        meta = f'{W}/{nom}.txt'; esc = lambda s: s.replace('=', '\\=').replace(';', '\\;').replace('#', '\\#')
        with open(meta, 'w') as o:
            o.write(f";FFMETADATA1\ntitle={esc(titre)}\nartist=Révisions La Madrassa\nalbum={esc(S.ALBUM)}\ntrack={num}/{len(EPS)}\nlanguage=fra\n")
            for i, (d, t) in enumerate(chaps): o.write(f"[CHAPTER]\nTIMEBASE=1/1000\nSTART={int(d * 1000)}\nEND={int((chaps[i + 1][0] if i + 1 < len(chaps) else fin) * 1000)}\ntitle={esc(t)}\n")
        icone = os.path.join(HERE, '../../icons/icon-512.png'); sortie = f'{W}/sortie/{S.FICHIER} {nom}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', brut, '-i', meta, '-i', icone, '-map', '0:a', '-map', '2:v', '-map_metadata', '1', '-map_chapters', '1', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=7', '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', '-c:v', 'mjpeg', '-disposition:v', 'attached_pic', '-id3v2_version', '3', sortie], check=True)
        plan[nom] = {'duree': fin, 'chapitres': chaps, 'lignes': L}; print(nom, f'{int(fin // 60)} min {int(fin % 60):02d}', round(os.path.getsize(sortie) / 1e6, 1), 'Mo'); [print('   ', f'{int(d // 60)}:{int(d % 60):02d}', t) for d, t in chaps]
    json.dump(plan, open(W + '/plan-montage.json', 'w'), ensure_ascii=False)

if __name__ == '__main__': {'voix': voix, 'ecoute': ecoute, 'son': son}[sys.argv[3]]()
