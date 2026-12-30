"""Fabrique un podcast de révision à partir d'un script (script_rentree.py). Tout se fait hors du dépôt.

  python tools/podcast/monter.py <script> <dossier de travail> voix    voix française (Supertonic 3)
  python tools/podcast/monter.py <script> <dossier de travail> ecoute  Whisper réécoute chaque phrase française
  python tools/podcast/monter.py <script> <dossier de travail> son     montage : <dossier>/sortie/*.mp3 avec chapitres

Le dossier de travail contient arabe.json : { "texte vocalisé": "chemin du son" } (sons de l'app ou prises SILMA).
Voix française : Supertonic 3 (modèle OpenRAIL-M, sur processeur) ; pip install supertonic soundfile. Voix et vitesse : VOIX et VITESSE du script.
"""
import hashlib, importlib, json, os, subprocess, sys, time
import numpy as np, soundfile as sf
SR = 24000
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
S = importlib.import_module(sys.argv[1].replace('.py', '')); W = os.path.abspath(sys.argv[2]); os.makedirs(W + '/fr', exist_ok=True)
cle = lambda t: hashlib.md5((S.VOIX + str(S.VITESSE) + t).encode()).hexdigest()[:12]
fichier = lambda t: f'{W}/fr/{cle(t)}.wav'

def lire(ep):
    """Le script d'un épisode -> suite d'événements : ('fr', texte) ('ar', texte) ('p', s) ('ch', titre) ('bip',)."""
    E = []; arabe = lambda t: any('\u0600' <= c <= '\u06ff' for c in t); T = getattr(S, 'TEMPO', 1)
    def p(s): E.append(('p', s * T))
    def fr(t, s=None): E.append(('fr', t)); p(s if s is not None else .45 if t[-1] in ':,' else .9)
    def ar(t, s=.8):
        if t[0] == 'ـ': E.append(('ar', t)); p(.5)   # une terminaison seule est très courte : on la dit deux fois
        E.append(('ar', t)); p(s)
    def ch(t): p(1.6); E.append(('ch', t))
    def rep(t, s=3.4): p(.2); ar(t, s); ar(t, 2.4)
    def dire(L, s=.5): [ar(x, s) if arabe(x) else fr(x, s if x[-1] in ':,' else .7) for x in L]
    def question(f):   # « Il a cassé.|كَسَرَ|Et : il casse ? »
        for x in f.split('|'):
            if x.strip(): (ar if arabe(x) else fr)(x.strip(), .35)
    def q(f, a, pq=(), s=None):
        s = s or 7; question(f); E.append(('bip',)); p(s); ar(a, 1.3); dire(pq); p(.2); ar(a, 3.4); ar(a, 2.2)
    def v(a, f, pq=(), s=6): ar(a, 1.4); ar(a, .4); E.append(('bip',)); p(s); fr(f); dire(pq); p(.2); ar(a, 2.6)
    def guide(but, etapes, a, s=7):
        fr(but, 1.1)
        for f, r, d in etapes: fr(f, .3); E.append(('bip',)); p(d); (ar if arabe(r) else fr)(r, 1.3)
        fr("Assemble le tout.", .3); E.append(('bip',)); p(s); ar(a, 3.4); ar(a, 2.4)
    ep(ch, fr, ar, rep, q, v, p, guide)
    return E
CHOIX = sys.argv[4].split(',') if len(sys.argv) > 4 else None   # « 1,3 » : seulement ces épisodes
EPS = [(nom, titre, lire(ep)) for nom, titre, ep in S.EPISODES if not CHOIX or nom[0] in CHOIX]
FR = list(dict.fromkeys(e[1] for _, _, E in EPS for e in E if e[0] == 'fr'))
AR = list(dict.fromkeys(e[1] for _, _, E in EPS for e in E if e[0] == 'ar'))

def voix():
    """Dit chaque phrase ; après une écoute, redit cinq fois celles que Whisper a mal comprises (l'écoute garde la meilleure)."""
    from supertonic import TTS
    m = TTS(auto_download=True); st = m.get_voice_style(voice_name=S.VOIX); n = 0; notes = W + '/ecoute.json'
    def dire(t, f, pas=12): a, _ = m.synthesize(t, voice_style=st, lang='fr', speed=S.VITESSE, total_steps=pas); sf.write(f, np.asarray(a).reshape(-1), m.sample_rate)
    for t in FR:
        if not os.path.exists(fichier(t)): dire(t, fichier(t)); n += 1
    flou = [t for t, (note, _) in json.load(open(notes)).items() if note < .85 and t in FR] if os.path.exists(notes) else []
    for t in flou: [dire(t, fichier(t).replace('.wav', f'~{i}.wav'), p) for i, p in enumerate((8, 10, 14, 16, 20)) if not os.path.exists(fichier(t).replace('.wav', f'~{i}.wav'))]
    print(len(FR), 'phrases françaises, dont', n, 'nouvelles et', len(flou), 'redites')

def ecoute():
    import re, difflib, glob, shutil, sherpa_onnx, unicodedata
    D = os.environ.get('WHISPER', os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), '.models', 'sherpa-onnx-whisper-small')); f = os.listdir(D); notes = W + '/ecoute.json'
    g = lambda k: D + '/' + sorted([x for x in f if k in x], key=lambda x: 'int8' not in x)[0]
    r = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=g('encoder'), decoder=g('decoder'), tokens=g('tokens'), language='fr', num_threads=int(os.environ.get('FILS', '2')))
    N = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', s.lower().replace('œ', 'oe')).encode('ascii', 'ignore').decode())
    def lu(t, f):
        a, sr = sf.read(f, dtype='float32'); s = r.create_stream(); z = np.zeros(int(sr * .4), 'float32'); s.accept_waveform(sr, np.concatenate([z, a, z])); r.decode_stream(s)
        x = s.result.text.strip(); return difflib.SequenceMatcher(None, N(t), N(x)).ratio(), x
    B = json.load(open(notes)) if os.path.exists(notes) else {}
    for t in FR:
        if t not in B: B[t] = lu(t, fichier(t))
        for alt in glob.glob(glob.escape(fichier(t)[:-4]) + '~*.wav'):
            n = lu(t, alt)
            if n[0] > B[t][0]: shutil.copy(alt, fichier(t)); B[t] = n
            os.replace(alt, alt + '.vu')
    json.dump(B, open(notes, 'w'), ensure_ascii=False, indent=0)
    for t in sorted(FR, key=lambda t: B[t][0]):
        if B[t][0] < .85: print(round(B[t][0], 2), '|', t, '=>', B[t][1])

def net(a, sr, niveau=.10):
    """Coupe les silences des bords (sans toucher aux fins faibles) et met la voix au même niveau partout."""
    if sr != SR:
        a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-ar', str(SR), '-f', 'f32le', '-'], input=a.astype('float32').tobytes(), capture_output=True).stdout, 'float32').copy()
    h = SR // 100; n = len(a) // h; e = np.sqrt((a[:n * h].reshape(n, h) ** 2).mean(1)) + 1e-9; pic = e.max(); on = np.where(e > pic * .012)[0]
    a = a[max(0, on[0] * h - SR // 20): min(len(a), (on[-1] + 1) * h + SR // 10)].copy(); k = SR // 100; a[:k] *= np.linspace(0, 1, k); a[-k:] *= np.linspace(1, 0, k)
    fort = e[e > pic * .12]; g = niveau / np.sqrt((fort ** 2).mean()); a *= g; m = np.abs(a).max(); return a * min(1, .92 / m)

def ouvrir(f):
    x = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout; return net(np.frombuffer(x, 'float32').copy(), SR)

def bip():
    t = np.arange(int(SR * .34)) / SR; f = lambda hz, d: np.where(t >= d, np.sin(2 * np.pi * hz * (t - d)) * np.exp(-(t - d) * 16), 0); x = .13 * (f(880, 0) + f(1318.5, .09)); x[-240:] *= np.linspace(1, 0, 240); return x.astype('float32')

def son():
    A = json.load(open(W + '/arabe.json')); [A.update(json.load(open(W + '/' + c))) for c in ('finales-choix.json', 'imposes.json') if os.path.exists(W + '/' + c)]; A = {t: os.path.join(W, f) for t, f in A.items()}; manque = [t for t in AR if not os.path.exists(A.get(t, ''))]
    if manque: sys.exit('Sons arabes manquants : ' + ' | '.join(manque))
    C = {t: ouvrir(A[t]) for t in AR}; F = {t: net(*sf.read(fichier(t), dtype='float32'), .13) for t in FR}; B = bip(); os.makedirs(W + '/sortie', exist_ok=True); plan = {}
    for nom, titre, E in EPS:
        num = int(nom[0])
        morceaux, n, chaps, L = [], 0, [], []
        for e in E:
            x = np.zeros(int(e[1] * SR), 'float32') if e[0] == 'p' else B if e[0] == 'bip' else F[e[1]] if e[0] == 'fr' else C[e[1]] if e[0] == 'ar' else None
            if x is None: chaps.append((n / SR, e[1])); continue
            if e[0] in ('fr', 'ar'): L.append((round(n / SR, 2), round((n + len(x)) / SR, 2), e[0], e[1]))
            morceaux.append(x); n += len(x)
        a = np.concatenate(morceaux + [np.zeros(SR, 'float32')]); fin = len(a) / SR; brut = f'{W}/{nom}.wav'; sf.write(brut, a, SR)
        meta = f'{W}/{nom}.txt'; esc = lambda s: s.replace('=', '\\=').replace(';', '\\;').replace('#', '\\#')
        with open(meta, 'w') as o:
            o.write(f";FFMETADATA1\ntitle={esc(titre)}\nartist=Révisions La Madrassa\nalbum={esc(S.ALBUM)}\ntrack={num}/{len(S.EPISODES)}\nlanguage=fra\n")
            for i, (d, t) in enumerate(chaps): o.write(f"[CHAPTER]\nTIMEBASE=1/1000\nSTART={int(d * 1000)}\nEND={int((chaps[i + 1][0] if i + 1 < len(chaps) else fin) * 1000)}\ntitle={esc(t)}\n")
        icone = os.path.join(HERE, '../../icons/icon-512.png'); sortie = f'{W}/sortie/{S.FICHIER} {nom}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', brut, '-i', meta, '-i', icone, '-map', '0:a', '-map', '2:v', '-map_metadata', '1', '-map_chapters', '1', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=7', '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '96k', '-c:v', 'mjpeg', '-disposition:v', 'attached_pic', '-id3v2_version', '3', sortie], check=True)
        plan[nom] = {'duree': fin, 'chapitres': chaps, 'lignes': L}; print(nom, f'{int(fin // 60)} min {int(fin % 60):02d}', round(os.path.getsize(sortie) / 1e6, 1), 'Mo'); [print('   ', f'{int(d // 60)}:{int(d % 60):02d}', t) for d, t in chaps]
    json.dump(plan, open(W + '/plan-montage.json', 'w'), ensure_ascii=False)

if __name__ == '__main__': {'voix': voix, 'ecoute': ecoute, 'son': son}[sys.argv[3]]()
