'use strict';

/* ==================== Plug-in Cloud Adapter (Part 3/7 of #13) ====================
 * Pure-static, removable cloud adapter shared by crazy-elevator/ and crazy-elevator-movers/.
 * - Single-Player mode (?mode=single or default): NEVER loads Firebase SDK, zero network calls.
 * - Cloud mode (?mode=online): dynamically imports official Firebase v10 ESM CDN for
 *   Google Sign-In and one-time upload of existing localStorage progress to Firestore.
 *   (Continuous checkpoint sync & conflict resolution follow in PR 4/7.)
 */
(function initCloudSync(global){
  const FIREBASE_CDN_VER = '10.14.1';
  const MAX_SAVE_JSON_BYTES = 400000;
  const MAX_CLOUD_ATTEMPTS = 250;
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

  let activeGameId = null;
  let activeSaveKey = null;
  let activeMode = readRequestedMode();
  let sdk = null;
  let sdkLoading = null;
  let sdkReady = false;
  let currentUser = null;
  let barEl = null;
  let statusMsg = '';
  let lastError = '';
  let popupFallbackUrl = '';
  let cloudSaveExists = null; // null = unknown, true/false = checked
  let uploading = false;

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
      const d = JSON.parse(raw);
      if(!d || typeof d !== 'object') return null;
      const doneObj = (d.done && typeof d.done === 'object' && !Array.isArray(d.done)) ? d.done : {};
      let masteredCount = 0;
      Object.values(doneObj).forEach(arr => { if(Array.isArray(arr)) masteredCount += arr.length; });
      const badgeCount = Array.isArray(d.badges) ? Math.min(11, d.badges.length) : 0;
      const maxFloorIdx = Number.isInteger(d.maxFloorIdx) ? Math.max(0, Math.min(10, d.maxFloorIdx)) : 0;
      const floorIdx = Number.isInteger(d.floorIdx) ? Math.max(0, Math.min(10, d.floorIdx)) : 0;
      const hasProgress = masteredCount > 0 || badgeCount > 0 || maxFloorIdx > 0 || (d.coins || 0) > 0;
      // Trim verbose attempts log for cloud payload while keeping all progress fields intact
      const cloudObj = Object.assign({}, d);
      if(Array.isArray(cloudObj.attempts) && cloudObj.attempts.length > MAX_CLOUD_ATTEMPTS){
        cloudObj.attempts = cloudObj.attempts.slice(-MAX_CLOUD_ATTEMPTS);
      }
      const cloudJson = JSON.stringify(cloudObj);
      const cloudBytes = utf8ByteLength(cloudJson);
      return { raw, cloudJson, cloudBytes, data: d, masteredCount, badgeCount, maxFloorIdx, floorIdx, hasProgress };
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
      btn.disabled = !sdkReady;
      btn.textContent = sdkReady ? 'Google 登入' : '載入中…';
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

      const localInfo = readLocalSaveSummary();
      if(cloudSaveExists === false && localInfo && localInfo.hasProgress){
        const upBtn = global.document.createElement('button');
        upBtn.type = 'button';
        upBtn.className = 'cbUpload';
        upBtn.disabled = uploading;
        upBtn.textContent = uploading ? '上傳中…' : `⬆️ 上傳本機進度（${localInfo.masteredCount} 題）`;
        upBtn.onclick = () => uploadLocalSaveOnce();
        right.appendChild(upBtn);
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

  async function checkCloudSaveStatus(){
    if(!sdk || !currentUser || !activeGameId) return;
    const uid = currentUser.uid;
    const path = `users/${uid}/saves/${activeGameId}`;
    try{
      const ref = sdk.fsMod.doc(sdk.db, 'users', uid, 'saves', activeGameId);
      const snap = await sdk.fsMod.getDoc(ref);
      if(!currentUser || currentUser.uid !== uid) return;
      cloudSaveExists = snap.exists();
      if(cloudSaveExists){
        statusMsg = '已連線（雲端已有紀錄）';
      } else {
        const localInfo = readLocalSaveSummary();
        statusMsg = (localInfo && localInfo.hasProgress)
          ? '已連線 · 可上傳本機舊進度'
          : '已連線（雲端同步將於下一階段啟用）';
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
    if(uploading || !sdk || !currentUser || !activeGameId) return;
    if(cloudSaveExists !== false) return; // Never overwrite an existing or unchecked cloud save
    const uid = currentUser.uid;
    const localInfo = readLocalSaveSummary();
    if(!localInfo || !localInfo.hasProgress){
      statusMsg = '本機尚無可上傳進度';
      renderBar();
      return;
    }
    if(localInfo.cloudBytes > MAX_SAVE_JSON_BYTES){
      lastError = '本機存檔過大，無法上傳。';
      renderBar();
      return;
    }
    uploading = true;
    lastError = '';
    renderBar();

    const userPath = `users/${uid}`;
    const savePath = `users/${uid}/saves/${activeGameId}`;
    let currentPath = userPath;
    try{
      const nowTs = sdk.fsMod.serverTimestamp();
      const displayName = String(currentUser.displayName || '').trim().slice(0, 80);
      await sdk.fsMod.setDoc(
        sdk.fsMod.doc(sdk.db, 'users', uid),
        { uid, displayName, updatedAt: nowTs },
        { merge: true }
      );
      if(!currentUser || currentUser.uid !== uid) return;
      currentPath = savePath;
      await sdk.fsMod.setDoc(
        sdk.fsMod.doc(sdk.db, 'users', uid, 'saves', activeGameId),
        {
          uid,
          gameId: activeGameId,
          displayName,
          maxFloorIdx: localInfo.maxFloorIdx,
          floorIdx: localInfo.floorIdx,
          masteredCount: Math.min(600, localInfo.masteredCount),
          badgeCount: localInfo.badgeCount,
          saveJson: localInfo.cloudJson,
          source: 'local_migration',
          updatedAt: nowTs
        }
      );
      if(!currentUser || currentUser.uid !== uid) return;
      cloudSaveExists = true;
      statusMsg = `✅ 已上傳本機進度（${localInfo.masteredCount} 題）`;
    }catch(err){
      if(!currentUser || currentUser.uid !== uid) return;
      logFirestoreError(err, 'write', currentPath);
      lastError = '上傳失敗，請確認網路與權限後重試。';
    }finally{
      uploading = false;
      renderBar();
    }
  }

  function signInWithGoogle(){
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
      renderBar();
    });
  }

  async function signOutGoogle(){
    if(!sdk) return;
    try{
      await sdk.authMod.signOut(sdk.auth);
      currentUser = null;
      cloudSaveExists = null;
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
        if(currentUser){
          statusMsg = '連線中…';
          renderBar();
          checkCloudSaveStatus();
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

    onCheckpoint(/* reason, stateSnapshot, meta */){
      // Continuous Firestore checkpoint sync will be wired in PR 4/7.
    },

    onSave(/* stateSnapshot */){
      // Intentionally no-op: never write Firestore on frequent updateUI() -> save() calls.
    }
  };

  global.CloudSync = CloudSync;
})(typeof window !== 'undefined' ? window : globalThis);
