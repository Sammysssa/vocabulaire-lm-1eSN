/* Passages du Coran au programme (coran.json) : ajoute ou remplace un passage, avec le texte exact du mushaf.
   NE JAMAIS taper ni corriger un verset à la main : ce script copie le texte du mushaf de Médine (Complexe du Roi Fahd,
   paquet @quran.ws/text) et refuse de l'écrire si une seconde copie (paquet quran-json) n'a pas les mêmes signes.

   Préparer (hors du dépôt) :  mkdir /tmp/coran && cd /tmp/coran && npm init -y && npm i --ignore-scripts @quran.ws/text quran-json
   Ajouter :  node tools/coran.mjs /tmp/coran '{"id":"naba-1","sourate":78,"de":1,"a":13,"nom":"An-Naba","sens":"La grande nouvelle","semaine":11,"but":"…"}'
   Puis mettre le lien #coran-<id> dans devoirs.json : c'est lui qui place le passage dans « À préparer ».
   Exemples de la leçon des signes d'arrêt (grammar.json, champ « ex » des blocs « signs ») : remplir sourate, verset et signe,
   ajouter le paquet quran-validator au dossier, puis :  node tools/coran.mjs /tmp/coran signes
   Le script écrit « ar » et refuse si le signe n'est pas après le même mot dans la seconde copie (Tanzil, ancienne édition de Médine).
   Les récitations viennent d'everyayah.com, un fichier par verset : rien à enregistrer dans le dépôt. */
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
const [, , dir, arg] = process.argv, out = new URL('../coran.json', import.meta.url);
const { Mushaf } = await import(pathToFileURL(join(dir, 'node_modules/@quran.ws/text/quran-text.js')));
const second = JSON.parse(await readFile(join(dir, 'node_modules/quran-json/dist/quran.json'), 'utf8')), m = await Mushaf.hafs();
const MARKS = /[\u06D6-\u06DC\u06DE\u06E9\s]/g;                      /* signes d'arrêt : présents seulement dans le mushaf */
/* U+0640 devant l'alif suscrite : simple trait de liaison, pas une lettre. */
const same = s => s.normalize('NFC').replace(MARKS, '').replace(/\u0640(?=\u0670)/g, '').replace(/\u0657/g, '\u08F0').replace(/\u065E/g, '\u08F1').replace(/\u0656/g, '\u08F2').normalize('NFC');   /* encore : la chadda change de côté avec le tanwîn */
const verse = (s, a) => {
  const t = m.ayah(s, a).render({ marks: true }), u = second[s - 1].verses[a - 1].text;
  if (same(t) !== same(u)) { console.error(`${s}:${a} : les deux copies diffèrent, rien n'est écrit.\n${t}\n${u}`); process.exit(1); }
  return t;
};
if (arg === 'signes'){
  const f = new URL('../grammar.json', import.meta.url), g = JSON.parse(await readFile(f, 'utf8'));
  const tanzil = JSON.parse(await readFile(join(dir, 'node_modules/quran-validator/data/quran-verses.json'), 'utf8'));
  const SEUL = /^[\u06D6-\u06DC\u06DE\u06E9]$/;
  /* Rang des mots qui portent le signe ; « ۞ » est devant le mot, les autres après. */
  const mots = t => t.split(/\s+/).filter(w => !SEUL.test(w)), rang = (t, c) => { let n = 0; const r = []; for (const w of t.split(/\s+/)){ if (!SEUL.test(w)) n++; if (w.includes(c)) r.push(n); } return r.join(); };
  for (const s of g.lessons.flatMap(l => l.blocks || []).filter(b => b.type === 'signs').flatMap(b => b.items)){
    const e = s.ex; if (!e) continue;
    let t = verse(e.sourate, e.verset); const u = tanzil.find(v => v.surah === e.sourate && v.ayah === e.verset).text, ou = rang(u, e.signe);
    if (!ou || mots(t).length !== mots(u).length){ console.error(`${e.sourate}:${e.verset} : signe absent de la seconde copie.`); process.exit(1); }
    /* « لا » n'est plus imprimé dans l'édition récente : on le remet là où l'ancienne le place. */
    if (e.signe === '\u06D9' && !t.includes(e.signe)) t = t.split(' ').map((w, i) => ou.split(',').includes(String(i + 1)) ? w + e.signe : w).join(' ');
    if (rang(t, e.signe) !== ou){ console.error(`${e.sourate}:${e.verset} : le signe n'est pas au même endroit dans les deux copies.`); process.exit(1); }
    e.ar = t; console.log(`${e.sourate}:${e.verset} mot ${ou} : ${t}`);
  }
  await writeFile(f, JSON.stringify(g, null, 2) + '\n'); process.exit(0);
}
const p = JSON.parse(arg), d = JSON.parse(await readFile(out, 'utf8').catch(() => '{"passages":[]}'));
const pg = m.ayah(p.sourate, p.de).page; p.page = Number(pg && pg.number != null ? pg.number : pg); p.ar = 'سُورَةُ ' + (p.ar || '').replace(/^سُورَةُ /, '');
if (p.ar.trim() === 'سُورَةُ') { console.error('Indique « ar », le nom de la sourate en arabe vocalisé.'); process.exit(1); }
p.total = second[p.sourate - 1].total_verses; p.added = p.added || new Date().toISOString();
if (p.de === 1 && p.sourate !== 1 && p.sourate !== 9) p.basmala = verse(1, 1);
p.versets = []; for (let a = p.de; a <= p.a; a++) p.versets.push(verse(p.sourate, a));
d.passages = d.passages.filter(x => x.id !== p.id).concat([p]);
await writeFile(out, JSON.stringify(d, null, 1) + '\n'); console.log(`${p.id} : ${p.versets.length} versets, page ${p.page}`);
