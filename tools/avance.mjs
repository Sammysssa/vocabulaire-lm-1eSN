/* Contenus en préparation, chiffrés : lecture/plus.bin (docs/app/architecture.md).
   Le site et le dépôt sont publics : le lot est chiffré (AES-256-GCM) avec une clé tirée d'un code de 24 signes (PBKDF2, 600 000 tours),
   différent du code de classe. NE JAMAIS mettre dans le dépôt : ce code, ni le dossier source, ni dans un commit ce que le lot contient.

   Nouveau code :  node tools/avance.mjs --code
   Chiffrer :      CODE=… node tools/avance.mjs <dossier source>        ensuite : node tools/empreintes.mjs
                   dossier : lot.json { note, items, mots, lexique, formes, fiches, passages, textes, lecons, regles } et sons/<nom>.mp4, cités « av/<nom>.mp4 »
   Retrouver :     CODE=… node tools/avance.mjs --ouvrir <dossier de sortie>
   Fichier : sel (16 octets), vecteur (12), contenu chiffré : longueur, JSON, sons à la suite. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { webcrypto as wc } from 'node:crypto';
import { join } from 'node:path';
const args = process.argv.slice(2), out = process.env.FICHIER || new URL('../lecture/plus.bin', import.meta.url);
const SIGNES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';      /* 32 signes, sans 0 O 1 I : 120 bits en tout */
if (args[0] === '--code'){ console.log([...wc.getRandomValues(new Uint8Array(24))].map(x => SIGNES[x % 32]).join('').replace(/(.{6})(?=.)/g, '$1-')); process.exit(); }
const code = String(process.env.CODE || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
if (code.length !== 24 || !args.length){ console.error('CODE=… (24 signes) node tools/avance.mjs <dossier source>, ou --ouvrir <dossier de sortie>'); process.exit(1); }
const cle = async sel => wc.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: 600000 }, await wc.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
if (args[0] === '--ouvrir'){
  const f = await readFile(out), buf = Buffer.from(await wc.subtle.decrypt({ name: 'AES-GCM', iv: f.subarray(16, 28) }, await cle(f.subarray(0, 16)), f.subarray(28))), n = buf.readUInt32LE(0), lot = JSON.parse(buf.subarray(4, 4 + n).toString());
  await mkdir(join(args[1], 'sons'), { recursive: true });
  for (const [k, [a, l]] of Object.entries(lot.sons)) await writeFile(join(args[1], 'sons', k.slice(3)), buf.subarray(4 + n + a, 4 + n + a + l));
  delete lot.sons; await writeFile(join(args[1], 'lot.json'), JSON.stringify(lot, null, 1)); console.log('Ouvert dans ' + args[1]);
} else {
  const txt = await readFile(join(args[0], 'lot.json'), 'utf8'), lot = JSON.parse(txt), sons = []; let at = 0; lot.sons = {};
  for (const k of new Set(txt.match(/av\/[\w-]+\.mp4/g) || [])){ const s = await readFile(join(args[0], 'sons', k.slice(3))); lot.sons[k] = [at, s.length]; at += s.length; sons.push(s); }
  /* L'ancien sel est gardé quand le fichier existe : même code, même clé, et les comptes déjà ouverts le restent. */
  const sel = await readFile(out).then(f => f.subarray(0, 16)).catch(() => wc.getRandomValues(new Uint8Array(16))), iv = wc.getRandomValues(new Uint8Array(12));
  const head = Buffer.from(JSON.stringify(lot)), len = Buffer.alloc(4); len.writeUInt32LE(head.length);
  const bin = Buffer.concat([sel, iv, Buffer.from(await wc.subtle.encrypt({ name: 'AES-GCM', iv }, await cle(sel), Buffer.concat([len, head, ...sons])))]);
  await writeFile(out, bin); console.log(sons.length + ' sons, ' + Math.round(bin.length / 1024) + ' Ko');
}
