'use strict';

/* ==================== Plug-in Cloud Adapter (Issue #29 — Unified Login-Decides-Save) ====================
 * Pure-static, removable cloud adapter shared by the root lobby, crazy-elevator/, and crazy-elevator-movers/.
 * - ?mode=single: strictly offline Single-Player, NEVER loads Firebase SDK, uses SAVE_KEY unchanged.
 * - ?mode=online: requires Google Sign-In before play behind #cloudGateOverlay, uses `${SAVE_KEY}_cloud_${uid}`.
 * - Direct link (no ?mode=): login state decides save location automatically — not logged in uses local
 *   SAVE_KEY (with a top login button); already logged in uses cloud `${SAVE_KEY}_cloud_${uid}` and runs
 *   the same side-by-side import prompt if local progress is ahead of cloud.
 * - Lobby (`CloudSync.initLobby`): shares the exact same Firebase Auth session for the single top login control.
 */
(function initCloudSync(global){
  const FIREBASE_CDN_VER = '10.14.1';
  const CLOUD_HINT_KEY = 'liangliang_cloud_signed_in';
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

  function readExplicitMode(){
    try{
      const params = new URLSearchParams(global.location ? global.location.search : '');
      const m = (params.get('mode') || '').toLowerCase();
      if(m === 'online') return 'online';
      if(m === 'single') return 'single';
      return 'auto';
    }catch(_){
      return 'auto';
    }
  }

  function readCloudHint(){
    try{ return global.localStorage && global.localStorage.getItem(CLOUD_HINT_KEY) === '1'; }catch(_){ return false; }
  }

  function writeCloudHint(signedIn){
    try{
      if(!global.localStorage) return;
      if(signedIn) global.localStorage.setItem(CLOUD_HINT_KEY, '1');
      else global.localStorage.removeItem(CLOUD_HINT_KEY);
    }catch(_){}
  }

  function readInitialMode(expMode){
    if(expMode === 'online') return 'online';
    if(expMode === 'single') return 'single';
    return readCloudHint() ? 'online' : 'single';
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

  function safeCloudDisplayName(rawName, fallback, maxLen){
    const fb = typeof fallback === 'string' ? fallback : '小勇者';
    const lim = Number.isInteger(maxLen) && maxLen > 0 ? maxLen : 24;
    if(global.NameFilter && typeof global.NameFilter.sanitize === 'function'){
      return global.NameFilter.sanitize(rawName, fb, lim);
    }
    const clean = String(rawName || '').replace(/[<>]/g, '').trim().slice(0, lim);
    return clean || fb;
  }

  function floorLabel(idx){
    const n = Number.isInteger(idx) ? Math.max(0, Math.min(10, idx)) : 0;
    return `${11 - n}F`;
  }

  function summarizeStateObj(d){
    if(!d || typeof d !== 'object') return null;
    const doneObj = (d.done && typeof d.done === 'object' && !Array.isArray(d.done)) ? d.done : {};
    let masteredCount = 0;
    Object.values(doneObj).forEach(arr => { if(Array.isArray(arr)) masteredCount += arr.length; });
    const badgeCount = Array.isArray(d.badges) ? Math.min(11, d.badges.length) : 0;
    const maxFloorIdx = Number.isInteger(d.maxFloorIdx) ? Math.max(0, Math.min(10, d.maxFloorIdx)) : 0;
    const floorIdx = Number.isInteger(d.floorIdx) ? Math.max(0, Math.min(10, d.floorIdx)) : 0;
    const roomIdx = Number.isInteger(d.roomIdx) ? Math.max(0, Math.min(10, d.roomIdx)) : 0;
    const gearSum = (d.weaponLv || 1) + (d.armorLv || 1) + (d.shoeLv || 1) + (d.hpLv || 1);
    const coins = (typeof d.coins === 'number' && d.coins > 0) ? Math.floor(d.coins) : 0;
    const hasProgress = masteredCount > 0 || badgeCount > 0 || maxFloorIdx > 0 || floorIdx > 0 || roomIdx > 0 || gearSum > 4 || coins > 0;
    // Trim verbose attempts log and sanitize inappropriate playerName for cloud payload
    const cloudObj = Object.assign({}, d);
    if(typeof cloudObj.playerName === 'string' && cloudObj.playerName && global.NameFilter && typeof global.NameFilter.isInappropriate === 'function' && global.NameFilter.isInappropriate(cloudObj.playerName)){
      cloudObj.playerName = '';
    }
    if(Array.isArray(cloudObj.attempts) && cloudObj.attempts.length > MAX_CLOUD_ATTEMPTS){
      cloudObj.attempts = cloudObj.attempts.slice(-MAX_CLOUD_ATTEMPTS);
    }
    const cloudJson = JSON.stringify(cloudObj);
    const cloudBytes = utf8ByteLength(cloudJson);
    return { data: d, cloudJson, cloudBytes, masteredCount, badgeCount, maxFloorIdx, floorIdx, roomIdx, gearSum, coins, hasProgress };
  }

  /**
   * Returns true when local Single-Player progress is ahead of Cloud progress on any
   * primary progress metric (deepest reached floor, badges, mastered questions, room
   * on the shared deepest floor, or gear), or has more coins when Cloud is not ahead
   * on any primary metric.
   */
  function isLocalAheadOfCloud(local, cloud){
    if(!local || !local.hasProgress) return false;
    if(!cloud || !cloud.hasProgress) return true;
    const localDeepest = Math.max(local.maxFloorIdx, local.floorIdx);
    const cloudDeepest = Math.max(cloud.maxFloorIdx, cloud.floorIdx);
    const sameDeepestFloor =
      localDeepest === cloudDeepest &&
      local.floorIdx === localDeepest &&
      cloud.floorIdx === cloudDeepest;
    if(localDeepest > cloudDeepest) return true;
    if(local.badgeCount > cloud.badgeCount) return true;
    if(local.masteredCount > cloud.masteredCount) return true;
    if(sameDeepestFloor && local.roomIdx > cloud.roomIdx) return true;
    if(local.gearSum > cloud.gearSum) return true;
    const cloudAheadOnPrimary =
      cloudDeepest > localDeepest ||
      cloud.badgeCount > local.badgeCount ||
      cloud.masteredCount > local.masteredCount ||
      (sameDeepestFloor && cloud.roomIdx > local.roomIdx) ||
      cloud.gearSum > local.gearSum;
    return !cloudAheadOnPrimary && local.coins > cloud.coins;
  }

  let activeGameId = null;
  let activeSaveKey = null;
  let onCloudReadyCb = null;
  let onSignedOutCb = null;
  let isDevModeCb = null;
  let explicitMode = readExplicitMode();
  let activeMode = readInitialMode(explicitMode);
  let lobbyMode = false;
  let lobbyCb = null;
  let authUnsub = null;
  let sdk = null;
  let sdkLoading = null;
  let sdkReady = false;
  let sdkFailed = false;
  let signingIn = false;
  let currentUser = null;
  let gateUnlocked = activeMode !== 'online';
  let gateView = 'login'; // 'login' | 'loading' | 'import' | 'error'
  let importDecision = null; // { localSummary, cloudSummary, cloudRawJson }
  let barEl = null;
  let gateEl = null;
  let statusMsg = '';
  let lastError = '';
  let popupFallbackUrl = '';
  let cloudSaveExists = null;
  let syncing = false;
  let queuedSync = null;

  function notifyLobby(){
    if(!lobbyMode || typeof lobbyCb !== 'function') return;
    try{
      lobbyCb({
        sdkReady,
        sdkFailed,
        signingIn,
        user: currentUser ? {
          uid: currentUser.uid,
          displayName: safeCloudDisplayName(currentUser.displayName || currentUser.email, '小勇者', 24)
        } : null,
        lastError,
        popupFallbackUrl
      });
    }catch(_){}
  }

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

  /** Read Single-Player localStorage save (strictly READ-ONLY; Cloud Mode never modifies activeSaveKey). */
  function readSinglePlayerSummary(){
    if(!activeSaveKey) return null;
    try{
      const raw = global.localStorage.getItem(activeSaveKey);
      if(!raw) return null;
      return summarizeStateObj(JSON.parse(raw));
    }catch(_){
      return null;
    }
  }

  function getCloudCacheKey(baseKey){
    const base = baseKey || activeSaveKey;
    if(!base || !currentUser || !currentUser.uid) return null;
    return `${base}_cloud_${currentUser.uid}`;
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

  function injectCloudStyles(){
    if(!global.document || global.document.getElementById('cloudBarStyle')) return;
    const isMovers = activeGameId === 'movers';
    const gateBg = isMovers
      ? 'linear-gradient(160deg,#bae6fd 0%,#fffbeb 55%,#fce7f3 100%)'
      : 'linear-gradient(160deg,#0f172a 0%,#1e1b4b 55%,#0b1120 100%)';
    const cardBg = isMovers ? '#ffffff' : '#1e293b';
    const cardBorder = isMovers ? '#f472b6' : '#475569';
    const titleCol = isMovers ? '#be185d' : '#fef08a';
    const textCol = isMovers ? '#334155' : '#e2e8f0';
    const mutedCol = isMovers ? '#64748b' : '#94a3b8';
    const boxBg = isMovers ? '#f8fafc' : '#0f172a';
    const boxBorder = isMovers ? '#cbd5e1' : '#334155';

    const st = global.document.createElement('style');
    st.id = 'cloudBarStyle';
    st.textContent = [
      '#cloudSyncBar{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:max(6px,env(safe-area-inset-top)) 10px 6px;background:rgba(15,23,42,.94);color:#f8fafc;font:600 12.5px/1.3 system-ui,-apple-system,"PingFang TC",sans-serif;border-bottom:1px solid rgba(148,163,184,.28);box-sizing:border-box;flex-wrap:wrap}',
      '#cloudSyncBar.hidden{display:none}',
      '#app.has-cloud-bar .topBar{padding-top:6px !important}',
      '#cloudSyncBar .cbLeft{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto}',
      '#cloudSyncBar .cbRight{display:flex;align-items:center;gap:6px;flex-wrap:wrap}',
      '#cloudSyncBar button,#cloudSyncBar a.cbBtn{appearance:none;border:0;border-radius:8px;padding:5px 10px;font:700 12px/1.2 inherit;cursor:pointer;text-decoration:none;white-space:nowrap;touch-action:manipulation}',
      '#cloudSyncBar .cbLogin{background:#0284c7;color:#fff}',
      '#cloudSyncBar .cbLogin:disabled{opacity:.65;cursor:wait}',
      '#cloudSyncBar .cbFallback{background:#16a34a;color:#fff}',
      '#cloudSyncBar .cbSignOut,#cloudSyncBar .cbMap{background:rgba(148,163,184,.22);color:#e2e8f0}',
      '#cloudSyncBar .cbErr{color:#fca5a5;font-size:11.5px;width:100%}',
      '#cloudSyncBar .cbOk{color:#86efac;font-size:11.5px}',
      /* Full-screen opaque login & import gate */
      `#cloudGateOverlay{position:fixed;inset:0;z-index:10000;background:${gateBg};display:flex;align-items:center;justify-content:center;padding:max(14px,env(safe-area-inset-top)) 14px max(14px,env(safe-area-inset-bottom));box-sizing:border-box;font-family:system-ui,-apple-system,"PingFang TC",sans-serif}`,
      '#cloudGateOverlay.hidden{display:none}',
      `#cloudGateOverlay .cgCard{width:100%;max-width:440px;max-height:92dvh;overflow-y:auto;background:${cardBg};border:2px solid ${cardBorder};border-radius:20px;padding:20px 18px;box-sizing:border-box;color:${textCol};box-shadow:0 16px 40px rgba(0,0,0,.28);text-align:center}`,
      `#cloudGateOverlay .cgTitle{font-size:20px;font-weight:900;color:${titleCol};margin:0 0 6px;line-height:1.3}`,
      `#cloudGateOverlay .cgSub{font-size:13.5px;line-height:1.5;color:${textCol};margin:0 0 14px}`,
      `#cloudGateOverlay .cgMuted{font-size:12px;line-height:1.45;color:${mutedCol};margin:8px 0 0}`,
      '#cloudGateOverlay .cgActions{display:flex;flex-direction:column;gap:10px;margin-top:14px}',
      '#cloudGateOverlay .cgBtn{display:inline-flex;align-items:center;justify-content:center;gap:6px;width:100%;min-height:44px;padding:10px 14px;border-radius:12px;border:0;font:800 15px/1.25 inherit;cursor:pointer;text-decoration:none;box-sizing:border-box;touch-action:manipulation}',
      '#cloudGateOverlay .cgBtn:disabled{opacity:.6;cursor:not-allowed}',
      '#cloudGateOverlay .cgPrimary{background:#16a34a;color:#fff}',
      '#cloudGateOverlay .cgImport{background:#0284c7;color:#fff}',
      `#cloudGateOverlay .cgSecondary{background:${boxBg};color:${textCol};border:1.5px solid ${boxBorder}}`,
      '#cloudGateOverlay .cgErr{margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(239,68,68,.14);color:#ef4444;font-size:12.5px;font-weight:700;line-height:1.4}',
      '#cloudGateOverlay .cgCompare{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0;text-align:left}',
      `#cloudGateOverlay .cgBox{background:${boxBg};border:1.5px solid ${boxBorder};border-radius:12px;padding:10px;font-size:12.5px;line-height:1.5}`,
      `#cloudGateOverlay .cgBoxHead{font-weight:900;font-size:13px;margin-bottom:4px;color:${titleCol}}`,
      '@media (max-width: 360px){#cloudGateOverlay .cgCompare{grid-template-columns:1fr}}',
      '@media (max-height: 440px){#cloudGateOverlay .cgCard{padding:12px 14px}#cloudGateOverlay .cgTitle{font-size:17px}#cloudGateOverlay .cgSub{font-size:12.5px;margin-bottom:8px}#cloudGateOverlay .cgBtn{min-height:38px;padding:8px 12px;font-size:14px}#cloudGateOverlay .cgActions{gap:7px;margin-top:10px}}'
    ].join('\n');
    global.document.head.appendChild(st);
  }

  function ensureGate(){
    if(!global.document || !global.document.body) return null;
    if(gateEl && gateEl.isConnected) return gateEl;
    injectCloudStyles();
    gateEl = global.document.createElement('div');
    gateEl.id = 'cloudGateOverlay';
    global.document.body.appendChild(gateEl);
    return gateEl;
  }

  function ensureBar(){
    if(!global.document || !global.document.body) return null;
    if(barEl && barEl.isConnected) return barEl;
    injectCloudStyles();
    barEl = global.document.createElement('div');
    barEl.id = 'cloudSyncBar';
    const appEl = global.document.getElementById('app');
    if(appEl){
      appEl.prepend(barEl);
    } else {
      global.document.body.prepend(barEl);
    }
    return barEl;
  }

  function formatSummaryHtml(sum, emptyNote){
    if(!sum || !sum.hasProgress){
      return `<div>${emptyNote}</div>`;
    }
    const rows = [
      `<div>位置：<b>${floorLabel(sum.floorIdx)} 第 ${(sum.roomIdx || 0) + 1} 房</b>（最高 ${floorLabel(sum.maxFloorIdx)}）</div>`,
      `<div>已掌握：<b>${sum.masteredCount} 題</b></div>`,
      `<div>頭目徽章：<b>${sum.badgeCount} 枚</b></div>`
    ];
    if((sum.gearSum || 4) > 4){
      rows.push(`<div>裝備強化：<b>+${sum.gearSum - 4}</b></div>`);
    }
    rows.push(`<div>金幣：<b>💰 ${sum.coins}</b></div>`);
    return rows.join('');
  }

  function renderUI(){
    if(lobbyMode){
      notifyLobby();
      return;
    }
    if(explicitMode === 'single') return;
    const appEl = global.document ? global.document.getElementById('app') : null;
    const gEl = ensureGate();
    const bEl = ensureBar();
    if(!gEl || !bEl) return;

    if(activeMode === 'online' && !gateUnlocked){
      // Block game completely behind opaque gate; hide cloud bar
      bEl.classList.add('hidden');
      if(appEl) appEl.classList.remove('has-cloud-bar');
      gEl.classList.remove('hidden');
      gEl.innerHTML = '';

      const card = global.document.createElement('div');
      card.className = 'cgCard';
      const gameLabel = activeGameId === 'movers'
        ? '🌈 瘋狂電梯 · 彩虹糖果塔（Movers）'
        : '🛗 瘋狂電梯 · Flyers+ 11 層樓';

      if(gateView === 'login'){
        const h = global.document.createElement('h2');
        h.className = 'cgTitle';
        h.textContent = '☁️ 登入雲端存檔';
        const sub = global.document.createElement('p');
        sub.className = 'cgSub';
        sub.textContent = `${gameLabel} — 登入 Google 帳號後，闖關紀錄會存在雲端，換手機或平板也能接著玩；未登入則存在這台裝置上。`;

        const actions = global.document.createElement('div');
        actions.className = 'cgActions';

        const loginBtn = global.document.createElement('button');
        loginBtn.type = 'button';
        loginBtn.className = 'cgBtn cgPrimary';
        if(sdkFailed && !sdkReady){
          loginBtn.disabled = false;
          loginBtn.textContent = '🔄 重新連線雲端服務';
          loginBtn.onclick = () => startSession();
        } else {
          loginBtn.disabled = !sdkReady || signingIn;
          loginBtn.textContent = !sdkReady ? '⏳ 正在準備雲端登入…' : (signingIn ? '登入中…' : '🔐 使用 Google 帳號登入');
          loginBtn.onclick = () => signInWithGoogle();
        }
        actions.appendChild(loginBtn);

        if(popupFallbackUrl){
          const openBtn = global.document.createElement('a');
          openBtn.className = 'cgBtn cgImport';
          openBtn.href = popupFallbackUrl;
          openBtn.target = '_blank';
          openBtn.rel = 'noopener noreferrer';
          openBtn.textContent = '🌐 在瀏覽器開啟登入';
          actions.appendChild(openBtn);
        }

        if(sdkFailed || explicitMode === 'auto'){
          const localBtn = global.document.createElement('button');
          localBtn.type = 'button';
          localBtn.className = 'cgBtn cgSecondary';
          localBtn.textContent = '📱 改用本機存檔遊玩';
          localBtn.onclick = () => switchToLocalSave();
          actions.appendChild(localBtn);
        }

        const backLink = global.document.createElement('a');
        backLink.className = 'cgBtn cgSecondary';
        backLink.href = '../';
        backLink.textContent = '← 回到冒險地圖';
        actions.appendChild(backLink);

        card.appendChild(h);
        card.appendChild(sub);
        card.appendChild(actions);
        if(lastError){
          const errDiv = global.document.createElement('div');
          errDiv.className = 'cgErr';
          errDiv.setAttribute('role', 'alert');
          errDiv.textContent = lastError;
          card.appendChild(errDiv);
        }
      } else if(gateView === 'loading'){
        const h = global.document.createElement('h2');
        h.className = 'cgTitle';
        h.textContent = currentUser ? '☁️ 正在讀取雲端紀錄…' : '☁️ 正在確認登入狀態…';
        const sub = global.document.createElement('p');
        sub.className = 'cgSub';
        const name = currentUser ? safeCloudDisplayName(currentUser.displayName || currentUser.email, '小勇者', 24) : '';
        sub.textContent = currentUser
          ? `歡迎回來，${name}！正在確認你的雲端進度，請稍候一下。`
          : '正在連線確認你的 Google 登入狀態，請稍候一下。';
        card.appendChild(h);
        card.appendChild(sub);
      } else if(gateView === 'error'){
        const h = global.document.createElement('h2');
        h.className = 'cgTitle';
        h.textContent = '⚠️ 無法讀取雲端紀錄';
        const sub = global.document.createElement('p');
        sub.className = 'cgSub';
        sub.textContent = lastError || '網路連線不穩定，請再試一次，或先改用本機存檔遊玩。';
        const actions = global.document.createElement('div');
        actions.className = 'cgActions';
        const retryBtn = global.document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'cgBtn cgPrimary';
        retryBtn.textContent = '🔄 重新讀取雲端進度';
        retryBtn.onclick = () => { gateView = 'loading'; lastError = ''; renderUI(); reconcileOnSignIn(); };
        actions.appendChild(retryBtn);
        if(explicitMode === 'auto'){
          const localBtn = global.document.createElement('button');
          localBtn.type = 'button';
          localBtn.className = 'cgBtn cgSecondary';
          localBtn.textContent = '📱 改用本機存檔遊玩';
          localBtn.onclick = () => switchToLocalSave();
          actions.appendChild(localBtn);
        }
        const outBtn = global.document.createElement('button');
        outBtn.type = 'button';
        outBtn.className = 'cgBtn cgSecondary';
        outBtn.textContent = '登出切換帳號';
        outBtn.onclick = () => signOutGoogle();
        actions.appendChild(outBtn);
        const backLink = global.document.createElement('a');
        backLink.className = 'cgBtn cgSecondary';
        backLink.href = '../';
        backLink.textContent = '← 回到冒險地圖';
        actions.appendChild(backLink);
        card.appendChild(h);
        card.appendChild(sub);
        card.appendChild(actions);
      } else if(gateView === 'import' && importDecision){
        const hasCloud = !!(importDecision.cloudSummary && importDecision.cloudSummary.hasProgress);
        const h = global.document.createElement('h2');
        h.className = 'cgTitle';
        h.textContent = '📦 要把本機進度帶進雲端嗎？';
        const sub = global.document.createElement('p');
        sub.className = 'cgSub';
        sub.textContent = hasCloud
          ? '這台裝置的本機存檔比雲端紀錄更前面，要複製到你的 Google 雲端帳號嗎？'
          : '你的 Google 雲端目前還沒有紀錄，要把這台裝置的本機進度複製到雲端嗎？';

        const cmpGrid = global.document.createElement('div');
        cmpGrid.className = 'cgCompare';

        const localBox = global.document.createElement('div');
        localBox.className = 'cgBox';
        localBox.innerHTML = `<div class="cgBoxHead">📱 本機存檔進度</div>${formatSummaryHtml(importDecision.localSummary, '無紀錄')}`;

        const cloudBox = global.document.createElement('div');
        cloudBox.className = 'cgBox';
        cloudBox.innerHTML = `<div class="cgBoxHead">☁️ 雲端存檔進度</div>${formatSummaryHtml(importDecision.cloudSummary, '目前還沒有紀錄<br>（不匯入會從 11F 全新開始）')}`;

        cmpGrid.appendChild(localBox);
        cmpGrid.appendChild(cloudBox);

        const note = global.document.createElement('p');
        note.className = 'cgMuted';
        note.textContent = '放心！不管選哪一個，這台裝置原本的本機存檔都會完整保留，不會被刪掉喔。';

        const actions = global.document.createElement('div');
        actions.className = 'cgActions';

        const yesBtn = global.document.createElement('button');
        yesBtn.type = 'button';
        yesBtn.className = 'cgBtn cgImport';
        yesBtn.disabled = syncing;
        yesBtn.textContent = syncing ? '正在複製到雲端…' : '✅ 要！匯入本機進度到雲端';
        yesBtn.onclick = () => resolveImportChoice(true);
        actions.appendChild(yesBtn);

        const noBtn = global.document.createElement('button');
        noBtn.type = 'button';
        noBtn.className = 'cgBtn cgSecondary';
        noBtn.disabled = syncing;
        noBtn.textContent = hasCloud ? '☁️ 不要，繼續用雲端原本進度' : '🆕 不要，從 11F 全新開始';
        noBtn.onclick = () => resolveImportChoice(false);
        actions.appendChild(noBtn);

        const outBtn = global.document.createElement('button');
        outBtn.type = 'button';
        outBtn.className = 'cgBtn cgSecondary';
        outBtn.disabled = syncing;
        outBtn.textContent = '登出切換帳號';
        outBtn.onclick = () => signOutGoogle();
        actions.appendChild(outBtn);

        card.appendChild(h);
        card.appendChild(sub);
        card.appendChild(cmpGrid);
        card.appendChild(note);
        card.appendChild(actions);

        if(lastError){
          const errDiv = global.document.createElement('div');
          errDiv.className = 'cgErr';
          errDiv.setAttribute('role', 'alert');
          errDiv.textContent = lastError;
          card.appendChild(errDiv);
        }
      }

      gEl.appendChild(card);
      return;
    }

    // Unlocked game (signed-in Cloud save or direct-link Local save): hide gate, show compact top bar
    gEl.classList.add('hidden');
    bEl.classList.remove('hidden');
    if(appEl) appEl.classList.add('has-cloud-bar');
    bEl.innerHTML = '';

    const left = global.document.createElement('div');
    left.className = 'cbLeft';
    const right = global.document.createElement('div');
    right.className = 'cbRight';

    const mapLink = global.document.createElement('a');
    mapLink.className = 'cbBtn cbMap';
    mapLink.href = '../';
    mapLink.textContent = '🗺️ 地圖';

    if(activeMode === 'online' && currentUser){
      const name = safeCloudDisplayName(currentUser.displayName || currentUser.email, '小勇者', 24);
      const nameSpan = global.document.createElement('span');
      nameSpan.textContent = `☁️ ${name}`;
      left.appendChild(nameSpan);

      if(statusMsg){
        const stSpan = global.document.createElement('span');
        stSpan.className = 'cbOk';
        stSpan.textContent = statusMsg;
        left.appendChild(stSpan);
      }

      right.appendChild(mapLink);
      const outBtn = global.document.createElement('button');
      outBtn.type = 'button';
      outBtn.className = 'cbSignOut';
      outBtn.textContent = '登出';
      outBtn.onclick = () => signOutGoogle();
      right.appendChild(outBtn);
    } else {
      const localSpan = global.document.createElement('span');
      localSpan.textContent = '📱 本機存檔';
      left.appendChild(localSpan);

      const loginBtn = global.document.createElement('button');
      loginBtn.type = 'button';
      loginBtn.className = 'cbLogin';
      if(sdkFailed && !sdkReady){
        loginBtn.disabled = false;
        loginBtn.textContent = '🔄 重試連線';
        loginBtn.onclick = () => startSession();
      } else {
        loginBtn.disabled = !sdkReady || signingIn;
        loginBtn.textContent = !sdkReady ? '⏳ 載入中…' : (signingIn ? '登入中…' : '🔐 Google 登入');
        loginBtn.onclick = () => signInWithGoogle();
      }
      right.appendChild(loginBtn);
      if(popupFallbackUrl){
        const openBtn = global.document.createElement('a');
        openBtn.className = 'cbBtn cbFallback';
        openBtn.href = popupFallbackUrl;
        openBtn.target = '_blank';
        openBtn.rel = 'noopener noreferrer';
        openBtn.textContent = '🌐 在瀏覽器開啟';
        right.appendChild(openBtn);
      }
      right.appendChild(mapLink);
    }

    bEl.appendChild(left);
    bEl.appendChild(right);

    if(lastError){
      const errDiv = global.document.createElement('div');
      errDiv.className = 'cbErr';
      errDiv.setAttribute('role', 'alert');
      errDiv.textContent = lastError;
      bEl.appendChild(errDiv);
    }
  }

  async function writeSaveToFirestore(summary, source){
    if(syncing || !sdk || !currentUser || !activeGameId || !summary) return false;
    if(summary.cloudBytes > MAX_SAVE_JSON_BYTES){
      lastError = '存檔過大，無法同步至雲端。';
      renderUI();
      return false;
    }
    const uid = currentUser.uid;
    syncing = true;
    lastError = '';
    renderUI();

    const userPath = `users/${uid}`;
    const savePath = `users/${uid}/saves/${activeGameId}`;
    let currentPath = userPath;
    try{
      const nowTs = sdk.fsMod.serverTimestamp();
      const safeName = safeCloudDisplayName(currentUser.displayName, '小勇者', 40);
      const displayName = trimUtf8(safeName, MAX_DISPLAY_NAME_BYTES);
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
        ? `✅ 已匯入單人進度（${summary.masteredCount} 題）`
        : `✅ 雲端已同步（${summary.masteredCount} 題）`;
      return true;
    }catch(err){
      if(!currentUser || currentUser.uid !== uid) return false;
      logFirestoreError(err, 'write', currentPath);
      lastError = '雲端同步失敗，請稍後再試。';
      return false;
    }finally{
      syncing = false;
      renderUI();
      if(queuedSync && currentUser && currentUser.uid === uid && gateUnlocked){
        const next = queuedSync;
        queuedSync = null;
        CloudSync.onCheckpoint(next.reason, next.snapshot, next.meta);
      }
    }
  }

  function unlockGameWithSave(saveJsonOrNull, readyMsg){
    const cloudKey = getCloudCacheKey();
    if(cloudKey){
      try{
        if(typeof saveJsonOrNull === 'string' && saveJsonOrNull){
          global.localStorage.setItem(cloudKey, saveJsonOrNull);
        } else {
          global.localStorage.removeItem(cloudKey);
        }
      }catch(_){}
    }
    importDecision = null;
    gateUnlocked = true;
    statusMsg = readyMsg || '✅ 雲端已連線';
    lastError = '';
    renderUI();
    if(typeof onCloudReadyCb === 'function'){
      try{ onCloudReadyCb(); }catch(_){}
    }
  }

  async function resolveImportChoice(shouldImport){
    if(!importDecision || !currentUser || syncing) return;
    const uid = currentUser.uid;
    const { localSummary, cloudSummary, cloudRawJson } = importDecision;
    if(shouldImport){
      const inDev = (typeof isDevModeCb === 'function' && isDevModeCb());
      if(inDev){
        // Test Mode must not write test progress to cloud
        unlockGameWithSave(localSummary.cloudJson, '🧪 測試模式暫停雲端寫入');
        return;
      }
      const ok = await writeSaveToFirestore(localSummary, 'local_migration');
      if(!currentUser || currentUser.uid !== uid) return;
      if(!ok) return; // Stay on import screen with error message so user can retry or choose No
      unlockGameWithSave(localSummary.cloudJson, `✅ 已匯入單人進度（${localSummary.masteredCount} 題）`);
    } else {
      const hasCloud = !!(cloudSummary && cloudSummary.hasProgress && cloudRawJson);
      unlockGameWithSave(
        hasCloud ? cloudRawJson : null,
        hasCloud ? `✅ 已載入雲端進度（${cloudSummary.masteredCount} 題）` : '✅ 雲端全新冒險開始'
      );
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
      const cloudDoc = cloudSaveExists ? (snap.data() || {}) : null;
      const cloudRawJson = (cloudDoc && typeof cloudDoc.saveJson === 'string') ? cloudDoc.saveJson : null;
      let cloudSummary = null;
      if(cloudRawJson){
        try{ cloudSummary = summarizeStateObj(JSON.parse(cloudRawJson)); }catch(_){}
      }

      // Compare Single-Player (local) progress vs Cloud progress (read-only on SAVE_KEY)
      const localSummary = readSinglePlayerSummary();

      if(isLocalAheadOfCloud(localSummary, cloudSummary)){
        // Single-Player is ahead of Cloud: ask player before importing!
        importDecision = { localSummary, cloudSummary, cloudRawJson };
        gateView = 'import';
        lastError = '';
        renderUI();
        return;
      }

      // Cloud is ahead or equal (or neither has progress): enter game directly without asking
      const hasCloud = !!(cloudSummary && cloudSummary.hasProgress && cloudRawJson);
      unlockGameWithSave(
        hasCloud ? cloudRawJson : null,
        hasCloud ? `✅ 已載入雲端進度（${cloudSummary.masteredCount} 題）` : '✅ 雲端已連線（過關將自動同步）'
      );
    }catch(err){
      if(!currentUser || currentUser.uid !== uid) return;
      logFirestoreError(err, 'get', path);
      cloudSaveExists = null;
      gateView = 'error';
      lastError = '雲端資料讀取失敗，請檢查網路後重試。';
      renderUI();
    }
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
      renderUI();
      return Promise.resolve();
    }
    signingIn = true;
    renderUI();
    const provider = new sdk.authMod.GoogleAuthProvider();
    return sdk.authMod.signInWithPopup(sdk.auth, provider).catch(err => {
      const code = err && err.code ? String(err.code) : '';
      if(['auth/popup-blocked', 'auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/unauthorized-domain'].includes(code) || (global.self !== global.top)){
        popupFallbackUrl = global.location ? global.location.href : '';
        lastError = code === 'auth/unauthorized-domain'
          ? '此網域尚未完成授權（可能需等待約 60 秒後重新整理）。'
          : '登入視窗被瀏覽器阻擋或關閉，請允許彈出視窗或點「在瀏覽器開啟」。';
      } else {
        lastError = 'Google 登入失敗，請稍後再試。';
      }
    }).finally(() => {
      signingIn = false;
      renderUI();
    });
  }

  function switchToLocalSave(){
    writeCloudHint(false);
    activeMode = 'single';
    currentUser = null;
    gateUnlocked = true;
    cloudSaveExists = null;
    importDecision = null;
    queuedSync = null;
    statusMsg = '';
    lastError = '';
    renderUI();
    if(typeof onCloudReadyCb === 'function'){
      try{ onCloudReadyCb(); }catch(_){}
    }
  }

  function handleAuthStateChange(user){
    const prevMode = activeMode;
    const wasUnlocked = gateUnlocked;
    currentUser = user || null;
    cloudSaveExists = null;
    importDecision = null;
    queuedSync = null;
    writeCloudHint(!!currentUser);

    if(lobbyMode){
      lastError = '';
      renderUI();
      return;
    }

    if(currentUser){
      // Lock into Cloud Mode BEFORE onSignedOutCb() so getStorageKey() returns null and
      // engine updateUI()->save() never overwrites local SAVE_KEY before reconcileOnSignIn().
      activeMode = 'online';
      gateUnlocked = false;
      gateView = 'loading';
      lastError = '';
      if(wasUnlocked && typeof onSignedOutCb === 'function'){
        try{ onSignedOutCb(); }catch(_){}
      }
      renderUI();
      reconcileOnSignIn();
    } else {
      statusMsg = '';
      if(explicitMode === 'auto'){
        const needBootLocal = prevMode === 'online';
        activeMode = 'single';
        gateUnlocked = true;
        renderUI();
        if(needBootLocal && typeof onCloudReadyCb === 'function'){
          try{ onCloudReadyCb(); }catch(_){}
        }
      } else {
        gateUnlocked = false;
        gateView = 'login';
        if(wasUnlocked && typeof onSignedOutCb === 'function'){
          try{ onSignedOutCb(); }catch(_){}
        }
        renderUI();
      }
    }
  }

  async function signOutGoogle(){
    if(!sdk) return;
    try{
      await sdk.authMod.signOut(sdk.auth);
      // onAuthStateChanged is the single source of truth for post-sign-out transitions;
      // only run manual cleanup if no listener is attached.
      if(!authUnsub){
        handleAuthStateChange(null);
      }
    }catch(_){
      lastError = '登出失敗，請重新整理頁面。';
      renderUI();
    }
  }

  function startSession(){
    sdkFailed = false;
    lastError = '';
    if(!lobbyMode){
      if(activeMode === 'online'){
        gateUnlocked = false;
        gateView = (explicitMode === 'auto' && readCloudHint()) ? 'loading' : 'login';
      } else {
        gateUnlocked = true;
      }
    }
    renderUI();
    if(global.self !== global.top && global.location){
      popupFallbackUrl = global.location.href;
      renderUI();
    }
    ensureFirebaseSdk().then(s => {
      sdkFailed = false;
      renderUI();
      if(authUnsub){
        try{ authUnsub(); }catch(_){}
        authUnsub = null;
      }
      authUnsub = s.authMod.onAuthStateChanged(s.auth, handleAuthStateChange);
    }).catch(() => {
      sdkFailed = true;
      if(!lobbyMode && activeMode === 'online'){
        gateView = 'login';
      }
      lastError = '無法載入雲端服務，請稍後重試或改用本機存檔遊玩。';
      renderUI();
    });
  }

  const CloudSync = {
    init(opts){
      lobbyMode = false;
      lobbyCb = null;
      if(opts && opts.gameId) activeGameId = String(opts.gameId);
      if(opts && opts.saveKey) activeSaveKey = String(opts.saveKey);
      if(opts && typeof opts.onCloudReady === 'function') onCloudReadyCb = opts.onCloudReady;
      if(opts && typeof opts.onSignedOut === 'function') onSignedOutCb = opts.onSignedOut;
      if(opts && typeof opts.isDevMode === 'function') isDevModeCb = opts.isDevMode;
      explicitMode = readExplicitMode();
      activeMode = readInitialMode(explicitMode);
      gateUnlocked = activeMode !== 'online';
      if(explicitMode !== 'single'){
        startSession();
      }
      return { gameId: activeGameId, saveKey: activeSaveKey, mode: activeMode, explicitMode, enabled: explicitMode !== 'single' };
    },

    /** Lobby-only auth initializer for the root adventure world map entrance. */
    initLobby(onStateChange){
      lobbyMode = true;
      lobbyCb = typeof onStateChange === 'function' ? onStateChange : null;
      startSession();
    },

    getMode(){
      return activeMode;
    },

    isCloudMode(){
      return activeMode === 'online';
    },

    /** Returns SAVE_KEY in Single-Player, `${SAVE_KEY}_cloud_${uid}` when Cloud Mode is unlocked, or null while locked. */
    getStorageKey(baseSaveKey){
      const base = baseSaveKey || activeSaveKey;
      if(activeMode !== 'online') return base;
      if(!gateUnlocked || !currentUser || !currentUser.uid) return null;
      return getCloudCacheKey(base);
    },

    isOnline(){
      return activeMode === 'online' && gateUnlocked && !!currentUser;
    },

    getUser(){
      return currentUser ? { uid: currentUser.uid, displayName: safeCloudDisplayName(currentUser.displayName, '小勇者', 40) } : null;
    },

    signIn(){
      if(!lobbyMode && explicitMode === 'single') return Promise.resolve();
      return signInWithGoogle();
    },

    signOut(){
      return signOutGoogle();
    },

    retrySdk(){
      startSession();
    },

    /** Coarse checkpoint sync: writes only on room_clear / floor_clear / drill_complete / mock_complete. */
    onCheckpoint(reason, stateSnapshot, meta){
      if(activeMode !== 'online' || !gateUnlocked || !currentUser || !sdk) return;
      if(!ALLOWED_CHECKPOINTS.has(reason)) return;
      if((meta && meta.devMode) || (typeof isDevModeCb === 'function' && isDevModeCb())){
        statusMsg = '🧪 測試模式暫停雲端同步';
        renderUI();
        return;
      }
      if(cloudSaveExists === null || importDecision) return;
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
    _summarizeStateObj: summarizeStateObj,
    _isLocalAheadOfCloud: isLocalAheadOfCloud,
    _handleAuthStateChange: handleAuthStateChange,
    _trimUtf8: trimUtf8
  };

  global.CloudSync = CloudSync;
})(typeof window !== 'undefined' ? window : globalThis);
