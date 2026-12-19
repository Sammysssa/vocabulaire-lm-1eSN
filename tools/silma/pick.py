"""Réécoute chaque prise avec Whisper (même note que tools/best_of.py), garde la meilleure,
la nettoie (silence de fin, petite marge) et l'encode en AAC comme les audios de l'app.
Usage : python tools/silma/pick.py <dossier des prises> <éléments.json> <sortie>
Un élément peut avoir "person" (forme conjuguée) et "check" (texte attendu tel qu'on l'entend)."""
import sys, os, glob, json, subprocess
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import best_of as bo
takes, items_f, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
asr = bo.make_asr()
items = json.load(open(items_f, encoding='utf-8'))
sc_f = os.path.join(out, 'scores.json')
scores = json.load(open(sc_f, encoding='utf-8')) if os.path.exists(sc_f) else {}
for it in items:
    fs = sorted(glob.glob(os.path.join(takes, it['id'] + '__*.wav')))
    if not fs: continue
    best = None
    for f in fs:
        h = asr(f); p = it.get('person')
        tgt = [it.get('check') or it['say']] + ([it['say']] if it.get('check') else [])
        s = max(bo.conj_score(h, t, p) if p else bo.strict(h, t) for t in tgt)
        # Fin coupée (le son s'arrête encore fort) : la prise est pénalisée.
        import soundfile as _sf, numpy as _np
        x, sr = _sf.read(f); tail = x[-int(sr * 0.08):]
        if _np.abs(x).max() < 0.02: continue  # prise muette (arrive parfois)
        if len(tail) and 20 * _np.log10(_np.sqrt(_np.mean(tail ** 2)) + 1e-9) > -35: s *= 0.5
        if best is None or s > best[1]: best = (f, s, h)
    if best is None: continue
    dst = os.path.join(out, it['id'] + '.mp4')
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', best[0], '-af',
                    'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,'
                    'adelay=80:all=1,apad=pad_dur=0.15,loudnorm=I=-18:TP=-1.5:LRA=7,aresample=44100',
                    '-ac', '1', '-c:a', 'aac', '-b:a', '64k', dst], check=True)
    scores[it['id']] = {'score': round(best[1], 2), 'heard': best[2], 'take': os.path.basename(best[0]), 'say': it['say']}
    print(it['id'], round(best[1], 2), repr(best[2]), flush=True)
json.dump(scores, open(sc_f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
