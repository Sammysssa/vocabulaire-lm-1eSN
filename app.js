/* Révisions La Madrassa (anciennement « Vocabulaire arabe ») — application de révision.
   Le vocabulaire vient de words.json ; la progression de chaque élève reste dans son navigateur. */
(function(){
'use strict';

const APP_VERSION = '1.34.2';
const DAY = 86400000;
const DIRS = ['arfr', 'frar'];
const SLOTS = DIRS.concat('g', 'p', 'h');   /* « g » : question de grammaire ratée, voir gramNote() ; « p » : mot de la liste personnelle, voir persoSet() ; « h » : devoir coché, voir toggleDevoir() */
const DIR_LABEL = { arfr: 'Arabe → français', frar: 'Français → arabe' };
const LS = 'vocab-arabe-';
const K_PROGRESS = LS + 'progress-v1';
const K_HISTORY = LS + 'history-v1';
const K_WORDS = LS + 'words-cache-v1';
const K_UID = LS + 'uid';
const K_RESET = LS + 'reset-at';
/* Synchronisation des séances : { uid, at } = compte dont l'historique local est à jour, et heure
   (serveur) de la dernière séance reçue. Séances faites sans connexion au compte : à envoyer. */
const K_SESS_SYNC = LS + 'sessions-sync';
const K_SESS_UNSENT = LS + 'sessions-unsent';
const K_PUSH = LS + 'push-token';
const FONTS = [
  { id: 'scheherazade', name: 'Scheherazade', family: "'Scheherazade New'", desc: 'Lettres bien espacées, voyelles très lisibles' },
  { id: 'noto', name: 'Noto Naskh', family: "'Noto Naskh Arabic'", desc: 'Sobre et régulière' },
  { id: 'amiri', name: 'Amiri', family: "'Amiri'", desc: 'Calligraphique, lettres plus serrées' }
];
const LEVELS = [
  { id: 'new', label: 'Nouveaux' }, { id: 'learning', label: 'En cours' },
  { id: 'known', label: 'Acquis' }, { id: 'mastered', label: 'Maîtrisés' }
];
const ICON = {
  speaker: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  flip: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/></svg>',
  pen: '<svg class="pen" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  share: '<svg class="ico-in" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M8 7l4-4 4 4"/><path d="M8 10H6v10.5h12V10h-2"/></svg>',
  back: '<svg class="pen" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5"/><path d="M4 4v4.5h4.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  chevron: '<svg class="chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'
};

/* Grandes photos (dossier photos/, gardées hors connexion comme les polices). « pos » : le cadrage. */
const PHOTOS = { cour: 'photos/cour.webp', plume: 'photos/plume.webp', dune: 'photos/dune.webp', lanterne: 'photos/lanterne.webp' };
function photo(k, pos){ return '<img class="ph" src="' + PHOTOS[k] + '" alt="" decoding="async"' + (pos ? ' data-pos="' + pos + '"' : '') + '>'; }

/* ---------- helpers ---------- */
const $ = (sel) => document.querySelector(sel);
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function plural(n, one, many){ return n + ' ' + (n > 1 ? many : one); }
function startOfDay(t){ const d = new Date(t); d.setHours(0,0,0,0); return d.getTime(); }
function addDays(t, n){ const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); }
function daysBetween(a, b){ return Math.round((startOfDay(b) - startOfDay(a)) / DAY); }
function dayKey(t){ const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function fmtShort(t){ return new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); }
function fmtLong(t){ return new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); }
function fmtWeekday(t){ return new Date(t).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }); }
/* Date hégirienne, calendrier Umm al-Qura du navigateur (marche hors connexion). null si l'appareil ne le connaît pas. */
const HIJRI_MONTHS = [['mouharram', 'مُحَرَّم'], ['safar', 'صَفَر'], ['rabi al-awwal', 'رَبِيع الْأَوَّل'], ['rabi al-akhir', 'رَبِيع الْآخِر'], ['joumada al-oula', 'جُمَادَى الْأُولَى'], ['joumada al-akhira', 'جُمَادَى الْآخِرَة'], ['rajab', 'رَجَب'], ['chaabane', 'شَعْبَان'], ['ramadan', 'رَمَضَان'], ['chawwal', 'شَوَّال'], ['dhou al-qi‘da', 'ذُو الْقَعْدَة'], ['dhou al-hijja', 'ذُو الْحِجَّة']];
function hijri(t){
  try {
    const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
    if (f.resolvedOptions().calendar !== 'islamic-umalqura') return null;
    const p = {}; f.formatToParts(new Date(t)).forEach(x => { p[x.type] = parseInt(x.value, 10); });
    const m = HIJRI_MONTHS[p.month - 1];
    return m && p.day && p.year ? { fr: p.day + (p.day === 1 ? 'er' : '') + ' ' + m[0] + ' ' + p.year, ar: m[1] } : null;
  } catch (e) { return null; }
}
function fmtIvl(days){
  if (days <= 0) return 'maintenant';
  if (days < 31) return days + ' j';
  if (days < 365){ const m = Math.round(days / 30 * 10) / 10; return String(m).replace('.', ',') + ' mois'; }
  const y = Math.round(days / 365 * 10) / 10;
  return String(y).replace('.', ',') + (y >= 2 ? ' ans' : ' an');
}
function fmtDay(t){
  const n = daysBetween(Date.now(), t);
  if (n <= 0) return t > Date.now() ? 'plus tard aujourd’hui' : 'aujourd’hui';
  if (n === 1) return 'demain';
  if (n < 7) return 'dans ' + n + ' jours (' + fmtShort(t) + ')';
  return 'le ' + fmtLong(t);
}
function norm(s){
  return String(s || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[إأآٱ]/g, 'ا');
}
function lsGet(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }
function lsSet(k, v){ try { localStorage.setItem(k, v); return true; } catch(e){ return false; } }
function lsJson(k, def){ try { const v = JSON.parse(lsGet(k)); return v && typeof v === 'object' ? Object.assign({}, def, v) : Object.assign({}, def); } catch(e){ return Object.assign({}, def); } }
function shuffle(a){ for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function newId(p){ return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function scrollTop(){ window.scrollTo(0, 0); }
const isTouch = () => window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
const isStandalone = () => (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;

let toastTimer = null;
function toast(msg){
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ---------- state ---------- */
const state = {
  words: [], perso: [], avance: [], lexique: [], appris: {}, formes: {}, sons: {}, history: [], loaded: false, tab: 'review',
  dir: lsGet(LS + 'dir') || 'both', scope: 'all',
  session: null, setup: null, settings: false, detailId: null, search: '',
  banner: '', confirmReset: false,
  browseOpts: lsJson(LS + 'browse', { order: 'order', faces: 'one' }),
  examOpts: lsJson(LS + 'exam', { format: 'qcm', count: 10 }),
  font: lsGet(LS + 'font') || 'scheherazade',
  arSize: lsGet(LS + 'size') || 'normal',
  installDismissed: lsGet(LS + 'install-dismissed') === '1',
  accountDismissed: lsGet(LS + 'account-dismissed') === '1',
  grammar: null, grammarError: '', lessonId: null,
  listWeek: null, searchOpen: false, trainOpen: false,
  gramSection: ['conjugaison', 'lettres'].includes(lsGet(LS + 'gsection')) ? lsGet(LS + 'gsection') : 'grammaire', conjVerb: null,
  grammarOpts: lsJson(LS + 'gopts', { lesson: 'all', count: 10, num: 'all' }),
  practice: null, devoirs: null, devoirsOpen: null, welcome: null, statsMore: false,
  trOpts: lsJson(LS + 'tr', { src: 'cours', count: 5 }),
  blankOpts: lsJson(LS + 'blank', { week: 'last', timer: '10' })
};
if (!['arfr', 'frar', 'both'].includes(state.dir)) state.dir = 'both';

function applyLook(){
  const f = FONTS.find(x => x.id === state.font) || FONTS[0];
  document.documentElement.style.setProperty('--arabic-font', f.family);
  document.documentElement.style.setProperty('--ar-scale', state.arSize === 'large' ? '1.2' : '1');
}
applyLook();

/* ---------- storage (this device only) ---------- */
let storageWarned = false;
function storageFailed(){
  if (storageWarned) return;
  storageWarned = true;
  toast('Ta progression ne peut pas être enregistrée sur cet appareil (navigation privée ?).');
}
const Store = {
  base: [], progress: {}, history: [], meta: null,
  loadLocal(){
    try { const p = JSON.parse(lsGet(K_PROGRESS) || '{}'); this.progress = p && typeof p === 'object' && !Array.isArray(p) ? p : {}; }
    catch(e){ this.progress = {}; }
    devoirsMigrate();
    try { const h = JSON.parse(lsGet(K_HISTORY) || '[]'); this.history = Array.isArray(h) ? h.filter(x => x && x.id) : []; }
    catch(e){ this.history = []; }
    state.history = this.history.slice();
  },
  async loadWords(){
    let data = null;
    try {
      const r = await fetch('words.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      data = await r.json();
      lsSet(K_WORDS, JSON.stringify(data));
    } catch(e){
      try { data = JSON.parse(lsGet(K_WORDS) || 'null'); } catch(e2){ data = null; }
      if (!data) state.banner = 'Impossible de charger le vocabulaire. Vérifie ta connexion puis recharge la page.';
    }
    const list = data && Array.isArray(data.words) ? data.words : [];
    const seen = new Set();
    this.meta = data ? { updated: data.updated || '' } : null;
    this.base = list.filter(w => w && w.id && w.ar && w.fr && !seen.has(w.id) && seen.add(w.id)).map((w, i) => ({
      id: String(w.id), ar: String(w.ar), fr: String(w.fr), frNom: w.frNom || '',
      root: w.root || '', plural: w.plural || '', example: w.example || '', note: w.note || '',
      week: Number(w.week) || 1, audio: w.audio || '', createdAt: i,
      type: w.type || '', pc: w.pc || null, fr_plural: w.fr_plural || '', added: w.added || '', trans: !!w.trans,
      pres: w.pres || '', pr: w.pr && typeof w.pr === 'object' ? w.pr : null, noPoss: !!w.noPoss, say: w.say || '', presAudio: w.presAudio || '', pluralAudio: w.pluralAudio || '', frPast: w.frPast || '', frPres: w.frPres || '', frPlural: w.frPlural || ''
    }));
    this.rebuild();
    await Promise.all([loadLexique(), loadGrammar(), loadDevoirs(), loadLecture(), loadCoran()]);
  },
  rebuild(){
    const avance = (avOn() ? AV.d.mots : []).filter(w => !this.base.some(b => b.id === w.id)), cle = ar => ar.normalize().replace(/^اِ/, 'ا'), parMot = new Map();
    for (const w of avance.concat(this.base)) parMot.set(cle(w.ar), w.id);      /* la classe passe avant le lot en avance */
    /* Un mot bonus (lexique) entré dans le vocabulaire à apprendre : même arabe, ou « classe » dans lexique.json. Il n'est plus bonus :
       il sort de la liste personnelle, ses fiches mènent au mot à apprendre, et sa progression le suit tant que celui-ci n'en a pas. */
    state.appris = {}; const avant = {};
    for (const x of state.lexique){ const id = this.base.some(b => b.id === x.classe) ? x.classe : parMot.get(cle(x.ar)); if (id){ state.appris[x.id] = id; avant[id] = x.id; } }
    const srs = w => { const p = this.progress[w.id], a = this.progress[avant[w.id]]; if (!a) return p || null; const o = Object.assign({}, p); for (const d of DIRS) if (!o[d] && a[d]) o[d] = a[d]; return o; };
    state.words = this.base.map(w => Object.assign({}, w, { srs: srs(w) }));
    state.avance = avance.map(w => Object.assign({}, w, { srs: srs(w) }));
    /* La liste personnelle : les mots du lexique que l'élève a ajoutés. */
    const at = w => (((this.progress[w.id] || {}).p) || {}).last || 0;
    state.perso = state.lexique.filter(w => persoOn(w.id))
      .map(w => Object.assign({}, w, { srs: this.progress[w.id] || null })).sort((a, b) => at(a) - at(b));
  },
  saveProgress(){ if (!lsSet(K_PROGRESS, JSON.stringify(this.progress))) storageFailed(); },
  saveHistory(){
    const cutoff = Date.now() - 400 * DAY;
    this.history = this.history.filter(h => (h.at || 0) >= cutoff).slice(-1500);
    const ok = lsSet(K_HISTORY, JSON.stringify(this.history));
    if (!ok) storageFailed();
    state.history = this.history.slice();
    return ok;
  },
  setSrs(id, dir, s){
    const cur = Object.assign({}, this.progress[id] || {});
    cur[dir] = s; this.progress[id] = cur;
    this.saveProgress(); this.rebuild();
    Cloud.queue({ [id]: { [dir]: s } });
  },
  putHistory(id, rec){
    const doc = Object.assign({ id }, rec);
    const i = this.history.findIndex(h => h.id === id);
    if (i >= 0) this.history[i] = doc; else this.history.push(doc);
    this.saveHistory();
    Cloud.session(id, doc);
    scheduleLeaderboard();
  },
  merge(data){
    let words = 0;
    const prog = data.progress && typeof data.progress === 'object' ? data.progress : {};
    for (const id of Object.keys(prog)){
      const imp = prog[id]; if (!imp || typeof imp !== 'object') continue;
      const cur = Object.assign({}, this.progress[id] || {});
      let changed = false;
      for (const d of SLOTS){
        const s = imp[d];
        if (s && typeof s === 'object' && typeof s.due === 'number' && (!cur[d] || (s.last || 0) > (cur[d].last || 0))){ cur[d] = s; changed = true; }
      }
      if (changed){ this.progress[id] = cur; words++; }
    }
    const hist = Array.isArray(data.history) ? data.history : [];
    const ids = new Set(this.history.map(h => h.id));
    for (const h of hist){ if (h && h.id && !ids.has(h.id)){ this.history.push(h); ids.add(h.id); } }
    this.history.sort((a, b) => (a.at || 0) - (b.at || 0));
    this.saveProgress(); this.saveHistory(); this.rebuild();
    Cloud.pushAll();
    return words;
  },
  reset(){
    /* Les devoirs cochés ne sont pas de la progression : ils restent. */
    const homework = {};
    for (const id of Object.keys(this.progress)) if (this.progress[id].h) homework[id] = { h: this.progress[id].h };
    this.progress = homework; this.history = [];
    this.saveProgress(); this.saveHistory(); this.rebuild();
    Cloud.reset();
    Cloud.queue(homework);
  }
};


/* ---------- online sync (optional, see cloud.js) ---------- */
function validState(s){ return !!(s && typeof s === 'object' && typeof s.due === 'number'); }
/* Keeps, for every word and direction, the most recently reviewed state.
   "upload" lists the local states that are newer than the remote ones. */
function mergeProgress(local, remote){
  const merged = {}, upload = {};
  const ids = new Set(Object.keys(local || {}).concat(Object.keys(remote || {})));
  for (const id of ids){
    const l = (local && local[id]) || {}, r = (remote && remote[id]) || {};
    const out = {};
    for (const d of SLOTS){
      const ls = validState(l[d]) ? l[d] : null, rs = validState(r[d]) ? r[d] : null;
      if (ls && (!rs || (ls.last || 0) > (rs.last || 0))){ out[d] = ls; (upload[id] = upload[id] || {})[d] = ls; }
      else if (rs) out[d] = rs;
    }
    if (Object.keys(out).length) merged[id] = out;
  }
  return { merged, upload };
}
const AUTH_ERRORS = {
  'auth/invalid-email': 'Adresse e-mail invalide.',
  'auth/missing-email': 'Indique ton adresse e-mail.',
  'auth/missing-password': 'Indique ton mot de passe.',
  'auth/weak-password': 'Le mot de passe doit faire au moins 6 caractères.',
  'auth/invalid-credential': 'E-mail ou mot de passe incorrect.',
  'auth/wrong-password': 'E-mail ou mot de passe incorrect.',
  'auth/user-not-found': 'Aucun compte avec cet e-mail : crée-en un.',
  'auth/email-already-in-use': 'Un compte existe déjà avec cet e-mail : connecte-toi.',
  'auth/popup-blocked': 'La fenêtre de connexion Google a été bloquée. Réessaie, ou utilise ton e-mail.',
  'auth/popup-closed-by-user': 'La fenêtre de connexion Google a été fermée. Réessaie, ou utilise ton e-mail.',
  'auth/cancelled-popup-request': 'La connexion Google a été interrompue. Réessaie.',
  'auth/network-request-failed': 'Pas de connexion internet.',
  'auth/too-many-requests': 'Trop de tentatives. Réessaie dans quelques minutes.',
  'auth/unauthorized-domain': 'Ce site n’est pas encore autorisé pour la connexion.',
  'auth/operation-not-allowed': 'Ce mode de connexion n’est pas activé.',
  'permission-denied': 'La sauvegarde en ligne a été refusée par le serveur.'
};
function authMessage(e){ const code = e && e.code; return AUTH_ERRORS[code] || 'Connexion impossible' + (code ? ' (' + code + ')' : '') + '.'; }

const Cloud = {
  status: 'loading', user: null, synced: false, linked: false, sessionsLinked: false, replace: false, notif: null, profile: null,
  pending: {}, timer: null, email: '', error: '',
  api(){ return window.VocabCloud || null; },
  onEvent(d){
    if (d.type === 'disabled') this.status = 'disabled';
    else if (d.type === 'unavailable') this.status = 'unavailable';
    else if (d.type === 'ready'){ this.status = 'ready'; detectPush(); }
    else if (d.type === 'user'){ this.onUser(d.user); d.syncFrom = this.syncFrom(d.user); Reports.admin = false; Reports.list = null; if (d.user) setTimeout(checkAdmin, 500); setTimeout(lecOnUser, 0); setTimeout(avOnUser, 0); }
    else if (d.type === 'progress'){ this.notif = d.notif || null; this.profile = d.profile || null; this.profileLoaded = true; ensureLbProfile(); lecFromAccount(); avFromAccount(); return this.onProgress(d.progress || {}, Number(d.resetAt) || 0); }
    else if (d.type === 'sessions') return this.onSessions(d.sessions || [], d);
    else if (d.type === 'savedat-refused'){ lsSet(K_SESS_SYNC, 'off'); return; }
    else if (d.type === 'error') this.error = authMessage(d);
    refreshCloudUi();
  },
  onUser(user){
    this.user = user; this.known = true; this.linked = false; this.sessionsLinked = false; this.synced = false; this.notif = null; this.profile = null; this.profileLoaded = false; Push.refreshed = false; LB.list = null;
    if (user){
      const last = lsGet(K_UID);
      this.replace = !!(last && last !== user.uid);
      this.error = '';
    }
  },
  applyReset(resetAt){
    const seen = Number(lsGet(K_RESET)) || 0;
    if (!resetAt || resetAt <= seen) return;
    for (const id of Object.keys(Store.progress)){
      const cur = Store.progress[id], out = {};
      for (const d of SLOTS) if (cur[d] && (d === 'h' || (cur[d].last || 0) > resetAt)) out[d] = cur[d];
      if (Object.keys(out).length) Store.progress[id] = out; else delete Store.progress[id];
    }
    Store.history = Store.history.filter(h => (h.at || 0) > resetAt);
    lsSet(K_RESET, String(resetAt));
  },
  onProgress(remote, resetAt){
    if (!this.user) return;
    if (!this.linked){
      this.linked = true;
      if (this.replace){
        Store.progress = mergeProgress({}, remote).merged;
        lsSet(K_RESET, String(resetAt || 0));
      } else {
        this.applyReset(resetAt);
        const { merged, upload } = mergeProgress(Store.progress, remote);
        Store.progress = merged;
        if (Object.keys(upload).length) this.push(upload);
      }
      lsSet(K_UID, this.user.uid);
    } else {
      this.applyReset(resetAt);
      Store.progress = mergeProgress(Store.progress, remote).merged;
    }
    this.synced = true;
    Store.saveProgress(); Store.rebuild();
    refreshPushToken();
    softRefresh(); refreshCloudUi();
  },
  /* Heure à partir de laquelle demander les séances au serveur, ou null pour tout relire. */
  syncFrom(user){
    if (!user || this.replace) return null;
    let s = null; try { s = JSON.parse(lsGet(K_SESS_SYNC) || 'null'); } catch (e) {}
    return s && s.uid === user.uid && typeof s.at === 'number' ? s.at : null;   /* 'off' : lecture complète */
  },
  unsent(){ try { const l = JSON.parse(lsGet(K_SESS_UNSENT) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } },
  onSessions(remote, info){
    if (!this.user) return;
    info = info || {};
    const api = this.api();
    if (!this.sessionsLinked){
      this.sessionsLinked = true;
      if (this.replace){ Store.history = []; lsSet(K_SESS_SYNC, ''); }
      else if (info.full){
        const remoteIds = new Set(remote.map(r => r.id));
        const missing = Store.history.filter(h => !remoteIds.has(h.id));
        if (api && missing.length) api.pushSessions(missing).catch(() => {});
      } else {
        const ids = new Set(this.unsent());
        const missing = ids.size ? Store.history.filter(h => ids.has(h.id)) : [];
        if (api && missing.length) api.pushSessions(missing).catch(() => {});
      }
      lsSet(K_SESS_UNSENT, '[]');
    }
    const ids = new Set(Store.history.map(h => h.id));
    for (const r of remote){ if (r && r.id && !ids.has(r.id)){ Store.history.push(r); ids.add(r.id); } }
    Store.history.sort((a, b) => (a.at || 0) - (b.at || 0));
    const saved = Store.saveHistory();
    /* Retenir où on en est, seulement d'après une réponse du serveur (le cache peut être incomplet). */
    if (saved && !info.fromCache && lsGet(K_SESS_SYNC) !== 'off'){
      const from = this.syncFrom(this.user);
      lsSet(K_SESS_SYNC, JSON.stringify({ uid: this.user.uid, at: Math.max(from || 0, info.newest || 0) }));
    }
    scheduleLeaderboard();
    softRefresh();
  },
  queue(patch){
    if (!this.user) return;
    for (const id of Object.keys(patch)) this.pending[id] = Object.assign(this.pending[id] || {}, patch[id]);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 1500);
  },
  flush(){
    clearTimeout(this.timer);
    const api = this.api(); if (!api || !this.user) return;
    const patch = this.pending; this.pending = {};
    if (!Object.keys(patch).length) return;
    api.pushProgress(patch).catch(e => { this.error = authMessage(e); refreshCloudUi(); });
  },
  push(patch){ this.queue(patch); this.flush(); },
  session(id, rec){
    const api = this.api();
    if (api && this.user){ api.pushSession(id, rec).catch(() => {}); return; }
    const list = this.unsent().filter(x => x !== id); list.push(id);
    lsSet(K_SESS_UNSENT, JSON.stringify(list.slice(-1500)));
  },
  pushAll(){
    const api = this.api(); if (!api || !this.user) return;
    this.push(Store.progress);
    api.pushSessions(Store.history.slice()).catch(() => {});
    lsSet(K_SESS_UNSENT, '[]');
  },
  reset(){
    const api = this.api(); if (!api || !this.user) return;
    api.resetAll().then(at => { if (at) lsSet(K_RESET, String(at)); }).catch(e => { this.error = authMessage(e); refreshCloudUi(); });
  }
};
window.addEventListener('vocab-cloud', e => Cloud.onEvent(e.detail || {}));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') Cloud.flush(); });

function softRefresh(){
  if (!state.loaded || state.session || state.settings || state.setup || state.welcome || (state.tab === 'reader' && ['lecture', 'coran'].includes(state.practice))) return;
  if (state.detailId) return renderDetail();
  if (state.lessonId || state.conjVerb) return;
  if (state.tab === 'list'){ if ($('#listItems')) renderListItems(); return; }
  render();
}
function refreshCloudUi(){
  if (state.loaded && state.welcome && !state.session){
    if (Object.keys(Store.progress).length){ endWelcome(); render(); toast('Content de te revoir : ta progression est là.'); return; }
    if (Cloud.user || !$('#accountBox')){ render(); return; }
  }
  const box = $('#accountBox');
  if (box){ box.innerHTML = accountHtml(); const nb = $('#notifBox'); if (nb) nb.innerHTML = notifHtml(); return; }
  if (state.loaded && !state.session && !state.settings && !state.setup && !state.detailId && state.tab === 'review') renderReview();
}
function accountHtml(){
  const c = Cloud;
  if (c.status === 'disabled') return '';
  let body;
  if (c.user){
    body = '<div class="track"><ul>' +
      '<li><span>Connecté</span><span>' + esc(c.user.email || c.user.name || 'compte Google') + '</span></li>' +
      '<li><span>Sauvegarde</span><span>' + (c.synced ? 'à jour' : 'en cours…') + '</span></li></ul></div>' +
      '<p class="hint">Ta progression est sauvegardée en ligne : tu la retrouves sur tous les appareils où tu te connectes, même hors connexion ensuite.</p>' +
      '<button type="button" class="btn ghost big" data-action="auth-signout">Se déconnecter</button>' +
      lbSettingsHtml();
  } else if (c.status === 'loading'){
    body = '<p class="hint">Connexion au service de sauvegarde…</p>';
  } else if (c.status === 'unavailable'){
    body = '<p class="hint">La sauvegarde en ligne n’est pas disponible pour le moment (pas de connexion ?). Ta progression reste enregistrée sur cet appareil.</p>';
  } else {
    body = '<p class="hint">Connecte-toi pour sauvegarder ta progression en ligne et la retrouver sur tous tes appareils. Sans compte, elle reste seulement sur cet appareil.</p>' +
      '<button type="button" class="btn primary big" data-action="auth-google">Continuer avec Google</button>' +
      '<p class="or">ou avec ton e-mail</p>' +
      '<form id="authForm" class="stack-sm" novalidate>' +
        '<label class="sr" for="authEmail">E-mail</label>' +
        '<input id="authEmail" type="email" autocomplete="email" inputmode="email" autocapitalize="off" placeholder="E-mail" value="' + esc(c.email) + '">' +
        '<label class="sr" for="authPass">Mot de passe</label>' +
        '<input id="authPass" type="password" autocomplete="current-password" placeholder="Mot de passe (6 caractères minimum)">' +
        '<div class="two"><button type="submit" class="btn ghost big">Se connecter</button>' +
        '<button type="button" class="btn ghost big" data-action="auth-signup">Créer un compte</button></div>' +
        '<button type="button" class="btn text" data-action="auth-reset">Mot de passe oublié ?</button>' +
      '</form>';
  }
  return '<span class="label">Compte et sauvegarde en ligne</span>' + body +
    '<p class="err" id="authMsg"' + (c.error ? '' : ' hidden') + '>' + esc(c.error) + '</p>';
}
function authNote(msg, ok){
  const el = $('#authMsg'); if (!el) return;
  el.textContent = msg; el.hidden = !msg; el.classList.toggle('ok', !!ok);
}
async function authAction(kind){
  const api = Cloud.api();
  if (!api){ authNote('Le service de connexion n’est pas encore prêt. Réessaie dans un instant.'); return; }
  const email = (($('#authEmail') || {}).value || '').trim();
  const pass = ($('#authPass') || {}).value || '';
  Cloud.email = email; Cloud.error = '';
  const buttons = document.querySelectorAll('#accountBox button');
  buttons.forEach(b => { b.disabled = true; });
  try {
    if (kind === 'google') await api.signInGoogle();
    else if (kind === 'signin'){ if (!email || !pass) throw { code: !email ? 'auth/missing-email' : 'auth/missing-password' }; await api.signInEmail(email, pass); }
    else if (kind === 'signup'){ if (!email) throw { code: 'auth/missing-email' }; if (pass.length < 6) throw { code: 'auth/weak-password' }; await api.signUpEmail(email, pass); }
    else if (kind === 'reset'){
      if (!email) throw { code: 'auth/missing-email' };
      await api.resetPassword(email);
      authNote('Un e-mail pour choisir un nouveau mot de passe a été envoyé à ' + email + '.', true);
    }
  } catch(e){
    authNote(authMessage(e));
  } finally {
    buttons.forEach(b => { if (document.contains(b)) b.disabled = false; });
  }
}
function accountHint(){
  if (Cloud.status !== 'ready' || Cloud.user || state.accountDismissed) return '';
  return '<div class="install"><p>Crée un compte pour sauvegarder ta progression en ligne et la retrouver sur tous tes appareils.</p><div class="row-actions">' +
    '<button type="button" class="btn primary" data-action="go-account">Me connecter</button>' +
    '<button type="button" class="btn text" data-action="dismiss-account">Plus tard</button></div></div>';
}


/* ---------- review reminders (web push, see cloud.js and tools/send-reminders.mjs) ---------- */
const Push = { support: 'checking', refreshed: false, busy: false };
function isIOS(){ return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
async function detectPush(){
  if (isIOS() && !isStandalone()){ Push.support = 'ios-install'; refreshCloudUi(); return; }
  const api = Cloud.api();
  if (!api){ Push.support = 'unsupported'; refreshCloudUi(); return; }
  try { Push.support = await api.notifSupport(); } catch(e){ Push.support = 'unsupported'; }
  refreshCloudUi();
}
function deviceToken(){ return lsGet(K_PUSH) || ''; }
function pushOn(){
  const t = deviceToken(); const n = Cloud.notif || {};
  return !!(t && n.tokens && n.tokens[t] && typeof Notification !== 'undefined' && Notification.permission === 'granted');
}
function reminderHour(){ const h = Number((Cloud.notif || {}).hour); return Number.isFinite(h) && h >= 0 && h <= 23 ? h : 19; }
function refreshPushToken(){
  if (Push.refreshed || !Cloud.user || !deviceToken() || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  Push.refreshed = true;
  const api = Cloud.api(); if (!api) return;
  api.refreshNotifications(deviceToken()).then(t => { if (t) lsSet(K_PUSH, t); }).catch(() => {});
}
function notifHtml(){
  if (Cloud.status === 'disabled') return '';
  const head = '<span class="label">Rappels de révision</span>';
  if (!Cloud.user) return head + '<p class="hint">Connecte-toi pour recevoir un rappel quand des cartes t’attendent.</p>';
  if (Push.support === 'checking') return head + '<p class="hint">Vérification…</p>';
  if (Push.support === 'ios-install') return head + '<p class="hint">Sur iPhone, installe d’abord l’app sur l’écran d’accueil (bouton Partager, puis « Sur l’écran d’accueil »), puis ouvre-la depuis son icône pour activer les rappels.</p>';
  if (Push.support !== 'ok') return head + '<p class="hint">Ce navigateur ne permet pas de recevoir des notifications.</p>';
  if (Notification.permission === 'denied') return head + '<p class="hint">Les notifications sont bloquées pour cette app. Autorise-les dans les réglages du navigateur ou du téléphone, puis reviens ici.</p>';
  const on = pushOn(), hour = reminderHour();
  let options = '';
  for (let h = 7; h <= 22; h++) options += '<option value="' + h + '"' + (h === hour ? ' selected' : '') + '>' + h + ' h</option>';
  return head +
    '<p class="hint">' + (on
      ? 'Tu reçois un rappel chaque jour vers ' + hour + ' h, seulement s’il y a des cartes à réviser. Il peut arriver avec quelques minutes de retard. Le samedi, c’est un rappel des devoirs, vers 9 h.'
      : 'Reçois une notification chaque jour à l’heure de ton choix, seulement s’il y a des cartes à réviser, et le samedi matin un rappel des devoirs.') + '</p>' +
    '<label class="field"><span class="label">Heure du rappel</span><select id="notifHour">' + options + '</select></label>' +
    (on ? '<button type="button" class="btn ghost big" data-action="notif-off">Désactiver les rappels sur cet appareil</button>'
        : '<button type="button" class="btn primary big" data-action="notif-on">Activer les rappels</button>') +
    '<p class="err" id="notifMsg" hidden></p>';
}
function notifNote(msg, ok){ const el = $('#notifMsg'); if (!el) { if (msg) toast(msg); return; } el.textContent = msg; el.hidden = !msg; el.classList.toggle('ok', !!ok); }
function reminderSettings(hour){
  const s = { hour, dirs: state.dir, newPerDay: lsGet(K_NEWLIMIT) || '10', tz: (Intl.DateTimeFormat().resolvedOptions().timeZone) || 'Europe/Paris' };
  /* Activated after today's reminder time: start tomorrow. */
  if (new Date().getHours() >= hour) s.lastSent = dayKey(Date.now());
  return s;
}
function enableReminders(){
  const api = Cloud.api(); if (!api || Push.busy) return;
  const hour = Number(($('#notifHour') || {}).value) || reminderHour();
  let asked;
  try { asked = Notification.requestPermission(); } catch(e){ asked = Promise.resolve(Notification.permission); }
  Push.busy = true;
  Promise.resolve(asked).then(perm => {
    if (perm !== 'granted'){ Push.busy = false; refreshCloudUi(); notifNote('Autorisation refusée : les rappels ne peuvent pas être activés.'); return; }
    notifNote('Activation…', true);
    return api.enableNotifications(reminderSettings(hour)).then(token => {
      lsSet(K_PUSH, token); Push.busy = false;
      Cloud.notif = Object.assign({}, Cloud.notif, { enabled: true, hour, tokens: Object.assign({}, (Cloud.notif || {}).tokens, { [token]: {} }) });
      refreshCloudUi(); toast('Rappels activés, chaque jour vers ' + hour + ' h');
    });
  }).catch(e => { Push.busy = false; refreshCloudUi(); notifNote('Impossible d’activer les rappels' + (e && e.code ? ' (' + e.code + ')' : '') + '.'); });
}
function disableReminders(){
  const api = Cloud.api(); if (!api) return;
  const token = deviceToken();
  api.disableNotifications(token).catch(() => {}).finally(() => {
    lsSet(K_PUSH, '');
    if (Cloud.notif && Cloud.notif.tokens && token){ const t = Object.assign({}, Cloud.notif.tokens); delete t[token]; Cloud.notif = Object.assign({}, Cloud.notif, { tokens: t }); }
    refreshCloudUi(); toast('Rappels désactivés sur cet appareil');
  });
}
function changeReminderHour(hour){
  if (!pushOn()) return;
  const api = Cloud.api(); if (!api) return;
  const s = { hour };
  if (new Date().getHours() < hour && (Cloud.notif || {}).lastSent === dayKey(Date.now())) s.lastSent = '';
  api.updateNotifSettings(s).then(() => toast('Rappel chaque jour vers ' + hour + ' h')).catch(() => {});
}

/* ---------- class leaderboard ---------- */
function recPoints(h){
  /* h.perso : bonnes réponses sur la liste personnelle, hors classement (tout le monde joue sur les mêmes mots). */
  if (h.type === 'review') return Math.max(0, (h.answers || 0) - (h.fails || 0) - (h.perso || 0));
  if (h.type === 'exam' || h.type === 'grammar') return ((h.correct || 0) - (h.perso || 0)) * 2;
  /* A sentence written on paper takes longer than a quiz question. */
  if (h.type === 'translation') return (h.correct || 0) * 3 + (h.close || 0) * 2 + Math.max(0, (h.total || 0) - (h.correct || 0) - (h.close || 0));
  if (h.type === 'blank') return 5 + (h.correct || 0);
  return 0;
}
function recSecs(h){
  if (typeof h.secs === 'number') return h.secs;
  if (h.type === 'review') return (h.answers || 0) * 8;
  if (h.type === 'browse') return (h.seen || 0) * 5;
  return (h.total || 0) * 10;
}
/* The class week runs from Monday 19:00 to the next Monday 19:00, Paris time.
   Its key is the date of the Monday it starts on (YYYY-MM-DD). */
const WEEK_TZ = 'Europe/Paris', WEEK_START_HOUR = 19;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function parisParts(t){
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: WEEK_TZ, weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t));
  const p = {}; parts.forEach(x => { p[x.type] = x.value; });
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, min: +p.minute, s: +p.second, dow: WEEKDAYS.indexOf(p.weekday) };
}
/* Lundis sans cours (vacances) : la semaine ne repart pas ce jour-là, elle continue jusqu'au cours suivant.
   Le classement et les badges « Nouveau » courent donc du 14 décembre 2026 au 4 janvier 2027. */
const NO_CLASS_MONDAYS = ['2026-12-21', '2026-12-28'];
function addDaysKey(key, n){
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
function weekKey(t){
  const p = parisParts(t);
  let back = p.dow;
  if (p.dow === 0 && p.h < WEEK_START_HOUR) back = 7;
  let key = new Date(Date.UTC(p.y, p.m - 1, p.d - back)).toISOString().slice(0, 10);
  while (NO_CLASS_MONDAYS.includes(key)) key = addDaysKey(key, -7);
  return key;
}
function parisTime(y, m, d, h){
  /* Timestamp of a Paris wall-clock time (handles summer and winter time). */
  let guess = Date.UTC(y, m - 1, d, h);
  for (let i = 0; i < 2; i++){
    const p = parisParts(guess);
    guess -= Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Date.UTC(y, m - 1, d, h);
  }
  return guess;
}
function weekEnd(t){
  let next = addDaysKey(weekKey(t), 7);
  while (NO_CLASS_MONDAYS.includes(next)) next = addDaysKey(next, 7);
  const [y, m, d] = next.split('-').map(Number);
  return parisTime(y, m, d, WEEK_START_HOUR);
}
function fmtCountdown(ms){
  const min = Math.max(0, Math.round(ms / 60000));
  const dd = Math.floor(min / 1440), hh = Math.floor((min % 1440) / 60), mm = min % 60;
  if (dd) return dd + ' j ' + hh + ' h';
  if (hh) return hh + ' h ' + String(mm).padStart(2, '0');
  return mm + ' min';
}
/* "Nouveau" sticker: content added during the current class week (until Monday 19:00). */
function isNewItem(x){
  if (!x || !x.added) return false;
  const t = Date.parse(x.added);
  return !isNaN(t) && weekKey(t) === weekKey(Date.now());
}
function myLbStats(){
  const wk = weekKey(Date.now());
  let ws = 0, wp = 0, ts = 0, tp = 0;
  for (const h of Store.history){
    const sec = recSecs(h), pts = recPoints(h);
    ts += sec; tp += pts;
    if (h.at && weekKey(h.at) === wk){ ws += sec; wp += pts; }
  }
  return { week: wk, weekSecs: Math.min(604800, Math.round(ws)), weekPoints: Math.min(100000, wp), totalSecs: Math.round(ts), totalPoints: tp };
}
function fmtDuration(secs){
  secs = Math.round(secs || 0);
  if (secs < 60) return secs + ' s';
  const m = Math.round(secs / 60);
  if (m < 60) return m + ' min';
  return Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0');
}
const LB = { list: null, at: 0, loading: false, error: '', timer: null,
  period: lsGet(LS + 'lb-period') || 'week', metric: lsGet(LS + 'lb-metric') || 'secs' };
/* Every signed-in student is in the leaderboard by default; leaving it is done in the settings. */
function defaultLbName(){
  const u = Cloud.user || {};
  let n = (u.name || '').trim().split(/\s+/)[0] || (u.email || '').split('@')[0].split(/[._\-0-9]+/).filter(Boolean)[0] || '';
  n = n.slice(0, 20);
  if (n.length < 2){ const id = String(u.uid || ''); let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 90; n = 'Élève ' + (h + 10); }
  return n.charAt(0).toUpperCase() + n.slice(1);
}
function lbName(){ return (Cloud.profile && Cloud.profile.lbName) || defaultLbName(); }
function lbJoined(){ return !!(Cloud.user && Cloud.profileLoaded && !(Cloud.profile && Cloud.profile.lbOptIn === false)); }
function ensureLbProfile(){
  /* First time a signed-in student is seen: give them a pseudo and tell them once. */
  const api = Cloud.api();
  if (!api || !lbJoined() || (Cloud.profile && Cloud.profile.lbName)) return;
  const name = defaultLbName();
  Cloud.profile = Object.assign({}, Cloud.profile, { lbOptIn: true, lbName: name });
  api.saveProfile(Cloud.profile).then(() => {
    scheduleLeaderboard();
    toast('Tu apparais dans le classement sous le pseudo « ' + name + ' ». Tu peux le changer dans les réglages.');
  }).catch(() => {});
}
function scheduleLeaderboard(){
  if (!lbJoined()) return;
  clearTimeout(LB.timer);
  LB.timer = setTimeout(pushLeaderboard, 2500);
}
function pushLeaderboard(){
  clearTimeout(LB.timer);
  const api = Cloud.api();
  if (!api || !lbJoined()) return Promise.resolve();
  return api.saveLeaderboard(Object.assign({ name: lbName(), updatedAt: Date.now() }, myLbStats())).catch(() => {});
}
function loadLeaderboard(){
  const api = Cloud.api(); if (!api || LB.loading || !Cloud.user) return;
  LB.loading = true; LB.error = '';
  pushLeaderboard().then(() => api.fetchLeaderboard()).then(list => { LB.list = list; LB.at = Date.now(); })
    .catch(e => { LB.error = e && e.code === 'permission-denied' ? 'Le classement n’est pas encore ouvert sur le serveur.' : 'Impossible de charger le classement (pas de connexion ?).'; })
    .finally(() => { LB.loading = false; if (state.tab === 'stats' && !state.session && !state.settings) renderStats(); });
}
function lbSection(){
  if (Cloud.status === 'disabled') return '';
  const head = '<div class="section" id="lbBox"><h2 class="h2">Classement de la classe</h2>';
  if (!Cloud.user) return head + '<p class="hint">Connecte-toi pour apparaître dans le classement et te mesurer à ta classe.</p><button type="button" class="btn ghost big" data-action="go-account">Me connecter</button></div>';
  if (!Cloud.profileLoaded) return head + '<p class="hint">Chargement du classement…</p></div>';
  if (!LB.loading && (!LB.list || Date.now() - LB.at > 60000) && !LB.error) setTimeout(loadLeaderboard, 0);
  const wk = weekKey(Date.now()); const meId = (Cloud.api() && Cloud.api().myId()) || '';
  const key = (LB.period === 'week' ? 'week' : 'total') + (LB.metric === 'secs' ? 'Secs' : 'Points');
  const rows = (LB.list || []).map(e => ({ id: e.id, name: e.name || 'Élève', v: (LB.period === 'week' && e.week !== wk) ? 0 : (Number(e[key]) || 0) }))
    .filter(r => r.v > 0 || r.id === meId).sort((a, b) => b.v - a.v);
  const meIdx = rows.findIndex(r => r.id === meId);
  const shown = rows.slice(0, 10);
  const fmt = v => LB.metric === 'secs' ? fmtDuration(v) : v + ' pts';
  const medal = i => ['🥇', '🥈', '🥉'][i] || String(i + 1);
  const line = (r, i) => '<li class="' + (r.id === meId ? 'me' : '') + '"><span class="rk">' + medal(i) + '</span><span class="nm">' + esc(r.name) + (r.id === meId ? ' <em>(toi)</em>' : '') + '</span><b>' + fmt(r.v) + '</b></li>';
  let list;
  if (LB.error) list = '<p class="hint">' + esc(LB.error) + '</p><button type="button" class="btn small" data-action="lb-refresh">Réessayer</button>';
  else if (!LB.list) list = '<p class="hint">Chargement du classement…</p>';
  else if (!rows.length) list = '<p class="hint">Personne n’a encore révisé sur cette période. À toi de lancer la course !</p>';
  else list = '<ol class="lb-list">' + shown.map(line).join('') + (meIdx >= 10 ? '<li class="gap">…</li>' + line(rows[meIdx], meIdx) : '') + '</ol>';
  const end = weekEnd(Date.now());
  const endTxt = '<p class="lb-end">Fin de la semaine : ' + esc(new Date(end).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short', timeZone: WEEK_TZ })) + ' à 19 h, dans ' + fmtCountdown(end - Date.now()) + '</p>';
  const rank = meIdx >= 0 && rows[meIdx].v > 0 ? '<p class="lb-rank"><b>' + (meIdx + 1) + '<sup>' + (meIdx ? 'e' : 'er') + '</sup></b><span>sur ' + rows.length + (meIdx ? ', à ' + fmt(rows[meIdx - 1].v - rows[meIdx].v) + ' de la place au-dessus' : ', en tête de la classe') + '</span></p>' : '';
  return head + rank + (LB.period === 'week' ? endTxt : '') +
    '<div class="field"><span class="label sr" id="lbPeriodL">Période</span>' + seg('lbperiod', LB.period, [['week', 'Cette semaine'], ['total', 'Depuis le début']], 'lbPeriodL') + '</div>' +
    '<div class="field"><span class="label sr" id="lbMetricL">Critère</span>' + seg('lbmetric', LB.metric, [['secs', 'Temps de révision'], ['points', 'Points']], 'lbMetricL') + '</div>' +
    list +
    '<p class="hint">' + (LB.metric === 'points' ? '1 point par carte réussie en révision, 2 points par bonne réponse en examen et en grammaire (hors mots personnels). ' : 'Temps passé à réviser, faire défiler, passer des examens ou faire de la grammaire. ') + 'Le classement de la semaine s’arrête chaque lundi de cours à 19 h (heure de Paris), puis repart à zéro. Pendant les vacances, il continue jusqu’à la reprise.</p>' +
    '<p class="hint">' + (lbJoined() ? 'Tu apparais sous le pseudo « ' + esc(lbName()) + ' ». ' : 'Tu n’apparais pas dans le classement. ') + '<button type="button" class="btn text inline" data-action="go-lb-settings">Modifier dans les réglages</button></p>' +
    '</div>';
}
function lbSettingsHtml(){
  if (!Cloud.user) return '';
  const joined = lbJoined();
  return '<div class="lb-settings" id="lbSettings"><span class="label">Classement de la classe</span>' +
    (joined
      ? '<p class="hint">Tu apparais dans le classement sous le pseudo « ' + esc(lbName()) + ' ». Seuls ton pseudo, ton temps de révision et tes points sont visibles par les élèves connectés.</p>' +
        '<form id="lbForm" class="stack-sm" novalidate>' +
          '<label class="sr" for="lbName">Pseudo</label><input id="lbName" maxlength="20" autocomplete="nickname" placeholder="Ton pseudo" value="' + esc(lbName()) + '">' +
          '<button type="submit" class="btn ghost big">Changer de pseudo</button>' +
        '</form>' +
        '<button type="button" class="btn text big" data-action="lb-leave">Ne pas apparaître dans le classement</button>'
      : '<p class="hint">Tu n’apparais pas dans le classement. Tu peux toujours le consulter dans l’onglet Progrès.</p>' +
        '<button type="button" class="btn primary big" data-action="lb-rejoin">Réapparaître dans le classement</button>') +
    '<p class="err" id="lbMsg" hidden></p></div>';
}
function joinLeaderboard(name){
  const api = Cloud.api(); if (!api || !Cloud.user) return;
  name = String(name || '').replace(/\s+/g, ' ').trim();
  const msg = $('#lbMsg');
  if (name.length < 2 || name.length > 20){ if (msg){ msg.textContent = 'Choisis un pseudo de 2 à 20 caractères.'; msg.hidden = false; } return; }
  Cloud.profile = Object.assign({}, Cloud.profile, { lbOptIn: true, lbName: name });
  api.saveProfile(Cloud.profile).then(() => pushLeaderboard()).then(() => { LB.list = null; toast('Ton pseudo est maintenant « ' + name + ' »'); refreshCloudUi(); })
    .catch(() => toast('Impossible d’enregistrer ton pseudo pour le moment.'));
}
function rejoinLeaderboard(){
  const api = Cloud.api(); if (!api || !Cloud.user) return;
  Cloud.profile = Object.assign({}, Cloud.profile, { lbOptIn: true, lbName: lbName() });
  api.saveProfile(Cloud.profile).then(() => pushLeaderboard()).then(() => { LB.list = null; toast('Tu es de retour dans le classement'); refreshCloudUi(); }).catch(() => {});
}
function leaveLeaderboard(){
  const api = Cloud.api(); if (!api) return;
  Cloud.profile = Object.assign({}, Cloud.profile, { lbOptIn: false });
  Promise.all([api.saveProfile(Cloud.profile), api.removeLeaderboard()]).then(() => { LB.list = null; toast('Tu n’apparais plus dans le classement'); refreshCloudUi(); }).catch(() => {});
}

/* ---------- error reports ---------- */
const Reports = { ctx: null, admin: false, list: null, loading: false, showDone: false };
function reportLink(action, label){
  return '<button type="button" class="btn text report-link" data-action="' + action + '">' + (label || 'Signaler une erreur') + '</button>';
}
function openReport(ctx){
  Reports.ctx = ctx;
  closeReport();
  const el = document.createElement('div');
  el.id = 'reportSheet'; el.className = 'rp'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'rpTitle');
  const signedIn = !!(Cloud.user && Cloud.api());
  el.innerHTML = '<div class="rp-card">' +
    '<h2 class="h2" id="rpTitle">Signaler une erreur</h2>' +
    (ctx.question ? '<div class="rp-block"><span class="label">' + esc(ctx.questionLabel || 'Question') + '</span><p>' + arWrap(ctx.question) + '</p></div>' : '') +
    (ctx.answer ? '<div class="rp-block rp-answer"><span class="label">' + esc(ctx.answerLabel || 'Correction de l’app') + '</span><p>' + arWrap(ctx.answer) + '</p>' + (ctx.why ? '<p class="hint">' + arWrap(ctx.why) + '</p>' : '') + '</div>' : '') +
    (ctx.given ? '<div class="rp-block"><span class="label">Ta réponse</span><p>' + arWrap(ctx.given) + '</p></div>' : '') +
    (signedIn
      ? '<p class="rp-ask">' + (ctx.answer ? 'Relis bien la correction ci-dessus. Si elle est fausse (traduction, voyelles, audio, question…), explique ce qui ne va pas :' : 'Explique ce qui ne va pas (texte, voyelles, audio…) :') + '</p>' +
        '<label class="sr" for="rpText">Ce qui ne va pas</label><textarea id="rpText" rows="3" maxlength="1000" placeholder="Exemple : la traduction devrait être…"></textarea>' +
        '<p class="err" id="rpMsg" hidden></p>' +
        '<button type="button" class="btn primary big" data-action="rp-send">Envoyer le signalement</button>' +
        '<button type="button" class="btn ghost big" data-action="rp-close">' + (ctx.answer ? 'La correction est juste, annuler' : 'Annuler') + '</button>'
      : '<p class="rp-ask">Connecte-toi pour signaler une erreur : ton signalement sera transmis à l’auteur de l’app.</p>' +
        '<button type="button" class="btn primary big" data-action="rp-login">Me connecter</button>' +
        '<button type="button" class="btn ghost big" data-action="rp-close">Annuler</button>') +
    '</div>';
  document.body.appendChild(el);
  const t = $('#rpText'); if (t) t.focus({ preventScroll: true });
}
function closeReport(){ const el = $('#reportSheet'); if (el) el.remove(); }
function sendReport(){
  const ctx = Reports.ctx; const api = Cloud.api(); if (!ctx || !api) return;
  const text = (($('#rpText') || {}).value || '').trim();
  const msg = $('#rpMsg');
  if (text.length < 5){ if (msg){ msg.textContent = 'Explique l’erreur en quelques mots pour que l’auteur puisse la corriger.'; msg.hidden = false; } return; }
  const btn = document.querySelector('[data-action="rp-send"]'); if (btn) btn.disabled = true;
  const cut = (v, n) => String(v || '').slice(0, n);
  api.sendReport({ name: cut(lbName(), 40), kind: cut(ctx.kind, 60), ref: cut(ctx.ref, 60), question: cut(ctx.question, 600), answer: cut(ctx.answer, 600), given: cut(ctx.given, 300), comment: cut(text, 1000), app: APP_VERSION })
    .then(() => { closeReport(); toast('Merci ! Ton signalement a été envoyé.'); })
    .catch(() => { if (btn) btn.disabled = false; if (msg){ msg.textContent = 'Envoi impossible pour le moment. Réessaie plus tard.'; msg.hidden = false; } });
}
function reportFromSession(){
  const s = state.session; if (!s) return;
  if (s.kind === 'grammar'){
    const q = s.queue[s.idx]; if (!q) return;
    const ok = q.choices.find(c => c.ok) || {};
    const picked = q.choices[s.picked] || {};
    return openReport({ kind: 'grammaire', ref: q.key, question: (q.promptAr ? q.promptAr + ' : ' : (q.stem ? (q.prefix ? '… ـ' + q.stem : q.stem + 'ـ …') + ' : ' : '')) + q.prompt, answer: ok.text || '', why: q.why || '', given: picked.ok ? '' : (picked.text || '') });
  }
  if (s.kind === 'translation'){
    const it = s.queue[s.idx]; if (!it) return;
    return openReport({ kind: 'traduction', ref: it.key, questionLabel: 'Phrase', question: it.fr, answerLabel: 'Correction de l’app', answer: it.ar, why: (it.notes || []).join(' ') });
  }
  if (s.kind === 'exam'){
    const q = s.queue[s.idx]; const w = q && wordById(q.id); if (!w) return;
    const expected = q.dir === 'arfr' ? w.fr : w.ar;
    const given = s.format === 'qcm' ? ((q.choices[s.picked] || {}).ok ? '' : (q.choices[s.picked] || {}).text) : (s.result ? '' : s.typed);
    return openReport({ kind: 'examen', ref: w.id + ':' + q.dir, question: (q.dir === 'arfr' ? w.ar : w.fr) + ' (' + DIR_LABEL[q.dir].toLowerCase() + ')', answer: expected, given: given || '' });
  }
  const card = s.queue[s.idx]; const w = card && wordById(card.id); if (!w) return;
  return reportWord(w);
}
function reportWord(w){
  openReport({ kind: 'vocabulaire', ref: w.id, questionLabel: 'Mot', question: w.ar, answerLabel: 'Traduction et détails affichés', answer: w.fr + (w.root ? ' (racine ' + w.root + ')' : '') + (w.plural ? ', pluriel ' + w.plural : '') + (w.pres ? ', présent ' + w.pres : ''), why: 'Pense aussi à vérifier les voyelles et la prononciation.' });
}
function reportLesson(l){
  openReport({ kind: 'leçon', ref: l.id, questionLabel: 'Fiche', question: l.title + ' (semaine ' + l.week + ')' });
}
/* ---------- "Demander une explication": opens an AI assistant with the context already written ---------- */
const ASK_TARGETS = [
  { label: 'Claude', url: q => 'https://claude.ai/new?q=' + encodeURIComponent(q) },
  { label: 'ChatGPT', url: q => 'https://chatgpt.com/?q=' + encodeURIComponent(q) }
];
const Ask = { prompt: '' };
const ASK_FRAME = 'J’apprends l’arabe en première année, niveau débutant. Réponds en français, simplement, sans aller au-delà de ce niveau. Écris toujours l’arabe avec toutes ses voyelles (harakat). Si tu n’es pas sûr de quelque chose, dis-le.';
function askLink(action, label, id){
  return '<button type="button" class="btn text ask-link" data-action="' + action + '"' + (id ? ' data-id="' + esc(id) + '"' : '') + '>' + (label || 'Demander une explication') + '</button>';
}
function askPrompt(lines, request){
  const cut = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  return [ASK_FRAME, ''].concat(lines.filter(l => l && l[1]).map(([k, v, n]) => k + ' : ' + cut(v, n || 300)), ['', request]).join('\n');
}
function openAsk(prompt){
  Ask.prompt = prompt;
  closeAsk();
  const el = document.createElement('div');
  el.id = 'askSheet'; el.className = 'rp'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'askTitle');
  el.innerHTML = '<div class="rp-card">' +
    '<h2 class="h2" id="askTitle">Demander une explication</h2>' +
    '<p class="rp-ask">Ta question est prête, avec la bonne réponse et la règle. Choisis ton assistant : il s’ouvre avec le texte déjà écrit. Sinon, colle-le : il est aussi copié.</p>' +
    ASK_TARGETS.map(t => '<a class="btn primary big ask-go" href="' + esc(t.url(prompt)) + '" target="_blank" rel="noopener" data-ask="go">' + esc(t.label) + '</a>').join('') +
    '<button type="button" class="btn ghost big" data-action="ask-copy">Copier le texte</button>' +
    '<details class="ask-preview"><summary>Voir le texte envoyé</summary><p>' + arWrap(prompt).replace(/\n/g, '<br>') + '</p></details>' +
    '<p class="hint ask-warn">Les IA peuvent se tromper en arabe, surtout sur les voyelles. En cas de doute, c’est le cours qui a raison : demande au professeur.</p>' +
    '<button type="button" class="btn text" data-action="ask-close">Fermer</button>' +
    '</div>';
  document.body.appendChild(el);
}
function closeAsk(){ const el = $('#askSheet'); if (el) el.remove(); }
function copyAsk(silent){
  const done = () => { if (!silent) toast('Texte copié'); };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(Ask.prompt).then(done).catch(() => {});
  } catch(e){}
}
function askFromSession(){
  const s = state.session; if (!s) return;
  if (s.kind === 'grammar'){
    const q = s.queue[s.idx]; if (!q) return;
    const ok = q.choices.find(c => c.ok) || {}, picked = q.choices[s.picked] || {};
    const wrong = s.answered && !picked.ok;
    const shown = (q.promptAr ? q.promptAr + ' : ' : q.tiles ? (q.prefix ? '…' + q.stem : (q.before || '') + q.stem + '…') + ' : ' : '') + q.prompt;
    return openAsk(askPrompt([
      ['Leçon', s.lesson && s.lesson !== 'all' ? lessonLabel(s.lesson) : ''],
      ['Exercice', shown], ['Bonne réponse', ok.text], ['Ma réponse', wrong ? picked.text : ''],
      ['Explication donnée par l’app', q.why]
    ], 'Explique-moi pourquoi c’est la bonne réponse' + (wrong ? ' et pourquoi la mienne est fausse' : '') + ', puis donne-moi deux autres exemples du même type, avec leur traduction.'));
  }
  if (s.kind === 'exam'){
    const q = s.queue[s.idx]; const w = q && wordById(q.id); if (!w) return;
    const given = s.format === 'qcm' ? ((q.choices[s.picked] || {}).ok ? '' : (q.choices[s.picked] || {}).text) : (s.result ? '' : s.typed);
    return askWord(w, given);
  }
  if (s.kind === 'translation'){
    const it = s.queue[s.idx]; if (!it) return;
    return openAsk(askPrompt([
      ['Phrase à traduire en arabe', it.fr], ['Correction', it.ar], ['Explications données par l’app', (it.notes || []).join(' ')]
    ], 'Explique-moi cette traduction mot par mot : le verbe, le sujet, le complément et leurs terminaisons. Puis donne-moi deux phrases du même type à traduire, avec la correction tout à la fin.'));
  }
  const card = s.queue[s.idx]; const w = card && wordById(card.id); if (w) askWord(w);
}
function askWord(w, given){
  openAsk(askPrompt([
    ['Mot', w.ar + ' = ' + w.fr], ['Racine', w.root], ['Pluriel', w.plural], ['Présent', w.pres], ['Ma réponse', given]
  ], (given ? 'Je me suis trompé sur ce mot. ' : '') + 'Aide-moi à le retenir : explique sa racine, donne-moi une astuce de mémorisation et deux phrases très simples qui l’utilisent, avec leur traduction.'));
}
function askLesson(l){
  const texts = [l.intro].concat((l.blocks || []).filter(b => b.type === 'note' || b.type === 'text').map(b => b.text), l.notes || []);
  openAsk(askPrompt([
    ['Leçon', l.title + ' (' + l.subtitle + ')'], ['Ce que dit la fiche', texts.join(' '), 1100]
  ], 'Explique-moi cette leçon avec des mots simples, puis pose-moi trois petites questions, une par une, pour vérifier que j’ai compris.'));
}

/* Admin view (accounts listed in the Firestore "admins" collection) */
function checkAdmin(){
  const api = Cloud.api(); if (!api || !Cloud.user){ Reports.admin = false; return; }
  api.isAdmin().then(a => { Reports.admin = a; if (a){ loadReports(); if (location.hash === '#reports' && !state.session){ state.settings = true; render(); const el = $('#reportsBox'); if (el) el.scrollIntoView({ block: 'start' }); } } refreshCloudUi(); });
}
function loadReports(){
  const api = Cloud.api(); if (!api || Reports.loading) return;
  Reports.loading = true;
  api.fetchReports().then(list => { Reports.list = list; }).catch(() => { Reports.list = Reports.list || []; })
    .finally(() => { Reports.loading = false; const b = $('#reportsBox'); if (b) b.innerHTML = reportsHtml(); });
}
function reportsHtml(){
  const list = (Reports.list || []).filter(r => Reports.showDone || r.status !== 'done');
  const open = (Reports.list || []).filter(r => r.status !== 'done').length;
  return '<span class="label">Signalements d’erreurs ' + (open ? '<span class="new-chip">' + open + '</span>' : '') + '</span>' +
    (Reports.list == null ? '<p class="hint">Chargement…</p>' :
      !list.length ? '<p class="hint">' + (Reports.showDone ? 'Aucun signalement.' : 'Aucun signalement en attente.') + '</p>' :
      '<ul class="rp-list">' + list.map(r =>
        '<li class="' + (r.status === 'done' ? 'done' : '') + '">' +
          '<p class="rp-meta">' + esc(new Date(r.at || 0).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + ', ' + esc(r.kind || '') + ', ' + esc(r.name || 'élève') + '</p>' +
          '<p>' + arWrap(r.question || '') + '</p>' +
          (r.answer ? '<p class="rp-ans">Correction affichée : ' + arWrap(r.answer) + '</p>' : '') +
          (r.given ? '<p class="rp-ans">Réponse de l’élève : ' + arWrap(r.given) + '</p>' : '') +
          '<p class="rp-comment">« ' + arWrap(r.comment || '') + ' »</p>' +
          '<div class="rp-actions">' + (r.status === 'done' ? '' : '<button type="button" class="btn small" data-action="rp-done" data-id="' + esc(r.id) + '">Traité</button>') +
          '<button type="button" class="btn text" data-action="rp-del" data-id="' + esc(r.id) + '">Supprimer</button></div></li>').join('') + '</ul>') +
    '<button type="button" class="btn text" data-action="rp-toggle">' + (Reports.showDone ? 'Masquer les signalements traités' : 'Afficher aussi les signalements traités') + '</button>';
}

/* ---------- lexique et liste personnelle ----------
   lexique.json : le sens des mots des textes et des leçons qui ne sont pas au vocabulaire de la classe. Un élève touche un mot,
   voit son sens, et peut l'ajouter à SA liste. Le choix est rangé avec la progression (Store.progress['l-…'].p = { on, src }) :
   il suit le compte, marche hors connexion, et ne change rien pour les autres. */
const PERSO_NEW = 3;   /* mots personnels nouveaux par jour, en plus des mots de la classe */
async function loadLexique(){
  let d = null;
  try { const r = await fetch('lexique.json', { cache: 'no-cache' }); if (r.ok){ d = await r.json(); lsSet(LS + 'lexique-cache', JSON.stringify(d)); } } catch(e){}
  if (!d) d = lsJson(LS + 'lexique-cache', {});
  state.formes = d.formes || {}; state.sons = d.sons || {};
  state.lexique = (d.mots || []).map((w, i) => Object.assign({ root: '', plural: '', example: '', note: '', audio: '', type: '', pres: '', presAudio: '', pluralAudio: '', frPast: '', frPres: '', frPlural: '', say: '', classe: '' }, w,
    { perso: true, week: 0, createdAt: i, pc: null, pr: null, added: '' }));
  Store.rebuild();
}
function lexById(id){ return state.lexique.find(w => w.id === id); }
function persoOn(id){ const p = (Store.progress[id] || {}).p; return !!(p && p.on) && !state.appris[id]; }
function persoSet(id, on, src){ const old = (Store.progress[id] || {}).p || {}; Store.setSrs(id, 'p', { due: 0, last: Date.now(), on: on ? 1 : 0, src: src || old.src || '' }); }
function allWords(){ return state.words.concat(state.perso); }
const AV_CHIP = '<span class="perso-chip">En avance</span>';
const PERSO_CHIP = '<span class="perso-chip">Mot perso, bonus</span>';
function weekLabel(w){ return w.avance ? AV_CHIP : w.perso ? PERSO_CHIP : 'Semaine ' + weekOf(w); }

/* ---- toucher un mot ----
   Partout où une phrase est traduite (hadith, textes du livre, phrases des leçons, correction d'une traduction), chaque mot est un
   bouton. d : { f: le mot tel qu'écrit, r: son identifiant (words.json ou lexique.json), s: son sens ici, n: remarque, b: forme de base,
   q: 1 pour un mot du Coran : police du mushaf, et jamais dit par la voix de synthèse }. */
const MOT = { d: null, btn: null, page: '' };
function motPage(){ return [state.tab, state.practice, state.lessonId, state.detailId, state.settings, state.setup, LEC.id, LEC.tab, COR.id, COR.tab, state.session ? state.session.kind + state.session.idx : ''].join('|'); }
function isClassWord(id){ id = state.appris[id] || id; return !!id && state.words.some(w => w.id === id); }
function motBtn(d, html, cls){
  return '<button type="button" class="mot' + (cls ? ' ' + cls : '') + (d.r && persoOn(d.r) ? ' mine' : '') + '" data-action="mot" data-mot="' + esc(JSON.stringify(d)) + '">' + (html || esc(d.f)) + '</button>';
}
function motSource(){
  const l = state.lessonId && lessonById(state.lessonId); if (l) return l.title;
  const x = lecNow(); if (x) return lecTitle(x);
  const p = corNow(); if (p) return 'Sourate ' + p.nom;
  return state.session && state.session.kind === 'translation' ? 'une phrase à traduire' : '';
}
function motForms(w){
  const F = wordForms(w), one = (ar, k, spk) => '<div class="ms-form">' + (k ? '<span class="ms-k">' + k + '</span>' : '') + '<bdi class="ar" lang="ar" dir="rtl">' + esc(ar) + '</bdi>' + spk + '</div>';
  if (!F) return one(w.ar, '', speakerHtml(w));
  const src = F.verb ? (w.presAudio || conjAudio(w, 'p3m')) : w.pluralAudio;
  return one(F.ar[0], F.labels[0], speakerHtml(w)) + one(F.ar[1], F.labels[1], src ? '<button type="button" class="icon-btn" data-action="lplay" data-src="' + esc(src) + '" aria-label="Écouter ' + (F.verb ? 'le présent' : 'le pluriel') + '">' + ICON.speaker + '</button>' : '');
}
function motHtml(d, msg){
  const w = d.r ? wordById(d.r) || lexById(d.r) : null, mine = !!(w && w.perso && persoOn(w.id)), F = w && wordForms(w);
  const son = d.q ? '' : sonDe(d.f), bas = !!w && [w.ar, w.pres, w.plural].includes(d.f);   /* la forme de base a déjà son bouton plus bas */
  return '<div class="ms-top"><div><p class="ms-f ar' + (d.q ? ' cor' : '') + '" id="msT" lang="ar" dir="rtl">' + esc(d.f) + '</p><p class="ms-s">' + arWrap(d.s || (w ? w.fr : '')) + '</p></div>' +
      (son && !bas ? '<button type="button" class="icon-btn ms-son" data-action="lplay" data-src="' + esc(son) + '" aria-label="Écouter ce mot">' + ICON.speaker + '</button>' : '') +
      '<button type="button" class="icon-btn ms-x" data-action="mot-close" aria-label="Fermer"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
    (d.n ? '<p class="ms-n">' + arWrap(d.n) + '</p>' : '') +
    (w ? '<div class="ms-base"><p class="ms-l">Forme de base : ' + arWrap(F ? frMain(w, F) : w.fr) + (w.root ? ', <span class="ms-rac">racine ' + arWrap(w.root) + '</span>' : '') + '</p><div class="ms-forms" dir="rtl">' + motForms(w) + '</div>' + (w.note ? '<p class="ms-n">' + arWrap(w.note) + '</p>' : '') + '</div>'
      : d.b && d.b !== d.f ? '<div class="ms-base"><p class="ms-l">Forme de base : ' + arWrap(d.b) + '</p></div>' : '') +
    (!w ? '' : w.avance ? '<div class="ms-act"><p>Dans ton vocabulaire en avance.</p><button type="button" class="btn small" data-action="mot-fiche" data-id="' + esc(w.id) + '">Voir sa fiche</button></div>'
      : !w.perso ? '<div class="ms-act"><p>Vocabulaire de la classe, semaine ' + weekOf(w) + '.</p><button type="button" class="btn small" data-action="mot-fiche" data-id="' + esc(w.id) + '">Voir sa fiche</button></div>'
      : mine ? '<div class="ms-act"><p role="status">' + PERSO_CHIP + ' ' + (msg || 'Dans ta liste.') + ' Il vient dans ta révision du jour.</p><button type="button" class="btn small" data-action="mot-del" data-id="' + esc(w.id) + '">Retirer</button></div>'
      : '<button type="button" class="btn primary big" data-action="mot-add" data-id="' + esc(w.id) + '">Ajouter à ma liste personnelle</button><p class="hint ms-h" role="status">' + (msg ? msg + ' ' : '') + 'En bonus, pour toi seul : la classe n’a pas à l’apprendre.</p>');
}
function motOuvrir(btn){
  let d; try { d = JSON.parse(btn.dataset.mot); } catch(e){ return; }
  if (MOT.btn === btn && $('#motSheet')) return motFermer(true);
  motFermer();
  const el = document.createElement('div'); el.id = 'motSheet'; el.className = 'ms'; el.tabIndex = -1;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'msT'); el.innerHTML = motHtml(d);
  document.body.appendChild(el); MOT.d = d; MOT.btn = btn; MOT.page = motPage();
  btn.classList.add('open'); el.focus({ preventScroll: true });
  /* Le mot se dit tout de suite, sauf pendant une écoute suivie : elle ne doit pas s'interrompre.
     Jamais un mot du Coran (d.q) : la voix de synthèse ne le dit pas. */
  const son = d.q ? '' : sonDe(d.f); if (son && !ARL.box && !LEC.on && !REC.on) playSrc(son, el.querySelector('.ms-son'));
  const r = btn.getBoundingClientRect(), top = innerHeight - el.offsetHeight - 16;
  if (r.bottom > top) scrollBy({ top: r.bottom - top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function motFermer(focus){
  const el = $('#motSheet'); if (el) el.remove();
  document.querySelectorAll('.mot.open').forEach(b => b.classList.remove('open'));
  if (focus && MOT.btn && MOT.btn.isConnected) MOT.btn.focus({ preventScroll: true });
  MOT.d = MOT.btn = null;
}
function motMaj(msg){
  const el = $('#motSheet'); if (!el || !MOT.d) return;
  el.innerHTML = motHtml(MOT.d, msg); el.focus({ preventScroll: true });
  document.querySelectorAll('.mot').forEach(b => { let d = {}; try { d = JSON.parse(b.dataset.mot); } catch(e){} b.classList.toggle('mine', !!d.r && persoOn(d.r)); });
}
/* Les formes que l'app sait construire (conjugaison, cas) : elles servent à reconnaître les mots des phrases des leçons. */
let FORMES = null;
function motFormes(){
  if (FORMES && FORMES.of === state.lexique && FORMES.n === state.words.length) return FORMES.map;
  const map = new Map(), add = (f, r, s) => { f = f && f.normalize(); if (f && r && !map.has(f)) map.set(f, { r, s }); };   /* normalize : chadda et voyelle toujours dans le même ordre */
  const ref = w => isClassWord(w.id) ? w.id : (state.lexique.find(x => x.ar === w.ar) || {}).id;
  for (const v of grammarVerbs()){
    for (const p of PERS){ const c = conjParts(v, p), fr = pcLabel(v, p.id); if (c && fr) add(c.base + c.end, ref(v), fr); }
    if (presOk(v)) for (const P of PRES_P) if (presFr(v, P.id)) add(presForm(v, P.id), ref(v), presFr(v, P.id));
  }
  for (const n of state.words.concat(state.lexique).filter(w => w.type === 'nom' && frNoun(w) && /[\u064B-\u064D]$/.test(w.ar)))
    for (const def of [false, true]) for (const [c, k] of [['u', 'sujet'], ['a', 'complément']]) add(nounCase(n, def, c), n.id, frNounPhrase(frNoun(n), def) + ' (' + k + ')');
  for (const f of Object.keys(state.formes)) add(f, state.formes[f][0], state.formes[f][1]);
  FORMES = { of: state.lexique, n: state.words.length, map }; return map;
}
function motTrouve(f, next){
  const m = motFormes(), al = /^ا?ل/.test(next || ''); f = f.normalize();
  return (al && (m.get(f.replace(/تِ$/, 'تْ')) || m.get(f.replace(/تُمُ$/, 'تُمْ')))) || m.get(f) || null;
}
/* Le son d'un texte affiché, s'il existe déjà ailleurs : mots, formes du lexique (sons), conjugaisons, phrases des leçons et du cours.
   Un texte du livre apporte ses propres sons, chiffrés avec lui (motsSons).
   Sert aux formes touchées et aux phrases fabriquées par l'app. '' = pas de son. */
let SONS = null;
const sonCle = t => (t || '').normalize().replace(/للّٰه/g, 'للَّه').normalize();   /* le nom d'Allah s'écrit de deux façons */
function sonDe(ar){
  if (!SONS || SONS.g !== state.grammar || SONS.of !== state.lexique || SONS.n !== state.words.length + state.avance.length){
    const m = new Map(), add = (t, a) => { t = sonCle(t); if (t && a && !m.has(t)) m.set(t, a); };
    for (const w of state.words.concat(state.lexique, state.avance)){ add(w.ar, w.audio); add(w.pres, w.presAudio); add(w.plural, w.pluralAudio); }
    for (const v of grammarVerbs()){
      for (const p of PERS){ const c = conjParts(v, p); if (c) add(c.base + c.end, conjAudio(v, p.id)); }
      if (presOk(v)) for (const P of PRES_P) if (presFr(v, P.id)) add(presForm(v, P.id), conjAudio(v, 'p' + (P.id === '2m' ? '3f' : P.id)));
    }
    for (const f of Object.keys(state.sons)) add(f, state.sons[f]);
    const g = state.grammar || {};
    for (const x of (g.traduction && g.traduction.phrases) || []) add(x.ar, x.audio);
    for (const l of g.lessons || []) for (const b of l.blocks || []) if (b.type === 'svo') add((b.words || []).map(w => w.ar).join(' '), b.audio);
    SONS = { g: state.grammar, of: state.lexique, n: state.words.length + state.avance.length, map: m };
  }
  const x = lecNow();
  return (x && x.sonsMots && x.sonsMots[sonCle(ar)]) || SONS.map.get(sonCle(ar)) || '';
}
function motsPhrase(ar){ const W = ar.split(' '); return W.map((f, i) => { const x = motTrouve(f, W[i + 1]); return x ? motBtn({ f, r: x.r, s: x.s }) : esc(f); }).join(' '); }

/* ---------- vocabulary logic ---------- */
function weekOf(w){ return Number(w.week) || 1; }
function weeks(){ return [...new Set(state.words.map(weekOf))].sort((a, b) => a - b); }
function latestWeek(){ const ws = weeks(); return ws.length ? ws[ws.length - 1] : 1; }
function wordById(id){ id = state.appris[id] || id; return state.words.find(w => w.id === id) || state.perso.find(w => w.id === id) || state.avance.find(w => w.id === id); }
function sortWords(arr){ return arr.slice().sort((a, b) => (weekOf(a) - weekOf(b)) || ((a.createdAt || 0) - (b.createdAt || 0))); }
function activeDirs(){ return state.dir === 'both' ? DIRS : [state.dir]; }
/* « all » : toutes les semaines de la classe et la liste personnelle (la révision du jour) ; « perso » : elle seule ;
   « avance » : les mots en avance, jamais mêlés aux autres. */
function inScope(w){ return state.scope === 'all' || (state.scope === 'avance' ? !!w.avance : state.scope === 'perso' ? !!w.perso : !w.perso && !w.avance && weekOf(w) === Number(state.scope)); }
/* Examen et défilement : la liste personnelle n'y entre que si on la choisit. */
function scopeWords(){ return state.scope === 'avance' ? state.avance : state.scope === 'perso' ? state.perso : sortWords(state.words.filter(inScope)); }
function scopeTitle(){ return state.scope === 'all' ? 'Toutes les semaines' : state.scope === 'avance' ? 'En avance' : state.scope === 'perso' ? 'Ma liste personnelle' : 'Semaine ' + state.scope; }
function cardState(w, d){ return w.srs && w.srs[d] ? w.srs[d] : null; }
function isDue(s, now){ return !s || (s.due || 0) <= now; }
function scopeLabel(){ return scopeTitle().replace(/^./, c => c.toLowerCase()); }
function dirLabel(){ return state.dir === 'both' ? 'les deux sens' : DIR_LABEL[state.dir].toLowerCase(); }

/* Spaced repetition.
   - Failed card ("À revoir"): back to zero (no mastery) and shown again in the session.
   - Just-failed card (relearning): short steps, Difficile = 10 min, Bien = 1 j, Facile = 2 j.
   - Otherwise Difficile < Bien < Facile, always three different durations. */
function isRelearning(s){ return !!(s && (s.reps || 0) === 0 && (s.relearn || (s.lapses || 0) > 0)); }
function schedule(prev, r){
  const now = Date.now();
  const s = prev
    ? { ivl: prev.ivl || 0, ease: prev.ease || 2.5, reps: prev.reps || 0, lapses: prev.lapses || 0, due: prev.due || 0, relearn: !!prev.relearn }
    : { ivl: 0, ease: 2.5, reps: 0, lapses: 0, due: 0, relearn: false };
  s.last = now;
  if (r === 'again'){
    if (s.reps > 0 || s.ivl > 0) s.lapses += 1;
    s.reps = 0; s.ivl = 0; s.relearn = true;
    s.ease = Math.max(1.3, +(s.ease - 0.2).toFixed(2));
    s.due = now;
    return s;
  }
  if (isRelearning(s)){
    if (r === 'hard'){ s.due = now + 10 * 60000; s.relearn = true; return s; }
    s.ivl = r === 'good' ? 1 : 2; s.reps = 1; s.relearn = false;
    if (r === 'easy') s.ease = +(s.ease + 0.1).toFixed(2);
    s.due = addDays(startOfDay(now), s.ivl);
    return s;
  }
  let hard, good, easy;
  if (s.reps === 0){ hard = 1; good = 2; easy = 4; }
  else {
    hard = Math.max(s.ivl + 1, Math.round(s.ivl * 1.2));
    good = Math.max(hard + 1, Math.round(s.ivl * s.ease));
    easy = Math.max(good + 1, Math.round(s.ivl * s.ease * 1.3));
  }
  const ivl = Math.min(3650, r === 'hard' ? hard : r === 'good' ? good : easy);
  if (r === 'hard') s.ease = Math.max(1.3, +(s.ease - 0.15).toFixed(2));
  if (r === 'easy') s.ease = +(s.ease + 0.15).toFixed(2);
  s.ivl = ivl; s.reps += 1; s.relearn = false;
  s.due = addDays(startOfDay(now), ivl);
  return s;
}
function intervalLabel(prev, r){
  if (r === 'again') return 'maintenant';
  const ns = schedule(prev, r);
  return ns.ivl === 0 ? '10 min' : fmtIvl(ns.ivl);
}

/* New words are introduced a few at a time (10 words a day by default, a setting of the Réviser screen):
   without this, a whole chapter falls due at once. The words already seen are never limited. */
const K_NEWLIMIT = LS + 'new-per-day', K_NEWDAY = LS + 'new-today';
function newLimit(){ const v = lsGet(K_NEWLIMIT); return v === 'all' ? Infinity : Number(v) || 10; }
function newToday(){ try { const d = JSON.parse(lsGet(K_NEWDAY) || 'null'); return d && d.day === dayKey(Date.now()) ? d : null; } catch(e){ return null; } }
function noteNew(id){ const d = newToday() || { day: dayKey(Date.now()), ids: [], extra: 0 }; if (!d.ids.includes(id)){ d.ids.push(id); lsSet(K_NEWDAY, JSON.stringify(d)); } }
function moreNew(){ const d = newToday() || { day: dayKey(Date.now()), ids: [], extra: 0 }; d.extra += 10; lsSet(K_NEWDAY, JSON.stringify(d)); }
/* Today's cards: everything due, plus the new cards of the words allowed today. */
function todayQueue(all){
  const now = Date.now(), d = newToday() || { ids: [], extra: 0 };
  const mine = d.ids.filter(id => id.startsWith('l-')).length, enAv = state.scope === 'avance' && !all, nAv = d.ids.filter(id => state.avance.some(w => w.id === id)).length;
  let left = newLimit() + d.extra - (enAv ? nAv : d.ids.length - mine - nAv), leftP = state.scope === 'perso' && !all ? Infinity : PERSO_NEW - mine;
  const q = [], newWords = new Set(); let fresh = 0, waiting = 0, again = 0, perso = 0;
  for (const w of enAv ? state.avance : sortWords(state.words).concat(state.perso)){
    if (!all && !inScope(w)) continue;
    const n0 = q.length;
    const unseen = activeDirs().filter(x => !cardState(w, x)), started = DIRS.some(x => cardState(w, x)) || d.ids.includes(w.id);
    for (const x of activeDirs()) if (cardState(w, x) && isDue(cardState(w, x), now)){ q.push({ id: w.id, dir: x }); again++; }
    if (unseen.length && !started && w.perso){ if (leftP <= 0){ perso += q.length - n0; continue; } leftP--; }
    else if (unseen.length && !started){ if (left <= 0){ waiting++; continue; } left--; newWords.add(w.id); }
    unseen.forEach(x => { q.push({ id: w.id, dir: x }); fresh++; });
    if (w.perso) perso += q.length - n0;
  }
  return { q, due: q.length, fresh, again, words: newWords.size, waiting, perso };
}
function dueStats(){ return todayQueue(); }

/* ---- grammar mistakes come back ----
   A missed question returns the next day, then 3 days and 7 days after each right answer, and leaves the list
   after three right answers in a row. A new mistake starts again from the next day. Kept with the progress
   (Store.progress['g:<lesson>:<question>'].g), so it follows the student from one device to another. */
const GRAM_STEPS = { 0: 3, 3: 7 };   /* interval after a right answer; after 7 days: learned */
const GRAM_MAX = 15;                 /* questions per session */
const gramGone = new Set();          /* questions that no longer exist (lesson changed) */
function gramKey(q){
  if (!q.lesson) return '';
  let k = q.key;
  if (q.kind === 'rule'){ const s = q.key + '|' + ((q.choices.find(c => c.ok) || {}).text || ''); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; k = 'r' + h.toString(36); }
  return 'g:' + q.lesson + ':' + k;
}
function gramNote(q, ok){
  const id = gramKey(q); if (!id) return null;
  const now = Date.now(), prev = (Store.progress[id] || {}).g || null;
  let s;
  if (!ok) s = { last: now, ivl: 0, due: addDays(startOfDay(now), 1), lapses: ((prev && prev.lapses) || 0) + 1 };
  else {
    if (!prev || prev.done || prev.due > now) return null;    /* right answers only count on the day the question comes back */
    const ivl = GRAM_STEPS[prev.ivl || 0];
    s = ivl ? { last: now, ivl, due: addDays(startOfDay(now), ivl), lapses: prev.lapses || 0 }
      : { last: now, ivl: 99, due: addDays(now, 3650), lapses: prev.lapses || 0, done: true };
  }
  Store.setSrs(id, 'g', s);
  return s;
}
function gramList(){
  const known = new Set(grammarLessons().map(l => l.id)), out = [];
  for (const id of Object.keys(Store.progress)){
    if (!id.startsWith('g:') || gramGone.has(id)) continue;
    const s = Store.progress[id].g, lesson = id.split(':')[1];
    if (s && !s.done && known.has(lesson)) out.push({ id, lesson, due: s.due });
  }
  return out;
}
function gramDue(sec){ const now = Date.now(); return gramList().filter(x => x.due <= now && (!sec || lessonSection(x.lesson) === sec)).sort((a, b) => a.due - b.due); }
/* The questions themselves are rebuilt from the lesson. A few exist only in some draws: try several times. */
function gramQuestions(list){
  const want = new Map(list.map(x => [x.id, null]));
  for (const lesson of new Set(list.map(x => x.lesson))){
    for (let i = 0; i < 25 && list.some(x => x.lesson === lesson && !want.get(x.id)); i++){
      const { rules, app } = buildGrammarPool(lesson, { num: 'all' });
      for (const q of rules.concat(app)){ const k = gramKey(q); if (want.has(k) && !want.get(k)) want.set(k, q); }
    }
  }
  want.forEach((q, id) => { if (!q) gramGone.add(id); });
  return [...want.values()].filter(Boolean);
}
function startGrammarReview(sec){
  const q = shuffle(gramQuestions(gramDue(sec).slice(0, GRAM_MAX)));
  if (!q.length){ toast('Aucune question à revoir pour le moment.'); state.session = null; render(); return; }
  startGrammar('revue', q);
}
function gramNudge(sec){
  const n = gramDue(sec).length; if (!n) return '';
  return '<div class="nudge gram-nudge">' + ICON.back + '<div><p><b>' + plural(n, 'question à revoir', 'questions à revoir') + '</b> Tes erreurs des jours passés reviennent. Trois bonnes réponses espacées, et la question sort de la liste.</p>' +
    '<div class="nudge-actions"><button type="button" class="btn primary" data-action="gram-review" data-sec="' + sec + '">Revoir maintenant</button></div></div></div>';
}
function nextDue(all){
  const now = Date.now(); const list = !all && state.scope === 'avance' ? state.avance : allWords(), pick = w => all || inScope(w);
  let min = Infinity;
  for (const w of list){ if (!pick(w)) continue;
    for (const d of activeDirs()){ const s = cardState(w, d); if (s && s.due > now) min = Math.min(min, s.due); } }
  if (min === Infinity) return null;
  const day = startOfDay(min); let count = 0;
  for (const w of list){ if (!pick(w)) continue;
    for (const d of activeDirs()){ const s = cardState(w, d); if (s && s.due > now && startOfDay(s.due) === day) count++; } }
  return { day, count };
}
function forecast(n){
  const now = Date.now(); const today = startOfDay(now); const out = [];
  for (let i = 0; i < n; i++) out.push({ day: addDays(today, i), count: 0 });
  for (const w of allWords()) for (const d of activeDirs()){
    const s = cardState(w, d); if (!s) continue;
    if (isDue(s, now)){ out[0].count++; continue; }
    const k = daysBetween(now, s.due);
    if (k >= 0 && k < n) out[k].count++;
  }
  const T = todayQueue('all'); out[0].count += T.fresh;
  for (let i = 1, left = T.waiting; i < n && left > 0; i++){ const m = Math.min(left, newLimit()); out[i].count += m * activeDirs().length; left -= m; }
  return out;
}
function wordLevel(w){
  const ss = activeDirs().map(d => cardState(w, d));
  if (ss.every(s => !s)) return 'new';
  const minIvl = Math.min(...ss.map(s => s ? (s.ivl || 0) : 0));
  if (minIvl >= 21) return 'mastered';
  if (minIvl >= 7) return 'known';
  return 'learning';
}
function rowStatus(w){
  const now = Date.now();
  const ss = activeDirs().map(d => cardState(w, d));
  if (ss.every(s => !s)) return 'Nouveau';
  if (ss.some(s => isDue(s, now))) return 'À réviser aujourd’hui';
  const min = Math.min(...ss.map(s => s.due));
  return 'Prochaine révision ' + (daysBetween(now, min) === 1 ? 'demain' : 'le ' + fmtShort(min));
}
function trackText(s){
  if (!s) return 'pas encore révisé';
  if (isDue(s, Date.now())) return 'aujourd’hui';
  return fmtDay(s.due);
}

/* ---------- history ---------- */
/* Active time of a session: time between two interactions, capped at 90 s so a forgotten app does not count. */
function trackTime(s){
  if (!s) return;
  const now = Date.now();
  if (!s.tick){ s.tick = now; s.active = 0; return; }
  s.active += Math.min(Math.max(0, now - s.tick), 90000);
  s.tick = now;
}
function saveSessionRecord(s){
  if (!s) return;
  let rec = null;
  trackTime(s);
  const base = { at: s.startedAt, day: dayKey(s.startedAt), secs: Math.round((s.active || 0) / 1000) };
  if (s.kind === 'srs' && s.answers) rec = Object.assign({ type: 'review', answers: s.answers, fails: s.again, cards: s.done }, s.perso ? { perso: s.perso } : {}, base);
  else if (s.kind === 'browse' && s.seen.size) rec = Object.assign({ type: 'browse', seen: s.seen.size }, base);
  else if (s.kind === 'exam' && s.finished && s.queue.length) rec = Object.assign({
    type: 'exam', format: s.format, total: s.queue.length, correct: s.correct,
    mistakes: s.mistakes.map(m => ({ id: m.id, dir: m.dir }))
  }, s.queue.every(q => (x => x.perso || x.avance)(wordById(q.id) || {})) ? { perso: s.correct } : {}, base);
  else if (s.kind === 'grammar' && s.finished && s.queue.length) rec = Object.assign({ type: 'grammar', lesson: s.lesson, total: s.queue.length, correct: s.correct }, avLesson(s.lesson) ? { perso: s.correct } : {},
    s.byLesson && Object.keys(s.byLesson).length ? { byLesson: s.byLesson } : {}, s.timed ? { timed: s.timed } : {}, base);
  else if (s.kind === 'translation' && s.marks.length){ const c = trCounts(s); rec = Object.assign({ type: 'translation', src: s.src, total: s.marks.length, correct: c.ok, close: c.close }, base); }
  else if (s.kind === 'blank' && s.finished && s.items.length) rec = Object.assign({ type: 'blank', week: s.week, total: s.items.length, correct: Object.keys(s.checked).length }, base);
  if (!rec) return;
  const key = JSON.stringify(rec);
  if (key === s.lastSaved) return;
  s.lastSaved = key;
  Store.putHistory(s.histId, rec);
}
document.addEventListener('visibilitychange', () => {
  if (!state.session) return;
  if (document.visibilityState === 'hidden') saveSessionRecord(state.session);
  else state.session.tick = Date.now();
});

/* ---------- audio ---------- */
const TTS = {
  supported: typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined',
  voice: null, voices: [], useLink: false, pref: lsGet(LS + 'voice') || ''
};
function voiceRank(v){ return (/natural|online|neural|premium|enhanced/i.test(v.name) ? 0 : 1) + (/^ar[-_]SA/i.test(v.lang) ? 0 : 0.5); }
function pickVoice(){
  try {
    const vs = window.speechSynthesis.getVoices() || [];
    TTS.voices = vs.filter(v => /^ar([-_]|$)/i.test(v.lang)).sort((a, b) => voiceRank(a) - voiceRank(b));
    TTS.voice = TTS.voices.find(v => v.voiceURI === TTS.pref) || TTS.voices[0] || null;
    return vs.length;
  } catch(e){ TTS.voice = null; TTS.voices = []; return 0; }
}
if (TTS.supported){
  pickVoice();
  try { window.speechSynthesis.addEventListener('voiceschanged', () => { pickVoice(); if (state.settings && !state.session) renderSettings(); }); } catch(e){}
}
function gtUrl(text){ return 'https://translate.google.com/?sl=ar&tl=fr&op=translate&text=' + encodeURIComponent(text); }
function speakerHtml(w){
  if (!w.audio && !isClassWord(w.id)) return '';   /* mot du lexique sans son sûr : muet plutôt que faux */
  if (!w.audio && TTS.useLink){
    return '<a class="icon-btn" href="' + esc(gtUrl(w.ar)) + '" target="_blank" rel="noopener" aria-label="Écouter sur Google Traduction">' + ICON.speaker + '</a>';
  }
  return '<button type="button" class="icon-btn" data-action="speak" data-id="' + esc(w.id) + '" aria-label="Écouter la prononciation">' + ICON.speaker + '</button>';
}
function audioFail(text, reason){
  $('#audioMsg').textContent = (reason === 'novoice'
    ? 'Ce mot n’a pas encore de prononciation intégrée, et aucune voix arabe n’est installée sur cet appareil.'
    : 'Ce mot n’a pas encore de prononciation intégrée, et cet appareil ne permet pas d’utiliser sa voix arabe.') +
    ' Tu peux l’écouter sur Google Traduction.';
  $('#audioLink').href = gtUrl(text);
  $('#audioHelp').hidden = false;
  TTS.useLink = true;
}
/* Audio files are fetched ahead of time and played from memory: this keeps
   playback instant, works offline and avoids range-request issues on Safari. */
const audioBlobs = new Map();
function prefetchAudio(w){
  if (!w || !w.audio || audioBlobs.has(w.audio)) return;
  audioBlobs.set(w.audio, null);
  fetch(w.audio).then(r => r.ok ? r.blob() : Promise.reject(new Error('HTTP ' + r.status)))
    .then(b => { audioBlobs.set(w.audio, URL.createObjectURL(b)); })
    .catch(() => { audioBlobs.delete(w.audio); });
}
function prefetchQueue(list, from){
  for (let i = from; i < Math.min(list.length, from + 3); i++){ const w = wordById(list[i].id); if (w) prefetchAudio(w); }
}
let currentAudio = null;
function playWord(w, btn){
  if (w.audio){
    const fallback = () => { if (btn) btn.classList.remove('playing'); speakTts(w.ar, btn); };
    try {
      if (currentAudio){ currentAudio.pause(); currentAudio = null; }
      if (TTS.supported){ try { window.speechSynthesis.cancel(); } catch(e){} }
      const a = new Audio(audioBlobs.get(w.audio) || w.audio);
      currentAudio = a;
      if (btn) btn.classList.add('playing');
      a.onended = () => { if (btn) btn.classList.remove('playing'); };
      a.onerror = fallback;
      const pr = a.play();
      if (pr && typeof pr.catch === 'function') pr.catch(err => { if (!err || err.name !== 'AbortError') fallback(); });
    } catch(e){ fallback(); }
    return;
  }
  speakTts(w.ar, btn);
}
function speakTts(text, btn, force){
  if (!TTS.supported || (TTS.useLink && !force)){ audioFail(text, TTS.supported ? null : 'nosupport'); return; }
  const synth = window.speechSynthesis;
  const count = pickVoice();
  if (!TTS.voice && count){ audioFail(text, 'novoice'); return; }
  let started = false;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = TTS.voice ? TTS.voice.lang : 'ar-SA';
  if (TTS.voice) u.voice = TTS.voice;
  u.rate = 0.8;
  u.onstart = () => { started = true; if (btn) btn.classList.add('playing'); };
  u.onend = () => { if (btn) btn.classList.remove('playing'); };
  u.onerror = (ev) => {
    if (btn) btn.classList.remove('playing');
    const code = ev && ev.error;
    if (!started && code !== 'interrupted' && code !== 'canceled') audioFail(text);
  };
  try {
    if (synth.speaking || synth.pending) synth.cancel();
    if (synth.paused) synth.resume();
    synth.speak(u);
  } catch(e){ audioFail(text); return; }
  setTimeout(() => { if (!started && !synth.speaking) audioFail(text); }, 2500);
}
function deviceVoiceStatus(){
  if (!TTS.supported) return 'Non disponible';
  if (TTS.voice) return TTS.voice.name;
  return 'Aucune voix arabe trouvée';
}
/* ---------- offline use ----------
   The service worker keeps the app, the vocabulary and the lessons. Here we also fetch every audio file
   (words, lessons, conjugator, sentences) and the fonts, so that everything works on a plane.
   Progress is always written on the device first; Firestore keeps the pending writes (persistent cache)
   and sends them when the connection comes back, and the next start merges both sides anyway. */
const FONT_FILES = ['amiri-arabic-400-normal', 'bricolage-grotesque-latin-opsz-normal', 'figtree-latin-wght-normal', 'figtree-latin-ext-wght-normal',
  'noto-naskh-arabic-arabic-400-normal', 'scheherazade-new-arabic-400-normal'].map(f => 'fonts/' + f + '.woff2').concat('fonts/uthmanic-hafs-v3.ttf');
const Offline = { total: 0, cached: 0, busy: false, checked: false, failed: 0 };
function offlineFiles(){
  const set = new Set();
  const walk = x => {
    if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === 'object') for (const v of Object.values(x)){ if (typeof v === 'string' && /^audio\/[\w.-]+\.mp4$/.test(v)) set.add(v); else walk(v); }
  };
  allWords().concat(state.lexique).forEach(w => { if (w.audio) set.add(w.audio); if (w.presAudio) set.add(w.presAudio); if (w.pluralAudio) set.add(w.pluralAudio); });
  walk(state.grammar);
  return [...set].filter(x => !x.startsWith('blob:')).concat(FONT_FILES, Object.values(PHOTOS), lecFiles(), AV.key ? [AV_FILE] : [], corFiles());
}
function offlineSupported(){ return 'serviceWorker' in navigator && typeof caches !== 'undefined'; }
async function isCached(path){ try { return !!(await caches.match(new URL(path, location.href).href)); } catch(e){ return false; } }
async function offlineCheck(){
  if (!offlineSupported()) return;
  const files = offlineFiles();
  let n = 0;
  for (const f of files) if (await isCached(f)) n++;
  Offline.total = files.length; Offline.cached = n; Offline.checked = true;
  refreshOfflineUi();
}
/* Fetch what is missing (through the service worker, which stores it). manual = asked from the settings. */
async function offlineDownload(manual){
  if (!offlineSupported() || Offline.busy) return;
  if (!navigator.onLine){ if (manual) toast('Pas de connexion pour le moment.'); await offlineCheck(); return; }
  const conn = navigator.connection;
  if (!manual && conn && conn.saveData) return;
  if (!navigator.serviceWorker.controller){ try { await navigator.serviceWorker.ready; } catch(e){} }
  Offline.busy = true; Offline.failed = 0; refreshOfflineUi();
  for (let pass = 0; pass < 3; pass++){
    const files = offlineFiles(); const missing = [];
    for (const f of files) if (!(await isCached(f))) missing.push(f);
    Offline.total = files.length; Offline.cached = files.length - missing.length; Offline.checked = true; refreshOfflineUi();
    if (!missing.length || !navigator.onLine) break;
    let i = 0; Offline.failed = 0;
    const worker = async () => {
      while (i < missing.length){
        const f = missing[i++];
        try { const r = await (/^https:/.test(f) ? corKeep(f) : fetch(f)); if (r.ok){ await r.blob(); Offline.cached++; } else Offline.failed++; }
        catch(e){ Offline.failed++; }
        refreshOfflineUi();
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    /* A service worker update wipes the old caches: check again and fetch what disappeared. */
    await new Promise(r => setTimeout(r, 400));
  }
  Offline.busy = false;
  await offlineCheck();
  if (manual) toast(Offline.cached >= Offline.total ? 'Tout est prêt pour réviser sans connexion.' : 'Certains fichiers n’ont pas pu être téléchargés. Réessaie avec une meilleure connexion.');
}
function warmAudioCache(){ setTimeout(() => offlineDownload(false), 3000); }
function offlineHtml(){
  if (!offlineSupported()) return '<span class="label">Sans connexion</span><p class="hint">Ce navigateur ne permet pas d’utiliser l’app hors connexion. Installe-la sur l’écran d’accueil depuis Chrome ou Safari.</p>';
  const ready = Offline.checked && Offline.cached >= Offline.total && Offline.total > 0;
  const pct = Offline.total ? Math.round(Offline.cached / Offline.total * 100) : 0;
  const status = !Offline.checked ? 'Vérification…'
    : ready ? 'Prêt : tout est sur ce téléphone.'
    : Offline.busy ? 'Téléchargement : ' + Offline.cached + ' sur ' + Offline.total + ' fichiers…'
    : 'Pas encore prêt : ' + Offline.cached + ' sur ' + Offline.total + ' fichiers.';
  return '<span class="label">Sans connexion (avion, métro)</span>' +
    '<div class="offline-status' + (ready ? ' ready' : '') + '"><span class="dv-bar" aria-hidden="true"><span data-w="' + pct + '"></span></span><b>' + esc(status) + '</b></div>' +
    (ready || Offline.busy ? '' : '<button type="button" class="btn ' + (navigator.onLine ? 'primary' : 'ghost') + ' big" data-action="offline-dl"' + (navigator.onLine ? '' : ' disabled') + '>Tout télécharger maintenant</button>') +
    '<p class="hint">Sans réseau, tu peux réviser, passer un examen, faire la grammaire, la conjugaison, la traduction et la feuille blanche, avec la prononciation. ' +
      (Cloud.user ? 'Ta progression est enregistrée sur ce téléphone, puis envoyée automatiquement à ton compte dès que la connexion revient.' : 'Ta progression est enregistrée sur ce téléphone.') +
      ' L’alphabet, la dictée, le classement et « Demander une explication » ont besoin d’internet.</p>';
}
function refreshOfflineUi(){
  const box = $('#offlineBox'); if (box){ box.innerHTML = offlineHtml(); applyDyn(box); }
}
function refreshOnlineUi(){
  const pill = $('#offlinePill'); if (pill) pill.hidden = navigator.onLine;
}
window.addEventListener('offline', () => { refreshOnlineUi(); refreshOfflineUi(); softRefresh(); });
window.addEventListener('online', () => {
  refreshOnlineUi(); refreshOfflineUi(); softRefresh();
  const api = Cloud.api();
  if (api && Cloud.user && api.waitSync){
    api.waitSync().then(() => toast('Connexion retrouvée : ta progression est synchronisée.')).catch(() => {});
  }
  offlineDownload(false);
});
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('controllerchange', () => { if (state.loaded) setTimeout(() => offlineDownload(false), 1500); });

/* ---------- install prompt ---------- */
let installEvent = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); installEvent = e;
  if (state.welcome){ render(); return; }
  if (state.loaded && !state.session && state.tab === 'review' && !state.setup && !state.settings && !state.detailId) renderReview();
});
window.addEventListener('appinstalled', () => { installEvent = null; state.installDismissed = true; lsSet(LS + 'install-dismissed', '1'); });
function installHint(){
  if (isStandalone() || state.installDismissed || !isTouch()) return '';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const text = installEvent
    ? 'Installe l’app sur ton téléphone pour l’ouvrir en un geste, même hors connexion.'
    : ios
      ? 'Installe l’app : dans Safari, touche le bouton Partager puis « Sur l’écran d’accueil ». Ouvre-la ensuite toujours depuis son icône, c’est là que ta progression est gardée.'
      : 'Installe l’app : dans le menu du navigateur, choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».';
  return '<div class="install"><p>' + text + '</p><div class="row-actions">' +
    (installEvent ? '<button type="button" class="btn primary" data-action="install">Installer</button>' : '') +
    '<button type="button" class="btn text" data-action="dismiss-install">Plus tard</button></div></div>';
}

/* ---------- first opening: install, account, first ten cards ----------
   Shown once, to someone with no progress at all on this device. On iPhone the installed app does not share its
   data with Safari: installing comes first, and the app opened from its icon starts at the account step. */
const K_WELCOME = LS + 'welcome';
function isNewcomer(){ return lsGet(K_WELCOME) !== '1' && !lsGet(K_UID) && !Object.keys(Store.progress).length && !Store.history.length && state.words.length > 0; }
function welcomeSteps(){
  return [!isStandalone() && isTouch() ? 'install' : '', Cloud.status === 'disabled' || Cloud.status === 'unavailable' ? '' : 'account', 'cards'].filter(Boolean);
}
function welcomeNext(){
  const steps = welcomeSteps(), i = steps.indexOf(state.welcome);
  state.welcome = steps[i + 1] || 'cards'; render(); scrollTop();
}
function endWelcome(){ state.welcome = null; lsSet(K_WELCOME, '1'); lsSet(K_ANNOUNCE, ANNOUNCE.id); }
function renderWelcome(){
  const steps = welcomeSteps(); if (!steps.includes(state.welcome)) state.welcome = steps[0];
  const at = steps.indexOf(state.welcome), first = at === 0;
  let title, body, actions;
  if (state.welcome === 'install'){
    title = 'Installe l’app sur ton téléphone';
    const li = isIOS()
      ? ['Touche le bouton <b>Partager</b> ' + ICON.share + ' de Safari. Si tu ne le vois pas, touche d’abord les trois points.', 'Fais défiler, puis choisis <b>Sur l’écran d’accueil</b>.', 'Ouvre ensuite l’app depuis son icône : c’est là que ta progression est gardée.']
      : installEvent ? [] : ['Ouvre le menu de ton navigateur (les trois points).', 'Choisis <b>Installer l’application</b> ou <b>Ajouter à l’écran d’accueil</b>.', 'Ouvre ensuite l’app depuis son icône.'];
    body = '<p class="lead">Elle s’ouvre alors en un geste, même sans réseau.</p>' + (li.length ? '<ol class="wl-steps">' + li.map(x => '<li><span>' + x + '</span></li>').join('') + '</ol>' : '');
    actions = (installEvent ? '<button type="button" class="btn primary big" data-action="install">Installer</button>' : '') +
      '<button type="button" class="btn ' + (installEvent ? 'text' : 'ghost') + ' big" data-action="welcome-next">Continuer sans installer</button>';
  } else if (state.welcome === 'account'){
    title = 'Garde ta progression';
    body = Cloud.user ? '<p class="lead">Tu es connecté. Tes révisions te suivent sur tous tes appareils.</p>'
      : '<div class="field" id="accountBox">' + accountHtml() + '</div>';
    actions = Cloud.user ? '<button type="button" class="btn primary big" data-action="welcome-next">Continuer</button>'
      : '<button type="button" class="btn text big" data-action="welcome-next">Plus tard, je commence sans compte</button>';
  } else {
    const last = latestWeek();
    title = 'Tes dix premières cartes';
    body = '<p class="lead">Lis le mot, cherche la réponse dans ta tête, puis retourne la carte. Tu notes si c’était facile, et l’app choisit quand te la redemander.</p>' +
      '<div class="sheet today wl-card"><p class="hero-words ar" lang="ar" dir="rtl">' + sortWords(state.words.filter(w => weekOf(w) === last && !w.ar.includes(' '))).slice(0, 4).map(w => '<span>' + esc(w.ar) + '</span>').join('') + '</p></div>';
    actions = '<button type="button" class="btn primary big" data-action="welcome-start" data-week="' + last + '">Suivre la classe (semaine ' + last + ')</button>' +
      '<button type="button" class="btn ghost big" data-action="welcome-start" data-week="' + weeks()[0] + '">Commencer au début (semaine ' + weeks()[0] + ')</button>' +
      '<button type="button" class="btn text big" data-action="welcome-end">Voir l’app d’abord</button>';
  }
  setView('<section class="welcome">' +
    '<p class="wl-dots" role="img" aria-label="Étape ' + (at + 1) + ' sur ' + steps.length + '">' + steps.map((x, i) => '<span' + (i <= at ? ' class="on"' : '') + '></span>').join('') + '</p>' +
    (first ? '<p class="ar wl-ar" lang="ar" dir="rtl">أَهْلًا وَسَهْلًا</p><p class="wl-intro">L’app de révision de la classe : vocabulaire, leçons, lecture et devoirs de la semaine.</p>' : '') +
    '<h1 class="h1">' + title + '</h1>' + body +
    '<div class="wl-actions">' + actions + '</div></section>');
}
function welcomeStart(week){
  const words = sortWords(state.words.filter(w => weekOf(w) === Number(week))), q = [];
  for (const w of words) for (const d of activeDirs()) if (q.length < 10 && !cardState(w, d)) q.push({ id: w.id, dir: d });
  endWelcome(); state.tab = 'review';
  if (q.length) startSrs(q); else render();
}

/* ---------- rendering ---------- */
const view = $('#view');
function applyDyn(root){
  root.querySelectorAll('[data-w]').forEach(el => { el.style.width = el.dataset.w + '%'; });
  root.querySelectorAll('[data-h]').forEach(el => { el.style.height = el.dataset.h + '%'; });
  root.querySelectorAll('[data-pos]').forEach(el => { el.style.objectPosition = el.dataset.pos; });
  root.querySelectorAll('[data-font]').forEach(el => { el.style.fontFamily = el.dataset.font + ', serif'; });
}
function setView(html){ view.innerHTML = html; applyDyn(view); }
function notes(){
  return (state.banner ? '<p class="note">' + esc(state.banner) + '</p>' : '') +
    (navigator.onLine ? '' : '<p class="note offline-note">Hors connexion : tout ce que tu fais est enregistré sur ce téléphone' + (Cloud.user ? ' et sera envoyé à ton compte dès que la connexion reviendra' : '') + '.</p>');
}
function seg(name, current, options, labelId){
  return '<div class="seg seg-' + options.length + '" role="radiogroup" aria-labelledby="' + labelId + '">' +
    options.map(([v, l]) => '<button type="button" role="radio" aria-checked="' + (String(current) === String(v)) + '" data-action="opt" data-name="' + name + '" data-value="' + v + '">' + l + '</button>').join('') +
    '</div>';
}
function sessionTop(right, pct){
  return '<div class="session-top"><button type="button" class="quit" data-action="quit" aria-label="Terminer la séance"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' + (pct == null ? '' : progressBar(pct)) + '<span class="count">' + right + '</span></div>';
}
function progressBar(pct){ return '<div class="progress" aria-hidden="true"><span data-w="' + Math.max(0, Math.min(100, Math.round(pct))) + '"></span></div>'; }
function emptyVocab(){
  return '<p class="lead">Le vocabulaire n’est pas encore disponible. Reviens un peu plus tard.</p>';
}

function render(){
  if (MOT.d && motPage() !== MOT.page) motFermer();
  document.body.classList.toggle('in-session', !!state.session);
  if (LEC.on && !lecNow()) lecStop();
  if (REC.w && !recNow()) recClose();
  if (ARL.cache && ARL.de !== state.lessonId) arlRegler(0);
  if (COR.on && !corNow()) corStop();
  if (ARL.box && (state.lessonId !== ARL.lesson || state.session || state.settings || state.setup || state.detailId || state.tab !== 'grammar')) arlStop();
  document.body.classList.toggle('in-welcome', !!state.welcome && !state.session);
  document.body.classList.toggle('on-photo', state.loaded && state.words.length > 0 && state.tab === 'review' && !state.session && !state.welcome && !state.settings && !state.setup && !state.detailId && !state.lessonId);
  if (state.tab !== 'reader' || !READERS[state.practice] || state.session || state.settings || state.setup || state.detailId || state.lessonId) hideReader();
  document.querySelectorAll('.tabs button').forEach(b => {
    if (b.dataset.tab === state.tab && !state.settings) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (!state.loaded){ setView('<p class="loading">Chargement du vocabulaire…</p>'); return; }
  if (state.session) return renderSession();
  if (state.welcome) return renderWelcome();
  if (state.settings) return renderSettings();
  if (state.setup) return renderSetup();
  if (state.detailId) return renderDetail();
  if (state.lessonId) return renderLesson();
  if (state.conjVerb && state.tab === 'grammar') return renderConjVerb();
  if (state.tab === 'review') renderReview();
  else if (state.tab === 'list') renderListShell();
  else if (state.tab === 'grammar') renderGrammar();
  else if (state.tab === 'reader') renderPractice();
  else renderStats();
}
/* Pratique : the Ataallam alphabet site and the dictation site, each kept alive in its own frame between tab switches. */
const READERS = {
  lettres: { url: 'https://lettres.elatarbiyah.fr/', frame: 'readerFrame' },
  dictee: { url: 'https://dictee-elatarbiyah.fr/', frame: 'dictFrame' }
};
const K_READER = LS + 'reader';
let readerWhich = READERS[lsGet(K_READER)] ? lsGet(K_READER) : 'lettres';
function placeReader(){
  const top = document.querySelector('.top');
  if (top) document.documentElement.style.setProperty('--reader-top', Math.round(top.getBoundingClientRect().bottom) + 'px');
}
function renderReader(){
  setView('<section class="reader-space" aria-hidden="true"></section>');
  const pane = $('#readerPane');
  placeReader();
  pane.hidden = false;
  $('#readerOffline').hidden = navigator.onLine;
  for (const [key, r] of Object.entries(READERS)){
    const frame = document.getElementById(r.frame); if (!frame) continue;
    const on = key === readerWhich;
    frame.hidden = !on;
    if (on && !frame.getAttribute('src') && navigator.onLine) frame.setAttribute('src', r.url);
  }
  pane.querySelectorAll('[data-action="reader"]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.value === readerWhich)));
  const open = $('#readerOpen'); if (open) open.href = READERS[readerWhich].url;
}
function setReader(which){
  if (!READERS[which]) return;
  readerWhich = which; state.practice = which; lsSet(K_READER, which);
  if (state.tab === 'reader') renderReader();
}
function hideReader(){ const pane = $('#readerPane'); if (pane) pane.hidden = true; }
window.addEventListener('resize', placeReader);
window.addEventListener('online', () => { if (state.tab === 'reader' && READERS[state.practice] && !state.session && !state.settings) renderReader(); });

/* Review home */
function renderReview(){
  if (!state.words.length){ setView('<section class="stack"><h1 class="h1">Aujourd’hui</h1>' + notes() + emptyVocab() + '</section>'); return; }
  const ws = weeks();
  if (state.scope !== 'all' && !(state.scope === 'avance' ? state.avance.length : state.scope === 'perso' ? state.perso.length : ws.includes(Number(state.scope)))) state.scope = 'all';
  const T = todayQueue(), nd = nextDue(), streak = streakDays(), G = Math.min(gramDue().length, GRAM_MAX);
  const mins = Math.max(1, Math.round((T.due * 12 + G * 15) / 60));
  const parts = ['environ ' + mins + '\u00a0min', T.fresh && T.fresh < T.due ? 'dont ' + plural(T.fresh, 'nouvelle', 'nouvelles') : '', T.perso && state.scope === 'all' ? 'dont ' + T.perso + ' de ta liste perso' : '', G && T.due ? 'puis ' + plural(G, 'question', 'questions') + ' de grammaire' : ''].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase());
  const today = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, c => c.toUpperCase());
  const hj = hijri(Date.now());
  const narrow = state.scope !== 'all' || state.dir !== 'both', night = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const big = (n, a, b, sub) => '<p class="today-n"><b class="big-n">' + n + ' <span>' + a + ' <br>' + b + '</span></b><span class="today-sub">' + sub + '</span></p>';
  const pick = '<button type="button" class="btn glass" data-action="tune" aria-expanded="' + !!state.tuneOpen + '" aria-controls="tune">Choisir</button>';
  setView('<section class="home"><h1 class="sr">Aujourd’hui</h1>' +
    '<div class="today">' + (night ? photo('dune', '20% 0%') : photo('cour', '50% 40%')) + '<div class="today-in">' +
      '<p class="today-date"><span>' + today + '</span>' + (streak > 1 ? '<span>' + streak + ' jours d’affilée</span>' : '') + '</p>' +
      (hj ? '<p class="today-hijri"><span>' + hj.fr + '</span><bdi lang="ar" dir="rtl">' + hj.ar + '</bdi></p>' : '') +
      (T.due
        ? big(T.due, T.due > 1 ? 'cartes' : 'carte', 'à revoir', parts) +
          '<div class="today-act"><button type="button" class="btn white" data-action="start-srs">' + ICON.play + 'Commencer</button>' + pick + '</div>'
        : G ? big(G, G > 1 ? 'questions' : 'question', 'à revoir', 'Le vocabulaire est à jour. Il reste tes erreurs de grammaire des jours passés, environ ' + mins + '\u00a0min.') +
          '<div class="today-act"><button type="button" class="btn white" data-action="gram-review">' + ICON.play + 'Commencer</button>' + pick + '</div>'
        : '<p class="end-ar" lang="ar" dir="rtl">أَحْسَنْتَ</p><p class="today-n"><b class="big-t">Tout est à jour</b><span class="today-sub">' + (nd ? 'Prochaine révision ' + esc(fmtDay(nd.day)) + ', ' + plural(nd.count, 'carte', 'cartes') + '.' : 'Rien à revoir aujourd’hui.') + '</span></p>' +
          '<div class="today-act">' + (T.waiting ? '<button type="button" class="btn white" data-action="more-new">Apprendre 10 mots de plus</button>' : '') + pick + '</div>') +
    '</div></div>' +
    '<div class="home-sheet stack">' + notes() +
    (narrow || state.tuneOpen ? '<details class="tune" id="tune"' + (state.tuneOpen ? ' open' : '') + '><summary><span>' + scopeTitle() + ', ' + (state.dir === 'both' ? 'les deux sens' : DIR_LABEL[state.dir]) + (T.waiting ? ', ' + plural(T.waiting, 'mot nouveau en attente', 'mots nouveaux en attente') : '') + '</span><b>' + (state.tuneOpen ? 'Fermer' : 'Changer') + '</b></summary>' +
      '<label class="field"><span class="label">Mots à réviser</span><select id="scopeSel">' +
        '<option value="all"' + (state.scope === 'all' ? ' selected' : '') + '>Toutes les semaines</option>' +
        (state.perso.length ? '<option value="perso"' + (state.scope === 'perso' ? ' selected' : '') + '>Ma liste personnelle (' + state.perso.length + ')</option>' : '') +
        (state.avance.length ? '<option value="avance"' + (state.scope === 'avance' ? ' selected' : '') + '>En avance (' + state.avance.length + ')</option>' : '') +
        ws.slice().reverse().map(n => '<option value="' + n + '"' + (String(state.scope) === String(n) ? ' selected' : '') + '>Semaine ' + n + '</option>').join('') + '</select></label>' +
      '<div class="field"><span class="label" id="dirLabel">Sens des cartes</span>' + seg('dir', state.dir, [['arfr', 'Arabe → FR'], ['frar', 'FR → Arabe'], ['both', 'Les deux']], 'dirLabel') + '</div>' +
      '<div class="field"><span class="label" id="newLabel">Mots nouveaux par jour</span>' + seg('newlimit', lsGet(K_NEWLIMIT) || '10', [['5', '5'], ['10', '10'], ['20', '20'], ['all', 'Tous']], 'newLabel') + '</div>' +
    '</details>' : '') +
    devoirsHtml() + avHtml() + blankNudge() +
    '<div class="modes">' +
      '<button type="button" class="mode" data-action="setup" data-mode="exam"><span class="mode-text"><b>Examen</b><span>Un test noté, en QCM ou en réponse écrite.</span></span>' + ICON.chevron + '</button>' +
      '<button type="button" class="mode" data-action="setup" data-mode="browse"><span class="mode-text"><b>Défilement</b><span>Tous les mots à la suite, sans évaluation.</span></span>' + ICON.chevron + '</button>' +
    '</div>' + (installHint() || accountHint()) +
    '</div></section>');
  const tune = $('#tune'); if (tune) tune.addEventListener('toggle', () => { if (tune.open !== !!state.tuneOpen){ state.tuneOpen = tune.open; renderReview(); } });
}
function streakDays(){
  const act = {}; state.history.forEach(h => { if (h.at) act[dayKey(h.at)] = 1; });
  const d = new Date(startOfDay(Date.now())); let n = 0;
  if (!act[dayKey(d.getTime())]) d.setDate(d.getDate() - 1);
  while (act[dayKey(d.getTime())]){ n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* Setup screens */
function renderSetup(){
  const n = scopeWords().length;
  if (!n){ state.setup = null; renderReview(); return; }
  if (state.setup === 'browse'){
    const o = state.browseOpts;
    setView('<section class="stack">' +
      '<button type="button" class="btn text" data-action="setup-back">Retour</button>' +
      '<h1 class="h1">Défilement</h1>' +
      '<p class="lead">' + plural(n, 'mot', 'mots') + ', ' + esc(scopeLabel()) + ', ' + esc(dirLabel()) + '.</p>' +
      '<div class="field"><span class="label" id="orderLabel">Ordre</span>' + seg('order', o.order, [['order', 'Dans l’ordre'], ['shuffle', 'Mélangé']], 'orderLabel') + '</div>' +
      '<div class="field"><span class="label" id="facesLabel">Affichage</span>' + seg('faces', o.faces, [['one', 'Une face à la fois'], ['both', 'Les deux faces']], 'facesLabel') + '</div>' +
      '<button type="button" class="btn primary big" data-action="start-browse">Commencer</button>' +
      '<p class="hint">Touche la carte pour la retourner, puis passe à la suivante. Tu peux aussi glisser vers la gauche ou la droite.</p>' +
      '</section>');
    return;
  }
  const o = state.examOpts;
  const cards = n * activeDirs().length;
  const counts = [10, 20].filter(c => c < cards).map(c => [String(c), String(c)]);
  counts.push(['all', 'Toutes (' + cards + ')']);
  const current = (o.count === 'all' || Number(o.count) >= cards) ? 'all' : String(o.count);
  setView('<section class="stack">' +
    '<button type="button" class="btn text" data-action="setup-back">Retour</button>' +
    '<h1 class="h1">Examen</h1>' +
    '<p class="lead">' + plural(cards, 'question', 'questions') + ', ' + esc(scopeLabel()) + ', ' + esc(dirLabel()) + '.</p>' +
    '<div class="field"><span class="label" id="formatLabel">Format</span>' + seg('format', o.format, [['qcm', 'QCM'], ['written', 'Réponse écrite']], 'formatLabel') + '</div>' +
    (counts.length > 1 ? '<div class="field"><span class="label" id="countLabel">Nombre de questions</span>' + seg('count', current, counts, 'countLabel') + '</div>' : '') +
    '<button type="button" class="btn primary big" data-action="start-exam">Commencer l’examen</button>' +
    '<p class="hint">' + (o.format === 'qcm' ? 'Choisis la bonne réponse parmi quatre propositions.' : 'Écris la réponse. Les voyelles et les accents ne comptent pas.') + ' Un mot raté repart à zéro et revient dans la révision du jour.</p>' +
    '</section>');
}

/* Spaced repetition session */
function spreadPairs(q){
  for (let i = 1; i < q.length; i++){
    if (q[i].id === q[i - 1].id){
      for (let j = i + 1; j < q.length; j++){ if (q[j].id !== q[i - 1].id){ [q[i], q[j]] = [q[j], q[i]]; break; } }
    }
  }
  return q;
}
function startSrs(list){
  const q = list || todayQueue().q;
  if (!q.length){ toast('Rien à réviser dans cette sélection.'); return; }
  spreadPairs(shuffle(q));
  state.session = { kind: 'srs', queue: q, idx: 0, revealed: false, done: 0, again: 0, answers: 0, startedAt: Date.now(), histId: newId('h') };
  render(); scrollTop();
}

function arBlock(w){
  return '<div class="ar-word"><p class="ar big" lang="ar" dir="rtl">' + esc(w.ar) + '</p>' + speakerHtml(w) + '</div>';
}
function frBig(t){ return '<p class="fr big' + (t.length > 24 ? ' xl' : t.length > 12 ? ' lg' : '') + '">' + esc(t) + '</p>'; }
function frBlock(w){ return frBig(w.fr); }
/* Two forms learned together, as in the book: singular and plural of a noun or adjective,
   past and present of a verb (كَانَ / يَكُونُ). The card shows them side by side, in big,
   and asks for the one that is hidden. */
function wordForms(w){
  /* fr : la traduction exacte de chaque forme (« il était » et « il est », « une mère » et « des mères »). */
  if (w.type === 'verbe' && w.pres) return { verb: true, labels: ['Passé', 'Présent'], ar: [w.ar, w.pres],
    fr: [w.frPast || (w.pc && w.pc['3m']) || '', w.frPres || (w.pr && w.pr['3m']) || ''] };
  if (w.plural) return { verb: false, labels: ['Singulier', 'Pluriel'], ar: [w.ar, w.plural], fr: [w.fr, w.frPlural || ''] };
  return null;
}
/* Sens général en haut de la carte : « être » plutôt que « être (il était) », chaque case ayant sa traduction. */
function frMain(w, F){ return F && F.verb && F.fr[0] ? w.fr.replace(/\s*\([^)]*\)\s*$/, '') : w.fr; }
/* One recording says both forms (كَانَ، يَكُونُ): its button only appears once both are shown. */
function audioBoth(w){ return !!(w.audio && w.pres && w.say && w.say.includes(w.pres)); }
/* Un mot long est écrit plus petit : jamais coupé en deux dans sa case. */
function formLong(ar){ const n = ar.replace(/[\u064B-\u0652\u0670]/g, '').length; return n > 5 ? ' l6' : n > 4 ? ' l5' : ''; }
function formsGrid(w, F, vis, frVis){
  frVis = frVis || vis;
  const both = audioBoth(w);
  const cells = F.ar.map((ar, i) => {
    let spk = '';
    if (vis[i] && !both){
      if (i === 0) spk = speakerHtml(w);
      else {
        const src = F.verb ? (w.presAudio || conjAudio(w, 'p3m')) : w.pluralAudio;
        if (src) spk = '<button type="button" class="icon-btn" data-action="lplay" data-src="' + esc(src) + '" aria-label="Écouter ' + (F.verb ? 'le présent' : 'le pluriel') + '">' + ICON.speaker + '</button>';
      }
    }
    const fr = frVis[i] && F.fr[i] ? '<span class="form-fr" dir="ltr">' + esc(F.fr[i]) + '</span>' : '';
    return '<div class="form-cell' + (vis[i] ? '' : ' ask') + '"><div class="form-l"><span class="form-k">' + F.labels[i] + '</span>' + fr + spk + '</div>' +
      (vis[i] ? '<p class="ar form-ar' + formLong(ar) + '" lang="ar" dir="rtl">' + esc(ar) + '</p>' : '<p class="form-q"><span aria-hidden="true">?</span><span class="sr">À trouver</span></p>') + '</div>';
  }).join('');
  return '<div class="forms">' + cells + '</div>' + (both && vis.every(Boolean) ? '<div class="forms-spk">' + speakerHtml(w) + '</div>' : '');
}
/* The second form in small, under the word (word list, blank sheet). */
function form2Html(w){
  const F = wordForms(w); if (!F) return '';
  return '<small class="ar2" dir="ltr"><span class="ar2-k">' + F.labels[1].toLowerCase() + '</span> <bdi class="ar" lang="ar">' + esc(F.ar[1]) + '</bdi></small>';
}
/* Faces of a flash card. open: the answer is shown. */
function cardFaces(w, dir, open){
  const F = wordForms(w);
  if (!F) return { q: dir === 'arfr' ? 'Que veut dire ce mot ?' : 'Comment dit-on en arabe ?',
    front: dir === 'arfr' ? arBlock(w) : frBlock(w), back: (dir === 'arfr' ? frBlock(w) : arBlock(w)) + details(w) };
  const main = frBig(frMain(w, F));
  if (dir === 'arfr') return { forms: F, q: F.verb ? 'Son sens et son présent ?' : 'Son sens et son pluriel ?',
    front: formsGrid(w, F, [true, open], [open, open]), back: main + details(w, true) };
  return { forms: F, q: F.verb ? 'Passé et présent ?' : 'Singulier et pluriel ?',
    front: main + formsGrid(w, F, [open, open], [true, true]), back: details(w, true) };
}
function details(w, noPlural){
  const rows = [['Racine', w.root, 'ar'], ['Pluriel', noPlural ? '' : w.plural, 'ar'], ['Exemple', w.example, 'auto'], ['Note', w.note, 'auto']].filter(r => r[1]);
  if (!rows.length) return '';
  /* A French note that starts with an Arabic word must stay left to right (« يَدٌ est féminin… »). */
  return '<dl class="details">' + rows.map(([k, v, t]) => {
    const fr = t !== 'ar' && /[A-Za-zÀ-ÿ]/.test(v);
    return '<div><dt>' + k + '</dt><dd ' + (fr ? 'dir="ltr">' + arWrap(v) : 'class="ar" lang="ar" dir="rtl">' + esc(v)) + '</dd></div>';
  }).join('') + '</dl>';
}
function ratingButtons(w, card){
  const prev = cardState(w, card.dir);
  const opts = [['again', 'À revoir'], ['hard', 'Difficile'], ['good', 'Bien'], ['easy', 'Facile']];
  return '<div class="rate">' + opts.map(([r, l], i) => {
    const hint = intervalLabel(prev, r);
    return '<button type="button" class="rate-btn ' + r + '" data-action="rate" data-r="' + r + '" aria-keyshortcuts="' + (i + 1) + '"><b>' + l + '</b><small>' + hint + '</small></button>';
  }).join('') + '</div>';
}
function renderSession(){
  const s = state.session;
  if (!s.tick){ s.tick = Date.now(); s.active = 0; }
  if (s.kind === 'browse') return renderBrowse();
  if (s.kind === 'exam') return renderExam();
  if (s.kind === 'grammar') return renderGrammarQ();
  if (s.kind === 'translation') return renderTranslation();
  if (s.kind === 'blank') return renderBlank();
  while (s.idx < s.queue.length && !wordById(s.queue[s.idx].id)) s.queue.splice(s.idx, 1);
  if (s.idx >= s.queue.length) return renderSrsEnd();
  const card = s.queue[s.idx]; const w = wordById(card.id);
  const left = s.queue.length - s.idx;
  const f = cardFaces(w, card.dir, s.revealed);
  const hint = s.revealed && f.forms ? '<p class="hint forms-hint">' + (card.dir === 'arfr' ? (f.forms.verb ? 'Présent oublié' : 'Pluriel oublié') : 'Une des deux formes oubliée') + ' ? Choisis « Difficile » ou « À revoir ».</p>' : '';
  setView('<section class="session">' +
    sessionTop(Math.min(s.done + 1, s.done + left) + ' sur ' + (s.done + left), s.done / (s.done + left) * 100) +
    '<div class="sheet card' + (s.revealed ? ' still' : '') + (f.forms ? ' has-forms' : '') + '"' + (s.revealed ? '' : ' data-action="reveal"') + '>' +
      '<p class="sheet-meta"><span>' + weekLabel(w) + '</span><span>' + f.q + '</span></p>' +
      '<div class="face front">' + f.front + '</div>' +
      (s.revealed && (f.back || hint) ? '<div class="face back">' + f.back + hint + '</div>' : '') +
    '</div>' +
    '<div class="answer-bar">' + (s.revealed ? ratingButtons(w, card) + reportLink('report-q', 'Signaler une erreur sur ce mot') : '<button type="button" class="btn primary big" data-action="reveal">Voir la réponse</button>') + '</div>' +
    '</section>');
  prefetchQueue(s.queue, s.idx);
}
function endPhoto(k, pos, ar, inner){
  return '<section class="session end-photo">' + photo(k, pos) + '<div class="end-in"><p class="end-ar" lang="ar" dir="rtl">' + ar + '</p><div class="end-body">' + inner + '</div></div></section>';
}
function renderSrsEnd(){
  const s = state.session; const nd = nextDue(), G = gramDue().length, streak = streakDays();
  const total = s.done, bad = (s.missed || []).filter(c => wordById(c.id)), known = Math.max(0, total - bad.length);
  const facts = [[streak, streak > 1 ? 'jours d’affilée' : 'jour d’affilée'], [esc(fmtDuration((s.active || 0) / 1000)), 'de révision'], nd ? [nd.count, 'à revoir ' + esc(fmtDay(nd.day))] : null].filter(Boolean);
  const go = G ? '<button type="button" class="btn white big" data-action="gram-review">Continuer : ' + plural(Math.min(G, GRAM_MAX), 'question', 'questions') + ' de grammaire</button>' : '';
  setView(endPhoto('dune', '15% 40%', 'أَحْسَنْتَ',
    '<h2 class="end-n"><b>' + known + '</b><span>' + (known > 1 ? 'cartes sues' : 'carte sue') + ' du premier coup sur ' + total + '</span></h2>' +
    '<dl class="end-facts">' + facts.map(([n, l]) => '<div><dt>' + l + '</dt><dd>' + n + '</dd></div>').join('') + '</dl>' +
    '<div class="actions">' + go + (bad.length ? '<button type="button" class="btn ' + (G ? 'glass' : 'white') + ' big" data-action="missed">' + (bad.length > 1 ? 'Relire les ' + bad.length + ' ratées' : 'Relire la carte ratée') + '</button>' : '') +
      '<button type="button" class="btn ' + (G || bad.length ? 'glass' : 'white') + ' big" data-action="quit">Terminer</button></div>'));
}
/* Relire les cartes ratées, sans les noter : elles viennent d'être revues, une note de plus les repousserait trop loin. */
function startMissed(){
  const s = state.session; if (!s || s.kind !== 'srs' || !(s.missed || []).length) return;
  const q = s.missed.filter(c => wordById(c.id)).map(c => ({ id: c.id, dir: c.dir })); if (!q.length) return;
  state.session = { kind: 'browse', queue: q, idx: 0, flipped: false, both: false, ended: false, seen: new Set([q[0].id]), startedAt: Date.now(), histId: newId('h') };
  render(); scrollTop();
}
function reveal(){
  const s = state.session; if (!s || s.kind !== 'srs' || s.revealed || s.idx >= s.queue.length) return;
  s.revealed = true; renderSession();
}
function rate(r){
  const s = state.session; if (!s || s.kind !== 'srs' || !s.revealed || s.idx >= s.queue.length) return;
  const card = s.queue[s.idx]; const w = wordById(card.id);
  const ns = w ? schedule(cardState(w, card.dir), r) : null;
  if (w && DIRS.every(d => !cardState(w, d))) noteNew(w.id);
  if (w) Store.setSrs(w.id, card.dir, ns);
  s.answers++;
  if (w && (w.perso || w.avance) && r !== 'again') s.perso = (s.perso || 0) + 1;
  if (r === 'again'){ s.missed = s.missed || []; if (!s.missed.some(c => c.id === card.id && c.dir === card.dir)) s.missed.push(card); s.again++; s.queue.splice(Math.min(s.queue.length, s.idx + 4), 0, card); }
  else if (ns && ns.ivl === 0){ s.queue.splice(Math.min(s.queue.length, s.idx + 6), 0, card); }
  else s.done++;
  s.idx++; s.revealed = false;
  if (s.answers % 5 === 0 || s.idx >= s.queue.length) saveSessionRecord(s);
  renderSession();
}

/* Browse session */
function startBrowse(){
  const list = scopeWords();
  if (!list.length){ toast('Aucun mot dans cette sélection.'); return; }
  const q = list.map(w => ({ id: w.id, dir: state.dir === 'both' ? (Math.random() < 0.5 ? 'arfr' : 'frar') : state.dir }));
  if (state.browseOpts.order === 'shuffle') shuffle(q);
  state.session = { kind: 'browse', queue: q, idx: 0, flipped: false, both: state.browseOpts.faces === 'both', ended: false,
    seen: new Set([q[0].id]), startedAt: Date.now(), histId: newId('h') };
  state.setup = null;
  render(); scrollTop();
}
function renderBrowse(){
  const s = state.session;
  while (!s.ended && s.idx < s.queue.length && !wordById(s.queue[s.idx].id)) s.queue.splice(s.idx, 1);
  if (s.ended || s.idx >= s.queue.length){ s.ended = true; return renderBrowseEnd(); }
  const c = s.queue[s.idx]; const w = wordById(c.id);
  const showBack = s.both || s.flipped;
  const f = cardFaces(w, c.dir, showBack);
  const last = s.idx === s.queue.length - 1;
  setView('<section class="session">' +
    sessionTop((s.idx + 1) + ' sur ' + s.queue.length, (s.idx + 1) / s.queue.length * 100) +
    '<div class="sheet card' + (s.both ? ' still' : '') + (f.forms ? ' has-forms' : '') + '"' + (s.both ? '' : ' data-action="flip"') + '>' +
      '<p class="sheet-meta"><span>' + weekLabel(w) + '</span><span>' + f.q + '</span></p>' +
      '<div class="face front">' + f.front + '</div>' +
      (showBack && f.back ? '<div class="face back">' + f.back + '</div>' : '') +
      (s.both ? '' : '<p class="flip-hint' + (s.flipped ? ' quiet' : '') + '">' + ICON.flip + (s.flipped ? 'Touche pour cacher' : 'Touche pour retourner') + '</p>') +
    '</div>' +
    '<div class="nav2">' +
      '<button type="button" class="btn ghost big" data-action="prev"' + (s.idx === 0 ? ' disabled' : '') + '>Précédent</button>' +
      '<button type="button" class="btn primary big" data-action="next">' + (last ? 'Terminer la série' : 'Suivant') + '</button>' +
    '</div>' + (showBack ? reportLink('report-q', 'Signaler une erreur sur ce mot') : '') +
    '</section>');
  prefetchQueue(s.queue, s.idx);
}
function renderBrowseEnd(){
  const s = state.session;
  setView('<section class="session stack">' +
    '<div class="sheet card end">' +
      '<p class="end-ar" lang="ar" dir="rtl">أَحْسَنْتَ</p>' +
      '<h2 class="h2">Série terminée</h2>' +
      '<p>' + plural(s.seen.size, 'mot parcouru', 'mots parcourus') + '.</p>' +
    '</div>' +
    '<div class="actions">' +
      '<button type="button" class="btn primary big" data-action="restart-browse">Recommencer</button>' +
      '<button type="button" class="btn ghost big" data-action="quit">Retour</button>' +
    '</div>' +
    '</section>');
}
function flip(){ const s = state.session; if (!s || s.kind !== 'browse' || s.both || s.ended) return; s.flipped = !s.flipped; renderSession(); }
function browseMove(delta){
  const s = state.session; if (!s || s.kind !== 'browse' || s.ended) return;
  const ni = s.idx + delta;
  if (ni < 0) return;
  if (ni >= s.queue.length){ s.ended = true; saveSessionRecord(s); renderSession(); scrollTop(); return; }
  s.idx = ni; s.flipped = false; s.seen.add(s.queue[ni].id);
  if (s.seen.size % 10 === 0) saveSessionRecord(s);
  renderSession();
}

/* Exam */
function answerOf(w, dir){ return dir === 'arfr' ? w.fr : w.ar; }
function buildChoices(c){
  const w = wordById(c.id); const right = answerOf(w, c.dir);
  const seen = new Set([norm(right)]);
  const pool = shuffle((w.avance ? state.avance.concat(allWords()) : allWords()).filter(x => x.id !== w.id)).sort((a, b) => (inScope(b) ? 1 : 0) - (inScope(a) ? 1 : 0));
  const choices = [{ text: right, ok: true }];
  for (const x of pool){
    if (choices.length >= 4) break;
    const t = answerOf(x, c.dir); const k = norm(t);
    if (!t || seen.has(k)) continue;
    seen.add(k); choices.push({ text: t, ok: false });
  }
  return shuffle(choices);
}
function startExam(override){
  const o = state.examOpts;
  let q;
  if (override) q = override.filter(c => wordById(c.id)).map(c => ({ id: c.id, dir: c.dir }));
  else {
    q = [];
    for (const w of scopeWords()) for (const d of activeDirs()) q.push({ id: w.id, dir: d });
    spreadPairs(shuffle(q));
    if (o.count !== 'all') q = q.slice(0, Number(o.count) || 10);
  }
  if (!q.length){ toast('Aucun mot dans cette sélection.'); return; }
  const format = (override && state.session && state.session.format) || o.format;
  if (format === 'qcm'){
    q.forEach(c => { c.choices = buildChoices(c); });
    if (q.some(c => c.choices.length < 2)){ toast('Il faut au moins deux mots différents pour un QCM.'); return; }
  }
  state.session = { kind: 'exam', format, queue: q, idx: 0, answered: false, picked: -1, typed: '', result: null,
    correct: 0, mistakes: [], finished: false, startedAt: Date.now(), histId: newId('h') };
  state.setup = null;
  render(); scrollTop();
  focusExamInput();
}
function focusExamInput(){ const i = $('#examInput'); if (i) i.focus(); }
function cleanFr(s){
  return norm(s).replace(/[’`]/g, "'").replace(/\b(l|d|qu|s)'/g, ' ')
    .replace(/\b(le|la|les|un|une|des|du|de|se)\b/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}
function cleanAr(s){
  return norm(s).replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0621-\u064A ]/g, '').replace(/\s+/g, ' ').trim();
}
function checkTyped(input, w, dir){
  if (dir === 'arfr'){
    const a = cleanFr(input); if (!a) return false;
    const variants = [w.fr, w.fr.replace(/\(.*?\)/g, '')].concat(w.fr.split(/[,;\/()]|\bou\b/));
    return variants.map(cleanFr).filter(Boolean).includes(a);
  }
  const a = cleanAr(input); if (!a) return false;
  const b = cleanAr(w.ar);
  const noAl = x => x.replace(/^ال/, '');
  const F = wordForms(w);
  return a === b || noAl(a) === noAl(b) || !!(F && a === cleanAr(F.ar.join(' ')));
}
function renderExam(){
  const s = state.session;
  while (!s.finished && s.idx < s.queue.length && !wordById(s.queue[s.idx].id)) s.queue.splice(s.idx, 1);
  if (s.finished || s.idx >= s.queue.length){
    if (!s.finished){ s.finished = true; saveSessionRecord(s); }
    return renderExamEnd();
  }
  const q = s.queue[s.idx]; const w = wordById(q.id);
  const arAnswer = q.dir === 'frar';
  const prompt = q.dir === 'arfr' ? arBlock(w) : frBlock(w);
  const last = s.idx === s.queue.length - 1;
  const nextBtn = '<button type="button" class="btn primary big" id="nextQ" data-action="next-q">' + (last ? 'Voir le résultat' : 'Question suivante') + '</button>';
  let answer = '';
  if (s.format === 'qcm'){
    answer = '<div class="choices">' + q.choices.map((c, i) => {
      let cls = 'choice';
      if (s.answered){ if (c.ok) cls += ' right'; else if (i === s.picked) cls += ' wrong'; }
      return '<button type="button" class="' + cls + '" data-action="pick" data-i="' + i + '"' + (s.answered ? ' aria-disabled="true"' : '') + ' aria-keyshortcuts="' + (i + 1) + '">' +
        '<span class="key">' + (i + 1) + '</span>' +
        '<span class="txt' + (arAnswer ? ' ar" lang="ar" dir="rtl' : '') + '">' + esc(c.text) + '</span></button>';
    }).join('') + '</div>';
    if (s.answered){
      const ok = q.choices[s.picked] && q.choices[s.picked].ok;
      answer += '<p class="feedback ' + (ok ? 'ok' : 'ko') + '">' + (ok ? 'Juste' : 'Faux. La bonne réponse est encadrée.') + '</p>' +
        '<div class="after">' + nextBtn + askLink('ask-q') + reportLink('report-q') + '</div>';
    }
  } else if (!s.answered){
    answer = '<form id="examForm" class="exam-form" autocomplete="off" novalidate>' +
      '<label class="sr" for="examInput">Ta réponse</label>' +
      '<input id="examInput" name="answer"' + (arAnswer ? ' class="input-ar" lang="ar" dir="rtl" placeholder="اكتب هنا"' : ' placeholder="Ta réponse en français" autocapitalize="off"') + ' spellcheck="false" autocorrect="off" autocomplete="off">' +
      '<button type="submit" class="btn primary big">Valider</button></form>';
  } else {
    const expected = arAnswer ? '<span class="ar" lang="ar" dir="rtl">' + esc(w.ar) + '</span>' : '<b>' + esc(w.fr) + '</b>';
    answer = s.result
      ? '<p class="feedback ok">Juste' + (s.overridden ? ', compté comme juste' : '') + '</p><p class="expected">' + expected + '</p>'
      : '<p class="feedback ko">Pas tout à fait' + (s.typed ? ' : tu as écrit « ' + esc(s.typed) + ' »' : '') + '.</p><p class="expected">Réponse attendue : ' + expected + '</p>';
    answer += '<div class="after">' + nextBtn + (s.result ? '' : '<button type="button" class="btn ghost big" data-action="override">Compter comme juste</button>') + askLink('ask-q') + reportLink('report-q') + '</div>';
  }
  setView('<section class="session">' +
    sessionTop('Question ' + (s.idx + 1) + ' sur ' + s.queue.length) +
    progressBar(s.idx / s.queue.length * 100) +
    '<div class="sheet card still compact">' +
      '<p class="sheet-meta"><span>' + weekLabel(w) + '</span><span>' + (q.dir === 'arfr' ? 'Que veut dire ce mot ?' : 'Comment dit-on en arabe ?') + '</span></p>' +
      '<div class="face front">' + prompt + '</div>' +
    '</div>' + answer +
    '</section>');
  prefetchQueue(s.queue, s.idx);
}
function pick(i){
  const s = state.session; if (!s || s.kind !== 'exam' || s.format !== 'qcm' || s.answered) return;
  const q = s.queue[s.idx]; if (!q.choices[i]) return;
  s.answered = true; s.picked = i;
  if (q.choices[i].ok) s.correct++; else { s.mistakes.push(q); resetFailed(q); }
  renderSession();
  const n = $('#nextQ'); if (n) n.focus({ preventScroll: true });
}
/* A word missed in an exam loses its mastery and comes back in today's review. */
function resetFailed(q){
  const w = wordById(q.id); if (!w) return;
  const prev = cardState(w, q.dir);
  q.prevSrs = prev ? Object.assign({}, prev) : null;
  Store.setSrs(w.id, q.dir, schedule(prev, 'again'));
}
function submitExam(e){
  e.preventDefault();
  const s = state.session; if (!s || s.kind !== 'exam' || s.answered) return;
  const value = e.target.elements.answer.value.trim();
  if (!value){ e.target.elements.answer.focus(); return; }
  const q = s.queue[s.idx]; const w = wordById(q.id); if (!w) return;
  s.answered = true; s.typed = value; s.result = checkTyped(value, w, q.dir);
  if (s.result) s.correct++; else { s.mistakes.push(q); resetFailed(q); }
  renderSession();
  const n = $('#nextQ'); if (n) n.focus({ preventScroll: true });
}
function override(){
  const s = state.session; if (!s || s.kind !== 'exam' || !s.answered || s.result) return;
  const q = s.queue[s.idx];
  s.result = true; s.overridden = true; s.correct++;
  s.mistakes = s.mistakes.filter(m => m !== q);
  Store.setSrs(q.id, q.dir, q.prevSrs || schedule(null, 'good'));   /* jamais vu avant : su, et non raté */
  renderSession();
  const n = $('#nextQ'); if (n) n.focus({ preventScroll: true });
}
function nextQ(){
  const s = state.session; if (!s || s.kind !== 'exam' || !s.answered) return;
  s.idx++; s.answered = false; s.picked = -1; s.typed = ''; s.result = null; s.overridden = false;
  if (s.idx >= s.queue.length){ s.finished = true; saveSessionRecord(s); }
  renderSession(); scrollTop();
  focusExamInput();
}
function renderExamEnd(){
  const s = state.session;
  const total = s.queue.length; const pct = total ? Math.round(s.correct / total * 100) : 0;
  const praise = pct >= 90 ? ['مُمْتَازٌ', 'Excellent'] : pct >= 70 ? ['جَيِّدٌ جِدًّا', 'Très bien'] : pct >= 50 ? ['جَيِّدٌ', 'Bien'] : ['حَاوِلْ مَرَّةً أُخْرَى', 'Essaie encore'];
  const mistakes = s.mistakes.filter(m => wordById(m.id));
  setView('<section class="session stack">' +
    '<div class="sheet card end">' +
      '<p class="end-ar praise" lang="ar" dir="rtl">' + praise[0] + '</p>' +
      '<p class="score">' + s.correct + ' / ' + total + '</p>' +
      '<p>' + praise[1] + ', ' + pct + ' % de bonnes réponses.</p>' +
    '</div>' +
    (mistakes.length ? '<h2 class="h2">À retravailler</h2><ul class="rows">' + mistakes.map(m => {
      const w = wordById(m.id);
      return '<li class="row"><span class="row-fr"><span>' + esc(w.fr) + '</span><small>' + DIR_LABEL[m.dir] + '</small></span><span class="row-ar ar" lang="ar" dir="rtl">' + esc(w.ar) + '</span></li>';
    }).join('') + '</ul>' : '') +
    '<div class="actions">' +
      (mistakes.length ? '<button type="button" class="btn primary big" data-action="retry-mistakes">Refaire les erreurs</button>' : '') +
      '<button type="button" class="btn ' + (mistakes.length ? 'ghost' : 'primary') + ' big" data-action="quit">Retour</button>' +
    '</div>' +
    '</section>');
}

/* Vocabulary list and word detail */
function listWeeks(){ return (state.avance.length ? ['avance'] : []).concat(state.perso.length ? ['perso'] : []).concat(weeks().slice().reverse()); }
function renderListShell(){
  const open = state.searchOpen || !!state.search;
  setView('<section class="stack words">' +
    '<div class="page-head"><h1 class="h1" id="listSummary">Mots</h1><button type="button" class="round" data-action="list-search" aria-expanded="' + open + '" aria-label="Chercher un mot">' + ICON.search + '</button></div>' + notes() +
    '<label class="search"' + (open ? '' : ' hidden') + '><span class="sr">Chercher un mot</span><input id="searchInput" type="search" placeholder="Chercher en arabe ou en français" autocomplete="off" value="' + esc(state.search) + '"></label>' +
    '<div id="listItems"></div>' +
    '</section>');
  renderListItems();
}
function renderListItems(){
  const box = $('#listItems'); if (!box) return;
  const ws = weeks();
  $('#listSummary').textContent = state.words.length ? plural(state.words.length, 'mot', 'mots') : 'Mots';
  if (!state.words.length){ box.innerHTML = emptyVocab(); return; }
  const all = listWeeks(); if (!all.includes(state.listWeek)) state.listWeek = latestWeek();
  const q = norm(state.search.trim()), found = w => !q || [w.ar, w.fr, w.root, w.plural, w.pres, w.example, w.note].some(f => norm(f).includes(q));
  const row = w => { const lv = wordLevel(w), n = LEVELS.findIndex(l => l.id === lv);
    return '<li class="row-li">' + (speakerHtml(w) || '<span class="no-spk"></span>') + '<button type="button" class="row" data-action="detail" data-id="' + esc(w.id) + '">' +
    '<span class="row-fr"><span>' + esc(w.fr) + '</span><small class="lv" title="' + esc(rowStatus(w)) + '">' + [1, 2, 3].map(i => '<i' + (i <= n ? ' class="on"' : '') + '></i>').join('') + '<span class="sr">' + ['nouveau', 'en cours', 'acquis', 'maîtrisé'][n] + '</span></small></span>' +
    '<span class="row-ar"><span class="ar" lang="ar" dir="rtl">' + esc(w.ar) + '</span>' + form2Html(w) + '</span></button></li>'; };
  const chips = '<div class="week-chips" role="group" aria-label="Semaine à afficher"><span class="wk-l">Semaine</span>' + all.map(k => '<button type="button" data-action="list-week" data-week="' + k + '" aria-pressed="' + (k === state.listWeek) + '">' + (k === 'perso' ? 'Perso' : k === 'avance' ? 'En avance' : k) + (typeof k === 'number' && k !== state.listWeek && state.words.some(w => weekOf(w) === k && isNewItem(w)) ? '<i class="dot"><span class="sr"> nouveau</span></i>' : '') + '</button>').join('') + '</div>';
  let html = q ? '' : chips, shown = 0;
  for (const k of q ? all : [state.listWeek]){
    const perso = k === 'perso', av = k === 'avance', whole = av ? state.avance : perso ? state.perso.slice().reverse() : sortWords(state.words.filter(w => weekOf(w) === k)), items = whole.filter(found);
    if (!items.length) continue;
    shown += items.length;
    const ok = whole.filter(w => ['known', 'mastered'].includes(wordLevel(w))).length;
    const title = av ? 'En avance' : perso ? 'Ma liste personnelle' : 'Semaine ' + k;
    html += '<section class="week' + (perso ? ' perso-week' : '') + '">' +
      (q ? '<h2 class="h2">' + title + '</h2>'
        : '<div class="poster week-poster">' + photo('plume', '50% 55%') + '<div class="poster-in"><div><h2>' + title + (!perso && !av && items.some(isNewItem) ? ' <span class="new-chip">Nouveau</span>' : '') + '</h2><p>' + plural(whole.length, 'mot', 'mots') + (ok ? ', ' + ok + ' déjà acquis' : '') + '</p></div>' +
          '<button type="button" class="btn white" data-action="review-week" data-week="' + k + '">' + ICON.play + 'Réviser ces mots</button></div></div>') +
      (av && !q ? '<p class="hint">Pour toi seul, hors de la révision du jour et sans points au classement. Quand la classe aura ces mots, ta progression sera gardée.</p>' : '') +
      (perso && !q ? '<p class="hint">En bonus, pour toi seul : la classe n’a pas ces mots à apprendre.</p>' : '') +
      '<ul class="rows">' + items.map(row).join('') + '</ul></section>';
  }
  if (!q && !state.perso.length) html += '<p class="hint perso-tip">Dans un texte du livre, une sourate, un hadith ou une phrase de leçon, touche un mot : tu vois son sens, et tu peux l’ajouter à ta liste personnelle.</p>';
  box.innerHTML = shown ? html : '<p class="muted">Aucun mot ne correspond à « ' + esc(state.search.trim()) + ' ».</p>';
  applyDyn(box);
}
function renderDetail(){
  const w = wordById(state.detailId);
  if (!w){ state.detailId = null; return render(); }
  setView('<section class="stack">' +
    '<button type="button" class="btn text" data-action="close-detail">Retour</button>' +
    '<div class="sheet card still compact detail-card">' +
      '<p class="sheet-meta"><span>' + weekLabel(w) + '</span></p>' +
      (wordForms(w) ? '<div class="face front">' + frBig(frMain(w, wordForms(w))) + formsGrid(w, wordForms(w), [true, true]) + '</div>' + details(w, true)
        : '<div class="face front">' + arBlock(w) + frBlock(w) + '</div>' + details(w)) +
    '</div>' +
    '<div class="track"><span class="label">Prochaines révisions</span><ul>' +
      DIRS.map(d => '<li><span>' + (d === 'arfr' ? 'Arabe → FR' : 'FR → arabe') + '</span><span>' + esc(trackText(cardState(w, d))) + '</span></li>').join('') +
    '</ul></div>' + (w.perso ? '<div class="perso-box"><p>' + persoSrc(w) + ' Il n’est que dans ta liste : la classe n’a pas à l’apprendre.</p><button type="button" class="btn ghost" data-action="perso-off" data-id="' + esc(w.id) + '">Retirer de ma liste</button></div>' : '') + askLink('ask-word', 'Demander de l’aide pour retenir ce mot', w.id) + '<button type="button" class="btn text report-link" data-action="report-word" data-id="' + esc(w.id) + '">Signaler une erreur sur ce mot</button>' +
    '</section>');
  prefetchAudio(w);
}

function persoSrc(w){
  const p = (Store.progress[w.id] || {}).p || {};
  return 'Mot ajouté ' + (p.last ? 'le ' + esc(fmtShort(p.last)) : 'par toi') + (p.src ? ' depuis « ' + arWrap(p.src) + ' ».' : '.');
}

/* Stats */
function renderStats(){
  if (!state.words.length){ setView('<section class="stack"><h1 class="h1">Progrès</h1>' + notes() + emptyVocab() + '</section>'); return; }
  const now = Date.now();
  const act = {};
  for (const h of state.history){
    if (!h.day) continue;
    const n = h.type === 'review' ? (h.answers || 0) : h.type === 'browse' ? (h.seen || 0) : (h.type === 'exam' || h.type === 'grammar' || h.type === 'translation' || h.type === 'blank') ? (h.total || 0) : 0;
    act[h.day] = (act[h.day] || 0) + n;
  }
  const d = new Date(); d.setHours(12, 0, 0, 0);
  if (!act[dayKey(d.getTime())]) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (act[dayKey(d.getTime())]){ streak++; d.setDate(d.getDate() - 1); }
  let ans = 0, fails = 0;
  for (const h of state.history) if (h.type === 'review' && (h.at || 0) >= now - 30 * DAY){ ans += h.answers || 0; fails += h.fails || 0; }
  const success = ans ? Math.round((1 - fails / ans) * 100) : null;

  const days = [];
  for (let i = 13; i >= 0; i--){ const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - i); const k = dayKey(x.getTime()); days.push({ n: act[k] || 0, label: x.getDate(), wd: x.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '').replace(/^./, c => c.toUpperCase()), today: i === 0 }); }
  const maxN = Math.max(1, ...days.map(x => x.n));

  const counts = { new: 0, learning: 0, known: 0, mastered: 0 };
  for (const w of state.words) counts[wordLevel(w)]++;
  const total = state.words.length;

  const fc = forecast(7); const maxF = Math.max(1, ...fc.map(x => x.count));
  const nd = nextDue(true);
  const later = nd && daysBetween(now, nd.day) >= 7 ? '<p class="hint">Ensuite : ' + esc(fmtDay(nd.day)) + ', ' + plural(nd.count, 'carte', 'cartes') + '.</p>' : '';

  const ws = weeks();
  const exams = state.history.filter(h => h.type === 'exam' && h.total).sort((a, b) => (b.at || 0) - (a.at || 0));
  const avg = exams.length ? Math.round(exams.reduce((acc, h) => acc + h.correct / h.total, 0) / exams.length * 100) : null;

  const week7 = days.slice(-7), sum7 = week7.reduce((x, y) => x + y.n, 0), max7 = Math.max(1, ...week7.map(x => x.n)), solid = counts.known + counts.mastered;
  setView('<section class="stack stats"><h1 class="sr">Progrès</h1>' + notes() +
    '<div class="stats-head"><p>Mots acquis ou maîtrisés</p><p class="huge"><b>' + solid + '</b> <span>sur ' + total + '</span></p></div>' +
    '<div class="section"><h2 class="sr">Niveau des mots</h2>' +
      '<div class="levelbar" role="img" aria-label="' + LEVELS.map(l => counts[l.id] + ' ' + l.label.toLowerCase()).join(', ') + '">' +
        LEVELS.slice().reverse().map(l => counts[l.id] ? '<span class="lv-' + l.id + '" data-w="' + (counts[l.id] / total * 100).toFixed(2) + '"></span>' : '').join('') + '</div>' +
      '<ul class="legend">' + LEVELS.slice().reverse().map(l => '<li><b>' + counts[l.id] + '</b><span><span class="sw lv-' + l.id + '"></span>' + l.label + '</span></li>').join('') + '</ul>' +
      '<p class="hint">Acquis : le mot revient dans 7 jours ou plus. Maîtrisé\u00a0: dans 3 semaines ou plus' + (state.dir === 'both' ? ', dans les deux sens' : '') + '.</p>' +
    '</div>' +
    '<div class="section"><div class="sec-head"><h2 class="h2">' + plural(sum7, 'carte', 'cartes') + ' en 7 jours</h2><span>' + (streak ? plural(streak, 'jour', 'jours') + ' d’affilée' : '') + '</span></div>' +
      '<div class="chart7" role="img" aria-label="Cartes travaillées sur 7 jours : ' + week7.map(x => x.wd + ' ' + x.n).join(', ') + '">' + week7.map(x => '<div><span class="n">' + (x.n || '') + '</span><span class="c7' + (x.today ? ' now' : '') + '" data-h="' + (x.n ? Math.max(5, x.n / max7 * 70) : 2) + '"></span><span class="d">' + x.wd + '</span></div>').join('') + '</div>' +
      (success == null ? '' : '<p class="hint">' + success + ' % de réussite en révision sur 30 jours.</p>') +
    '</div>' +
    toReviewHtml() + lbSection() +

    '<details class="more-stats" id="moreStats"' + (state.statsMore ? ' open' : '') + '><summary><span>Voir le détail</span>' + ICON.chevron + '</summary>' +
    grammarStats() + paperStats() +

    '<div class="section" id="forecast"><h2 class="h2">Prochaines révisions</h2>' +
      '<ul class="hbars">' + fc.map((x, i) =>
        '<li><span>' + (i === 0 ? 'Aujourd’hui' : i === 1 ? 'Demain' : esc(fmtWeekday(x.day))) + '</span>' +
        '<span class="track-bar"><span data-w="' + (x.count / maxF * 100).toFixed(1) + '"></span></span><b>' + x.count + '</b></li>').join('') + '</ul>' +
      later +
    '</div>' +

    '<div class="section"><h2 class="h2">Activité des 14 derniers jours</h2>' +
      '<div class="chart" role="img" aria-label="Cartes travaillées par jour">' + days.map(x =>
        '<div><span class="n">' + (x.n || '') + '</span><span class="c7' + (x.today ? ' now' : '') + '" data-h="' + (x.n ? Math.max(3, x.n / maxN * 85) : 0) + '"></span></div>').join('') + '</div>' +
      '<div class="chart-labels" aria-hidden="true">' + days.map(x => '<span>' + x.label + '</span>').join('') + '</div>' +
      '<p class="hint">Révisions, défilement, examens, grammaire et exercices sur feuille confondus.</p>' +
    '</div>' +

    '<div class="section"><h2 class="h2">Par semaine</h2>' +
      '<ul class="hbars">' + ws.slice().reverse().map(wk => {
        const list = state.words.filter(w => weekOf(w) === wk);
        const ok = list.filter(w => ['known', 'mastered'].includes(wordLevel(w))).length;
        return '<li><span>Semaine ' + wk + '</span><span class="track-bar"><span data-w="' + (ok / list.length * 100).toFixed(1) + '"></span></span><b>' + ok + '/' + list.length + '</b></li>';
      }).join('') + (state.perso.length ? (ok => '<li><span>Ma liste perso</span><span class="track-bar"><span data-w="' + (ok / state.perso.length * 100).toFixed(1) + '"></span></span><b>' + ok + '/' + state.perso.length + '</b></li>')(state.perso.filter(w => ['known', 'mastered'].includes(wordLevel(w))).length) : '') + '</ul>' +
      '<p class="hint">Mots acquis ou maîtrisés sur le total de la semaine.</p>' +
    '</div>' +

    '<div class="section"><h2 class="h2">Examens</h2>' +
      (exams.length
        ? '<p class="lead">' + plural(exams.length, 'examen passé', 'examens passés') + ', moyenne de ' + avg + ' %.</p>' +
          '<ul class="exam-list">' + exams.slice(0, 6).map(h =>
            '<li><span>' + esc(fmtShort(h.at)) + ', ' + (h.format === 'qcm' ? 'QCM' : 'réponse écrite') + '</span><b>' + h.correct + ' / ' + h.total + '</b></li>').join('') + '</ul>'
        : '<p class="hint">Aucun examen pour l’instant. Lance-en un depuis l’onglet Aujourd’hui.</p>') +
    '</div>' +
    '</details></section>');
  const more = $('#moreStats'); if (more) more.addEventListener('toggle', () => { state.statsMore = more.open; });
}
/* What needs work now: today's cards, the grammar questions that come back, the weakest lesson. */
function toReviewHtml(){
  const cards = todayQueue('all').due, G = gramDue().length, wait = gramList().length - G;
  const per = lessonMastery();
  const weak = grammarLessons().filter(l => per[l.id] && per[l.id].n && masteryOf(per[l.id]) !== 'good').sort((a, b) => per[a.id].ok / per[a.id].n - per[b.id].ok / per[b.id].n)[0];
  const row = (act, title, text) => '<button type="button" class="mode" ' + act + '><span class="mode-text"><b>' + title + '</b><span>' + text + '</span></span>' + ICON.chevron + '</button>';
  const rows = [
    cards ? row('data-action="srs-all"', plural(cards, 'carte de vocabulaire', 'cartes de vocabulaire'), 'La révision du jour.') : '',
    G ? row('data-action="gram-review"', plural(G, 'question de grammaire', 'questions de grammaire'), 'Tes erreurs des jours passés.' + (wait ? ' ' + wait + ' autre' + (wait > 1 ? 's' : '') + ' bientôt.' : '')) : '',
    weak ? row('data-action="train-lesson" data-id="' + esc(weak.id) + '"', arWrap(weak.title), 'Ta leçon la plus fragile : ' + Math.round(per[weak.id].ok / per[weak.id].n * 100) + ' % de bonnes réponses.') : ''
  ].filter(Boolean);
  return '<div class="section"><h2 class="h2">À revoir</h2>' + (rows.length ? '<div class="modes">' + rows.join('') + '</div>' : '<p class="hint">Rien pour aujourd’hui, tout est à jour.</p>') + '</div>';
}


/* ---------- grammar (lessons, rule questions, generated exercises) ---------- */
let grammarLoading = null;
function loadGrammar(force){
  if (grammarLoading) return grammarLoading;
  grammarLoading = (async () => {
    try {
      const r = await fetch('grammar.json' + (force ? '?t=' + Date.now() : ''), { cache: force ? 'reload' : 'no-cache' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const data = await r.json();
      if (!data || !Array.isArray(data.lessons)) throw new Error('format');
      state.grammar = data; state.grammarError = '';
      lsSet(LS + 'grammar-cache-v1', JSON.stringify(data));
    } catch(e){
      if (!state.grammar){ try { state.grammar = JSON.parse(lsGet(LS + 'grammar-cache-v1') || 'null'); } catch(e2){ state.grammar = null; } }
      if (!state.grammar) state.grammarError = String((e && e.message) || e);
    } finally {
      grammarLoading = null;
    }
  })();
  return grammarLoading;
}
function afterGrammarLoad(){
  refreshGrammarBadge();
  if (state.tab === 'grammar' && !state.session && !state.settings && !state.lessonId) render();
  maybeAnnounceGrammar();
}
const K_GRAMMAR = LS + 'grammar-cache-v1';
const K_NEWGRAM = LS + 'new-grammar-v1';
const K_GRAMVISIT = LS + 'grammar-visited-v1';
const POSS = [
  { id: '1',   pron: 'ي', end: '\u0650\u064A', tile: 'ـِي', label: 'mon, ma, mes', ctx: '' },
  { id: '2m',  pron: 'كَ', end: '\u064F\u0643\u064E', tile: 'ـُكَ', label: 'ton, ta, tes (garçon)', ctx: ' (à un garçon)' },
  { id: '2f',  pron: 'كِ', end: '\u064F\u0643\u0650', tile: 'ـُكِ', label: 'ton, ta, tes (fille)', ctx: ' (à une fille)' },
  { id: '2d',  pron: 'كُمَا', end: '\u064F\u0643\u064F\u0645\u064E\u0627', tile: 'ـُكُمَا', label: 'votre, vos (à deux)', ctx: ' (à deux personnes)' },
  { id: '2p',  pron: 'كُمْ', end: '\u064F\u0643\u064F\u0645\u0652', tile: 'ـُكُمْ', label: 'votre, vos (à trois ou plus)', ctx: ' (à trois personnes ou plus)' },
  { id: '3m',  pron: 'هُ', end: '\u064F' + 'هُ', tile: 'ـُهُ', label: 'son, sa, ses (à lui)', ctx: ' (à lui)' },
  { id: '3f',  pron: 'هَا', end: '\u064F' + 'هَا', tile: 'ـُهَا', label: 'son, sa, ses (à elle)', ctx: ' (à elle)' },
  { id: '3mp', pron: 'هُمْ', end: '\u064F' + 'هُمْ', tile: 'ـُهُمْ', label: 'leur, leurs (à eux)', ctx: ' (à eux)' },
  { id: '3fp', pron: 'هُنَّ', end: '\u064F' + 'هُنَّ', tile: 'ـُهُنَّ', label: 'leur, leurs (à elles)', ctx: ' (à elles)' },
  { id: '2fp', pron: 'كُنَّ', end: '\u064F' + 'كُنَّ', tile: 'ـُكُنَّ', label: 'votre, vos (à des filles)', ctx: ' (à des filles)' },
  { id: '1p',  pron: 'نَا', end: '\u064F' + 'نَا', tile: 'ـُنَا', label: 'notre, nos', ctx: '' }
];
/* Which possessive pronouns each lesson works on. */
const POSS_SETS = {
  pronoms: ['1', '2m', '2f', '2d', '2p'],
  attaches: ['3m', '3f', '2m', '2f', '1', '3mp', '3fp', '2p', '2fp', '1p']
};
/* In the "pronoms attachés" lesson, كُمْ is opposed to كُنَّ rather than to كُمَا. */
const POSS_CTX = { attaches: { '2p': ' (à des garçons ou à un groupe mixte)', '2fp': ' (à des filles)' } };
/* The same pronouns attached to a verb (object): « le, la, me… ». With a verb, "me" is ـنِي. */
const OBJ = {
  '3m':  { suf: 'هُ', fr: 'le', tag: '' },
  '3f':  { suf: 'هَا', fr: 'la', tag: '' },
  '2m':  { suf: 'كَ', fr: 'te', tag: ' (garçon)' },
  '2f':  { suf: 'كِ', fr: 'te', tag: ' (fille)' },
  '1':   { suf: 'نِي', fr: 'me', tag: '' },
  '3mp': { suf: 'هُمْ', fr: 'les', tag: ' (eux)' },
  '3fp': { suf: 'هُنَّ', fr: 'les', tag: ' (elles)' },
  '2p':  { suf: 'كُمْ', fr: 'vous', tag: ' (garçons ou groupe mixte)' },
  '2fp': { suf: 'كُنَّ', fr: 'vous', tag: ' (filles)' },
  '1p':  { suf: 'نَا', fr: 'nous', tag: '' }
};
const PERS = [
  { id: '3m',  n: 's', label: 'il', who: 'il (l’absent)', pron: 'هُوَ', v: '\u064E', suf: '' },
  { id: '3f',  n: 's', label: 'elle', who: 'elle (l’absente)', pron: 'هِيَ', v: '\u064E', suf: 'تْ' },
  { id: '2m',  n: 's', label: 'tu (garçon)', who: 'tu, garçon (l’interlocuteur)', pron: 'أَنْتَ', v: '\u0652', suf: 'تَ' },
  { id: '2f',  n: 's', label: 'tu (fille)', who: 'tu, fille (l’interlocutrice)', pron: 'أَنْتِ', v: '\u0652', suf: 'تِ' },
  { id: '1',   n: 's', label: 'je', who: 'je (le locuteur)', pron: 'أَنَا', v: '\u0652', suf: 'تُ' },
  { id: '3md', n: 'd', label: 'ils (deux)', who: 'ils, eux deux (deux absents)', pron: 'هُمَا', v: '\u064E', suf: 'ا' },
  { id: '3fd', n: 'd', label: 'elles (deux)', who: 'elles deux (deux absentes)', pron: 'هُمَا', v: '\u064E', suf: 'تَا' },
  { id: '2d',  n: 'd', label: 'vous (deux)', who: 'vous deux, garçons ou filles (deux interlocuteurs)', pron: 'أَنْتُمَا', v: '\u0652', suf: 'تُمَا' },
  { id: '3mp', n: 'p', label: 'ils (trois ou plus)', who: 'ils, trois ou plus (les absents)', pron: 'هُمْ', v: '\u064F', suf: 'وا' },
  { id: '3fp', n: 'p', label: 'elles (trois ou plus)', who: 'elles, trois ou plus (les absentes)', pron: 'هُنَّ', v: '\u0652', suf: 'نَ' },
  { id: '2mp', n: 'p', label: 'vous (garçons ou mixte, trois ou plus)', who: 'vous, garçons ou groupe mixte, trois ou plus (les interlocuteurs)', pron: 'أَنْتُمْ', v: '\u0652', suf: 'تُمْ' },
  { id: '2fp', n: 'p', label: 'vous (filles, trois ou plus)', who: 'vous, filles, trois ou plus (les interlocutrices)', pron: 'أَنْتُنَّ', v: '\u0652', suf: 'تُنَّ' },
  { id: '1p',  n: 'p', label: 'nous', who: 'nous (les locuteurs, deux ou plus)', pron: 'نَحْنُ', v: '\u0652', suf: 'نَا' }
];
PERS.forEach(p => { p.tile = 'ـ' + p.v + p.suf; });
const HARAKA_RE = /[\u064B-\u0652]/g;

function stripEnd(ar){
  /* Remove the final vowel or tanwîn, but keep a chadda: نَبِيٌّ → نَبِيّ. */
  const t = String(ar); const m = /[\u064B-\u0652]+$/.exec(t);
  return m ? t.slice(0, m.index) + (m[0].includes('\u0651') ? '\u0651' : '') : t;
}
function splitLast(word){
  /* Split a word before its last letter so the ending can be highlighted. */
  let i = word.length - 1;
  while (i > 0 && /[\u064B-\u0652]/.test(word[i])) i--;
  return [word.slice(0, i), word.slice(i)];
}
function highlight(base, end){
  return '<span class="w">' + splitHtml([[base, ''], [end, 'hl']]) + '</span>';
}
function arWrap(text){
  /* Escape text and isolate Arabic runs so they display in the right order inside French sentences.
     Un « … » entre ou après des mots arabes fait partie du passage : sinon il se place du mauvais côté. */
  return esc(text).replace(/« /g, '«\u00a0').replace(/ ([»?!:;])/g, '\u00a0$1').replace(/[\u0600-\u06FF]+(?:(?:[ \u00A0]*…[ \u00A0]*|[ \u00A0]+)[\u0600-\u06FF]+)*(?:[ \u00A0]*…)?/g, m => '<bdi class="ari" lang="ar" dir="rtl">' + m + '</bdi>');
}
function frNoun(w){
  const m = String(w.frNom || w.fr || '').trim().match(/^(un|une)\s+(.+)$/i);
  if (!m) return null;
  return { noun: m[2].replace(/\s*\(.*\)\s*$/, ''), fem: m[1].toLowerCase() === 'une', plural: w.fr_plural || '' };
}
function frPoss(n, pid, plural){
  const vowel = /^[aeiouyhàâäéèêëîïôöûü]/i.test(n.noun);
  const fem = n.fem && !vowel;
  const det = plural
    ? { '1': 'mes', '2m': 'tes', '2f': 'tes', '2d': 'vos', '2p': 'vos', '3m': 'ses', '3f': 'ses', '3mp': 'leurs', '3fp': 'leurs', '2fp': 'vos', '1p': 'nos' }[pid]
    : { '1': fem ? 'ma' : 'mon', '2m': fem ? 'ta' : 'ton', '2f': fem ? 'ta' : 'ton', '2d': 'votre', '2p': 'votre', '3m': fem ? 'sa' : 'son', '3f': fem ? 'sa' : 'son', '3mp': 'leur', '3fp': 'leur', '2fp': 'votre', '1p': 'notre' }[pid];
  return det + ' ' + (plural ? n.plural : n.noun);
}
/* A noun ending in ة takes a ت before a pronoun: دَجَاجَةٌ → دَجَاجَتُهُ. */
function attachStem(stem){ return stem.endsWith('ة') ? stem.slice(0, -1) + 'ت' : stem; }
/* Tanwîn « -an » is written with an extra alif, except after ة: كِتَابًا, دَجَاجَةً. */
function tanwinAn(stem){ return stem + (stem.endsWith('ة') ? '\u064B' : '\u064B\u0627'); }
function possCtx(pid, lesson){ const o = POSS_CTX[lesson] || {}; return pid in o ? o[pid] : (POSS.find(p => p.id === pid) || {}).ctx || ''; }
function verbStem(ar){ return String(ar).replace(/\u064E$/, ''); }
function conjParts(v, p){
  /* Past tense of a regular verb, split into base + ending (the ending is highlighted).
     A root ending with the first letter of the suffix merges with a chadda: سَكَتَ → سَكَتُّ, سَكَتُّمْ. */
  if (v.forms && v.forms[p.id]) return { base: v.forms[p.id], end: '' };
  const stem = verbStem(v.ar);
  const last = stem.replace(HARAKA_RE, '').slice(-1);
  if (p.v === '\u0652' && p.suf && p.suf[0] === last){
    return { base: stem.slice(0, stem.lastIndexOf(last)), end: p.suf[0] + '\u0651' + p.suf.slice(1), merged: true };
  }
  return { base: stem + p.v, end: p.suf };
}
function conjugate(v){
  const out = {};
  for (const p of PERS){
    const c = conjParts(v, p);
    out[p.id] = c.base + c.end;
    if (c.merged) out.merged = true;
  }
  return out;
}
function verbInf(v){ return String(v.fr || '').replace(/\s*\(.*\)\s*$/, '').trim(); }
const PC_PLURAL = { '3mp': 'ils ont ', '3fp': 'elles ont ', '2mp': 'vous avez ', '2fp': 'vous avez ', '1p': 'nous avons ' };
const PC_TAG = { '2m': ' (garçon)', '2f': ' (fille)', '3md': ' (eux deux)', '3fd': ' (elles deux)', '2d': ' (vous deux)',
  '3mp': ' (trois ou plus)', '3fp': ' (trois ou plus)', '2mp': ' (garçons ou mixte, trois ou plus)', '2fp': ' (filles, trois ou plus)' };
/* In French the dual reads like the plural: « ils ont écrit » (eux deux). */
const DUAL_SRC = { '3md': '3mp', '3fd': '3fp', '2d': '2mp' };
function pcText(v, pid){
  const pc = v.pc || {};
  if (pc[pid]) return pc[pid];
  if (DUAL_SRC[pid]) return pcText(v, DUAL_SRC[pid]);
  /* Plural not written yet: derive it from "il a …" (verbs with avoir only). */
  const m = PC_PLURAL[pid] && /^il a (.+)$/.exec(pc['3m'] || '');
  return m ? PC_PLURAL[pid] + m[1] : '';
}
function pcLabel(v, pid){
  const t = pcText(v, pid); if (!t) return '';
  return t + (PC_TAG[pid] || '');
}
function pickOthers(all, keep, n){ return shuffle(all.filter(x => x !== keep)).slice(0, n); }
const PARTICLES = ['فِي', 'عَلَى', 'عَنْ', 'مِنْ', 'إِلَى'];
const SUN_LETTERS = 'تثدذرزسشصضطظلن';
function withAl(stem){
  /* Add the article ال ; a "sun" letter takes a chadda (الدَّارِ), a "moon" letter does not (الْكِتَابِ). */
  const first = stem[0];
  return SUN_LETTERS.includes(first) ? 'ال' + first + '\u0651' + stem.slice(1) : 'ال\u0652' + stem;
}
function frDef(n){
  const vowel = /^[aeiouyhàâäéèêëîïôöûü]/i.test(n.noun);
  return (vowel ? 'l’' : n.fem ? 'la ' : 'le ') + n.noun;
}

/* Une leçon de la classe, ou une leçon en avance : celle-ci n'est dans aucune liste, seulement ouverte par son lien. */
function lessonById(id){ return grammarLessons().find(x => x.id === id) || avLesson(id); }
function grammarLessons(){ return (state.grammar && state.grammar.lessons) || []; }
/* noPoss : nom à ne pas mettre au possessif dans les exercices (« ma mort », « ma fois »…). */
function grammarNouns(){ return state.words.filter(w => w.type === 'nom' && !w.noPoss && frNoun(w)); }
/* Verbes des exercices : seulement ceux dont la conjugaison est donnée (pc). Les verbes irréguliers du vocabulaire
   (كَانَ / يَكُونُ, أَحَبَّ / يُحِبُّ…) restent des cartes de vocabulaire, sans exercice de conjugaison. */
function grammarVerbs(){ return state.words.filter(w => w.type === 'verbe' && w.pc && w.pc['3m']).concat((state.grammar && state.grammar.verbs) || []); }
function grammarExtraNouns(lid){ return ((state.grammar && state.grammar.nouns) || []).filter(n => frNoun(n) && (!n.lessons || n.lessons.includes(lid))); }
function lookupItem(id){
  const g = state.grammar || {};
  return state.words.find(w => w.id === id) || (g.verbs || []).find(v => v.id === id) || (g.nouns || []).find(n => n.id === id) || null;
}
function capFirst(t){ return t.charAt(0).toUpperCase() + t.slice(1); }

/* ---- pronouns attached to a verb (lesson "attaches") ---- */
/* Model verb, in the past (the present has not been taught yet): أَخْرَجَ = il a fait sortir. */
const MODEL_VERB = 'أَخْرَجَ';
const MODEL_VERB_FR = '(أَخْرَجَ = il a fait sortir)';
const CLASSE = { noun: 'classe', fem: true };
const OBJ_IDS = POSS_SETS.attaches;
/* After a kasra, هُ / هُمْ / هُنَّ become هِ / هِمْ / هِنَّ: مِنْ فَصْلِهِ. */
const GEN_HARMONY = { '3m': 'هِ', '3mp': 'هِمْ', '3fp': 'هِنَّ' };
function attLabel(pid){ return pid === '2p' ? 'votre, vos (garçons ou groupe mixte)' : (POSS.find(x => x.id === pid) || {}).label || ''; }
/* « il l’a fait sortir (lui) », « il m’a fait sortir », « il les a fait sortir (eux) »… */
const OBJ_ELIDED = { le: 'l’', la: 'l’', te: 't’', me: 'm’' };
const OBJ_PAST_TAG = { '3m': ' (lui)', '3f': ' (elle)' };
function objPast(pid){ const o = OBJ[pid]; return (OBJ_ELIDED[o.fr] || o.fr + ' ') + 'a fait sortir'; }
function objFr(pid){ return 'il ' + objPast(pid) + (OBJ_PAST_TAG[pid] || OBJ[pid].tag); }
function agreePP(pp, fem, pl){ return pp + (fem ? 'e' : '') + (pl && !/s$/.test(pp + (fem ? 'e' : '')) ? 's' : ''); }
function pastObjFr(v, pid){
  const m = /^il a (.+)$/.exec(pcText(v, '3m')); if (!m) return '';
  const pp = m[1];
  return { '3m': 'il l’a ' + agreePP(pp, false, false) + ' (lui)', '3f': 'il l’a ' + agreePP(pp, true, false) + ' (elle)',
    '3mp': 'il les a ' + agreePP(pp, false, true) + ' (eux)', '3fp': 'il les a ' + agreePP(pp, true, true) + ' (elles)' }[pid] || '';
}
function attachedVerbQuestions(app){
  const ids = OBJ_IDS;
  const form = pid => MODEL_VERB + OBJ[pid].suf;
  const whyOf = pid => 'ـ' + OBJ[pid].suf + ' collé au verbe = « ' + OBJ[pid].fr + ' »' + (pid === '1' ? ' (avec un verbe, on écrit ـنِي et non ـي).' : '.');
  for (const pid of ids){
    const others = n => pickOthers(ids, pid, n);
    const reveal = { base: MODEL_VERB, end: OBJ[pid].suf, fr: objFr(pid) };
    app.push({ kind: 'att-verb-mean', key: 'avm:' + pid, word: 'akhraj', promptAr: form(pid), prompt: 'Que veut dire ce mot ? ' + MODEL_VERB_FR,
      choices: shuffle([{ text: objFr(pid), ok: true }].concat(others(3).map(o => ({ text: objFr(o), ok: false })))), why: whyOf(pid), reveal });
    app.push({ kind: 'att-verb-build', key: 'avb:' + pid, word: 'akhraj', prompt: 'Comment dit-on « ' + objFr(pid) + ' » ?',
      choices: shuffle([{ text: form(pid), ok: true, ar: true }].concat((pid === '1' ? [MODEL_VERB.replace(/\u064E$/, '\u0650') + 'ي'].concat(others(2).map(form)) : others(3).map(form)).map(t => ({ text: t, ok: false, ar: true })))),
      why: whyOf(pid), reveal });
    const tiles = [pid].concat(others(3));
    app.push({ kind: 'att-verb-tiles', key: 'avt:' + pid, word: 'akhraj', tiles: true, stem: MODEL_VERB, prompt: 'Complète pour dire « ' + objFr(pid) + ' ».',
      choices: ids.filter(o => tiles.includes(o)).map(o => ({ text: 'ـ' + OBJ[o].suf, ok: o === pid, ar: true })).concat(pid === '1' ? [{ text: 'ـي', ok: false, ar: true }] : []),
      why: whyOf(pid), reveal });
    /* Same pronoun, noun or verb: possessive or object? */
    const P = POSS.find(x => x.id === pid);
    const onNoun = Math.random() < 0.5;
    const nounMeaning = attLabel(pid), verbMeaning = OBJ[pid].fr + OBJ[pid].tag;
    const otherMeanings = others(2).map(o => onNoun ? attLabel(o) : OBJ[o].fr + OBJ[o].tag);
    const kForm = onNoun ? 'كِتَابُ' + POSS.find(x => x.id === pid).end.slice(1) : form(pid);
    const kNoun = pid === '1' ? 'كِتَابِي' : kForm;
    app.push({ kind: 'att-kind', key: 'ak:' + pid + (onNoun ? 'n' : 'v'), word: 'kind', promptAr: onNoun ? kNoun : kForm,
      prompt: 'Que veut dire le pronom collé à ce ' + (onNoun ? 'nom (كِتَابٌ = un livre)' : 'verbe ' + MODEL_VERB_FR) + ' ?',
      choices: shuffle([{ text: onNoun ? nounMeaning : verbMeaning, ok: true }, { text: onNoun ? verbMeaning : nounMeaning, ok: false }].concat(otherMeanings.map(t => ({ text: t, ok: false })))),
      why: onNoun ? 'Avec un nom, le pronom est un possessif : ' + nounMeaning + '.' : 'Avec un verbe, le pronom est un complément : ' + verbMeaning + '.',
      reveal: onNoun ? { base: pid === '1' ? 'كِتَابِ' : 'كِتَابُ', end: pid === '1' ? 'ي' : POSS.find(x => x.id === pid).end.slice(1), fr: frPoss({ noun: 'livre', fem: false }, pid) } : reveal });
    /* The book's exercise, in the past: أَخْرَجَهُ مِنْ فَصْلِهِ */
    const gen = GEN_HARMONY[pid] || (pid === '1' ? 'ي' : POSS.find(x => x.id === pid).pron);
    const sentence = form(pid) + ' مِنْ فَصْلِ' + gen;
    const frS = id => 'Il ' + objPast(id) + ' de ' + frPoss(CLASSE, id) + (OBJ_PAST_TAG[id] || OBJ[id].tag) + '.';
    app.push({ kind: 'att-phrase', key: 'ap:' + pid, word: 'fasl', promptAr: sentence, prompt: 'Que veut dire cette phrase ? (فَصْلٌ = une classe)',
      choices: shuffle([{ text: frS(pid), ok: true }].concat(others(3).map(o => ({ text: frS(o), ok: false })))),
      why: 'Avec le verbe, ـ' + OBJ[pid].suf + ' = ' + OBJ[pid].fr + ' ; avec le nom, ' + frPoss(CLASSE, pid) + '.' + (GEN_HARMONY[pid] ? ' Après le kasra de فَصْلِ, ـهُ devient ـهِ.' : ''),
      reveal: { base: form(pid) + ' مِنْ فَصْلِ', end: gen, fr: frS(pid) } });
  }
  /* Vocabulary verbs (past) with "him / her / them" */
  for (const v of grammarVerbs().filter(x => x.trans)){
    const ids3 = ['3m', '3f', '3mp', '3fp'];
    if (!pastObjFr(v, '3m')) continue;
    for (const pid of ids3){
      const f = v.ar + OBJ[pid].suf;
      const reveal = { base: v.ar, end: OBJ[pid].suf, fr: pastObjFr(v, pid) };
      const why = 'ـ' + OBJ[pid].suf + ' collé au verbe = « ' + OBJ[pid].fr + ' »' + OBJ[pid].tag + '.';
      app.push({ kind: 'att-pverb-mean', key: 'apm:' + v.id + pid, word: v.id, promptAr: f, prompt: 'Que veut dire ce mot ? (' + v.ar + ' = ' + verbInf(v) + ')',
        choices: shuffle(ids3.map(o => ({ text: pastObjFr(v, o), ok: o === pid }))), why, reveal });
      app.push({ kind: 'att-pverb-build', key: 'apb:' + v.id + pid, word: v.id, prompt: 'Comment dit-on « ' + pastObjFr(v, pid) + ' » ?',
        choices: shuffle(ids3.map(o => ({ text: v.ar + OBJ[o].suf, ok: o === pid, ar: true }))), why, reveal });
    }
  }
}

/* ---- the verbal sentence (lesson "phrase"): verb, subject (ـُ / ـٌ), object (ـَ / ـً) ---- */
const CASE_MARK = { u: 'ُ', a: 'َ', i: 'ِ' };
function nounCase(w, def, c){
  const stem = stripEnd(w.ar);
  if (def) return withAl(stem) + CASE_MARK[c];
  return c === 'a' ? tanwinAn(stem) : stem + (c === 'u' ? 'ٌ' : 'ٍ');
}
function verbFor(v, fem, next){
  if (!fem) return v.ar;
  let f = conjugate(v)['3f'];
  if (next && next.startsWith('ال')) f = f.replace(/ْ$/, 'ِ');
  return f;
}
function frNounPhrase(n, def){ return def ? frDef(n) : (n.fem ? 'une ' : 'un ') + n.noun; }
function frSentence(sn, sd, v, on, od){
  return capFirst(frNounPhrase(sn, sd)) + ' ' + pcText(v, sn.fem ? '3f' : '3m').replace(/^(il|elle)\s+/, '') + (on ? ' ' + frNounPhrase(on, od) : '') + '.';
}
function phraseQuestions(app){
  const frames = (state.grammar && state.grammar.sentences) || [];
  frames.forEach((f, fi) => {
    const v = lookupItem(f.verb), sw = lookupItem(f.subj), ow = f.obj ? lookupItem(f.obj) : null;
    if (!v || !sw || (f.obj && !ow)) return;
    const sn = frNoun(sw), on = ow ? frNoun(ow) : null;
    if (!sn || (ow && !on) || !pcText(v, sn.fem ? '3f' : '3m')) return;
    const combos = ow ? [[true, true], [false, false], [true, false], [false, true]] : [[true, null], [false, null]];
    const word = 'ph' + fi;
    for (const [sd, od] of combos){
      const id = fi + (sd ? 'D' : 'I') + (ow ? (od ? 'D' : 'I') : '');
      const S = nounCase(sw, sd, 'u'), O = ow ? nounCase(ow, od, 'a') : '';
      const V = verbFor(v, sn.fem, S);
      const words = [{ ar: V, role: 'v' }, { ar: S, role: 's' }].concat(ow ? [{ ar: O, role: 'o' }] : []);
      const fr = frSentence(sn, sd, v, on, od);
      const reveal = { svo: words, fr };
      const sWhy = sd ? 'Le sujet a ال : une seule damma (ـُ).' : 'Le sujet n’a pas ال : tanwîn ـٌ (« -un »).';
      const oStem = ow ? stripEnd(ow.ar) : '';
      const oWhy = ow ? (od ? 'Le complément a ال : une seule fatha (ـَ).' : 'Le complément n’a pas ال : tanwîn ـً (« -an »)' + (oStem.endsWith('ة') ? ', sans alif après ة.' : ', écrit avec un alif.')) : '';
      app.push({ kind: 'ph-subj', key: 'ps:' + id, word, tiles: true, sentence: true, before: V + ' ', stem: sd ? withAl(stripEnd(sw.ar)) : stripEnd(sw.ar), after: ow ? ' ' + O : '',
        prompt: 'Quelle terminaison pour le sujet ? « ' + fr + ' »',
        choices: ['ـُ', 'ـٌ', 'ـَ', 'ـً', 'ـِ'].map(t => ({ text: t, ok: t === (sd ? 'ـُ' : 'ـٌ'), ar: true })), why: sWhy, reveal });
      /* Build: French → Arabic, the distractors swap or break the endings */
      const wrongs = ow
        ? [[V, nounCase(sw, sd, 'a'), nounCase(ow, od, 'u')], [V, nounCase(sw, sd, 'a'), O], [V, S, nounCase(ow, od, 'u')], [V, nounCase(sw, !sd, 'u'), nounCase(ow, !od, 'a')]]
        : [[V, nounCase(sw, sd, 'a')], [V, nounCase(sw, sd, 'i')], [V, nounCase(sw, !sd, 'u')]].concat(sn.fem ? [[v.ar, S]] : []);
      const right = words.map(w => w.ar).join(' ');
      const wrongTexts = shuffle(wrongs.map(x => x.join(' ')).filter((t, i, a) => t !== right && a.indexOf(t) === i)).slice(0, 3);
      app.push({ kind: 'ph-build', key: 'pb:' + id, word, prompt: 'Comment dit-on « ' + fr + ' » ?',
        choices: shuffle([{ text: right, ok: true, ar: true }].concat(wrongTexts.map(t => ({ text: t, ok: false, ar: true })))),
        why: ow ? sWhy + ' ' + oWhy : sWhy, reveal });
      if (!ow) continue;
      app.push({ kind: 'ph-obj', key: 'po:' + id, word, tiles: true, sentence: true, before: V + ' ' + S + ' ', stem: od ? withAl(oStem) : oStem, after: '',
        prompt: 'Quelle terminaison pour le complément ? « ' + fr + ' »',
        choices: ['ـُ', 'ـٌ', 'ـَ', oStem.endsWith('ة') ? 'ـً' : 'ـًا', 'ـِ'].map((t, i) => ({ text: t, ok: od ? i === 2 : i === 3, ar: true })), why: oWhy, reveal });
      /* Meaning, sometimes with the object placed before the subject */
      const vos = Math.random() < 0.4;
      const V2 = vos ? verbFor(v, sn.fem, O) : V;
      const shown = vos ? [{ ar: V2, role: 'v' }, { ar: O, role: 'o' }, { ar: S, role: 's' }] : words;
      const cands = [frSentence(on, od, v, sn, sd), frSentence(sn, !sd, v, on, od), frSentence(sn, sd, v, on, !od), frSentence(on, !od, v, sn, !sd)];
      const meanWrong = [cands[0]].concat(shuffle(cands.slice(1))).filter((t, i, a) => t !== fr && a.indexOf(t) === i).slice(0, 3);
      app.push({ kind: 'ph-mean', key: 'pm:' + id + (vos ? 'r' : ''), word, promptAr: shown.map(w => w.ar).join(' '), prompt: 'Que veut dire cette phrase ?',
        choices: shuffle([{ text: fr, ok: true }].concat(meanWrong.map(t => ({ text: t, ok: false })))),
        why: S + ' porte ' + (sd ? 'la damma' : 'le tanwîn ـٌ') + ' : c’est le sujet' + (vos ? ', même placé en dernier.' : '.'),
        reveal: { svo: shown, fr } });
      const role = Math.random() < 0.5 ? 's' : 'o';
      app.push({ kind: 'ph-role', key: 'pr:' + id + role + (vos ? 'r' : ''), word, promptAr: shown.map(w => w.ar).join(' '),
        prompt: role === 's' ? 'Quel mot est le sujet (celui qui fait l’action) ?' : 'Quel mot est le complément (ce qui subit l’action) ?',
        choices: shuffle(shown.map(w => ({ text: w.ar, ok: w.role === role, ar: true }))),
        why: role === 's' ? S + ' porte ' + (sd ? 'une damma (ـُ)' : 'le tanwîn ـٌ') + ' : c’est le sujet.' : O + ' porte ' + (od ? 'une fatha (ـَ)' : 'le tanwîn ـً') + ' : c’est le complément.',
        reveal: { svo: shown, fr } });
    }
  });
}

/* ---- the present (lesson "present"): one of يَـ تَـ أَ نَـ, then the verb ---- */
const PRES_P = [
  { id: '3m', letter: 'ي', label: 'il', pron: 'هُوَ' },
  { id: '3f', letter: 'ت', label: 'elle', pron: 'هِيَ' },
  { id: '2m', letter: 'ت', label: 'tu (garçon)', pron: 'أَنْتَ' },
  { id: '2f', letter: 'ت', label: 'tu (fille)', pron: 'أَنْتِ', ina: true },
  { id: '1',  letter: 'أ', label: 'je', pron: 'أَنَا' },
  { id: '1p', letter: 'ن', label: 'nous', pron: 'نَحْنُ' }
];
const PRES_LETTERS = ['ي', 'ت', 'أ', 'ن'];
const PRES_WHO = { 'ي': 'il (l’absent)', 'ت': 'elle, ou tu (garçon)', 'أ': 'je', 'ن': 'nous', 'ina': 'tu (fille)' };
const VOWEL_NAME = { 'َ': 'une fatha (ـَ)', 'ُ': 'une damma (ـُ)', 'ِ': 'une kasra (ـِ)' };
function presOk(v){ return !!(v && v.pres && v.pr && /^ي[َُ]/.test(v.pres)); }
function presParts(v, pid){
  /* يَكْتُبُ = prefix يَ + كْتُبُ. The prefix letter changes with the person, its vowel stays (يُخْرِجُ → أُخْرِجُ).
     With أَنَا, the prefix أَ and a hamza starting the root merge: يَأْكُلُ → آكُلُ. */
  if (!presOk(v)) return null;
  const P = PRES_P.find(x => x.id === pid); if (!P) return null;
  const vowel = v.pres[1], rest = v.pres.slice(2);
  if (P.letter === 'أ' && rest.startsWith('أْ')) return { pre: 'آ', base: rest.slice(2), merged: true, vowel };
  /* Tu (fille): تَكْتُبِينَ, the final damma becomes ـِينَ. */
  if (P.ina) return { pre: P.letter + vowel, base: rest.replace(/\u064F$/, '\u0650'), end: 'ينَ', vowel };
  return { pre: P.letter + vowel, base: rest, vowel };
}
function presForm(v, pid){ const c = presParts(v, pid); return c ? c.pre + c.base + (c.end || '') : ''; }
function presFr(v, pid){ const pr = v.pr || {}; return pr[pid] || (pid === '2f' ? pr['2m'] || '' : ''); }
function presLabel(v, pid){ return presFr(v, pid) + (pid === '2m' ? ' (garçon)' : pid === '2f' ? ' (fille)' : ''); }
function presWhy(v, P, c){
  if (c.merged) return 'Avec أَنَا, le préfixe أَ et le أْ de la racine se fondent en آ : ' + c.pre + c.base + '.';
  if (P.ina) return 'Pour « tu (fille) » (أَنْتِ) : préfixe ' + c.pre + 'ـ et terminaison ـِينَ.';
  return 'Préfixe ' + c.pre + (P.letter === 'أ' ? '' : 'ـ') + ' pour « ' + P.label + ' » (' + P.pron + ').' + (P.letter === 'ت' ? ' تَـ sert aussi bien pour « elle » que pour « tu ».' : '');
}
function presentQuestions(app){
  for (const v of grammarVerbs().filter(presOk)){
    const inf = verbInf(v);
    const formOf = L => presForm(v, PRES_P.find(x => x.letter === L).id);
    const meaningOf = L => L === 'ت' ? v.pr['3f'] + ', ou ' + presLabel(v, '2m') : L === 'ina' ? presLabel(v, '2f') : v.pr[PRES_P.find(x => x.letter === L).id];
    const hint = ' (au passé : ' + v.ar + ')';
    for (const P of PRES_P){
      if (!presFr(v, P.id)) continue;
      const c = presParts(v, P.id); const form = presForm(v, P.id);
      const L = P.ina ? 'ina' : P.letter;
      const reveal = { pre: c.pre, base: c.base, end: c.end || '', fr: presLabel(v, P.id) };
      const why = presWhy(v, P, c);
      /* Four different forms to choose from; tu (fille) is opposed to elle / tu (garçon). */
      const set = P.ina ? ['ina', 'ت', 'ي', 'أ'] : PRES_LETTERS;
      const formL = x => x === 'ina' ? presForm(v, '2f') : formOf(x);
      app.push({ kind: 'pres-build', key: 'prb:' + v.id + P.id, word: v.id, prompt: 'Comment dit-on « ' + presLabel(v, P.id) + ' » ?' + hint,
        choices: shuffle(set.map(x => ({ text: formL(x), ok: x === L, ar: true }))), why, reveal });
      if (!c.merged){
        app.push({ kind: 'pres-tiles', key: 'prt:' + v.id + P.id, word: v.id, tiles: true, prefix: true, stem: c.base + (c.end || ''),
          prompt: 'Complète pour dire « ' + presLabel(v, P.id) + ' ».',
          choices: PRES_LETTERS.map(x => ({ text: x + c.vowel + (x === 'أ' ? '' : 'ـ'), ok: x === P.letter, ar: true })), why, reveal });
      }
      if (P.id === '2m') continue;
      /* One question per form: who, and what it means (a past form of the same person as a trap). */
      const rv = P.id === '3f' ? { pre: c.pre, base: c.base, fr: meaningOf(L) } : reveal;
      const whoSet = P.ina ? ['ina', 'ت', 'ي', 'أ'] : PRES_LETTERS;
      app.push({ kind: 'pres-who', key: 'prw:' + v.id + L, word: v.id, promptAr: form, prompt: 'Qui fait l’action ?',
        choices: shuffle(whoSet.map(x => ({ text: PRES_WHO[x], ok: x === L }))), why, reveal: rv });
      const past = pcLabel(v, P.id) || pcText(v, P.id);
      const others = shuffle(whoSet.filter(x => x !== L)).slice(0, past ? 2 : 3).map(x => ({ text: meaningOf(x), ok: false }));
      app.push({ kind: 'pres-mean', key: 'prm:' + v.id + L, word: v.id, promptAr: form, prompt: 'Que veut dire ce mot ?',
        choices: shuffle([{ text: meaningOf(L), ok: true }].concat(others, past ? [{ text: past, ok: false }] : [])),
        why: why + ' Le présent commence par un préfixe ; le passé, lui, n’en a pas.', reveal: rv });
    }
    /* The vowel of the 3rd letter, learnt with each verb. */
    const rest = v.pres.slice(2);
    const m = /^(.)ْ(.)([َُِ])(.)ُ$/.exec(rest);
    if (m){
      const pv = v.pres[1];
      const variants = ['َ', 'ُ', 'ِ'].filter(x => x !== m[3]).map(x => 'ي' + pv + m[1] + 'ْ' + m[2] + x + m[4] + 'ُ');
      variants.push('ي' + (pv === 'َ' ? 'ُ' : 'َ') + rest);
      app.push({ kind: 'pres-vowel', key: 'prv:' + v.id, word: v.id, prompt: 'Comment dit-on « ' + v.pr['3m'] + ' » ?' + hint,
        choices: shuffle([{ text: v.pres, ok: true, ar: true }].concat(variants.map(t => ({ text: t, ok: false, ar: true })))),
        why: 'La 3e lettre de ' + v.pres + ' prend ' + VOWEL_NAME[m[3]] + ' : cette voyelle s’apprend avec chaque verbe. Le préfixe a une fatha, car ' + v.ar + ' n’a que 3 lettres.',
        reveal: { pre: v.pres.slice(0, 2), base: rest, fr: v.pr['3m'] + ' (' + inf + ')' } });
    }
  }
}

function buildGrammarPool(lesson, opts){
  const want = id => lesson === 'all' || lesson === id || (String(lesson).startsWith('sec:') && lessonSection(id) === lesson.slice(4));
  const num = lesson === 'passe' ? (opts && opts.num) || 'all' : 'all';
  const rules = ((state.grammar && state.grammar.rules) || []).concat(avLesson(lesson) ? AV.d.regles || [] : []).filter(r => want(r.lesson) && (num === 'all' || (r.num || 's') === num || r.num === 'all')).map(r => ({
    kind: 'rule', key: 'rule:' + (r.cle || r.q), prompt: r.q, promptAr: r.phrase || '',
    choices: shuffle([{ text: r.a, ok: true, ar: !!r.ar }].concat(r.wrong.map(t => ({ text: t, ok: false, ar: !!r.ar })))),
    why: r.why || '', lesson: r.lesson
  }));
  const app = [];
  /* Every question remembers its lesson: used for the mastery shown in Progrès. */
  let curL = null, curN = 0;
  const endTag = () => { if (curL) for (let i = curN; i < app.length; i++) if (!app[i].lesson) app[i].lesson = curL; curL = null; };
  const beginTag = lid => { endTag(); curL = lid; curN = app.length; };
  const nouns = grammarNouns();
  const possFor = (lid, list) => {
    const set = POSS.filter(p => POSS_SETS[lid].includes(p.id));
    for (const w of list){
      const n = frNoun(w); const stem = attachStem(stripEnd(w.ar));
      const [b, l] = splitLast(stem);
      const ctx = p => possCtx(p.id, lid);
      const lab = p => lid === 'attaches' ? attLabel(p.id) : p.label;
      for (const p of set){
        const form = stem + p.end, fr = frPoss(n, p.id);
        const reveal = { base: b, end: l + p.end, fr: fr + ctx(p) };
        app.push({ kind: 'poss-build', key: 'pb:' + w.id + p.id, word: w.id,
          prompt: 'Comment dit-on « ' + fr + ' »' + ctx(p) + ' ?',
          choices: shuffle([{ text: form, ok: true, ar: true }].concat(pickOthers(set, p, 3).map(o => ({ text: stem + o.end, ok: false, ar: true })))),
          why: p.pron + ' = ' + lab(p) + '.', reveal });
        app.push({ kind: 'poss-mean', key: 'pm:' + w.id + p.id, word: w.id, promptAr: form, prompt: 'Que veut dire ce mot ?',
          choices: shuffle([{ text: fr + ctx(p), ok: true }].concat(pickOthers(set.filter(o => frPoss(n, o.id) + ctx(o) !== fr + ctx(p)), p, 3).map(o => ({ text: frPoss(n, o.id) + ctx(o), ok: false })))),
          why: p.pron + ' = ' + lab(p) + '.', reveal });
        const tileSet = set.length > 5 ? [p].concat(pickOthers(set, p, 4)) : set;
        app.push({ kind: 'poss-tiles', key: 'pt:' + w.id + p.id, word: w.id, tiles: true, stem,
          prompt: 'Complète pour dire « ' + fr + ' »' + ctx(p) + '.',
          choices: set.filter(o => tileSet.includes(o)).map(o => ({ text: o.tile, ok: o === p, ar: true })),
          why: p.pron + ' = ' + lab(p) + '.', reveal });
      }
      if (w.plural && n.plural && lid === 'pronoms'){
        const pstem = attachStem(stripEnd(w.plural)); const [pb, pl] = splitLast(pstem);
        for (const p of set){
          const form = pstem + p.end, fr = frPoss(n, p.id, true);
          app.push({ kind: 'poss-plural', key: 'pp:' + w.id + p.id, word: w.id, promptAr: form, prompt: 'Que veut dire ce mot ? (' + w.plural + ' est le pluriel de ' + w.ar + ')',
            choices: shuffle([{ text: fr + p.ctx, ok: true }].concat([frNoun(w) && frPoss(n, p.id, false) + p.ctx].concat(pickOthers(set, p, 2).map(o => frPoss(n, o.id, true) + o.ctx)).map(t => ({ text: t, ok: false })))),
            why: 'Le nom est au pluriel, donc le pronom s’accorde : ' + fr + '.', reveal: { base: pb, end: pl + p.end, fr: fr + p.ctx } });
        }
      }
    }
  };
  beginTag('pronoms');
  if (want('pronoms')) possFor('pronoms', nouns);
  beginTag('attaches');
  if (want('attaches')){
    possFor('attaches', nouns.concat(grammarExtraNouns('attaches')));
    attachedVerbQuestions(app);
  }
  beginTag('nom');
  if (want('nom')){
    const others = grammarVerbs().map(v => v.ar).concat(PARTICLES);
    for (const w of nouns){
      const n = frNoun(w); const stem = stripEnd(w.ar); const [b, l] = splitLast(stem);
      const def = frDef(n); const al = 'بِ' + withAl(stem);
      const [ab, alast] = splitLast(al);
      const inWhy = 'Après بِ, le nom indéfini se termine par « -in » (ـٍ).';
      const alWhy = 'Avec ال, le nom perd son tanwîn : il se termine par « -i » (ـِ) et non « -in ».';
      app.push({ kind: 'prep-build', key: 'nb:' + w.id, word: w.id, prompt: 'Comment dit-on « avec ' + w.fr + ' » ?',
        choices: shuffle([{ text: 'بِ' + stem + '\u064D', ok: true, ar: true }, { text: 'بِ' + stem + '\u064C', ok: false, ar: true }, { text: 'بِ' + tanwinAn(stem), ok: false, ar: true }, { text: stem + '\u064D', ok: false, ar: true }]),
        why: inWhy, reveal: { pre: 'بِ', base: b, end: l + '\u064D', fr: 'avec ' + w.fr } });
      app.push({ kind: 'prep-tiles', key: 'nt:' + w.id, word: w.id, tiles: true, stem: 'بِ' + stem, prompt: 'Complète pour dire « avec ' + w.fr + ' ».',
        choices: [['ـٍ', true], ['ـٌ', false], ['ـً', false], ['ـْ', false]].map(([t, ok]) => ({ text: t, ok, ar: true })),
        why: inWhy, reveal: { pre: 'بِ', base: b, end: l + '\u064D', fr: 'avec ' + w.fr } });
      const tw = [['\u064C', '« -un »'], [tanwinAn(stem).slice(stem.length), '« -an »'], ['\u064D', '« -in »']][Math.floor(Math.random() * 3)];
      app.push({ kind: 'noun-spot', key: 'ns:' + w.id, word: w.id, prompt: 'Lequel de ces mots est forcément un nom ?',
        choices: shuffle([{ text: stem + tw[0], ok: true, ar: true }].concat(pickOthers(others, null, 3).map(t => ({ text: t, ok: false, ar: true })))),
        why: stem + tw[0] + ' porte un tanwîn : seuls les noms le portent.', reveal: { base: b, end: l + tw[0], fr: w.fr } });
      app.push({ kind: 'tanwin-sound', key: 'nw:' + w.id, word: w.id, promptAr: stem + tw[0], prompt: 'Comment entend-on la fin de ce mot ?',
        choices: shuffle(['« -un »', '« -an »', '« -in »', '« -u »'].map(t => ({ text: t, ok: t === tw[1] }))),
        why: 'ـٌ se lit « -un », ـً « -an » et ـٍ « -in » : c’est le tanwîn.', reveal: { base: b, end: l + tw[0], fr: w.fr } });
      app.push({ kind: 'al-build', key: 'na:' + w.id, word: w.id, prompt: 'Comment dit-on « avec ' + def + ' » ?',
        choices: shuffle([{ text: al + '\u0650', ok: true, ar: true }, { text: al + '\u064D', ok: false, ar: true }, { text: 'بِ' + stem + '\u064D', ok: false, ar: true }, { text: al + '\u064F', ok: false, ar: true }]),
        why: alWhy, reveal: { base: ab, end: alast + '\u0650', fr: 'avec ' + def } });
      app.push({ kind: 'al-mean', key: 'nm:' + w.id, word: w.id, promptAr: al + '\u0650', prompt: 'Que veut dire ce mot ?',
        choices: shuffle([{ text: 'avec ' + def, ok: true }, { text: 'avec ' + w.fr, ok: false }, { text: 'dans ' + def, ok: false }, { text: def.replace(/^./, c => c.toUpperCase()), ok: false }]),
        why: alWhy, reveal: { base: ab, end: alast + '\u0650', fr: 'avec ' + def } });
    }
  }
  beginTag('passe');
  if (want('passe')){
    const num = lesson === 'passe' ? (opts && opts.num) || 'all' : 'all';
    const pers = PERS.filter(p => num === 'all' || p.n === num);
    const whyOf = p => p.id === '3m' ? 'La forme de base correspond à « il ».' : 'Terminaison ' + p.tile + ' pour « ' + p.label + ' » (' + p.pron + ').';
    for (const v of grammarVerbs()){
      const forms = conjugate(v); const inf = verbInf(v);
      for (const p of pers){
        const form = forms[p.id];
        const c = conjParts(v, p);
        const reveal = p.id === '3m' ? { base: form, end: '', fr: pcLabel(v, p.id) || ('il : ' + inf), plain: true } : { base: c.base, end: c.end, fr: pcLabel(v, p.id) || (p.label + ' : ' + inf) };
        const why = whyOf(p);
        /* Distractors: mostly from the same number (singular or plural), so the choice stays meaningful. */
        const others = n => { const same = pickOthers(PERS.filter(o => o.n === p.n), p, n); return same.length >= n ? same : same.concat(pickOthers(PERS.filter(o => o.n !== p.n), null, n - same.length)); };
        const mix = n => shuffle(others(2).concat(pickOthers(PERS.filter(o => o.n !== p.n), null, n - 2)));
        app.push({ kind: 'conj-build', key: 'cb:' + v.id + p.id, word: v.id,
          prompt: 'Conjugue « ' + v.ar + ' » (' + inf + ') au passé avec « ' + p.label + ' ».',
          choices: shuffle([{ text: form, ok: true, ar: true }].concat(mix(3).map(o => ({ text: forms[o.id], ok: false, ar: true })))),
          why, reveal });
        app.push({ kind: 'conj-who', key: 'cw:' + v.id + p.id, word: v.id, promptAr: form, prompt: 'Qui a fait l’action ?',
          choices: shuffle([{ text: p.who, ok: true }].concat(mix(3).map(o => ({ text: o.who, ok: false })))),
          why, reveal });
        if (pcText(v, p.id)){
          const opts3 = mix(3).filter(o => pcText(v, o.id));
          if (opts3.length === 3){
            app.push({ kind: 'conj-mean', key: 'cm:' + v.id + p.id, word: v.id, promptAr: form, prompt: 'Que veut dire ce mot ?',
              choices: shuffle([{ text: pcLabel(v, p.id), ok: true }].concat(opts3.map(o => ({ text: pcLabel(v, o.id), ok: false })))),
              why, reveal });
          }
        }
        if (!forms.merged){
          const set = new Set([p].concat(others(2), pickOthers(PERS.filter(o => o.n !== p.n), null, 2)));
          app.push({ kind: 'conj-tiles', key: 'ct:' + v.id + p.id, word: v.id, tiles: true, stem: verbStem(v.ar),
            prompt: 'Complète pour dire « ' + (pcLabel(v, p.id) || (p.label + ' : ' + inf)) + ' ».',
            choices: PERS.filter(o => set.has(o)).map(o => ({ text: o.tile, ok: o === p, ar: true })),
            why, reveal });
        }
      }
    }
  }
  beginTag('phrase');
  if (want('phrase')) phraseQuestions(app);
  beginTag('present');
  if (want('present')) presentQuestions(app);
  beginTag('lettres');
  if (want('lettres')) lettersQuestions(app);
  beginTag('shamsiyya');
  if (want('shamsiyya')) shamsiyyaQuestions(app, nouns);
  endTag();
  const seen = new Set();
  return { rules, app: app.filter(q => !seen.has(q.key) && seen.add(q.key)) };
}
function sampleGrammar(lesson, count, opts){
  const { rules, app } = buildGrammarPool(lesson, opts);
  const total = Math.min(count, rules.length + app.length);
  const nRules = Math.min(rules.length, Math.max(Math.round(total * 0.3), total - app.length));   /* une leçon sans exercices fabriqués : rien que ses questions */
  const picked = shuffle(rules.slice()).slice(0, nRules);
  const pool = shuffle(app.slice()); const used = new Set();
  for (const q of pool){
    if (picked.length >= total) break;
    if (used.has(q.kind + q.word) && pool.length > total * 2) continue;
    used.add(q.kind + q.word); picked.push(q);
  }
  for (const q of shuffle(app.slice())){ if (picked.length >= total) break; if (!picked.includes(q)) picked.push(q); }
  const out = shuffle(picked);
  for (let i = 1; i < out.length; i++){
    if (out[i].word && out[i].word === out[i - 1].word){
      for (let j = i + 1; j < out.length; j++){ if (out[j].word !== out[i - 1].word){ [out[i], out[j]] = [out[j], out[i]]; break; } }
    }
  }
  return out;
}

function startGrammar(lesson, override){
  const o = state.grammarOpts;
  const L = lesson || gLesson(curSection());
  const queue = override || sampleGrammar(L, o.count === 'all' ? 999 : Number(o.count) || 10, o);
  if (!queue.length){ toast('Pas encore d’exercices pour cette leçon.'); return; }
  const timed = o.mode === 'exam' && L !== 'revue' ? Math.max(3, Number(o.secs) || 10) : 0;
  state.session = { kind: 'grammar', lesson: L, queue, idx: 0, answered: false, picked: -1, correct: 0, mistakes: [], finished: false, startedAt: Date.now(), histId: newId('h'),
    timed, qEnds: 0, times: [], byLesson: {} };
  state.lessonId = null;
  render(); scrollTop();
}
function revealHtml(r){
  if (!r) return '';
  if (r.svo) return '<div class="reveal"><div class="reveal-svo">' + svoWords(r.svo) + '</div><p class="reveal-fr">' + arWrap(r.fr) + '</p></div>';
  return '<div class="reveal"><p class="ar reveal-ar" lang="ar" dir="rtl">' + rowHtml(r) + '</p><p class="reveal-fr">' + esc(r.fr) + '</p></div>';
}
function renderGrammarQ(){
  const s = state.session;
  if (s.finished || s.idx >= s.queue.length){
    if (!s.finished){ s.finished = true; saveSessionRecord(s); }
    return renderGrammarEnd();
  }
  const q = s.queue[s.idx];
  const last = s.idx === s.queue.length - 1;
  const timedOut = s.answered && s.picked < 0;
  const shown = s.answered ? (timedOut ? q.choices.find(c => c.ok) : q.choices[s.picked]) : null;
  const shownCls = shown && shown.ok ? (timedOut ? 'slot-miss' : 'slot-ok') : 'slot-ko';
  let top = '';
  if (q.tiles && s.answered){
    /* Once answered, the word is written in one piece, so that letters join (and لا stays a ligature). */
    const tile = String(shown.text);
    const parts = q.prefix ? [[tile.replace(/ـ$/, ''), shownCls], [q.stem, '']]
      : [[(q.before || '') + q.stem, ''], [tile.replace(/^ـ/, ''), shownCls]];
    top = '<p class="ar big tiles-stem tiles-done' + (q.sentence ? ' sentence' : '') + '" lang="ar" dir="rtl"><span class="w">' + splitHtml(parts) + '</span>' + (q.after && !q.prefix ? ' ' + esc(q.after) : '') + '</p>';
  }
  else if (q.tiles && q.prefix){
    top = '<p class="ar big tiles-stem" lang="ar" dir="rtl"><span class="slot">؟</span><span>' + esc('ـ' + q.stem) + '</span></p>';
  }
  else if (q.tiles){
    const joins = JOINS_NEXT.includes(String(q.stem).replace(HARAKA_RE, '').slice(-1));
    top = '<p class="ar big tiles-stem' + (q.sentence ? ' sentence' : '') + '" lang="ar" dir="rtl"><span>' + esc((q.before || '') + q.stem + (joins ? 'ـ' : '')) + '</span><span class="slot">؟</span>' + (q.after ? '<span>' + esc(q.after) + '</span>' : '') + '</p>';
  }
  else if (q.promptAr) top = '<p class="ar big' + (q.promptAr.includes(' ') ? ' sentence' : '') + '" lang="ar" dir="rtl">' + esc(q.promptAr).replace('…', '<span class="slot trou">' + (s.answered ? esc((q.choices.find(c => c.ok) || {}).text || '') : '؟') + '</span>') + '</p>';
  const label = q.kind === 'rule' ? 'Règle' : q.kind.startsWith('poss') ? 'Pronoms' : q.kind.startsWith('conj') ? 'Conjugaison' : q.kind.startsWith('att') ? 'Pronoms attachés' : q.kind.startsWith('ph') ? 'La phrase verbale' : q.kind.startsWith('pres-') ? 'Le présent' : q.kind.startsWith('let-') ? 'Les lettres' : q.kind.startsWith('sm-') ? 'Solaires et lunaires' : 'Le nom';
  const choices = '<div class="' + (q.tiles ? 'tiles' : 'choices') + '">' + q.choices.map((c, i) => {
    let cls = q.tiles ? 'tile' : 'choice';
    if (s.answered){ if (c.ok) cls += ' right'; else if (i === s.picked) cls += ' wrong'; }
    const txt = '<span class="txt' + (c.ar ? ' ar" lang="ar" dir="rtl' : '') + '">' + (c.ar ? esc(c.text) : arWrap(c.text)) + '</span>';
    return '<button type="button" class="' + cls + '" data-action="gpick" data-i="' + i + '"' + (s.answered ? ' aria-disabled="true"' : '') + '>' + (q.tiles ? '' : '<span class="key">' + (i + 1) + '</span>') + txt + '</button>';
  }).join('') + '</div>';
  let after = '';
  if (s.answered){
    /* Explanation after each question, in training and in the timed exam (the clock restarts on the next one). */
    const ok = !timedOut && q.choices[s.picked] && q.choices[s.picked].ok;
    after = '<p class="feedback ' + (ok ? 'ok' : 'ko') + '">' + (ok ? 'Juste' : timedOut ? 'Temps écoulé' : 'Pas tout à fait') + (q.why ? ' : ' + arWrap(q.why) : '') + '</p>' +
      revealHtml(q.reveal) + (s.lesson === 'revue' && s.note ? '<p class="hint back-hint">' + (s.note.done ? 'Acquis : cette question sort de ta liste.' : s.note.ivl ? 'Elle revient dans ' + s.note.ivl + ' jours.' : 'Elle revient demain.') + '</p>' : '') +
      '<div class="after"><button type="button" class="btn primary big" id="nextQ" data-action="gnext">' + (last ? 'Voir le résultat' : 'Question suivante') + '</button>' + askLink('ask-q') + reportLink('report-q') + '</div>';
  }
  const clock = s.timed ? '<div class="qtimer' + (s.answered ? ' stopped' : '') + '" aria-hidden="true"><span id="qTimerBar"></span></div>' : '';
  setView('<section class="session">' +
    sessionTop((s.timed ? '<span class="qtime" id="qTimeN">' + (s.answered ? '' : Math.ceil(qLeft(s) / 1000) + ' s') + '</span> ' : '') + 'Question ' + (s.idx + 1) + ' sur ' + s.queue.length) +
    progressBar(s.idx / s.queue.length * 100) + clock +
    '<div class="sheet card still compact gram-card">' +
      '<p class="sheet-meta"><span>' + label + '</span><span>' + (s.timed ? 'Examen' : '') + '</span></p>' +
      '<div class="face front">' + top + '<p class="gram-q">' + arWrap(q.prompt) + '</p></div>' +
    '</div>' + choices + after +
    '</section>');
  if (s.timed && !s.answered) startQTimer(s);
}
/* ---- timed exam: a time limit for each question ---- */
let qTimer = null;
function qLeft(s){ return s.qEnds ? Math.max(0, s.qEnds - Date.now()) : s.timed * 1000; }
function startQTimer(s){
  clearInterval(qTimer);
  if (!s.qEnds) s.qEnds = Date.now() + s.timed * 1000;
  const tick = () => {
    if (state.session !== s || s.answered || s.finished){ clearInterval(qTimer); qTimer = null; return; }
    const left = qLeft(s);
    const bar = $('#qTimerBar'); if (bar){ bar.style.width = (left / (s.timed * 1000) * 100).toFixed(1) + '%'; bar.classList.toggle('hurry', left < 3000); }
    const n = $('#qTimeN'); if (n) n.textContent = Math.ceil(left / 1000) + ' s';
    if (!left){ clearInterval(qTimer); qTimer = null; gtimeout(); }
  };
  tick(); qTimer = setInterval(tick, 100);
}
function gcount(s, q, ok){
  const lid = q.lesson || (String(s.lesson).startsWith('sec:') || String(s.lesson).startsWith('verb:') ? '' : s.lesson);
  if (!lid || lid === 'all') return;
  const b = s.byLesson[lid] = s.byLesson[lid] || { ok: 0, n: 0 };
  b.n++; if (ok) b.ok++;
}
function gtimeout(){
  const s = state.session; if (!s || s.kind !== 'grammar' || s.answered) return;
  const q = s.queue[s.idx];
  s.answered = true; s.picked = -1; s.times.push(s.timed * 1000);
  s.mistakes.push(Object.assign({}, q, { timedOut: true }));
  gcount(s, q, false); s.note = gramNote(q, false);
  renderSession();
  const n = $('#nextQ'); if (n) n.focus({ preventScroll: true });
}
function gpick(i){
  const s = state.session; if (!s || s.kind !== 'grammar' || s.answered) return;
  const q = s.queue[s.idx]; if (!q.choices[i]) return;
  if (s.timed){ clearInterval(qTimer); qTimer = null; s.times.push(Math.min(s.timed * 1000, Date.now() - (s.qEnds - s.timed * 1000))); }
  s.answered = true; s.picked = i;
  if (q.choices[i].ok) s.correct++; else s.mistakes.push(q);
  gcount(s, q, q.choices[i].ok); s.note = gramNote(q, q.choices[i].ok);
  renderSession();
  const n = $('#nextQ'); if (n) n.focus({ preventScroll: true });
}
function gnext(){
  const s = state.session; if (!s || s.kind !== 'grammar' || !s.answered) return;
  s.idx++; s.answered = false; s.picked = -1; s.qEnds = 0;
  if (s.idx >= s.queue.length){ s.finished = true; saveSessionRecord(s); }
  renderSession(); scrollTop();
}
function renderGrammarEnd(){
  const s = state.session;
  const total = s.queue.length; const pct = total ? Math.round(s.correct / total * 100) : 0;
  const praise = pct >= 90 ? ['مُمْتَازٌ', 'Excellent'] : pct >= 70 ? ['جَيِّدٌ جِدًّا', 'Très bien'] : pct >= 50 ? ['جَيِّدٌ', 'Bien'] : ['حَاوِلْ مَرَّةً أُخْرَى', 'Essaie encore'];
  setView('<section class="session stack">' +
    '<div class="sheet card end">' +
      '<p class="end-ar praise" lang="ar" dir="rtl">' + praise[0] + '</p>' +
      '<p class="score">' + s.correct + ' / ' + total + '</p>' +
      '<p>' + praise[1] + ', ' + pct + ' % de bonnes réponses.</p>' +
      (s.timed && s.times.length ? '<p class="hint">Examen, ' + s.timed + ' s par question. Temps moyen : ' + (s.times.reduce((a, b) => a + b, 0) / s.times.length / 1000).toFixed(1).replace('.', ',') + ' s' +
        (s.mistakes.some(m => m.timedOut) ? ', ' + plural(s.mistakes.filter(m => m.timedOut).length, 'question sans réponse', 'questions sans réponse') : '') + '.</p>' : '') +
    '</div>' +
    (s.mistakes.length ? '<h2 class="h2">À retravailler</h2><p class="hint">' + (avLesson(s.lesson) ? 'Refais-les tout de suite, puis un autre jour.' : (s.mistakes.length > 1 ? 'Ces questions reviennent' : 'Cette question revient') + ' demain dans « Aujourd’hui », puis de plus en plus tard.') + '</p><ul class="mistakes">' + s.mistakes.map(q =>
      '<li><span class="mq">' + (q.promptAr ? '<bdi class="ari" lang="ar" dir="rtl">' + esc(q.promptAr) + '</bdi> ' : q.tiles ? '<bdi class="ari" lang="ar" dir="rtl">' + esc(q.prefix ? '…' + q.stem : (q.before || '') + q.stem + '…') + '</bdi> ' : '') + arWrap(q.prompt) + (q.timedOut ? ' <small class="mt">temps écoulé</small>' : '') + '</span>' +
      '<span class="ma">' + arWrap((q.choices.find(c => c.ok) || {}).text || '') + '</span>' +
      '</li>').join('') + '</ul>' : '') +
    '<div class="actions">' +
      (s.mistakes.length ? '<button type="button" class="btn primary big" data-action="gretry">Refaire les erreurs</button>' : '') +
      '<button type="button" class="btn ' + (s.mistakes.length ? 'ghost' : 'primary') + ' big" data-action="quit">Retour</button>' +
    '</div>' +
    '</section>');
}

function grammarTrainHtml(sec){
  sec = sec || curSection();
  const lessons = sectionLessons(sec); const o = state.grammarOpts; const cur = gLesson(sec);
  const lastRun = state.history.filter(h => h.type === 'grammar' && h.total && runSection(h.lesson) === sec).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
  const lessonOpts = lessons.map(l => [l.id, l.short || l.title.replace(/^Les? /, '').replace(/^La /, '').replace(/^./, c => c.toUpperCase())])
    .concat(lessons.length > 1 ? [['sec:' + sec, lessons.length === 2 ? 'Les deux' : 'Toutes les leçons']] : []);
  const lessonCtl = lessonOpts.length <= 3
    ? '<div class="field"><span class="label" id="gLessonLabel">Leçon</span>' + seg('glesson', cur, lessonOpts, 'gLessonLabel') + '</div>'
    : '<label class="field"><span class="label">Leçon</span><select id="gLessonSel">' + lessonOpts.map(([v, l]) => '<option value="' + v + '"' + (cur === v ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select></label>';
  return '<p class="hint">' + (sec === 'conjugaison'
      ? 'Des questions sur les règles et des exercices avec les verbes du cours, au passé (singulier, duel, pluriel) et au présent.'
      : sec === 'lettres' ? 'Reconnaître les lettres, leurs formes et leurs sons, et savoir si une lettre est solaire ou lunaire.'
      : 'Des questions sur les règles et des exercices construits avec le vocabulaire du cours. Ils s’enrichissent à chaque nouvelle semaine.') + '</p>' +
    lessonCtl +
    (cur === 'passe' ? '<div class="field"><span class="label" id="gNumLabel">Personnes</span>' + seg('gnum', o.num || 'all', [['s', 'Singulier'], ['d', 'Duel'], ['p', 'Pluriel'], ['all', 'Tout']], 'gNumLabel') + '</div>' : '') +
    '<div class="field"><span class="label" id="gCountLabel">Nombre de questions</span>' + seg('gcount', String(o.count), [['10', '10'], ['20', '20']], 'gCountLabel') + '</div>' +
    '<div class="field"><span class="label" id="gModeLabel">Mode</span>' + seg('gmode', o.mode === 'exam' ? 'exam' : 'train', [['train', 'Entraînement'], ['exam', 'Examen chronométré']], 'gModeLabel') + '</div>' +
    (o.mode === 'exam'
      ? '<div class="field"><span class="label" id="gSecsLabel">Temps par question</span>' + seg('gsecs', String(o.secs || 10), [['5', '5 s'], ['10', '10 s'], ['15', '15 s'], ['20', '20 s']], 'gSecsLabel') + '</div>' +
        '<p class="hint">Réponds avant la fin du temps : sans réponse, la question compte comme fausse. L’explication s’affiche après chaque question, et le chrono repart à la suivante.</p>'
      : '') +
    '<button type="button" class="btn primary big" data-action="gstart">' + (o.mode === 'exam' ? 'Commencer l’examen' : 'Commencer les exercices') + '</button>' +
    (lastRun ? '<p class="hint">Dernier entraînement : ' + lastRun.correct + ' / ' + lastRun.total + ', ' + esc(fmtShort(lastRun.at)).replace(/\.$/, '') + '.</p>' : '');
}
function lessonLabel(id){
  id = String(id || '');
  if (id === 'sec:conjugaison') return 'la conjugaison';
  if (id === 'sec:grammaire') return 'la grammaire';
  if (id.startsWith('verb:')){ const v = lookupItem(id.slice(5)); return v ? 'le verbe ' + v.ar : 'un verbe'; }
  if (id === 'revue') return 'les questions à revoir';
  const l = lessonById(id); return l ? l.title : 'toutes les leçons';
}

/* ---- two parts in the Grammaire tab: grammar and conjugation (lessons with "section": "conjugaison") ---- */
const SECTIONS = [['grammaire', 'Grammaire'], ['conjugaison', 'Conjugaison'], ['coran', 'Coran'], ['tarbiya', 'Tarbiya'], ['lettres', 'Lettres']];
function lessonSection(id){ const l = lessonById(id); return l && SECTIONS.some(([k]) => k === l.section) ? l.section : 'grammaire'; }
function lessonLetters(){ const l = grammarLessons().find(x => x.id === 'lettres'); return l ? l.blocks.filter(b => b.type === 'letter') : []; }
/* Only the parts that have lessons are offered (the « Lettres » part appears when a lesson has "section": "lettres"). */
function activeSections(){ return SECTIONS.filter(([k]) => k === 'grammaire' || sectionLessons(k).length); }
function sectionMeta(sec){
  if (sec === 'conjugaison') return plural(conjVerbs().length, 'verbe', 'verbes');
  if (sec === 'lettres') return plural(lessonLetters().length, 'lettre', 'lettres');
  return '';
}
function weekSpan(list){ const w = list.map(l => l.week), a = Math.min(...w), b = Math.max(...w); return a === b ? 'semaine ' + a : 'semaines ' + a + ' à ' + b; }
function sectionLessons(sec){ return grammarLessons().filter(l => lessonSection(l.id) === sec); }
function runSection(lesson){ lesson = String(lesson || ''); if (lesson === 'revue') return lesson; return lesson.startsWith('sec:') ? lesson.slice(4) : lesson.startsWith('verb:') ? 'conjugaison' : lesson === 'all' ? 'grammaire' : lessonSection(lesson); }
function curSection(){ return state.gramSection; }
/* The lesson chosen for the exercises, remembered for each part. */
function gLesson(sec){
  const o = state.grammarOpts;
  const v = (o.bySec && o.bySec[sec]) || o.lesson;
  const lessons = sectionLessons(sec);
  if (v && lessons.some(l => l.id === v)) return v;
  return lessons.length === 1 ? lessons[0].id : 'sec:' + sec;
}
function setGLesson(value){
  const o = state.grammarOpts;
  o.bySec = Object.assign({}, o.bySec, { [curSection()]: value }); o.lesson = value;
  lsSet(LS + 'gopts', JSON.stringify(o));
}
function prefixHighlight(pre, rest){ return '<span class="w">' + splitHtml([[pre, 'hl'], [rest, '']]) + '</span>'; }
function sectionHero(sec){
  if (sec === 'tarbiya') return ['أَرْكَانُ', 'الْإِسْلَامِ'].map(s => '<span class="w">' + esc(s) + '</span>').join(' ');
  if (sec === 'coran') return ['م', 'قلى', 'ج', 'صلى', 'لا'].map(s => '<span class="w">' + esc(s) + '</span>').join(' ');
  if (sec === 'lettres') return '<span class="w">' + splitHtml([['ال', ''], ['شَّ', 'hl'], ['مْسُ', '']]) + '</span> <span class="w">' + splitHtml([['الْ', 'hl'], ['قَمَرُ', '']]) + '</span>';
  return sec === 'conjugaison' ? highlight('دَرَسْ', 'تُ') + ' ' + highlight('دَرَسْ', 'تُمَا') + ' ' + prefixHighlight('يَ', 'دْرُسُ')
    : highlight('كِتَا', 'بُكَ') + ' ' + highlight('بِقَلَ', 'مٍ');
}
function renderGrammar(){
  const lessons = grammarLessons();
  if (!lessons.length){
    let body;
    if (state.grammar) body = '<p class="lead">Les leçons de grammaire ne sont pas encore disponibles.</p>';
    else if (state.grammarError) body = '<p class="lead">Impossible de charger les leçons de grammaire.</p>' +
      '<button type="button" class="btn primary big" data-action="greload">Réessayer</button>' +
      '<p class="hint">Vérifie ta connexion. Si le problème continue, ferme complètement l’app puis rouvre-la.</p>';
    else { body = '<p class="loading">Chargement des leçons…</p>'; loadGrammar(true).then(afterGrammarLoad); }
    setView('<section class="stack"><h1 class="h1">Leçons</h1>' + notes() + body + '</section>');
    return;
  }
  const sec = activeSections().some(([k]) => k === state.gramSection) ? state.gramSection : 'grammaire';
  const conj = sec === 'conjugaison';
  const list = sectionLessons(sec);
  const per = lessonMastery(), pctOf = ls => { let ok = 0, n = 0; ls.forEach(l => { const p = per[l.id]; if (p && p.n){ ok += p.ok; n += p.n; } }); return n ? Math.round(ok / n * 100) : null; };
  const pic = { grammaire: ['cour', '50% 30%'], conjugaison: ['plume', '50% 60%'], coran: ['dune', '50% 25%'], tarbiya: ['lanterne', '50% 45%'], lettres: ['plume', '50% 20%'] };
  setView('<section class="stack lessons"><h1 class="h1">Leçons</h1>' + notes() +
    activeSections().map(([k, label]) => {
      const ls = sectionLessons(k), on = k === sec, p = pctOf(ls), due = gramDue(k).length;
      return '<div class="part"><button type="button" class="poster part-poster' + (on ? ' on' : '') + '" data-action="opt" data-name="gsection" data-value="' + k + '" aria-expanded="' + on + '">' + photo(pic[k][0], pic[k][1]) +
        '<span class="poster-in"><span class="part-t"><b>' + label + (ls.some(isSpotlit) ? ' <span class="new-chip">Nouveau</span>' : '') + '</b><span>' + plural(ls.length, 'leçon', 'leçons') + (k === 'conjugaison' ? ' et le conjugueur' : '') + (due ? ', ' + due + ' à revoir' : '') + '</span></span>' + (p == null ? '' : '<span class="part-n">' + p + '<small> %<span class="sr"> de bonnes réponses</span></small></span>') + '</span></button>' +
        (on ? '<div class="part-body stack">' + gramNudge(k) +
          '<div class="modes">' + list.map(l => { const m = per[l.id];
            return '<button type="button" class="mode" data-action="lesson" data-id="' + esc(l.id) + '"><span class="mode-text"><b>' + esc(l.title) + (isSpotlit(l) ? ' <span class="new-chip">Nouveau</span>' : '') + '</b><span>' + arWrap(l.subtitle) + ', semaine ' + l.week + '</span></span>' + (m && m.n ? '<span class="mode-n">' + Math.round(m.ok / m.n * 100) + ' %</span>' : ICON.chevron) + '</button>'; }).join('') + '</div>' +
          (conj ? conjugatorHtml() : '') +
          '<details class="train" id="train"' + (state.trainOpen ? ' open' : '') + '><summary><b>S’entraîner</b>' + ICON.chevron + '</summary><div class="stack">' + grammarTrainHtml(k) + '</div></details></div>' : '') + '</div>';
    }).join('') + '</section>');
  const tr = $('#train'); if (tr) tr.addEventListener('toggle', () => { state.trainOpen = tr.open; });
}

/* ---- the conjugator: every course verb, past and present, with the subject letters in red ---- */
const CONJ_LAB = [['الْغائِب', 'absent(s)'], ['الْغائِبَة', 'absente(s)'], ['الْمُخاطَب', 'interlocu­teur(s)'], ['الْمُخاطَبَة', 'interlocu­trice(s)'], ['الْمُتَكَلِّم', 'locuteur(s)']];
const CONJ_GRID = [['3m', '3md', '3mp'], ['3f', '3fd', '3fp'], ['2m', '2d', '2mp'], ['2f', '2d', '2fp'], ['1', '1p', '1p']];
const CONJ_COLS = [{ ar: 'الْمُفرَد', fr: 'Singulier' }, { ar: 'الْمُثَنَّى', fr: 'Duel' }, { ar: 'الْجَمع', fr: 'Pluriel' }];
function conjVerbs(){
  const all = grammarVerbs().filter(v => v.pc && v.pc['3m']);
  return all.filter(v => v.week).sort((a, b) => (a.week - b.week) || ((a.createdAt || 0) - (b.createdAt || 0))).concat(all.filter(v => !v.week));
}
function conjAudio(v, key){
  const m = ((state.grammar && state.grammar.conjugueur && state.grammar.conjugueur.audio) || {})[v.id] || {};
  return m[key] || (key === '3m' ? v.audio || '' : '');
}
function pastCell(v, pid){
  const P = PERS.find(p => p.id === pid); const c = conjParts(v, P); const form = c.base + c.end;
  let cell;
  if (pid === '3m' || pid === '3f' || !c.end) cell = { base: form, end: '' };
  else if (pid === '3fd') cell = { base: form.slice(0, -1), end: 'ا' };
  else if (pid === '3mp') cell = { base: form.slice(0, -2), end: 'و', post: 'ا' };
  else cell = { base: c.base, end: c.end };
  return Object.assign(cell, { pron: P.pron, fr: pcText(v, pid), audio: conjAudio(v, pid) });
}
function presCell(v, pid){
  const P = PRES_P.find(x => x.id === pid); const c = presParts(v, pid);
  return { pron: P.pron, pre: c.pre, base: c.base, end: c.end || '', fr: presFr(v, pid), audio: conjAudio(v, 'p' + (pid === '2m' ? '3f' : pid)) };
}
function conjugatorHtml(){
  const verbs = conjVerbs(); if (!verbs.length) return '';
  return '<h2 class="h2">Le conjugueur</h2>' +
    '<p class="hint">Choisis un verbe du cours pour voir tous ses tableaux, au passé et au présent, avec la prononciation.</p>' +
    '<div class="verb-grid">' + verbs.map(v =>
      '<button type="button" class="verb-chip" data-action="conj-verb" data-id="' + esc(v.id) + '"><span class="ar" lang="ar" dir="rtl">' + esc(v.ar) + '</span><small>' + esc(verbInf(v)) + '</small></button>').join('') + '</div>';
}
function renderConjVerb(){
  const v = lookupItem(state.conjVerb);
  if (!v || !v.pc){ state.conjVerb = null; return render(); }
  const past = { caption: 'Le passé de ' + v.ar, cols: CONJ_COLS, rows: CONJ_GRID.map((ids, i) => ({ ar: CONJ_LAB[i][0], fr: CONJ_LAB[i][1], cells: ids.map(id => pastCell(v, id)) })) };
  const f3 = conjugate(v);
  const notesPast = ['En rouge, les lettres du sujet. Rien en rouge pour هُوَ ' + v.ar + ' et هِيَ ' + f3['3f'] + ' : le تْ indique seulement le féminin.',
    'Le duel se traduit en français comme le pluriel.'];
  if (f3.merged) notesPast.push('Le ت de la racine et celui de la terminaison se fondent avec une chadda : ' + f3['1'] + '.');
  let presHtml = '';
  if (presOk(v)){
    const pres = { caption: 'Le présent de ' + v.ar, cols: [CONJ_COLS[0]], rows: ['3m', '3f', '2m', '2f', '1'].map((id, i) => ({ ar: CONJ_LAB[i][0], fr: CONJ_LAB[i][1].replace('(s)', ''), cells: [presCell(v, id)] })) };
    const n = presParts(v, '1p');
    const m = /^.ْ.([َُِ])/.exec(v.pres.slice(2));
    const notesPres = [];
    if (m) notesPres.push('La 3e lettre de ' + v.pres + ' prend ' + VOWEL_NAME[m[1]] + ' : cette voyelle s’apprend avec chaque verbe.');
    if (presParts(v, '1').merged) notesPres.push('Avec أَنَا : ' + presForm(v, '1') + '. Le أَ du préfixe et le أْ de la racine se fondent en آ.');
    notesPres.push('هِيَ ' + presForm(v, '3f') + ' et أَنْتَ ' + presForm(v, '2m') + ' s’écrivent pareil.');
    presHtml = '<h2 class="h2 lesson-h">Au présent</h2>' + conjTable(pres) +
      '<div class="sheet lesson-sheet">' + lessonRows([{ pre: n.pre, base: n.base, fr: presFr(v, '1p'), label: 'نَحْنُ : pour deux comme pour trois ou plus', audio: conjAudio(v, 'p1p') }]) + '</div>' +
      notesPres.map(t => '<p class="note rule-note">' + arWrap(t) + '</p>').join('');
  }
  setView('<section class="stack">' +
    '<button type="button" class="btn text" data-action="conj-back">Retour</button>' +
    '<h1 class="h1 verb-h1"><span class="ar" lang="ar" dir="rtl">' + esc(v.ar) + '</span><span>' + esc(verbInf(v)) + '</span></h1>' +
    '<p class="hint">' + arWrap((v.root ? 'Racine ' + v.root + ', ' : '') + (v.week ? 'vocabulaire de la semaine ' + v.week : 'verbe modèle de la leçon sur le passé')) + '. Touche une case pour l’écouter.</p>' +
    '<h2 class="h2 lesson-h">Au passé</h2>' + conjTable(past) +
    notesPast.map(t => '<p class="note rule-note">' + arWrap(t) + '</p>').join('') +
    presHtml +
    '<button type="button" class="btn primary big" data-action="conj-train" data-id="' + esc(v.id) + '">S’entraîner sur ce verbe</button>' +
    '</section>');
}
function startVerbTraining(id){
  const { app } = buildGrammarPool('sec:conjugaison', { num: 'all' });
  const byKind = {};
  shuffle(app.filter(q => q.word === id)).forEach(q => { (byKind[q.kind] = byKind[q.kind] || []).push(q); });
  const kinds = Object.keys(byKind); const out = [];
  while (out.length < 10 && kinds.some(k => byKind[k].length)){
    for (const k of shuffle(kinds)) if (byKind[k].length && out.length < 10) out.push(byKind[k].pop());
  }
  if (!out.length){ toast('Pas encore d’exercices pour ce verbe.'); return; }
  startGrammar('verb:' + id, shuffle(out));
}
/* Letters that connect to the next one. When a word is split into coloured parts, a zero-width
   joiner on each side of the cut keeps the letters connected even where a browser shapes each part
   on its own (older Safari). */
const JOINS_NEXT = 'بتثجحخسشصضطظعغفقكلمنهيئىـ';
function joinCut(a, b){
  const last = String(a).replace(HARAKA_RE, '').replace(/\u0651/g, '').slice(-1);
  return a && b && JOINS_NEXT.includes(last) && /^[\u0620-\u064A]/.test(b) ? ['\u200D', '\u200D'] : ['', ''];
}
function splitHtml(parts){
  /* parts: [[text, className], …] → spans with joiners between connected letters. */
  return keepLamAlif(parts.filter(p => p[0])).filter(p => p[0]).map((p, i, arr) => {
    const before = i > 0 ? joinCut(arr[i - 1][0], p[0])[1] : '';
    const after = i < arr.length - 1 ? joinCut(p[0], arr[i + 1][0])[0] : '';
    return '<span' + (p[1] ? ' class="' + p[1] + '"' : '') + '>' + before + esc(p[0]) + after + '</span>';
  }).join('');
}
/* لا is a single ligature: a ل and the alif after it must stay in the same span, otherwise the browser draws
   them as two separate letters. The ل (with its vowel) moves to the next part and takes its colour. */
function keepLamAlif(parts){
  const out = parts.map(p => [p[0], p[1]]);
  for (let i = 0; i < out.length - 1; i++){
    const m = /\u0644[\u064B-\u0652\u0670]*$/.exec(out[i][0]);
    if (m && /^[\u064B-\u0652]*[\u0627\u0623\u0625\u0622]/.test(out[i + 1][0])){
      out[i + 1][0] = m[0] + out[i + 1][0];
      out[i][0] = out[i][0].slice(0, m.index);
    }
  }
  return out;
}
function rowHtml(r){
  if (r.plain) return esc((r.pre || '') + (r.base || '') + (r.end || ''));
  return '<span class="w">' + splitHtml([[r.pre || '', 'hl'], [r.base || '', ''], [r.end || '', 'hl']]) + '</span>';
}
function conjCell(c){
  const ar = (c.pron ? '<span class="conj-pron">' + esc(c.pron) + '</span> ' : '') + '<span class="w">' + splitHtml([[c.pre || '', 'end'], [c.base || '', ''], [c.end || '', 'end'], [c.post || '', '']]) + '</span>';
  const inner = '<span class="ar conj-ar" lang="ar">' + ar + '</span><small class="conj-fr" dir="ltr" lang="fr">' + esc(c.fr || '') + '</small>';
  if (!c.audio) return '<span class="conj-cell">' + inner + '</span>';
  return '<button type="button" class="conj-cell" data-action="lplay" data-src="' + esc(c.audio) + '"><span class="sr">Écouter</span>' + inner + '<span class="conj-spk" aria-hidden="true">' + ICON.speaker + '</span></button>';
}
const ROLE_FR = { v: 'verbe', s: 'sujet', o: 'complément' };
function caseSplit(ar){
  /* The case ending sits on the last letter (with ًا, on the letter before the alif). */
  if (/\u064B\u0627$/.test(ar)){ const [b, l] = splitLast(ar.slice(0, -2)); return [b, l + '\u064B\u0627']; }
  return splitLast(ar);
}
function svoWords(words, tap){
  return '<span class="svo-line" dir="rtl">' + words.map((w, i) => {
    const x = tap ? motTrouve(w.ar, (words[i + 1] || {}).ar) : null;
    const parts = w.parts || (w.role === 'v' ? [[w.ar, '']] : (([b, e]) => [[b, ''], [e, 'end']])(caseSplit(w.ar)));
    return '<span class="svo-w svo-' + w.role + (w.parts && w.role === 'v' ? ' svo-vs' : '') + '">' + (x ? motBtn({ f: w.ar, r: x.r, s: x.s }, splitHtml(parts), 'ar svo-ar') : '<span class="ar svo-ar" lang="ar">' + splitHtml(parts) + '</span>') + '<small class="svo-l" lang="fr">' + esc(w.l || ROLE_FR[w.role]) + '</small></span>';
  }).join('') + '</span>';
}
function svoBlock(b){
  return '<figure class="svo">' + svoWords(b.words || [], true) +
    '<div class="svo-cap">' + (b.audio ? '<button type="button" class="icon-btn" data-action="lplay" data-src="' + esc(b.audio) + '" aria-label="Écouter">' + ICON.speaker + '</button>' : '') +
    '<span class="svo-fr">' + arWrap(b.fr || '') + '</span></div>' +
    (b.note ? '<p class="svo-note">' + arWrap(b.note) + '</p>' : '') + '</figure>';
}
function ptableCell(c){
  const inner = '<span class="ar pt-p" lang="ar" dir="rtl">' + esc(c.p) + '</span>' +
    '<span class="pt-l" dir="ltr"><b>+ nom</b> ' + esc(c.nom) + '</span><span class="pt-l" dir="ltr"><b>+ verbe</b> ' + arWrap(c.verbe) + '</span>';
  if (!c.audio) return '<div class="pt-cell">' + inner + '</div>';
  return '<button type="button" class="conj-cell pt-cell" data-action="lplay" data-src="' + esc(c.audio) + '"><span class="sr">Écouter</span>' + inner + '<span class="conj-spk" aria-hidden="true">' + ICON.speaker + '</span></button>';
}
function conjTable(b, cellFn){
  cellFn = cellFn || conjCell;
  const head = (b.cols || []).map(c => '<th scope="col"><span class="ar" lang="ar">' + esc(c.ar) + '</span><small dir="ltr" lang="fr">' + esc(c.fr) + '</small></th>').join('');
  const body = (b.rows || []).map(r => '<tr><th scope="row"><span class="ar" lang="ar">' + esc(r.ar) + '</span><small dir="ltr" lang="fr">' + esc(r.fr) + '</small></th>' +
    (r.cells || []).map(c => '<td>' + cellFn(c) + '</td>').join('') + '</tr>').join('');
  return '<figure class="conj">' + (b.caption ? '<figcaption class="sr">' + esc(b.caption) + '</figcaption>' : '') +
    '<table class="conj-t cols-' + (b.cols || []).length + (cellFn === ptableCell ? ' pt-t' : '') + '" dir="rtl"><thead><tr><td class="conj-corner"></td>' + head + '</tr></thead><tbody>' + body + '</tbody></table></figure>';
}
function lessonRows(rows){
  return '<ul class="lesson-rows">' + rows.map((r, i) =>
    '<li><div class="lr-ar"><p class="ar" lang="ar" dir="rtl">' + rowHtml(r) + '</p>' +
      (r.audio ? '<button type="button" class="icon-btn" data-action="lplay" data-src="' + esc(r.audio) + '" aria-label="Écouter">' + ICON.speaker + '</button>' : '') + '</div>' +
      '<div class="lr-fr"><b>' + esc(r.fr) + '</b><span>' + arWrap(r.label || '') + '</span></div></li>').join('') + '</ul>';
}
function lessonBlock(b){
  if (b.type === 'h') return '<h2 class="h2 lesson-h">' + arWrap(b.text) + (isNewItem(b) ? ' <span class="new-chip">Nouveau</span>' : '') + '</h2>';
  if (b.type === 'text') return '<p class="lesson-text">' + arWrap(b.text) + '</p>';
  if (b.type === 'note') return '<p class="note rule-note">' + arWrap(b.text) + '</p>';
  if (b.type === 'rows') return '<div class="sheet lesson-sheet">' + lessonRows(b.rows || []) + '</div>';
  if (b.type === 'conj') return conjTable(b);
  if (b.type === 'letter') return letterCard(b);
  if (b.type === 'letters'){
    const seen = new Set(b.highlight || lessonLetters().map(x => x.ar));
    return '<div class="letter-grid ' + (b.tone === 'sun' ? 'sun' : 'moon') + '" dir="rtl" lang="ar">' +
      (b.letters || []).map(l => '<span class="ar' + (seen.has(l) ? ' seen' : '') + '">' + esc(l) + '</span>').join('') + '</div>';
  }
  if (b.type === 'ptable') return conjTable(b, ptableCell);
  /* Texte à apprendre par cœur, ligne par ligne (hadith, verset) : numéro, arabe en grand, traduction. */
  if (b.type === 'arlines') return '<div class="arl-box">' + (b.listen ? '<div class="arl-tools">' +
      '<button type="button" class="btn small" data-action="arl-play" data-mode="tout" aria-pressed="false">' + ICON.speaker + '<span>Écouter tout</span></button>' +
      '<button type="button" class="btn small" data-action="arl-play" data-mode="repete" aria-pressed="false">' + ICON.speaker + '<span>Répéter après</span></button></div>' +
      '<div class="field arl-cacher"><span class="label" id="arlL">Mots cachés</span>' + seg('arlcache', arlNiveau(), [['0', 'Aucun'], ['1', '1 sur 3'], ['2', '2 sur 3'], ['3', 'Tous']], 'arlL') + '</div>' +
      '<p class="hint arl-msg" role="status">' + arlAide() + '</p>' : '') +
    '<ol class="arlines">' + (b.lines || []).map((l, i) =>
    '<li class="arline' + (l.audio ? ' has-audio' : '') + '"' + (l.audio ? ' data-src="' + esc(l.audio) + '"' : '') + '><p class="ar arline-ar" lang="ar" dir="rtl">' + (l.mots ? l.mots.map((m, k) => { const d = { f: m[0], r: m[1] || '', s: m[2] || '', n: m[3] || '' }; return b.listen && arlCache(i, k) ? motBtn(d, '', 'cache').replace('<button ', '<button data-k="' + i + '-' + k + '" aria-label="Mot caché, touche pour le voir" ') : motBtn(d); }).join(' ') : esc(l.ar)) + '</p>' +
    '<div class="arline-bas">' + (l.fr ? '<p class="arline-fr">' + arWrap(l.fr) + '</p>' : '') +
    (b.listen && l.mots && l.mots.some((m, k) => arlCache(i, k)) ? '<button type="button" class="btn small arl-voir" data-action="arl-voir" aria-label="Voir la ligne ' + (i + 1) + '">Voir</button>' : '') +
    (l.audio ? '<button type="button" class="icon-btn" data-action="lplay" data-src="' + esc(l.audio) + '" aria-label="Écouter cette ligne">' + ICON.speaker + '</button>' : '') + '</div></li>').join('') + '</ol>' +
    (b.source ? '<p class="arlines-src">' + arWrap(b.source) + '</p>' : '') + '</div>';
  /* Signes du mushaf (arrêt et liaison) : le signe dans une pastille colorée, rouge = s'arrêter, vert = continuer. */
  if (b.type === 'signs') return '<div class="signs">' + (b.items || []).map(s =>
    '<div class="sign sign-' + esc(s.tone || 'info') + '"><span class="sign-mark ar" lang="ar" dir="rtl" aria-hidden="true">' + esc(s.mark) + '</span>' +
    '<span class="sign-text"><b>' + arWrap(s.name) + '</b>' + (s.ar ? '<span class="ar sign-ar" lang="ar" dir="rtl">' + esc(s.ar) + '</span>' : '') +
    '<span class="sign-fr">' + arWrap(s.fr || '') + '</span></span>' +
    (s.audio ? '<button type="button" class="icon-btn" data-action="lplay" data-src="' + esc(s.audio) + '" aria-label="Écouter le nom du signe">' + ICON.speaker + '</button>' : '') + signEx(s.ex) + '</div>').join('') + '</div>' + (b === grammarLessons().flatMap(l => l.blocks || []).filter(x => x.type === 'signs' && x.items.some(s => s.ex)).pop() ? '<p class="hint">Dans les exemples, touche un mot d’un verset pour voir son sens. ' + corCredit() + '</p>' : '');
  if (b.type === 'svo') return svoBlock(b);
  if (b.type === 'quote') return '<figure class="quote"><p class="ar quote-ar" lang="ar" dir="rtl">' + esc(b.ar) + '</p>' +
    '<figcaption>' + (b.audio ? '<button type="button" class="icon-btn" data-action="lplay" data-src="' + esc(b.audio) + '" aria-label="Écouter">' + ICON.speaker + '</button>' : '') +
    '<span>' + arWrap(b.fr || '') + '</span></figcaption></figure>';
  return '';
}
/* Exemple du Coran sous un signe : texte écrit par tools/coran.mjs, le mot qui porte le signe est en couleur (mot entier, pour ne pas couper les liaisons). */
function signEx(e){
  if (!e || !e.ar) return '';
  return '<div class="sign-ex"><p class="sign-verse" lang="ar" dir="rtl">' + corMots(e.ar, e.mots, w => w.includes(e.signe)) + '</p>' +
    '<p class="sign-ref">Sourate ' + esc(e.nom) + ', ' + e.sourate + ':' + e.verset + '</p>' +
    '<p>« ' + arWrap(e.fr) + ' »</p>' + corNote(e.trNote) + (e.note ? '<p class="sign-note">' + arWrap(e.note) + '</p>' : '') + '</div>';
}
/* ---- letters (writing and reading lessons of the book) ---- */
const LETTER_POS = [['Isolée', L => L], ['Début', L => L + 'ـ'], ['Milieu', L => 'ـ' + L + 'ـ'], ['Fin', L => 'ـ' + L]];
function letterCard(b){
  const ex = (b.examples || []).map(e => (e.audio
      ? '<button type="button" class="lc-word" data-action="lplay" data-src="' + esc(e.audio) + '" aria-label="Écouter ' + esc(e.fr) + '">'
      : '<span class="lc-word">') +
    '<span class="ar" lang="ar" dir="rtl">' + esc(e.ar) + '</span><small>' + esc(e.fr) + '</small>' + (e.audio ? ICON.speaker + '</button>' : '</span>')).join('');
  return '<div class="letter-card' + (b.extra ? ' extra' : '') + '">' +
    '<div class="lc-head">' +
      '<span class="lc-big ar" lang="ar">' + esc(b.ar) + '</span>' +
      '<span class="lc-id"><b>' + esc(b.fr) + ' <bdi class="ari" lang="ar" dir="rtl">' + esc(b.name) + '</bdi>' + (isNewItem(b) ? ' <span class="new-chip">Nouveau</span>' : '') + (b.extra ? ' <span class="lc-extra">en plus</span>' : '') + '</b>' +
        '<small>Son : ' + esc(b.sound) + '</small><small>' + esc(b.dots.replace(/^./, c => c.toUpperCase())) + ', livre page ' + b.page + '</small></span>' +
      (b.audio ? '<button type="button" class="icon-btn" data-action="lplay" data-src="' + esc(b.audio) + '" aria-label="Écouter le nom de la lettre">' + ICON.speaker + '</button>' : '') +
    '</div>' +
    '<div class="lc-forms" dir="rtl">' + LETTER_POS.map(([l, f]) => '<span class="lc-form"><span class="ar" lang="ar">' + esc(f(b.ar)) + '</span><small lang="fr">' + l + '</small></span>').join('') + '</div>' +
    (ex ? '<div class="lc-ex">' + ex + '</div>' : '') +
    (b.note ? '<p class="lc-note">' + arWrap(b.note) + '</p>' : '') +
  '</div>';
}
function lettersQuestions(app){
  const ls = lessonLetters(); if (ls.length < 3) return;
  const nameOf = b => b.fr + ' (' + b.name + ')';
  const cap = t => t.replace(/^./, c => c.toUpperCase());
  for (const b of ls){
    const others = n => shuffle(ls.filter(x => x !== b)).slice(0, n);
    const pi = Math.floor(Math.random() * LETTER_POS.length); const [pl, pf] = LETTER_POS[pi];
    const why = b.fr + ' (' + b.ar + ') : ' + b.dots + ', son ' + b.sound + '.';
    app.push({ kind: 'let-name', key: 'lna:' + b.ar, word: 'let-' + b.ar, promptAr: pf(b.ar), prompt: 'Quelle est cette lettre ?' + (pi ? ' (forme : ' + pl.toLowerCase() + ')' : ''),
      choices: shuffle([{ text: nameOf(b), ok: true }].concat(others(3).map(x => ({ text: nameOf(x), ok: false })))), why });
    const [ql, qf] = LETTER_POS[1 + Math.floor(Math.random() * 3)];
    app.push({ kind: 'let-form', key: 'lfo:' + b.ar, word: 'let-' + b.ar, prompt: 'Comment s’écrit la lettre ' + b.fr + ' ' + (ql === 'Début' ? 'au début' : ql === 'Milieu' ? 'au milieu' : 'à la fin') + ' d’un mot ?',
      choices: shuffle([{ text: qf(b.ar), ok: true, ar: true }].concat(others(3).map(x => ({ text: qf(x.ar), ok: false, ar: true })))), why: 'Forme ' + ql.toLowerCase() + ' de ' + b.fr + ' : ' + qf(b.ar) + '.' });
    const dots = [...new Set(ls.map(x => x.dots))];
    if (dots.length >= 3) app.push({ kind: 'let-dots', key: 'ldo:' + b.ar, word: 'let-' + b.ar, promptAr: b.ar, prompt: 'Combien de points a cette lettre ?',
      choices: shuffle(dots.map(d => ({ text: cap(d), ok: d === b.dots }))), why });
  }
}
/* Sun and moon letters: is the ل of ال pronounced? */
const ALL_LETTERS = 'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي'.split(' ');
function shamsiyyaQuestions(app, nouns){
  for (const L of ALL_LETTERS){
    const sun = SUN_LETTERS.includes(L);
    app.push({ kind: 'sm-type', key: 'smt:' + L, word: 'sm-' + L, promptAr: L, prompt: 'Cette lettre est-elle solaire ou lunaire ?',
      choices: [{ text: 'Solaire', ok: sun }, { text: 'Lunaire', ok: !sun }],
      why: L + (sun ? ' est solaire : après ال, le ل ne se prononce pas.' : ' est lunaire : après ال, le ل se prononce.') });
  }
  for (const w of nouns){
    const n = frNoun(w); if (!n) continue;
    const stem = stripEnd(w.ar); const f = stem[0]; const rest = stem.slice(1);
    const sun = SUN_LETTERS.includes(f);
    const good = withAl(stem) + '\u064F';
    const wrong = sun ? ['الْ' + f + rest + '\u064F', 'الْ' + f + '\u0651' + rest + '\u064F'] : ['ال' + f + '\u0651' + rest + '\u064F', 'الْ' + f + '\u0651' + rest + '\u064F'];
    const def = frDef(n);
    const why = sun ? f + ' est solaire : pas de soukoun sur le ل, une chadda sur ' + f + '.' : f + ' est lunaire : soukoun sur le ل, pas de chadda.';
    app.push({ kind: 'sm-write', key: 'smw:' + w.id, word: w.id, prompt: 'Comment écrit-on « ' + def + ' » ?',
      choices: shuffle([{ text: good, ok: true, ar: true }].concat(wrong.map(t => ({ text: t, ok: false, ar: true })))), why, reveal: { base: good, fr: def } });
    app.push({ kind: 'sm-say', key: 'sms:' + w.id, word: w.id, promptAr: good, prompt: 'Le ل de ال se prononce-t-il ?',
      choices: [{ text: 'Oui : la lettre est lunaire', ok: !sun }, { text: 'Non : la lettre est solaire', ok: sun }], why });
  }
}
function retenirHtml(l){
  if (!l.retenir || !l.retenir.length) return '';
  return '<h2 class="h2 lesson-h">L’essentiel à retenir</h2><ul class="retenir">' + l.retenir.map(r =>
    '<li>' + arWrap(r.text) + (r.week ? ' <small>semaine ' + r.week + '</small>' : '') + '</li>').join('') + '</ul>';
}
function renderLesson(){
  const l = lessonById(state.lessonId);
  if (!l){ state.lessonId = null; return render(); }
  setView('<section class="stack">' +
    '<button type="button" class="btn text" data-action="lesson-back">Retour</button>' +
    '<h1 class="h1">' + esc(l.title) + '</h1>' +
    '<p class="hint">' + arWrap(l.subtitle) + (l.av ? ', en avance' : ', semaine ' + l.week) + '</p>' +
    '<p class="lead">' + arWrap(l.intro) + '</p>' +
    (l.blocks ? l.blocks.map(lessonBlock).join('') : '<div class="sheet lesson-sheet">' + lessonRows(l.rows || []) + '</div>') +
    (l.extra && l.extra.length ? '<h2 class="h2">Au pluriel</h2><div class="sheet lesson-sheet">' + lessonRows(l.extra) + '</div>' : '') +
    (l.notes || []).map(n => '<p class="note rule-note">' + arWrap(n) + '</p>').join('') +
    (l.legend ? '<p class="hint">' + arWrap(l.legend) + '</p>' : '') +
    retenirHtml(l) +
    '<button type="button" class="btn primary big" data-action="lesson-train" data-id="' + esc(l.id) + '">S’entraîner sur cette leçon</button>' +
    askLink('ask-lesson', 'Demander une explication sur cette leçon', l.id) +
    '<button type="button" class="btn text report-link" data-action="report-lesson" data-id="' + esc(l.id) + '">Signaler une erreur dans cette fiche</button>' +
    '</section>');
  arlReprendre();
}
/* Un hadith à apprendre s'écoute d'un trait, ou ligne par ligne avec un silence pour répéter. Un seul lecteur, réutilisé :
   sur iPhone, un nouveau lecteur créé hors d'un toucher n'aurait pas le droit de démarrer. */
const ARL_AIDE = 'Touche un mot pour l’entendre et voir son sens. « Répéter après » laisse un silence après chaque ligne.';
const ARL = { au: null, box: null, lesson: '', mode: '', i: 0, wait: 0, cache: 0, de: '', vus: new Set() };
/* Par cœur : les mots se cachent peu à peu (un sur trois, deux sur trois, tous), toujours les mêmes à chaque niveau.
   Un mot caché se montre et se dit quand on le touche ; ensuite il se touche comme les autres. Repart de zéro à chaque leçon. */
function arlNiveau(){ return ARL.de === state.lessonId ? ARL.cache : 0; }
function arlCache(i, k){ const n = arlNiveau(); return (n === 3 || (n === 2 && (i + k) % 3 !== 0) || (n === 1 && (i + k) % 3 === 2)) && !ARL.vus.has(i + '-' + k); }
function arlAide(){ return arlNiveau() ? 'Récite, ou écoute et écris sur ta feuille. Puis touche un mot caché, ou « Voir », pour vérifier.' : ARL_AIDE; }
function arlRegler(n){ ARL.de = state.lessonId; ARL.cache = Number(n) || 0; ARL.vus = new Set(); }
function arlMontrer(b){
  ARL.vus.add(b.dataset.k); b.classList.remove('cache'); b.removeAttribute('aria-label');
  const li = b.closest('.arline'), voir = li.querySelector('.arl-voir'); if (voir && !li.querySelector('.mot.cache')) voir.remove();
}
function arlMot(b){
  motFermer(); arlMontrer(b);
  let d = {}; try { d = JSON.parse(b.dataset.mot); } catch(e){}
  const son = sonDe(d.f); if (son && !ARL.box) playSrc(son);
}
function arlVoir(b){ const li = b.closest('.arline'); li.querySelectorAll('.mot.cache').forEach(arlMontrer); const m = li.querySelector('.mot'); if (m) m.focus({ preventScroll: true }); }
function arlStop(msg){
  clearTimeout(ARL.wait); const box = ARL.box, au = ARL.au; ARL.box = null; ARL.mode = '';
  if (au && !au.paused) au.pause();
  if (!box) return;
  box.querySelectorAll('.arline.now').forEach(e => e.classList.remove('now'));
  box.querySelectorAll('[data-action="arl-play"]').forEach(b => { b.setAttribute('aria-pressed', 'false'); b.lastElementChild.textContent = b.dataset.mode === 'tout' ? 'Écouter tout' : 'Répéter après'; });
  box.querySelector('.arl-msg').textContent = msg || arlAide();
}
/* La fiche a été redessinée pendant l'écoute (une synchronisation, par exemple) : on rebranche le lecteur dessus. */
function arlReprendre(){
  if (!ARL.box || ARL.box.isConnected) return;
  const tools = view.querySelector('.arl-tools'); if (!tools) return arlStop();
  ARL.box = tools.closest('.arl-box'); const b = tools.querySelector('[data-mode="' + ARL.mode + '"]'), li = ARL.box.querySelectorAll('.arline.has-audio')[ARL.i];
  b.setAttribute('aria-pressed', 'true'); b.lastElementChild.textContent = 'Arrêter'; if (li) li.classList.add('now');
}
function arlPlay(btn){
  const box = btn.closest('.arl-box'), same = ARL.box === box && ARL.mode === btn.dataset.mode;
  arlStop(); if (same) return;
  ARL.box = box; ARL.lesson = state.lessonId; ARL.mode = btn.dataset.mode; btn.setAttribute('aria-pressed', 'true'); btn.lastElementChild.textContent = 'Arrêter'; arlSay(0);
}
function arlSay(i){
  if (!ARL.box || !ARL.box.isConnected) return arlStop();
  if (!ARL.au){
    ARL.au = new Audio(); ARL.au.addEventListener('ended', arlEnded);
    ARL.au.addEventListener('pause', () => { if (ARL.box && !ARL.au.ended) arlStop(); });   /* un autre son a pris la place */
    ARL.au.addEventListener('error', () => { if (ARL.box){ arlStop(); toast('Audio indisponible.'); } });
  }
  if (currentAudio && currentAudio !== ARL.au) currentAudio.pause();
  currentAudio = ARL.au; ARL.i = i;
  const L = [...ARL.box.querySelectorAll('.arline.has-audio')], li = L[i], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  L.forEach(e => e.classList.toggle('now', e === li)); ARL.box.querySelector('.arl-msg').textContent = 'Ligne ' + (i + 1) + ' sur ' + L.length;
  const r = li.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 90) li.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
  ARL.au.src = li.dataset.src; const p = ARL.au.play(); if (p && p.catch) p.catch(e => { if (e && e.name !== 'AbortError' && ARL.box) arlStop('Le son n’a pas démarré, touche encore.'); });
}
function arlEnded(){
  if (!ARL.box || !ARL.box.isConnected) return arlStop();
  const last = ARL.i === ARL.box.querySelectorAll('.arline.has-audio').length - 1, next = () => {
    if (currentAudio !== ARL.au) return arlStop();
    if (last) arlStop(ARL.mode === 'tout' ? arlNiveau() === 3 ? 'Terminé. Récite-le maintenant sans la voix.' : 'Terminé. Cache maintenant plus de mots et récite.' : 'Terminé. Recommence jusqu’à ne plus avoir besoin du modèle.'); else arlSay(ARL.i + 1);
  };
  if (ARL.mode === 'repete'){ ARL.box.querySelector('.arl-msg').textContent = 'À toi ! Répète la ligne.'; ARL.wait = setTimeout(next, (ARL.au.duration * 1.3 + .8) * 1000); }
  else ARL.wait = setTimeout(next, last ? 0 : 350);
}
function playSrc(src, btn){
  try {
    if (currentAudio){ currentAudio.pause(); currentAudio = null; }
    const a = new Audio(src); currentAudio = a;
    if (btn) btn.classList.add('playing');
    a.onended = () => { if (btn) btn.classList.remove('playing'); };
    a.onerror = () => { if (btn) btn.classList.remove('playing'); toast('Audio indisponible.'); };
    const p = a.play(); if (p && p.catch) p.catch(() => { if (btn) btn.classList.remove('playing'); });
  } catch(e){}
}

/* "New" announcement, shown once per announcement id (change ANNOUNCE.id for the next one). */
const ANNOUNCE = { id: '2026-12-v124', ar: 'جَدِيدٌ', title: 'L’app change de visage',
  text: 'Tout est plus grand et plus clair. « Réviser » devient « Aujourd’hui », avec tes cartes et tes devoirs. Dans « Mots », choisis la semaine en haut. Les exercices de grammaire sont dans « Leçons ». Ta progression n’a pas bougé.',
  link: '#reviser' };
const K_ANNOUNCE = LS + 'announce-seen';
function maybeAnnounceGrammar(){
  if (lsGet(K_ANNOUNCE) === ANNOUNCE.id || !grammarLessons().length || state.session || state.welcome) return;
  if ($('#newFeature')) return;
  const letters = ['م', 'قلى', 'ج', 'صلى', 'لا', 'اِقْرَأْ', 'ص', 'ض', 'ظ', 'غ', 'ذ', 'ط', 'ع', 'م'];
  const el = document.createElement('div');
  el.id = 'newFeature'; el.className = 'nf'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'nfTitle');
  el.innerHTML = '<div class="nf-letters" aria-hidden="true">' + letters.map(t => '<span lang="ar" dir="rtl">' + t + '</span>').join('') + '</div>' +
    '<div class="nf-card">' +
      '<span class="nf-chip">Nouveau</span>' +
      '<p class="nf-ar" lang="ar" dir="rtl">' + esc(ANNOUNCE.ar) + '</p>' +
      '<h2 class="nf-title" id="nfTitle">' + esc(ANNOUNCE.title) + '</h2>' +
      '<p class="nf-text">' + arWrap(ANNOUNCE.text) + '</p>' +
      '<button type="button" class="btn primary big" data-action="nf-open">Découvrir</button>' +
      '<button type="button" class="btn text big" data-action="nf-close">Plus tard</button>' +
    '</div>';
  el.querySelectorAll('.nf-letters span').forEach((s, i) => {
    s.style.left = (4 + (i * 37) % 92) + '%';
    s.style.animationDelay = ((i * 0.37) % 2.6).toFixed(2) + 's';
    s.style.animationDuration = (5 + (i % 4)).toFixed(1) + 's';
    s.style.fontSize = (22 + (i * 7) % 26) + 'px';
  });
  document.body.appendChild(el);
  lsSet(K_ANNOUNCE, ANNOUNCE.id); lsSet(K_NEWGRAM, '1');
  const btn = el.querySelector('[data-action="nf-open"]'); if (btn) btn.focus({ preventScroll: true });
}
function closeAnnouncement(open){
  const el = $('#newFeature');
  if (el){ el.classList.add('closing'); setTimeout(() => el.remove(), 260); }
  if (open){ if (ANNOUNCE.link) openLink(ANNOUNCE.link); else switchTab(ANNOUNCE.tab || 'grammar'); }
}
function hasNewLessons(){ return grammarLessons().some(isNewItem); }
function hasNewWords(){ return state.words.some(isNewItem); }
function isSpotlit(l){ return isNewItem(l); }
function refreshGrammarBadge(){
  const g = document.querySelector('.tabs button[data-tab="grammar"]');
  if (g){
    const fresh = hasNewLessons();
    g.classList.toggle('spotlight', fresh);
    g.classList.toggle('has-new', fresh || (lsGet(K_GRAMVISIT) !== '1' && grammarLessons().length > 0));
  }
  const v = document.querySelector('.tabs button[data-tab="list"]');
  if (v){ const fresh = hasNewWords(); v.classList.toggle('spotlight', fresh); v.classList.toggle('has-new', fresh); }
  const r = document.querySelector('.tabs button[data-tab="reader"]');
  if (r){ const fresh = practiceNew() && lsGet(K_PRACVISIT) !== '1'; r.classList.toggle('spotlight', fresh); r.classList.toggle('has-new', fresh); }
}

/* Mastery of each grammar and conjugation lesson: share of right answers over the last 30 or so questions
   of that lesson (each exercise session stores its results by lesson; older sessions on a single lesson count too). */
const MASTERY = [
  { id: 'none', label: 'À découvrir' }, { id: 'weak', label: 'À revoir' }, { id: 'mid', label: 'En cours' }, { id: 'good', label: 'Maîtrisé' }
];
function lessonMastery(){
  const per = {};
  const known = new Set(grammarLessons().map(l => l.id));
  const runs = state.history.filter(h => h.type === 'grammar' && h.total).sort((a, b) => (b.at || 0) - (a.at || 0));
  for (const h of runs){
    const by = h.byLesson || (known.has(h.lesson) ? { [h.lesson]: { ok: h.correct, n: h.total } } : null);
    if (!by) continue;
    for (const lid of Object.keys(by)){
      const b = by[lid]; if (!b || !b.n) continue;
      const p = per[lid] = per[lid] || { ok: 0, n: 0, all: 0, last: 0 };
      p.all += b.n; if (!p.last) p.last = h.at || 0;
      if (p.n < 30){ p.ok += b.ok; p.n += b.n; }
    }
  }
  return per;
}
function masteryOf(p){
  if (!p || !p.n) return 'none';
  const pct = p.ok / p.n;
  return pct >= 0.8 && p.all >= 15 ? 'good' : pct >= 0.5 ? 'mid' : 'weak';
}
function grammarStats(){
  const lessons = grammarLessons();
  if (!lessons.length) return '';
  const per = lessonMastery();
  const counts = { none: 0, weak: 0, mid: 0, good: 0 };
  lessons.forEach(l => counts[masteryOf(per[l.id])]++);
  const block = sec => {
    const list = sectionLessons(sec); if (!list.length) return '';
    return '<p class="label mastery-h">' + SECTIONS.find(([k]) => k === sec)[1] + '</p><ul class="hbars mastery">' + list.map(l => {
      const p = per[l.id]; const lv = masteryOf(p); const pct = p && p.n ? Math.round(p.ok / p.n * 100) : 0;
      return '<li class="m-' + lv + '"><span>' + esc(l.title) + '<small>' + (p ? MASTERY.find(m => m.id === lv).label + ', ' + plural(p.all, 'question', 'questions') : 'À découvrir') + '</small></span>' +
        '<span class="track-bar"><span data-w="' + pct + '"></span></span><b>' + (p ? pct + ' %' : '–') + '</b></li>';
    }).join('') + '</ul>';
  };
  return '<div class="section"><h2 class="h2">Grammaire, conjugaison et lettres</h2>' +
    '<p class="lead">' + counts.good + ' leçon' + (counts.good > 1 ? 's' : '') + ' maîtrisée' + (counts.good > 1 ? 's' : '') + ' sur ' + lessons.length + '.</p>' +
    SECTIONS.map(([k]) => block(k)).join('') +
    '<p class="hint">Bonnes réponses sur les 30 dernières questions de chaque leçon. Maîtrisé : 80 % ou plus, sur au moins 15 questions.</p>' +
    '</div>';
}
/* Work on paper: translation (self-assessed) and the blank sheet. */
function paperStats(){
  const tr = state.history.filter(h => h.type === 'translation' && h.total).sort((a, b) => (b.at || 0) - (a.at || 0));
  const bl = state.history.filter(h => h.type === 'blank' && h.total).sort((a, b) => (b.at || 0) - (a.at || 0));
  if (!tr.length && !bl.length) return '';
  let n = 0, ok = 0, close = 0;
  for (const h of tr){ if (n >= 20) break; n += h.total; ok += h.correct || 0; close += h.close || 0; }
  const lastBy = {};
  for (const h of bl){ const k = h.week === 'all' ? 'all' : String(h.week); if (!lastBy[k]) lastBy[k] = h; }
  const rows = [];
  if (tr.length) rows.push('<li><span>Traduction, ' + plural(n, 'dernière phrase', 'dernières phrases') + '</span><b>' + Math.round((ok + close * 0.5) / n * 100) + ' %</b></li>');
  Object.keys(lastBy).slice(0, 4).forEach(k => { const h = lastBy[k]; rows.push('<li><span>Feuille blanche, ' + (k === 'all' ? 'tout le programme' : 'semaine ' + k) + '</span><b>' + h.correct + ' / ' + h.total + '</b></li>'); });
  return '<div class="section"><h2 class="h2">Sur feuille</h2><ul class="exam-list">' + rows.join('') + '</ul>' +
    '<p class="hint">Traduction : phrases justes, les petites erreurs comptent pour moitié. Feuille blanche : ce que tu avais retrouvé de mémoire, la dernière fois.</p></div>';
}

/* Settings */
function audioSettings(){
  const opts = TTS.voices.length > 1
    ? '<label class="field"><span class="label">Voix arabe de l’appareil</span><select id="voiceSel">' +
      TTS.voices.map(v => '<option value="' + esc(v.voiceURI) + '"' + (TTS.voice && v.voiceURI === TTS.voice.voiceURI ? ' selected' : '') + '>' + esc(v.name) + '</option>').join('') + '</select></label>'
    : '';
  return '<div class="field"><span class="label">Prononciation</span>' +
    '<p class="hint">Les mots du cours ont une prononciation intégrée. S’il en manque une, l’app utilise la voix arabe de l’appareil si elle existe.</p>' +
    '<div class="track"><ul><li><span>Voix de cet appareil</span><span>' + esc(deviceVoiceStatus()) + '</span></li></ul></div>' +
    opts +
    (TTS.supported ? '<button type="button" class="btn ghost big" data-action="test-voice">Tester la voix de l’appareil</button>' : '') +
    '</div>';
}
function renderSettings(){
  const updated = Store.meta && Store.meta.updated ? ' Vocabulaire mis à jour le ' + esc(fmtLong(new Date(Store.meta.updated + 'T12:00:00').getTime())) + '.' : '';
  setView('<section class="stack">' +
    '<div class="head-row"><h1 class="h1">Réglages</h1><button type="button" class="btn text" data-action="close-settings">Fermer</button></div>' +
    (Reports.admin ? '<div class="field" id="reportsBox">' + reportsHtml() + '</div>' : '') +
    (Cloud.status === 'disabled' ? '' : '<div class="field" id="accountBox">' + accountHtml() + '</div><div class="field" id="notifBox">' + notifHtml() + '</div>') +
    '<div class="field" id="offlineBox">' + offlineHtml() + '</div>' +
    '<div class="field"><span class="label" id="fontLabel">Police de l’arabe</span>' +
      '<div class="font-list" role="radiogroup" aria-labelledby="fontLabel">' + FONTS.map(f =>
        '<button type="button" class="font-opt" role="radio" aria-checked="' + (state.font === f.id) + '" data-action="font" data-value="' + f.id + '">' +
          '<span class="font-meta"><b>' + f.name + '</b><span>' + f.desc + '</span></span>' +
          '<span class="font-sample" lang="ar" dir="rtl" data-font="' + esc(f.family) + '">كَاتِبٌ</span></button>').join('') +
      '</div></div>' +
    '<div class="field"><span class="label" id="sizeLabel">Taille de l’arabe</span>' + seg('size', state.arSize, [['normal', 'Normale'], ['large', 'Grande']], 'sizeLabel') + '</div>' +
    '<div class="sheet preview"><p class="sheet-meta"><span>Aperçu</span></p><p class="ar" lang="ar" dir="rtl">كَتَبَ كَاتِبٌ كِتَابٌ</p></div>' +
    audioSettings() +
    '<div class="field"><span class="label">Ma progression</span>' +
      '<p class="hint">' + (Cloud.user ? 'Tu peux aussi garder une copie de ta progression dans un fichier.' : 'Sans compte, ta progression est enregistrée sur cet appareil uniquement. Avant de changer de téléphone, sauvegarde-la, puis restaure le fichier sur le nouveau.') + '</p>' +
      '<div class="actions">' +
        '<button type="button" class="btn ghost big" data-action="export">Sauvegarder ma progression</button>' +
        '<label class="btn ghost big" for="importFile">Restaurer une sauvegarde</label>' +
        '<input type="file" id="importFile" class="sr" accept=".json,application/json">' +
        '<button type="button" class="btn danger big" data-action="reset">' + (state.confirmReset ? (Cloud.user ? 'Confirmer : tout effacer, aussi en ligne' : 'Confirmer : tout effacer') + (state.confirmReset && state.perso.length ? ' (avec ta liste personnelle)' : '') : 'Effacer ma progression') + '</button>' +
      '</div></div>' +
    '<p class="about">Version ' + APP_VERSION + '.' + updated + '</p>' +
    '</section>');
}
function exportProgress(){
  const data = { app: 'vocabulaire-arabe', format: 1, exportedAt: new Date().toISOString(), progress: Store.progress, history: Store.history };
  const name = 'progression-vocabulaire-arabe-' + dayKey(Date.now()) + '.json';
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  if (isTouch()){
    try {
      const file = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })){
        navigator.share({ files: [file], title: 'Ma progression' }).catch(() => {});
        return;
      }
    } catch(e){}
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  toast('Sauvegarde téléchargée');
}
function importProgress(file){
  const reader = new FileReader();
  reader.onload = () => {
    let data = null;
    try { data = JSON.parse(reader.result); } catch(e){}
    if (!data || data.app !== 'vocabulaire-arabe' || typeof data.progress !== 'object'){
      toast('Ce fichier n’est pas une sauvegarde de l’app.'); return;
    }
    const n = Store.merge(data);
    toast(n ? 'Progression restaurée pour ' + plural(n, 'mot', 'mots') + '.' : 'Rien de plus récent dans cette sauvegarde.');
    render();
  };
  reader.onerror = () => toast('Impossible de lire ce fichier.');
  reader.readAsText(file);
}

/* ---------- Pratique: translation and blank sheet on paper, alphabet and dictation sites ---------- */
const PRACTICE_ADDED = '2026-11-04T08:00:00+01:00';
const K_PRACVISIT = LS + 'practice-visited-v1';
function practiceNew(){ return isNewItem({ added: PRACTICE_ADDED }); }
function practiceMode(value, title, text, fresh){
  return '<button type="button" class="mode" data-action="practice" data-value="' + value + '"><span class="mode-text"><b>' + esc(title) +
    (fresh ? ' <span class="new-chip">Nouveau</span>' : '') + '</b><span>' + esc(text) + '</span></span>' + ICON.chevron + '</button>';
}
function renderPractice(){
  if (READERS[state.practice]) return renderReader();
  hideReader();
  if (state.practice === 'traduction') return renderTrSetup();
  if (state.practice === 'feuille') return renderBlankSetup();
  if (state.practice === 'chrono') return renderChrono();
  if (state.practice === 'lecture') return renderLecture();
  if (state.practice === 'coran') return renderCoran();
  if (state.practice === 'ressources') return renderResources();
  const fresh = practiceNew();
  const freshDec = isNewItem({ added: RES_ADDED });
  setView('<section class="stack">' +
    '<h1 class="h1">Pratique</h1>' + notes() +
    '<button type="button" class="poster" data-action="practice" data-value="traduction">' + photo('plume', '50% 45%') + '<span class="poster-in"><span class="part-t"><b>Traduire des phrases' + (fresh ? ' <span class="new-chip">Nouveau</span>' : '') + '</b><span>Du français vers l’arabe, sur une feuille.</span></span></span></button>' +
    '<div class="modes">' +
      practiceMode('feuille', 'La feuille blanche', 'Écris de mémoire tout ce que tu as retenu du cours, puis compare.', fresh) +
    '</div>' +
    '<h2 class="h2">Lecture et dictée</h2>' +
    '<div class="modes">' +
      (COR.list.length ? practiceMode('coran', 'Le Coran au programme', 'Écoute Al-Husary, comprends chaque verset, puis récite : l’app suit ta voix.', COR.list.some(isNewItem)) : '') +
      (lecTexts().length ? practiceMode('lecture', 'Les textes du livre', 'Écoute phrase par phrase, comprends chaque mot, puis lis en moins d’une minute.', lecTexts().some(isNewItem)) : '') +
      practiceMode('chrono', 'Lecture chronométrée', 'Lis à voix haute en temps limité, enregistre-toi et réécoute-toi.', freshDec) +
      practiceMode('lettres', 'L’alphabet', 'Les lettres et leurs sons, sur le site Ataallam de l’école.') +
      practiceMode('dictee', 'La dictée', 'Écoute et écris des mots en arabe.') +
    '</div>' +
    '<h2 class="h2">Pour aller plus loin</h2>' +
    '<div class="modes">' +
      practiceMode('ressources', 'Ressources', 'Écouter le Coran, dictionnaires en ligne, contrôles de vocabulaire.', freshDec) +
    '</div>' +
    '</section>');
}
function openPractice(which){
  state.practice = which || null;
  if (READERS[which]){ readerWhich = which; lsSet(K_READER, which); }
  render(); scrollTop();
}

/* -- Ressources : liens donnés par le Moualim et la classe (écoute du Coran, dictionnaires, vocabulaire) -- */
const RES_ADDED = '2026-12-15T10:00:00+01:00';
const RESOURCES = [
  { title: 'Écouter le Coran', items: [
    { name: 'Le Coran au programme', hash: '#coran', text: 'Dans l’app : les passages à préparer, avec Al-Husary (mu’allim ou suivi), à répéter verset par verset.' },
    { name: 'Muqri', url: 'https://fr.muqri.com/', text: 'Pour toutes les autres sourates : choisis la sourate et les versets, puis répète-les autant que tu veux. Le Moualim conseille Al-Husari (mu’allim) ou Ayman Al-Suwaid.' },
    { name: 'Le Coran page par page, sur YouTube', url: 'https://youtube.com/playlist?list=PLrjRsnDfZL_BTO4XFPHaaR7-mrYvrdB23', text: 'Récité par cheikh Ayman Suwaid : une vidéo pour chacune des 604 pages du mushaf. Pratique pour préparer ses pages chaque semaine.' },
    { name: 'Quran.com', url: 'https://quran.com/', text: 'Le texte et l’écoute, verset par verset, avec plusieurs récitateurs.' },
    { name: 'Les signes d’arrêt et de liaison', hash: '#grammaire-waqf', text: 'La leçon de l’app : où s’arrêter en lisant (م، لا، ج…).' }] },
  { title: 'Dictionnaires en ligne', note: 'Liste partagée par Nazmi (apprendre-larabe-facilement.com).', items: [
    { name: 'Arabdict', url: 'https://www.arabdict.com/fr/french-arabic', text: 'Français-arabe et arabe-français.' },
    { name: 'Almaany', url: 'https://www.almaany.com/ar/dict/ar-fr/', text: 'Arabe-français, très complet.' },
    { name: 'Reverso Context', url: 'https://context.reverso.net/traduction/arabe-francais/', text: 'Des phrases d’exemple pour voir le mot en contexte.' },
    { name: 'Glosbe', url: 'https://fr.glosbe.com/fr/ar/', text: 'Traductions et exemples.' },
    { name: 'Dict.com', url: 'https://www.dict.com/arabe-francais/', text: 'Dictionnaire arabe-français.' },
    { name: 'Larousse', url: 'https://www.larousse.fr/dictionnaires/francais-arabe/', text: 'Français-arabe.' }] },
  { title: 'Vocabulaire', items: [
    { name: 'Contrôle de vocabulaire', url: 'http://controle-voc-lamadrassah.com/', text: 'Crée un contrôle de vocabulaire et son corrigé, à faire sur papier.' },
    { name: 'Appli Madrassah (Android)', url: 'https://play.google.com/store/apps/details?id=com.mehdik.madrassah', text: 'Le vocabulaire des 2e, 3e et 4e années, par Mehdi Kermad : révision, quiz et QCM.' },
    { name: 'Appli Madrassah (iPhone)', url: 'https://apps.apple.com/app/id1552461282', text: 'La même appli, sur iPhone.' }] }
];
/* Mode d’emploi du dictionnaire Abdel-Nour (al-Mufassal), rédigé d’après la fiche d’apprendre-larabe-facilement.com. */
const ABDELNOUR = [
  'Les noms : après le mot, ج annonce le pluriel. Un nom peut avoir plusieurs pluriels.',
  'Les verbes de 3 lettres : une petite voyelle encadrée donne la voyelle de la 3e lettre au présent. Une damma pour كَتَبَ qui donne يَكْتُبُ, une kasra pour جَلَسَ qui donne يَجْلِسُ, une fatha pour مَسَحَ qui donne يَمْسَحُ.',
  'Les verbes de plus de 3 lettres : la racine est donnée entre parenthèses, et la particule qui va avec le verbe est indiquée.',
  'Le signe ~ remplace le mot de l’entrée, pour ne pas le réécrire.',
  'L’abréviation مص veut dire مَصْدَر : le nom de l’action, le masdar.'
];
function resLink(it){
  const ext = !!it.url;
  return '<a class="mode res-link" href="' + esc(ext ? it.url : it.hash) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '><span class="mode-text"><b>' + arWrap(it.name) + '</b><span>' + arWrap(it.text) + '</span></span>' +
    (ext ? '<span class="res-out" aria-label="Ouvre un autre site">↗</span>' : ICON.chevron) + '</a>';
}
function renderResources(){
  setView('<section class="stack">' +
    '<button type="button" class="btn text" data-action="practice-back">Retour</button>' +
    '<h1 class="h1">Ressources</h1>' +
    '<p class="lead">Les liens donnés par le Moualim et la classe. Ils s’ouvrent dans un autre onglet.</p>' +
    RESOURCES.map(g => '<h2 class="h2">' + esc(g.title) + '</h2>' + (g.note ? '<p class="hint">' + esc(g.note) + '</p>' : '') +
      '<div class="modes">' + g.items.map(resLink).join('') + '</div>').join('') +
    '<h2 class="h2">Chercher dans l’Abdel-Nour (al-Mufassal)</h2>' +
    '<div class="sheet res-guide"><ul>' + ABDELNOUR.map(t => '<li>' + arWrap(t) + '</li>').join('') + '</ul>' +
      '<p class="hint">D’après la fiche offerte par <a href="https://apprendre-larabe-facilement.com" target="_blank" rel="noopener">apprendre-larabe-facilement.com</a>.</p></div>' +
    '</section>');
}

/* -- Lecture chronométrée : lire à voix haute en temps limité (« moins d’une minute »), s’enregistrer et se réécouter.
      L’enregistrement reste dans le téléphone et disparaît en quittant la page ; seuls les temps sont gardés (sur l’appareil). -- */
const K_CHRONO = LS + 'chrono';
const CH = { running: false, t0: 0, timer: null, rec: null, stream: null, chunks: [], url: '', result: null };
function chronoStore(){ try { const s = JSON.parse(lsGet(K_CHRONO) || '{}'); return { opts: Object.assign({ label: '', goal: '60', record: false }, s.opts || {}), times: s.times || {} }; } catch (e) { return { opts: { label: '', goal: '60', record: false }, times: {} }; } }
function chronoSave(s){ lsSet(K_CHRONO, JSON.stringify(s)); }
function chronoFmt(ms){ const t = Math.max(0, Math.round(ms / 100)); const m = Math.floor(t / 600), s = Math.floor(t / 10) % 60; return m + ':' + String(s).padStart(2, '0') + ',' + (t % 10); }
function chronoSecs(ms){ return (Math.round(ms / 100) / 10).toLocaleString('fr-FR') + ' s'; }
function chronoSuggestions(s){
  const fromDevoirs = ((state.devoirs && state.devoirs.items) || []).filter(i => /coran|atalamou|lecture/i.test(i.id + ' ' + i.titre)).map(i => i.titre);
  return fromDevoirs.concat(Object.keys(s.times)).filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 12);
}
function chronoCleanup(keepUrl){
  clearInterval(CH.timer); CH.timer = null; CH.running = false;
  try { if (CH.rec && CH.rec.state !== 'inactive') CH.rec.stop(); } catch (e) {}
  if (CH.stream) CH.stream.getTracks().forEach(t => t.stop());
  CH.stream = null; CH.rec = null;
  if (!keepUrl && CH.url){ URL.revokeObjectURL(CH.url); CH.url = ''; }
}
function chronoPanel(s, text){
  const o = s.opts;
  if (CH.running){
    const goal = Number(o.goal) || 0;
    return (text ? '' : '<p class="lead">' + arWrap(o.label || 'Lecture') + '</p>') +
      '<div class="' + (text ? 'chrono-stick' : 'chrono-run') + '"><div class="sheet chrono-sheet"><p class="chrono-time" id="chronoTime" aria-live="off">0:00,0</p>' +
        (goal ? '<div class="chrono-bar"><span id="chronoBar"></span></div><p class="hint" id="chronoGoal">Objectif : ' + (goal % 60 ? goal + ' s' : (goal / 60) + ' min') + '</p>' : '') +
        (CH.rec ? '<p class="chrono-rec"><span class="dot"></span> Enregistrement en cours</p>' : '') + '</div>' +
      '<button type="button" class="btn primary big" data-action="chrono-stop">J’ai fini</button></div>' +
      (text || '<p class="hint">Lis à voix haute, sans t’arrêter n’importe où.</p>');
  }
  if (CH.result){
    const r = CH.result; const goal = Number(o.goal) || 0;
    const list = (s.times[o.label] || []).slice(-6).reverse();
    const best = (s.times[o.label] || []).reduce((m, x) => Math.min(m, x.ms), Infinity);
    const verdict = !goal ? '' : r.ms <= goal * 1000 ? '<p class="chrono-ok">Objectif atteint, avec ' + chronoSecs(goal * 1000 - r.ms) + ' d’avance.</p>' : '<p class="chrono-ko">Encore ' + chronoSecs(r.ms - goal * 1000) + ' de trop. Relis, puis recommence.</p>';
    return (text ? '' : '<p class="lead">' + arWrap(o.label || 'Lecture') + '</p>') +
      '<div class="sheet chrono-sheet"><p class="chrono-time">' + chronoFmt(r.ms) + '</p>' + verdict +
        (best < Infinity && list.length > 1 ? '<p class="hint">Meilleur temps : ' + chronoFmt(best) + '</p>' : '') + '</div>' +
      (CH.url ? '<div class="field"><span class="label">Ta lecture</span><audio controls src="' + CH.url + '" class="chrono-audio"></audio><p class="hint">Réécoute-toi : t’es-tu arrêté au bon endroit ? As-tu bien prononcé chaque voyelle ?</p></div>' : '') +
      '<button type="button" class="btn primary big" data-action="chrono-start">Recommencer</button>' +
      '<button type="button" class="btn ghost big" data-action="chrono-change">' + (text ? 'Changer l’objectif' : 'Changer de texte ou d’objectif') + '</button>' +
      (list.length ? '<h2 class="h2">Mes derniers temps</h2><div class="sheet chrono-list">' + list.map(x => '<p><span>' + esc(new Date(x.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })) + '</span><b>' + chronoFmt(x.ms) + '</b></p>').join('') + '</div>' : '');
  }
  return '';
}
function renderChrono(){
  const s = chronoStore(); const o = s.opts;
  const top = '<button type="button" class="btn text" data-action="practice-back">Retour</button><h1 class="h1">Lecture chronométrée</h1>';
  const panel = chronoPanel(s); if (panel){ setView('<section class="stack">' + top + panel + '</section>'); return; }
  const sugg = chronoSuggestions(s);
  setView('<section class="stack">' + top +
    '<p class="lead">Comme le demande le Moualim : lire le texte d’une traite, en moins d’une minute, sans s’arrêter n’importe où.</p>' +
    '<label class="field"><span class="label">Ce que tu lis</span><input class="input" id="chronoLabel" list="chronoList" placeholder="Par exemple : Atalamou 3, texte 1" value="' + esc(o.label) + '" maxlength="80">' +
      '<datalist id="chronoList">' + sugg.map(v => '<option value="' + esc(v) + '">').join('') + '</datalist></label>' +
    '<div class="field"><span class="label" id="chGoalL">Objectif</span>' + seg('chgoal', o.goal, [['30', '30 s'], ['60', '1 min'], ['120', '2 min'], ['0', 'Sans']], 'chGoalL') + '</div>' +
    '<label class="check"><input type="checkbox" id="chronoRec"' + (o.record ? ' checked' : '') + '> <span>M’enregistrer pour me réécouter<br><small class="hint">L’enregistrement reste sur ton téléphone et disparaît quand tu quittes la page.</small></span></label>' +
    '<button type="button" class="btn primary big" data-action="chrono-start">Démarrer</button>' +
    '<h2 class="h2">Pour bien lire</h2>' +
    '<div class="sheet res-guide"><ul>' + READ_TIPS.map(t => '<li>' + arWrap(t) + '</li>').join('') + '</ul></div>' +
    '</section>');
}
/* Conseils de lecture, valables pour tous les textes du livre. */
const READ_TIPS = [
  'Le signe ﷺ après le nom du Prophète se lit en entier : صَلَّى اللّٰهُ عَلَيْهِ وَسَلَّمَ.',
  'Le petit signe après le nom d’un Compagnon se lit رَضِيَ اللّٰهُ عَنْهُ, et pour une femme رَضِيَ اللّٰهُ عَنْهَا.',
  'Le tanwîn ـً suivi d’un alif se lit «\u00a0an\u00a0» : le alif ne s’entend pas.',
  'Devant une lettre solaire, le ل de ال ne se prononce pas : on double la lettre qui suit.',
  'Lis d’abord lentement, mot par mot, puis accélère. Ne t’arrête qu’aux virgules et aux points.'
];
async function chronoStart(){
  const s = chronoStore();
  const lab = document.getElementById('chronoLabel'); const rec = document.getElementById('chronoRec');
  if (lab) s.opts.label = lab.value.trim().slice(0, 80);
  if (rec) s.opts.record = rec.checked;
  chronoSave(s);
  chronoCleanup(false); CH.result = null; CH.chunks = [];
  if (s.opts.record && navigator.mediaDevices && window.MediaRecorder){
    try {
      CH.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
      CH.rec = new MediaRecorder(CH.stream, type ? { mimeType: type } : undefined);
      CH.rec.ondataavailable = e => { if (e.data && e.data.size) CH.chunks.push(e.data); };
      CH.rec.onstop = () => {
        if (CH.chunks.length){ CH.url = URL.createObjectURL(new Blob(CH.chunks, { type: CH.chunks[0].type || type || 'audio/webm' })); if (CH.result && ['chrono', 'lecture'].includes(state.practice)) render(); }
      };
      CH.rec.start();
    } catch (e) { chronoCleanup(false); toast('Micro indisponible : le chrono marche quand même, sans enregistrement.'); }
  } else if (s.opts.record) toast('Ce téléphone ne permet pas l’enregistrement : le chrono marche quand même.');
  CH.running = true; CH.t0 = performance.now();
  render();
  const goal = Number(s.opts.goal) || 0;
  CH.timer = setInterval(() => {
    const el = document.getElementById('chronoTime');
    if (!el){ chronoCleanup(false); return; }     /* page quittée : on arrête tout */
    const ms = performance.now() - CH.t0;
    el.textContent = chronoFmt(ms);
    const bar = document.getElementById('chronoBar');
    if (bar && goal){ bar.style.width = Math.min(100, ms / goal / 10) + '%'; bar.classList.toggle('over', ms > goal * 1000); }
  }, 100);
}
function chronoStop(){
  if (!CH.running) return;
  const ms = performance.now() - CH.t0;
  clearInterval(CH.timer); CH.timer = null; CH.running = false;
  try { if (CH.rec && CH.rec.state !== 'inactive') CH.rec.stop(); } catch (e) {}
  if (CH.stream) CH.stream.getTracks().forEach(t => t.stop());
  CH.stream = null; CH.rec = null;
  const s = chronoStore(); const key = s.opts.label || 'Lecture';
  s.times[key] = (s.times[key] || []).concat([{ at: Date.now(), ms: Math.round(ms) }]).slice(-20);
  chronoSave(s);
  CH.result = { ms };
  render();
}

/* -- Les textes du livre (lecture.json, lecture/<id>.bin), réservés à la classe --
      Le site est public : le texte et ses sons sont chiffrés, et s'ouvrent avec le code de classe (tools/lecture.mjs).
      Il faut aussi être connecté (demande de Sammy, 23 décembre) : la clé tirée du code est rangée dans le compte de
      l'élève, et l'accès le suit sur ses autres appareils. La connexion est contrôlée par l'app ; la vraie protection
      du fichier, c'est le chiffrement. */
const K_CLASSE = LS + 'classe', K_LECTURE = LS + 'lecture';
const LEC = { list: null, key: lsGet(K_CLASSE) || '', busy: false, error: '', id: '', tab: 'ecouter', data: {}, on: false, cur: 0, wait: 0, heard: new Set(), au: null, gloss: '' };
const LEC_RATES = { '0.8': 'lente', '1': 'normale', '1.17': 'rapide' };
const LEC_MODES = { all: 'Tout le texte', repeat: 'Répète après la voix', loop: 'La même phrase en boucle' };
const LEC_ICON = {
  play: '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path d="M6 5h4.4v14H6zM13.6 5H18v14h-4.4z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M6 5h2.6v14H6zM20 5v14L9.5 12z"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M15.4 5H18v14h-2.6zM4 5l10.5 7L4 19z"/></svg>'
};
function lecPref(){ return lsJson(K_LECTURE, { mode: 'all', rate: '1', vow: true, size: 30 }); }
const unB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const toB64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
async function lecOpenBytes(buf, raw){
  const key = await crypto.subtle.importKey('raw', unB64(raw), 'AES-GCM', false, ['decrypt']);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
}
async function loadLecture(){
  try {
    const r = await fetch('lecture.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status);
    LEC.list = await r.json();
    if (LEC.key) lecOpenBytes(unB64(LEC.list.temoin), LEC.key).catch(() => lecLock());   /* le code de classe a changé */
  } catch (e) { LEC.list = LEC.list || { textes: [] }; }
}
function lecLock(){ LEC.key = ''; LEC.data = {}; lsSet(K_CLASSE, ''); if (state.practice === 'lecture') render(); }
/* Connecté ? Tant que Firebase n'a pas répondu (hors connexion, démarrage), on se fie au dernier compte de l'appareil. */
function lecSigned(){ return Cloud.status === 'disabled' || !!Cloud.user || (!Cloud.known && !!lsGet(K_UID)); }
function lecOnUser(){
  if (Cloud.user && Cloud.replace){ LEC.key = ''; LEC.data = {}; lsSet(K_CLASSE, ''); }   /* autre compte sur cet appareil */
  if (!lecSigned()) lecStop();
  const code = LEC.pending;
  if (Cloud.user && code){ LEC.pending = ''; lecUnlock(code); return; }
  if (state.loaded && state.tab === 'reader' && state.practice === 'lecture' && !state.session && !state.settings) render();
}
function lecTexts(){ const L = (LEC.list && LEC.list.textes) || []; return avOn() ? L.concat(AV.d.textes.filter(x => !L.some(y => y.id === x.id))) : L; }
function lecFiles(){ return LEC.key ? lecTexts().filter(x => !x.av).map(x => 'lecture/' + x.id + '.bin') : []; }
/* Le code tapé par l'élève (ou reçu dans un lien #classe-XXXXX-XXXXX) donne la clé ; le « témoin » dit s'il est bon. */
async function lecUnlock(code){
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (LEC.busy) return false;
  if (!lecSigned()){ LEC.pending = LEC.typed = code; if (state.practice === 'lecture') render(); return false; }
  if (code.length < 10){ LEC.error = 'Le code a 10 caractères, lettres et chiffres.'; render(); return false; }
  LEC.busy = true; LEC.error = ''; if (state.practice === 'lecture') render();
  try {
    if (!LEC.list || !LEC.list.temoin) await loadLecture();
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
    const raw = toB64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unB64(LEC.list.sel), iterations: LEC.list.tours }, base, 256));
    await lecOpenBytes(unB64(LEC.list.temoin), raw);
    LEC.key = raw; lsSet(K_CLASSE, raw); lecToAccount(); warmAudioCache();
    toast('Les textes de la classe sont ouverts sur ton compte.');
    return true;
  } catch (e) {
    LEC.error = LEC.list && LEC.list.temoin ? 'Ce n’est pas le bon code. Vérifie chaque lettre, ou demande-le dans le groupe de la classe.' : 'Impossible de vérifier le code sans connexion.';
    return false;
  } finally { LEC.busy = false; if (state.practice === 'lecture') render(); }
}
function lecToAccount(){
  const api = Cloud.api();
  if (!LEC.key || !api || !Cloud.user || !Cloud.profileLoaded || (Cloud.profile && Cloud.profile.classe === LEC.key)) return;
  Cloud.profile = Object.assign({}, Cloud.profile, { classe: LEC.key });
  api.saveProfile(Cloud.profile).catch(() => {});
}
function lecFromAccount(){
  const k = Cloud.profile && Cloud.profile.classe;
  if (LEC.key){ lecToAccount(); return; }
  if (!k || !LEC.list || !LEC.list.temoin) return;
  lecOpenBytes(unB64(LEC.list.temoin), k).then(() => { LEC.key = k; lsSet(K_CLASSE, k); warmAudioCache(); if (state.tab === 'reader' && !state.session && !state.settings) render(); }).catch(() => {});
}
async function lecLoad(id){
  if (LEC.data[id] || LEC.busy) return;
  const av = lecTexts().find(x => x.id === id && x.av); if (av){ LEC.data[id] = av; render(); return; }
  LEC.busy = true; LEC.error = '';
  try {
    const r = await fetch('lecture/' + id + '.bin'); if (!r.ok) throw new Error('HTTP ' + r.status);
    const buf = await lecOpenBytes(new Uint8Array(await r.arrayBuffer()), LEC.key), n = new DataView(buf).getUint32(0, true);
    const x = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    x.urls = x.sons.map(([at, len]) => URL.createObjectURL(new Blob([new Uint8Array(buf, 4 + n + at, len)], { type: 'audio/mpeg' })));
    x.sonsMots = {};
    for (const [f, [at, len]] of Object.entries(x.motsSons || {})) x.sonsMots[sonCle(f)] = URL.createObjectURL(new Blob([new Uint8Array(buf, 4 + n + at, len)], { type: 'audio/mp4' }));
    LEC.data[id] = x;
  } catch (e) { LEC.error = navigator.onLine ? 'Le texte ne s’est pas ouvert. Réessaie dans un instant.' : 'Ce texte n’est pas encore sur ton téléphone : ouvre-le une fois avec une connexion.'; }
  LEC.busy = false; if (state.practice === 'lecture') render();
}
function lecTitle(x){ return x.livre + ', ' + x.court.replace(/^./, c => c.toLowerCase()); }
function renderLecture(){
  const back = '<button type="button" class="btn text" data-action="practice-back">Retour</button>', texts = lecTexts();
  const signed = lecSigned();
  if (!signed || (!LEC.key && !(texts.find(y => y.id === LEC.id) || {}).av)){
    const x = texts.find(y => y.id === LEC.id) || texts[0];
    setView('<section class="stack">' + back + '<h1 class="h1">Les textes du livre</h1>' +
      '<p class="lead">Écoute chaque phrase, comprends-la, puis lis le texte en moins d’une minute.</p>' +
      (x ? '<div class="sheet"><p class="sheet-meta"><span>' + esc(x.livre) + '</span><span>' + esc(x.court) + '</span></p><p class="ar lec-lock" lang="ar" dir="rtl">' + esc(x.titre) + '</p></div>' : '') +
      (!signed ? '<p class="hint">Ces textes viennent du livre : ils sont réservés aux élèves de la classe. Connecte-toi' + (LEC.pending ? ' : ton code est gardé, tu n’auras pas à le retaper.' : ', puis tape le code de la classe.') + '</p><div class="field" id="accountBox">' + accountHtml() + '</div></section>' :
      '<form id="classeForm" class="field" novalidate><label class="label" for="classeCode">Code de la classe</label>' +
        '<input id="classeCode" class="input lec-code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="14" placeholder="XXXXX-XXXXX" value="' + esc(LEC.typed || '') + '">' +
        (LEC.error ? '<p class="err" role="alert">' + esc(LEC.error) + '</p>' : '') +
        '<button type="submit" class="btn primary big"' + (LEC.busy ? ' disabled' : '') + '>' + (LEC.busy ? 'Ouverture…' : 'Ouvrir les textes') + '</button></form>' +
      '<p class="hint">Tu ne tapes le code qu’une fois : ton compte le garde pour tous tes appareils. Si tu ne l’as pas, demande-le dans le groupe de la classe.</p></section>'));
    return;
  }
  if (!LEC.id && texts.length === 1) LEC.id = texts[0].id;
  const meta = texts.find(y => y.id === LEC.id);
  if (!meta){
    setView('<section class="stack">' + back + '<h1 class="h1">Les textes du livre</h1>' +
      (texts.length ? '<div class="modes">' + texts.slice().reverse().map(y => '<button type="button" class="mode" data-action="lec-open" data-id="' + esc(y.id) + '"><span class="mode-text"><b>' + esc(y.court) + ' : ' + arWrap(y.titre) + '</b><span>' + (y.av ? 'En avance. ' : '') + esc(y.livre + ', ' + y.fr.toLowerCase()) + '</span></span>' + ICON.chevron + '</button>').join('') + '</div>' : '<p class="hint">Aucun texte pour l’instant.</p>') + '</section>');
    return;
  }
  const x = LEC.data[meta.id];
  const head = back + '<div class="lec-head"><h1 class="ar" lang="ar" dir="rtl">' + esc(meta.titre) + '</h1><p>' + esc(meta.fr) + '. ' + esc(lecTitle(meta)) + '.</p></div>';
  if (!x){
    if (!LEC.error) setTimeout(() => lecLoad(meta.id), 0);
    setView('<section class="stack">' + head + (LEC.error ? '<p class="note">' + esc(LEC.error) + '</p><button type="button" class="btn ghost big" data-action="lec-retry">Réessayer</button>' : '<p class="loading">Ouverture du texte…</p>') + '</section>');
    return;
  }
  const P = lecPref(), tab = LEC.tab, running = tab === 'chrono' && CH.running;
  const seg3 = running ? '' : seg('lectab', tab, [['ecouter', 'Écouter'], ['comprendre', 'Comprendre'], ['reciter', 'Réciter'], ['chrono', 'Chrono']], 'lecTabL') + '<span class="sr" id="lecTabL">Partie</span>';
  const tools = '<div class="lec-tools">' + (tab === 'chrono' ? '' : '<button type="button" class="btn small" data-action="lec-rate">Vitesse ' + LEC_RATES[P.rate] + '</button>') +
    '<button type="button" class="btn small" data-action="lec-vow">' + (P.vow ? 'Sans voyelles' : 'Avec voyelles') + '</button>' +
    '<span class="lec-size"><button type="button" class="btn small" data-action="lec-size" data-d="-3" aria-label="A− : réduire le texte">A−</button><button type="button" class="btn small" data-action="lec-size" data-d="3" aria-label="A+ : agrandir le texte">A+</button></span></div>';
  const cuts = [0].concat(x.para || [], [x.phrases.length]);
  const flow = '<div class="lec-flow ar" lang="ar" dir="rtl">' + cuts.slice(0, -1).map((a, i) => '<p>' + x.phrases.slice(a, cuts[i + 1]).map((f, j) =>
    tab === 'ecouter' ? '<span class="ph" role="button" tabindex="0" data-action="lec-say" data-i="' + (a + j) + '">' + lecWords(x, a + j, P) + '</span>' : '<span>' + lecWords(x, a + j, P) + '</span>').join(' ') + '</p>').join('') + '</div>';
  if (tab === 'reciter') return renderReciter(x, meta, head + seg3, P);
  let body;
  if (tab === 'chrono'){
    const s = chronoStore();
    s.opts.label = lecTitle(meta); chronoSave(s);
    const panel = chronoPanel(s, running ? flow : ' ');
    body = running ? panel : (panel ||
      '<p class="lead">Lis à voix haute, d’une traite, sans t’arrêter n’importe où. Le texte s’affiche quand le chrono démarre.</p>' +
      '<div class="field"><span class="label" id="chGoalL">Objectif</span>' + seg('chgoal', s.opts.goal, [['30', '30 s'], ['60', '1 min'], ['120', '2 min'], ['0', 'Sans']], 'chGoalL') + '</div>' +
      '<label class="check"><input type="checkbox" id="chronoRec"' + (s.opts.record ? ' checked' : '') + '> <span>M’enregistrer pour me réécouter<br><small class="hint">L’enregistrement reste sur ton téléphone et disparaît quand tu quittes la page.</small></span></label>' +
      '<button type="button" class="btn primary big" data-action="chrono-start">Démarrer</button>');
  } else if (tab === 'comprendre'){
    body = '<p class="hint">Touche n’importe quel mot pour l’entendre et voir son sens. En bleu, le vocabulaire de la classe ; les autres, tu peux les ajouter à ta liste personnelle.</p>' + tools +
      '<ol class="lec-list">' + x.phrases.map((f, i) => '<li data-i="' + i + '"><button type="button" class="icon-btn" data-action="lec-say" data-i="' + i + '" aria-label="Écouter la phrase ' + (i + 1) + '">' + ICON.speaker + '</button>' +
        '<div><p class="lec-ar ar" lang="ar" dir="rtl">' + lecWords(x, i, P, true) + '</p><p class="lec-fr">' + esc(f.fr) + '</p></div></li>').join('') + '</ol>' +
      ((x.notes || []).length ? '<h2 class="h2">À remarquer</h2><div class="lec-notes">' + x.notes.map(n => '<p><b>' + esc(n.t) + '</b>' + arWrap(n.x) + '</p>').join('') + '</div>' : '') +
      '<button type="button" class="btn text report-link" data-action="lec-report">Signaler une erreur dans ce texte</button>';
  } else {
    body = '<div class="field">' + seg('lecmode', P.mode, [['all', 'Enchaîner'], ['repeat', 'Répéter'], ['loop', 'Boucle']], 'lecModeL') + '<span class="sr" id="lecModeL">Mode d’écoute</span></div>' + tools + flow +
      '<p class="hint">Touche une phrase pour l’écouter. Pour le sens de chaque mot, va dans « Comprendre ».</p>';
  }
  setView('<section class="stack lecture' + (tab === 'chrono' ? '' : ' with-dock') + '" style="--lec:' + P.size + 'px">' + (running ? '' : head + seg3) + body + '</section>' +
    (tab === 'chrono' ? '' : '<div class="lec-dock"><div class="lec-segs" aria-hidden="true">' + x.phrases.map(() => '<i></i>').join('') + '</div><div class="lec-row">' +
      '<button type="button" data-action="lec-step" data-d="-1" aria-label="Phrase précédente">' + LEC_ICON.prev + '</button><button type="button" class="go" data-action="lec-play" aria-label="Écouter"></button>' +
      '<button type="button" data-action="lec-step" data-d="1" aria-label="Phrase suivante">' + LEC_ICON.next + '</button><p role="status"><b></b><span></span></p></div></div>'));
  lecMark(false);
}
/* Les mots d'une phrase : [mot, forme de base, sens ici, identifiant, remarque], { f: formule, s: sens } (ﷺ…), ou un signe de ponctuation.
   En bleu, le vocabulaire de la classe ; dans Comprendre, tous les mots se touchent. */
function lecWords(x, i, P, study){
  const bare = s => P.vow ? s : s.replace(/[\u064B-\u0652\u0670]/g, ''), M = x.phrases[i].m, stop = m => typeof m === 'string' && /^[،.]$/.test(m);
  let h = '';
  M.forEach((m, k) => {
    if (stop(m)) return;
    const end = stop(M[k + 1]) ? M[k + 1] : '';
    const k1 = Array.isArray(m) && (!m[3] && m[1] && m.length < 4 || isClassWord(m[3])) ? 'k' : '';
    const w = typeof m === 'string' ? esc(bare(m)) : m.f ? (study && m.s ? motBtn({ f: m.f, s: m.s }, esc(bare(m.f)), 'fo') : '<span class="fo">' + esc(bare(m.f)) + '</span>')
      : study ? motBtn({ f: m[0], b: m[1] || '', s: m[2] || '', r: m[3] || '', n: m[4] || '' }, esc(bare(m[0])), k1) : k1 ? '<span class="k">' + esc(bare(m[0])) + '</span>' : esc(bare(m[0]));
    h += (k ? ' ' : '') + (end ? '<span class="np">' + w + end + '</span>' : w);
  });
  return h;
}
/* -- Réciter : l'élève lit à voix haute, l'app le suit mot à mot --
      Le modèle d'écoute (ecoute/, 24 Mo à télécharger) se télécharge une fois, à la demande, et tourne sur le téléphone : la voix
      n'est jamais envoyée ; elle reste en mémoire le temps du bilan, pour comparer. Le calcul se fait dans un travailleur (ecoute/moteur.js), l'écran reste fluide. */
const REC_FILES = { 'ecoute/modele.onnx': 24869045, 'ecoute/ort-wasm-simd-threaded.wasm': 14848852, 'ecoute/ort.wasm.min.mjs': 53684, 'ecoute/ort-wasm-simd-threaded.mjs': 24738, 'ecoute/modele.json': 4848 };
const REC_FORM = { 'ﷺ': 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ' }, REC_MB = 24;      /* compressé par GitHub Pages ; 40 Mo une fois sur le téléphone */
const REC = { have: null, pct: -1, w: null, ready: false, on: false, wait: false, mots: [], id: '', etat: null, fin: null, clips: {}, justes: {}, joue: '', veut: '', au: null, err: '', ctx: null, stream: null, lock: null, vol: 0, t0: 0 };
const REC_MIC = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>', REC_STOP = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/></svg>';
/* Ce que l'élève récite : un texte du livre, ou un passage du Coran (corTexte). */
function recNow(){ const p = COR.tab === 'reciter' ? corNow() : null; return p ? corTexte(p) : LEC.tab === 'reciter' ? lecNow() : null; }
function recSupported(){ return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.AudioWorkletNode && window.Worker && window.WebAssembly && window.caches); }
async function recCheck(){
  let ok = true; try { const c = await caches.open('vocab-files-1'); for (const f of Object.keys(REC_FILES)) if (!(await c.match(new URL(f, location.href).href))) ok = false; } catch (e) { ok = false; }
  REC.have = ok; if (recNow()) render();
}
async function recDownload(){
  if (REC.pct >= 0) return;
  const total = Object.values(REC_FILES).reduce((a, b) => a + b, 0); let got = 0; REC.pct = 0; REC.err = ''; render();
  try {
    const c = await caches.open('vocab-files-1');
    for (const [f, size] of Object.entries(REC_FILES)){
      const url = new URL(f, location.href).href, before = got;
      if (!(await c.match(url))){
        const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok || !r.body) throw new Error('HTTP ' + r.status);
        const rd = r.body.getReader(), parts = []; let n = 0;
        for (;;){ const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got = before + n; recPct(Math.min(99, Math.floor(got / total * 100))); }
        if (n !== size) throw new Error('taille');
        await c.put(url, new Response(new Blob(parts), { headers: { 'Content-Type': f.endsWith('.wasm') ? 'application/wasm' : f.endsWith('.mjs') ? 'text/javascript' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' } }));
      }
      got = before + size; recPct(Math.min(99, Math.floor(got / total * 100)));
    }
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    REC.have = true;
  } catch (e) { REC.err = navigator.onLine ? 'Le téléchargement s’est arrêté. Réessaie : ce qui est déjà reçu est gardé.' : 'Il faut une connexion pour ce premier téléchargement.'; }
  REC.pct = -1; if (recNow()) render();
}
function recPct(n){ if (n === REC.pct) return; REC.pct = n; const b = $('#recBar'); if (b){ b.style.width = n + '%'; $('#recPct').textContent = n + ' %'; } }
/* Le texte mot par mot. Une formule (ﷺ) compte pour un seul morceau à l'écran, et on peut ne pas la dire. */
async function recWords(x){
  const m = REC.m = await import(new URL('ecoute/suivi.js', location.href).href), P = [], out = [];
  x.phrases.forEach((f, i) => { const ws = []; f.m.forEach((t, k) => { const s = typeof t === 'string' ? t : t.f ? REC_FORM[t.f] || t.f : t[0]; s.split(/\s+/).forEach((w, j) => { if (/[\u0621-\u064A]/.test(w)) ws.push({ t: w, i, id: t.f ? i + '-' + k : i + '-' + k + '-' + j, libre: !!t.f || !!f.libre }); }); }); P.push(ws); });
  if (x.coran) P.unshift(COR_REFUGE.split(' ').map(w => ({ t: w, i: -1, id: '', libre: true })));      /* dite ou non avant de réciter, jamais affichée ni jugée */
  (x.coran ? m.sonsCoran : m.sons)(P.map(ws => ws.map(w => w.t))).forEach((l, i) => l.forEach((formes, j) => out.push(Object.assign(P[i][j], { formes }))));
  return out;
}
function recFlow(x, P){
  const bare = s => P.vow ? s : s.replace(/[\u064B-\u0652\u0670]/g, ''), stop = t => typeof t === 'string' && /^[،.]$/.test(t), cuts = [0].concat(x.para || [], [x.phrases.length]);
  const one = i => x.phrases[i].m.map((t, k, M) => {
    if (stop(t)) return '';
    const end = stop(M[k + 1]) ? M[k + 1] : '', sp = (id, s, c) => '<span class="w' + (c || '') + '" data-w="' + id + '">' + esc(bare(s)) + '</span>';
    const h = t.f ? sp(i + '-' + k, t.f, ' fo') : (typeof t === 'string' ? t : t[0]).split(/\s+/).map((w, j) => /[\u0621-\u064A]/.test(w) ? sp(i + '-' + k + '-' + j, w) : esc(w)).join(' ');
    if (!end) return h; const at = h.lastIndexOf('<span'); return h.slice(0, at) + '<span class="np">' + h.slice(at) + end + '</span>';
  }).filter(Boolean).join(' ');
  return '<div class="lec-flow rec-flow ar" lang="ar" dir="rtl">' + cuts.slice(0, -1).map((a, q) => '<p>' + x.phrases.slice(a, cuts[q + 1]).map((f, j) => '<span>' + one(a + j) + '</span>').join(' ') + '</p>').join('') + '</div>';
}
function renderReciter(x, meta, top, P){
  const C = x.coran, size = ' style="--lec:' + P.size + 'px"', limits = C ? '<p class="hint">L’app suit ta place et repère les mots sautés ou très différents. Elle ne juge pas le tajwid, entend mal les lettres proches ' + arWrap('(ح et ه, ص et س)') + ' et peut se tromper : le Moualim a le dernier mot. Ta voix reste sur ton téléphone, juste le temps de te réécouter : elle s’efface quand tu quittes la page.</p>' : '<p class="hint">L’app suit ta place et repère les mots sautés ou très différents. Elle entend mal les lettres proches ' + arWrap('(ح et ه, ص et س)') + ' et peut se tromper : le Moualim a le dernier mot. Ta voix reste sur ton téléphone, juste le temps de te réécouter : elle s’efface quand tu quittes la page.</p>';
  if (REC.id !== meta.id){ REC.id = meta.id; REC.etat = REC.fin = null; REC.err = ''; }
  if (!recSupported()){ setView('<section class="stack lecture"' + size + '>' + top + '<p class="note">Ce navigateur ne permet pas de suivre ta voix. Essaie avec Chrome ou Safari à jour, ou utilise « Chrono » pour lire et te réécouter.</p></section>'); return; }
  if (REC.have === null){ recCheck(); setView('<section class="stack lecture"' + size + '>' + top + '<p class="loading">Un instant…</p></section>'); return; }
  if (!REC.have){
    setView('<section class="stack lecture"' + size + '>' + top + '<p class="lead">' + (C ? 'Récite à voix haute, avec ou sans le texte' : 'Lis le texte à voix haute') + ' : le mot que tu dis s’allume, et l’app note les mots à reprendre.</p>' +
      (REC.err ? '<p class="note" role="alert">' + esc(REC.err) + '</p>' : '') +
      (REC.pct >= 0 ? '<div class="rec-dl" role="status"><span class="dv-bar" aria-hidden="true"><span id="recBar" style="width:' + REC.pct + '%"></span></span><b>Téléchargement : <span id="recPct">' + REC.pct + ' %</span></b></div>' : '<button type="button" class="btn primary big" data-action="rec-dl">Télécharger l’écoute (' + REC_MB + ' Mo)</button>') +
      '<p class="hint">Une seule fois, plutôt en Wi-Fi (40 Mo sur le téléphone). Ensuite cela marche sans connexion.</p>' + limits + '</section>');
    return;
  }
  const sz = C ? 'cor-size' : 'lec-size';
  const tools = '<div class="lec-tools' + (C ? ' cor-tools' : '') + '">' + (C ? '<button type="button" class="btn small" data-action="cor-hide" aria-pressed="' + !!P.hide + '">' + (P.hide ? 'Montrer le texte' : 'Cacher le texte pour réciter') + '</button>' : '<button type="button" class="btn small" data-action="lec-vow">' + (P.vow ? 'Sans voyelles' : 'Avec voyelles') + '</button>') +
    '<span class="lec-size"><button type="button" class="btn small" data-action="' + sz + '" data-d="-3" aria-label="A− : réduire le texte">A−</button><button type="button" class="btn small" data-action="' + sz + '" data-d="3" aria-label="A+ : agrandir le texte">A+</button></span></div>';
  setView('<section class="stack lecture with-dock rec' + (REC.on ? ' on' : '') + '"' + size + '>' + (REC.on ? '' : top) + (REC.err ? '<p class="note" role="alert">' + esc(REC.err) + '</p>' : '') + (REC.fin && !REC.on ? recBilan(x) : '') + (REC.on ? '' : tools + recRytChoix(x)) + (C ? corFlow(x, P) + (P.hide ? '<p class="hint">Les mots apparaissent quand tu les récites. Bloqué ? Touche le verset pour le voir.</p>' : '') : recFlow(x, P)) + (REC.on ? '' : limits) + '</section>' +
    '<div class="lec-dock"><div class="lec-segs" aria-hidden="true">' + x.phrases.map(() => '<i></i>').join('') + '</div><div class="lec-row rec-row"><button type="button" class="go" data-action="rec-go"></button><p role="status"><b></b><span></span></p></div></div>');
  recPaint(true); recRytPreparer(x);
  setTimeout(() => { if (recNow() && REC.have && !REC.w && !REC.err) recWorker(); }, 400);     /* modèle prêt avant de toucher le micro */
}
/* Met à jour les mots et la barre du bas sans redessiner la page. */
function recPaint(all){
  const x = recNow(), dock = $('.lec-dock'); if (!x || !dock || !REC.have) return;
  const E = REC.on || REC.fin ? REC.etat : null, by = {}; let ici = '', ph = -1; const seen = new Set();
  if (E) REC.mots.forEach((m, n) => {
    const o = E.mots[n], c = by[m.id] = by[m.id] || { s: 0 };
    if (o){ if (o.s === 1 || o.s === 2) seen.add(m.i); c.s = m.libre ? (o.s < 3 ? 1 : c.s) : o.s; }
    if (REC.on && n === E.ici){ ici = m.id; ph = m.i; }
  });
  view.querySelectorAll('.rec-flow .w').forEach(e => { const s = (by[e.dataset.w] || {}).s, c = 'w' + (e.classList.contains('fo') ? ' fo' : '') + (s === 1 ? ' lu' : s === 2 ? ' ver' : s ? ' sau' : '') + (e.dataset.w === ici ? ' ici' : ''); if (e.className !== c) e.className = c; });
  dock.querySelectorAll('.lec-segs i').forEach((e, i) => { e.className = i === ph ? 'now' : seen.has(i) ? 'done' : ''; });
  const go = dock.querySelector('.go'), k = REC.on || REC.wait ? 'stop' : 'mic'; if (go.dataset.k !== k){ go.dataset.k = k; go.innerHTML = k === 'stop' ? REC_STOP : REC_MIC; go.setAttribute('aria-label', k === 'stop' ? 'Arrêter' : 'Commencer à lire'); }
  const st = dock.querySelector('p'), a = REC.wait ? 'Préparation…' : REC.on ? recRytTexte() || 'Je t’écoute' : REC.fin ? 'Recommencer' : x.coran ? 'Récite à voix haute' : 'Lis à voix haute';
  const b = REC.wait ? 'Quelques secondes la première fois' : REC.on ? (E && E.retard > 4000 ? 'Ton téléphone a un peu de retard, continue.' : ph >= 0 ? recPh(x, ph) + (x.coran ? '' : ' sur ' + x.phrases.length) : REC.muet ? 'Je n’entends rien : parle plus près du micro.' : 'Commence où tu veux') : x.coran ? 'Touche le micro, puis récite' : 'Touche le micro, puis lis';
  st.setAttribute('aria-live', REC.on && recRytTexte() ? 'off' : 'polite');      /* l'écart change sans arrêt : un lecteur d'écran ne doit pas parler par-dessus l'élève */
  if (st.firstElementChild.textContent !== a) st.firstElementChild.textContent = a; if (st.lastElementChild.textContent !== b) st.lastElementChild.textContent = b;
  const ec = REC.on ? recEcart() : null; dock.classList.toggle('retard', ec != null && ec <= -1.5); dock.classList.toggle('avance', ec != null && ec >= 1.5);
  if (REC.on && ici && !all) recSuivre();
}
/* Le texte défile tout seul : dès que le mot dit passe sous le milieu de la partie visible, sa ligne remonte vers le haut.
   Si l'élève fait défiler lui-même, on le laisse faire quelques secondes. */
function recSuivre(){
  const e = view.querySelector('.w.ici'), dock = $('.lec-dock'), now = performance.now(); if (!e || !dock || now - (REC.doigt || 0) < 3000 || now - (REC.defile || 0) < 700) return;
  const r = e.getBoundingClientRect(), haut = 70, bas = dock.getBoundingClientRect().top; if (r.top >= haut && r.top <= haut + (bas - haut) * .45) return;
  const y = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, scrollY + r.top - haut - (bas - haut) * .12)); if (Math.abs(y - scrollY) < 8) return;
  REC.defile = now; scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
for (const ev of ['touchmove', 'wheel']) addEventListener(ev, () => { if (REC.on) REC.doigt = performance.now(); }, { passive: true });
/* -- Le rythme à suivre (demande de Sammy, 31 décembre) --
      Un trait avance sous le texte à la vitesse de la voix modèle, ou pour finir dans le temps du Chrono. Il part au premier mot reconnu.
      L'écart se calcule sur le moment où chaque mot a été dit, pas sur celui où l'app l'a reconnu. */
const RYT = { id: '', durees: null, plan: null, cours: '' };
function recBut(){ return Number(chronoStore().opts.goal) || 60; }
function recRyt(x){ return x.coran ? corPref().ryt || 'husary' : lecPref().ryt || 'modele'; }
function recRytChoix(x){
  const g = recBut(), o = x.coran ? [['non', 'Sans'], ['husary', 'Al-Husary'], ['muallim', 'Mu’allim']] : [['non', 'Sans'], ['modele', 'Voix modèle'], ['but', g < 60 ? 'En ' + g + ' s' : 'En ' + g / 60 + ' min']];
  return '<div class="field"><span class="label" id="recRytL">Rythme à suivre</span>' + seg('recryt', recRyt(x), o, 'recRytL') + '<p class="hint" id="recRytP" role="status"></p></div>';
}
/* La durée de chaque phrase dans la voix modèle. Sans connexion et sans ce son sur le téléphone : pas de repère. */
async function recRytPreparer(x){
  const r = recRyt(x), voix = x.coran ? r : 'modele', id = (x.coran ? x.id : REC.id) + voix; if (r === 'non' || RYT.id === id || RYT.cours === id) return;
  RYT.cours = id;
  try {
    const m = await import(new URL('ecoute/suivi.js', location.href).href), D = [];
    for (let i = 0; i < x.phrases.length; i++){
      const s = x.coran ? await corKeep(corUrl(x.coran, x.phrases[i].v, voix)) : await fetch(x.urls[i]);
      D.push(m.voix((await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await s.arrayBuffer())).getChannelData(0), 16000));
      if (RYT.cours !== id) return;
    }
    RYT.id = id; RYT.durees = D; RYT.plan = null;
  } catch (e) { RYT.id = ''; RYT.durees = null; const p = $('#recRytP'); if (p) p.textContent = 'Rythme indisponible : il faut du réseau la première fois, pour charger la voix modèle. Tu peux réciter sans.'; }
  RYT.cours = '';
}
function recRytPlan(x){
  const r = recRyt(x); if (r === 'non' || !RYT.durees || RYT.id !== (x.coran ? x.id + r : REC.id + 'modele') || !REC.m || !REC.mots.length) return null;
  if (!RYT.plan) RYT.plan = REC.m.rythme(REC.mots, RYT.durees, r === 'but' ? recBut() : 0);
  return RYT.plan;
}
/* À chaque nouveau mot reconnu : avance (+) ou retard (-), en secondes. */
function recRytSuivre(){
  const x = recNow(), E = REC.etat, plan = x && recRytPlan(x); if (!plan || !E || E.ici < 0 || !plan[E.ici] || E.ici === REC.rytMot) return;
  const o = E.depuis / 1000 - plan[E.ici].d; REC.rytMot = E.ici; REC.rytN++;
  if (REC.rytN <= 2) REC.ryt0 = o;                          /* départ : calé sur les deux premiers mots */
  const e = REC.ryt0 - o; REC.ecart = REC.rytN <= 2 ? 0 : REC.ecart * .4 + e * .6;
  if (Math.abs(e) > 10 && recRyt(x) !== 'but'){ REC.ryt0 = o; REC.ecart = 0; REC.recale = performance.now(); }      /* reprise plus haut, longue pause : le trait revient sur l'élève */
  if (REC.rytN >= 2 && !REC.rytRaf) REC.rytRaf = requestAnimationFrame(recRytTrait);
}
/* L'écart du moment : si l'élève s'arrête, le retard continue de grandir sans attendre le mot suivant. */
function recEcart(){
  const x = recNow(), plan = x && recRytPlan(x), E = REC.etat; if (!plan || !E || REC.rytN < 2 || REC.ecart == null) return null;
  const s = plan[E.ici + 1]; if (!s) return REC.ecart;
  return Math.min(REC.ecart, s.d - ((performance.now() - REC.debut) / 1000 - REC.ryt0) + 1 + (E.retard || 0) / 1000);      /* 1 s : le temps de reconnaître un mot */
}
function recRytTexte(){
  const e = recEcart(); if (e == null) return '';
  if (performance.now() - (REC.recale || -9e9) < 2500) return 'Le repère repart avec toi';
  const n = Math.round(Math.abs(e)); return n < 2 ? 'Dans le rythme' : (e > 0 ? 'En avance de ' : 'En retard de ') + n + ' s';
}
/* Le trait qui avance : sa place vient de l'horloge, pas de la voix. */
function recRytTrait(){
  REC.rytRaf = 0; const x = recNow(), flow = $('.rec-flow'), plan = x && REC.on ? recRytPlan(x) : null; if (!plan || !flow) return;
  let el = flow.querySelector('.rec-ryt'); if (!el){ el = document.createElement('i'); el.className = 'rec-ryt'; el.setAttribute('aria-hidden', 'true'); flow.appendChild(el); }
  const t = (performance.now() - REC.debut) / 1000 - REC.ryt0; let n = -1; for (let i = 0; i < plan.length; i++) if (plan[i] && plan[i].d <= t) n = i;
  el.hidden = n < 0;
  if (n >= 0){
    const id = REC.mots[n].id, G = []; REC.mots.forEach((m, i) => { if (m.id === id) G.push(i); });
    const e = flow.querySelector('.w[data-w="' + id + '"]'), R = e ? [...e.getClientRects()].filter(r => r.width > 1) : [];
    if (R.length){
      const p = plan[n], part = matchMedia('(prefers-reduced-motion: reduce)').matches ? .5 : Math.min(1, (t - p.d) / Math.max(.05, p.f - p.d)), q = Math.min(.999, (G.indexOf(n) + part) / G.length) * R.length, r = R[Math.floor(q)], h = flow.getBoundingClientRect();
      el.style.transform = 'translate(' + (r.right - (q % 1) * r.width - h.left - flow.clientLeft - 13).toFixed(1) + 'px,' + (r.bottom - h.top - flow.clientTop - 1).toFixed(1) + 'px)';
    }
  }
  REC.rytRaf = requestAnimationFrame(recRytTrait);
}
const REC_SON = { a: 'a', i: 'i', u: 'u', A: 'â long', I: 'î long', U: 'û long' };
const recSon = s => /^[aiu]ن$/.test(s) ? s[0] + 'n' : REC_SON[s] || s;
const recPh = (x, i) => x.coran ? (x.phrases[i].v ? 'Verset ' + x.phrases[i].v : 'Basmala') : 'Phrase ' + (i + 1);
/* Une phrase du bilan : chaque mot signalé, avec le mot juste seul, le même mot dit par l'élève, et la phrase entière. */
function recLigne(x, i, l, say){
  const C = x.coran, b = (k, t, cls) => '<button type="button" class="btn small' + (REC.joue === k ? ' on' : REC.veut === k ? ' att' : '') + '" data-action="' + cls + '" data-k="' + k + '" data-i="' + i + '" aria-label="Écouter : ' + t.toLowerCase() + '">' + t + '</button>', tout = b('p' + i, C ? 'Le verset' : 'La phrase', 'rec-phrase');
  if (l.every(([, o]) => o.s === 3) && l.length === REC.mots.filter(m => m.i === i && !m.libre).length) return '<li><p><b>' + recPh(x, i) + '</b> <span>' + (C ? 'sauté' : 'sautée') + '</span></p><div class="rec-son">' + tout + '</div></li>';
  /* Le mot entier, la lettre en cause en rouge. Pour un texte du livre, on écrit aussi le mot tel qu'entendu ; jamais pour le Coran : un mot du mushaf ne s'écrit que juste. */
  const mot = (m, o) => {
    const t = m.t.replace(/[،.]/g, ''), L = o.de && REC.m ? REC.m.lettre(t, o.f, o.i, o.a) : null, bdi = h => '<bdi class="ar' + (C ? ' cor' : '') + '" lang="ar">' + h + '</bdi>', vu = (L, x) => bdi(splitHtml([[L.av, ''], [x, 'faux'], [L.ap, '']]));
    if (!L) return bdi(esc(t)) + ' <span>' + arWrap(say(o)) + '</span>';
    const quoi = arWrap('«\u00a0' + recSon(o.a) + '\u00a0» au lieu de «\u00a0' + recSon(o.de) + '\u00a0»');
    return vu(L, L.l) + (!C && L.autre ? '<span class="rec-entendu">j’ai entendu ' + vu(L, L.autre) + '</span>' : '') + ' <span>' + (C || !L.autre ? 'j’ai entendu ' : '') + quoi + '</span>';
  };
  return l.map(([m, o, n]) => '<li><p>' + mot(m, o) + '</p><div class="rec-son">' + b('m' + n, 'Mot juste', 'rec-mot') + (o.d != null ? b('v' + n, 'Ma voix', 'rec-mot') : '') + tout + '</div></li>').join('');
}
/* -- Comparer : le mot juste et le mot dit, isolés sur le téléphone (couper, dans suivi.js) --
      Le mot juste vient du son déjà dans l'app (la phrase du texte, ou le verset d'Al-Husary) : rien à préparer pour un nouveau texte. */
function recWav(x, rate){
  const n = x.length, b = new DataView(new ArrayBuffer(44 + n * 2)), T = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); let p = 0; for (const v of x) p = Math.max(p, Math.abs(v));
  const g = p ? Math.min(12, .85 / p) : 1, F = Math.min(n / 2, rate * .012);
  T(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); T(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, rate, true); b.setUint32(28, rate * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); T(36, 'data'); b.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, x[i] * g * Math.min(1, i / F, (n - 1 - i) / F) * 32767, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
function recEffacer(){ recTais(); for (const u of Object.values(REC.clips)) if (u) URL.revokeObjectURL(u); REC.clips = {}; REC.justes = {}; REC.veut = ''; }
/* Dès le bilan affiché, les mots signalés se préparent en arrière-plan ; le mot touché passe devant. */
async function recPreparer(x){
  const E = REC.fin.mots, turn = REC.turn, w = REC.w, bad = REC.mots.map((m, n) => [m, E[n], n]).filter(([m, o]) => o && o.s > 1 && !m.libre), ph = [...new Set(bad.map(([m]) => m.i))];
  for (const [m, o, n] of bad) if (o.d != null) w.postMessage({ mot: { k: 'v' + n, d: o.d, z: o.z, formes: m.formes } });
  for (const i of ph){
    const L = bad.filter(([m]) => m.i === i), n0 = REC.mots.findIndex(m => m.i === i), M = REC.mots.filter(m => m.i === i);
    if (L.length === M.length && L.every(([, o]) => o.s === 3)) continue;
    let juste = null;
    try {
      const r = x.coran ? await corKeep(corUrl(x.coran, x.phrases[i].v)) : await fetch(x.urls[i]), a = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await r.arrayBuffer());
      juste = a.getChannelData(0);
    } catch (e) {}
    if (turn !== REC.turn || w !== REC.w) return;
    if (!juste){ L.forEach(([, , n]) => recClip({ k: 'm' + n, rate: 0 })); continue; }
    REC.justes[i] = juste; w.postMessage({ phrase: { i, pcm: juste, rate: 44100, mots: M.map(m => ({ formes: m.formes })) } });
    for (const [, , n] of L) w.postMessage({ mot: { k: 'm' + n, phrase: i, w: n - n0 } });
  }
}
function recClip(c){
  const n = Number(c.k.slice(1)), juste = c.k[0] === 'm' && c.z ? REC.justes[REC.mots[n].i] : null;
  REC.clips[c.k] = juste ? recWav(juste.subarray(Math.floor(c.a * 44100), Math.floor(c.z * 44100)), 44100) : c.pcm ? recWav(c.pcm, c.rate) : '';
  if (REC.veut === c.k){ REC.veut = ''; recJoue(c.k); }
}
function recBoutons(){ view.querySelectorAll('.rec-son .btn').forEach(b => { b.classList.toggle('on', REC.joue === b.dataset.k); b.classList.toggle('att', REC.veut === b.dataset.k); }); }
function recTais(){ REC.joue = ''; if (REC.au) REC.au.pause(); }
function recJoue(k){
  const x = recNow(); if (!x || !REC.fin) return;
  const deja = REC.joue === k; lecStop(); corStop(); recTais(); REC.veut = '';
  if (deja) return recBoutons();
  if (!REC.au){ REC.au = new Audio(); REC.au.addEventListener('ended', () => { REC.joue = ''; recBoutons(); }); }
  if (currentAudio){ currentAudio.pause(); currentAudio = null; }
  const au = REC.au, i = Number(k.slice(1)); let u = REC.clips[k];
  if (k[0] === 'p') u = x.coran ? COR.urls[corUrl(x.coran, x.phrases[i].v)] || corUrl(x.coran, x.phrases[i].v) : x.urls[i];
  if (u === undefined){      /* pas encore prêt : on garde le droit de jouer (iPhone l'exige dans le geste), et le mot passe devant */
    REC.veut = k; if (REC.w) REC.w.postMessage({ vite: k }); au.src = REC.vide = REC.vide || recWav(new Float32Array(800), 16000); au.play().catch(() => {}); return recBoutons();
  }
  if (!u){ toast(k[0] === 'v' ? 'Je n’ai pas réussi à isoler ce mot dans ta voix.' : 'Je n’ai pas réussi à isoler ce mot. Écoute ' + (x.coran ? 'le verset.' : 'la phrase.')); return recBoutons(); }
  REC.joue = k; au.src = u; au.play().catch(e => { if (e && e.name === 'AbortError') return; REC.joue = ''; recBoutons(); toast(k[0] === 'p' && !navigator.onLine ? 'Pas de connexion pour ce son.' : 'Le son n’a pas démarré, touche encore.'); });
  recBoutons();
}
function recRytBilan(x){
  const p = recRytPlan(x), L = p && p.filter(Boolean); if (!L || !L.length || !REC.fin.ms) return '';
  const r = recRyt(x); return '<p>Rythme choisi : ' + chronoFmt((L[L.length - 1].f - L[0].d) * 1000).replace(/[.,]\d+$/, '') + (r === 'but' ? '.' : ', ' + (r === 'modele' ? 'comme la voix modèle.' : r === 'husary' ? 'comme Al-Husary.' : 'comme Al-Husary mu’allim.')) + '</p>';
}
function recBilan(x){
  const F = REC.fin, E = F.mots, lus = new Set(), bad = new Map(); let n = 0;
  REC.mots.forEach((m, k) => { const o = E[k]; if (!o || m.i < 0 || x.phrases[m.i].libre) return; if (o.s < 3){ lus.add(m.i); n++; } if (o.s > 1 && !m.libre){ if (!bad.has(m.i)) bad.set(m.i, []); bad.get(m.i).push([m, o, k]); } });
  if (!n) return '<div class="sheet rec-bilan"><h2 class="h2">Je n’ai pas reconnu ta lecture</h2><p>Rapproche-toi du micro, dans un endroit calme, et lis à ton rythme.</p></div>';
  const C = x.coran, total = x.phrases.filter(f => !f.libre).length, tout = lus.size === total, say = o => o.s === 3 ? 'sauté' : o.s === 4 ? 'pas reconnu' : o.fin ? 'la fin du mot : j’ai entendu «\u00a0-' + recSon(o.a) + '\u00a0»' : o.de ? 'écrit «\u00a0' + recSon(o.de) + '\u00a0», j’ai entendu «\u00a0' + recSon(o.a) + '\u00a0»' : 'à vérifier';
  const nb = [...bad.values()].reduce((a, l) => a + l.length, 0);
  return '<div class="sheet rec-bilan" id="recBilan" tabindex="-1"><h2 class="h2">' + (tout ? (C ? 'Récité en entier' : 'Texte lu en entier') : (C ? plural(lus.size, 'verset récité', 'versets récités') : plural(lus.size, 'phrase lue', 'phrases lues')) + ' sur ' + total) + (F.ms ? ' en ' + chronoFmt(F.ms).replace(/[.,]\d+$/, '') : '') + '</h2>' + (tout ? recRytBilan(x) : '') +
    (nb ? '<p>À vérifier : ' + plural(nb, 'mot', 'mots') + '. Écoute le mot juste, puis le tien : l’app aussi peut se tromper.</p><ul class="rec-list">' + [...bad].map(([i, l]) => recLigne(x, i, l, say)).join('') + '</ul>'
      : '<p>Aucun mot sauté, et rien d’étrange à l’oreille de l’app. ' + (C ? (tout ? (corPref().hide ? 'Continue comme ça, un peu chaque jour.' : 'Essaie maintenant en cachant le texte.') : 'Continue avec la suite du passage.') : tout ? 'Essaie maintenant sans voyelles, ou avec le chrono.' : 'Continue avec la suite du texte.') + '</p>') + '</div>';
}
function recWorker(){
  if (REC.w) return;
  REC.w = new Worker(new URL('ecoute/moteur.js', location.href).href, { type: 'module' }); REC.ready = false;
  const w = REC.w;
  w.onmessage = ({ data: m }) => {
    if (w !== REC.w) return;
    if (m.ready){ REC.ready = true; if (REC.go) REC.go(); }
    else if (m.etat && REC.on){ REC.etat = m.etat; if (m.etat.ici >= 0 && !REC.t0) REC.t0 = m.etat.t; recRytSuivre(); recPaint(); if (m.etat.bout || m.etat.calme > 25000) recStop(); }
    else if (m.fini) recDone(m.fini);
    else if (m.clip) recClip(m.clip);
    else if (m.erreur){ console.warn('écoute', m.erreur); recFail('L’écoute s’est arrêtée. Réessaie ; si cela recommence, ferme d’autres applications puis rouvre l’app.'); }
  };
  w.onerror = e => { e.preventDefault && e.preventDefault(); if (w === REC.w) recFail('L’écoute ne démarre pas sur ce navigateur.'); };
  w.postMessage({ load: true });
}
async function recStart(){
  const x = recNow(); if (!x || REC.on || REC.wait) return;
  lecStop(); corStop(); recEffacer(); COR.shown = new Set(); view.querySelectorAll('.ay.seen').forEach(e => e.classList.remove('seen')); REC.err = ''; REC.wait = true; REC.fin = REC.etat = null; REC.t0 = 0; REC.doigt = REC.defile = 0; REC.rytMot = -1; REC.rytN = 0; REC.ecart = null; REC.recale = 0; REC.debut = 0; RYT.plan = null; REC.muet = false; REC.vol = 0; recPaint();
  const turn = REC.turn = (REC.turn || 0) + 1;
  try {
    /* Le contexte audio se crée dans le geste de l'élève : iPhone l'exige. */
    const ctx = REC.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.resume) ctx.resume().catch(() => {});
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
    if (turn !== REC.turn || !recNow()){ stream.getTracks().forEach(t => t.stop()); return; }
    REC.stream = stream; stream.getTracks().forEach(t => { t.onended = () => { if (REC.stream === stream) recStop(); }; }); recWorker();
    if (ctx.state !== 'running') await ctx.resume().catch(() => {});
    const ready = REC.ready ? Promise.resolve() : new Promise(r => { REC.go = r; });
    REC.mots = await recWords(x); await ctx.audioWorklet.addModule(new URL('ecoute/micro.js', location.href).href); await ready; REC.go = null;
    if (turn !== REC.turn || !recNow() || !REC.w) return;
    REC.w.postMessage({ start: REC.mots.map(m => ({ formes: m.formes, libre: m.libre })) });
    const src = ctx.createMediaStreamSource(stream), tap = new AudioWorkletNode(ctx, 'micro'), mute = ctx.createGain(); mute.gain.value = 0;
    REC.wait = false; REC.on = true; const t0 = performance.now();
    tap.port.onmessage = ({ data: b }) => {
      if (!REC.on || turn !== REC.turn) return;
      if (!REC.debut) REC.debut = performance.now() - b.length / ctx.sampleRate * 1000;      /* l'heure du premier son */
      let s = 0; for (let i = 0; i < b.length; i += 4) s += b[i] * b[i]; const v = Math.sqrt(s / (b.length / 4)); REC.vol = Math.max(REC.vol * .97, v);
      const go = $('.rec-row .go'); if (go) go.style.setProperty('--vol', Math.min(1, v * 9).toFixed(2));
      const muet = performance.now() - t0 > 3500 && REC.vol < .003; if (muet !== REC.muet){ REC.muet = muet; recPaint(); }
      REC.w.postMessage({ pcm: b, rate: ctx.sampleRate }, [b.buffer]);
    };
    src.connect(tap); tap.connect(mute); mute.connect(ctx.destination);
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (REC.on) REC.lock = l; else l.release(); }).catch(() => {});
    render(); scrollTo(0, 0);
  } catch (e) {
    if (turn !== REC.turn) return;
    recFail(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'Le micro est bloqué. Autorise-le pour ce site dans les réglages du téléphone ou du navigateur, puis réessaie.' : e && e.name === 'NotFoundError' ? 'Aucun micro trouvé sur cet appareil.' : 'L’écoute n’a pas démarré. Réessaie dans un instant.');
  }
}
function recMicOff(){
  if (REC.stream) REC.stream.getTracks().forEach(t => t.stop()); REC.stream = null;
  if (REC.ctx) REC.ctx.close().catch(() => {}); REC.ctx = null;
  if (REC.lock) REC.lock.release().catch(() => {}); REC.lock = null;
}
function recStop(){ if (REC.wait){ REC.turn++; REC.wait = false; recMicOff(); render(); return; } if (!REC.on) return; REC.on = false; REC.wait = true; recMicOff(); REC.w.postMessage({ stop: true }); recPaint(); }
function recDone(e){
  if (!REC.wait) return; REC.wait = false; REC.etat = REC.fin = Object.assign(e, { ms: REC.t0 ? Math.max(0, e.t - e.calme - REC.t0) : 0 });
  if (recNow()){ render(); scrollTo(0, 0); const b = $('#recBilan'); if (b) b.focus({ preventScroll: true }); recPreparer(recNow()); }
}
function recFail(msg){ REC.turn = (REC.turn || 0) + 1; REC.on = REC.wait = false; recMicOff(); recEffacer(); if (REC.w){ REC.w.terminate(); REC.w = null; REC.ready = false; } REC.err = msg; if (recNow()) render(); }
/* Page quittée : le micro se coupe, et le modèle rend sa mémoire. */
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && (REC.on || REC.wait)) recStop(); });
function recClose(){ REC.turn = (REC.turn || 0) + 1; REC.on = REC.wait = false; recMicOff(); if (REC.w) REC.w.terminate(); REC.w = null; REC.ready = false; recEffacer(); REC.etat = REC.fin = null; REC.err = ''; }
function lecNow(){ return state.tab === 'reader' && state.practice === 'lecture' && !state.session && !state.settings ? LEC.data[LEC.id] : null; }
function lecSay(i){
  const x = lecNow(); if (!x) return;
  clearTimeout(LEC.wait);
  if (!LEC.au){ LEC.au = new Audio(); LEC.au.addEventListener('ended', lecEnded); }
  if (currentAudio){ currentAudio.pause(); currentAudio = null; }
  const n = x.phrases.length; LEC.cur = (i + n) % n; LEC.on = true;
  const au = LEC.au, rate = Number(lecPref().rate) || 1;
  au.src = x.urls[LEC.cur]; au.playbackRate = rate; if ('preservesPitch' in au) au.preservesPitch = true;
  const p = au.play(); if (p && p.then) p.then(() => { au.playbackRate = rate; }).catch(e => { if (e && e.name === 'AbortError') return; LEC.on = false; lecMark(false, 'Le son n’a pas démarré, touche encore.'); });
  lecMark(true);
}
function lecStop(){ clearTimeout(LEC.wait); LEC.on = false; if (LEC.au) LEC.au.pause(); }
function lecEnded(){
  const x = lecNow(); if (!x || !LEC.on) return lecStop();
  LEC.heard.add(LEC.id + LEC.cur);
  const P = lecPref(), last = LEC.cur === x.phrases.length - 1;
  const next = () => { if (last){ lecStop(); LEC.cur = 0; lecMark(false, 'Texte terminé.'); } else lecSay(LEC.cur + 1); };
  if (P.mode === 'loop') return lecSay(LEC.cur);
  if (P.mode === 'repeat'){
    lecMark(false, 'À toi ! Répète la phrase.', true);
    LEC.wait = setTimeout(next, (LEC.au.duration * 1.25 / (Number(P.rate) || 1) + .6) * 1000);
  } else next();
}
/* Met à jour la phrase en cours sans redessiner la page (le défilement ne bouge pas). */
function lecMark(scroll, msg, you){
  const dock = $('.lec-dock'), x = lecNow(); if (!dock || !x) return;
  if (LEC.tab === 'reciter') return;
  view.querySelectorAll('.ph, .lec-list li').forEach(e => e.classList.toggle('now', LEC.on && Number(e.dataset.i) === LEC.cur));
  dock.querySelectorAll('.lec-segs i').forEach((e, i) => { e.className = LEC.on && i === LEC.cur ? 'now' : LEC.heard.has(LEC.id + i) ? 'done' : ''; });
  const go = dock.querySelector('.go'); go.innerHTML = LEC.on ? LEC_ICON.pause : LEC_ICON.play; go.setAttribute('aria-label', LEC.on ? 'Mettre en pause' : 'Écouter');
  const st = dock.querySelector('p'); st.classList.toggle('you', !!you);
  st.firstElementChild.textContent = 'Phrase ' + (LEC.cur + 1) + ' sur ' + x.phrases.length; st.lastElementChild.textContent = msg || LEC_MODES[lecPref().mode];
  if (scroll){ const e = view.querySelector('.now'), r = e && e.getBoundingClientRect(); if (r && (r.top < 60 || r.bottom > innerHeight - 190)) e.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
}
function lecSet(patch){ lsSet(K_LECTURE, JSON.stringify(Object.assign(lecPref(), patch))); }
function openLecture(id, tab){ if (LEC.id !== (id || '')) { lecStop(); LEC.cur = 0; } LEC.id = id || ''; LEC.tab = tab || 'ecouter'; LEC.error = ''; openPractice('lecture'); }

/* -- Le Coran au programme (coran.json) : écouter Al-Husary verset par verset et répéter --
      Texte du mushaf de Médine, avec sa police. Récitations d'everyayah.com, un fichier par verset, gardées sur le
      téléphone dans leur propre cache : le service worker n'y touche pas. Seuls les passages donnés en devoir y sont. */
const COR_RECS = { muallim: ['Al-Husary mu’allim', 'Husary_Muallim_128kbps'], husary: ['Al-Husary', 'Husary_128kbps'] };
const COR_CACHE = 'coran-audio-1', K_CORAN = LS + 'coran', COR_TIMES = ['1', '3', '5', '10'];
const COR = { list: [], fiches: {}, tr: null, id: '', tab: 'ecouter', texte: null, cur: 0, rep: 0, on: false, wait: 0, au: null, urls: {}, heard: new Set(), shown: new Set(), range: {}, ready: '', tune: false };
function corPref(){ return lsJson(K_CORAN, { rec: 'muallim', n: '1', gap: false, loop: false, hide: false, size: 30 }); }
function corSet(patch){ lsSet(K_CORAN, JSON.stringify(Object.assign(corPref(), patch))); }
async function loadCoran(){ try { const r = await fetch('coran.json', { cache: 'no-cache' }); if (r.ok){ const d = await r.json(); COR.list = d.passages || []; COR.fiches = d.fiches || {}; COR.tr = d.traduction || null; } } catch(e){} }
function corFind(id){ return COR.list.find(p => p.id === id) || null; }
/* Au programme : le passage est dans les devoirs en cours. */
function corCurrent(){ const d = devoirsActive(), links = d ? d.items.map(i => i.lien) : []; return COR.list.filter(p => links.includes('#coran-' + p.id)); }
/* Verset 0 = la basmala qui ouvre la sourate (récitée, mais pas comptée). */
function corUrl(p, v, rec){ const n = v ? String(p.sourate).padStart(3, '0') + String(v).padStart(3, '0') : '001001'; return 'https://everyayah.com/data/' + COR_RECS[rec || corPref().rec][1] + '/' + n + '.mp3'; }
function corVerses(p){ const out = p.basmala ? [0] : []; for (let v = p.de; v <= p.a; v++) out.push(v); return out; }
function corRange(p){ const r = COR.range[p.id] || [p.de, p.a]; return { a: Math.max(p.de, r[0]), b: Math.min(p.a, r[1]) }; }
function corPlaylist(p){ const r = corRange(p); return corVerses(p).filter(v => v ? v >= r.a && v <= r.b : r.a === p.de); }
function corFiles(){ return corCurrent().concat(COR.list.filter(p => p.av)).flatMap(p => corVerses(p).map(v => corUrl(p, v))); }
async function corKeep(url){
  const c = await caches.open(COR_CACHE); let r = await c.match(url);
  if (!r){ r = await fetch(url, { mode: 'cors' }); if (!r.ok) throw new Error('HTTP ' + r.status); await c.put(url, r.clone()); }
  return r;
}
/* Prépare tous les versets du passage : la lecture s'enchaîne sans attendre, et marche ensuite sans connexion. */
async function corPrepare(p){
  const rec = corPref().rec, key = p.id + rec, todo = [...new Set(corVerses(p).map(v => corUrl(p, v, rec)))].filter(u => !COR.urls[u]);
  let i = 0, bad = 0;
  const worker = async () => { while (i < todo.length){ const u = todo[i++]; try { COR.urls[u] = URL.createObjectURL(await (await corKeep(u)).blob()); } catch(e){ bad++; } } };
  await Promise.all([worker(), worker(), worker()]);
  if (!bad) COR.ready = key;
  const e = $('#corReady'); if (e && COR.id === p.id && corPref().rec === rec) e.textContent = corReadyText(p, bad);
}
function corReadyText(p, bad){ return COR.ready === p.id + corPref().rec ? 'Ce passage est sur ton téléphone : il marche aussi sans connexion.' : bad ? (navigator.onLine ? 'Le site des récitations ne répond pas bien. Réessaie dans un instant.' : 'Ce passage n’est pas encore sur ton téléphone : ouvre-le une fois avec une connexion.') : 'Préparation de l’écoute…'; }
function corNow(){ return state.tab === 'reader' && state.practice === 'coran' && !state.session && !state.settings && !state.detailId ? corFind(COR.id) : null; }
function corLabel(p){ return p.nom + (p.de === 1 && p.a === p.total ? '' : ', versets ' + p.de + ' à ' + p.a); }
const arNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
/* Le passage choisi, découpé en mots pour « Réciter ». Les mots restent ceux du mushaf, tels quels ; la basmala qui ouvre la
   sourate est facultative, comme la demande de protection (COR_REFUGE), que l'app reconnaît sans l'afficher. */
const COR_REFUGE = 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ';
function corTexte(p){
  const list = corPlaylist(p), id = 'coran-' + p.id + '-' + list[0] + '-' + list[list.length - 1];
  if (!COR.texte || COR.texte.id !== id) COR.texte = { id, coran: p, phrases: list.map(v => ({ v, libre: !v, m: (v ? p.versets[v - p.de] : p.basmala).split(' ').map(w => [w]) })) };
  return COR.texte;
}
function corFlow(x, P){
  const one = (f, i) => '<span class="ay' + (COR.shown.has(f.v) ? ' seen' : '') + '"' + (P.hide ? ' role="button" tabindex="0" data-action="rec-voir" data-v="' + f.v + '"' : '') + '>' + f.m.map((m, k) => '<span class="w" data-w="' + i + '-' + k + '-0">' + esc(m[0]) + '</span>').join(' ') + (f.v ? '\u00a0<span class="no">۝' + arNum(f.v) + '</span>' : '') + '</span>';
  const H = x.phrases.map(one), bas = !x.phrases[0].v;
  return '<div class="sheet cor-text rec-flow' + (P.hide ? ' cache' : '') + '" lang="ar" dir="rtl">' + (bas ? '<p class="cor-bas">' + H.shift() + '</p>' : '') + H.map(h => '<p>' + h + '</p>').join('') + '</div>';
}
/* Les mots d'un verset, à toucher : le sens de chaque mot vient de tools/traduire.mjs, copié tel quel ; « fiches » relie une forme du
   mushaf à sa fiche. Un signe seul (۞) n'est pas un mot. fort(w) : mot à mettre en couleur. */
function corMots(ar, sens, fort){
  let i = 0;
  return ar.split(' ').map(w => {
    const seul = /^[\u06D6-\u06DC\u06DE\u06E9]$/.test(w), s = seul || !sens ? '' : sens[i++], r = COR.fiches[w] || '';
    const h = s ? motBtn({ f: w, r, s, q: 1 }, '', isClassWord(r) ? 'k' : '') : esc(w);
    return fort && fort(w) ? '<mark>' + h + '</mark>' : h;
  }).join(' ');
}
function corNote(t){ return t ? '<details class="cor-note"><summary>Note du traducteur</summary><p>' + t.split('\n').map(arWrap).join('<br>') + '</p></details>' : ''; }
const CREDIT_MOTS = '. Sens de chaque mot : <a href="https://github.com/DrUsamaN/CoranMot" target="_blank" rel="noopener">CoranMot</a>, Dr Usama Nonnenmacher.';
function corCredit(p){ return p && p.credit ? p.credit + CREDIT_MOTS : COR.tr ? 'Traduction des versets et notes : ' + esc(COR.tr.nom) + ', publiée par <a href="https://quranenc.com/fr/browse/french_hameedullah" target="_blank" rel="noopener">' + esc(COR.tr.source) + '</a>, version ' + esc(COR.tr.version) + CREDIT_MOTS : ''; }
function openCoran(id){ COR.tab = 'ecouter'; if (COR.id !== id){ corStop(); COR.cur = null; COR.rep = 0; COR.shown = new Set(); } COR.id = id || ''; openPractice('coran'); }

function renderCoran(){
  const back = '<button type="button" class="btn text" data-action="practice-back">Retour</button>', p = corFind(COR.id);
  if (!p){
    const now = corCurrent(), old = COR.list.filter(x => !now.includes(x) && !x.av), d = devoirsActive();
    const group = (title, list) => list.length ? '<h2 class="h2">' + title + '</h2><div class="modes">' + list.map(x => '<button type="button" class="mode" data-action="cor-open" data-id="' + esc(x.id) + '"><span class="mode-text"><b>' + esc(corLabel(x)) + '</b><span>' + arWrap(x.but || x.sens) + '</span></span><span class="ar cor-li" lang="ar" dir="rtl">' + esc(x.ar.replace(/^\S+ /, '')) + '</span></button>').join('') + '</div>' : '';
    setView('<section class="stack">' + back + '<h1 class="h1">Le Coran au programme</h1><p class="lead">Écoute cheikh Al-Husary verset par verset, répète, puis récite : l’app te suit mot à mot.</p>' +
      group(d ? 'À préparer pour le ' + fmtLong(Date.parse(d.pour)) : 'À préparer', now) + group('En avance, pour toi seul', COR.list.filter(x => x.av)) + group('Déjà vu', old) +
      (COR.list.length ? '' : '<p class="hint">Aucun passage pour l’instant.</p>') +
      '<h2 class="h2">Pour bien lire</h2><div class="modes"><button type="button" class="mode" data-action="cor-waqf"><span class="mode-text"><b>Les signes d’arrêt et de liaison</b><span>Où s’arrêter, où continuer.</span></span>' + ICON.chevron + '</button></div></section>');
    return;
  }
  const P = corPref(), r = corRange(p), list = corPlaylist(p);
  const top = back + '<div class="lec-head"><h1 class="ar" lang="ar" dir="rtl">' + esc(p.ar) + '</h1><p>' + esc(corLabel(p)) + '. Page ' + p.page + ' du mushaf.</p></div>' +
    seg('cortab', COR.tab, [['ecouter', 'Écouter'], ['comprendre', 'Comprendre'], ['reciter', 'Réciter']], 'corTabL') + '<span class="sr" id="corTabL">Partie</span>';
  const part = r.a === p.de && r.b === p.a ? '' : '<p class="hint">' + (r.a === r.b ? 'Verset ' + r.a + ' seulement' : 'Versets ' + r.a + ' à ' + r.b) + ', comme choisi dans « Écouter ». <button type="button" class="btn text" data-action="rec-tout">Tout le passage</button></p>';
  const size = '<span class="lec-size"><button type="button" class="btn small" data-action="cor-size" data-d="-3" aria-label="A− : réduire le texte">A−</button><button type="button" class="btn small" data-action="cor-size" data-d="3" aria-label="A+ : agrandir le texte">A+</button></span>';
  const dock = '<div class="lec-dock"><div class="lec-segs" aria-hidden="true">' + list.map(v => '<i data-v="' + v + '"></i>').join('') + '</div><div class="lec-row">' +
    '<button type="button" data-action="cor-step" data-d="-1" aria-label="Verset précédent">' + LEC_ICON.prev + '</button><button type="button" class="go" data-action="cor-play" aria-label="Écouter"></button>' +
    '<button type="button" data-action="cor-step" data-d="1" aria-label="Verset suivant">' + LEC_ICON.next + '</button><p role="status"><b></b><span></span></p></div></div>';
  if (COR.tab === 'reciter'){
    const x = corTexte(p);
    renderReciter(x, x, top + part, P);
    if (COR.ready !== p.id + P.rec) corPrepare(p);      /* pour réécouter un verset depuis le bilan */
    return;
  }
  if (COR.cur == null || !list.includes(COR.cur)) COR.cur = list[0];
  if (COR.tab === 'comprendre'){
    const row = v => { const t = v ? p.versets[v - p.de] : p.basmala, x = (v ? (p.tr || [])[v - p.de] : p.basmalaTr) || {};
      return '<li data-v="' + v + '"><button type="button" class="icon-btn" data-action="cor-say" data-v="' + v + '" aria-label="' + (v ? 'Écouter le verset ' + v : 'Écouter la basmala') + '">' + ICON.speaker + '</button>' +
        '<div><p class="lec-ar cor" lang="ar" dir="rtl">' + corMots(t, x.mots) + (v ? '\u00a0<span class="no">۝' + arNum(v) + '</span>' : '') + '</p><p class="lec-fr">' + arWrap(x.fr || '') + '</p>' + corNote(x.note) + '</div></li>'; };
    setView('<section class="stack lecture with-dock" style="--lec:' + P.size + 'px">' + top + part +
      '<p class="hint">Touche un mot pour voir son sens. En bleu, le vocabulaire de la classe ; les autres mots, tu peux souvent les ajouter à ta liste personnelle.</p><div class="lec-tools cor-taille">' + size + '</div>' +
      '<ol class="lec-list">' + list.map(row).join('') + '</ol>' +
      '<p class="hint">Une traduction donne le sens des versets, elle ne remplace pas le Coran en arabe. ' + corCredit(p) + '</p>' +
      '<button type="button" class="btn text report-link" data-action="cor-report">Signaler une erreur dans ce passage</button></section>' + dock);
    corMark(false);
    if (COR.ready !== p.id + P.rec) corPrepare(p);
    return;
  }
  const step = (end, d, label, off) => '<button type="button" class="btn small" data-action="cor-range" data-end="' + end + '" data-d="' + d + '" aria-label="' + label + '"' + (off ? ' disabled' : '') + '>' + (d < 0 ? '−' : '+') + '</button>';
  const check = (k, title, text) => '<label class="check"><input type="checkbox" data-cor="' + k + '"' + (P[k] ? ' checked' : '') + '> <span>' + title + '<br><small class="hint">' + text + '</small></span></label>';
  const sum = [r.a === p.de && r.b === p.a ? 'Tout le passage' : r.a === r.b ? 'Verset ' + r.a : 'Versets ' + r.a + ' à ' + r.b, P.n === '1' ? 'une écoute par verset' : 'chaque verset ' + P.n + ' fois', P.gap ? 'silence pour répéter' : '', P.loop ? 'en boucle' : ''].filter(Boolean).join(', ');
  const text = (p.basmala ? '<p class="cor-bas"><span class="ay' + (r.a === p.de ? '' : ' out') + '" role="button" tabindex="0" data-action="cor-say" data-v="0">' + esc(p.basmala) + '</span></p>' : '') +
    p.versets.map((t, i) => { const v = p.de + i; return '<p><span class="ay' + (v < r.a || v > r.b ? ' out' : '') + (COR.shown.has(v) ? ' seen' : '') + '" role="button" tabindex="0" data-action="cor-say" data-v="' + v + '"><span class="tx">' + esc(t) + '</span>\u00a0<span class="no">۝' + arNum(v) + '</span></span></p>'; }).join('');
  setView('<section class="stack lecture with-dock" style="--lec:' + P.size + 'px">' + top +
    '<div class="field"><span class="sr" id="corRecL">Récitation</span>' + seg('correc', P.rec, Object.entries(COR_RECS).map(([k, x]) => [k, x[0]]), 'corRecL') +
      '<p class="hint">' + (P.rec === 'muallim' ? 'Version d’enseignement, plus lente : celle que conseille le Moualim.' : 'Récitation suivie, un peu plus rapide.') + '</p></div>' +
    '<details class="tune" id="corTune"' + (COR.tune ? ' open' : '') + '><summary><span>' + esc(sum) + '</span><b>Régler</b></summary>' +
      '<div class="field"><span class="label">Versets</span><div class="cor-range">' + step('a', -1, 'Commencer un verset plus tôt', r.a <= p.de) + '<b>de ' + r.a + '</b>' + step('a', 1, 'Commencer un verset plus tard', r.a >= r.b) +
        step('b', -1, 'Finir un verset plus tôt', r.b <= r.a) + '<b>à ' + r.b + '</b>' + step('b', 1, 'Finir un verset plus tard', r.b >= p.a) + '</div></div>' +
      '<div class="field"><span class="label" id="corNL">Chaque verset</span>' + seg('corn', P.n, COR_TIMES.map(n => [n, n + ' fois']), 'corNL') + '</div>' +
      check('gap', 'Laisser un silence pour répéter', 'Après chaque écoute, le temps de réciter le verset.') + check('loop', 'Recommencer à la fin', 'Le passage tourne jusqu’à ce que tu arrêtes.') + '</details>' +
    '<div class="lec-tools cor-tools"><button type="button" class="btn small" data-action="cor-hide" aria-pressed="' + !!P.hide + '">' + (P.hide ? 'Montrer le texte' : 'Cacher le texte pour réciter') + '</button>' +
      size + '</div>' +
    '<div class="sheet cor-text' + (P.hide ? ' hide' : '') + '" lang="ar" dir="rtl">' + text + '</div>' +
    '<p class="hint">' + (P.hide ? 'Récite de mémoire. Touche un verset pour le voir, touche-le encore pour l’écouter.' : 'Touche un verset pour l’écouter à partir de là.') + '</p>' +
    '<p class="hint" id="corReady" role="status">' + corReadyText(p) + '</p>' +
    '<p class="hint">Récitation : cheikh Mahmoud Khalil Al-Husary, par <a href="https://everyayah.com/" target="_blank" rel="noopener">EveryAyah</a>. Texte et police : mushaf de Médine, Complexe du Roi Fahd (<a href="https://www.npmjs.com/package/@quran.ws/text" target="_blank" rel="noopener">quran.ws</a>, CC BY 4.0). Pour la traduction et le sens des mots, va dans « Comprendre ».</p>' +
    '<button type="button" class="btn text report-link" data-action="cor-report">Signaler une erreur dans ce passage</button></section>' + dock);
  const tune = $('#corTune'); if (tune) tune.addEventListener('toggle', () => { COR.tune = tune.open; });
  corMark(false);
  if (COR.ready !== p.id + P.rec) corPrepare(p);
}
function corSay(v, again){
  const p = corNow(); if (!p) return;
  clearTimeout(COR.wait);
  if (!COR.au){ COR.au = new Audio(); COR.au.addEventListener('ended', corEnded); COR.au.addEventListener('error', () => { if (COR.on){ corStop(); corMark(false, navigator.onLine ? 'Le son n’arrive pas, réessaie.' : 'Pas de connexion pour ce verset.'); } }); }
  if (currentAudio){ currentAudio.pause(); currentAudio = null; }
  if (!again) COR.rep = 0;
  COR.cur = v; COR.on = true;
  const u = corUrl(p, v); COR.au.src = COR.urls[u] || u;
  const q = COR.au.play(); if (q && q.catch) q.catch(e => { if (e && (e.name === 'AbortError' || e.name === 'NotSupportedError')) return; COR.on = false; corMark(false, 'Le son n’a pas démarré, touche encore.'); });
  corMark(true);
}
function corStop(){ clearTimeout(COR.wait); COR.on = false; if (COR.au) COR.au.pause(); }
function corEnded(){
  const p = corNow(); if (!p || !COR.on) return corStop();
  const P = corPref(), list = corPlaylist(p), v = COR.cur; COR.rep++; COR.heard.add(p.id + v);
  const next = () => {
    if (v && COR.rep < Number(P.n)) return corSay(v, true);      /* la basmala n'est dite qu'une fois */
    const i = list.indexOf(v);
    if (i >= 0 && i < list.length - 1) return corSay(list[i + 1]);
    if (P.loop) return corSay(list[0]);
    corStop(); COR.cur = list[0]; COR.rep = 0; corMark(false, 'Passage terminé.');
  };
  if (P.gap && v){ corMark(false, 'À toi ! Récite le verset.', true); COR.wait = setTimeout(next, (COR.au.duration * 1.15 + .8) * 1000); } else next();
}
function corMark(scroll, msg, you){
  const dock = $('.lec-dock'), p = corNow(); if (!dock || !p) return;
  if (COR.tab === 'reciter') return;
  const P = corPref();
  view.querySelectorAll('.ay, .lec-list li').forEach(e => e.classList.toggle('now', COR.on && Number(e.dataset.v) === COR.cur));
  dock.querySelectorAll('.lec-segs i').forEach(e => { const v = Number(e.dataset.v); e.className = COR.on && v === COR.cur ? 'now' : COR.heard.has(p.id + v) ? 'done' : ''; });
  const go = dock.querySelector('.go'); go.innerHTML = COR.on ? LEC_ICON.pause : LEC_ICON.play; go.setAttribute('aria-label', COR.on ? 'Mettre en pause' : 'Écouter');
  const st = dock.querySelector('p'); st.classList.toggle('you', !!you);
  st.firstElementChild.textContent = COR.cur ? 'Verset ' + COR.cur : 'Basmala';
  st.lastElementChild.textContent = msg || (COR.on && COR.cur && P.n !== '1' ? 'Écoute ' + (COR.rep + 1) + ' sur ' + P.n : COR_RECS[P.rec][0]);
  if (scroll){ const e = view.querySelector('.ay.now, .lec-list li.now'), r = e && e.getBoundingClientRect(); if (r && (r.top < 60 || r.bottom > innerHeight - 190)) e.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
}
function corTap(v, el){
  if (COR.tab === 'ecouter' && corPref().hide && v && !COR.shown.has(v)){ COR.shown.add(v); el.classList.add('seen'); return; }
  const p = corNow(); if (!p) return;
  if (!corPlaylist(p).includes(v)){ delete COR.range[p.id]; render(); }   /* un verset hors sélection : on revient à tout le passage */
  corSay(v);
}

/* -- Translation (French → Arabic, written on paper, then compared with the correction) -- */
function trData(){ return (state.grammar && state.grammar.traduction) || { phrases: [], objets: {}, sujets: [] }; }
function trCourse(){
  return (trData().phrases || []).map((p, i) => ({ key: 'tc' + (i + 1), src: 'cours', fr: p.fr, ar: p.ar, aide: p.aide || [], notes: p.notes || [], audio: p.audio || '' }));
}
/* « Vous (masculin) avez… », « Ils (deux) ont… », as in the teacher’s exercise. */
const TR_TAG = { '2m': 'masculin', '2f': 'féminin', '3md': 'deux', '3fd': 'deux', '2d': 'deux', '2mp': 'masculin', '2fp': 'féminin' };
function frSubjTag(text, pid){ const t = TR_TAG[pid]; return t ? String(text).replace(/^(\S+)/, '$1 (' + t + ')') : String(text); }
/* Two sukun cannot follow each other: كَسَرَتْ + الْبَابَ → كَسَرَتِ الْبَابَ ; أَكَلْتُمْ + ال → أَكَلْتُمُ. */
function joinSukun(word, next){
  if (!next || !next.startsWith('ال') || !word.endsWith('ْ')) return word;
  return word.slice(0, -1) + (word.endsWith('مْ') ? 'ُ' : 'ِ');
}
function objPhrase(w, def){ return def ? withAl(stripEnd(w.ar)) + 'َ' : tanwinAn(stripEnd(w.ar)); }
function objWhy(w, def){
  return def ? 'Le complément a ال : une seule fatha (ـَ).' : 'Le complément n’a pas ال : tanwîn ـً' + (stripEnd(w.ar).endsWith('ة') ? ', sans alif après ة.' : ', écrit avec un alif.');
}
function vocabLine(w){ return w.ar + ' = ' + (w.type === 'verbe' || /^g-/.test(w.id) && w.pc ? verbInf(w) : w.fr); }
function verbSubjParts(V, pid, endLen){
  /* Colour only the subject letters, as in the book: nothing for فَعَلَ and فَعَلَتْ, the ا of فَعَلَتَا, the و of فَعَلُوا. */
  if (pid === '3m' || pid === '3f' || !endLen) return [[V, '']];
  if (pid === '3fd') return [[V.slice(0, -1), ''], ['ا', 'end']];
  if (pid === '3mp') return [[V.slice(0, -2), ''], ['و', 'end'], ['ا', '']];
  return [[V.slice(0, V.length - endLen), ''], [V.slice(V.length - endLen), 'end']];
}
function trPast(){
  const T = trData();
  const v = pickOne(grammarVerbs().filter(x => x.pc && x.pc['3m']));
  if (!v) return null;
  const p = pickOne(PERS);
  const objs = (T.objets[v.id] || []).map(lookupItem).filter(Boolean);
  const ow = objs.length && Math.random() < 0.75 ? pickOne(objs) : null;
  const od = Math.random() < 0.5;
  const c = conjParts(v, p);
  const O = ow ? objPhrase(ow, od) : '';
  const V0 = c.base + c.end, V = joinSukun(V0, O);
  const on = ow ? frNoun(ow) : null;
  const fr = capFirst(frSubjTag(pcText(v, p.id), p.id)) + (on ? ' ' + frNounPhrase(on, od) : '') + '.';
  const notes = [p.id === '3m' ? '« Il » : la forme de base ' + V0 + ', sans terminaison.'
    : p.id === '3f' ? '« Elle » : ـَتْ. Le تْ indique seulement le féminin.'
    : 'Terminaison ' + p.tile + ' pour « ' + p.label + ' » (' + p.pron + ') : c’est le sujet, collé au verbe.'];
  if (p.n === 'd') notes.push('Deux personnes : c’est le duel.');
  if (c.merged) notes.push('Le ت de la racine et celui de la terminaison se fondent avec une chadda : ' + V0 + '.');
  if (V !== V0) notes.push('Pas deux soukoun de suite : ' + V0 + ' devient ' + V + ' devant ال.');
  if (ow) notes.push(objWhy(ow, od));
  const words = [{ ar: V, role: 'v', parts: verbSubjParts(V, p.id, c.end.length), l: p.id === '3m' || p.id === '3f' ? 'verbe' : 'verbe + sujet' }].concat(ow ? [{ ar: O, role: 'o' }] : []);
  return { key: 'tp:' + v.id + p.id + (ow ? ow.id + (od ? 'D' : 'I') : ''), src: 'melange', fr, ar: words.map(w => w.ar).join(' '), words, notes, aide: [], vocab: [v].concat(ow ? [ow] : []).map(vocabLine) };
}
function trNounSubject(){
  const T = trData();
  const frames = ((state.grammar && state.grammar.sentences) || []).slice();
  for (const vid of Object.keys(T.objets || {})) for (const oid of T.objets[vid]) for (const sid of T.sujets || []) frames.push({ verb: vid, subj: sid, obj: oid });
  for (let tries = 0; tries < 20; tries++){
    const f = pickOne(frames); if (!f) return null;
    const v = lookupItem(f.verb), sw = lookupItem(f.subj), ow = f.obj ? lookupItem(f.obj) : null;
    if (!v || !sw || (f.obj && !ow)) continue;
    const sn = frNoun(sw), on = ow ? frNoun(ow) : null;
    if (!sn || (ow && !on) || !pcText(v, sn.fem ? '3f' : '3m')) continue;
    const sd = Math.random() < 0.5, od = Math.random() < 0.5;
    const S = nounCase(sw, sd, 'u'), O = ow ? nounCase(ow, od, 'a') : '';
    const V = verbFor(v, sn.fem, S);
    const words = [{ ar: V, role: 'v' }, { ar: S, role: 's' }].concat(ow ? [{ ar: O, role: 'o' }] : []);
    const notes = ['Verbe, puis sujet' + (ow ? ', puis complément.' : '.'),
      sd ? 'Le sujet a ال : une seule damma (ـُ).' : 'Le sujet n’a pas ال : tanwîn ـٌ (« -un »).'];
    if (sn.fem) notes.push('Le sujet est féminin : le verbe prend ـَتْ' + (V.endsWith('ِ') ? ', qui devient ـَتِ devant ال (pas deux soukoun de suite).' : '.'));
    if (ow) notes.push(objWhy(ow, od));
    return { key: 'tn:' + f.verb + f.subj + (sd ? 'D' : 'I') + (ow ? ow.id + (od ? 'D' : 'I') : ''), src: 'melange', fr: frSentence(sn, sd, v, on, od), ar: words.map(w => w.ar).join(' '), words, notes, aide: [],
      vocab: [v, sw].concat(ow ? [ow] : []).map(vocabLine) };
  }
  return null;
}
function trPresent(){
  const T = trData();
  const v = pickOne(grammarVerbs().filter(presOk)); if (!v) return null;
  const P = pickOne(PRES_P); const c = presParts(v, P.id);
  if (!presFr(v, P.id)) return null;
  const objs = (T.objets[v.id] || []).map(lookupItem).filter(Boolean);
  const ow = objs.length && Math.random() < 0.7 ? pickOne(objs) : null;
  const od = Math.random() < 0.5;
  const O = ow ? objPhrase(ow, od) : '';
  const on = ow ? frNoun(ow) : null;
  const fr = capFirst(frSubjTag(presFr(v, P.id), P.id)) + (on ? ' ' + frNounPhrase(on, od) : '') + '.';
  const m = /^.ْ.([َُِ])/.exec(v.pres.slice(2));
  const notes = [presWhy(v, P, c)];
  if (m && !c.merged) notes.push('Au présent, ' + v.ar + ' devient ' + v.pres + ' : ' + VOWEL_NAME[m[1]] + ' sur la 3e lettre.');
  if (ow) notes.push(objWhy(ow, od));
  const words = [{ ar: c.pre + c.base + (c.end || ''), role: 'v', parts: [[c.pre, 'end'], [c.base, ''], [c.end || '', 'end']], l: 'verbe (présent)' }].concat(ow ? [{ ar: O, role: 'o' }] : []);
  return { key: 'tr:' + v.id + P.id + (ow ? ow.id + (od ? 'D' : 'I') : ''), src: 'melange', fr, ar: words.map(w => w.ar).join(' '), words, notes, aide: [], vocab: [v].concat(ow ? [ow] : []).map(vocabLine) };
}
function pickOne(a){ return a && a.length ? a[Math.floor(Math.random() * a.length)] : null; }
function trMixed(n){
  const out = [], seen = new Set(), seenFr = new Set();
  const makers = [trPast, trPast, trPast, trNounSubject, trNounSubject, trPresent, trPresent];
  for (let tries = 0; out.length < n && tries < n * 30; tries++){
    const it = pickOne(makers)();
    if (!it || seen.has(it.key) || seenFr.has(it.fr)) continue;
    seen.add(it.key); seenFr.add(it.fr); out.push(it);
  }
  return out;
}
function renderTrSetup(){
  const o = state.trOpts; const nCourse = trCourse().length;
  if (!nCourse && o.src === 'cours') o.src = 'melange';
  const counts = [['5', '5'], ['10', '10']].concat(o.src === 'cours' && nCourse > 10 ? [['all', 'Toutes (' + nCourse + ')']] : []);
  const cur = o.src !== 'cours' && o.count === 'all' ? '10' : String(o.count);
  setView('<section class="stack">' +
    '<button type="button" class="btn text" data-action="practice-back">Retour</button>' +
    '<h1 class="h1">Traduire des phrases</h1>' +
    '<div class="paper-call">' + ICON.pen + '<p><b>Prends une feuille et un stylo.</b> Pour chaque phrase, écris la traduction en arabe avec toutes les voyelles. Ensuite seulement, regarde la correction et compare.</p></div>' +
    '<div class="field"><span class="label" id="trSrcL">Phrases</span>' + seg('trsrc', o.src, [['cours', 'Du cours'], ['melange', 'Nouvelles phrases']], 'trSrcL') + '</div>' +
    '<p class="hint">' + (o.src === 'cours'
      ? 'Les ' + nCourse + ' phrases de l’exercice fait en classe, avec la correction et l’audio.'
      : 'Des phrases différentes à chaque fois, avec tout ce qu’on a vu : le vocabulaire, le passé (singulier, duel, pluriel), le présent et la phrase verbale.') + '</p>' +
    '<div class="field"><span class="label" id="trCountL">Nombre de phrases</span>' + seg('trcount', cur, counts, 'trCountL') + '</div>' +
    '<button type="button" class="btn primary big" data-action="tr-start">Commencer</button>' +
    '<p class="hint">« Ils » ou « elles » sans autre précision : trois personnes ou plus. Pour deux personnes, la phrase l’indique : « Ils (deux) ».</p>' +
    '</section>');
}
function startTranslation(queue){
  const o = state.trOpts;
  let q = queue;
  if (!q){
    if (o.src === 'cours'){ q = trCourse(); if (o.count !== 'all') q = shuffle(q).slice(0, Number(o.count) || 5); }
    else q = trMixed(Number(o.count) || 5);
  }
  if (!q.length){ toast('Pas de phrase disponible pour le moment.'); return; }
  state.session = { kind: 'translation', src: o.src, queue: q, idx: 0, revealed: false, help: false, marks: [], finished: false, startedAt: Date.now(), histId: newId('h') };
  render(); scrollTop();
}
const TR_MARKS = [['ok', 'Juste', 'Tout est bon'], ['close', 'Petite erreur', 'Une voyelle, une lettre'], ['ko', 'À revoir', 'La structure était fausse']];
function renderTranslation(){
  const s = state.session;
  if (s.finished || s.idx >= s.queue.length){
    if (!s.finished){ s.finished = true; saveSessionRecord(s); }
    return renderTrEnd();
  }
  const it = s.queue[s.idx];
  const aide = it.aide && it.aide.length ? '<p class="tr-aide">' + arWrap('Aide : ' + it.aide.join(' ; ')) + '</p>' : '';
  let after;
  if (!s.revealed){
    after = (it.vocab && it.vocab.length ? (s.help
        ? '<div class="note tr-vocab">' + it.vocab.map(t => '<span>' + arWrap(t) + '</span>').join('') + '</div>'
        : '<button type="button" class="btn text tr-help" data-action="tr-help">Voir le vocabulaire</button>') : '') +
      '<div class="answer-bar"><button type="button" class="btn primary big" data-action="tr-reveal">Voir la correction</button></div>' +
      '<p class="hint tr-tip">Écris d’abord ta phrase sur ta feuille, avec les voyelles.</p>';
  } else {
    after = '<div class="reveal tr-reveal">' + (it.words ? '<div class="reveal-svo">' + svoWords(it.words, true) + '</div>' : '<p class="ar tr-ar" lang="ar" dir="rtl">' + motsPhrase(it.ar) + '</p>') +
        (it.audio || sonDe(it.ar) ? '<button type="button" class="icon-btn tr-play" data-action="lplay" data-src="' + esc(it.audio || sonDe(it.ar)) + '" aria-label="Écouter">' + ICON.speaker + '</button>' : '') + '</div>' +
      (it.notes && it.notes.length ? '<ul class="tr-notes">' + it.notes.map(n => '<li>' + arWrap(n) + '</li>').join('') + '</ul>' : '') +
      '<p class="label tr-cmp">Compare avec ta feuille</p>' +
      '<div class="rate rate-3">' + TR_MARKS.map(([r, l, h], i) =>
        '<button type="button" class="rate-btn tr-' + r + '" data-action="tr-mark" data-r="' + r + '" aria-keyshortcuts="' + (i + 1) + '"><b>' + l + '</b><small>' + h + '</small></button>').join('') + '</div>' +
      '<div class="after">' + askLink('ask-q') + reportLink('report-q') + '</div>';
  }
  setView('<section class="session">' +
    sessionTop('Phrase ' + (s.idx + 1) + ' sur ' + s.queue.length) +
    progressBar(s.idx / s.queue.length * 100) +
    '<div class="sheet card still compact tr-card">' +
      '<p class="sheet-meta"><span>Traduis en arabe</span><span>' + (it.src === 'cours' ? 'Exercice du cours' : '') + '</span></p>' +
      '<div class="face front"><p class="tr-fr">' + esc(it.fr) + '</p>' + aide + '</div>' +
    '</div>' + after +
    '</section>');
}
function trMark(r){
  const s = state.session; if (!s || s.kind !== 'translation' || !s.revealed) return;
  s.marks[s.idx] = r; s.idx++; s.revealed = false; s.help = false;
  if (s.idx >= s.queue.length){ s.finished = true; saveSessionRecord(s); }
  renderSession(); scrollTop();
}
function trCounts(s){
  const c = { ok: 0, close: 0, ko: 0 };
  s.marks.forEach(m => { if (c[m] != null) c[m]++; });
  return c;
}
function renderTrEnd(){
  const s = state.session; const c = trCounts(s); const total = s.queue.length;
  const pct = total ? Math.round((c.ok + c.close * 0.5) / total * 100) : 0;
  const praise = pct >= 90 ? ['مُمْتَازٌ', 'Excellent'] : pct >= 70 ? ['جَيِّدٌ جِدًّا', 'Très bien'] : pct >= 50 ? ['جَيِّدٌ', 'Bien'] : ['حَاوِلْ مَرَّةً أُخْرَى', 'Essaie encore'];
  const redo = s.queue.filter((it, i) => s.marks[i] && s.marks[i] !== 'ok');
  setView('<section class="session stack">' +
    '<div class="sheet card end">' +
      '<p class="end-ar praise" lang="ar" dir="rtl">' + praise[0] + '</p>' +
      '<p class="score">' + c.ok + ' / ' + total + '</p>' +
      '<p>' + praise[1] + ' : ' + plural(c.ok, 'phrase juste', 'phrases justes') + (c.close ? ', ' + plural(c.close, 'petite erreur', 'petites erreurs') : '') + (c.ko ? ', ' + c.ko + ' à revoir' : '') + '.</p>' +
    '</div>' +
    (redo.length ? '<h2 class="h2">À retravailler</h2><ul class="mistakes">' + redo.map(it =>
      '<li><span class="mq">' + esc(it.fr) + '</span><span class="ma"><bdi class="ari" lang="ar" dir="rtl">' + esc(it.ar) + '</bdi></span></li>').join('') + '</ul>' : '') +
    '<div class="actions">' +
      (redo.length ? '<button type="button" class="btn primary big" data-action="tr-retry">Refaire ces phrases</button>' : '') +
      (s.src === 'melange' ? '<button type="button" class="btn ' + (redo.length ? 'ghost' : 'primary') + ' big" data-action="tr-again">Nouvelles phrases</button>' : '') +
      '<button type="button" class="btn ghost big" data-action="quit">Retour</button>' +
    '</div>' +
    '</section>');
}

/* -- The blank sheet: write everything you remember, then tick what you had -- */
let blankTimer = null;
/* Weeks with something to remember: new words, or points « à retenir » of a lesson (a week without new words, like week 6). */
function blankWeeks(){
  const ws = new Set(weeks());
  grammarLessons().forEach(l => (l.retenir || []).forEach(r => { if (r.week) ws.add(r.week); }));
  return [...ws].sort((a, b) => a - b);
}
function blankLast(){ const ws = blankWeeks(); return ws.length ? ws[ws.length - 1] : latestWeek(); }
function blankWeek(){ const o = state.blankOpts; return o.week === 'all' ? 'all' : o.week === 'last' || !blankWeeks().includes(Number(o.week)) ? blankLast() : Number(o.week); }
function blankItems(week){
  const words = sortWords(state.words.filter(w => week === 'all' || weekOf(w) === week)).map(w => ({ k: 'w:' + w.id, id: w.id, ar: w.ar, fr: w.fr, kind: 'word' }));
  const rules = [];
  for (const l of grammarLessons()) (l.retenir || []).forEach((r, i) => { if (week === 'all' || r.week === week) rules.push({ k: 'r:' + l.id + ':' + i, text: r.text, lesson: l.title, kind: 'rule' }); });
  return words.concat(rules);
}
function renderBlankSetup(){
  const o = state.blankOpts; const ws = blankWeeks(); const last = blankLast();
  const sel = o.week === 'all' ? 'all' : o.week === 'last' ? 'last' : String(o.week);
  const items = blankItems(blankWeek());
  setView('<section class="stack">' +
    '<button type="button" class="btn text" data-action="practice-back">Retour</button>' +
    '<h1 class="h1">La feuille blanche</h1>' +
    '<p class="lead">La méthode du professeur : sans rien regarder, écris sur une feuille blanche tout ce que tu as retenu du cours. Ensuite, compare avec la liste de l’app.</p>' +
    '<div class="paper-call">' + ICON.pen + '<p><b>Le bon moment : le lendemain du cours.</b> Ce que tu retrouves seul se grave ; ce que tu as oublié, c’est exactement ce qu’il faut revoir.</p></div>' +
    '<label class="field"><span class="label">Quel cours ?</span><select id="blankSel">' +
      '<option value="last"' + (sel === 'last' ? ' selected' : '') + '>Le dernier cours (semaine ' + last + ')</option>' +
      ws.slice().reverse().filter(n => n !== last).map(n => '<option value="' + n + '"' + (sel === String(n) ? ' selected' : '') + '>Semaine ' + n + '</option>').join('') +
      '<option value="all"' + (sel === 'all' ? ' selected' : '') + '>Tout le programme</option>' +
    '</select></label>' +
    '<div class="field"><span class="label" id="blankTimerL">Minuteur</span>' + seg('blanktimer', o.timer, [['0', 'Sans'], ['5', '5 min'], ['10', '10 min']], 'blankTimerL') + '</div>' +
    '<button type="button" class="btn primary big" data-action="blank-start">Commencer</button>' +
    '<p class="hint">À comparer ensuite : ' + plural(items.filter(i => i.kind === 'word').length, 'mot', 'mots') + ' et ' + plural(items.filter(i => i.kind === 'rule').length, 'point de grammaire', 'points de grammaire') + '.</p>' +
    '</section>');
}
function startBlank(){
  const week = blankWeek(); const items = blankItems(week);
  if (!items.length){ toast('Rien à comparer pour ce cours.'); return; }
  const mins = Number(state.blankOpts.timer) || 0;
  state.session = { kind: 'blank', week, items, checked: {}, phase: 'write', mins, endsAt: mins ? Date.now() + mins * 60000 : 0, finished: false, startedAt: Date.now(), histId: newId('h') };
  render(); scrollTop();
}
function blankLeft(s){ return Math.max(0, Math.ceil((s.endsAt - Date.now()) / 1000)); }
function fmtClock(sec){ return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
function tickBlank(){
  const s = state.session;
  if (!s || s.kind !== 'blank' || s.phase !== 'write' || !s.endsAt){ clearInterval(blankTimer); blankTimer = null; return; }
  if (s.tick) trackTime(s);
  const el = $('#blankClock'); const left = blankLeft(s);
  if (el){ el.textContent = left ? fmtClock(left) : 'Temps écoulé'; el.classList.toggle('over', !left); }
  if (!left){ clearInterval(blankTimer); blankTimer = null; try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch(e){} }
}
function renderBlank(){
  const s = state.session;
  const title = s.week === 'all' ? 'Tout le programme' : 'Semaine ' + s.week;
  if (s.phase === 'write'){
    setView('<section class="session stack">' +
      sessionTop(esc(title)) +
      '<div class="sheet blank-sheet">' +
        '<p class="sheet-meta"><span>La feuille blanche</span><span>' + ICON.pen + '</span></p>' +
        (s.endsAt ? '<p class="blank-clock" id="blankClock" aria-live="off">' + fmtClock(blankLeft(s)) + '</p>' : '') +
        '<ol class="blank-steps">' +
          '<li>Ferme ton cahier et ton livre.</li>' +
          '<li>Sur une feuille blanche, écris tout ce dont tu te souviens : les mots en arabe avec leur sens, les règles, les tableaux, des exemples.</li>' +
          '<li>Quand tu as fini, compare avec la liste.</li>' +
        '</ol>' +
      '</div>' +
      '<button type="button" class="btn primary big" data-action="blank-check">J’ai fini, je compare</button>' +
      '</section>');
    if (s.endsAt && !blankTimer){ blankTimer = setInterval(tickBlank, 1000); }
    tickBlank();
    return;
  }
  const words = s.items.filter(i => i.kind === 'word'), rules = s.items.filter(i => i.kind === 'rule');
  if (s.phase === 'check'){
    const box = it => '<li><button type="button" class="blank-item" role="checkbox" aria-checked="' + !!s.checked[it.k] + '" data-action="blank-toggle" data-k="' + esc(it.k) + '"><span class="bx" aria-hidden="true"></span>' +
      (it.kind === 'word' ? '<span class="bi-arw"><span class="ar bi-ar" lang="ar" dir="rtl">' + esc(it.ar) + '</span>' + (wordById(it.id) ? form2Html(wordById(it.id)) : '') + '</span><span class="bi-fr">' + esc(it.fr) + '</span>'
        : '<span class="bi-rule">' + arWrap(it.text) + '<small>' + esc(it.lesson) + '</small></span>') + '</button></li>';
    setView('<section class="session stack">' +
      sessionTop('<span id="blankCount">' + Object.keys(s.checked).length + '</span> / ' + s.items.length) +
      '<p class="lead">Coche tout ce qui était sur ta feuille, même si c’était à peu près juste.</p>' +
      (words.length ? '<h2 class="h2">Les mots</h2><ul class="blank-list">' + words.map(box).join('') + '</ul>' : '') +
      (rules.length ? '<h2 class="h2">La grammaire</h2><ul class="blank-list">' + rules.map(box).join('') + '</ul>' : '') +
      '<button type="button" class="btn primary big" data-action="blank-done">Voir mon résultat</button>' +
      '</section>');
    return;
  }
  const n = Object.keys(s.checked).length, total = s.items.length;
  const pct = total ? Math.round(n / total * 100) : 0;
  const missedW = words.filter(i => !s.checked[i.k]), missedR = rules.filter(i => !s.checked[i.k]);
  setView('<section class="session stack">' +
    '<div class="sheet card end">' +
      '<p class="end-ar praise" lang="ar" dir="rtl">' + (pct >= 80 ? 'مُمْتَازٌ' : pct >= 50 ? 'جَيِّدٌ' : 'بَارَكَ اللهُ فِيكَ') + '</p>' +
      '<p class="score">' + n + ' / ' + total + '</p>' +
      '<p>' + (pct >= 80 ? 'Tu avais presque tout en tête.' : pct >= 50 ? 'Une bonne partie est déjà là.' : 'C’est normal au début : maintenant tu sais quoi revoir.') + '</p>' +
    '</div>' +
    (missedW.length || missedR.length ? '<h2 class="h2">À revoir</h2><ul class="mistakes">' +
      missedW.map(i => '<li><span class="ma"><bdi class="ari" lang="ar" dir="rtl">' + esc(i.ar) + '</bdi></span><span class="mq">' + esc(i.fr) + '</span></li>').join('') +
      missedR.map(i => '<li><span class="mq">' + arWrap(i.text) + '</span><span class="hint">' + esc(i.lesson) + '</span></li>').join('') + '</ul>' : '') +
    '<div class="actions">' +
      (missedW.length ? '<button type="button" class="btn primary big" data-action="blank-exam">Réviser les mots oubliés</button>' : '') +
      (missedR.length ? '<button type="button" class="btn ' + (missedW.length ? 'ghost' : 'primary') + ' big" data-action="blank-lessons">Relire les leçons</button>' : '') +
      '<button type="button" class="btn ghost big" data-action="quit">Retour</button>' +
    '</div>' +
    '</section>');
}
function blankToggle(btn){
  const s = state.session; if (!s || s.kind !== 'blank' || s.phase !== 'check') return;
  const k = btn.dataset.k; if (s.checked[k]) delete s.checked[k]; else s.checked[k] = true;
  btn.setAttribute('aria-checked', String(!!s.checked[k]));
  const c = $('#blankCount'); if (c) c.textContent = Object.keys(s.checked).length;
}
function blankPhase(phase){
  const s = state.session; if (!s || s.kind !== 'blank') return;
  s.phase = phase;
  if (phase === 'done' && !s.finished){ s.finished = true; saveSessionRecord(s); }
  render(); scrollTop();
}
/* Reminder on the review page, the two days after class, until the blank sheet is done for this class week. */
const K_BLANKLATER = LS + 'blank-later';
function blankNudge(){
  const p = parisParts(Date.now());
  if (p.dow !== 1 && p.dow !== 2) return '';
  if (lsGet(K_BLANKLATER) === dayKey(Date.now())) return '';
  const wk = weekKey(Date.now());
  if (state.history.some(h => h.type === 'blank' && h.at && weekKey(h.at) === wk)) return '';
  return '<div class="nudge">' + ICON.pen + '<div><p><b>La feuille blanche</b> Écris de mémoire ce que tu as retenu du dernier cours, puis compare avec l’app.</p>' +
    '<div class="nudge-actions"><button type="button" class="btn primary" data-action="blank-go">Commencer</button><button type="button" class="btn text" data-action="blank-later">Plus tard</button></div></div></div>';
}

/* -- Homework checklist (devoirs.json) --
   Chaque coche est rangée avec la progression (Store.progress['d:<liste>:<devoir>'].h = { due: 0, last, on }) : elle suit donc le
   compte d'un appareil à l'autre. Décocher garde la case avec on: 0, sinon un autre appareil remettrait la coche. */
function devoirId(d, item){ return 'd:' + (d.id || d.pour || 'x') + ':' + item; }
function devoirsDone(d){
  const done = {};
  for (const i of d.items){ const h = (Store.progress[devoirId(d, i.id)] || {}).h; if (h && h.on) done[i.id] = true; }
  return done;
}
/* Jusqu'à la 1.23.3, les coches restaient sur l'appareil, dans « devoirs-<liste> ». Reprises une seule fois (_repris), avec last: 1 :
   une coche ou un retrait fait depuis sur un autre appareil l'emporte. Appelé par loadLocal(), avant toute synchronisation. */
function devoirsMigrate(){
  const d = lsJson(LS + 'devoirs-cache', {}), key = LS + 'devoirs-' + (d.id || d.pour || 'x'), old = lsJson(key, {});
  if (!Object.keys(old).length || old._repris) return;
  for (const item of Object.keys(old)){
    const id = devoirId(d, item);
    if (old[item] && !(Store.progress[id] || {}).h) Store.progress[id] = { h: { due: 0, last: 1, on: 1 } };
  }
  if (lsSet(K_PROGRESS, JSON.stringify(Store.progress))) lsSet(key, JSON.stringify(Object.assign(old, { _repris: 1 })));
}
function devoirsActive(){
  const d = state.devoirs;
  if (!d || !Array.isArray(d.items) || !d.items.length) return null;
  const until = Date.parse(d.pour || '');
  return !isNaN(until) && Date.now() > until ? null : d;
}
function devoirsHtml(){
  const d = devoirsActive(); if (!d) return '';
  const done = devoirsDone(d);
  const n = d.items.filter(i => done[i.id]).length, total = d.items.length;
  const open = !!state.devoirsOpen, todo = d.items.filter(i => !done[i.id]).sort((a, b) => (a.facultatif ? 1 : 0) - (b.facultatif ? 1 : 0));
  const due = Date.parse(d.pour || ''), left = isNaN(due) ? null : daysBetween(Date.now(), due);
  const jour = isNaN(due) ? '' : new Date(due).toLocaleDateString('fr-FR', { weekday: 'long' });
  const head = left == null ? '<b class="dv-t">Devoirs</b>' : left <= 0 ? '<b class="dv-t">Le cours est ce soir</b>'
    : '<b class="dv-days">' + left + '</b><span class="dv-t">' + (left > 1 ? 'jours' : 'jour') + ' avant<br>le cours de ' + esc(jour) + '</span>';
  const line = i => { const m = /^(.{2,32}?)\s?: (.+)$/.exec(i.titre || ''), sub = open ? i.detail : m ? m[1] : i.detail;
    return '<li><button type="button" class="dv-check" role="checkbox" aria-checked="' + !!done[i.id] + '" data-action="devoir" data-id="' + esc(i.id) + '"><span class="bx" aria-hidden="true"></span>' +
      '<span class="dv-text"><b>' + arWrap(open || !m ? i.titre || '' : m[2].replace(/^./, c => c.toUpperCase())) + (i.facultatif ? ' <em>facultatif</em>' : '') + '</b>' + (sub ? '<small>' + arWrap(sub) + '</small>' : '') + '</span></button>' +
      (i.lien ? '<a class="dv-link" href="' + esc(i.lien) + '"' + (/^https?:/.test(i.lien) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(i.lienTexte || 'Ouvrir') + '</a>' : '') + '</li>'; };
  const shown = open ? d.items : todo.slice(0, 3);
  return '<section class="devoirs' + (n === total ? ' all-done' : '') + '" aria-label="Devoirs">' +
    '<div class="dv-head">' + head + '<small>' + (n === total ? 'Tout est fait, bravo !' : plural(n, 'devoir', 'devoirs') + ' sur ' + total) + '</small></div>' +
    '<div class="dv-seg" aria-hidden="true">' + d.items.map((x, i) => '<i' + (i < n ? ' class="on"' : '') + '></i>').join('') + '</div>' +
    (shown.length ? '<ul class="devoirs-list">' + shown.map(line).join('') + '</ul>' : '') +
    (open && d.note ? '<p class="hint dv-note">' + arWrap(d.note) + '</p>' : '') +
    '<button type="button" class="dv-more" data-action="devoirs-toggle" aria-expanded="' + open + '">' + (open ? 'Réduire' : total > shown.length ? 'Voir les ' + total + ' devoirs' : 'Voir le détail') + ICON.chevron + '</button>' +
    '</section>';
}
function toggleDevoir(id){
  const d = devoirsActive(); if (!d) return;
  const done = devoirsDone(d);
  const key = devoirId(d, id), last = (((Store.progress[key] || {}).h) || {}).last || 0;
  if (done[id]) delete done[id]; else done[id] = true;
  Store.setSrs(key, 'h', { due: 0, last: Math.max(Date.now(), last + 1), on: done[id] ? 1 : 0 });
  if (d.items.every(i => done[i.id])){ state.devoirsOpen = false; toast('Tous les devoirs sont faits, bravo !'); }
  renderReview();
}
async function loadDevoirs(){
  try {
    const r = await fetch('devoirs.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    state.devoirs = await r.json();
    lsSet(LS + 'devoirs-cache', JSON.stringify(state.devoirs));
  } catch(e){
    try { state.devoirs = JSON.parse(lsGet(LS + 'devoirs-cache') || 'null'); } catch(e2){ state.devoirs = null; }
  }
}

/* -- Prendre de l'avance (lecture/plus.bin) --
   Un lot de contenus en préparation (mots, leçon, texte, sourates), chiffré avec son propre code (24 signes, tools/avance.mjs),
   différent du code de classe. Il s'ouvre par le lien #avance-<code>, sur un compte connecté ; la clé est rangée dans ce compte
   (profile.avance) et le suit sur ses appareils. Sans la clé, rien ne s'affiche et rien ne se télécharge.
   Tout reste à part : ni révision du jour, ni listes de leçons, ni points. Dès qu'un contenu de même identifiant est publié pour la
   classe, il remplace celui du lot, et la progression est gardée. */
const AV_FILE = 'lecture/plus.bin', K_AV = LS + 'plus', AV_TOURS = 600000;
const AV = { key: lsGet(K_AV) || '', d: null, pending: '', busy: false, ouvert: false };
function avOn(){ return !!(AV.d && AV.key && lecSigned()); }
function avLesson(id){ return (avOn() && id && !grammarLessons().some(l => l.id === id) && AV.d.lecons.find(l => l.id === id)) || undefined; }
function avCode(c){ return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
/* Le fichier : sel (16 octets), puis vecteur et contenu chiffrés comme un texte du livre (voir tools/lecture.mjs). */
async function avBytes(){ const r = await fetch(AV_FILE); if (!r.ok) throw new Error('HTTP ' + r.status); return new Uint8Array(await r.arrayBuffer()); }
async function avLoad(){
  if (!AV.key || AV.d || AV.busy) return !!AV.d;
  AV.busy = true; let all;
  try { all = await avBytes(); } catch(e){ AV.busy = false; return false; }
  try {
    const buf = await lecOpenBytes(all.slice(16), AV.key), n = new DataView(buf).getUint32(0, true), d = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    const url = {}; for (const [k, [at, len]] of Object.entries(d.sons)) url[k] = URL.createObjectURL(new Blob([new Uint8Array(buf, 4 + n + at, len)], { type: 'audio/mp4' }));
    const poser = x => { if (x && typeof x === 'object') for (const k of Object.keys(x)){ if (typeof x[k] === 'string' && url[x[k]]) x[k] = url[x[k]]; else poser(x[k]); } };
    delete d.sons; poser(d);
    d.mots = d.mots.map((w, i) => Object.assign({ root: '', plural: '', example: '', note: '', type: '', pres: '', presAudio: '', pluralAudio: '', frPast: '', frPres: '', frPlural: '', say: '' }, w, { avance: true, week: 0, createdAt: i, pc: null, pr: null, added: '' }));
    d.lexique = d.lexique.map(w => Object.assign({ root: '', plural: '', example: '', note: '', audio: '', type: '', pres: '', presAudio: '', pluralAudio: '', frPast: '', frPres: '', frPlural: '', say: '', classe: '' }, w, { av: true, perso: true, week: 0, createdAt: 9999, pc: null, pr: null, added: '' }));
    for (const x of d.textes){ x.av = true; x.sonsMots = {}; for (const f of Object.keys(x.motsSons || {})) x.sonsMots[sonCle(f)] = x.motsSons[f]; }
    d.passages.forEach(p => { p.av = true; }); d.lecons.forEach(l => { l.av = true; });
    AV.d = d;
  } catch(e){ AV.busy = false; AV.key = ''; lsSet(K_AV, ''); avFromAccount(); return false; }   /* le code du lot a changé */
  AV.busy = false; avPoser(); warmAudioCache(); return true;
}
function avPoser(){
  const on = avOn(), d = AV.d;
  const L = state.lexique.filter(w => !w.av); state.lexique = on ? L.concat(d.lexique.filter(w => !L.some(x => x.id === w.id))) : L;
  if (on){ state.sons = Object.assign({}, d.formes, state.sons); COR.fiches = Object.assign({}, d.fiches, COR.fiches); }
  const P = COR.list.filter(p => !p.av); COR.list = on ? P.concat(d.passages.filter(p => !P.some(x => x.id === p.id))) : P;
  Store.rebuild(); if (state.loaded) softRefresh();
}
function avFermer(){ const was = !!AV.d; AV.key = ''; AV.d = null; lsSet(K_AV, ''); for (const id of Object.keys(LEC.data)) if (LEC.data[id].av) delete LEC.data[id]; if (was){ avPoser(); if (state.loaded && !state.session) render(); } }
/* Déconnexion ou autre compte : le lot disparaît de l'appareil. Il revient avec le compte. */
function avOnUser(){
  if (!Cloud.user || Cloud.replace) avFermer();
  const c = AV.pending; if (!c) return;
  if (Cloud.user){ AV.pending = ''; avUnlock(c); } else if (!state.session){ state.welcome = null; state.settings = true; render(); toast('Connecte-toi : ton code est gardé.'); }
}
async function avUnlock(code){
  code = avCode(code);
  if (!Cloud.user){ AV.pending = code; if (Cloud.known) avOnUser(); return; }
  try {
    const sel = (await avBytes()).slice(0, 16), base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveBits']);
    AV.d = null; AV.key = toB64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: sel, iterations: AV_TOURS }, base, 256));
  } catch(e){ toast('Impossible de vérifier le code sans connexion.'); return; }
  if (!(await avLoad())){ toast('Ce code ne marche pas.'); return; }
  lsSet(K_AV, AV.key); avToAccount(); AV.ouvert = true; state.welcome = null; toast('C’est ouvert, sur ton compte seulement.');
  if (!state.session){ state.settings = false; state.setup = state.detailId = state.lessonId = state.conjVerb = null; state.tab = 'review'; render(); const el = $('.avance'); if (el) el.scrollIntoView({ block: 'start' }); }
}
function avToAccount(){
  const api = Cloud.api(); if (!AV.key || !AV.d || !api || !Cloud.user || !Cloud.profileLoaded || (Cloud.profile && Cloud.profile.avance === AV.key)) return;
  Cloud.profile = Object.assign({}, Cloud.profile, { avance: AV.key }); api.saveProfile(Cloud.profile).catch(() => {});
}
function avFromAccount(){
  const k = Cloud.profile && Cloud.profile.avance; if (!state.loaded) return;
  if (AV.d) return avToAccount();
  if (!AV.key && k && k !== AV.rate){ AV.rate = k; AV.key = k; avLoad().then(ok => { if (ok){ AV.rate = ''; lsSet(K_AV, k); } else if (!AV.d && AV.key === k){ AV.key = ''; AV.rate = ''; } }); }
}
/* Le lot, sous les devoirs : replié, pour ne pas se mêler à ce que la classe doit faire. Un contenu passé dans les devoirs en sort. */
function avHtml(){
  if (!avOn()) return '';
  const d = devoirsActive(), pris = d ? d.items.map(i => i.lien) : [], items = AV.d.items.filter(i => !pris.includes(i.lien) && (i.lien !== '#avance' || state.avance.length)); if (!items.length) return '';
  const fait = i => !!((Store.progress['d:avance:' + i.id] || {}).h || {}).on, n = items.filter(fait).length;
  return '<section class="devoirs avance" aria-label="Prendre de l’avance"><div class="dv-head"><b class="dv-t">Prendre de l’avance</b><small>' + (n ? n + ' sur ' + items.length : 'Pour toi seul') + '</small></div>' +
    (AV.ouvert ? '<p class="hint">' + arWrap(AV.d.note) + '</p><ul class="devoirs-list">' + items.map(i => '<li><button type="button" class="dv-check" role="checkbox" aria-checked="' + fait(i) + '" data-action="av-done" data-id="' + esc(i.id) + '"><span class="bx" aria-hidden="true"></span><span class="dv-text"><b>' + arWrap(i.titre) + '</b><small>' + arWrap(i.detail) + '</small></span></button>' +
      '<a class="dv-link" href="' + esc(i.lien) + '">' + esc(i.lienTexte) + '</a></li>').join('') + '</ul>' : '') +
    '<button type="button" class="dv-more" data-action="av-toggle" aria-expanded="' + AV.ouvert + '">' + (AV.ouvert ? 'Réduire' : 'Voir la suite du programme') + ICON.chevron + '</button></section>';
}

/* ---------- events ---------- */
function switchTab(t){
  if (state.session) return;
  if (t === 'reader' && state.tab === 'reader' && !state.settings) state.practice = null;
  if (t === 'reader'){ lsSet(K_PRACVISIT, '1'); }
  state.tab = t; state.setup = null; state.settings = false; state.detailId = null; state.lessonId = null; state.conjVerb = null;
  if (t === 'reader') refreshGrammarBadge();
  if (t === 'grammar'){ lsSet(K_GRAMVISIT, '1'); refreshGrammarBadge(); if (!state.grammar) state.grammarError = ''; }
  render(); scrollTop();
}
function setOpt(name, value){
  if (name === 'newlimit'){ lsSet(K_NEWLIMIT, value); state.tuneOpen = true; if (pushOn()){ const api = Cloud.api(); if (api) api.updateNotifSettings({ newPerDay: value }).catch(() => {}); } render(); return; }
  if (name === 'dir'){ state.dir = value; lsSet(LS + 'dir', value); if (pushOn()){ const api = Cloud.api(); if (api) api.updateNotifSettings({ dirs: value }).catch(() => {}); } }
  else if (name === 'order' || name === 'faces'){ state.browseOpts[name] = value; lsSet(LS + 'browse', JSON.stringify(state.browseOpts)); }
  else if (name === 'format'){ state.examOpts.format = value; lsSet(LS + 'exam', JSON.stringify(state.examOpts)); }
  else if (name === 'count'){ state.examOpts.count = value === 'all' ? 'all' : Number(value); lsSet(LS + 'exam', JSON.stringify(state.examOpts)); }
  else if (name === 'size'){ state.arSize = value; lsSet(LS + 'size', value); applyLook(); }
  else if (name === 'lbperiod' || name === 'lbmetric'){ LB[name === 'lbperiod' ? 'period' : 'metric'] = value; lsSet(LS + name.replace('lb', 'lb-'), value); }
  else if (name === 'trsrc' || name === 'trcount'){ state.trOpts[name === 'trsrc' ? 'src' : 'count'] = value; lsSet(LS + 'tr', JSON.stringify(state.trOpts)); }
  else if (name === 'blanktimer'){ state.blankOpts.timer = value; lsSet(LS + 'blank', JSON.stringify(state.blankOpts)); }
  else if (name === 'chgoal'){ const s = chronoStore(); const lab = document.getElementById('chronoLabel'); if (lab) s.opts.label = lab.value.trim().slice(0, 80); const rec = document.getElementById('chronoRec'); if (rec) s.opts.record = rec.checked; s.opts.goal = value; chronoSave(s); }
  else if (name === 'lectab'){ chronoCleanup(false); CH.result = null; LEC.tab = value; if (value === 'chrono' || value === 'reciter') lecStop(); }
  else if (name === 'lecmode') lecSet({ mode: value });
  else if (name === 'recryt'){ RYT.plan = null; const x = recNow(); if (x && x.coran) corSet({ ryt: value }); else lecSet({ ryt: value }); }
  else if (name === 'cortab'){ corStop(); COR.rep = 0; COR.shown = new Set(); COR.tab = value; }
  else if (name === 'correc'){ corSet({ rec: value }); corStop(); COR.rep = 0; if (Offline.checked) offlineCheck(); }
  else if (name === 'corn'){ corSet({ n: value }); COR.rep = 0; }
  else if (name === 'gsection'){ state.gramSection = value; lsSet(LS + 'gsection', value); render(); const on = $('.part-poster.on'); if (on) on.scrollIntoView({ block: 'start' }); return; }
  else if (name === 'glesson') setGLesson(value);
  else if (name === 'arlcache') arlRegler(value);
  else if (name === 'gmode' || name === 'gsecs'){ state.grammarOpts[name === 'gmode' ? 'mode' : 'secs'] = value; lsSet(LS + 'gopts', JSON.stringify(state.grammarOpts)); }
  else if (name === 'gcount' || name === 'gnum'){ state.grammarOpts[{ glesson: 'lesson', gcount: 'count', gnum: 'num' }[name]] = name === 'gcount' ? Number(value) : value; lsSet(LS + 'gopts', JSON.stringify(state.grammarOpts)); }
  render();
}
function quitSession(){
  const s = state.session; if (s) saveSessionRecord(s);
  state.session = null; render(); scrollTop();
}

let suppressClick = false;
document.addEventListener('click', e => {
  if (suppressClick){ e.preventDefault(); return; }
  if (state.session && state.session.tick) trackTime(state.session);
  if (MOT.d && !e.target.closest('.ms, .mot')) motFermer();   /* toucher ailleurs ferme la fiche du mot */
  const link = e.target.closest('a');
  if (link){
    if (link.id === 'audioLink') $('#audioHelp').hidden = true;
    if (link.dataset.ask === 'go'){ copyAsk(true); setTimeout(closeAsk, 300); }
    return;
  }
  const t = e.target.closest('[data-action], [data-tab]');
  if (!t) return;
  if (t.dataset.tab){ switchTab(t.dataset.tab); return; }
  switch (t.dataset.action){
    case 'opt': setOpt(t.dataset.name, t.dataset.value); break;
    case 'start-srs': startSrs(); break;
    case 'srs-all': state.scope = 'all'; startSrs(); break;
    case 'welcome-next': welcomeNext(); break;
    case 'welcome-start': welcomeStart(t.dataset.week); break;
    case 'welcome-end': endWelcome(); render(); scrollTop(); break;
    case 'more-new': moreNew(); render(); break;
    case 'gram-review': if (state.session) saveSessionRecord(state.session); startGrammarReview(t.dataset.sec || ''); break;
    case 'app-update': applyUpdate(); break;
    case 'setup': state.setup = t.dataset.mode; render(); scrollTop(); break;
    case 'tune': state.tuneOpen = !state.tuneOpen; renderReview(); { const el = $('#tune'); if (el && state.tuneOpen) el.scrollIntoView({ block: 'center' }); } break;
    case 'missed': startMissed(); break;
    case 'list-week': state.listWeek = Number(t.dataset.week) || t.dataset.week; renderListShell(); break;
    case 'list-search': state.searchOpen = !state.searchOpen; if (!state.searchOpen) state.search = ''; renderListShell(); { const i = $('#searchInput'); if (i && state.searchOpen) i.focus(); } break;
    case 'setup-back': state.setup = null; render(); scrollTop(); break;
    case 'start-browse': startBrowse(); break;
    case 'restart-browse': state.session = null; startBrowse(); break;
    case 'start-exam': startExam(); break;
    case 'retry-mistakes': { const s = state.session; if (s && s.mistakes.length) startExam(s.mistakes.slice()); break; }
    case 'reveal': reveal(); break;
    case 'rate': rate(t.dataset.r); break;
    case 'flip': flip(); break;
    case 'prev': browseMove(-1); break;
    case 'next': browseMove(1); break;
    case 'pick': pick(Number(t.dataset.i)); break;
    case 'override': override(); break;
    case 'next-q': nextQ(); break;
    case 'quit': quitSession(); break;
    case 'speak': { const w = wordById(t.dataset.id) || lexById(t.dataset.id); if (w) playWord(w, t); break; }
    case 'test-voice': speakTts('كِتَابٌ', t, true); break;
    case 'close-audio': $('#audioHelp').hidden = true; break;
    case 'settings': if (!state.session){ state.settings = true; state.confirmReset = false; if (Reports.admin) loadReports(); render(); scrollTop(); offlineCheck(); } break;
    case 'offline-dl': offlineDownload(true); break;
    case 'close-settings': state.settings = false; render(); scrollTop(); break;
    case 'font': state.font = t.dataset.value; lsSet(LS + 'font', state.font); applyLook(); renderSettings(); break;
    case 'export': exportProgress(); break;
    case 'reset':
      if (!state.confirmReset){ state.confirmReset = true; renderSettings(); break; }
      state.confirmReset = false; Store.reset(); toast('Progression effacée'); renderSettings(); break;
    case 'install': if (installEvent){ installEvent.prompt(); installEvent.userChoice.catch(() => ({})).then(c => { installEvent = null; if (state.welcome === 'install' && c && c.outcome === 'accepted') welcomeNext(); else render(); }); } break;
    case 'dismiss-install': state.installDismissed = true; lsSet(LS + 'install-dismissed', '1'); render(); break;
    case 'dismiss-account': state.accountDismissed = true; lsSet(LS + 'account-dismissed', '1'); render(); break;
    case 'go-account': { state.settings = true; state.confirmReset = false; render(); const el = $('#accountBox'); if (el) el.scrollIntoView({ block: 'start' }); break; }
    case 'auth-google': authAction('google'); break;
    case 'notif-on': enableReminders(); break;
    case 'gstart': startGrammar(); break;
    case 'train-lesson': { const id = t.dataset.id; state.gramSection = lessonSection(id); state.grammarOpts.bySec = Object.assign({}, state.grammarOpts.bySec, { [lessonSection(id)]: id }); lsSet(LS + 'gopts', JSON.stringify(state.grammarOpts)); startGrammar(id); break; }
    case 'report-q': reportFromSession(); break;
    case 'report-word': { const w = wordById(t.dataset.id); if (w) reportWord(w); break; }
    case 'report-lesson': { const l = lessonById(t.dataset.id); if (l) reportLesson(l); break; }
    case 'rp-send': sendReport(); break;
    case 'ask-q': askFromSession(); break;
    case 'ask-word': { const w = wordById(t.dataset.id); if (w) askWord(w); break; }
    case 'ask-lesson': { const l = lessonById(t.dataset.id); if (l) askLesson(l); break; }
    case 'ask-copy': copyAsk(); break;
    case 'ask-close': closeAsk(); break;
    case 'rp-close': closeReport(); break;
    case 'rp-login': closeReport(); if (state.session) quitSession(); state.settings = true; render(); { const el = $('#accountBox'); if (el) el.scrollIntoView({ block: 'start' }); } break;
    case 'rp-done': { const api = Cloud.api(); if (api) api.setReportStatus(t.dataset.id, 'done').then(loadReports).catch(() => toast('Action impossible.')); break; }
    case 'rp-del': { const api = Cloud.api(); if (api) api.deleteReport(t.dataset.id).then(loadReports).catch(() => toast('Action impossible.')); break; }
    case 'rp-toggle': Reports.showDone = !Reports.showDone; { const b = $('#reportsBox'); if (b) b.innerHTML = reportsHtml(); } break;
    case 'go-grammar': if (t.dataset.sec){ state.gramSection = t.dataset.sec; lsSet(LS + 'gsection', t.dataset.sec); } switchTab('grammar'); break;
    case 'conj-verb': state.conjVerb = t.dataset.id; render(); scrollTop(); break;
    case 'conj-back': state.conjVerb = null; render(); scrollTop(); break;
    case 'conj-train': startVerbTraining(t.dataset.id); break;
    case 'lb-refresh': LB.error = ''; LB.list = null; loadLeaderboard(); renderStats(); break;
    case 'lb-leave': leaveLeaderboard(); break;
    case 'lb-rejoin': rejoinLeaderboard(); break;
    case 'go-lb-settings': { state.settings = true; state.confirmReset = false; render(); const el = $('#lbSettings'); if (el){ el.scrollIntoView({ block: 'center' }); const i = $('#lbName'); if (i) i.focus({ preventScroll: true }); } break; }
    case 'greload': state.grammarError = ''; renderGrammar(); break;
    case 'gpick': gpick(Number(t.dataset.i)); break;
    case 'gnext': gnext(); break;
    case 'gretry': { const s = state.session; if (s && s.mistakes.length){ const q = s.mistakes.map(m => Object.assign({}, m, { timedOut: false, choices: shuffle(m.choices.slice()) })); startGrammar(s.lesson, q); } break; }
    case 'lesson': state.lessonId = t.dataset.id; state.gramSection = lessonSection(t.dataset.id); render(); scrollTop(); break;
    case 'lesson-back': if (avLesson(state.lessonId)) state.tab = 'review'; state.lessonId = null; render(); scrollTop(); break;
    case 'lesson-train': startGrammar(t.dataset.id); break;
    case 'lplay': playSrc(t.dataset.src, t); break;
    case 'arl-play': arlPlay(t); break;
    case 'reader': setReader(t.dataset.value); break;
    case 'cor-open': openCoran(t.dataset.id); break;
    case 'cor-waqf': corStop(); openLink('#grammaire-waqf'); break;
    case 'cor-say': corTap(Number(t.dataset.v), t); break;
    case 'cor-play': if (COR.on){ corStop(); corMark(false); } else corSay(COR.cur, true); break;
    case 'cor-step': { const p = corNow(); if (p){ const l = corPlaylist(p); corSay(l[(l.indexOf(COR.cur) + Number(t.dataset.d) + l.length) % l.length]); } break; }
    case 'cor-range': { const p = corNow(); if (p){ const r = corRange(p), d = Number(t.dataset.d); COR.range[p.id] = t.dataset.end === 'a' ? [Math.max(p.de, Math.min(r.b, r.a + d)), r.b] : [r.a, Math.min(p.a, Math.max(r.a, r.b + d))]; corStop(); COR.cur = null; COR.rep = 0; render(); const again = view.querySelector('[data-action="cor-range"][data-end="' + t.dataset.end + '"][data-d="' + t.dataset.d + '"]'); if (again) again.focus(); } break; }
    case 'cor-hide': corSet({ hide: !corPref().hide }); COR.shown = new Set(); render(); break;
    case 'cor-size': corSet({ size: Math.min(48, Math.max(24, corPref().size + Number(t.dataset.d))) }); { const s = $('.lecture'); if (s) s.style.setProperty('--lec', corPref().size + 'px'); } break;
    case 'cor-report': { const p = corNow(); if (p) openReport({ kind: 'coran', ref: p.id, questionLabel: 'Passage', question: corLabel(p) }); break; }
    case 'practice': if (t.dataset.value === 'coran') openCoran(''); else if (t.dataset.value === 'lecture') openLecture(''); else openPractice(t.dataset.value); break;
    case 'lec-open': openLecture(t.dataset.id); break;
    case 'lec-retry': LEC.error = ''; render(); break;
    case 'lec-say': { const i = Number(t.dataset.i); if (LEC.on && LEC.cur === i && LEC.tab !== 'ecouter'){ lecStop(); lecMark(false); } else lecSay(i); break; }
    case 'rec-dl': recDownload(); break;
    case 'rec-mot': case 'rec-phrase': recJoue(t.dataset.k); break;
    case 'rec-voir': { const v = Number(t.dataset.v), on = !COR.shown.has(v); if (on) COR.shown.add(v); else COR.shown.delete(v); t.classList.toggle('seen', on); break; }
    case 'rec-tout': { const p = corNow(); if (p){ delete COR.range[p.id]; render(); } break; }
    case 'rec-go': if (REC.on || REC.wait) recStop(); else recStart(); break;
    case 'lec-play': if (LEC.on){ lecStop(); lecMark(false); } else lecSay(LEC.cur); break;
    case 'lec-step': lecSay(LEC.cur + Number(t.dataset.d)); break;
    case 'mot': if (t.classList.contains('cache')) arlMot(t); else motOuvrir(t); break;
    case 'arl-voir': arlVoir(t); break;
    case 'mot-close': motFermer(true); break;
    case 'mot-add': persoSet(t.dataset.id, true, motSource()); motMaj('Ajouté à ta liste.'); break;
    case 'mot-del': persoSet(t.dataset.id, false); motMaj('Retiré de ta liste.'); break;
    case 'mot-fiche': motFermer(); state.detailId = t.dataset.id; render(); scrollTop(); break;
    case 'perso-off': persoSet(t.dataset.id, false); state.detailId = null; render(); toast('Retiré de ta liste personnelle.'); break;
    case 'lec-rate': { const k = Object.keys(LEC_RATES).sort(), r = k[(k.indexOf(lecPref().rate) + 1) % k.length]; lecSet({ rate: r }); if (LEC.au) LEC.au.playbackRate = Number(r); t.textContent = 'Vitesse ' + LEC_RATES[r]; break; }
    case 'lec-vow': lecSet({ vow: !lecPref().vow }); render(); break;
    case 'lec-size': lecSet({ size: Math.min(48, Math.max(24, lecPref().size + Number(t.dataset.d))) }); { const s = $('.lecture'); if (s) s.style.setProperty('--lec', lecPref().size + 'px'); } break;
    case 'lec-report': { const x = lecTexts().find(y => y.id === LEC.id); if (x) openReport({ kind: 'lecture', ref: x.id, questionLabel: 'Texte', question: lecTitle(x) }); break; }
    case 'practice-back': chronoCleanup(false); CH.result = null; if (state.practice === 'coran' && COR.id) openCoran(''); else if (state.practice === 'lecture' && LEC.id && LEC.key && lecTexts().length > 1) openLecture(''); else openPractice(null); break;
    case 'chrono-start': chronoStart(); break;
    case 'chrono-stop': chronoStop(); break;
    case 'chrono-change': chronoCleanup(false); CH.result = null; render(); scrollTop(); break;
    case 'tr-start': startTranslation(); break;
    case 'tr-help': { const s = state.session; if (s && s.kind === 'translation'){ s.help = true; renderSession(); } break; }
    case 'tr-reveal': { const s = state.session; if (s && s.kind === 'translation'){ s.revealed = true; renderSession(); } break; }
    case 'tr-mark': trMark(t.dataset.r); break;
    case 'tr-retry': { const s = state.session; if (s){ const q = s.queue.filter((it, i) => s.marks[i] && s.marks[i] !== 'ok'); if (q.length) startTranslation(q); } break; }
    case 'tr-again': state.trOpts.src = 'melange'; startTranslation(); break;
    case 'blank-start': startBlank(); break;
    case 'blank-check': blankPhase('check'); break;
    case 'blank-toggle': blankToggle(t); break;
    case 'blank-done': blankPhase('done'); break;
    case 'blank-exam': { const s = state.session; if (s && s.kind === 'blank'){ const q = s.items.filter(i => i.kind === 'word' && !s.checked[i.k]).map(i => ({ id: i.id, dir: 'frar' })); if (q.length) startExam(q); } break; }
    case 'blank-lessons': state.session = null; switchTab('grammar'); break;
    case 'blank-go': state.tab = 'reader'; lsSet(K_PRACVISIT, '1'); openPractice('feuille'); refreshGrammarBadge(); break;
    case 'blank-later': lsSet(K_BLANKLATER, dayKey(Date.now())); renderReview(); break;
    case 'devoir': toggleDevoir(t.dataset.id); break;
    case 'av-toggle': AV.ouvert = !AV.ouvert; renderReview(); break;
    case 'av-done': { const k = 'd:avance:' + t.dataset.id, h = (Store.progress[k] || {}).h || {}; Store.setSrs(k, 'h', { due: 0, last: Math.max(Date.now(), (h.last || 0) + 1), on: h.on ? 0 : 1 }); renderReview(); break; }
    case 'devoirs-toggle': { const d = devoirsActive(); if (d){ const done = devoirsDone(d); state.devoirsOpen = !state.devoirsOpen; renderReview(); } break; }
    case 'nf-open': closeAnnouncement(true); break;
    case 'nf-close': closeAnnouncement(false); break;
    case 'notif-off': disableReminders(); break;
    case 'auth-signup': authAction('signup'); break;
    case 'auth-reset': authAction('reset'); break;
    case 'auth-signout': { Cloud.flush(); const api = Cloud.api(); if (api) api.signOut().then(() => toast('Déconnecté. Ta progression reste aussi sur cet appareil.')).catch(() => {}); break; }
    case 'go-planning': {
      state.tab = 'stats'; state.setup = null; state.detailId = null; state.statsMore = true; render();
      const el = $('#forecast'); if (el) el.scrollIntoView({ block: 'start' });
      break;
    }
    case 'detail': state.detailId = t.dataset.id; render(); scrollTop(); break;
    case 'close-detail': state.detailId = null; render(); break;
    case 'review-week': state.scope = Number(t.dataset.week) || t.dataset.week; state.tab = 'review'; state.setup = null; state.detailId = null; render(); scrollTop(); break;
  }
});
document.addEventListener('change', e => {
  if (e.target.dataset && e.target.dataset.cor){ corSet({ [e.target.dataset.cor]: e.target.checked }); COR.tune = true; render(); return; }
  if (e.target.id === 'scopeSel'){ state.scope = ['all', 'perso', 'avance'].includes(e.target.value) ? e.target.value : Number(e.target.value); renderReview(); }
  else if (e.target.id === 'notifHour'){ changeReminderHour(Number(e.target.value)); }
  else if (e.target.id === 'gLessonSel'){ setGLesson(e.target.value); render(); const sel = $('#gLessonSel'); if (sel) sel.focus({ preventScroll: true }); }
  else if (e.target.id === 'blankSel'){ state.blankOpts.week = e.target.value; lsSet(LS + 'blank', JSON.stringify(state.blankOpts)); render(); const sel = $('#blankSel'); if (sel) sel.focus({ preventScroll: true }); }
  else if (e.target.id === 'voiceSel'){ TTS.pref = e.target.value; lsSet(LS + 'voice', TTS.pref); pickVoice(); renderSettings(); }
  else if (e.target.id === 'importFile' && e.target.files && e.target.files[0]){ importProgress(e.target.files[0]); e.target.value = ''; }
});
document.addEventListener('input', e => {
  if (e.target.id === 'searchInput' && avCode(e.target.value).length === 24){ const c = e.target.value; e.target.value = state.search = ''; renderListItems(); avUnlock(c); return; }
  if (e.target.id === 'searchInput'){ state.search = e.target.value; renderListItems(); }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'examForm') submitExam(e);
  else if (e.target.id === 'classeForm'){ e.preventDefault(); LEC.typed = ($('#classeCode') || {}).value || ''; lecUnlock(LEC.typed); }
  else if (e.target.id === 'authForm'){ e.preventDefault(); authAction('signin'); }
  else if (e.target.id === 'lbForm'){ e.preventDefault(); joinLeaderboard(($('#lbName') || {}).value); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#newFeature')){ closeAnnouncement(false); return; }
  if (e.key === 'Escape' && $('#reportSheet')){ closeReport(); return; }
  if (e.key === 'Escape' && $('#motSheet')){ motFermer(true); return; }
  if ($('#reportSheet')) return;
  if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('ph')){ lecSay(Number(e.target.dataset.i)); return; }
  if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('ay')){ corTap(Number(e.target.dataset.v), e.target); return; }
  const s = state.session; if (!s) return;
  if (s.tick) trackTime(s);
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
  const onButton = e.target.closest && e.target.closest('button, a');
  if (s.kind === 'srs'){
    if (s.idx >= s.queue.length) return;
    if (!s.revealed){ if ((e.key === ' ' || e.key === 'Enter') && !onButton){ e.preventDefault(); reveal(); } return; }
    const map = { '1': 'again', '2': 'hard', '3': 'good', '4': 'easy' };
    if (map[e.key]){ e.preventDefault(); rate(map[e.key]); }
  } else if (s.kind === 'browse'){
    if (s.ended) return;
    if (e.key === 'ArrowRight'){ e.preventDefault(); browseMove(1); }
    else if (e.key === 'ArrowLeft'){ e.preventDefault(); browseMove(-1); }
    else if (e.key === ' ' && !onButton){ e.preventDefault(); flip(); }
  } else if (s.kind === 'grammar'){
    if (s.finished || s.idx >= s.queue.length) return;
    if (!s.answered && /^[1-5]$/.test(e.key)){ e.preventDefault(); gpick(Number(e.key) - 1); }
    else if (s.answered && e.key === 'Enter' && !onButton){ e.preventDefault(); gnext(); }
  } else if (s.kind === 'translation'){
    if (s.finished || s.idx >= s.queue.length) return;
    if (!s.revealed && (e.key === ' ' || e.key === 'Enter') && !onButton){ e.preventDefault(); s.revealed = true; renderSession(); }
    else if (s.revealed && /^[1-3]$/.test(e.key)){ e.preventDefault(); trMark(TR_MARKS[Number(e.key) - 1][0]); }
  } else if (s.kind === 'exam'){
    if (s.finished) return;
    if (s.format === 'qcm' && !s.answered && /^[1-4]$/.test(e.key)){ e.preventDefault(); pick(Number(e.key) - 1); }
  }
});

let touch = null;
view.addEventListener('touchstart', e => {
  const s = state.session;
  if (!s || s.kind !== 'browse' || s.ended){ touch = null; return; }
  const t = e.changedTouches[0]; touch = { x: t.clientX, y: t.clientY };
}, { passive: true });
view.addEventListener('touchend', e => {
  if (!touch) return;
  const t = e.changedTouches[0]; const dx = t.clientX - touch.x; const dy = t.clientY - touch.y; touch = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5){
    suppressClick = true; setTimeout(() => { suppressClick = false; }, 350);
    if (state.session) trackTime(state.session);
    browseMove(dx < 0 ? 1 : -1);
  }
}, { passive: true });

/* ---------- links from notifications: #reviser, #semaine-N, #examen, #grammaire, #grammaire-<leçon>,
   #conjugaison, #conjugaison-<verbe>, #pratique, #traduction, #feuille-blanche, #alphabet, #dictee ---------- */
function openLink(hash){
  const h = decodeURIComponent(String(hash || '').replace(/^#/, ''));
  if (!h || h === 'reports' || state.session) return false;
  /* #classe-XXXXX-XXXXX : lien d'invitation, ouvre les textes de la classe sur cet appareil. */
  if (/^classe-/.test(h)){
    try { history.replaceState(null, '', location.pathname + location.search); } catch(e){}
    if (!state.welcome){ state.tab = 'reader'; state.settings = false; state.detailId = state.lessonId = state.conjVerb = null; state.setup = null; openLecture(''); }
    lecUnlock(h.slice(7)); return !state.welcome;
  }
  if (/^avance-/.test(h)){ try { history.replaceState(null, '', location.pathname + location.search); } catch(e){} avUnlock(h.slice(7)); return false; }
  state.welcome = null;
  let m, done = true;
  const base = () => { state.settings = false; state.detailId = null; state.lessonId = null; state.setup = null; state.conjVerb = null; };
  if (h === 'reviser'){ base(); state.tab = 'review'; state.scope = 'all'; }
  else if ((m = /^semaine-(\d+)$/.exec(h))){ base(); state.tab = 'review'; state.scope = weeks().includes(Number(m[1])) ? Number(m[1]) : 'all'; }
  else if (h === 'avance' && state.avance.length){ base(); state.tab = 'list'; state.listWeek = 'avance'; state.search = ''; }
  else if (h === 'examen'){ base(); state.tab = 'review'; state.scope = 'all'; state.setup = 'exam'; }
  else if (h === 'grammaire' || h === 'conjugaison' || h === 'lettres'){ base(); state.tab = 'grammar'; state.gramSection = h; }
  else if ((m = /^conjugaison-([\w-]+)$/.exec(h))){ base(); state.tab = 'grammar'; state.gramSection = 'conjugaison'; if (lookupItem(m[1])) state.conjVerb = m[1]; }
  else if (h === 'dictee' || h === 'alphabet'){ base(); state.tab = 'reader'; state.practice = readerWhich = h === 'dictee' ? 'dictee' : 'lettres'; lsSet(K_READER, readerWhich); }
  else if (h === 'pratique' || h === 'traduction' || h === 'feuille-blanche' || h === 'chrono' || h === 'ressources'){ base(); state.tab = 'reader'; lsSet(K_PRACVISIT, '1'); state.practice = h === 'traduction' ? 'traduction' : h === 'feuille-blanche' ? 'feuille' : h === 'chrono' ? 'chrono' : h === 'ressources' ? 'ressources' : null; }
  else if ((m = /^coran(?:-([\w-]+))?$/.exec(h))){ base(); state.tab = 'reader'; lsSet(K_PRACVISIT, '1'); const id = corFind(m[1]) ? m[1] : ''; if (COR.id !== id){ corStop(); COR.cur = null; COR.rep = 0; COR.shown = new Set(); } COR.id = id; COR.tab = 'ecouter'; state.practice = 'coran'; }
  else if ((m = /^(?:reciter|comprendre)-([\w-]+)$/.exec(h)) && corFind(m[1])){ base(); state.tab = 'reader'; lsSet(K_PRACVISIT, '1'); if (COR.id !== m[1]){ corStop(); COR.cur = null; COR.rep = 0; } COR.shown = new Set(); COR.id = m[1]; COR.tab = h.startsWith('reciter') ? 'reciter' : 'comprendre'; state.practice = 'coran'; }
  else if ((m = /^(?:lecture|reciter)(?:-([\w-]+))?$/.exec(h))){ base(); state.tab = 'reader'; lsSet(K_PRACVISIT, '1'); state.practice = 'lecture'; LEC.id = m[1] && lecTexts().some(x => x.id === m[1]) ? m[1] : ''; LEC.tab = h.startsWith('reciter') ? 'reciter' : 'ecouter'; LEC.error = ''; }
  else if ((m = /^grammaire-([\w-]+)$/.exec(h))){ base(); state.tab = 'grammar'; if (lessonById(m[1])){ state.lessonId = m[1]; state.gramSection = lessonSection(m[1]); } }
  else done = false;
  if (done){
    try { history.replaceState(null, '', location.pathname + location.search); } catch(e){}
    render(); scrollTop();
  }
  return done;
}
window.addEventListener('hashchange', () => { if (state.loaded) openLink(location.hash); });
if ('serviceWorker' in navigator){
  navigator.serviceWorker.addEventListener('message', e => {
    const d = e.data || {};
    if (d.type !== 'open-link' || !d.hash) return;
    if (state.loaded) openLink(d.hash); else { try { history.replaceState(null, '', d.hash); } catch(err){} }
  });
}

function applyUpdate(){ if (window.applyAppUpdate) window.applyAppUpdate(); }

/* ---------- start ---------- */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
  /* A new version is downloaded in the background, then offered with a button (or applied when the app comes
     back to the foreground, outside a session). The files of one version always run together. */
  let reg = null, reloading = false, hadController = !!navigator.serviceWorker.controller;
  const offer = () => {
    if (!reg || !reg.waiting || !navigator.serviceWorker.controller || $('#updateBar')) return;
    const el = document.createElement('div'); el.id = 'updateBar'; el.className = 'update-bar'; el.setAttribute('role', 'status');
    el.innerHTML = '<span>Nouvelle version prête</span><button type="button" class="btn primary" data-action="app-update">Mettre à jour</button>';
    document.body.appendChild(el);
  };
  window.applyAppUpdate = () => { if (reg && reg.waiting) reg.waiting.postMessage('skip-waiting'); else location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloading){ reloading = true; location.reload(); } hadController = true; });
  navigator.serviceWorker.register('sw.js').then(r => {
    reg = r; offer();
    r.addEventListener('updatefound', () => { const w = r.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') offer(); }); });
  }).catch(() => {});
  let lastCheck = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !reg) return;
    if (reg.waiting && !state.session && !state.setup){ window.applyAppUpdate(); return; }
    if (Date.now() - lastCheck > 15 * 60000){ lastCheck = Date.now(); reg.update().catch(() => {}); }
  });
}
if (navigator.storage && navigator.storage.persist){ navigator.storage.persist().catch(() => {}); }

setTimeout(() => { if (Cloud.status === 'loading'){ Cloud.status = 'unavailable'; refreshCloudUi(); } }, 15000);

Store.loadLocal();
render();
setInterval(() => { refreshGrammarBadge(); if (state.loaded && !state.session && !state.settings && !state.setup && ['review', 'grammar', 'list'].includes(state.tab)) softRefresh(); }, 5 * 60000);
Store.loadWords().then(() => {
  state.loaded = true;
  if (isNewcomer()) state.welcome = welcomeSteps()[0]; else lsSet(K_WELCOME, '1');
  if (!openLink(location.hash)) render();
  refreshGrammarBadge(); lecFromAccount(); avLoad(); avFromAccount();
  setTimeout(maybeAnnounceGrammar, 600);
  warmAudioCache(); refreshOnlineUi();
});
})();
