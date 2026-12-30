/* Traduction des versets et sens de chaque mot (coran.json, et exemples des signes d'arrêt dans grammar.json).
   NE JAMAIS rédiger ni corriger ces textes : ce script les copie tels quels, comme leurs auteurs le demandent.
   - Versets et notes : Muhammad Hamidullah, publié par QuranEnc.com (republication permise sans modification, avec la source et le
     numéro de version). Dossier « fr » : le contenu de fr-….zip, github.com/mohkh77/quran-hikmah-data, onglet Releases
     (copie de l'API de QuranEnc). Prendre la dernière version : QuranEnc demande de rester à jour.
   - Mots : Dr Usama Nonnenmacher, github.com/DrUsamaN/CoranMot, fichier words.db (« dans tout projet islamique », sans
     modification, en citant la source).
   Usage, après tools/coran.mjs :  node tools/traduire.mjs <dossier fr> <words.db>      (Node 22.5 ou plus)
   Le script refuse d'écrire si un verset n'a pas autant de sens que de mots. La fiche (lexique.json, words.json) d'un mot se
   règle à part, dans « fiches » de coran.json : forme exacte du mushaf → identifiant. */
import { readFile, writeFile } from 'node:fs/promises'; import { join } from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const [, , fr, base] = process.argv, lire = async f => JSON.parse(await readFile(f, 'utf8'));
const T = await lire(join(fr, 'translations/french_hameedullah.json')), N = await lire(join(fr, 'footnotes/french_hameedullah.json'));
const version = (await lire(join(fr, 'pack.json'))).translations.find(t => t.key === 'french_hameedullah').version;
const q = new DatabaseSync(base, { readOnly: true }).prepare('select fr from allwords where sura = ? and ayah = ? order by word');
const SEUL = /^[\u06D6-\u06DC\u06DE\u06E9]$/;      /* un signe seul (۞) n'est pas un mot */
const verset = (s, a, ar) => {
  const k = s + ':' + a, mots = q.all(s, a).map(x => x.fr), n = ar.split(' ').filter(w => !SEUL.test(w)).length;
  if (!T[k] || mots.length !== n || mots.some(m => !m.trim())){ console.error(`${k} : ${n} mots, ${mots.length} sens. Rien n'est écrit.`); process.exit(1); }
  return { fr: T[k], note: N[k] || '', mots };
};
const fc = new URL('../coran.json', import.meta.url), fg = new URL('../grammar.json', import.meta.url), c = await lire(fc), g = await lire(fg);
c.traduction = { nom: 'Muhammad Hamidullah', source: 'QuranEnc.com', version };
for (const p of c.passages){
  if (p.basmala) p.basmalaTr = verset(1, 1, p.basmala);
  p.tr = p.versets.map((t, i) => verset(p.sourate, p.de + i, t));
}
for (const e of g.lessons.flatMap(l => l.blocks || []).filter(b => b.type === 'signs').flatMap(b => b.items).map(s => s.ex).filter(Boolean)){
  const v = verset(e.sourate, e.verset, e.ar); e.fr = v.fr; if (v.note) e.trNote = v.note; else delete e.trNote; e.mots = v.mots;
}
await writeFile(fc, JSON.stringify(c, null, 1) + '\n'); await writeFile(fg, JSON.stringify(g, null, 2) + '\n');
console.log(`${c.passages.length} passages, Hamidullah ${version}`);
