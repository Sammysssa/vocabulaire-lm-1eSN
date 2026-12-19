"""Remplace les audios de l'app par les prises SILMA retenues.
Règles (« mieux vaut une case muette qu'une prononciation fausse ») :
- note Whisper ≥ 0,86 : nouvelle voix ;
- sinon, s'il existe un ancien audio : on réécoute l'ancien ; la nouvelle voix passe si elle fait au moins aussi bien ;
- sinon (case aujourd'hui muette) : mot isolé ≥ 0,67 (Whisper juge mal les mots courts), forme conjuguée ≥ 0,86 ;
  en dessous, la case reste muette et part dans la liste à écouter.
Usage : python apply.py <items.json> <dossier choisi par pick.py> [--dry]"""
import sys, os, json, shutil
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, REPO + '/tools')
items_f, chosen, dry = sys.argv[1], sys.argv[2], '--dry' in sys.argv
items = json.load(open(items_f, encoding='utf-8'))
scores = json.load(open(os.path.join(chosen, 'scores.json'), encoding='utf-8'))
old_f = os.path.join(chosen, 'old_scores.json')
old_scores = json.load(open(old_f, encoding='utf-8')) if os.path.exists(old_f) else {}
need_old = [i for i in items if i['id'] in scores and scores[i['id']]['score'] < 0.86 and i['id'] not in old_scores
            and os.path.exists(f"{REPO}/audio/{i['id']}.mp4")]
if need_old:
    import best_of as bo, subprocess, tempfile
    asr = bo.make_asr()
    for i in need_old:
        tmp = tempfile.mktemp(suffix='.wav')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f"{REPO}/audio/{i['id']}.mp4", '-ar', '16000', '-ac', '1', tmp], check=True)
        h = asr(tmp); p = i.get('person')
        tg = [t for t in (i.get('check'), i['say']) if t]
        old_scores[i['id']] = round(max(bo.conj_score(h, t, p) if p else bo.strict(h, t) for t in tg), 2)
    json.dump(old_scores, open(old_f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
W = json.load(open(f'{REPO}/words.json', encoding='utf-8'))
G = json.load(open(f'{REPO}/grammar.json', encoding='utf-8'))
words = {w['id']: w for w in W['words']}
res = {'nouvelle': [], 'ancienne gardée': [], 'muette': []}
for i in items:
    sc = scores.get(i['id'])
    if not sc: continue
    s = sc['score']; dst = f"{REPO}/audio/{i['id']}.mp4"; had = os.path.exists(dst)
    short = i['kind'] in ('mot', 'present') or (i['kind'] == 'lecon' and ' ' not in i['say'])
    if s >= 0.86: ok = True
    elif had: ok = s >= old_scores.get(i['id'], 0)
    else: ok = s >= (0.67 if short and not i.get('person') else 0.86)
    if not ok:
        res['ancienne gardée' if had else 'muette'].append((i['id'], i['say'], s, sc['heard'])); continue
    res['nouvelle'].append((i['id'], i['say'], s))
    if dry: continue
    shutil.copyfile(os.path.join(chosen, i['id'] + '.mp4'), dst)
    path = 'audio/' + i['id'] + '.mp4'
    if i['kind'] == 'mot' and not words[i['word']].get('audio'):
        words[i['word']]['audio'] = path
    if i['kind'] == 'present':
        words[i['word']]['presAudio'] = path
    if i['kind'] == 'conj':
        G['conjugueur']['audio'].setdefault(i['verb'], {})[i['key']] = path
if not dry:
    # Les verbes du tableau 1 : le son du mot ne dit plus que le passé.
    for w in W['words']:
        if w['id'].startswith('s11-') and w.get('pres') and w.get('say') and w['pres'] in w['say']:
            del w['say']
    for v in G['conjugueur']['audio'].values():
        for k in list(v): pass
    G['conjugueur']['audio'] = {vid: dict(sorted(m.items())) for vid, m in G['conjugueur']['audio'].items()}
    json.dump(W, open(f'{REPO}/words.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(f'{REPO}/words.json', 'a').write('\n')
    json.dump(G, open(f'{REPO}/grammar.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(f'{REPO}/grammar.json', 'a').write('\n')
for k, v in res.items():
    print(f'{k} : {len(v)}')
    if k != 'nouvelle':
        for x in v: print('   ', x)
json.dump(res, open(os.path.join(chosen, 'apply_result.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
