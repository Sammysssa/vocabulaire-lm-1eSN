/* Écrit assets.json : l'empreinte de chaque son, police, photo, icône et fichier d'écoute. Le service worker s'en sert pour garder
   ces fichiers d'une version à l'autre et ne retélécharger que ceux qui ont changé.
   À lancer avant chaque publication : node tools/empreintes.mjs */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const root = new URL('..', import.meta.url), out = {};
for (const d of ['audio', 'fonts', 'icons', 'photos', 'lecture', 'ecoute']) for (const f of (await readdir(new URL(d + '/', root))).sort())
  if (d !== 'ecoute' || /\.(onnx|wasm|mjs|json)$/.test(f))        /* les .js de ecoute/ font partie du lot de l'app (sw.js) */
  out[d + '/' + f] = createHash('sha1').update(await readFile(new URL(d + '/' + f, root))).digest('hex').slice(0, 8);
await writeFile(new URL('assets.json', root), JSON.stringify(out));
console.log(Object.keys(out).length + ' fichiers');
