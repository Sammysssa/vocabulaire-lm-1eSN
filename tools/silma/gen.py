"""Prononciations avec SILMA TTS (silma-ai/silma-tts, Apache-2.0), voix de référence de la démo officielle.

Installation (Python 3.12 ; torch se télécharge depuis PyPI, environ 7 Go avec CUDA) :
    uv venv -p 3.12 silma-env && . silma-env/bin/activate && uv pip install silma-tts sherpa-onnx
Le modèle vient de huggingface.co (domaines à autoriser : huggingface.co, *.huggingface.co, *.hf.co).

Usage : python tools/silma/gen.py <dossier des prises> <éléments.json> [--takes 2] [--nfe 16] [--only id…]
Éléments : [{"id": ..., "say": "texte vocalisé"}]. Écrit <dossier>/<id>__<k>.wav, puis tools/silma/pick.py
choisit la meilleure prise avec Whisper. Environ 20 s par prise sur 2 cœurs, sans carte graphique.
ref.wav : les 4,8 premières secondes de silma-ref-voice-commercial.wav (Space silma-tts-v1-demo), + 0,3 s de silence.
"""
import json, os, sys, time, argparse
import torch
torch.set_num_threads(int(os.environ.get('SILMA_FILS', '2')))
import silma_tts.api as _api
from silma_tts.api import SilmaTTS
# La voix de référence de la démo dure 8,5 s : au-delà de 8,05 s, SILMA la coupe et retranscrit
# la fin avec un gros modèle Whisper (trop lourd ici). On la garde entière, avec son vrai texte.
# Référence passée telle quelle : le prétraitement de SILMA ajoute 1 s de silence après la voix de
# référence, et la fin des mots isolés est alors coupée (كَتَبَتْ entendu « كتب »). On donne une
# référence déjà prête : la voix de la démo, coupée à la pause, suivie de 0,3 s de silence.
REF_SECS = {}
def _pre_keep(a, t, **k):
    import soundfile as _sf
    REF_SECS[a] = _sf.info(a).duration
    return a, t
_api.preprocess_ref_audio_text = _pre_keep
# SILMA remplace la dernière voyelle du texte par un soukoun (prononciation de pause : كِتَابٌ → كِتَابْ).
# Pour apprendre, on garde la voyelle finale écrite : بَخِلْتُ et بَخِلْتَ ne doivent pas se confondre.
import silma_tts.infer.utils_infer as _ui
_ui.normalize_last_word = lambda text: text

import re
LETTERS = re.compile(r'[\u0621-\u064A]')
TANWIN = re.compile(r'[\u064B-\u064D]')
def gen_secs(text, rate):
    """Durée voulue pour le texte : la durée estimée par SILMA est trop courte pour un mot isolé
    (أُمٌّ en 0,4 s). Environ 0,17 s par lettre ou tanwîn, une pause par virgule, au moins 0,9 s."""
    units = len(LETTERS.findall(text)) + len(TANWIN.findall(text))
    pauses = text.count('،') + text.count(',') + text.count('.')
    return max(0.9, units * rate + 0.3 * pauses)

HERE = os.path.dirname(os.path.abspath(__file__))
REFS = {'short': (os.path.join(HERE, 'ref.wav'), "ويدقق النظر في القرآن الكريم وسائر الكتب السماوية.")}

ap = argparse.ArgumentParser()
ap.add_argument('out'); ap.add_argument('items')
ap.add_argument('--takes', type=int, default=3); ap.add_argument('--nfe', type=int, default=32)
ap.add_argument('--speed', type=float, default=0.75); ap.add_argument('--ref', default='short'); ap.add_argument('--rate', type=float, default=0.17); ap.add_argument('--trim', type=int, default=0); ap.add_argument('--fix', type=int, default=0); ap.add_argument('--only', nargs='*'); ap.add_argument('--k0', type=int, default=0); ap.add_argument('--seed0', type=int, default=1000)
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)
items = json.load(open(a.items, encoding='utf-8'))
if a.only: items = [i for i in items if i['id'] in a.only]
tts = SilmaTTS(enable_normalizer=False, force_tashkeel=False, device='cpu')
for it in items:
    for k in range(a.k0, a.k0 + a.takes):
        f = os.path.join(a.out, f"{it['id']}__{k}.wav")
        if os.path.exists(f): continue
        t = time.time()
        REF, REF_TEXT = REFS[a.ref]
        if REF not in REF_SECS: _pre_keep(REF, REF_TEXT)
        say = it['say'].strip()
        if not say.endswith(('.', '؟', '!')): say += '.'
        dur = REF_SECS[REF] + gen_secs(say, it.get('rate', a.rate)) if (it.get('fix', a.fix)) else None
        tts.infer(ref_file=REF, ref_text=REF_TEXT, gen_text=say, file_wave=f, seed=a.seed0 + k, fix_duration=dur,
                  nfe_step=a.nfe, speed=it.get('speed', a.speed), normalize_numbers=False, force_tashkeel=False,
                  remove_silence=it.get('trim', a.trim), show_info=lambda *x: None)
        print(f"{it['id']} prise {k} : {time.time() - t:.1f} s", flush=True)
