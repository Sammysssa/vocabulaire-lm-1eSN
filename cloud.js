/* Sauvegarde en ligne de la progression (Firebase Authentication + Firestore).
   Ce module est facultatif : si la configuration est vide ou si Firebase ne se charge
   pas (hors connexion), l'app continue de fonctionner avec la progression locale.
   Il communique avec app.js par des événements « vocab-cloud » et l'objet window.VocabCloud. */
import { firebaseConfig, vapidKey } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/12.19.0/';

/* Renvoie l'objet transmis : app.js peut y répondre (par exemple « syncFrom » pour l'événement user). */
function emit(type, detail){
  const d = Object.assign({ type }, detail || {});
  window.dispatchEvent(new CustomEvent('vocab-cloud', { detail: d }));
  return d;
}

async function start(){
  if (!firebaseConfig || !firebaseConfig.apiKey){ emit('disabled'); return; }
  const [appMod, A, F] = await Promise.all([
    import(SDK + 'firebase-app.js'),
    import(SDK + 'firebase-auth.js'),
    import(SDK + 'firebase-firestore.js')
  ]);
  const app = appMod.initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  auth.languageCode = 'fr';
  let db;
  try {
    db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  } catch (e) {
    db = F.getFirestore(app);
  }

  let current = null;
  let stopUser = null;
  let stopSessions = null;

  A.onAuthStateChanged(auth, user => {
    if (stopUser){ stopUser(); stopUser = null; }
    if (stopSessions){ stopSessions(); stopSessions = null; }
    current = user;
    const answer = emit('user', { user: user ? { uid: user.uid, email: user.email || '', name: user.displayName || '' } : null });
    if (!user) return;
    stopUser = F.onSnapshot(F.doc(db, 'users', user.uid), snap => {
      const data = snap.exists() ? snap.data() : {};
      emit('progress', { progress: data.progress || {}, resetAt: data.resetAt || 0, notif: data.notif || null, profile: data.profile || null, fromCache: snap.metadata.fromCache });
    }, err => emit('error', { code: err.code }));
    stopSessions = listenSessions(user.uid, answer.syncFrom);
  });

  /* Historique des séances. Écouter toute la collection fait relire chaque séance à chaque
     ouverture de l'app (Firestore refacture la requête entière après 30 minutes sans connexion) :
     avec une classe entière, le quota gratuit de 50 000 lectures par jour était dépassé.
     L'app garde donc l'historique sur l'appareil et ne demande au serveur que les séances
     enregistrées après « from » (heure du serveur, champ savedAt). Sans « from » (premier
     passage sur cet appareil, changement de compte), toute la collection est lue une fois. */
  function listenSessions(uid, from){
    const col = F.collection(db, 'users', uid, 'sessions');
    const full = typeof from !== 'number' || !isFinite(from);
    const q = full ? col : F.query(col, F.where('savedAt', '>', F.Timestamp.fromMillis(Math.max(0, from - 60000))));
    return F.onSnapshot(q, snap => {
      let newest = 0;
      const sessions = snap.docs.map(d => {
        const data = d.data();
        const at = data.savedAt;
        if (at && typeof at.toMillis === 'function' && !d.metadata.hasPendingWrites) newest = Math.max(newest, at.toMillis());
        delete data.savedAt;
        return Object.assign(data, { id: d.id });
      });
      emit('sessions', { sessions, full, fromCache: snap.metadata.fromCache, newest });
    }, err => emit('error', { code: err.code }));
  }

  const userRef = () => F.doc(db, 'users', current.uid);
  let messagingModule = null;
  const loadMessaging = async () => {
    if (!messagingModule) messagingModule = await import(SDK + 'firebase-messaging.js');
    return messagingModule;
  };
  const pushToken = async M => {
    const registration = await navigator.serviceWorker.ready;
    const token = await M.getToken(M.getMessaging(app), { vapidKey, serviceWorkerRegistration: registration });
    if (!token) throw { code: 'messaging/token-unavailable' };
    return token;
  };
  const tokenEntry = () => ({ at: Date.now(), ua: navigator.userAgent.slice(0, 150) });

  window.VocabCloud = {
    signInGoogle(){ return A.signInWithPopup(auth, new A.GoogleAuthProvider()); },
    signInEmail(email, password){ return A.signInWithEmailAndPassword(auth, email, password); },
    signUpEmail(email, password){ return A.createUserWithEmailAndPassword(auth, email, password); },
    resetPassword(email){ return A.sendPasswordResetEmail(auth, email); },
    signOut(){ return A.signOut(auth); },
    /* Résolu quand toutes les modifications faites hors connexion sont arrivées sur le serveur. */
    waitSync(){ return F.waitForPendingWrites(db); },
    /* patch : { idDuMot: { arfr: {...}, frar: {...} } } — fusionné avec l'existant */
    pushProgress(patch){
      if (!current) return Promise.resolve();
      return F.setDoc(userRef(), { progress: patch, updatedAt: F.serverTimestamp() }, { merge: true });
    },
    /* Chaque séance porte savedAt (heure du serveur) pour la lecture « seulement les nouvelles ».
       Si les règles de sécurité refusaient ce champ, la séance est renvoyée sans lui et l'app
       revient à la lecture complète (événement savedat-refused) : rien n'est perdu. */
    pushSession(id, record){
      if (!current) return Promise.resolve();
      const data = Object.assign({}, record); delete data.id;
      const ref = F.doc(db, 'users', current.uid, 'sessions', id);
      return F.setDoc(ref, Object.assign({ savedAt: F.serverTimestamp() }, data)).catch(e => {
        if (!e || e.code !== 'permission-denied') throw e;
        emit('savedat-refused');
        return F.setDoc(ref, data);
      });
    },
    async pushSessions(list){
      if (!current || !list.length) return;
      const write = async withSavedAt => {
        for (let i = 0; i < list.length; i += 400){
          const batch = F.writeBatch(db);
          for (const record of list.slice(i, i + 400)){
            const data = Object.assign({}, record); delete data.id;
            if (withSavedAt) data.savedAt = F.serverTimestamp();
            batch.set(F.doc(db, 'users', current.uid, 'sessions', record.id), data);
          }
          await batch.commit();
        }
      };
      try { await write(true); }
      catch (e) {
        if (!e || e.code !== 'permission-denied') throw e;
        emit('savedat-refused');
        await write(false);
      }
    },
    /* Notifications de rappel : le jeton de chaque appareil est rangé dans users/<uid>.notif.tokens */
    async notifSupport(){
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unsupported';
      try { const M = await loadMessaging(); return (await M.isSupported()) ? 'ok' : 'unsupported'; }
      catch (e) { return 'unsupported'; }
    },
    async enableNotifications(settings){
      if (!current) throw { code: 'auth/required' };
      const M = await loadMessaging();
      const token = await pushToken(M);
      await F.setDoc(userRef(), { notif: Object.assign({ enabled: true, tokens: { [token]: tokenEntry() } }, settings), updatedAt: F.serverTimestamp() }, { merge: true });
      return token;
    },
    async refreshNotifications(oldToken){
      if (!current || Notification.permission !== 'granted') return oldToken;
      const M = await loadMessaging();
      const token = await pushToken(M);
      if (token !== oldToken){
        await F.setDoc(userRef(), { notif: { enabled: true, tokens: { [token]: tokenEntry() } } }, { merge: true });
        if (oldToken) await F.updateDoc(userRef(), new F.FieldPath('notif', 'tokens', oldToken), F.deleteField()).catch(() => {});
      }
      return token;
    },
    async updateNotifSettings(settings){
      if (!current) return;
      await F.setDoc(userRef(), { notif: settings }, { merge: true });
    },
    async disableNotifications(token){
      try { const M = await loadMessaging(); await M.deleteToken(M.getMessaging(app)); } catch (e) {}
      if (current && token) await F.updateDoc(userRef(), new F.FieldPath('notif', 'tokens', token), F.deleteField());
    },
    /* Classement : un document public par élève inscrit, leaderboard/<uid> */
    async saveProfile(profile){
      if (!current) return;
      await F.setDoc(userRef(), { profile }, { merge: true });
    },
    async saveLeaderboard(entry){
      if (!current) return;
      await F.setDoc(F.doc(db, 'leaderboard', current.uid), entry);
    },
    async removeLeaderboard(){
      if (!current) return;
      await F.deleteDoc(F.doc(db, 'leaderboard', current.uid));
    },
    async fetchLeaderboard(){
      const snap = await F.getDocs(F.collection(db, 'leaderboard'));
      return snap.docs.map(d => Object.assign({}, d.data(), { id: d.id }));
    },
    myId(){ return current ? current.uid : ''; },
    /* Signalements d'erreurs : création par les élèves, lecture réservée aux administrateurs (collection admins). */
    async sendReport(report){
      if (!current) throw { code: 'auth/required' };
      await F.addDoc(F.collection(db, 'reports'), Object.assign({}, report, { uid: current.uid, at: Date.now(), status: 'new', notified: false }));
    },
    async isAdmin(){
      if (!current) return false;
      try { return (await F.getDoc(F.doc(db, 'admins', current.uid))).exists(); } catch (e) { return false; }
    },
    async fetchReports(){
      const snap = await F.getDocs(F.query(F.collection(db, 'reports'), F.orderBy('at', 'desc'), F.limit(100)));
      return snap.docs.map(d => Object.assign({}, d.data(), { id: d.id }));
    },
    async setReportStatus(id, status){ await F.updateDoc(F.doc(db, 'reports', id), { status }); },
    async deleteReport(id){ await F.deleteDoc(F.doc(db, 'reports', id)); },
    async resetAll(){
      if (!current) return;
      const resetAt = Date.now();
      await F.setDoc(userRef(), { progress: {}, resetAt, updatedAt: F.serverTimestamp() });
      const snap = await F.getDocs(F.collection(db, 'users', current.uid, 'sessions'));
      for (let i = 0; i < snap.docs.length; i += 400){
        const batch = F.writeBatch(db);
        snap.docs.slice(i, i + 400).forEach(d => batch.delete(d.ref));
        await batch.commit();
      }
      return resetAt;
    }
  };
  emit('ready');
}

start().catch(err => emit('unavailable', { message: String((err && err.message) || err) }));
