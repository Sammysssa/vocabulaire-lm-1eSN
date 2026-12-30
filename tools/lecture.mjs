/* Textes de lecture du livre, réservés à la classe.
   Le site et le dépôt sont publics : le texte et ses sons sont donc chiffrés (AES-256-GCM) avec une clé tirée du
   code de classe (PBKDF2, 600 000 tours). Sans le code, lecture/<id>.bin est illisible.
   NE JAMAIS mettre dans le dépôt : le code, ni le dossier source (texte.json et sons).

   Chiffrer :   CODE=XXXXX-XXXXX node tools/lecture.mjs <dossier source> [<dossier source> …]
                dossier source, hors du dépôt : texte.json (titre, phrases, notes) et p01.mp3, p02.mp3…, un son par phrase.
                Facultatif : mots.json, { "forme telle qu'écrite dans le texte": "m01.mp4" }, le son des mots touchés qui n'en
                ont pas ailleurs dans l'app. Ils sont chiffrés avec le texte.
                Écrit lecture/<id>.bin et la liste lecture.json. Ensuite : node tools/empreintes.mjs
   Retrouver :  CODE=XXXXX-XXXXX node tools/lecture.mjs --ouvrir <id> <dossier de sortie>
   Changer le code : retrouver chaque texte avec l'ancien code, effacer lecture.json, rechiffrer avec le nouveau. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { webcrypto as wc } from 'node:crypto';
import { join } from 'node:path';
const root = new URL('..', import.meta.url), index = new URL('lecture.json', root);
const code = String(process.env.CODE || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
if (code.length < 10) { console.error('Indique le code de classe (10 caractères) : CODE=XXXXX-XXXXX node tools/lecture.mjs …'); process.exit(1); }
const b64 = b => Buffer.from(b).toString('base64'), un64 = s => new Uint8Array(Buffer.from(s, 'base64'));
const list = await readFile(index, 'utf8').then(JSON.parse).catch(() => ({ sel: b64(wc.getRandomValues(new Uint8Array(16))), tours: 600000, textes: [] }));
const base = await wc.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
const key = await wc.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: un64(list.sel), iterations: list.tours }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
const lock = async data => { const iv = wc.getRandomValues(new Uint8Array(12)); return Buffer.concat([iv, Buffer.from(await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, data))]); };
const open = async buf => Buffer.from(await wc.subtle.decrypt({ name: 'AES-GCM', iv: buf.subarray(0, 12) }, key, buf.subarray(12)));
/* « temoin » : un petit mot chiffré, pour dire tout de suite à l'élève si son code est bon. */
if (list.temoin) await open(un64(list.temoin)).catch(() => { console.error('Ce code n’est pas celui des textes déjà publiés.'); process.exit(1); });
else list.temoin = b64(await lock(new TextEncoder().encode('ok')));

const args = process.argv.slice(2);
if (args[0] === '--ouvrir') {
  const [, id, out] = args, buf = await open(await readFile(new URL('lecture/' + id + '.bin', root))), n = buf.readUInt32LE(0);
  const texte = JSON.parse(buf.subarray(4, 4 + n).toString()); await mkdir(out, { recursive: true });
  for (const [i, [a, l]] of texte.sons.entries()) await writeFile(join(out, 'p' + String(i + 1).padStart(2, '0') + '.mp3'), buf.subarray(4 + n + a, 4 + n + a + l));
  const mots = {}; let k = 0;
  for (const [f, [a, l]] of Object.entries(texte.motsSons || {})) { const nom = 'm' + String(++k).padStart(2, '0') + '.mp4'; await writeFile(join(out, nom), buf.subarray(4 + n + a, 4 + n + a + l)); mots[f] = nom; }
  if (k) await writeFile(join(out, 'mots.json'), JSON.stringify(mots, null, 1));
  delete texte.sons; delete texte.motsSons; await writeFile(join(out, 'texte.json'), JSON.stringify(texte, null, 1)); console.log(id + ' : ' + texte.phrases.length + ' phrases dans ' + out);
} else {
  await mkdir(new URL('lecture/', root), { recursive: true });
  for (const dir of args) {
    const texte = JSON.parse(await readFile(join(dir, 'texte.json'), 'utf8')), sons = []; let at = 0; texte.sons = [];
    for (let i = 0; i < texte.phrases.length; i++) { const s = await readFile(join(dir, 'p' + String(i + 1).padStart(2, '0') + '.mp3')); texte.sons.push([at, s.length]); at += s.length; sons.push(s); }
    const mots = await readFile(join(dir, 'mots.json'), 'utf8').then(JSON.parse).catch(e => { if (e.code === 'ENOENT') return {}; throw e; }); texte.motsSons = {};
    for (const [f, nom] of Object.entries(mots)) { const s = await readFile(join(dir, nom)); texte.motsSons[f] = [at, s.length]; at += s.length; sons.push(s); }
    const head = Buffer.from(JSON.stringify(texte)), len = Buffer.alloc(4); len.writeUInt32LE(head.length);
    const bin = await lock(Buffer.concat([len, head, ...sons]));
    await writeFile(new URL('lecture/' + texte.id + '.bin', root), bin);
    /* Seules ces informations sont publiques. */
    const { id, livre, court, titre, fr, semaine, objectif, added } = texte;
    list.textes = list.textes.filter(t => t.id !== id).concat([{ id, livre, court, titre, fr, semaine, objectif, added, phrases: texte.phrases.length }]);
    console.log(id + ' : ' + texte.phrases.length + ' phrases, ' + Math.round(bin.length / 1024) + ' Ko');
  }
  await writeFile(index, JSON.stringify(list, null, 1) + '\n');
}
