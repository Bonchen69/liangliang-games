'use strict';

/* ==================== Plug-in Cloud Adapter (Part 4/7 of #13) ====================
 * Pure-static, removable cloud adapter shared by crazy-elevator/ and crazy-elevator-movers/.
 * - Single-Player mode (?mode=single or default): NEVER loads Firebase SDK, zero network calls.
 * - Cloud mode (?mode=online): dynamically imports official Firebase v10 ESM CDN for
 *   Google Sign-In, one-time local save migration, and bidirectional Firestore save sync
 *   at coarse checkpoints (room_clear, floor_clear, drill_complete, mock_complete).
 */
(function initCloudSync(global){
  const FIREBASE_CDN_VER = '10.14.1';
  const MAX_SAVE_JSON_BYTES = 400000;
  const MAX_DISPLAY_NAME_BYTES = 80;
  const MAX_CLOUD_ATTEMPTS = 250;
  const ALLOWED_CHECKPOINTS = new Set(['room_clear', 'floor_clear', 'drill_complete', 'mock_complete']);
  // Runtime source of truth (mirrors root firebase-applet-config.json for pure-static hosting)
  const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyBpYPTn7yMAazTSGcSVHd9dPUTEeif7Hyg',
    authDomain: 'primordial-eon-gtpdm.firebaseapp.com',
    projectId: 'primordial-eon-gtpdm',
    storageBucket: 'primordial-eon-gtpdm.firebasestorage.app',
    messagingSenderId: '464560462701',
    appId: '1:464560462701:web:0df6422f38f4ec87285864',
    firestoreDatabaseId: 'liangliang-games-db'
  };

  function readRequestedMode(){
    try{
      const params = new URLSearchParams(global.location ? global.location.search : '');
      const m = (params.get('mode') || '').toLowerCase();
      return m === 'online' ? 'online' : 'single';
    }catch(_){
      return 'single';
    }
  }

  function utf8ByteLength(str){
    if(typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str).length;
    return unescape(encodeURIComponent(str)).length;
  }

  function trimUtf8(str, maxBytes){
    const s = String(str || '').trim();
    if(utf8ByteLength(s) <= maxBytes) return s;
    let out = '';
    for(const ch of s){
      if(utf8ByteLength(out + ch) > maxBytes) break;
      out += ch;
    }
    return out;
  }

  function summarizeStateObj(d){
    if(!d || typeof d !== 'object') return null;
    const doneObj = (d.done && typeof d.done === 'object' && !Array.isArray(d.done)) ? d.done : {};
    let masteredCount = 0;
    Object.values(doneObj).forEach(arr => { if(Array.isArray(arr)) masteredCount += arr.length; });
    const badgeCount = Array.isArray(d.badges) ? Math.min(11, d.badges.length) : 0;
    const maxFloorIdx = Number.isInteger(d.maxFloorIdx) ? Math.max(0, Math.min(10, d.maxFloorIdx)) : 0;
    const floorIdx = Number.isInteger(d.floorIdx) ? Math.max(0, Math.min(10, d.floorIdx)) : 0;
    const gearSum = (d.weaponLv || 1) + (d.armorLv || 1) + (d.shoeLv || 1) + (d.hpLv || 1);
    const coins = (typeof d.coins === 'number' && d.coins > 0) ? Math.floor(d.coins) : 0;
    const hasProgress = masteredCount > 0 || badgeCount > 0 || maxFloorIdx > 0 || coins > 0;
    // Trim verbose attempts log for cloud payload while preserving all progress fields
    const cloudObj = Object.assign({}, d);
    if(Array.isArray(cloudObj.attempts) && cloudObj.attempts.length > MAX_CLOUD_ATTEMPTS){
      cloudObj.attempts = cloudObj.attempts.slice(-MAX_CLOUD_ATTEMPTS);
    }
    const cloudJson = JSON.stringify(cloudObj);
    const cloudBytes = utf8ByteLength(cloudJson);
    return { data: d, cloudJson, cloudBytes, masteredCount, badgeCount, maxFloorIdx, floorIdx, gearSum, coins, hasProgress };
  }

  /** Compare two state summaries: >0 if a is higher progress than b, <0 if b is higher, 0 if equal. */
  function compareProgress(a, b){
    if(!a && !b) return 0;
    if(a && !b) return 1;
    if(!a && b) return -1;
    const keys = ['masteredCount', 'badgeCount', 'maxFloorIdx', 'gearSum', 'coins'];
    for(const k of keys){
      const diff = (a[k] || 0) - (b[k] || 0);
      if(diff !== 0) return diff;
    }
    return 0;
  }

  let activeGameId = null;
  let activeSaveKey = null;
  let applyCloudSaveCb = null;
  let isDevModeCb = null;
  let activeMode = readRequestedMode();
  let sdk = null;
  let sdkLoading = null;
  let sdkReady = false;
  let signingIn = false;
  let currentUser = null;
  let barEl = null;
  let statusMsg = '';
  let lastError = '';
  let popupFallbackUrl = '';
  let cloudSaveExists = null; // null = unknown, true/false = checked
  let pendingCloudRestore = null; // { saveJson, masteredCount } when deferred during active battle/quiz
  let syncing = false;
  let queuedSync = null; // { reason, snapshot, meta }

  function logFirestoreError(error, operationType, path){
    const u = currentUser;
    const errInfo = {
      error: error && error.message ? error.message : String(error),
      operationType: operationType,
      path: path || null,
      authInfo: {
        userId: u ? u.uid : null,
        email: u ? u.email : null,
        emailVerified: u ? u.emailVerified : null,
        isAnonymous: u ? u.isAnonymous : null,
        tenantId: u ? u.tenantId : null,
        providerInfo: u && Array.isArray(u.providerData)
          ? u.providerData.map(p => ({ providerId: p.providerId, email: p.email }))
          : []
      }
    };
    console.error('Firestore Error:', JSON.stringify(errInfo));
    return errInfo;
  }

  function readLocalSaveSummary(){
    if(!activeSaveKey) return null;
    try{
      const raw = global.localStorage.getItem(activeSaveKey);
      if(!raw) return null;
      return summarizeStateObj(JSON.parse(raw));
    }catch(_){
      return null;
    }
  }

  async function ensureFirebaseSdk(){
    if(sdk) return sdk;
    if(sdkLoading) return sdkLoading;
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_CDN_VER}`;
    sdkLoading = Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-auth.js`),
      import(`${base}/firebase-firestore.js`)
    ]).then(([appMod, authMod, fsMod]) => {
      const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(FIREBASE_CONFIG);
      const auth = authMod.getAuth(app);
      const db = fsMod.getFirestore(app, FIREBASE_CONFIG.firestoreDatabaseId);
      sdk = { app, auth, db, authMod, fsMod };
      sdkReady = true;
      return sdk;
    }).catch(err => {
      sdkLoading = null;
      sdkReady = false;
      throw err;
    });
    return sdkLoading;
  }

  function injectBarStyles(){
    if(!global.document || global.document.getElementById('cloudBarStyle')) return;
    const st = global.document.createElement('style');
    st.id = 'cloudBarStyle';
    st.textContent = [
      '#cloudSyncBar{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:max(6px,env(safe-area-inset-top)) 10px 6px;background:rgba(15,23,42,.94);color:#f8fafc;font:600 12.5px/1.3 system-ui,-apple-system,"PingFang TC",sans-serif;border-bottom:1px solid rgba(148,163,184,.28);box-sizing:border-box;flex-wrap:wrap}',
      '#app.has-cloud-bar .topBar{padding-top:6px !important}',
      '#cloudSyncBar .cbLeft{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto}',
      '#cloudSyncBar .cbRight{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
      '#cloudSyncBar button,#cloudSyncBar a.cbBtn{appearance:none;border:0;border-radius:8px;padding:5px 10px;font:700 12px/1.2 inherit;cursor:pointer;text-decoration:none;white-space:nowrap;touch-action:manipulation}',
      '#cloudSyncBar button:disabled{opacity:.6;cursor:not-allowed}',
      '#cloudSyncBar .cbSignIn{background:#22c55e;color:#052e16}',
      '#cloudSyncBar .cbUpload{background:#38bdf8;color:#082f49}',
      '#cloudSyncBar .cbSignOut{background:rgba(148,163,184,.22);color:#e2e8f0}',
      '#cloudSyncBar .cbErr{color:#fca5a5;font-size:11.5px;width:100%}',
      '#cloudSyncBar .cbOk{color:#86efac;font-size:11.5px}'
    ].join('\n');
    global.document.head.appendChild(st);
  }

  function ensureBar(){
    if(!global.document || !global.document.body) return null;
    if(barEl && barEl.isConnected) return barEl;
    injectBarStyles();
    barEl = global.document.createElement('div');
    barEl.id = 'cloudSyncBar';
    const appEl = global.document.getElementById('app');
    if(appEl){
      appEl.classList.add('has-cloud-bar');
      appEl.prepend(barEl);
    } else {
      global.document.body.prepend(barEl);
    }
    return barEl;
  }

  function applyPendingCloudRestore(){
    if(!pendingCloudRestore || !activeSaveKey) return false;
    try{
      const restoredCount = pendingCloudRestore.masteredCount;
      const applied = (typeof applyCloudSaveCb === 'function')
        ? applyCloudSaveCb(pendingCloudRestore.saveJson)
        : false;
      if(applied === true){
        pendingCloudRestore = null;
        statusMsg = `✅ 已套用雲端進度（${restoredCount} 題）`;
        lastError = '';
        renderBar();
        return true;
      }
      lastError = '請先結束目前戰鬥或視窗，再點一次套用雲端進度。';
      renderBar();
      return false;
    }catch(_){
      lastError = '套用雲端進度失敗，請重新整理頁面。';
      renderBar();
      return false;
    }
  }

  function renderBar(){
    if(activeMode !== 'online') return;
    const el = ensureBar();
    if(!el) return;
    el.innerHTML = '';

    const left = global.document.createElement('div');
    left.className = 'cbLeft';
    const right = global.document.createElement('div');
    right.className = 'cbRight';

    if(!currentUser){
      left.textContent = statusMsg || (sdkReady ? '☁️ 雲端模式 · 請先登入 Google 帳號' : '☁️ 雲端模式 · 載入中…');
      const btn = global.document.createElement('button');
      btn.type = 'button';
      btn.className = 'cbSignIn';
      btn.disabled = !sdkReady || signingIn;
      btn.textContent = !sdkReady ? '載入中…' : (signingIn ? '登入中…' : 'Google 登入');
      btn.onclick = () => signInWithGoogle();
      right.appendChild(btn);

      if(popupFallbackUrl){
        const a = global.document.createElement('a');
        a.className = 'cbBtn cbUpload';
        a.href = popupFallbackUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = '在瀏覽器開啟登入';
        right.appendChild(a);
      }
    } else {
      const name = (currentUser.displayName || currentUser.email || '玩家').slice(0, 24);
      const nameSpan = global.document.createElement('span');
      nameSpan.textContent = `☁️ ${name}`;
      left.appendChild(nameSpan);

      if(statusMsg){
        const stSpan = global.document.createElement('span');
        stSpan.className = 'cbOk';
        stSpan.textContent = statusMsg;
        left.appendChild(stSpan);
      }

      if(pendingCloudRestore){
        const dlBtn = global.document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.className = 'cbUpload';
        dlBtn.textContent = `⬇️ 套用雲端進度（${pendingCloudRestore.masteredCount} 題）`;
        dlBtn.onclick = () => applyPendingCloudRestore();
        right.appendChild(dlBtn);
      } else {
        const localInfo = readLocalSaveSummary();
        if(cloudSaveExists === false && localInfo && localInfo.hasProgress){
          const upBtn = global.document.createElement('button');
          upBtn.type = 'button';
          upBtn.className = 'cbUpload';
          upBtn.disabled = syncing;
          upBtn.textContent = syncing ? '上傳中…' : `⬆️ 上傳本機進度（${localInfo.masteredCount} 題）`;
          upBtn.onclick = () => uploadLocalSaveOnce();
          right.appendChild(upBtn);
        }
      }

      const outBtn = global.document.createElement('button');
      outBtn.type = 'button';
      outBtn.className = 'cbSignOut';
      outBtn.textContent = '登出';
      outBtn.onclick = () => signOutGoogle();
      right.appendChild(outBtn);
    }

    el.appendChild(left);
    el.appendChild(right);

    if(lastError){
      const errDiv = global.document.createElement('div');
      errDiv.className = 'cbErr';
      errDiv.setAttribute('role', 'alert');
      errDiv.textContent = lastError;
      el.appendChild(errDiv);
    }
  }

  async function writeSaveToFirestore(summary, source){
    if(syncing || !sdk || !currentUser || !activeGameId || !summary) return false;
    if(summary.cloudBytes > MAX_SAVE_JSON_BYTES){
      lastError = '存檔過大，無法同步至雲端。';
      renderBar();
      return false;
    }
    const uid = currentUser.uid;
    syncing = true;
    lastError = '';
    renderBar();

    const userPath = `users/${uid}`;
    const savePath = `users/${uid}/saves/${activeGameId}`;
    let currentPath = userPath;
    try{
      const nowTs = sdk.fsMod.serverTimestamp();
      const displayName = trimUtf8(currentUser.displayName || '', MAX_DISPLAY_NAME_BYTES);
      await sdk.fsMod.setDoc(
        sdk.fsMod.doc(sdk.db, 'users', uid),
        { uid, displayName, updatedAt: nowTs },
        { merge: true }
      );
      if(!currentUser || currentUser.uid !== uid) return false;
      currentPath = savePath;
      await sdk.fsMod.setDoc(
        sdk.fsMod.doc(sdk.db, 'users', uid, 'saves', activeGameId),
        {
          uid,
          gameId: activeGameId,
          displayName,
          maxFloorIdx: summary.maxFloorIdx,
          floorIdx: summary.floorIdx,
          masteredCount: Math.min(600, summary.masteredCount),
          badgeCount: summary.badgeCount,
          saveJson: summary.cloudJson,
          source: source,
          updatedAt: nowTs
        }
      );
      if(!currentUser || currentUser.uid !== uid) return false;
      cloudSaveExists = true;
      statusMsg = source === 'local_migration'
        ? `✅ 已上傳本機進度（${summary.masteredCount} 題）`
        : `✅ 雲端已同步（${summary.masteredCount} 題）`;
      return true;
    }catch(err){
      if(!currentUser || currentUser.uid !== uid) return false;
      logFirestoreError(err, 'write', currentPath);
      lastError = '雲端同步失敗，本機進度已保留。';
      return false;
    }finally{
      syncing = false;
      renderBar();
      if(queuedSync && currentUser && currentUser.uid === uid){
        const next = queuedSync;
        queuedSync = null;
        CloudSync.onCheckpoint(next.reason, next.snapshot, next.meta);
      }
    }
  }

  async function reconcileOnSignIn(){
    if(!sdk || !currentUser || !activeGameId) return;
    const uid = currentUser.uid;
    const path = `users/${uid}/saves/${activeGameId}`;
    try{
      const ref = sdk.fsMod.doc(sdk.db, 'users', uid, 'saves', activeGameId);
      const snap = await sdk.fsMod.getDoc(ref);
      if(!currentUser || currentUser.uid !== uid) return;
      cloudSaveExists = snap.exists();
      const localSummary = readLocalSaveSummary();

      if(!cloudSaveExists){
        statusMsg = (localSummary && localSummary.hasProgress)
          ? '已連線 · 可上傳本機舊進度'
          : '已連線（過關將自動同步雲端）';
        lastError = '';
        renderBar();
        return;
      }

      const cloudDoc = snap.data() || {};
      let cloudSummary = null;
      if(typeof cloudDoc.saveJson === 'string'){
        try{ cloudSummary = summarizeStateObj(JSON.parse(cloudDoc.saveJson)); }catch(_){}
      }

      const cmp = compareProgress(localSummary, cloudSummary);
      if(cmp < 0 && cloudSummary){
        // Cloud has higher progress than local: apply immediately if engine is idle, else prompt
        pendingCloudRestore = { saveJson: cloudDoc.saveJson, masteredCount: cloudSummary.masteredCount };
        const applied = (typeof applyCloudSaveCb === 'function') ? applyCloudSaveCb(cloudDoc.saveJson) : false;
        if(applied === true){
          pendingCloudRestore = null;
          statusMsg = `✅ 已同步雲端進度（${cloudSummary.masteredCount} 題）`;
        } else {
          statusMsg = '雲端有較新進度';
        }
      } else if(cmp > 0 && localSummary && localSummary.hasProgress){
        if(typeof isDevModeCb === 'function' && isDevModeCb()){
          statusMsg = '🧪 測試模式暫停雲端同步';
          lastError = '';
          renderBar();
          return;
        }
        // Local has higher progress than cloud: push local up to cloud (keeping higher progress)
        await writeSaveToFirestore(localSummary, 'checkpoint');
        return;
      } else {
        statusMsg = `✅ 雲端已同步（${cloudSummary ? cloudSummary.masteredCount : 0} 題）`;
      }
      lastError = '';
    }catch(err){
      if(!currentUser || currentUser.uid !== uid) return;
      logFirestoreError(err, 'get', path);
      cloudSaveExists = null;
      lastError = '雲端資料讀取失敗，請稍後再試。';
    }
    renderBar();
  }

  async function uploadLocalSaveOnce(){
    if(syncing || !sdk || !currentUser || !activeGameId) return;
    if(cloudSaveExists !== false) return; // Never overwrite an existing or unchecked cloud save
    const localInfo = readLocalSaveSummary();
    if(!localInfo || !localInfo.hasProgress){
      statusMsg = '本機尚無可上傳進度';
      renderBar();
      return;
    }
    await writeSaveToFirestore(localInfo, 'local_migration');
  }

  function signInWithGoogle(){
    if(signingIn) return Promise.resolve();
    lastError = '';
    popupFallbackUrl = '';
    try{
      const standaloneUrl = new URL(global.location.href);
      if(standaloneUrl.hostname === '127.0.0.1'){
        standaloneUrl.hostname = 'localhost';
        global.location.replace(standaloneUrl.toString());
        return Promise.resolve();
      }
    }catch(_){}
    if(!sdk){
      lastError = '雲端服務尚在載入，請稍候再點一次。';
      renderBar();
      return Promise.resolve();
    }
    // Call signInWithPopup synchronously inside the user gesture (no await beforehand) for iOS Safari
    signingIn = true;
    statusMsg = '正在連線 Google 登入…';
    renderBar();
    const provider = new sdk.authMod.GoogleAuthProvider();
    return sdk.authMod.signInWithPopup(sdk.auth, provider).catch(err => {
      const code = err && err.code ? String(err.code) : '';
      if(['auth/popup-blocked', 'auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/unauthorized-domain'].includes(code) || (global.self !== global.top)){
        popupFallbackUrl = global.location ? global.location.href : '';
        lastError = code === 'auth/unauthorized-domain'
          ? '此網域尚未完成授權（可能需等待約 60 秒後重新整理）。'
          : '登入視窗被瀏覽器阻擋或關閉，請允許彈出視窗或點「在瀏覽器開啟登入」。';
      } else {
        lastError = 'Google 登入失敗，請稍後再試。';
      }
      statusMsg = '';
    }).finally(() => {
      signingIn = false;
      renderBar();
    });
  }

  async function signOutGoogle(){
    if(!sdk) return;
    try{
      await sdk.authMod.signOut(sdk.auth);
      currentUser = null;
      cloudSaveExists = null;
      pendingCloudRestore = null;
      queuedSync = null;
      statusMsg = '已登出';
      lastError = '';
      renderBar();
    }catch(_){
      lastError = '登出失敗，請重新整理頁面。';
      renderBar();
    }
  }

  function startOnlineSession(){
    renderBar();
    if(global.self !== global.top && global.location){
      popupFallbackUrl = global.location.href;
      renderBar();
    }
    ensureFirebaseSdk().then(s => {
      renderBar();
      s.authMod.onAuthStateChanged(s.auth, user => {
        currentUser = user || null;
        cloudSaveExists = null;
        pendingCloudRestore = null;
        queuedSync = null;
        if(currentUser){
          statusMsg = '連線中…';
          renderBar();
          reconcileOnSignIn();
        } else {
          statusMsg = '';
          renderBar();
        }
      });
    }).catch(() => {
      lastError = '無法載入雲端服務，單機遊玩不受影響。';
      renderBar();
    });
  }

  const CloudSync = {
    init(opts){
      if(opts && opts.gameId) activeGameId = String(opts.gameId);
      if(opts && opts.saveKey) activeSaveKey = String(opts.saveKey);
      if(opts && typeof opts.onApplyCloudSave === 'function') applyCloudSaveCb = opts.onApplyCloudSave;
      if(opts && typeof opts.isDevMode === 'function') isDevModeCb = opts.isDevMode;
      activeMode = readRequestedMode();
      if(activeMode === 'online'){
        startOnlineSession();
      }
      return { gameId: activeGameId, saveKey: activeSaveKey, mode: activeMode, enabled: activeMode === 'online' };
    },

    getMode(){
      return activeMode;
    },

    isOnline(){
      return activeMode === 'online' && !!currentUser;
    },

    getUser(){
      return currentUser ? { uid: currentUser.uid, displayName: currentUser.displayName || '' } : null;
    },

    signIn(){
      if(activeMode !== 'online') return Promise.resolve();
      return signInWithGoogle();
    },

    signOut(){
      return signOutGoogle();
    },

    uploadLocalSave(){
      return uploadLocalSaveOnce();
    },

    /** Coarse checkpoint sync: writes only on room_clear / floor_clear / drill_complete / mock_complete. */
    onCheckpoint(reason, stateSnapshot, meta){
      if(activeMode !== 'online' || !currentUser || !sdk) return;
      if(!ALLOWED_CHECKPOINTS.has(reason)) return;
      if((meta && meta.devMode) || (typeof isDevModeCb === 'function' && isDevModeCb())){
        statusMsg = '🧪 測試模式暫停雲端同步';
        renderBar();
        return;
      }
      if(cloudSaveExists === null || pendingCloudRestore) return;
      if(syncing){
        queuedSync = { reason, snapshot: stateSnapshot, meta };
        return;
      }
      const summary = summarizeStateObj(stateSnapshot);
      if(!summary || !summary.hasProgress) return;
      writeSaveToFirestore(summary, 'checkpoint');
    },

    onSave(/* stateSnapshot */){
      // Intentionally no-op: never write Firestore on frequent updateUI() -> save() calls.
    },

    // Exposed for unit verification
    _compareProgress: compareProgress,
    _trimUtf8: trimUtf8
  };

  global.CloudSync = CloudSync;
})(typeof window !== 'undefined' ? window : globalThis);
