'use strict';

function getUnitQs(u){
  const list = [];
  for(const [itemId, item] of Object.entries(u.items)){
    (item.qs || []).forEach((q, qi) => list.push({ id:`${itemId}#${qi}`, cat:item.cat||'v', label:item.label||itemId, icon:item.icon||'📘', q }));
  }
  return list;
}

function baseAtk(){ return (WPN_ATK[Math.min(8, Math.max(1, S.weaponLv))] || 100) + (S.atkBonus || 0); }
function baseDef(){ return ARM_DEF[Math.min(8, Math.max(1, S.armorLv))] || 0; }
function baseSpd(){ return (SHOE_SPD[Math.min(8, Math.max(1, S.shoeLv))] || 100) + (S.spdBonus || 0); }

function getArchetype(shape){
  if(FAST_SHAPES.has(shape)) return { tag:'⚡疾速', spdMult:1.28, hpMult:0.86, atkMult:0.92 };
  if(SLOW_SHAPES.has(shape)) return { tag:'💪強攻', spdMult:0.80, hpMult:1.18, atkMult:1.24 };
  return { tag:'', spdMult:1.0, hpMult:1.0, atkMult:1.0 };
}

function buildFloorRooms(fIdx){
  const cfg = FLOOR_CONFIGS[fIdx];
  const totalQs = getUnitQs(ALL_UNITS[fIdx]).length;
  const corridorCount = 10;
  const mobBaseHp = BALANCE.mobBaseHp.base + fIdx * BALANCE.mobBaseHp.perFloor + Math.round(fIdx * fIdx * BALANCE.mobBaseHp.quadCoeff);
  const mobBaseAtk = BALANCE.MOB_BASE_ATK[fIdx] || BALANCE.MOB_BASE_ATK[0];
  const bossBaseAtk = BALANCE.BOSS_BASE_ATK[fIdx] || BALANCE.BOSS_BASE_ATK[0];
  const mobBaseSpd = BALANCE.mobBaseSpd.base + fIdx * BALANCE.mobBaseSpd.perFloor;
  const bossBaseSpd = BALANCE.bossBaseSpd.base + fIdx * BALANCE.bossBaseSpd.perFloor;
  const rooms = [];
  for(let i=0; i<corridorCount; i++){
    if(i === 2 || i === 5 || i === 8) rooms.push({ kind:'supply', icon:'🎁', name:'補給寶箱房' });
    else {
      const m = cfg.mobs[i % cfg.mobs.length];
      const arch = getArchetype(m.shape);
      const hp = Math.round((mobBaseHp + (i % 2 === 1 ? BALANCE.mobBaseHp.oddRoomBonus : 0)) * arch.hpMult);
      const atk = Math.round(mobBaseAtk * arch.atkMult);
      const spd = Math.round(mobBaseSpd * arch.spdMult);
      const ambush = (i === 1 || i === 4 || i === 7);
      rooms.push({ kind:'enemy', mob:m, icon:m.icon, name:m.name, hp, atk, spd, archTag:arch.tag, ambush });
    }
  }
  const bArch = getArchetype(cfg.boss.shape);
  const bossAtk = Math.round(bossBaseAtk * (bArch.atkMult > 1 ? BALANCE.bossAtkArchCap : bArch.atkMult));
  const bossSpd = Math.round(bossBaseSpd * bArch.spdMult);
  rooms.push({ kind:'boss', mob:cfg.boss, icon:cfg.boss.icon, name:`${cfg.boss.name}（大頭目）`, hp:5, atk:bossAtk, spd:bossSpd, archTag:bArch.tag, ambush:true });
  return rooms;
}

function shuffle(a){ const r=a.slice(); for(let i=r.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [r[i],r[j]]=[r[j],r[i]]; } return r; }

/* ==================== Exam Upgrade Engine: UK/US, Dialog Speech, Cloze, Typein ==================== */
let dlgSeqToken = 0;

function stopDialogSpeech(){
  dlgSeqToken++;
  try{ if(window.speechSynthesis) window.speechSynthesis.cancel(); }catch(_){}
}

function speakDialog(lines, opts){
  const slow = !!(opts && opts.slow);
  stopDialogSpeech();
  if(muted || !window.speechSynthesis || !Array.isArray(lines) || !lines.length) return false;
  const tok = ++dlgSeqToken;
  try{ duckBgm(Math.max(4000, lines.length * 3600)); }catch(_){}
  const voices = (window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : []).filter(v => /^en/i.test(v.lang || ''));
  const vA = voices[0] || null;
  const vB = voices.find(v => v !== vA) || vA;
  let idx = 0;
  function nextLine(){
    if(tok !== dlgSeqToken || idx >= lines.length) return;
    const ln = lines[idx++];
    const u = new SpeechSynthesisUtterance(String(ln.text || ''));
    u.lang = 'en-US';
    u.rate = slow ? 0.7 : 0.9;
    u.pitch = ln.who === 'A' ? 1.25 : 0.8;
    if(ln.who === 'A' && vA) u.voice = vA;
    else if(ln.who !== 'A' && vB) u.voice = vB;
    u.onend = () => { if(tok === dlgSeqToken) setTimeout(nextLine, 460); };
    u.onerror = () => {};
    try{ window.speechSynthesis.speak(u); }catch(_){}
  }
  nextLine();
  return true;
}

function normalizeAnswer(s){
  let t = String(s || '').trim().toLowerCase();
  t = t.replace(/[\u2018\u2019\u2032]/g, "'").replace(/[\u201c\u201d]/g, '"');
  t = t.replace(/[\u3002\uff01\uff1f\uff0c.,!?]+$/g, '');
  t = t.replace(/\s+/g, ' ').trim();
  const contr = [
    [/\bisn't\b/g, 'is not'], [/\baren't\b/g, 'are not'], [/\bwasn't\b/g, 'was not'],
    [/\bweren't\b/g, 'were not'], [/\bdon't\b/g, 'do not'], [/\bdoesn't\b/g, 'does not'],
    [/\bdidn't\b/g, 'did not'], [/\bcan't\b/g, 'cannot'], [/\bcan not\b/g, 'cannot'],
    [/\bcouldn't\b/g, 'could not'], [/\bwon't\b/g, 'will not'], [/\bwouldn't\b/g, 'would not'],
    [/\bhaven't\b/g, 'have not'], [/\bhasn't\b/g, 'has not'], [/\bhadn't\b/g, 'had not'],
    [/\bit's\b/g, 'it is'], [/\bi'm\b/g, 'i am'], [/\bhe's\b/g, 'he is'],
    [/\bshe's\b/g, 'she is'], [/\bwe're\b/g, 'we are'], [/\bthey're\b/g, 'they are'],
    [/\byou're\b/g, 'you are'], [/\bthat's\b/g, 'that is'], [/\bwhat's\b/g, 'what is']
  ];
  contr.forEach(([re, rep]) => { t = t.replace(re, rep); });
  // Canonicalize UK -> US spelling/terms so both US & UK answers are accepted
  UK_US_ALL_PAIRS.forEach(p => {
    const ukEsc = p.uk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    t = t.replace(new RegExp('\\b' + ukEsc + '\\b', 'g'), p.us);
  });
  t = t.replace(/\bmoustache\b/g, 'mustache').replace(/\bsweet\b/g, 'candy');
  return t.replace(/\s+/g, ' ').trim();
}

function acceptTyped(given, q){
  const g = normalizeAnswer(given);
  if(!g) return false;
  const targets = [q.ans].concat(Array.isArray(q.accept) ? q.accept : []);
  return targets.some(a => normalizeAnswer(a) === g);
}

function ukUsHintHtml(q){
  const hay = (String(q.ans || '') + ' ' + String(q.sentence || '')).toLowerCase();
  const hits = UK_US_PAIRS.filter(p => {
    const u = p.us.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const k = p.uk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('\\b(' + u + '|' + k + ')\\b', 'i').test(hay);
  });
  if(!hits.length) return '';
  const p = hits[0];
  return `<div class="ukHintLine">🇬🇧 小提醒：美式 <b>${p.us}</b> ／ 英式 <b>${p.uk}</b>（${p.zh}），兩種意思一樣喔！</div>`;
}

function renderDialogTranscript(q){
  if(q.type !== 'dialog' || !Array.isArray(q.lines)) return '';
  const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const rows = q.lines.map(ln => {
    let txt = esc(ln.text);
    const trapSrc = q.trapText || q.trap;
    if(trapSrc){
      const tr = esc(trapSrc).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      txt = txt.replace(new RegExp('(' + tr + ')', 'ig'), '<s>$1</s>');
    }
    const ansSrc = q.ansText || q.ans;
    if(ansSrc){
      const an = esc(ansSrc).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      txt = txt.replace(new RegExp('(' + an + ')', 'ig'), '<mark>$1</mark>');
    }
    return `<div><b>${ln.who}:</b> ${txt}</div>`;
  }).join('');
  return `<div class="dlgScript"><b>📝 對話原文（刪除線＝改口陷阱，黃底＝正確答案）：</b>${rows}</div>`;
}

/* ==================== 3. 遊戲狀態、存檔防呆與計時器管理 ==================== */
let activeTimers = [];
function sched(fn, ms){
  const id = setTimeout(() => { activeTimers = activeTimers.filter(x => x !== id); fn(); }, ms);
  activeTimers.push(id);
  return id;
}
function clearAllTimers(){
  activeTimers.forEach(id => clearTimeout(id));
  activeTimers = [];
  clearInterval(timerInt);
  transitioning = false;
  enemyActing = false;
  enemyChargeFx = 0; enemyAtkFx = 0; stageShakeFx = 0;
  const esb = document.getElementById('enemySkillBanner');
  if(esb) esb.classList.remove('show','ult');
  const bib = document.getElementById('bossIntroBanner');
  if(bib) bib.classList.remove('show','scary','funny');
  const hsb = document.getElementById('heroShoutBanner');
  if(hsb) hsb.classList.remove('show');
  if(typeof btRaf !== 'undefined' && btRaf){ cancelAnimationFrame(btRaf); btRaf = 0; }
  corridorWalkFx = 0; enemyEnterFx = 0; bossIntroFx = 0;
  heroFallAngle = 0; heroFallTarget = 0; reviveHeartProg = -1; reviveBeamFx = 0; heroStandHop = 0; reviveSession = null;
  camZoom = 1; camTargetZoom = 1; hitStopTimer = 0; invertFlashFx = 0; glitchFx = 0; playerVfx = null; enemyVfx = null;
  const dw = document.getElementById('doorWrap');
  if(dw){ dw.classList.remove('closed','showPlaque'); }
  const df = document.getElementById('doorFlash');
  if(df){ df.classList.remove('on'); }
  ['nameOverlay','ambushOverlay','supplyOverlay','upgradeOverlay','bossTransOverlay','floorSelectOverlay','shopOverlay','storyOverlay','chapOverlay','quizOverlay','mashOverlay','endOverlay','listOverlay'].forEach(id => {
    const el = document.getElementById(id); if(el) el.classList.add('hidden');
  });
  if(typeof storyState !== 'undefined' && storyState){
    if(storyState.timer) clearInterval(storyState.timer);
    storyState = null;
  }
  stopDialogSpeech();
}

function defaultState(){
  return { playerName:'', floorIdx:0, maxFloorIdx:0, roomIdx:0, phase:'ready', hp:100, maxHp:100, hpLv:1, atkBonus:0, spdBonus:0, weaponLv:1, armorLv:1, shoeLv:1, shield:false, atkBuff:false, storySeen:[], openedChests:[], potions:2, coins:0, charge:50, done:{}, badges:[], wrongIds:[], attempts:[], qStats:{}, mockHistory:[], ambushPending:false, muted:false, enemyHp:0, enemyMaxHp:1 };
}
function acceptSpelling(given, ans){
  return normalizeAnswer(given) === normalizeAnswer(ans);
}
function diffSpellingHtml(given, ans){
  const g = String(given || '').trim().toLowerCase(), a = String(ans || '').trim().toLowerCase();
  let out = '';
  for(let i = 0; i < a.length; i++){
    const ch = a[i];
    out += (g[i] === ch) ? `<span>${ch}</span>` : `<span style="color:#fde047;text-decoration:underline;font-weight:900">${ch}</span>`;
  }
  return out;
}
function isoTaipei(ms){
  const d = new Date((ms || Date.now()) + 8 * 3600 * 1000);
  return d.toISOString().replace('Z', '+08:00');
}
function safeNowMs(){
  const sys = Date.now();
  const last = (S && S.attempts && S.attempts.length) ? Date.parse(S.attempts[S.attempts.length - 1].t) : 0;
  return (last && !isNaN(last) && sys < last) ? last : sys;
}
function recordAttempt(qid, ok, ms, qType, given, fIdx, cat, isMock){
  if(!Array.isArray(S.attempts)) S.attempts = [];
  if(!S.qStats || typeof S.qStats !== 'object') S.qStats = {};
  const nowMs = safeNowMs();
  S.attempts.push({ t:isoTaipei(nowMs), qid, ok:!!ok, ms:Math.round(ms || 0), type:qType, fIdx, cat:cat || 'v', mock:!!isMock });
  if(S.attempts.length > 2000) S.attempts.splice(0, S.attempts.length - 2000);
  const st = S.qStats[qid] || { ok:0, wrong:0, lastWrongAnswer:'' };
  if(ok) st.ok = (st.ok || 0) + 1;
  else { st.wrong = (st.wrong || 0) + 1; st.lastWrongAnswer = String(given || '').slice(0, 40); }
  S.qStats[qid] = st;
  save();
}
function heroName(){
  const n = (S && typeof S.playerName === 'string') ? S.playerName.trim() : '';
  if(n && window.NameFilter && typeof window.NameFilter.isInappropriate === 'function' && window.NameFilter.isInappropriate(n)){
    return '小勇者';
  }
  return n || '小勇者';
}
function subName(str){
  return String(str || '').replace(/亮亮/g, heroName());
}
function activeSaveKey(){
  return (window.CloudSync && typeof window.CloudSync.getStorageKey === 'function')
    ? window.CloudSync.getStorageKey(SAVE_KEY)
    : SAVE_KEY;
}
function loadState(){
  try{
    const k = activeSaveKey();
    if(!k) return defaultState();
    const d = JSON.parse(localStorage.getItem(k) || 'null');
    if(!d || typeof d !== 'object') return defaultState();
    const s = Object.assign(defaultState(), d);
    // Strict bounds validation to prevent white-screen on corrupted saves
    if(!Number.isInteger(s.floorIdx) || s.floorIdx < 0 || s.floorIdx >= ALL_UNITS.length) return defaultState();
    const rooms = buildFloorRooms(s.floorIdx);
    if(!Number.isInteger(s.roomIdx) || s.roomIdx < 0 || s.roomIdx >= rooms.length) s.roomIdx = 0;
    if(!['ready','battle','supply','cleared'].includes(s.phase)) s.phase = 'ready';
    const inferredHpLv = Math.max(1, Math.min(8, Math.round((((typeof s.maxHp === 'number' && !isNaN(s.maxHp)) ? s.maxHp : 100) - 100) / 20) + 1));
    s.hpLv = Number.isInteger(s.hpLv) ? Math.max(1, Math.min(8, s.hpLv)) : inferredHpLv;
    s.maxHp = HP_MAX[s.hpLv] || 100;
    s.atkBonus = (typeof s.atkBonus === 'number' && !isNaN(s.atkBonus)) ? Math.max(0, Math.round(s.atkBonus)) : 0;
    s.spdBonus = (typeof s.spdBonus === 'number' && !isNaN(s.spdBonus)) ? Math.max(0, Math.round(s.spdBonus)) : 0;
    s.hp = (typeof s.hp === 'number' && !isNaN(s.hp)) ? Math.max(1, Math.min(s.maxHp, s.hp)) : s.maxHp;
    s.weaponLv = Number.isInteger(s.weaponLv) ? Math.max(1, Math.min(8, s.weaponLv)) : 1;
    s.armorLv = Number.isInteger(s.armorLv) ? Math.max(1, Math.min(8, s.armorLv)) : 1;
    s.shoeLv = Number.isInteger(s.shoeLv) ? Math.max(1, Math.min(8, s.shoeLv)) : 1;
    s.shield = !!s.shield;
    delete s.lives; // Legacy saves: unlimited quiz-revive replaces finite lives
    if(!Array.isArray(s.storySeen)) s.storySeen = [];
    if(!Array.isArray(s.openedChests)) s.openedChests = [];
    s.atkBuff = !!s.atkBuff;
    s.potions = (typeof s.potions === 'number' && s.potions >= 0) ? Math.floor(s.potions) : 2;
    s.coins = (typeof s.coins === 'number' && s.coins >= 0) ? Math.floor(s.coins) : 0;
    s.charge = (typeof s.charge === 'number' && !isNaN(s.charge)) ? Math.max(0, Math.min(100, s.charge)) : 50;
    if(!s.done || typeof s.done !== 'object' || Array.isArray(s.done)) s.done = {};
    if(!Array.isArray(s.badges)) s.badges = [];
    if(!Array.isArray(s.wrongIds)) s.wrongIds = [];
    if(!Array.isArray(s.attempts)) s.attempts = [];
    if(!s.qStats || typeof s.qStats !== 'object' || Array.isArray(s.qStats)) s.qStats = {};
    if(!Array.isArray(s.mockHistory)) s.mockHistory = [];
    const badgeMax = s.badges.reduce((m, b) => Number.isInteger(b) ? Math.max(m, Math.min(ALL_UNITS.length - 1, b + 1)) : m, 0);
    const hasMaxFloor = Number.isInteger(d.maxFloorIdx);
    s.maxFloorIdx = hasMaxFloor
      ? Math.max(0, Math.min(ALL_UNITS.length - 1, d.maxFloorIdx))
      : Math.max(0, Math.min(ALL_UNITS.length - 1, s.floorIdx));
    s.maxFloorIdx = Math.max(s.maxFloorIdx, badgeMax);
    s.ambushPending = !!s.ambushPending;
    s.muted = !!s.muted;
    s.playerName = (typeof s.playerName === 'string') ? s.playerName.trim().slice(0, 12) : '';
    if(s.playerName && window.NameFilter && typeof window.NameFilter.isInappropriate === 'function' && window.NameFilter.isInappropriate(s.playerName)){
      s.playerName = '';
    }
    const curR = rooms[s.roomIdx];
    if(s.phase === 'battle' && (!s.enemyMaxHp || s.enemyMaxHp <= 0 || !s.enemyHp || s.enemyHp <= 0)){
      s.enemyMaxHp = curR.hp || 450; s.enemyHp = s.enemyMaxHp;
    }
    return s;
  }catch(_){ return defaultState(); }
}
let S = loadState();
muted = !!S.muted;
function save(){
  try{
    S.muted = muted;
    const k = activeSaveKey();
    if(k) localStorage.setItem(k, JSON.stringify(S));
  }catch(_){}
  try{ if(window.CloudSync && typeof window.CloudSync.onSave === 'function') window.CloudSync.onSave(S); }catch(_){}
}
function notifyCloudCheckpoint(reason){
  try{
    if(window.CloudSync && typeof window.CloudSync.onCheckpoint === 'function'){
      window.CloudSync.onCheckpoint(reason, S, { devMode: isDevMode() });
    }
  }catch(_){}
}

function curUnit(){ return ALL_UNITS[S.floorIdx]; }
function curCfg(){ return FLOOR_CONFIGS[S.floorIdx]; }
function curQs(){ return getUnitQs(curUnit()); }
function curDoneList(){ const k=String(curUnit().n); if(!S.done[k]) S.done[k]=[]; return S.done[k]; }
let ROOM_TYPES = buildFloorRooms(S.floorIdx);

let beamFx=0, beamUlt=false, enemyHitFx=0, heroHitFx=0, walkFx=0, chestOpenFx=0;
let heroEnterFx=0, enemyEnterFx=0, enemyEnterDur=0.85, enemyEnterStyle='rush', bossIntroFx=0, bossIntroStyle='', corridorWalkFx=0, transitioning=false;
let enemyChargeFx=0, enemyAtkFx=0, enemyAtkUlt=false, enemyAtkCol='#f87171', enemyActing=false, stageShakeFx=0;
let heroFallAngle=0, heroFallTarget=0, reviveHeartProg=-1, reviveBeamFx=0, heroStandHop=0;
// Cinema 2D Max-Limit VFX State (Camera Zoom, Hit-Stop, Manga Flash, Glitch, Multi-Style Attacks)
let camZoom=1, camTargetZoom=1, camFxX=0.5, camFxY=0.5, hitStopTimer=0, invertFlashFx=0, glitchFx=0;
let playerVfx=null, enemyVfx=null, ultCycleIdx=0;

const MOB_ENTER_STYLE = {
  ironGuard:'drop', terracotta:'drop', dinoSkull:'drop', pillBot:'drop', swatBot:'drop',
  theaterGhost:'fade', hauntedMirror:'fade', conductor:'fade', violinWisp:'fade', balloonFace:'fade', hourglass:'fade',
  shadowBall:'bounce', drumImp:'bounce', flyPage:'bounce', nebulaSlime:'bounce',
  ufoBug:'warp', voltReaper:'warp', trafficEye:'warp',
  marionette:'swing', gearSpider:'swing', glovePuppet:'swing',
  cop:'rush', riotCop:'rush'
};
const BOSS_INTROS = {
  '幻影國王':       { style:'kingDrop',      cls:'funny', tag:'😂 搞笑登場', line:'「等、等一下！本王的皇冠才不是舊衣服做的！」' },
  '超級警長機甲':   { style:'sirenDrop',     cls:'',      tag:'😎 帥氣登場', line:'「紅藍警報啟動！未經許可禁止下樓！」' },
  '時間守門巨像':   { style:'timeVortex',    cls:'scary', tag:'😱 恐怖登場', line:'「滴答…滴答…你的時間歸我了…」' },
  '暗黑冠軍巨人':   { style:'dunkSlam',      cls:'funny', tag:'🏀 霸氣灌籃', line:'「一百連勝！看我的暗黑大灌籃！」' },
  '午夜指揮家':     { style:'spotlightFlash',cls:'scary', tag:'👻 詭異登場', line:'「今晚的最後一曲——永遠跳不停！」' },
  '失控霓虹列車長': { style:'neonRush',      cls:'',      tag:'⚡ 帥氣急煞', line:'「下一站：終點站！全員不准下車！」' },
  '星際重力魔像':   { style:'gravityWarp',   cls:'scary', tag:'🌌 壓迫降臨', line:'「感受黑洞的重量吧……」' },
  '古代法老守衛':   { style:'sandRise',      cls:'scary', tag:'😱 恐怖甦醒', line:'「打擾法老沉睡者……必受考驗！」' },
  '鋼鐵工匠巨獸':   { style:'hammerBonk',    cls:'funny', tag:'😂 搞笑登場', line:'「哈哈！差點砸到自己腳！來比劃吧！」' },
  '情緒迷霧魔導':   { style:'mistEyes',      cls:'scary', tag:'😱 恐怖登場', line:'「嘻嘻…你在害怕明天的考試嗎…？」' },
  '瘋狂電梯終極主宰':{ style:'dragonDescent',cls:'scary', tag:'🔥 終極降臨', line:'「終於來到 1 樓了…接受 11 層的最終試煉吧！」' }
};
function sfxEnemyEnter(style, isBoss){
  if(isBoss){
    if(style==='kingDrop' || style==='hammerBonk'){ beep(320,0.12,'triangle',0.12,-140); setTimeout(()=>beep(520,0.12,'triangle',0.12,180),220); setTimeout(()=>beep(240,0.18,'square',0.11,-90),440); }
    else if(style==='sirenDrop' || style==='neonRush'){ beep(680,0.16,'sawtooth',0.1,160); setTimeout(()=>beep(500,0.16,'sawtooth',0.1,-120),170); setTimeout(()=>beep(140,0.32,'square',0.14,-80),520); }
    else if(style==='dragonDescent'){ beep(130,0.45,'sawtooth',0.14,-50); setTimeout(()=>beep(980,0.18,'sawtooth',0.11,-620),180); setTimeout(()=>beep(95,0.4,'square',0.15,-40),540); }
    else { beep(190,0.35,'sine',0.11,-70); setTimeout(()=>beep(280,0.3,'triangle',0.1,-110),260); }
    return;
  }
  if(style==='drop'){ setTimeout(()=>{ beep(120,0.2,'square',0.13,-60); stageShakeFx = 0.55; spawnBurst(cvW*0.58, cvH*0.60, '#cbd5e1', 14); }, 340); }
  else if(style==='fade'){ beep(480,0.32,'sine',0.08,-220); }
  else if(style==='bounce'){ beep(300,0.08,'triangle',0.1,120); setTimeout(()=>beep(380,0.08,'triangle',0.1,140),200); setTimeout(()=>beep(460,0.09,'triangle',0.1,120),400); }
  else if(style==='warp'){ beep(920,0.26,'sawtooth',0.1,-540); setTimeout(()=>spawnBurst(cvW*0.58, cvH*0.50, '#38bdf8', 16), 220); }
  else if(style==='swing'){ beep(640,0.18,'triangle',0.08,-280); }
  else { beep(240,0.18,'sawtooth',0.09,180); }
}
let heroAtb=100, enemyAtb=35, playerWaitingTurn=true, atbPauseTimer=0, lastFrameNow=0;
let floatDmg=null, particles=[];

function anyOverlayOpen(){
  return ['nameOverlay','quizOverlay','mashOverlay','supplyOverlay','upgradeOverlay','bossTransOverlay','ambushOverlay','floorSelectOverlay','shopOverlay','storyOverlay','chapOverlay','listOverlay','endOverlay'].some(id => {
    const el = document.getElementById(id);
    return el && !el.classList.contains('hidden');
  });
}
function curEnemySpd(){
  const cur = ROOM_TYPES[S.roomIdx];
  const base = (cur && cur.spd) ? cur.spd : 76;
  if(cur && cur.kind === 'boss'){
    // Long boss fights (many unmastered questions) make the boss act a bit slower so they stay fair
    const mult = Math.max(0.6, Math.min(1, 10 / Math.max(5, S.enemyMaxHp || 5)));
    return Math.round(base * mult);
  }
  return base;
}
let bossAtkCount = 0;
function healAmt(){ return Math.round(BALANCE.healAmt.base + S.maxHp * BALANCE.healAmt.maxHpPct); }
function calcEnemyDmg(raw){
  const dv = BALANCE.dmgVariance;
  return Math.max(Math.round(raw * dv.defFloorMult), Math.round(raw * dv.defDivisor / (dv.defDivisor + baseDef())));
}
function calcEnemyDmgRange(rawBase, isBossUlt){
  const dv = BALANCE.dmgVariance;
  const base = rawBase * (isBossUlt ? dv.bossUltMult : 1);
  const minRaw = Math.max(1, Math.round(base * (1 - dv.spread)));
  const maxRaw = Math.max(1, Math.round(base * (1 + dv.spread)));
  return { min: Math.max(1, calcEnemyDmg(minRaw)), max: Math.max(1, calcEnemyDmg(maxRaw)) };
}
function rollEnemyDamage(rawBase, isBossUlt){
  const dv = BALANCE.dmgVariance;
  const u = (Math.random() + Math.random()) / 2; // Bell-curve (middle-weighted) in [0, 1]
  const mult = 1 + (u * 2 - 1) * dv.spread; // ±spread variance (configured in config.js)
  const rolledRaw = Math.max(1, Math.round(rawBase * (isBossUlt ? dv.bossUltMult : 1) * mult));
  const actual = Math.max(1, calcEnemyDmg(rolledRaw));
  const blocked = Math.max(0, rolledRaw - actual);
  const tier = u >= dv.critThreshold ? 'crit' : (u <= dv.glancingThreshold ? 'glancing' : 'normal');
  return { actual, blocked, rolledRaw, tier };
}
function bossUltNext(){
  const cur = ROOM_TYPES[S.roomIdx];
  return !!(cur && cur.kind === 'boss' && bossAtkCount % 3 === 2);
}
function resetBattleAtb(h=72, e=38){
  heroAtb = h; enemyAtb = e;
  playerWaitingTurn = (h >= 100);
  atbPauseTimer = 0.25;
  syncAtbUI();
}
function syncAtbUI(){
  const panel = document.getElementById('atbPanel');
  if(!panel) return;
  const cur = ROOM_TYPES[S.roomIdx];
  const inBattle = cur && (cur.kind === 'enemy' || cur.kind === 'boss') && S.phase === 'battle';
  panel.classList.toggle('hidden', !inBattle);
  if(!inBattle) return;

  const hSpd = baseSpd(), eSpd = curEnemySpd();
  document.getElementById('atbHeroFill').style.width = Math.min(100, heroAtb).toFixed(1) + '%';
  document.getElementById('atbEnemyFill').style.width = Math.min(100, enemyAtb).toFixed(1) + '%';
  document.getElementById('atbHeroSpd').textContent = `🧑${hSpd}`;
  document.getElementById('atbEnemySpd').textContent = `${cur.icon||'👻'}${eSpd}`;
  document.getElementById('atbHeroBar').classList.toggle('ready', heroAtb >= 100);
  document.getElementById('atbEnemyBar').classList.toggle('ready', enemyActing || enemyAtb >= 95);

  const nextEl = document.getElementById('atbNextTxt');
  if(enemyActing){
    nextEl.className = 'atbNext enemy';
    nextEl.textContent = '⚠敵攻';
  } else if(playerWaitingTurn){
    nextEl.className = 'atbNext hero';
    nextEl.textContent = '⚡你';
  } else {
    // Predict who reaches 100% first based on remaining distance / speed
    const hEta = (100 - heroAtb) / Math.max(1, hSpd);
    const eEta = (100 - enemyAtb) / Math.max(1, eSpd);
    if(hEta <= eEta){
      nextEl.className = 'atbNext hero';
      nextEl.textContent = '◀你先';
    } else {
      nextEl.className = 'atbNext enemy';
      nextEl.textContent = bossUltNext() ? '⚠必殺▶' : '怪先▶';
    }
  }
}

/* ==================== 4. 介面更新 ==================== */
function renderShaft(){
  const el = document.getElementById('shaft'); el.innerHTML = '';
  for(let i=0; i<11; i++){
    const d = document.createElement('div');
    const u = ALL_UNITS[i];
    const doneCnt = (S.done[String(u.n)] || []).length;
    const isDone = doneCnt >= getUnitQs(u).length;
    d.className = 'sf ' + (i===S.floorIdx ? 'cur' : isDone ? 'done' : '');
    d.textContent = (11 - i) + 'F';
    el.appendChild(d);
  }
}

function renderTrack(){
  const el = document.getElementById('trackNodes'); el.innerHTML = '';
  const total = ROOM_TYPES.length;
  let start = Math.max(0, Math.min(S.roomIdx - 2, total - 7));
  const idxs = [];
  for(let i=start; i<Math.min(start+6, total-1); i++) idxs.push(i);
  idxs.push(total - 1);

  idxs.forEach(i => {
    const r = ROOM_TYPES[i];
    const d = document.createElement('div');
    const isDone = i < S.roomIdx || (i === S.roomIdx && S.phase === 'cleared');
    const isCur = i === S.roomIdx;
    d.className = 'node' + (isDone ? ' done' : '') + (isCur ? ' cur' : '') + (r.kind==='boss' ? ' boss' : '');
    d.textContent = isDone ? '✓' : (isCur ? '🧑' : r.icon);
    el.appendChild(d);
  });
  const cfg = curCfg(), cur = ROOM_TYPES[S.roomIdx], qs = curQs();
  document.getElementById('roomTitle').textContent = `🚪 ${cfg.floor}F ${cfg.theme} · ${S.roomIdx+1}/${total} 房`;
  document.getElementById('masteryTxt').textContent = `U${curUnit().n} · ${curDoneList().length}/${qs.length}`;
}

function updateUI(){
  const cfg = curCfg(), u = curUnit();
  document.getElementById('hudFloorNum').textContent = cfg.floor + 'F';
  document.getElementById('hudUnitNum').textContent = 'UNIT ' + u.n + ' ▾';
  document.getElementById('topHpFill').style.width = Math.max(0,(S.hp/S.maxHp)*100) + '%';
  document.getElementById('topHpTxt').textContent = `${Math.max(0, Math.round(S.hp))}/${S.maxHp}`;
  document.getElementById('gearWpn').textContent = `🔦${baseAtk()}`;
  document.getElementById('gearArm').textContent = `🛡️${baseDef()}`;
  document.getElementById('gearSpd').textContent = `👟${baseSpd()}`;
  document.getElementById('gearShield').classList.toggle('hidden', !S.shield);
  const gc = document.getElementById('gearCoin');
  const shopOpen = canOpenShop();
  gc.textContent = shopOpen ? `💰${S.coins}🛒` : `💰${S.coins}`;
  gc.classList.toggle('coinBtn', shopOpen);
  gc.title = shopOpen ? '點擊開啟補給商店' : '戰鬥中無法開啟商店';

  const chBar = document.getElementById('chargeBar');
  document.getElementById('chargeFill').style.width = Math.min(100, S.charge) + '%';
  document.getElementById('chargePct').textContent = S.charge >= 100 ? 'MAX!' : S.charge + '%';
  chBar.classList.toggle('max', S.charge >= 100);

  const cur = ROOM_TYPES[S.roomIdx];
  const eh = document.getElementById('enemyHud');
  if((cur.kind==='enemy'||cur.kind==='boss') && S.phase==='battle'){
    eh.classList.remove('hidden');
    const tag = cur.archTag ? ` ${cur.archTag}` : '';
    const bp = bossPhase();
    const weakTag = bp === 3 ? ' 💦三階・瀕危' : bp === 2 ? ' 💢二階・破損' : '';
    document.getElementById('enemyName').textContent = cur.kind==='boss'
      ? `${cur.icon} ${cur.name}${tag}${weakTag}（剩 ${S.enemyHp} 題 · 攻${cur.atk} · 敏${curEnemySpd()}）`
      : `${cur.icon} ${cur.name}${tag} · HP ${S.enemyHp}/${S.enemyMaxHp} · 攻${cur.atk} · 敏${curEnemySpd()}`;
    document.getElementById('enemyHpFill').style.width = Math.max(0,(S.enemyHp/S.enemyMaxHp)*100) + '%';
  } else eh.classList.add('hidden');

  renderShaft();
  renderTrack();
  renderDeck();
  syncAtbUI();
  syncBgm();
  if(enemyActing || (S.phase === 'battle' && !playerWaitingTurn)){
    Array.from(document.querySelectorAll('#deckBtns button')).forEach(b => b.disabled = true);
  }
  save();
}

function setStageMsg(txt){ document.getElementById('stageMsgTxt').textContent = txt; }

function renderDeck(){
  const deck = document.getElementById('deckBtns'); deck.innerHTML = '';
  const cur = ROOM_TYPES[S.roomIdx], cfg = curCfg();

  if(S.phase === 'ready' || S.phase === 'cleared'){
    const btn = document.createElement('button');
    btn.className = 'arcBtn walk';
    const nextIdx = S.phase === 'cleared' ? S.roomIdx + 1 : S.roomIdx;
    if(nextIdx >= ROOM_TYPES.length){
      if(S.floorIdx < 10){
        const nextF = FLOOR_CONFIGS[S.floorIdx + 1];
        btn.innerHTML = `<span class="big">🛗 搭乘電梯下降至 ${nextF.floor}F（Unit ${S.floorIdx+2}）</span><span class="sub">本層 Unit ${curUnit().n} 已 100% 破關！</span>`;
        btn.onclick = () => descendToNextFloor();
      } else {
        btn.innerHTML = `<span class="big">🚪 衝出 1F EXIT！查看全破榮譽</span><span class="sub">全部 11 課 ${ALL_UNITS.reduce((s,u)=>s+getUnitQs(u).length,0)} 題 100% 通關！</span>`;
        btn.onclick = () => showGrandVictory();
      }
    } else {
      const nr = ROOM_TYPES[nextIdx];
      btn.innerHTML = `<span class="big">🚶 前進下一房：${nr.icon} ${nr.name}</span><span class="sub">${cfg.floor}F ${cfg.theme}（第 ${nextIdx+1}/${ROOM_TYPES.length} 房）</span>`;
      btn.onclick = () => enterRoom(nextIdx);
    }
    deck.appendChild(btn);
    const sBtn = document.createElement('button');
    sBtn.className = 'arcBtn shopBtn';
    sBtn.innerHTML = `<span class="big" style="font-size:14.5px">🛒 金幣商店（💰 ${S.coins}）</span><span class="sub">買一次護盾 / 急救包 / 滿氣電池 / 強擊晶片</span>`;
    sBtn.onclick = () => openShop();
    deck.appendChild(sBtn);
  } else if(cur.kind === 'supply'){
    const btn = document.createElement('button');
    btn.className = 'arcBtn chest';
    const cKey = `${S.floorIdx}:${S.roomIdx}`;
    const alreadyOpened = (S.openedChests || []).includes(cKey);
    btn.innerHTML = alreadyOpened
      ? `<span class="big">💰 答對 1 題領取寶箱金幣！</span><span class="sub">此寶箱已領過強化，本次開啟改贈 💰 +80 金幣</span>`
      : `<span class="big">🎁 答對 1 題開啟補給寶箱！</span><span class="sub">自由選擇：升級武器 / 升級防具 / 升級鞋子 / 增加血量</span>`;
    btn.onclick = () => openQuiz(false, 'supply');
    deck.appendChild(btn);
  } else {
    const b1 = document.createElement('button');
    b1.className = 'arcBtn atk';
    b1.innerHTML = `<span class="big">⚡ 普通攻擊</span><span class="sub">傷害 ${baseAtk()} · ⚡大招能量 +${S.weaponLv>=3?60:50}%</span>`;
    b1.onclick = () => openQuiz(false, 'battle');

    const b2 = document.createElement('button');
    const ready = S.charge >= 100;
    b2.className = 'arcBtn ult' + (ready ? ' ready' : '');
    b2.disabled = !ready;
    b2.innerHTML = `<span class="big">🔥 搓大招</span><span class="sub">${ready ? `⏱️ 爆發 ${Math.round(baseAtk()*2.4)}+ 傷害！` : '集滿 100% 能量解鎖'}</span>`;
    b2.onclick = () => openQuiz(true, 'battle');
    deck.append(b1, b2);

    // Bottom row: full-width Quiz Heal (+50) button
    const bh = document.createElement('button');
    bh.className = 'arcBtn heal';
    bh.disabled = S.hp >= S.maxHp;
    bh.innerHTML = `<span class="big" style="font-size:15px">💚 答題補血 +${healAmt()} HP</span><span class="sub">${S.hp >= S.maxHp ? '體力已滿' : `補血 ${healAmt()} · ⚡大招能量 +25%`}</span>`;
    bh.onclick = () => openQuiz(false, 'heal');
    deck.append(bh);
  }
}

/* High-Contrast Double-Door Room Transition */
function enterRoom(idx){
  if(transitioning) return;
  transitioning = true;
  ensureAudio(); sfxDoorSlide(false);
  const r = ROOM_TYPES[idx], cfg = curCfg();
  const dw = document.getElementById('doorWrap'), dp = document.getElementById('doorPlaque');
  document.getElementById('dpIcon').textContent = r.icon;
  document.getElementById('dpSub').textContent = r.kind==='boss' ? '⚠️ BOSS 偷襲警戒 ⚠️' : (r.ambush ? '⚡ 小心！怪物偷襲房！' : `${cfg.floor}F · 第 ${idx+1} / ${ROOM_TYPES.length} 房`);
  document.getElementById('dpName').textContent = r.name;
  dp.className = 'doorPlaque' + (r.kind==='boss'||r.ambush ? ' boss' : r.kind==='supply' ? ' supply' : '');

  const esbHide = document.getElementById('enemySkillBanner');
  if(esbHide) esbHide.classList.remove('show','ult');
  const bibHide = document.getElementById('bossIntroBanner');
  if(bibHide) bibHide.classList.remove('show','scary','funny');
  floatDmg = null; enemyChargeFx = 0; enemyAtkFx = 0; enemyActing = false; bossIntroFx = 0;
  Array.from(document.querySelectorAll('#deckBtns button')).forEach(b => b.disabled = true);
  dw.classList.add('closed');

  sched(() => {
    dw.classList.add('showPlaque');
    if(r.kind==='boss' || r.ambush) sfxBossWarn(); else sfxStep();
    S.roomIdx = idx; chestOpenFx = 0; bossAtkCount = 0; bossPhaseSeen = 1;
    S.ambushPending = !!((r.kind==='enemy' || r.kind==='boss') && r.ambush);
    if(r.kind === 'supply'){
      S.phase = 'supply';
      const already = (S.openedChests || []).includes(`${S.floorIdx}:${idx}`);
      setStageMsg(already
        ? '🎁 這個寶箱之前已經領過強化，答對 1 題可再領 💰 +80 金幣！'
        : '🎁 發現安全補給房！答對 1 題英文即可自選寶箱強化！');
    } else if(r.kind === 'boss'){
      S.phase = 'battle';
      const doneSet = new Set(curDoneList());
      const rem = curQs().filter(x => !doneSet.has(x.id)).length;
      S.enemyMaxHp = Math.max(5, rem); S.enemyHp = S.enemyMaxHp;
      resetBattleAtb(72, 42);
      setStageMsg(`👑 ${cfg.floor}F 大頭目「${cfg.boss.name}」發動先手偷襲！`);
    } else {
      S.phase = 'battle';
      S.enemyMaxHp = r.hp; S.enemyHp = r.hp;
      resetBattleAtb(72, 36);
      setStageMsg(r.ambush ? `⚡ 不妙！${r.name} 躲在門後偷襲先攻！` : `${r.icon} 遭遇 ${r.name}（敏${r.spd}）！等待行動條滿即可攻擊！`);
    }
    updateUI();
    Array.from(document.querySelectorAll('#deckBtns button')).forEach(b => b.disabled = true);
  }, 300);

  const isBossRoom = (r.kind === 'boss');
  const isMobRoom = (r.kind === 'enemy');
  const bIntro = isBossRoom ? (BOSS_INTROS[(r.mob && r.mob.name) || ''] || { style:'dragonDescent', cls:'scary', tag:'🔥 BOSS 登場', line:'「準備好接受挑戰了嗎！」' }) : null;

  if(isBossRoom){
    sched(() => {
      dw.classList.remove('showPlaque'); dw.classList.remove('closed');
      const df = document.getElementById('doorFlash'); df.classList.add('on');
      sched(() => df.classList.remove('on'), 180);
      sfxDoorSlide(true); heroEnterFx = 1.0;
      playBossTransformCutscene(r, () => {
        transitioning = false;
        enemyActing = false;
        enemyChargeFx = 0; enemyAtkFx = 0; stageShakeFx = 0; bossIntroFx = 0; enemyEnterFx = 0;
        const esb = document.getElementById('enemySkillBanner');
        if(esb) esb.classList.remove('show','ult');
        const bib = document.getElementById('bossIntroBanner');
        if(bib) bib.classList.remove('show','scary','funny');
        if(S.ambushPending) showAmbushAlert(r);
        else updateUI();
      });
    }, 1050);
    return;
  }

  sched(() => {
    dw.classList.remove('showPlaque'); dw.classList.remove('closed');
    const df = document.getElementById('doorFlash'); df.classList.add('on');
    sched(() => df.classList.remove('on'), 180);
    sfxDoorSlide(true); heroEnterFx = 1.0; walkFx = 1.0;
    if(isMobRoom){
      enemyEnterStyle = MOB_ENTER_STYLE[(r.mob && r.mob.shape) || ''] || 'rush';
      bossIntroStyle = '';
      enemyEnterDur = 0.88;
      enemyEnterFx = 1.0;
      sfxEnemyEnter(enemyEnterStyle, false);
    } else {
      enemyEnterStyle = 'rush'; bossIntroStyle = ''; enemyEnterDur = 0.5; enemyEnterFx = 1.0;
    }
  }, 1050);

  const finishMs = isMobRoom ? 1850 : 1420;
  sched(() => {
    transitioning = false;
    enemyActing = false;
    enemyChargeFx = 0; enemyAtkFx = 0; stageShakeFx = 0; bossIntroFx = 0; enemyEnterFx = 0;
    const esb = document.getElementById('enemySkillBanner');
    if(esb) esb.classList.remove('show','ult');
    const bib = document.getElementById('bossIntroBanner');
    if(bib) bib.classList.remove('show','scary','funny');
    if(S.ambushPending){
      showAmbushAlert(r);
    } else {
      updateUI();
    }
  }, finishMs);
}

/* Elevator Descent Between Floors */
function descendToNextFloor(){
  if(transitioning || S.floorIdx >= 10) return;
  transitioning = true;
  ensureAudio(); sfxDoorSlide(false);
  const nextIdx = S.floorIdx + 1;
  const nextCfg = FLOOR_CONFIGS[nextIdx], nextUnit = ALL_UNITS[nextIdx];
  const dw = document.getElementById('doorWrap'), dp = document.getElementById('doorPlaque');
  document.getElementById('dpIcon').textContent = '🛗';
  document.getElementById('dpSub').textContent = `電梯下降中 ➔ ${nextCfg.floor}F · UNIT ${nextUnit.n}`;
  document.getElementById('dpName').textContent = `${nextCfg.theme}（${nextUnit.en}）`;
  dp.className = 'doorPlaque elev';

  const esbHide = document.getElementById('enemySkillBanner');
  if(esbHide) esbHide.classList.remove('show','ult');
  const bibHide = document.getElementById('bossIntroBanner');
  if(bibHide) bibHide.classList.remove('show','scary','funny');
  floatDmg = null; enemyChargeFx = 0; enemyAtkFx = 0; enemyActing = false; bossIntroFx = 0;
  Array.from(document.querySelectorAll('#deckBtns button')).forEach(b => b.disabled = true);
  dw.classList.add('closed');

  sched(() => {
    dw.classList.add('showPlaque'); sfxElevDown();
    S.floorIdx = nextIdx; S.maxFloorIdx = Math.max(S.maxFloorIdx || 0, nextIdx); S.roomIdx = 0; S.phase = 'ready'; S.ambushPending = false;
    S.hp = S.maxHp; // Full HP refresh on new floor
    ROOM_TYPES = buildFloorRooms(S.floorIdx);
    setStageMsg(`🎉 抵達 ${nextCfg.floor}F ${nextCfg.theme}（Unit ${nextUnit.n}）！點擊前進展開挑戰！`);
    updateUI();
    notifyCloudCheckpoint('floor_clear');
    Array.from(document.querySelectorAll('#deckBtns button')).forEach(b => b.disabled = true);
  }, 340);

  sched(() => {
    dw.classList.remove('showPlaque'); dw.classList.remove('closed');
    const df = document.getElementById('doorFlash'); df.classList.add('on');
    sched(() => df.classList.remove('on'), 220);
    sfxDoorSlide(true); heroEnterFx = 1.0;
  }, 1500);

  sched(() => { transitioning = false; updateUI(); maybeFloorStory(); }, 1820);
}

/* ==================== 5. 答題與搓大招系統 ==================== */
let timerInt = null;
let reviveSession = null;
function renderReviveBar(streak, target, wasReset){
  const rBox = document.getElementById('reviveBox');
  const rTxt = document.getElementById('reviveTxt');
  const rPips = document.getElementById('revivePips');
  if(!rBox || !rTxt || !rPips) return;
  rTxt.textContent = streak >= target
    ? `✨ 復活成功！${streak} / ${target}`
    : wasReset
    ? `💔 連勝歸零：0 / ${target}`
    : `💗 復活連勝：${streak} / ${target}`;
  rPips.innerHTML = Array.from({ length: target }, (_, i) =>
    `<i class="revivePip${i < streak ? ' on' : ''}">${i < streak ? '✓' : '○'}</i>`
  ).join('');
}
function isReadingQ(x){
  return !!(x.q.type === 'read' || x.q.type === 'cloze' || x.q.passage || x.cat === 'r');
}
function isQuickQ(x){
  if(isReadingQ(x)) return false;
  if(x.q.type === 'spot' || x.q.type === 'dialog' || x.q.type === 'cloze' || x.q.type === 'typein') return false;
  if((x.q.choices || []).some(c => String(c).length > 26)) return false;
  return true;
}
function pickQuestion(preferShort, excludeId){
  const qs = curQs(), ds = new Set(curDoneList());
  let pool = qs.filter(x => !ds.has(x.id));
  if(preferShort){
    const quickUndone = pool.filter(isQuickQ);
    const nonReadUndone = pool.filter(x => !isReadingQ(x));
    if(quickUndone.length > 0) pool = quickUndone;
    else if(nonReadUndone.length > 0) pool = nonReadUndone;
    else {
      const quickAll = qs.filter(isQuickQ);
      pool = quickAll.length > 0 ? quickAll : qs.filter(x => !isReadingQ(x));
    }
  }
  if(pool.length === 0) pool = qs.slice();
  if(excludeId && pool.length > 1){
    const filtered = pool.filter(x => x.id !== excludeId);
    if(filtered.length > 0) pool = filtered;
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

function openQuiz(isUlt, mode, wrongTarget){
  ensureAudio();
  const isWrongMode = (mode === 'wrong' && wrongTarget);
  const isMockMode = (mode === 'mock' && wrongTarget);
  const isDodge = (mode === 'dodge');
  const isRevive = (mode === 'revive');
  const fIdxForQ = (isWrongMode || isMockMode) ? wrongTarget.fIdx : S.floorIdx;
  const u = (isWrongMode || isMockMode) ? ALL_UNITS[fIdxForQ] : curUnit();
  const cfg = (isWrongMode || isMockMode) ? FLOOR_CONFIGS[fIdxForQ] : curCfg();
  const entry = (isWrongMode || isMockMode)
    ? wrongTarget.entry
    : pickQuestion(isUlt || isDodge, isRevive && reviveSession ? reviveSession.lastQid : null);
  if(isRevive && reviveSession) reviveSession.lastQid = entry.id;
  const q = entry.q;
  const wrongKey = `${fIdxForQ}:${entry.id}`;
  const qStartMs = performance.now();
  const ov = document.getElementById('quizOverlay'), modal = document.getElementById('quizModal');
  const tag = document.getElementById('quizTag'), title = document.getElementById('quizTitle');
  const tBox = document.getElementById('timerBox'), tFill = document.getElementById('timerFill'), tTxt = document.getElementById('timerTxt');
  const rBox = document.getElementById('reviveBox');
  const passage = document.getElementById('quizPassage'), prompt = document.getElementById('quizPrompt');
  const body = document.getElementById('quizBody'), fb = document.getElementById('quizFb'), nx = document.getElementById('quizNextBtn');

  modal.classList.toggle('ultMode', isUlt);
  modal.classList.toggle('reviveMode', isRevive);
  tag.className = 'tag' + (isUlt ? ' ult' : isRevive ? ' revive' : '');
  tag.textContent = isMockMode
    ? `📝 迷你模擬考 · 第 ${mockSession.idx + 1}/${mockSession.list.length} 題 · Unit ${u.n}`
    : isWrongMode
    ? `🔁 錯題電梯（${wrongSession.done + 1}/${wrongSession.target}）· ${cfg.floor}F Unit ${u.n}`
    : isRevive
    ? `💗 復活挑戰（${reviveSession ? reviveSession.streak : 0}/${reviveSession ? reviveSession.target : BALANCE.reviveTarget}）· ${cfg.floor}F Unit ${u.n}`
    : `${cfg.floor}F Unit ${u.n} · ${CAT_LABEL[entry.cat]||'綜合'}` + (isUlt ? ' · 🔥 搓大招限時' : isDodge ? ' · 💨 偷襲閃躲' : mode==='heal' ? ' · 💚 補血詠唱' : '');
  title.textContent = isMockMode ? '📝 迷你模擬考（答完公佈成績）' : isWrongMode ? '🔁 錯題電梯特訓！' : isRevive ? `💫 連對 ${reviveSession ? reviveSession.target : BALANCE.reviveTarget} 題英文，立即滿血復活！` : isDodge ? '💨 答對即可閃躲怪物偷襲！' : mode==='supply' ? '🎁 解開寶箱密碼' : mode==='heal' ? `💚 答對恢復 +${healAmt()} HP！` : (isUlt ? '🔥 限時內答對發動超級大招！' : '⚡ 答對發動閃光攻擊！');
  if(rBox){
    rBox.classList.toggle('hidden', !isRevive);
    if(isRevive && reviveSession) renderReviveBar(reviveSession.streak, reviveSession.target, false);
  }
  fb.classList.add('hidden'); nx.classList.add('hidden'); body.innerHTML = '';

  if(q.passage==='USE_STORY' && u.story){ passage.textContent=u.story; passage.classList.remove('hidden'); }
  else if(q.passage){ passage.textContent=q.passage; passage.classList.remove('hidden'); }
  else passage.classList.add('hidden');

  clearInterval(timerInt);
  let ultInTime = isUlt;
  if(isUlt){
    const limitSec = (q.type==='spell' || q.type==='order') ? 20 : 12;
    const t0 = performance.now();
    tBox.classList.remove('hidden'); tFill.style.width = '100%';
    tTxt.textContent = `🔥 大招倒數：${limitSec.toFixed(1)} 秒`;
    timerInt = setInterval(() => {
      const left = Math.max(0, limitSec - (performance.now()-t0)/1000);
      tFill.style.width = (left/limitSec*100) + '%';
      if(left <= 0){ ultInTime = false; tTxt.textContent = '⌛ 超時！答對將改為普通攻擊'; clearInterval(timerInt); }
      else tTxt.textContent = `🔥 大招倒數：${left.toFixed(1)} 秒`;
    }, 80);
  } else tBox.classList.add('hidden');

  function finish(ok, pickedText){
    clearInterval(timerInt);
    stopDialogSpeech();
    const elapsedMs = Math.max(200, Math.round(performance.now() - qStartMs));
    if(isMockMode){
      recordAttempt(wrongKey, ok, elapsedMs, q.type, pickedText, fIdxForQ, entry.cat, true);
      mockSession.results.push({ ok, fIdx:fIdxForQ, cat:entry.cat, qid:wrongKey, word:entry.label });
      mockSession.idx++;
      ov.classList.add('hidden');
      if(mockSession.idx < mockSession.list.length && (Date.now() - mockSession.startMs) < 10 * 60 * 1000){
        nextMockQuestion();
      } else {
        finishMockExam();
      }
      return;
    }

    recordAttempt(wrongKey, ok, elapsedMs, q.type, pickedText, fIdxForQ, entry.cat, false);
    fb.classList.remove('hidden'); nx.classList.remove('hidden');
    speakWord(q.sentence || q.ans);

    if(ok){
      if(isWrongMode){
        S.wrongIds = S.wrongIds.filter(k => k !== wrongKey);
        save();
        wrongSession.done++;
        wrongSession.ok++;
        fb.className = 'fb ok';
        fb.innerHTML = `✅ 錯題克服！<b>${q.ans}</b>${q.explain ? `<br><span style="color:#fde68a">💡 解析：</span>${q.explain}` : ''}${renderDialogTranscript(q)}${ukUsHintHtml(q)}<br><span style="color:#4ade80">（本輪進度 ${wrongSession.done}/${wrongSession.target} · 剩餘錯題 ${S.wrongIds.length} 題）</span>`;
        const more = wrongSession.done < wrongSession.target && wrongSession.queue.length > 0;
        nx.textContent = more ? `🔁 下一題（${wrongSession.done}/${wrongSession.target}）` : '🎉 查看本次錯題特訓結算';
        nx.onclick = () => { ov.classList.add('hidden'); if(more) nextWrongSessionQ(); else showWrongSummary(); };
        return;
      }
      const dl = curDoneList();
      if(!dl.includes(entry.id)) dl.push(entry.id);
      S.wrongIds = S.wrongIds.filter(k => k !== wrongKey);
      fb.className = 'fb ok';
      const extraInfo = renderDialogTranscript(q) + ukUsHintHtml(q);
      const expLine = (q.explain ? `<br><span style="color:#fde68a">💡 解析：</span>${q.explain}` : '') + extraInfo;
      if(isRevive && reviveSession){
        reviveSession.streak++;
        sfxChest();
        renderReviveBar(reviveSession.streak, reviveSession.target, false);
        const doneRevive = reviveSession.streak >= reviveSession.target;
        fb.innerHTML = `✅ 答對！<b>${q.ans}</b>${expLine}<br><span style="color:#4ade80">${doneRevive ? `✨ 連對 ${reviveSession.target} 題！復活能量全滿，準備 100% 滿血復活！` : `💗 復活連勝 ${reviveSession.streak}/${reviveSession.target}！再答對 ${reviveSession.target - reviveSession.streak} 題就能復活！`}</span>`;
        nx.textContent = doneRevive ? `✨ 連對 ${reviveSession.target} 題！立即滿血復活！` : `💗 復活連勝 ${reviveSession.streak}/${reviveSession.target} · 挑戰下一題`;
        nx.onclick = () => {
          ov.classList.add('hidden');
          if(doneRevive){
            const rs = reviveSession;
            reviveSession = null;
            playHeroReviveSequence(rs.isAmbush, rs.rawAtk, rs.mobName);
          } else {
            setStageMsg(`💗 復活連勝 ${reviveSession.streak}/${reviveSession.target}！再答對 ${reviveSession.target - reviveSession.streak} 題即可復活！`);
            openQuiz(false, 'revive');
          }
        };
      } else if(mode === 'supply'){
        fb.innerHTML = `✅ 答對！<b>${q.ans}</b>${expLine}`;
        nx.textContent = '🎁 打開補給寶箱！';
        nx.onclick = () => { ov.classList.add('hidden'); grantSupplyReward(); };
      } else if(isDodge){
        fb.innerHTML = `💨 閃躲成功！<b>${q.ans}</b>${expLine}<br><span style="color:#4ade80">成功避開偷襲，0 傷害並獲得 ⚡ 大招能量 +15%！</span>`;
        nx.textContent = '⚡ 帥氣閃躲，輪到我反擊！';
        nx.onclick = () => {
          ov.classList.add('hidden');
          S.ambushPending = false;
          S.charge = Math.min(100, S.charge + 15);
          sfxChest();
          spawnBurst(cvW*0.25, cvH*0.64, '#38bdf8', 22);
          floatDmg = { txt:'💨 MISS! 閃躲成功!', col:'#38bdf8', x:cvW*0.25, y:cvH*0.50, t0: performance.now() };
          const cur = ROOM_TYPES[S.roomIdx];
          resetBattleAtb(100, 20);
          setStageMsg(`💨 完美閃躲！${cur.name} 的偷襲完全沒打中！輪到你反擊！`);
          updateUI();
        };
      } else if(mode === 'heal'){
        fb.innerHTML = `✅ 答對！<b>${q.ans}</b>${expLine}`;
        nx.textContent = `💚 施放補血（+${healAmt()} HP）！`;
        nx.onclick = () => { ov.classList.add('hidden'); resolveQuizHeal(); };
      } else if(isUlt && ultInTime){
        fb.innerHTML = `🔥 限時內答對！<b>${q.ans}</b>${expLine}`;
        nx.textContent = '🔥 開始連點搓大招！';
        nx.onclick = () => { ov.classList.add('hidden'); startUltimateMash(); };
      } else {
        const note = (isUlt && !ultInTime) ? '<br><span style="color:#fde68a">（因超過倒數時間，改以普通攻擊命中！）</span>' : '';
        fb.innerHTML = `✅ 答對！<b>${q.ans}</b>${expLine}${note}`;
        nx.textContent = '⚡ 發射閃光攻擊！';
        nx.onclick = () => { ov.classList.add('hidden'); resolveAttack(false, 0); };
      }
    } else {
      if(!S.wrongIds.includes(wrongKey)) S.wrongIds.push(wrongKey);
      save();
      fb.className = 'fb bad';
      const isSingleWordMiss = (q.type === 'spell' || q.type === 'typein' || (q.type === 'dialog' && q.input)) && !String(q.ans).includes(' ') && pickedText;
      const ansShow = isSingleWordMiss ? diffSpellingHtml(pickedText, q.ans) : `<b>${q.ans}</b>`;
      fb.innerHTML = `❌ 答錯了！你答了「${pickedText||'（未作答）'}」<br>正確答案：${ansShow}<br>${q.explain||''}${renderDialogTranscript(q)}${ukUsHintHtml(q)}<br><span style="color:#fca5a5">（已加入 🔁 錯題電梯，隨時可集中複習！）</span>`;
      if(isWrongMode){
        wrongSession.done++;
        if((wrongSession.seenCnt[wrongKey] || 0) < 2){
          const pos = Math.min(wrongSession.queue.length, 2 + Math.floor(Math.random() * 3));
          wrongSession.queue.splice(pos, 0, wrongKey);
        }
        const more = wrongSession.done < wrongSession.target && wrongSession.queue.length > 0;
        nx.textContent = more ? `🔁 繼續下一題（${wrongSession.done}/${wrongSession.target}）` : '📋 查看本次錯題特訓結算';
        nx.onclick = () => { ov.classList.add('hidden'); if(more) nextWrongSessionQ(); else showWrongSummary(); };
        return;
      }
      if(isRevive && reviveSession){
        reviveSession.streak = 0;
        renderReviveBar(0, reviveSession.target, true);
        fb.innerHTML += `<br><span style="color:#fde68a">💔 復活連勝歸零（0/${reviveSession.target}）！不會被踢出本層，看懂解析再挑戰新題目！</span>`;
        nx.textContent = `🔄 重新挑戰復活題（0/${reviveSession.target}）`;
        nx.onclick = () => {
          ov.classList.add('hidden');
          setStageMsg(`💫 復活連勝歸零（0/${reviveSession.target}），深呼吸再挑戰下一題！`);
          openQuiz(false, 'revive');
        };
        return;
      }
      nx.textContent = mode==='supply' ? '🔄 再挑戰一次寶箱' : isDodge ? '🛡️ 閃躲失敗，承受偷襲' : '🛡️ 承受敵人反擊';
      nx.onclick = () => {
        ov.classList.add('hidden');
        if(mode==='supply'){ setStageMsg('🔐 寶箱還沒打開！再按一次答題開鎖吧！'); updateUI(); }
        else if(isDodge){ S.ambushPending = false; resolveEnemyHit(true); }
        else resolveEnemyCounter();
      };
    }
  }

  stopDialogSpeech();
  if(q.type === 'dialog'){
    prompt.innerHTML = q.prompt;
    const ctrl = document.createElement('div'); ctrl.className = 'dlgBtns';
    const bPlay = document.createElement('button'); bPlay.className = 'dlgBtn'; bPlay.textContent = '🔊 播放對話';
    const bRep = document.createElement('button'); bRep.className = 'dlgBtn'; bRep.textContent = '🔁 再聽一次';
    const bSlow = document.createElement('button'); bSlow.className = 'dlgBtn slow'; bSlow.textContent = '🐢 慢速播放';
    const triggerPlay = (slow) => {
      const okPlay = speakDialog(q.lines, { slow });
      if(!okPlay){ bPlay.textContent = '🔇 目前靜音，請先打開聲音'; }
    };
    bPlay.onclick = () => triggerPlay(false);
    bRep.onclick = () => triggerPlay(false);
    bSlow.onclick = () => triggerPlay(true);
    ctrl.append(bPlay, bRep, bSlow);
    body.appendChild(ctrl);
    setTimeout(() => { if(!ov.classList.contains('hidden')) triggerPlay(false); }, 180);

    if(q.input){
      const wrap = document.createElement('div'); wrap.className = 'typeWrap';
      const inp = document.createElement('input');
      inp.type = 'text'; inp.className = 'examInput';
      inp.placeholder = '請輸入英文答案';
      inp.setAttribute('autocomplete','off'); inp.setAttribute('autocorrect','off');
      inp.setAttribute('autocapitalize','none'); inp.setAttribute('spellcheck','false');
      inp.setAttribute('enterkeyhint','done'); inp.setAttribute('inputmode','text');
      const hint = document.createElement('div'); hint.className = 'typeHint';
      hint.textContent = q.maxWords ? `請輸入 1${q.maxWords > 1 ? '～' + q.maxWords : ''} 個英文單字` : '請輸入英文單字';
      const tools = document.createElement('div'); tools.className = 'toolRow';
      const sub = document.createElement('button'); sub.className = 'submit'; sub.textContent = '✅ 送出答案';
      const doSubmit = () => {
        const val = inp.value.trim();
        if(!val){ hint.textContent = '⚠️ 請先輸入答案喔！'; return; }
        const wc = val.split(/\s+/).filter(Boolean).length;
        if(q.maxWords && wc > q.maxWords && !acceptTyped(val, q)){ hint.textContent = `⚠️ 最多 ${q.maxWords} 個字喔，請修改後再送出！`; return; }
        inp.disabled = sub.disabled = true;
        finish(acceptTyped(val, q), val);
      };
      sub.onclick = doSubmit;
      inp.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); doSubmit(); } });
      tools.appendChild(sub); wrap.append(inp, hint, tools); body.appendChild(wrap);
    } else {
      const opts = shuffle(q.choices || []);
      const grid = document.createElement('div'); grid.className = 'choices';
      const hasLong = opts.some(s => String(s).length > 16);
      grid.style.gridTemplateColumns = hasLong ? '1fr' : '1fr 1fr';
      opts.forEach(o => {
        const b = document.createElement('button'); b.className = 'choice' + (hasLong ? ' long' : ''); b.textContent = o;
        b.onclick = () => {
          Array.from(grid.children).forEach(x => x.disabled = true);
          if(o === q.ans) b.classList.add('ok');
          else { b.classList.add('bad'); Array.from(grid.children).forEach(x => { if(x.textContent === q.ans) x.classList.add('ok'); }); }
          finish(o === q.ans, o);
        };
        grid.appendChild(b);
      });
      body.appendChild(grid);
    }
  } else if(q.type === 'cloze'){
    prompt.innerHTML = q.prompt;
    const blanks = q.blanks || [];
    const picked = blanks.map(() => null);
    const sub = document.createElement('button'); sub.className = 'submit'; sub.textContent = '✅ 送出'; sub.disabled = true;
    blanks.forEach((bl, bi) => {
      const box = document.createElement('div'); box.className = 'clozeBlank';
      const lbl = document.createElement('div'); lbl.className = 'clozeLbl'; lbl.textContent = `空格 (${bi + 1})`;
      const row = document.createElement('div'); row.className = 'clozeRow';
      shuffle(bl.choices || []).forEach(opt => {
        const b = document.createElement('button'); b.className = 'clozeOpt'; b.textContent = opt;
        b.onclick = () => {
          Array.from(row.children).forEach(x => x.classList.remove('sel'));
          b.classList.add('sel');
          picked[bi] = opt;
          sub.disabled = picked.some(v => v === null);
        };
        row.appendChild(b);
      });
      box.append(lbl, row); body.appendChild(box);
    });
    const tools = document.createElement('div'); tools.className = 'toolRow';
    sub.onclick = () => {
      if(picked.some(v => v === null)) return;
      sub.disabled = true;
      body.querySelectorAll('.clozeOpt').forEach(x => x.disabled = true);
      const allOk = blanks.every((bl, bi) => picked[bi] === bl.ans);
      finish(allOk, picked.join(' / '));
    };
    tools.appendChild(sub); body.appendChild(tools);
  } else if(q.type === 'typein'){
    prompt.innerHTML = q.prompt;
    const wrap = document.createElement('div'); wrap.className = 'typeWrap';
    const inp = document.createElement('input');
    inp.type = 'text'; inp.className = 'examInput';
    inp.placeholder = q.maxWords === 1 ? '請輸入 1 個英文單字' : `請輸入 1～${q.maxWords || 4} 個英文單字`;
    inp.setAttribute('autocomplete','off'); inp.setAttribute('autocorrect','off');
    inp.setAttribute('autocapitalize','none'); inp.setAttribute('spellcheck','false');
    inp.setAttribute('enterkeyhint','done'); inp.setAttribute('inputmode','text');
    const hint = document.createElement('div'); hint.className = 'typeHint';
    hint.textContent = q.maxWords === 1 ? '✍️ 請輸入 1 個字（不限大小寫、英美拼法皆可）' : `✍️ 請輸入 1～${q.maxWords || 4} 個字（不限大小寫、縮寫與英美拼法皆可）`;
    const tools = document.createElement('div'); tools.className = 'toolRow';
    const sub = document.createElement('button'); sub.className = 'submit'; sub.textContent = '✅ 送出答案';
    const doSubmit = () => {
      const val = inp.value.trim();
      if(!val){ hint.textContent = '⚠️ 請先輸入答案喔！'; return; }
      const wc = val.split(/\s+/).filter(Boolean).length;
      if(q.maxWords && wc > q.maxWords && !acceptTyped(val, q)){ hint.textContent = `⚠️ 最多 ${q.maxWords} 個字喔，請修改後再送出！`; return; }
      inp.disabled = sub.disabled = true;
      finish(acceptTyped(val, q), val);
    };
    sub.onclick = doSubmit;
    inp.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); doSubmit(); } });
    tools.appendChild(sub); wrap.append(inp, hint, tools); body.appendChild(wrap);
  } else if(q.type === 'match'){
    prompt.innerHTML = q.prompt;
    const pairs = q.pairs || [];
    const leftItems = shuffle(pairs.map((p, i) => ({ i, txt:p.en })));
    const rightItems = shuffle(pairs.map((p, i) => ({ i, txt:p.zh })));
    const mg = document.createElement('div'); mg.className = 'matchGrid';
    const colL = document.createElement('div'); colL.className = 'matchCol';
    const colR = document.createElement('div'); colR.className = 'matchCol';
    let selL = null, matched = 0, mistakes = 0;
    const lBtns = {}, rBtns = {};
    leftItems.forEach(it => {
      const b = document.createElement('button'); b.className = 'matchBtn'; b.textContent = it.txt;
      b.onclick = () => {
        if(b.disabled) return;
        Object.values(lBtns).forEach(x => x.classList.remove('sel'));
        b.classList.add('sel'); selL = it.i;
      };
      lBtns[it.i] = b; colL.appendChild(b);
    });
    rightItems.forEach(it => {
      const b = document.createElement('button'); b.className = 'matchBtn'; b.textContent = it.txt;
      b.onclick = () => {
        if(b.disabled || selL === null) return;
        if(selL === it.i){
          lBtns[selL].classList.remove('sel'); lBtns[selL].classList.add('done'); lBtns[selL].disabled = true;
          b.classList.add('done'); b.disabled = true; selL = null; matched++;
          sfxStep();
          if(matched >= pairs.length) finish(mistakes <= 1, `${matched}/${pairs.length} 配對（失誤 ${mistakes} 次）`);
        } else {
          mistakes++; b.classList.add('bad'); sfxHurt();
          setTimeout(() => b.classList.remove('bad'), 350);
        }
      };
      rBtns[it.i] = b; colR.appendChild(b);
    });
    mg.append(colL, colR); body.append(mg);
  } else if(q.type === 'spell'){
    const ansClean = String(q.ans).trim().toLowerCase();
    prompt.innerHTML = `${q.prompt}<div style="font-size:12.5px;color:#fde68a;margin-top:5px;font-weight:800">💡 請依序點字母，拼出<b>完整單字</b>（共 ${ansClean.length} 個字母）</div>`;
    const extra = 'abcdefghijklmnopqrstuvwxyz'.split('').filter(c => !ansClean.includes(c));
    const pool = shuffle(ansClean.split('').concat(shuffle(extra).slice(0,2)));
    let picked = []; const slots = document.createElement('div'); slots.className='spellSlots';
    const bank = document.createElement('div'); bank.className='letters'; const btns = [];
    const renderS = () => { slots.innerHTML = picked.map(p=>`<span>${p.ch}</span>`).join(''); };
    pool.forEach((ch, idx) => { const b=document.createElement('button'); b.textContent=ch; b.onclick=()=>{ b.disabled=true; picked.push({ch,idx}); renderS(); }; btns.push(b); bank.appendChild(b); });
    const tools=document.createElement('div'); tools.className='toolRow';
    const undo=document.createElement('button'); undo.textContent='⌫ 退格';
    undo.onclick=()=>{ const l=picked.pop(); if(l){ btns[l.idx].disabled=false; renderS(); } };
    const sub=document.createElement('button'); sub.className='submit'; sub.textContent='✅ 送出';
    sub.onclick=()=>{ if(!picked.length)return; undo.disabled=sub.disabled=true; btns.forEach(x=>x.disabled=true); const word=picked.map(p=>p.ch).join(''); finish(acceptSpelling(word, ansClean), word); };
    tools.append(undo,sub); body.append(slots,bank,tools); renderS();
  } else if(q.type === 'order'){
    prompt.innerHTML = `${q.prompt}${q.zhHint?`<div style="font-size:13.5px;color:#fde68a;margin-top:5px">中文提示：${q.zhHint}</div>`:''}`;
    const tokens = String(q.ans).trim().split(/\s+/);
    const shuf = shuffle(tokens.map((w,idx)=>({w,idx})));
    let chosen=[]; const box=document.createElement('div'); box.className='orderBox';
    const bank=document.createElement('div'); bank.className='wordBank'; const cBtns={};
    const renderO=()=>{
      box.innerHTML=''; if(!chosen.length) box.innerHTML='<span style="color:#94a3b8;font-size:13px">依序點選下方單字排出句子</span>';
      chosen.forEach((c,pos)=>{ const b=document.createElement('button'); b.className='wChip placed'; b.textContent=c.w; b.onclick=()=>{ chosen.splice(pos,1); cBtns[c.idx].disabled=false; renderO(); }; box.appendChild(b); });
    };
    shuf.forEach(it=>{ const b=document.createElement('button'); b.className='wChip'; b.textContent=it.w; b.onclick=()=>{ b.disabled=true; chosen.push(it); renderO(); }; cBtns[it.idx]=b; bank.appendChild(b); });
    const tools=document.createElement('div'); tools.className='toolRow';
    const clr=document.createElement('button'); clr.textContent='↺ 重排';
    clr.onclick=()=>{ chosen=[]; Object.values(cBtns).forEach(b=>b.disabled=false); renderO(); };
    const sub=document.createElement('button'); sub.className='submit'; sub.textContent='✅ 送出';
    sub.onclick=()=>{ if(!chosen.length)return; clr.disabled=sub.disabled=true; Object.values(cBtns).forEach(b=>b.disabled=true); const s=chosen.map(c=>c.w).join(' '); const norm=x=>x.trim().replace(/\s+/g,' ').toLowerCase(); finish(norm(s)===norm(q.ans), s); };
    tools.append(clr,sub); body.append(box,bank,tools); renderO();
  } else {
    prompt.innerHTML = q.prompt + (q.type==='listen'?`<div style="margin-top:8px"><button id="listenBtn" class="tBtn" style="border-color:#60a5fa;color:#bae6fd">🔊 播放發音</button></div>`:'');
    if(q.type==='listen'){ const lb=document.getElementById('listenBtn'); if(lb) lb.onclick=()=>speakWord(q.say||q.ans); setTimeout(()=>speakWord(q.say||q.ans),180); }
    const opts = shuffle(q.choices||[]);
    const grid = document.createElement('div'); grid.className='choices';
    const hasLong = opts.some(s=>String(s).length>16);
    grid.style.gridTemplateColumns = hasLong?'1fr':'1fr 1fr';
    opts.forEach(o=>{
      const b=document.createElement('button'); b.className='choice'+(hasLong?' long':''); b.textContent=o;
      b.onclick=()=>{
        Array.from(grid.children).forEach(x=>x.disabled=true);
        if(o===q.ans) b.classList.add('ok');
        else{ b.classList.add('bad'); Array.from(grid.children).forEach(x=>{ if(x.textContent===q.ans) x.classList.add('ok'); }); }
        finish(o===q.ans, o);
      };
      grid.appendChild(b);
    });
    body.appendChild(grid);
  }
  ov.classList.remove('hidden');
}

function startUltimateMash(){
  const ov = document.getElementById('mashOverlay'), btn = document.getElementById('mashBtn'), cntEl = document.getElementById('mashCnt');
  let hits = 0; cntEl.textContent = '0 HIT'; ov.classList.remove('hidden');
  btn.onclick = () => { hits++; cntEl.textContent = hits + ' HIT!'; beep(420 + hits*35, 0.05, 'triangle', 0.1); };
  sched(() => { ov.classList.add('hidden'); btn.onclick = null; resolveAttack(true, hits); }, 1900);
}

function spawnBurst(x, y, col, n=18){
  for(let i=0;i<n;i++){ const a=Math.random()*Math.PI*2, sp=60+Math.random()*180; particles.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,life:0.7,col,r:3+Math.random()*4}); }
}

const BOSS_DEFY_LINES = {
  '幻影國王': [
    '「哈…哈…還剩 {n} 題沒答完，本王的紙皇冠還撐得住！」',
    '「咳咳…戲還沒演完！還有 {n} 題，休想讓本王謝幕！」'
  ],
  '超級警長機甲': [
    '「警告…裝甲破損…但還有 {n} 題紀錄未完成，系統拒絕關機！」',
    '「滋滋…只要還有 {n} 題沒解開，警長絕不倒下！」'
  ],
  '時間守門巨像': [
    '「滴…答…時間還沒走完…還欠 {n} 題，我不會碎裂…」',
    '「咕隆…只要這層還有 {n} 題空白，時間就會把我拼回來！」'
  ],
  '暗黑冠軍巨人': [
    '「呼…呼…才不會輸！還有 {n} 題沒完賽，冠軍絕不認輸！」',
    '「膝蓋在抖…但比賽還沒吹哨！還有 {n} 題呢！」'
  ],
  '午夜指揮家': [
    '「呵…喘不過氣了…但樂章還缺 {n} 個音符，演奏絕不停止！」',
    '「還差 {n} 題…指揮棒還沒斷，本場安可還沒結束！」'
  ],
  '失控霓虹列車長': [
    '「嘶——蒸汽快沒了…但還有 {n} 站沒停完，列車絕不進站！」',
    '「車頭冒煙又怎樣！{n} 題沒寫完，休想下車！」'
  ],
  '星際重力魔像': [
    '「重力核心過熱…但還有 {n} 顆星圖未點亮，我絕不墜落！」',
    '「能量只剩一點點…可這 {n} 題就是我的引力，別想打倒我！」'
  ],
  '古代法老守衛': [
    '「沙礫正在剝落…但石碑還剩 {n} 道謎題，法老絕不沉睡！」',
    '「千年詛咒還在…沒解完這 {n} 題，我不會倒下！」'
  ],
  '鋼鐵工匠巨獸': [
    '「喀啦…螺絲鬆了幾顆…但還有 {n} 題沒鍛造完，老子撐得住！」',
    '「呼呼…鐵鎚還舉得起來！剩下 {n} 題不答完，門絕不開！」'
  ],
  '情緒迷霧魔導': [
    '「唔…迷霧快散了…可是你還有 {n} 題沒克服，我還能站起來…」',
    '「嘻…別小看我…只要還有 {n} 題沒學會，迷霧就不會消失！」'
  ],
  '瘋狂電梯終極主宰': [
    '「吼…翅膀快撐不住了…但最後 {n} 題沒過，我絕不交出出口！」',
    '「還沒結束！亮亮！把最後這 {n} 題全部答完，再來打倒我吧！」'
  ]
};
const BOSS_PHASE_LINES = {
  '幻影國王': {
    p2: '「什…什麼！？我的戲服披風破了！你的英文程度真的有這麼厲害嗎！？」',
    p3: '「咳…皇冠都歪了…沒想到你的英文程度這麼好…但我絕不退場！」'
  },
  '超級警長機甲': {
    p2: '「警告！裝甲出現裂痕！你的英文實力超出警局資料庫預測！」',
    p3: '「滋滋…系統快過熱了…沒想到你英文這麼強，我撐著也要守住這層！」'
  },
  '時間守門巨像': {
    p2: '「咔啦…我的石像裂開了！？你答題的速度居然比時鐘還快！」',
    p3: '「呼…沙漏快見底了…沒想到你的英文程度這麼好，真是難纏的對手！」'
  },
  '暗黑冠軍巨人': {
    p2: '「唔喔！我的肩甲被震碎了！？區區小學生英文竟然這麼厲害！」',
    p3: '「哈…哈…冠軍竟然被逼到絕境…真沒想到你英文這麼強！」'
  },
  '午夜指揮家': {
    p2: '「走音了！？我的燕尾服都裂了！你的英文節奏怎麼可能這麼準！」',
    p3: '「呼…指揮棒都在發抖…沒想到你的英文程度這麼好，可惡啊！」'
  },
  '失控霓虹列車長': {
    p2: '「嘶——車頭裝甲龜裂！你的英文怎麼連失控特快車都擋不住！」',
    p3: '「轟隆…引擎快熄火了…真沒想到你英文這麼厲害，絕不讓你輕易下車！」'
  },
  '星際重力魔像': {
    p2: '「重力核心受損！你的英文力量竟然突破了我的星球引力！」',
    p3: '「星石正在碎裂…沒想到你的英文程度這麼好…但我不會就此墜落！」'
  },
  '古代法老守衛': {
    p2: '「不可能！千年黃金披風竟被劃破！你的英文竟能破解古碑！」',
    p3: '「沙礫散落了…沒想到你年紀小小英文這麼好…法老絕不輕易認輸！」'
  },
  '鋼鐵工匠巨獸': {
    p2: '「鏗！我的鋼鐵護甲裂開了！？這小子的英文比鐵鎚還硬啊！」',
    p3: '「呼呼…零件都在冒煙…真沒想到你英文這麼強，老子咬牙也要撐住！」'
  },
  '情緒迷霧魔導': {
    p2: '「唔！我的迷霧護盾碎了！？你的英文信心怎麼這麼堅定！」',
    p3: '「哈…迷霧快散光了…沒想到你的英文程度這麼好…我不想認輸啊！」'
  },
  '瘋狂電梯終極主宰': {
    p2: '「唔…你的英文程度真的有這麼厲害嗎！？可惡，別太得意了！」',
    p3: '「哈…哈…沒想到你的英文程度這麼好…！但我絕不會就這樣認輸！」'
  }
};
let bossPhaseSeen = 1;
function bossPhase(){
  const cur = ROOM_TYPES[S.roomIdx];
  if(!(cur && cur.kind === 'boss' && cur.mob && S.phase === 'battle' && S.enemyHp > 0)) return 0;
  const r = S.enemyHp / Math.max(1, S.enemyMaxHp);
  return r > 2/3 ? 1 : r > 1/3 ? 2 : 3;
}
function checkBossPhaseTransition(boss){
  const ph = bossPhase();
  if(ph <= bossPhaseSeen || ph < 2) return false;
  bossPhaseSeen = ph;
  stageShakeFx = ph === 3 ? 1.0 : 0.7;
  sfxBossWarn();
  spawnBurst(cvW * 0.58, cvH * 0.44, ph === 3 ? '#ef4444' : '#fb923c', 26);
  const q = BOSS_PHASE_LINES[boss.name] || {
    p2: '「唔…你的英文程度真的有這麼厲害嗎！？可惡！」',
    p3: '「哈…哈…沒想到你的英文程度這麼好…但我絕不認輸！」'
  };
  const lineTxt = subName(ph === 2 ? q.p2 : q.p3);
  const bib = document.getElementById('bossIntroBanner');
  document.getElementById('bibTag').textContent = ph === 2
    ? `💢 ${boss.name} · 第二階段（2/3 血・外觀破損！）`
    : `💦 ${boss.name} · 第三階段（1/3 血・重傷虛弱！）`;
  document.getElementById('bibName').textContent = `${boss.icon} ${boss.name}`;
  document.getElementById('bibLine').textContent = lineTxt;
  bib.className = 'bossIntroBanner show ' + (ph === 3 ? 'scary' : 'weak');
  clearTimeout(bossDefyTimer);
  bossDefyTimer = setTimeout(() => { bib.classList.remove('show','weak','scary'); }, 3300);
  setStageMsg(ph === 2
    ? `💢 ${boss.name} 外觀破損！進入第二階段：${lineTxt}`
    : `💦 ${boss.name} 重傷虛弱、氣喘吁吁！進入最終階段：${lineTxt}`);
  return true;
}

function isBossWeak(){
  return bossPhase() === 3;
}
let bossDefyTimer = null;
function showBossDefyQuote(boss, left){
  const lines = BOSS_DEFY_LINES[boss.name] || ['「呼…還有 {n} 題沒完成，我不會輕易倒下的！」'];
  const text = subName(lines[Math.floor(Math.random() * lines.length)].replace(/\{n\}/g, left));
  const bib = document.getElementById('bossIntroBanner');
  document.getElementById('bibTag').textContent = `💦 虛弱硬撐 · 還剩 ${left} 題未完成`;
  document.getElementById('bibName').textContent = `${boss.icon} ${boss.name}`;
  document.getElementById('bibLine').textContent = text;
  bib.className = 'bossIntroBanner show weak';
  clearTimeout(bossDefyTimer);
  bossDefyTimer = setTimeout(() => { bib.classList.remove('show','weak'); }, 2500);
}

function resolveAttack(isUlt, mashHits){
  sfxLaser(isUlt); beamFx = 1.0; beamUlt = isUlt; enemyHitFx = 1.0;
  // Trigger Max-2D Cinema Player Attack VFX (A1 Slash / A2 Starlight Meteor / A3 Hyper Railgun)!
  const ultStyles = ['A1', 'A2', 'A3'];
  const pStyle = isUlt
    ? ultStyles[(ultCycleIdx++) % ultStyles.length]
    : (S.weaponLv >= 6 ? 'A3_LITE' : S.weaponLv >= 3 ? 'A1_LITE' : 'NORM');
  playerVfx = { id:pStyle, t0:performance.now(), dur: isUlt ? 1.45 : 0.78, hitDone:false };
  camTargetZoom = isUlt ? 1.24 : 1.09; camFxX = 0.58; camFxY = 0.48;
  stageShakeFx = isUlt ? 1.15 : 0.45;
  if(isUlt){ hitStopTimer = 0.085; invertFlashFx = 1.0; }
  sched(() => { camTargetZoom = 1.0; }, isUlt ? 950 : 420);

  const atk = baseAtk();
  const buffMult = S.atkBuff ? 1.5 : 1;
  if(S.atkBuff) S.atkBuff = false;
  const dmgNum = Math.round((isUlt ? atk * 2.4 + mashHits * 25 : atk) * buffMult);
  floatDmg = { txt: isUlt ? `${dmgNum} CRITICAL!` : (buffMult > 1 ? `💥 ${dmgNum}!` : `-${dmgNum}`), col: (isUlt || buffMult > 1) ? '#fde047' : '#7dd3fc', t0: performance.now() };
  spawnBurst(cvW*0.58, cvH*0.42, isUlt ? '#fde047' : '#38bdf8', isUlt ? 36 : 20);

  if(isUlt){ S.charge = 0; S.coins += 45; }
  else { S.charge = Math.min(100, S.charge + (S.weaponLv >= 3 ? 60 : 50)); S.coins += 20; }

  const cur = ROOM_TYPES[S.roomIdx], cfg = curCfg();
  if(cur.kind === 'boss'){
    S.enemyHp = Math.max(0, S.enemyHp - 1);
    const ds = new Set(curDoneList());
    const left = curQs().filter(x => !ds.has(x.id)).length;
    if(S.enemyHp <= 0){
      if(left > 0){
        S.enemyHp = left;
        setStageMsg(`💦 ${cfg.boss.name} 虛弱硬撐！還有 ${left} 題未掌握，繼續答對！`);
        showBossDefyQuote(cfg.boss, left);
        heroAtb = 0; playerWaitingTurn = false; atbPauseTimer = 0.85;
      } else {
        S.phase = 'cleared'; sfxWin();
        const bibEnd = document.getElementById('bossIntroBanner');
        if(bibEnd) bibEnd.classList.remove('show','weak');
        if(!S.badges.includes(S.floorIdx)) S.badges.push(S.floorIdx);
        notifyCloudCheckpoint('room_clear');
        if(S.floorIdx < 10){
          setStageMsg(`🏆 擊敗 ${cfg.boss.name}！獲得【${cfg.boss.icon} ${cfg.boss.name}徽章】！點擊搭電梯前往 ${cfg.floor-1}F！`);
          const bk = 'b' + S.floorIdx;
          if(!storySeen(bk)) sched(() => playStory([bk]), 1300);
        } else {
          setStageMsg('🏆 終極主宰被擊敗！收集全部 11 枚頭目徽章！');
          sched(() => playStory(['ending'], showGrandVictory), 1300);
        }
      }
    } else {
      const transitioned = checkBossPhaseTransition(cfg.boss);
      const weakNow = (S.enemyHp / Math.max(1, S.enemyMaxHp)) <= 0.30;
      if(!transitioned){
        if(weakNow && left > 0){
          setStageMsg(`💦 ${cfg.boss.name} 已經很虛弱了！但還剩 ${left} 題未答完，他仍在硬撐！`);
          showBossDefyQuote(cfg.boss, left);
        } else {
          setStageMsg(isUlt ? `🔥 必殺破甲 -${dmgNum}！${cfg.boss.name} 還剩 ${S.enemyHp} 題！` : `⚡ 武器破甲 -${dmgNum}！${cfg.boss.name} 還剩 ${S.enemyHp} 題！`);
        }
      }
      heroAtb = 0; playerWaitingTurn = false; atbPauseTimer = 0.85;
    }
  } else {
    // Normal corridor monster uses real HP vs real Weapon ATK!
    S.enemyHp = Math.max(0, S.enemyHp - dmgNum);
    if(S.enemyHp <= 0){
      S.phase = 'cleared';
      enemyChargeFx = 0; enemyAtkFx = 0;
      const esbDone = document.getElementById('enemySkillBanner');
      if(esbDone) esbDone.classList.remove('show','ult');
      S.hp = Math.min(S.maxHp, S.hp + 12);
      notifyCloudCheckpoint('room_clear');
      setStageMsg(isUlt
        ? `🔥 必殺技擊敗 ${cur.name}！回血 +12！`
        : `💥 擊敗 ${cur.name}！回血 +12！`);
    } else {
      setStageMsg(`⚡ 造成 ${dmgNum} 點傷害！${cur.name} 還剩 ${S.enemyHp} HP，觀察行動條準備下一動！`);
      heroAtb = 0; playerWaitingTurn = false; atbPauseTimer = 0.85;
    }
  }
  updateUI();
}

function resolveQuizHeal(){
  ensureAudio(); sfxChest();
  const hAmt = healAmt();
  S.hp = Math.min(S.maxHp, S.hp + hAmt);
  S.charge = Math.min(100, S.charge + 25);
  spawnBurst(cvW*0.25, cvH*0.64, '#4ade80', 22);
  floatDmg = { txt:`💚 +${hAmt} HP!`, col:'#4ade80', x:cvW*0.25, y:cvH*0.52, t0: performance.now() };
  const cur = ROOM_TYPES[S.roomIdx];
  setStageMsg(`💚 補血成功 (+${hAmt} HP)！觀察行動條準備下一動！`);
  heroAtb = 0; playerWaitingTurn = false; atbPauseTimer = 0.7;
  updateUI();
}

function showAmbushAlert(r){
  const raw = r.atk || 18, actual = calcEnemyDmg(raw), blocked = Math.max(0, raw - actual);
  const rng = calcEnemyDmgRange(raw, false);
  const rngTxt = rng.min === rng.max ? `-${rng.min}` : `-${rng.min}～-${rng.max}`;
  document.getElementById('ambushIcon').textContent = r.icon;
  document.getElementById('ambushTitle').textContent = r.kind==='boss' ? `👑 ${r.name} 先手偷襲！` : `⚡ ${r.name} 躲在門後偷襲！`;
  document.getElementById('ambushBody').innerHTML = `門一打開，<b>${r.name}</b> 就搶先發動突襲！<br>敵人攻擊 <b>${raw}</b>${blocked > 0 ? `（防具減傷約 <b>-${blocked}</b>）` : ''} ＝ 預計扣血 <b style="color:#f87171">${rngTxt} HP</b><br><span style="color:#4ade80;font-weight:800">成功答對 1 題即可閃躲（0 傷害）！</span>`;
  const ov = document.getElementById('ambushOverlay');
  ov.classList.remove('hidden');
  document.getElementById('ambushDodgeBtn').onclick = () => {
    ov.classList.add('hidden');
    openQuiz(false, 'dodge');
  };
  document.getElementById('ambushOkBtn').textContent = `🛡️ 不閃躲，直接承受 (${rngTxt} HP)`;
  document.getElementById('ambushOkBtn').onclick = () => {
    ov.classList.add('hidden');
    S.ambushPending = false;
    resolveEnemyHit(true);
  };
}

const BOSS_SKILLS = {
  '幻影國王': { norm:['王冠閃斬！','幻影權杖擊！'], ult:'幻影王冠毀滅炮！', col:'#c084fc' },
  '超級警長機甲': { norm:['高壓電擊棍！','警報衝撞！'], ult:'終極警長雷射網！', col:'#38bdf8' },
  '時間守門巨像': { norm:['指針橫掃！','砂礫重錘！'], ult:'時光凍結崩擊！', col:'#facc15' },
  '暗黑冠軍巨人': { norm:['重裝扣籃擊！','暗影勾拳！'], ult:'冠軍破地衝擊波！', col:'#fb923c' },
  '午夜指揮家': { norm:['魔音鞭擊！','黑夜節拍斬！'], ult:'午夜交響毀滅曲！', col:'#f472b6' },
  '失控霓虹列車長': { norm:['鐵軌撞擊！','蒸汽噴射！'], ult:'暴走霓虹貫穿炮！', col:'#22d3ee' },
  '星際重力魔像': { norm:['隕石拳擊！','星塵衝擊！'], ult:'黑洞重力坍縮！', col:'#818cf8' },
  '古代法老守衛': { norm:['黃金權杖擊！','沙暴吐息！'], ult:'法老咒印天罰！', col:'#fde047' },
  '鋼鐵工匠巨獸': { norm:['鐵錘重砸！','齒輪飛射！'], ult:'熔岩鍛造爆裂擊！', col:'#f97316' },
  '情緒迷霧魔導': { norm:['迷霧尖刺！','幻象震盪！'], ult:'深淵迷霧吞噬波！', col:'#5eead4' },
  '瘋狂電梯終極主宰': { norm:['龍爪裂空！','高壓電弧斬！'], ult:'終極電梯墜落滅世炮！', col:'#ef4444' }
};
const MOB_SKILLS_BY_SHAPE = {
  riotCop: ['警棍重砸！','防暴盾衝撞！'],
  cop: ['手電強光擊！','飛撲壓制！'],
  swatBot: ['鎮暴光束！','機械重擊！'],
  ironGuard: ['鐵臂揮擊！','警戒脈衝！'],
  theaterGhost: ['詭笑鬼爪！','布幕暗襲！'],
  hauntedMirror: ['碎鏡射線！','倒影飛刃！'],
  hourglass: ['逆流砂擊！','時間裂隙！'],
  flyPage: ['紙刃亂舞！','旋風翻頁！'],
  shadowBall: ['暗影彈跳撞！','裂齒飛咬！'],
  glovePuppet: ['連鎖直拳！','上勾重擊！'],
  drumImp: ['震耳鼓波！','狂亂連擊！'],
  violinWisp: ['燃火弦音！','鬼火飛矢！'],
  trafficEye: ['紅燈強光炮！','號誌閃衝！'],
  conductor: ['檢票利爪！','幽靈鳴笛！'],
  ufoBug: ['光束掃射！','觸鬚突刺！'],
  nebulaSlime: ['星雲飛彈！','黏液重壓！'],
  dinoSkull: ['骨牙撕咬！','火焰咆哮！'],
  terracotta: ['陶槍突刺！','泥甲衝撞！'],
  marionette: ['絲線絞擊！','木偶撲擊！'],
  gearSpider: ['鋸齒旋切！','鐵足連踢！'],
  balloonFace: ['氣壓爆裂！','蒼白俯衝！'],
  pillBot: ['電弧針刺！','裂甲爆衝！'],
  voltReaper: ['雷電鐮斬！','高壓閃擊！']
};
function getEnemySkill(cur, isAmbush, forceUlt){
  const isBoss = cur.kind === 'boss';
  const mobName = (cur.mob && cur.mob.name) || cur.name;
  const bDef = BOSS_SKILLS[mobName];
  if(isBoss && bDef){
    const useUlt = !!forceUlt;
    const name = useUlt ? bDef.ult : bDef.norm[Math.floor(Math.random()*bDef.norm.length)];
    return { name, isUlt: useUlt, col: useUlt ? '#fde047' : bDef.col };
  }
  const shape = cur.mob && cur.mob.shape;
  const pool = MOB_SKILLS_BY_SHAPE[shape] || ['暗影突襲！','狂怒重擊！','怨靈飛撲！'];
  const useUlt = !!(isAmbush && Math.random() < 0.4);
  const baseName = pool[Math.floor(Math.random()*pool.length)];
  return {
    name: useUlt ? `必殺・${baseName}` : baseName,
    isUlt: useUlt,
    col: useUlt ? '#fb923c' : ((cur.mob && cur.mob.aura) || '#f87171')
  };
}

function resolveEnemyHit(isAmbush, isCounter, delayBefore=0){
  if(enemyActing) return;
  enemyActing = true;
  updateUI();

  const cur = ROOM_TYPES[S.roomIdx];
  const rawAtk = cur.atk || 18;
  const isBoss = cur.kind === 'boss';
  const bossUlt = bossUltNext();
  if(isBoss) bossAtkCount++;
  const dmgRoll = rollEnemyDamage(rawAtk, bossUlt);
  const actual = dmgRoll.actual, blocked = dmgRoll.blocked, dmgTier = dmgRoll.tier;
  const skill = getEnemySkill(cur, isAmbush, bossUlt);
  let reviving = false;
  const mobIcon = cur.icon || '👻';
  const mobName = (cur.mob && cur.mob.name) || cur.name;

  // Phase 1: Wait for player's attack animation to finish, then shout skill name & charge!
  sched(() => {
    if(!ROOM_TYPES[S.roomIdx] || S.phase !== 'battle'){ enemyActing = false; updateUI(); return; }
    const esb = document.getElementById('enemySkillBanner');
    document.getElementById('esbWho').textContent = skill.isUlt ? `🔥 ${mobIcon} ${mobName} · 必殺技！` : `${mobIcon} ${mobName}`;
    document.getElementById('esbName').textContent = `「${skill.name}」`;
    esb.classList.toggle('ult', skill.isUlt);
    esb.classList.add('show');

    enemyChargeFx = 1.0;
    enemyAtkUlt = skill.isUlt;
    enemyAtkCol = skill.col;
    if(isBoss){
      camTargetZoom = skill.isUlt ? 1.22 : 1.12; camFxX = 0.58; camFxY = 0.46;
      if(skill.isUlt) glitchFx = 0.75;
    }
    sfxEnemyCharge(skill.isUlt);
    setStageMsg(`${mobIcon} ${mobName} 使出「${skill.name}」！`);
  }, delayBefore);

  // Phase 2: Launch visible Cinema 2D attack animation from enemy toward hero!
  sched(() => {
    if(!ROOM_TYPES[S.roomIdx] || S.phase !== 'battle'){
      const esb = document.getElementById('enemySkillBanner');
      if(esb) esb.classList.remove('show','ult');
      camTargetZoom = 1.0; enemyActing = false; updateUI(); return;
    }
    enemyChargeFx = 0;
    enemyAtkFx = 1.0;
    const eStyle = isBoss
      ? (BOSS_VFX_MAP[mobName] || 'C1')
      : (CLAW_MOBS.has(cur.mob && cur.mob.shape) ? 'B1' : 'B2');
    enemyVfx = { id:eStyle, t0:performance.now(), dur: isBoss ? 1.55 : 0.95, isUlt:skill.isUlt, hitDone:false, sparks:0 };
    camTargetZoom = isBoss ? 1.18 : 1.08; camFxX = 0.34; camFxY = 0.52;
    stageShakeFx = isBoss ? 1.25 : 0.72;
    if(isBoss){ glitchFx = 1.0; if(skill.isUlt) invertFlashFx = 0.9; }
    sfxEnemyAtk(skill.isUlt);
    sched(() => { camTargetZoom = 1.0; }, isBoss ? 1150 : 650);
  }, delayBefore + 950);

  // Phase 3: Impact on hero & apply damage!
  sched(() => {
    if(!ROOM_TYPES[S.roomIdx] || S.phase !== 'battle'){
      const esb = document.getElementById('enemySkillBanner');
      if(esb) esb.classList.remove('show','ult');
      enemyActing = false; updateUI(); return;
    }
    if(S.shield && actual > 0){
      S.shield = false;
      sfxChest();
      spawnBurst(cvW*0.25, cvH*0.64, '#38bdf8', 24);
      floatDmg = { txt:'🔰 護盾擋下 0 傷!', col:'#38bdf8', x:cvW*0.25, y:cvH*0.48, t0: performance.now() };
      setStageMsg(`🔰 一次護盾發動！完全擋下「${skill.name}」（0 傷害）！`);
      updateUI();
      return;
    }
    sfxHurt(); heroHitFx = 1.0;
    spawnBurst(cvW*0.25, cvH*0.64, skill.isUlt ? '#fde047' : '#f87171', skill.isUlt ? 30 : 20);
    S.hp = Math.max(0, S.hp - actual);
    const rollPrefix = dmgTier === 'crit' ? '💥 痛擊! ' : dmgTier === 'glancing' ? '✨ 擦傷! ' : '';
    const rollCol = dmgTier === 'crit' ? '#fb923c' : dmgTier === 'glancing' ? '#38bdf8' : '#f87171';
    floatDmg = { txt: `${rollPrefix}-${actual} HP${blocked>0 ? ' (防減'+blocked+')' : ''}`, col:rollCol, x:cvW*0.25, y:cvH*0.48, t0: performance.now() };
    if(S.hp <= 0){
      heroFallTarget = 1; // Collapse onto the floor!
      beep(240, 0.16, 'sawtooth', 0.12, -130);
      setTimeout(() => beep(140, 0.28, 'triangle', 0.12, -70), 160);
      reviving = true;
      setStageMsg(`😵 ${heroName()}倒下了！連續答對 ${BALANCE.reviveTarget} 題英文即可滿血復活！`);
    } else if(isAmbush){
      setStageMsg(`⚡ ${rollPrefix}被 ${cur.name}「${skill.name}」偷襲扣了 ${actual} HP${blocked>0 ? `（防具減傷 ${blocked}）` : ''}！快答題反擊！`);
    } else if(isCounter){
      setStageMsg(`${rollPrefix || '💥 '}${cur.name}「${skill.name}」反擊扣了 ${actual} HP${blocked>0 ? `（防具減傷 ${blocked}）` : ''}！升級防具可以更抗打！`);
    } else {
      setStageMsg(`${rollPrefix || '💥 '}答錯被「${skill.name}」反擊扣了 ${actual} HP${blocked>0 ? `（防具減傷 ${blocked}）` : ''}！看清楚再攻！`);
    }
    updateUI();
  }, delayBefore + 1350);

  // Phase 4: Hide banner & unlock player controls / OR start 3-streak quiz revive challenge!
  sched(() => {
    const esb = document.getElementById('enemySkillBanner');
    if(esb) esb.classList.remove('show','ult');
    if(reviving){
      startReviveChallenge(isAmbush, rawAtk, mobName);
      return;
    }
    enemyActing = false;
    enemyAtb = 0;
    atbPauseTimer = 0.25;
    if(isAmbush && heroAtb < 100){
      heroAtb = 100;
      playerWaitingTurn = true;
    }
    if(S.phase === 'battle' && bossUltNext()){
      const rng = calcEnemyDmgRange(rawAtk, true);
      const rngTxt = rng.min === rng.max ? `-${rng.min}` : `-${rng.min}～-${rng.max}`;
      setStageMsg(`⚠️ ${mobName} 正在蓄力必殺技！下一擊約 ${rngTxt} HP${S.hp <= rng.max ? '，血量不夠快補血！' : '！'}`);
    }
    updateUI();
  }, delayBefore + 2150);
}

const REVIVE_SHOUTS = [
  '「我還沒輸！英文不會打倒我的！」',
  '「再站起來！我一定要考過 Flyers！」',
  `「連對 ${BALANCE.reviveTarget} 題滿血復活！輪到我反擊了！」`,
  '「永不放棄！勇者亮亮滿血復活！」',
  '「跌倒沒關係，站起來繼續闖關！」'
];
function startReviveChallenge(isAmbush, rawAtk, mobName){
  const target = BALANCE.reviveTarget;
  reviveSession = { streak: 0, target, isAmbush, rawAtk, mobName, lastQid: null };
  setStageMsg(`💫 復活挑戰！連續答對 ${target} 題英文讓 ${heroName()} 滿血復活（0/${target}）！`);
  openQuiz(false, 'revive');
}
function playHeroReviveSequence(isAmbush, rawAtk, mobName){
  // Beat 1 (0 -> 1500ms): Glowing pink heart floats down zigzagging left-right-left-right with "咚咚咚咚" beats!
  reviveHeartProg = 0;
  setStageMsg(`💗 連對 ${BALANCE.reviveTarget} 題成功！復活愛心咚咚咚飄下來了！`);
  [0, 340, 680, 1020].forEach((ms, i) => {
    sched(() => {
      beep(260 + i * 35, 0.11, 'sine', 0.13, 55);
      setTimeout(() => beep(340 + i * 35, 0.08, 'triangle', 0.09, 40), 90);
    }, ms);
  });

  // Beat 2 (1550ms): Heart lands on hero -> GREEN LIGHT PILLAR bursts up + full 100% HP restore!
  sched(() => {
    reviveHeartProg = -1;
    reviveBeamFx = 1.0;
    S.hp = S.maxHp;
    save();
    sfxWin();
    spawnBurst(cvW * 0.25, cvH * 0.62, '#4ade80', 32);
    spawnBurst(cvW * 0.25, cvH * 0.56, '#fef08a', 18);
    floatDmg = { txt:'💚 滿血復活！', col:'#4ade80', x:cvW * 0.25, y:cvH * 0.44, t0: performance.now() };
    updateUI();
  }, 1550);

  // Beat 3 (2150ms): Hero springs back upright + shouts spirited catchphrase!
  sched(() => {
    heroFallTarget = 0;
    heroStandHop = 1.0;
    const shout = subName(REVIVE_SHOUTS[Math.floor(Math.random() * REVIVE_SHOUTS.length)]);
    const hsbWho = document.getElementById('hsbWho');
    if(hsbWho) hsbWho.textContent = `💚 ${heroName()}復活！`;
    document.getElementById('hsbText').textContent = shout;
    document.getElementById('heroShoutBanner').classList.add('show');
    setStageMsg(`💚 ${heroName()}滿血復活了！${shout}`);
    sfxChest();
  }, 2150);

  // Beat 4 (3550ms): Hide shout banner & resume battle cleanly with protected turn reset!
  sched(() => {
    const hsb = document.getElementById('heroShoutBanner');
    if(hsb) hsb.classList.remove('show');
    enemyActing = false;
    enemyAtb = 0;
    heroAtb = 100;
    playerWaitingTurn = true;
    atbPauseTimer = 0.85;
    if(S.phase === 'battle' && bossUltNext()){
      const rng = calcEnemyDmgRange(rawAtk, true);
      const rngTxt = rng.min === rng.max ? `-${rng.min}` : `-${rng.min}～-${rng.max}`;
      setStageMsg(`⚠️ ${mobName} 正在蓄力必殺技！下一擊約 ${rngTxt} HP，輪到你先行動！`);
    }
    updateUI();
  }, 3550);
}
function resolveEnemyCounter(){
  enemyAtb = 0;
  heroAtb = 0;
  playerWaitingTurn = false;
  resolveEnemyHit(false, false, 350);
}

function grantSupplyReward(){
  sfxChest(); chestOpenFx = 1.0;
  spawnBurst(cvW*0.54, cvH*0.52, '#fde047', 22);

  if(!Array.isArray(S.openedChests)) S.openedChests = [];
  const cKey = `${S.floorIdx}:${S.roomIdx}`;
  if(S.openedChests.includes(cKey)){
    S.coins += 80;
    S.phase = 'cleared';
    floatDmg = { txt:'💰 +80 金幣!', col:'#fde047', x:cvW*0.54, y:cvH*0.44, t0: performance.now() };
    setStageMsg('💰 舊寶箱重開獎勵：獲得 +80 金幣！（每座寶箱的永久升級限領 1 次）');
    updateUI();
    return;
  }

  const ov = document.getElementById('supplyOverlay');
  const grid = document.getElementById('supplyGrid');
  grid.innerHTML = '';

  const curAtk = baseAtk();
  const wpnMax = S.weaponLv >= 8;
  const nextWpnAtk = wpnMax ? curAtk : (WPN_ATK[S.weaponLv + 1] + (S.atkBonus || 0));
  const armMax = S.armorLv >= 8;
  const curDef = baseDef();
  const nextDef = armMax ? curDef : ARM_DEF[S.armorLv + 1];
  const shoeMax = S.shoeLv >= 8;
  const curSpd = baseSpd();
  const nextSpd = shoeMax ? curSpd : (SHOE_SPD[S.shoeLv + 1] + (S.spdBonus || 0));
  const hpMax = S.hpLv >= 8;
  const nextMaxHp = hpMax ? S.maxHp : HP_MAX[S.hpLv + 1];

  const noteEl = document.getElementById('supplyCountNote');
  if(noteEl) noteEl.textContent = `四項上限皆 Lv.8 · 寶箱配點進度：${S.openedChests.length + 1} / 22（無法全滿，打造你的流派！）`;

  const options = [
    {
      cls: 'wpn',
      icon: '⚔️',
      title: '升級武器',
      sub: wpnMax ? '武器已達最高等級' : `${WPN_NAME[S.weaponLv + 1]} Lv.${S.weaponLv + 1}`,
      stat: wpnMax ? '已滿級 Lv.8' : `攻 ${curAtk} → ${nextWpnAtk}`,
      disabled: wpnMax,
      apply: () => {
        const prev = snapshotHero();
        S.weaponLv++;
        const next = snapshotHero();
        return {
          msg: `⚔️ 武器進化【${WPN_NAME[S.weaponLv]}】Lv.${S.weaponLv}（攻 ${baseAtk()}）！`,
          anim: { tag:'⚔️ 武器進化！', oldLv:prev.weaponLv, newLv:next.weaponLv, name:`⚔️ ${WPN_NAME[S.weaponLv]}`, stat:`攻擊力 ${curAtk} ➔ ${baseAtk()}`, prev, next }
        };
      }
    },
    {
      cls: 'arm',
      icon: '🛡️',
      title: '升級防具',
      sub: armMax ? '防具已達最高等級' : `${ARM_NAME[S.armorLv + 1]} Lv.${S.armorLv + 1}`,
      stat: armMax ? '已滿級 Lv.8' : `防 ${curDef} → ${nextDef}`,
      disabled: armMax,
      apply: () => {
        const prev = snapshotHero();
        S.armorLv++;
        const next = snapshotHero();
        return {
          msg: `🛡️ 防具進化【${ARM_NAME[S.armorLv]}】Lv.${S.armorLv}（防 ${baseDef()}）！`,
          anim: { tag:'🛡️ 防具進化！', oldLv:prev.armorLv, newLv:next.armorLv, name:`🛡️ ${ARM_NAME[S.armorLv]}`, stat:`防禦力 ${curDef} ➔ ${baseDef()}`, prev, next }
        };
      }
    },
    {
      cls: 'spd',
      icon: '👟',
      title: '升級敏捷',
      sub: shoeMax ? '敏捷已達最高等級' : `${SHOE_NAME[S.shoeLv + 1]} Lv.${S.shoeLv + 1}`,
      stat: shoeMax ? '已滿級 Lv.8' : `敏 ${curSpd} → ${nextSpd}`,
      disabled: shoeMax,
      apply: () => {
        const prev = snapshotHero();
        S.shoeLv++;
        const next = snapshotHero();
        return {
          msg: `👟 裝備進化【${SHOE_NAME[S.shoeLv]}】Lv.${S.shoeLv}（敏 ${baseSpd()}）！`,
          anim: { tag:'👟 敏捷進化！', oldLv:prev.shoeLv, newLv:next.shoeLv, name:`👟 ${SHOE_NAME[S.shoeLv]}`, stat:`敏捷 ${curSpd} ➔ ${baseSpd()}`, prev, next }
        };
      }
    },
    {
      cls: 'hp',
      icon: '💪',
      title: '強化體格',
      sub: hpMax ? '體格已達最高等級' : `${HP_NAME[S.hpLv + 1]} Lv.${S.hpLv + 1}（補+50）`,
      stat: hpMax ? '已滿級 Lv.8' : `上限 ${S.maxHp} → ${nextMaxHp}`,
      disabled: hpMax,
      apply: () => {
        const prev = snapshotHero();
        const oldMax = S.maxHp;
        S.hpLv++;
        S.maxHp = HP_MAX[S.hpLv];
        S.hp = Math.min(S.maxHp, S.hp + 50);
        const next = snapshotHero();
        return {
          msg: `💪 體格進化【${HP_NAME[S.hpLv]}】Lv.${S.hpLv}（上限 ${S.maxHp}）！`,
          anim: { tag:'💪 體格進化！', oldLv:prev.hpLv, newLv:next.hpLv, name:`💪 ${HP_NAME[S.hpLv]}`, stat:`血量上限 ${oldMax} ➔ ${S.maxHp}（立即補血 +50）`, prev, next }
        };
      }
    }
  ];

  // Fallback just in case an older save already maxed all 4
  if(options.every(o => o.disabled)){
    S.openedChests.push(cKey);
    S.coins += 120;
    S.phase = 'cleared';
    setStageMsg('🏆 四項全滿級！寶箱改贈 💰 +120 金幣！');
    updateUI();
    return;
  }

  options.forEach(opt => {
    const b = document.createElement('button');
    b.className = `supplyCard ${opt.cls}`;
    b.disabled = opt.disabled;
    b.innerHTML = `<span class="scIcon">${opt.icon}</span><span class="scTitle">${opt.title}</span><span class="scSub">${opt.sub}</span><span class="scStat">${opt.stat}</span>`;
    b.onclick = () => {
      const res = opt.apply();
      if(!S.openedChests.includes(cKey)) S.openedChests.push(cKey);
      ov.classList.add('hidden');
      S.phase = 'cleared';
      setStageMsg(res.msg);
      updateUI();
      playUpgradeAnim(res.anim);
    };
    grid.appendChild(b);
  });

  ov.classList.remove('hidden');
  updateUI();
}

/* ==================== 故事劇情系統：亮亮的瘋狂電梯冒險 ==================== */
// 每行欄位：w=說話者, t=台詞, l/r=左右角色, c=中央大圖, s=說話位置(l/r/c), bg=背景, fx=shake/flash
// 未填寫的 l/r/c/bg 會沿用上一行；填 '' 代表清空
const STORY_BG = {
  class:'linear-gradient(180deg,#3b2a1a,#5c4128 55%,#2a1d12)',
  elev:'linear-gradient(180deg,#1e293b,#475569 50%,#0f172a)',
  void:'linear-gradient(180deg,#12021f,#3b0764 50%,#05010a)',
  gold:'linear-gradient(180deg,#78350f,#f59e0b 55%,#451a03)',
  home:'linear-gradient(180deg,#1e3a8a,#f97316 70%,#7c2d12)',
  exam:'linear-gradient(180deg,#e0f2fe,#7dd3fc 60%,#0369a1)'
};
const WHO_STYLE = { '旁白':'narr', '主宰':'villain', '電梯主宰':'villain', '叮叮':'friend', 'Lucy':'friend', 'Ben':'friend' };
const STORY_TITLES = {
  intro:'📖 序章：補習班的神秘電梯',
  f1:'📖 第 2 章：10F 警衛辦公樓', f2:'📖 第 3 章：9F 時光檔案室', f3:'📖 第 4 章：8F 廢棄體育館',
  f4:'📖 第 5 章：7F 暗夜祭典廳', f5:'📖 第 6 章：6F 地下捷運站', f6:'📖 第 7 章：5F 太空實驗室',
  f7:'📖 第 8 章：4F 古董博物館', f8:'📖 第 9 章：3F 手作工坊', f9:'📖 第 10 章：2F 靜謐診療翼',
  f10:'📖 最終章：1F 大廳逃生口',
  b0:'🏅 11F 頭目擊破', b1:'🏅 10F 頭目擊破', b2:'🏅 9F 頭目擊破', b3:'🏅 8F 頭目擊破', b4:'🏅 7F 頭目擊破',
  b5:'🏅 6F 頭目擊破', b6:'🏅 5F 頭目擊破', b7:'🏅 4F 頭目擊破', b8:'🏅 3F 頭目擊破', b9:'🏅 2F 頭目擊破',
  ending:'🌟 大結局：回家的電梯'
};
const STORY = {
  intro:[
    { bg:'class', c:'🏫', l:'', r:'', w:'旁白', t:'星期五晚上，補習班的英文課。下個月，就是 Flyers 英文檢定了！' },
    { c:'', l:'🧒', r:'👩‍🏫', s:'l', w:'亮亮', t:'單字好多……被動式、間接問句……我真的考得過嗎？' },
    { s:'r', w:'Clara 老師', t:'下課囉！亮亮，回家記得把課本再複習一次喔！See you next week!' },
    { r:'', s:'l', w:'亮亮', t:'好～（唉，同學都走光了，只剩我一個……）' },
    { bg:'elev', c:'🛗', l:'🧒', s:'c', w:'旁白', t:'亮亮走進補習班那台老舊的電梯。燈管一閃一閃的……' },
    { c:'🔘', w:'旁白', t:'咦？按鈕面板上，突然多出一顆發光的「11F」——可是這棟大樓只有 10 層樓！' },
    { c:'', s:'l', w:'亮亮', t:'我、我只是不小心碰到而已……' },
    { bg:'void', c:'📘', fx:'shake', s:'c', w:'旁白', t:'轟隆隆！電梯往上狂飆，書包裡的英文課本發出金光，把亮亮整個吸了進去！' },
    { c:'', l:'🧒', r:'🐉', fx:'flash', s:'r', w:'主宰', t:'嘿嘿嘿……又一個害怕英文的小朋友。歡迎來到「瘋狂電梯」！' },
    { s:'r', w:'主宰', t:'我是電梯主宰！你學過的英文，全被我藏在每一層樓。想回家？從 11 樓一路打到 1 樓吧！' },
    { r:'', s:'l', w:'亮亮', t:'等一下！我明天還要上學耶！' },
    { r:'🛎️', s:'r', w:'叮叮', t:'叮！別怕別怕！我是電梯精靈「叮叮」，是來幫你的！' },
    { s:'r', w:'叮叮', t:'只要答對英文題目，你的手電筒就會射出閃光，打倒主宰的手下！' },
    { s:'r', w:'叮叮', t:'每打倒一層的頭目，就能拿回一枚電梯徽章。集滿 11 枚，就能打開 1 樓的逃生門！' },
    { s:'l', w:'亮亮', t:'好！為了考過 Flyers，也為了回家——衝啊！' },
    { bg:'f0', c:'🎭', l:'', r:'', s:'c', w:'叮叮', t:'第一站：11F 劇院後台！小心，戲服幽靈就在布幕後面！' }
  ],
  b0:[
    { bg:'f0', l:'🧒', r:'👑', s:'r', w:'幻影國王', t:'我的王冠……原來是用 old clothes 做的……我輸了……' },
    { r:'🛎️', s:'r', w:'叮叮', t:'第一枚徽章到手！亮亮，你的被動式說得超標準！' },
    { s:'l', w:'亮亮', t:'The crown is made of… 舊衣服！哈哈，原來英文這麼好玩！' }
  ],
  f1:[
    { bg:'f1', c:'🚨', l:'', r:'', s:'c', w:'叮叮', t:'10F 警衛辦公樓！這裡的警衛都被主宰控制了，看到人就抓！' },
    { c:'', l:'🧒', r:'👧', s:'r', w:'Lucy', t:'Could you tell me where the exit is? ……啊！你也是被吸進來的嗎？' },
    { s:'l', w:'亮亮', t:'妳……妳是英文課本裡的 Lucy！？' },
    { s:'r', w:'Lucy', t:'對！我的好朋友 Ben 被「超級警長機甲」抓走了，拜託你幫幫我！' },
    { s:'l', w:'亮亮', t:'交給我！我們用英文問出 Ben 被關在哪裡！' }
  ],
  b1:[
    { bg:'f1', l:'🧒', r:'👦', s:'r', w:'Ben', t:'Thank you! 我被關在警衛室好久了……' },
    { l:'👧', s:'l', w:'Lucy', t:'Ben！太好了！亮亮，我們跟你一起走！' },
    { l:'🧒', r:'🛎️', s:'r', w:'叮叮', t:'聽說主宰最怕「認真學英文的小朋友」。夥伴越多，你就越強喔！' }
  ],
  f2:[
    { bg:'f2', c:'🕰️', l:'', r:'', fx:'shake', s:'c', w:'旁白', t:'9F 時光檔案室。牆上的時鐘全都瘋狂亂轉！' },
    { c:'', l:'🧒', r:'👦', s:'r', w:'Ben', t:'I have been here since… 呃，今天到底幾月幾號啊？' },
    { r:'🛎️', s:'r', w:'叮叮', t:'主宰把時間偷走了！只要用 since 和 for 把時間說清楚，時鐘就會恢復！' },
    { s:'l', w:'亮亮', t:'since 接時間點，for 接一段時間……我記得！' }
  ],
  b2:[
    { bg:'f2', c:'⏰', l:'🧒', r:'🛎️', s:'r', w:'叮叮', t:'滴答、滴答——時間恢復了！' },
    { c:'', s:'l', w:'亮亮', t:'糟糕，現實世界的時間也在走！離 Flyers 考試越來越近了！' },
    { r:'👧', s:'r', w:'Lucy', t:'那我們動作要快！下一層，出發！' }
  ],
  f3:[
    { bg:'f3', c:'🏟️', l:'', r:'', s:'c', w:'旁白', t:'8F 廢棄體育館。觀眾席空蕩蕩的，只有籃框還在晃。' },
    { c:'', l:'👧', r:'👦', s:'l', w:'Lucy', t:'When we arrived, the race had already started! 比賽早就開始了！' },
    { l:'🧒', r:'🛎️', s:'r', w:'叮叮', t:'「暗黑冠軍巨人」從來沒輸過……不過，他還沒遇過你！' },
    { s:'l', w:'亮亮', t:'過去完成式我練過了！這場比賽，我要贏！' }
  ],
  b3:[
    { bg:'f3', l:'🧒', r:'🏆', s:'r', w:'暗黑冠軍巨人', t:'我……我輸了？我已經贏了一百場啊……' },
    { r:'🛎️', fx:'flash', s:'c', w:'旁白', t:'亮亮把獎盃放回架上，體育館的燈一盞一盞亮了起來！' },
    { r:'👦', s:'r', w:'Ben', t:'You ran faster than him! 亮亮好帥！' }
  ],
  f4:[
    { bg:'f4', c:'🎪', l:'', r:'', s:'c', w:'旁白', t:'7F 暗夜祭典廳。音樂越來越大聲……更大聲……最大聲！' },
    { c:'', l:'🧒', r:'👦', s:'r', w:'Ben', t:'「午夜指揮家」讓大家一直跳舞，停都停不下來！' },
    { r:'🛎️', s:'r', w:'叮叮', t:'用比較級打敗他！louder、more slowly……讓音樂恢復正常！' }
  ],
  b4:[
    { bg:'f4', l:'🧒', r:'🛎️', s:'r', w:'叮叮', t:'音樂停了……亮亮，其實有件事，我一直沒告訴你。' },
    { s:'r', w:'叮叮', t:'電梯主宰，以前是補習班那台老電梯。後來大家都改搭新電梯，再也沒人理他……' },
    { s:'l', w:'亮亮', t:'所以……他是因為太寂寞，才把小朋友抓進來陪他？' },
    { s:'r', w:'叮叮', t:'嗯。也許……只有你能讓他明白真正的方法。' }
  ],
  f5:[
    { bg:'f5', c:'🚇', l:'', r:'', fx:'shake', s:'c', w:'旁白', t:'6F 地下捷運站。一輛霓虹列車轟隆隆地衝過月台！' },
    { c:'', l:'🧒', r:'👧', s:'r', w:'Lucy', t:'This is the train which goes to 1F! 可是列車長失控了！' },
    { s:'l', w:'亮亮', t:'用關係子句 which、who 把路線說清楚，我們就能搭上車！' }
  ],
  b5:[
    { bg:'f5', c:'🗺️', l:'🧒', r:'🛎️', s:'c', w:'旁白', t:'列車停了下來。通往 1F 的路線圖，亮起了一半！' },
    { c:'', s:'r', w:'叮叮', t:'已經走完一半了！亮亮，你真的變強好多！' },
    { r:'👦', s:'r', w:'Ben', t:'Let us go! 下一站是……太空？！' }
  ],
  f6:[
    { bg:'f6', c:'🚀', l:'', r:'', s:'c', w:'旁白', t:'5F 太空實驗室。大家都飄了起來，好像在外太空！' },
    { c:'', l:'🧒', r:'👧', s:'l', w:'亮亮', t:'This rocket was built in 1969……課本裡有寫！' },
    { r:'🛎️', s:'r', w:'叮叮', t:'小心！「星際重力魔像」會把重力變好重好重！' }
  ],
  b6:[
    { bg:'f6', c:'✨', l:'🧒', r:'👧', fx:'flash', s:'c', w:'旁白', t:'魔像倒下了。窗外的星星，排成了一串字母：F-L-Y-E-R-S！' },
    { c:'', s:'l', w:'亮亮', t:'那是……我的考試！我一定要回去參加！' },
    { s:'r', w:'Lucy', t:'You can do it! 我們都相信你！' }
  ],
  f7:[
    { bg:'f7', c:'🏛️', l:'', r:'', s:'c', w:'旁白', t:'4F 古董博物館。黃金王冠在玻璃櫃裡閃閃發光。' },
    { c:'', l:'🧒', r:'👦', s:'r', w:'Ben', t:'守衛說，他說他已經守護這頂王冠一千年了！' },
    { r:'🛎️', s:'r', w:'叮叮', t:'要用「間接引述」跟法老說話，他才聽得懂喔！' }
  ],
  b7:[
    { bg:'f7', l:'🧒', r:'🗿', s:'r', w:'古代法老守衛', t:'你說你會好好學英文……我，相信你。' },
    { c:'🗝️', fx:'flash', s:'c', w:'旁白', t:'法老交出了「1 樓逃生門鑰匙」的上半截！' },
    { c:'', r:'🛎️', s:'r', w:'叮叮', t:'還差下半截！應該就在工坊裡！' }
  ],
  f8:[
    { bg:'f8', c:'⚙️', l:'', r:'', fx:'shake', s:'c', w:'旁白', t:'3F 手作工坊。叮叮噹噹！鐵鎚聲震耳欲聾！' },
    { c:'', l:'👧', r:'🛎️', s:'r', w:'叮叮', t:'「鋼鐵工匠巨獸」正在打造一扇鐵門，想把出口永遠封死！' },
    { s:'l', w:'Lucy', t:'It is made of iron! 我們得阻止他！' }
  ],
  b8:[
    { bg:'f8', l:'🧒', r:'🔩', s:'r', w:'鋼鐵工匠巨獸', t:'齒輪……停下來了……讓你們通過吧。' },
    { c:'🔑', r:'🛎️', fx:'flash', s:'c', w:'旁白', t:'鑰匙的下半截找到了！兩截合在一起，變成一把閃亮的金鑰匙！' },
    { c:'', l:'🧒', s:'l', w:'亮亮', t:'只差最後兩層了！' }
  ],
  f9:[
    { bg:'f9', c:'🌫️', l:'', r:'', s:'c', w:'旁白', t:'2F 靜謐診療翼。灰色的迷霧，慢慢爬上亮亮的腳邊……' },
    { c:'', l:'🧒', r:'', s:'l', w:'亮亮', t:'我好累……如果……如果我還是考不過怎麼辦……' },
    { r:'👧', s:'r', w:'Lucy', t:'If I were you, I would believe in myself! 你已經走這麼遠了！' },
    { r:'👦', s:'r', w:'Ben', t:'I wish I were as brave as you! 你是我們的英雄！' },
    { r:'🛎️', s:'r', w:'叮叮', t:'迷霧是主宰的魔法，專門讓人灰心。打倒「情緒迷霧魔導」吧！' }
  ],
  b9:[
    { bg:'f9', c:'☀️', l:'🧒', r:'🛎️', fx:'flash', s:'c', w:'旁白', t:'迷霧散去了。亮亮的心裡，暖暖的。' },
    { c:'', s:'r', w:'叮叮', t:'最後一層了……主宰，就在 1 樓等你。' },
    { s:'l', w:'亮亮', t:'嗯。我要讓他知道，英文一點都不可怕！' }
  ],
  f10:[
    { bg:'f10', c:'🚪', l:'', r:'', s:'c', w:'旁白', t:'1F 大廳逃生口。綠色的 EXIT 燈，就在主宰身後。' },
    { c:'', l:'🧒', r:'🐉', fx:'shake', s:'r', w:'主宰', t:'竟然走到這裡了……但是 11 課的英文，我全部都要拿來考你！' },
    { s:'l', w:'亮亮', t:'我不怕！每一課，我都認真練過了！' },
    { r:'🛎️', s:'r', w:'叮叮', t:'這是「總複習大魔王關」！亮亮，加油！' }
  ],
  ending:[
    { bg:'f10', l:'🧒', r:'🐉', s:'r', w:'主宰', t:'怎麼可能……你真的……把英文都學會了……' },
    { r:'', c:'🛗', fx:'flash', s:'c', w:'旁白', t:'一陣金光中，主宰慢慢變回一台舊舊的、會說話的電梯。' },
    { c:'', r:'🛗', s:'r', w:'老電梯', t:'對不起……我只是……好寂寞。' },
    { s:'l', w:'亮亮', t:'以後我補習下課，都搭你回家！還會跟你一起練英文！' },
    { s:'r', w:'老電梯', t:'真的嗎？叮！謝謝你，亮亮！' },
    { bg:'gold', l:'👦', r:'👧', s:'l', w:'Ben', t:'Goodbye, 亮亮! Good luck in your test!' },
    { s:'r', w:'Lucy', t:'We will be in your book. 記得常常來看我們喔！' },
    { l:'🧒', r:'🛎️', s:'r', w:'叮叮', t:'叮！我也要回去當電梯鈴了。亮亮，你是最棒的勇者！' },
    { bg:'home', c:'🚘', l:'', r:'', fx:'flash', s:'c', w:'旁白', t:'叮——電梯門打開。是熟悉的補習班一樓，門口停著一台黑色的車——是爸爸來接他了！' },
    { c:'', l:'🧒', r:'👨', s:'r', w:'爸爸', t:'亮亮，今天怎麼這麼晚才下來？快上車，我們回家囉！' },
    { s:'l', w:'亮亮', t:'I was studying English… in a crazy elevator! 嘿嘿！' },
    { bg:'exam', c:'🏅', l:'', r:'', s:'c', w:'旁白', t:'一個月後，Flyers 成績單寄來了——上面寫著：Excellent!' },
    { c:'🎉', fx:'flash', w:'旁白', t:'THE END · 謝謝你陪亮亮闖完瘋狂電梯！' }
  ]
};

function storySeen(k){ return Array.isArray(S.storySeen) && S.storySeen.includes(k); }
function markStorySeen(k){ if(!Array.isArray(S.storySeen)) S.storySeen = []; if(!S.storySeen.includes(k)){ S.storySeen.push(k); save(); } }
function maybeFloorStory(){ const k = 'f' + S.floorIdx; if(STORY[k] && !storySeen(k)) playStory([k]); }

let storyState = null;
function resolveStoryBg(key){
  if(!key) return null;
  if(STORY_BG[key]) return STORY_BG[key];
  if(key[0] === 'f'){
    const c = FLOOR_CONFIGS[parseInt(key.slice(1), 10)];
    if(c) return `linear-gradient(180deg,${c.bg[0]},${c.bg[1]} 60%,${c.bg[2]})`;
  }
  return null;
}
function playStory(keys, onDone){
  const lines = [];
  keys.forEach(k => { (STORY[k] || []).forEach(ln => lines.push(Object.assign({ _k:k }, ln))); markStorySeen(k); });
  if(!lines.length){ if(onDone) onDone(); return; }
  if(storyState && storyState.timer) clearInterval(storyState.timer);
  storyState = { lines, idx:-1, onDone, typing:false, timer:null, cur:{ bg:null, l:'', r:'', c:'' } };
  document.getElementById('storyOverlay').classList.remove('hidden');
  storyNext();
}
function storyNext(){
  const st = storyState; if(!st) return;
  st.idx++;
  if(st.idx >= st.lines.length){ storyClose(); return; }
  const ln = st.lines[st.idx];
  ['bg','l','r','c'].forEach(f => { if(ln[f] !== undefined) st.cur[f] = ln[f]; });
  const bg = resolveStoryBg(st.cur.bg) || STORY_BG.void;
  document.getElementById('storyBg').style.background = bg;
  document.getElementById('storyChap').textContent = STORY_TITLES[ln._k] || '📖 故事';
  const elL = document.getElementById('storyL'), elR = document.getElementById('storyR'), elC = document.getElementById('storyCenter');
  [[elL, st.cur.l], [elR, st.cur.r], [elC, st.cur.c]].forEach(([el, v]) => {
    if(el.textContent !== (v || '')){
      el.textContent = v || '';
      el.classList.remove('pop'); void el.offsetWidth; if(v) el.classList.add('pop');
    }
  });
  elL.classList.toggle('talk', ln.s === 'l'); elL.classList.toggle('dim', !!ln.s && ln.s !== 'l' && ln.s !== 'c');
  elR.classList.toggle('talk', ln.s === 'r'); elR.classList.toggle('dim', !!ln.s && ln.s !== 'r' && ln.s !== 'c');
  const whoEl = document.getElementById('storyWho');
  const rawW = ln.w || '旁白';
  whoEl.textContent = subName(rawW);
  whoEl.className = 'storyWho' + (WHO_STYLE[rawW] ? ' ' + WHO_STYLE[rawW] : (/頭目|國王|巨人|法老|巨獸|魔導|指揮家|列車長|魔像|機甲/.test(rawW) ? ' villain' : ''));
  document.getElementById('storyProg').textContent = `${st.idx + 1} / ${st.lines.length}`;
  const ov = document.getElementById('storyOverlay');
  if(ln.fx === 'shake'){ ov.classList.remove('shake'); void ov.offsetWidth; ov.classList.add('shake'); sfxBossWarn(); }
  else if(ln.fx === 'flash'){ const fl = document.getElementById('storyFlash'); fl.classList.add('on'); setTimeout(() => fl.classList.remove('on'), 90); sfxChest(); }
  else sfxStep();
  // Typewriter effect
  const txtEl = document.getElementById('storyText'); const full = subName(ln.t || ''); let n = 0;
  txtEl.textContent = ''; st.typing = true; clearInterval(st.timer);
  st.timer = setInterval(() => {
    n += 1; txtEl.textContent = full.slice(0, n);
    if(n >= full.length){ clearInterval(st.timer); st.typing = false; }
  }, 38);
}
function storyTap(){
  const st = storyState; if(!st) return;
  ensureAudio();
  if(st.typing){ clearInterval(st.timer); st.typing = false; document.getElementById('storyText').textContent = subName(st.lines[st.idx].t || ''); return; }
  storyNext();
}
function playStoryExitWalk(){
  const cfg = curCfg(), u = curUnit();
  corridorWalkFx = 1.0;
  heroEnterFx = 1.0;
  setStageMsg(`🚶 ${heroName()}走進 ${cfg.floor}F ${cfg.theme}（Unit ${u.n}）…`);
  sfxStep();
  sched(() => { sfxStep(); spawnBurst(cvW*0.18, cvH*0.72, '#cbd5e1', 5); }, 280);
  sched(() => { sfxStep(); spawnBurst(cvW*0.23, cvH*0.72, '#cbd5e1', 5); }, 560);
  sched(() => {
    if(S.phase === 'ready') setStageMsg(`🚪 ${cfg.floor}F ${cfg.theme}（Unit ${u.n}）· 準備好了，點擊前進闖關！`);
  }, 1150);
}
function storyClose(){
  const st = storyState; storyState = null;
  if(st && st.timer) clearInterval(st.timer);
  const ov = document.getElementById('storyOverlay');
  const hadIntro = st && st.lines.some(ln => ln._k === 'intro' || /^f\d+$/.test(ln._k));
  const doneCb = st && st.onDone;
  ov.classList.add('fading');
  setTimeout(() => {
    ov.classList.add('hidden');
    ov.classList.remove('fading');
    updateUI();
    if(doneCb) doneCb();
    else if(hadIntro && S.phase === 'ready') playStoryExitWalk();
  }, 320);
}
function openChapters(){
  const ct = document.getElementById('chapTitle');
  if(ct) ct.textContent = `${heroName()}的瘋狂電梯冒險`;
  const grid = document.getElementById('chapGrid'); grid.innerHTML = '';
  const chapters = [{ title:STORY_TITLES.intro, keys:['intro'] }];
  for(let i = 0; i < 11; i++){
    const keys = [];
    if(i > 0) keys.push('f' + i);
    if(i < 10) keys.push('b' + i);
    const cfg = FLOOR_CONFIGS[i];
    chapters.push({ title:`${i === 0 ? '🎭' : '📖'} ${cfg.floor}F ${cfg.theme}`, keys });
  }
  chapters.push({ title:STORY_TITLES.ending, keys:['ending'] });
  chapters.forEach(ch => {
    const seen = ch.keys.filter(k => storySeen(k));
    const b = document.createElement('button');
    b.className = 'chapBtn';
    b.disabled = seen.length === 0;
    b.textContent = seen.length ? ch.title : `🔒 ${ch.title}（尚未解鎖）`;
    b.onclick = () => { document.getElementById('chapOverlay').classList.add('hidden'); playStory(seen); };
    grid.appendChild(b);
  });
  document.getElementById('chapOverlay').classList.remove('hidden');
}
document.getElementById('storyOverlay').addEventListener('click', e => { if(e.target.id !== 'storySkip') storyTap(); });
document.getElementById('storySkip').addEventListener('click', e => { e.stopPropagation(); storyClose(); });

function showGrandVictory(){
  sfxWin();
  document.getElementById('endTag').textContent = '11 層樓全制霸 🏆';
  document.getElementById('endTitle').textContent = `🎉 ${heroName()}成功逃出瘋狂電梯！`;
  document.getElementById('endBody').innerHTML = `<b>${heroName()}</b>從 <b>11F（Unit 1）</b> 一路直闖 <b>1F（Unit 11）</b>，打敗了全部 11 位大頭目，並 100% 掌握 <b>279 題</b> Flyers+ 英文挑戰，平安回到補習班一樓！<br><br>🔦 武器 Lv.${S.weaponLv} · 🛡️ 防具 Lv.${S.armorLv} · 👟 鞋子 Lv.${S.shoeLv} · 💰 ${S.coins}<br><span style="color:#fde68a">📖 可以在左上角樓層選單「故事回顧」重看整個冒險！</span>`;
  document.getElementById('endBtn').textContent = '🔄 重新挑戰 11 層大樓';
  document.getElementById('endOverlay').classList.remove('hidden');
}

/* ==================== 7. 按鈕與清單 ==================== */
document.getElementById('muteBtn').textContent = muted ? '🔇' : '🔊';
document.getElementById('muteBtn').onclick = () => {
  muted = !muted;
  document.getElementById('muteBtn').textContent = muted ? '🔇' : '🔊';
  if(muted) stopBgm();
  else { ensureAudio(); startBgm(); }
  save();
};

let wrongSession = { queue:[], done:0, ok:0, target:10, seenCnt:{} };
let lastWrongSummary = null;
function startWrongDrill(){
  if(!S.wrongIds.length) return;
  const pool = shuffle(S.wrongIds.slice());
  const target = Math.min(10, pool.length);
  wrongSession = { queue: pool.slice(0, target), done:0, ok:0, target, seenCnt:{} };
  lastWrongSummary = null;
  nextWrongSessionQ();
}
function nextWrongSessionQ(){
  if(!wrongSession.queue.length || wrongSession.done >= wrongSession.target){ showWrongSummary(); return; }
  const k = wrongSession.queue.shift();
  wrongSession.seenCnt[k] = (wrongSession.seenCnt[k] || 0) + 1;
  const [fi, qid] = k.split(':'); const fIdx = Number(fi);
  const entry = getUnitQs(ALL_UNITS[fIdx]).find(x => x.id === qid);
  if(!entry){ S.wrongIds = S.wrongIds.filter(x => x !== k); save(); nextWrongSessionQ(); return; }
  openQuiz(false, 'wrong', { fIdx, entry });
}
function showWrongSummary(){
  const acc = wrongSession.done ? Math.round((wrongSession.ok / wrongSession.done) * 100) : 100;
  lastWrongSummary = { done: wrongSession.done, ok: wrongSession.ok, acc, left: S.wrongIds.length };
  setStageMsg(`🔁 錯題特訓完成！答對 ${wrongSession.ok}/${wrongSession.done}（正確率 ${acc}%）· ${S.wrongIds.length === 0 ? '錯題全部清空！' : `剩餘 ${S.wrongIds.length} 題`}`);
  sfxWin();
  listTab = 'wrong';
  renderListModal();
  document.getElementById('listOverlay').classList.remove('hidden');
  updateUI();
  notifyCloudCheckpoint('drill_complete');
}

let mockSession = { list:[], idx:0, results:[], startMs:0 };
function startMiniMock(){
  const all = [];
  for(let f = 0; f < ALL_UNITS.length; f++){
    getUnitQs(ALL_UNITS[f]).forEach(entry => all.push({ fIdx:f, entry }));
  }
  const picks = shuffle(all).slice(0, 14);
  const vItems = Object.values(curUnit().items).filter(it => it.cat === 'v').slice(0, 5);
  if(vItems.length >= 4){
    const matchEntry = {
      id:'mock_match', cat:'v', label:'單字配對', icon:'🔗',
      q:{ type:'match', prompt:'🔗 單字配對：先點左邊英文，再點右邊中文意思', ans:'配對完成', pairs: vItems.map(it => ({ en: it.label.split('/')[0].trim(), zh: it.zh.split('／')[0].trim() })) }
    };
    picks.splice(4, 0, { fIdx:S.floorIdx, entry:matchEntry });
  }
  mockSession = { list:picks, idx:0, results:[], startMs:Date.now() };
  nextMockQuestion();
}
function nextMockQuestion(){
  const cur = mockSession.list[mockSession.idx];
  if(!cur){ finishMockExam(); return; }
  openQuiz(false, 'mock', cur);
}
function finishMockExam(){
  const total = mockSession.results.length || 1;
  const okCnt = mockSession.results.filter(r => r.ok).length;
  const acc = Math.round((okCnt / total) * 100);
  const shields = acc >= 92 ? 5 : acc >= 78 ? 4 : acc >= 62 ? 3 : acc >= 45 ? 2 : 1;
  if(!Array.isArray(S.mockHistory)) S.mockHistory = [];
  S.mockHistory.push({ t:isoTaipei(Date.now()), score:okCnt, total, shields, acc });
  if(S.mockHistory.length > 20) S.mockHistory.shift();
  save();
  listTab = 'mock';
  renderListModal();
  document.getElementById('listOverlay').classList.remove('hidden');
  sfxWin();
  notifyCloudCheckpoint('mock_complete');
}

let parentUnlocked = false;
function buildParentSummaryText(){
  const now = safeNowMs();
  const weekMs = 7 * 86400e3;
  const thisW = (S.attempts || []).filter(a => now - Date.parse(a.t) <= weekMs);
  const lastW = (S.attempts || []).filter(a => { const d = now - Date.parse(a.t); return d > weekMs && d <= weekMs * 2; });
  const days = new Set(thisW.map(a => String(a.t).slice(0, 10))).size;
  const total = thisW.length;
  const okCnt = thisW.filter(a => a.ok).length;
  const acc = total ? Math.round((okCnt / total) * 100) : 0;
  const lastAcc = lastW.length ? Math.round((lastW.filter(a => a.ok).length / lastW.length) * 100) : null;
  const totalMin = Math.max(1, Math.round(thisW.reduce((s, a) => s + (a.ms || 0), 0) / 60000));

  const topWrong = Object.entries(S.qStats || {})
    .filter(([k, q]) => q.wrong > 0)
    .sort((a, b) => b[1].wrong - a[1].wrong)
    .slice(0, 5)
    .map(([k, q]) => {
      const [fi, qid] = k.split(':');
      const ent = getUnitQs(ALL_UNITS[Number(fi)] || ALL_UNITS[0]).find(x => x.id === qid);
      const name = ent ? ent.label : qid;
      return `${name}（錯${q.wrong}次${q.lastWrongAnswer ? `，常寫:${q.lastWrongAnswer}` : ''}）`;
    });

  const errByType = { spell:0, vocab:0, grammar:0, listen:0 };
  const byUnit = {};
  thisW.forEach(a => {
    if(!byUnit[a.fIdx]) byUnit[a.fIdx] = { ok:0, n:0 };
    byUnit[a.fIdx].n++; if(a.ok) byUnit[a.fIdx].ok++;
    if(!a.ok){
      if(a.type === 'spell') errByType.spell++;
      else if(a.type === 'listen' || a.type === 'dialog') errByType.listen++;
      else if(a.cat === 'g' || a.type === 'spot' || a.type === 'order' || a.type === 'cloze' || a.type === 'typein') errByType.grammar++;
      else errByType.vocab++;
    }
  });
  const weakTopics = Object.entries(byUnit)
    .filter(([fi, st]) => st.n >= 2 && (st.ok / st.n) < 0.60)
    .map(([fi]) => ALL_UNITS[Number(fi)] ? `${ALL_UNITS[Number(fi)].en}` : `Unit ${Number(fi)+1}`);

  const recs = [];
  if(weakTopics.length) recs.push(`建議優先複習「${weakTopics[0]}」`);
  if(S.wrongIds.length > 0) recs.push(`目前有 ${S.wrongIds.length} 題待複習，可用「錯題電梯」集中清完`);
  const spAtt = thisW.filter(a => a.type === 'spell');
  const chAtt = thisW.filter(a => a.type === 'choice');
  if(spAtt.length >= 3 && chAtt.length >= 3){
    const spAcc = spAtt.filter(a => a.ok).length / spAtt.length;
    const chAcc = chAtt.filter(a => a.ok).length / chAtt.length;
    if(chAcc - spAcc >= 0.20) recs.push('拼字正確率明顯低於選擇題，建議多練習拼寫');
  }
  const lastAtMs = S.attempts.length ? Date.parse(S.attempts[S.attempts.length - 1].t) : 0;
  if(lastAtMs && (now - lastAtMs) >= 3 * 86400e3) recs.push('建議每天 10 分鐘，比一次練很久有效');
  if(!recs.length) recs.push('本週表現穩定，可以繼續挑戰下一層或做一次迷你模擬考！');

  const text = `【瘋狂電梯 · ${heroName()} 學習戰報】\n本週練習 ${days} 天，共 ${total} 題（約 ${totalMin} 分鐘），正確率 ${acc}%${lastAcc !== null ? `（上週 ${lastAcc}%）` : ''}。\n最常錯：${topWrong.length ? topWrong.join('、') : '目前無錯題！'}\n建議下次：${recs.join('；')}。`;
  return { days, total, totalMin, acc, lastAcc, topWrong, errByType, byUnit, weakTopics, recs, text };
}

let listTab = 'prog';
function renderListModal(){
  const u = curUnit(), cfg = curCfg(), qs = curQs(), ds = new Set(curDoneList());
  ['tabProg','tabBadges','tabWrong','tabMock','tabParent','tabUkUs'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.classList.toggle('active', id === ({ prog:'tabProg', badges:'tabBadges', wrong:'tabWrong', mock:'tabMock', parent:'tabParent', ukus:'tabUkUs' })[listTab]);
  });
  const swb = document.getElementById('startWrongBtn');
  swb.classList.add('hidden');
  const bodyEl = document.getElementById('listBody');

  if(listTab === 'prog'){
    document.getElementById('listTag').textContent = `${cfg.floor}F · Unit ${u.n} ${u.en}`;
    document.getElementById('listTitle').textContent = `本層已掌握 ${ds.size} / ${qs.length} 題`;
    bodyEl.innerHTML = qs.map(x => {
      const ok = ds.has(x.id);
      return `<div class="progItem"><span>${x.icon} [${CAT_LABEL[x.cat]||''}] ${x.label} <small style="color:#94a3b8">(${x.q.type})</small></span><span style="font-weight:900;color:${ok?'#4ade80':'#94a3b8'}">${ok?'✅ 已學會':'⏳ 未過'}</span></div>`;
    }).join('');
  } else if(listTab === 'badges'){
    document.getElementById('listTag').textContent = '🏆 頭目徽章收藏冊';
    document.getElementById('listTitle').textContent = `已收集 ${S.badges.length} / 11 枚頭目徽章`;
    bodyEl.innerHTML = `<div class="badgeGrid">` + FLOOR_CONFIGS.map((fc, i) => {
      const got = S.badges.includes(i);
      return `<div class="badgeCard ${got?'got':''}"><div class="bi">${fc.boss.icon}</div><div><div class="bt">${fc.floor}F ${fc.boss.name}</div><div class="bs">${got ? '✅ 已擊敗收藏' : '🔒 未擊敗'}</div></div></div>`;
    }).join('') + `</div>`;
  } else if(listTab === 'wrong'){
    document.getElementById('listTag').textContent = '🔁 錯題電梯特訓';
    document.getElementById('listTitle').textContent = `目前累積 ${S.wrongIds.length} 題錯題`;
    let summaryHtml = '';
    if(lastWrongSummary){
      summaryHtml = `<div class="qbCard" style="border-color:#22c55e;background:rgba(20,83,45,.45)"><h3>🎉 本次特訓結算</h3>答對 <b>${lastWrongSummary.ok} / ${lastWrongSummary.done}</b> 題（正確率 <b>${lastWrongSummary.acc}%</b>）· ${lastWrongSummary.left === 0 ? '所有錯題已全部克服！' : `還有 ${lastWrongSummary.left} 題待複習`}</div>`;
    }
    if(S.wrongIds.length === 0){
      bodyEl.innerHTML = summaryHtml + '<p style="color:#4ade80;font-weight:800;padding:12px 0">🎉 太棒了！目前沒有任何錯題！</p>';
    } else {
      bodyEl.innerHTML = summaryHtml + S.wrongIds.map(k => {
        const [fi, qid] = k.split(':'); const fIdx = Number(fi);
        const entry = getUnitQs(ALL_UNITS[fIdx]).find(x => x.id === qid);
        if(!entry) return '';
        return `<div class="progItem"><span>${FLOOR_CONFIGS[fIdx].floor}F · ${entry.icon} ${entry.label}</span><span style="color:#fca5a5;font-weight:800">待複習</span></div>`;
      }).join('');
      const batch = Math.min(10, S.wrongIds.length);
      swb.textContent = `🚀 開始錯題電梯特訓（本輪 ${batch} 題）`;
      swb.classList.remove('hidden');
      swb.onclick = () => { document.getElementById('listOverlay').classList.add('hidden'); startWrongDrill(); };
    }
  } else if(listTab === 'mock'){
    document.getElementById('listTag').textContent = '📝 A2 Flyers 迷你模擬考（5 面盾牌制）';
    document.getElementById('listTitle').textContent = '限時 10 分鐘 · 15 題綜合 · 答完公佈成績';
    const hist = S.mockHistory || [];
    const latest = hist.length ? hist[hist.length - 1] : null;
    const base = hist.length >= 2 ? hist[0] : null;
    let h = `<div class="qbCard"><h3>模擬考規則</h3>從全 11 課隨機抽取 15 題（含單字配對），答完才公佈成績，以劍橋 Flyers <b>1～5 面盾牌</b>呈現，不影響主線戰鬥血量。</div>`;
    if(latest){
      const delta = base ? `（較首次 ${latest.acc - base.acc >= 0 ? '+' : ''}${latest.acc - base.acc}%）` : '';
      h += `<div class="qbCard" style="text-align:center"><h3>最新模擬考成績</h3><div class="shieldRow">${'🛡️'.repeat(latest.shields)}${'▫️'.repeat(5-latest.shields)}</div><b>${latest.score}/${latest.total} 題（${latest.acc}%）${delta}</b><div style="font-size:11px;color:#94a3b8;margin-top:3px">${latest.t.slice(0,10)}</div></div>`;
    }
    bodyEl.innerHTML = h;
    swb.textContent = '📝 開始 10 分鐘迷你模擬考';
    swb.classList.remove('hidden');
    swb.onclick = () => { document.getElementById('listOverlay').classList.add('hidden'); startMiniMock(); };
  } else if(listTab === 'ukus'){
    document.getElementById('listTag').textContent = '🇬🇧 英美拼法／用語快速對照表';
    document.getElementById('listTitle').textContent = `共 ${UK_US_PAIRS.length} 組劍橋 2025 官方核對詞（點擊單字可聽發音）`;
    bodyEl.innerHTML = '<div class="ukGrid">' + UK_US_PAIRS.map((p, i) =>
      `<div class="ukRow"><span><b>${i+1}.</b> ${p.zh}</span><span><button class="ukWordBtn" data-say="${p.us}">🇺🇸 ${p.us}</button> <button class="ukWordBtn" data-say="${p.uk}">🇬🇧 ${p.uk}</button></span></div>`
    ).join('') + '</div>';
    bodyEl.querySelectorAll('.ukWordBtn').forEach(btn => {
      btn.onclick = () => { ensureAudio(); speakWord(btn.getAttribute('data-say')); };
    });
  } else if(listTab === 'parent'){
    document.getElementById('listTag').textContent = `👪 ${heroName()} 家長學習戰報`;
    if(!parentUnlocked){
      const kind = Math.floor(Math.random() * 3);
      let gateQ = '', gateAns = 0;
      if(kind === 0){
        // 一元一次方程式：kx - c = rhs
        const k = 3 + Math.floor(Math.random() * 5);
        const x = 11 + Math.floor(Math.random() * 14);
        const c = 7 + Math.floor(Math.random() * 15);
        gateQ = `解方程式：${k}x - ${c} = ${k * x - c}，請問 x = ?`;
        gateAns = x;
      } else if(kind === 1){
        // 二位數進階乘法
        const a = 17 + Math.floor(Math.random() * 13);
        const b = 13 + Math.floor(Math.random() * 12);
        gateQ = `${a} × ${b} = ?`;
        gateAns = a * b;
      } else {
        // 平方與次方運算
        const n = 12 + Math.floor(Math.random() * 6);
        const p = 3 + Math.floor(Math.random() * 3);
        const sup = p === 3 ? '³' : p === 4 ? '⁴' : '⁵';
        gateQ = `${n}² - 2${sup} = ?`;
        gateAns = n * n - Math.pow(2, p);
      }
      document.getElementById('listTitle').textContent = '🔒 家長專屬區域（大人限定驗證）';
      bodyEl.innerHTML = `<div class="qbCard" style="text-align:center"><p>請回答國中程度數學題以解鎖家長戰報：</p><div style="font-size:20px;font-weight:900;color:#fde047;margin:8px 0">${gateQ}</div><input id="pGateInp" type="number" class="typeInput" style="max-width:160px;margin:0 auto 8px" /><br><button id="pGateBtn" class="primaryBtn goGreen" style="max-width:180px;margin:0 auto">🔓 解鎖家長戰報</button></div>`;
      setTimeout(() => {
        const gb = document.getElementById('pGateBtn'), gi = document.getElementById('pGateInp');
        if(gb) gb.onclick = () => { if(gi.value.trim() !== '' && Number(gi.value) === gateAns){ parentUnlocked = true; renderListModal(); } else { gi.value=''; sfxHurt(); } };
        if(gi) gi.onkeydown = e => { if(e.key === 'Enter' && gb) gb.click(); };
      }, 40);
      return;
    }
    const r = buildParentSummaryText();
    document.getElementById('listTitle').textContent = `本週練習 ${r.days} 天 · 正確率 ${r.acc}%`;
    bodyEl.innerHTML = `
      <div class="qbGrid2">
        <div class="qbStat"><b>${r.total} 題</b><span>本週作答（約${r.totalMin}分）</span></div>
        <div class="qbStat"><b>${r.acc}%</b><span>本週正確率${r.lastAcc!==null?` (上週${r.lastAcc}%)`:''}</span></div>
      </div>
      <div class="qbCard"><h3>📌 最常錯前 5 題</h3>${r.topWrong.length ? r.topWrong.map(x => `• ${x}`).join('<br>') : '目前無錯題紀錄！'}</div>
      <div class="qbCard"><h3>📊 錯誤類型分布</h3>拼字：${r.errByType.spell} · 詞義：${r.errByType.vocab} · 文法：${r.errByType.grammar} · 聽力：${r.errByType.listen}</div>
      <div class="qbCard"><h3>💡 下次練習建議</h3>${r.recs.map(x => `• ${x}`).join('<br>')}</div>
      <div class="qbCard"><h3>⚙️ 分享與備份</h3>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
          <button id="copyLineBtn" class="tabBtn active" style="padding:7px 10px">📋 複製摘要貼 LINE</button>
          <button id="expSaveBtn" class="tabBtn" style="padding:7px 10px">💾 匯出存檔</button>
          <button id="impSaveBtn" class="tabBtn" style="padding:7px 10px">📥 匯入存檔</button>
        </div>
      </div>`;
    setTimeout(() => {
      const cb = document.getElementById('copyLineBtn');
      if(cb) cb.onclick = () => {
        if(navigator.clipboard) navigator.clipboard.writeText(r.text).catch(()=>{});
        cb.textContent = '✅ 已複製！可貼到 LINE';
      };
      const eb = document.getElementById('expSaveBtn');
      if(eb) eb.onclick = () => {
        const json = JSON.stringify(S);
        if(navigator.clipboard) navigator.clipboard.writeText(json).catch(()=>{});
        prompt('已複製存檔 JSON，可貼到備忘錄保存：', json);
      };
      const ib = document.getElementById('impSaveBtn');
      if(ib) ib.onclick = () => {
        const raw = prompt('請貼上先前匯出的存檔 JSON：');
        if(!raw) return;
        try{
          const parsed = JSON.parse(raw);
          if(!parsed || typeof parsed !== 'object') throw new Error('bad');
          const k = activeSaveKey();
          if(!k) throw new Error('locked');
          localStorage.setItem(k, JSON.stringify(parsed));
          S = loadState(); ROOM_TYPES = buildFloorRooms(S.floorIdx);
          if(!S.playerName) save();
          updateUI(); renderListModal();
          alert('✅ 存檔匯入成功！');
          if(!S.playerName){
            document.getElementById('listOverlay').classList.add('hidden');
            openNamePrompt(() => updateUI());
          }
        }catch(_){ alert('❌ 存檔格式錯誤，匯入失敗。'); }
      };
    }, 40);
  }
}

document.getElementById('tabProg').onclick = () => { listTab='prog'; renderListModal(); };
document.getElementById('tabBadges').onclick = () => { listTab='badges'; renderListModal(); };
document.getElementById('tabWrong').onclick = () => { listTab='wrong'; renderListModal(); };
document.getElementById('tabMock').onclick = () => { listTab='mock'; renderListModal(); };
document.getElementById('tabParent').onclick = () => { listTab='parent'; renderListModal(); };
document.getElementById('tabUkUs').onclick = () => { listTab='ukus'; renderListModal(); };
function openFloorSelector(){
  if(transitioning || enemyActing) return;
  ensureAudio();
  const devMode = isDevMode();
  const heroBadge = document.getElementById('floorHeroBadge');
  if(heroBadge) heroBadge.textContent = `🧒 本次冒險紀錄：${heroName()}`;
  const subEl = document.getElementById('floorSelectSub');
  if(subEl) subEl.textContent = devMode
    ? '🧪 測試模式：全部 11 層皆可自由進入，裝備與答對紀錄都會保留'
    : '只開放先前已經到達過的樓層，裝備與答對紀錄都會保留';
  const maxUnlocked = S.maxFloorIdx || 0;
  const grid = document.getElementById('floorSelectGrid');
  grid.innerHTML = '';

  FLOOR_CONFIGS.forEach((cfg, i) => {
    const u = ALL_UNITS[i];
    const isCur = i === S.floorIdx;
    const unlocked = devMode || i <= maxUnlocked || isCur;
    const total = getUnitQs(u).length;
    const doneCnt = (S.done[String(u.n)] || []).length;
    const isCleared = doneCnt >= total || S.badges.includes(i);

    const b = document.createElement('button');
    b.className = 'floorCard' + (isCur ? ' cur' : isCleared ? ' cleared' : '');
    b.disabled = !unlocked;
    const status = !unlocked ? '🔒' : isCur ? '📍 目前' : isCleared ? `✅ ${doneCnt}/${total}` : (S.badges.includes(i) ? `🏅 ${doneCnt}/${total}` : (devMode && i > maxUnlocked ? '🧪 測試' : '進入'));
    b.innerHTML = `<div class="fcTop"><span>${cfg.floor}F · U${u.n}</span><span>${status}</span></div><div class="fcTheme">${cfg.theme}</div><div class="fcSub">${unlocked ? `掌握 ${doneCnt}/${total} 題` : '尚未到達'}</div>`;
    b.onclick = () => {
      document.getElementById('floorSelectOverlay').classList.add('hidden');
      if(i === S.floorIdx) return;
      jumpToFloor(i);
    };
    grid.appendChild(b);
  });

  document.getElementById('floorSelectOverlay').classList.remove('hidden');
}

function jumpToFloor(targetIdx){
  if(transitioning || targetIdx < 0 || targetIdx >= FLOOR_CONFIGS.length || (!isDevMode() && targetIdx > (S.maxFloorIdx || 0))) return;
  clearAllTimers();
  transitioning = true;
  ensureAudio(); sfxDoorSlide(false);
  const targetCfg = FLOOR_CONFIGS[targetIdx], targetUnit = ALL_UNITS[targetIdx];
  const dw = document.getElementById('doorWrap'), dp = document.getElementById('doorPlaque');
  document.getElementById('dpIcon').textContent = '🛗';
  document.getElementById('dpSub').textContent = `電梯移動中 ➔ ${targetCfg.floor}F · UNIT ${targetUnit.n}`;
  document.getElementById('dpName').textContent = `${targetCfg.theme}（${targetUnit.en}）`;
  dp.className = 'doorPlaque elev';

  const esbHide = document.getElementById('enemySkillBanner');
  if(esbHide) esbHide.classList.remove('show','ult');
  const bibHide = document.getElementById('bossIntroBanner');
  if(bibHide) bibHide.classList.remove('show','scary','funny');
  floatDmg = null; enemyChargeFx = 0; enemyAtkFx = 0; enemyActing = false; bossIntroFx = 0;
  Array.from(document.querySelectorAll('#deckBtns button')).forEach(b => b.disabled = true);
  dw.classList.add('closed');

  sched(() => {
    dw.classList.add('showPlaque'); sfxElevDown();
    S.floorIdx = targetIdx; S.roomIdx = 0; S.phase = 'ready'; S.ambushPending = false;
    S.hp = Math.max(1, Math.min(S.maxHp, S.hp));
    ROOM_TYPES = buildFloorRooms(S.floorIdx);
    setStageMsg(`🛗 已切換至 ${targetCfg.floor}F ${targetCfg.theme}（Unit ${targetUnit.n}）！點擊前進挑戰！`);
    updateUI();
    Array.from(document.querySelectorAll('#deckBtns button')).forEach(b => b.disabled = true);
  }, 300);

  sched(() => {
    dw.classList.remove('showPlaque'); dw.classList.remove('closed');
    const df = document.getElementById('doorFlash'); df.classList.add('on');
    sched(() => df.classList.remove('on'), 200);
    sfxDoorSlide(true); heroEnterFx = 1.0;
  }, 1150);

  sched(() => { transitioning = false; updateUI(); }, 1450);
}

function canOpenShop(){
  return S.phase === 'ready' || S.phase === 'cleared';
}
function openShop(){
  if(transitioning || enemyActing) return;
  if(!canOpenShop()){
    ensureAudio(); sfxStep();
    setStageMsg('🛒 戰鬥中無法開啟補給商店，打完這間房就可以購買囉！');
    return;
  }
  ensureAudio();
  renderShop();
  document.getElementById('shopOverlay').classList.remove('hidden');
}
function renderShop(){
  document.getElementById('shopCoinTxt').textContent = `目前金幣：💰 ${S.coins}`;
  const grid = document.getElementById('shopGrid');
  grid.innerHTML = '';
  const sp = BALANCE.shopPrices;
  const items = [
    {
      icon:'🔰', title:'一次護盾', sub: S.shield ? '已裝備護盾' : '完全擋下下次敵攻',
      price:sp.shield, disabled: S.shield || S.coins < sp.shield,
      buy: () => { S.coins -= sp.shield; S.shield = true; return '🔰 已裝備一次護盾！下次敵攻 0 傷害！'; }
    },
    {
      icon:'💚', title:'緊急急救包', sub: S.hp >= S.maxHp ? '體力已滿' : `立即恢復 +${sp.healAmount} HP`,
      price:sp.heal, disabled: S.hp >= S.maxHp || S.coins < sp.heal,
      buy: () => { S.coins -= sp.heal; S.hp = Math.min(S.maxHp, S.hp + sp.healAmount); return `💚 急救成功！體力恢復至 ${S.hp}/${S.maxHp}！`; }
    },
    {
      icon:'⚡', title:'滿氣電池', sub: S.charge >= 100 ? '大招能量已滿' : '大招能量直接 100%',
      price:sp.charge, disabled: S.charge >= 100 || S.coins < sp.charge,
      buy: () => { S.coins -= sp.charge; S.charge = 100; return '⚡ 大招能量充至 100%！可以搓大招了！'; }
    },
    {
      icon:'💥', title:'強擊晶片', sub: S.atkBuff ? '已裝填強擊晶片' : '下次攻擊威力 1.5 倍',
      price:sp.atkBuff, disabled: S.atkBuff || S.coins < sp.atkBuff,
      buy: () => { S.coins -= sp.atkBuff; S.atkBuff = true; return '💥 已裝填強擊晶片！下次攻擊造成 1.5 倍傷害！'; }
    }
  ];
  items.forEach(it => {
    const b = document.createElement('button');
    b.className = 'shopCard';
    b.disabled = it.disabled;
    b.innerHTML = `<span class="shIcon">${it.icon}</span><span class="shTitle">${it.title}</span><span class="shSub">${it.sub}</span><span class="shPrice">💰 ${it.price}</span>`;
    b.onclick = () => {
      const msg = it.buy();
      sfxChest();
      setStageMsg(msg);
      updateUI();
      renderShop();
    };
    grid.appendChild(b);
  });
}

function openNamePrompt(onDone){
  const ov = document.getElementById('nameOverlay');
  const inp = document.getElementById('playerNameInput');
  const errEl = document.getElementById('nameErrorMsg');
  const okBtn = document.getElementById('nameConfirmBtn');
  const skipBtn = document.getElementById('nameSkipBtn');
  inp.value = '';
  if(errEl){ errEl.textContent = ''; errEl.classList.add('hidden'); }
  ov.classList.remove('hidden');
  setTimeout(() => { try{ inp.focus(); }catch(_){} }, 60);
  const finish = (val, isDefault) => {
    const res = (!isDefault && window.NameFilter && typeof window.NameFilter.validate === 'function')
      ? window.NameFilter.validate(val, 12)
      : { ok: true, clean: String(val || '').replace(/[<>]/g, '').trim().slice(0, 12), message: '' };
    if(!res.ok){
      if(errEl){ errEl.textContent = res.message; errEl.classList.remove('hidden'); }
      try{ ensureAudio(); sfxWrong(); }catch(_){}
      try{ inp.focus(); inp.select(); }catch(_){}
      return;
    }
    if(errEl){ errEl.textContent = ''; errEl.classList.add('hidden'); }
    S.playerName = res.clean || '小勇者';
    save();
    ov.classList.add('hidden');
    inp.blur();
    ensureAudio();
    sfxChest();
    if(onDone) onDone();
  };
  inp.oninput = () => {
    if(errEl && !errEl.classList.contains('hidden')){
      errEl.textContent = '';
      errEl.classList.add('hidden');
    }
  };
  okBtn.onclick = () => finish(inp.value, false);
  skipBtn.onclick = () => finish('小勇者', true);
  inp.onkeydown = (e) => {
    if(e.key === 'Enter'){ e.preventDefault(); finish(inp.value, false); }
  };
}

document.getElementById('gearCoin').onclick = () => openShop();
document.getElementById('closeShopBtn').onclick = () => document.getElementById('shopOverlay').classList.add('hidden');
document.getElementById('floorHexBtn').onclick = () => openFloorSelector();
document.getElementById('openChapBtn').onclick = () => { document.getElementById('floorSelectOverlay').classList.add('hidden'); openChapters(); };
document.getElementById('closeChapBtn').onclick = () => document.getElementById('chapOverlay').classList.add('hidden');
document.getElementById('closeFloorSelectBtn').onclick = () => document.getElementById('floorSelectOverlay').classList.add('hidden');
document.getElementById('listBtn').onclick = () => { renderListModal(); document.getElementById('listOverlay').classList.remove('hidden'); };
document.getElementById('closeListBtn').onclick = () => document.getElementById('listOverlay').classList.add('hidden');
document.getElementById('resetBtn').onclick = () => {
  if(confirm('確定要重置全部 11 層樓進度，從 11F（Unit 1）重新開始嗎？')){
    clearAllTimers();
    const keepMute = muted;
    S = defaultState(); S.muted = keepMute; muted = keepMute;
    ROOM_TYPES = buildFloorRooms(0); save(); updateUI();
    setStageMsg('已重置！請輸入你的名字，從 11F 劇院後台（Unit 1）重新出發！');
    openNamePrompt(() => playStory(['intro']));
  }
};
document.getElementById('endBtn').onclick = () => {
  clearAllTimers();
  const keepMute = muted;
  S = defaultState(); S.muted = keepMute; muted = keepMute;
  ROOM_TYPES = buildFloorRooms(0); save(); updateUI();
  setStageMsg('已重置！請輸入你的名字，從 11F 劇院後台（Unit 1）重新出發！');
  openNamePrompt(() => playStory(['intro']));
};

/* Restore contextual message & pending ambush cleanly on page reload */
(function restoreOnLoad(){
  function refreshStageMessage(){
    const cur = ROOM_TYPES[S.roomIdx], cfg = curCfg();
    if(S.phase === 'battle') setStageMsg(`${cur.icon} 繼續迎戰 ${cur.name}！`);
    else if(S.phase === 'supply') setStageMsg('🎁 安全補給房！答對 1 題開啟寶箱！');
    else if(S.phase === 'cleared') setStageMsg('✅ 本房已清理！點擊下方前進下一房！');
    else setStageMsg(`🚪 ${cfg.floor}F ${cfg.theme}（Unit ${curUnit().n}）· 點擊下方開始闖關！`);
  }
  function startPendingFlow(){
    const cur = ROOM_TYPES[S.roomIdx];
    const startPending = () => {
      if(S.ambushPending && S.phase === 'battle') sched(() => showAmbushAlert(cur), 200);
      // First-time story: prologue (and current floor's chapter for existing saves)
      const pending = [];
      if(!storySeen('intro')) pending.push('intro');
      if(S.floorIdx > 0 && !storySeen('f' + S.floorIdx)) pending.push('f' + S.floorIdx);
      if(pending.length) setTimeout(() => playStory(pending), 350);
    };
    if(!S.playerName){
      openNamePrompt(startPending);
    } else {
      startPending();
    }
  }
  const onCloudReady = () => {
    clearAllTimers();
    S = loadState();
    muted = !!S.muted;
    const mb = document.getElementById('muteBtn');
    if(mb) mb.textContent = muted ? '🔇' : '🔊';
    if(muted){ try{ stopBgm(); }catch(_){} }
    ROOM_TYPES = buildFloorRooms(S.floorIdx);
    refreshStageMessage();
    updateUI();
    startPendingFlow();
  };
  const onSignedOut = () => {
    clearAllTimers();
    S = defaultState();
    muted = !!S.muted;
    const mb = document.getElementById('muteBtn');
    if(mb) mb.textContent = muted ? '🔇' : '🔊';
    ROOM_TYPES = buildFloorRooms(0);
    refreshStageMessage();
    updateUI();
    try{ stopBgm(); }catch(_){}
  };
  try{
    if(window.CloudSync && typeof window.CloudSync.init === 'function'){
      window.CloudSync.init({ gameId:'flyers', saveKey:SAVE_KEY, onCloudReady, onSignedOut, isDevMode });
    }
  }catch(_){}
  refreshStageMessage();
  updateUI();
  if(!(window.CloudSync && typeof window.CloudSync.isCloudMode === 'function' && window.CloudSync.isCloudMode())){
    startPendingFlow();
  }
})();

/* 鎖定 iPad / 手機 Safari 雙指縮放、雙擊放大與桌面快捷鍵縮放 */
['gesturestart','gesturechange','gestureend'].forEach(ev => {
  document.addEventListener(ev, e => e.preventDefault(), { passive:false });
});
document.addEventListener('touchstart', e => {
  if(e.touches.length > 1) e.preventDefault();
}, { passive:false });
document.addEventListener('touchmove', e => {
  if(e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault();
}, { passive:false });
document.addEventListener('dblclick', e => e.preventDefault(), { passive:false });
document.addEventListener('wheel', e => { if(e.ctrlKey || e.metaKey) e.preventDefault(); }, { passive:false });
window.addEventListener('keydown', e => {
  if((e.ctrlKey || e.metaKey) && ['+','-','=','0'].includes(e.key)) e.preventDefault();
});

/* ===== 隱藏測試功能：連點左上 ❤️ 10 下召喚「⏭ 直接過關」按鈕 ===== */
const DEV_KEY = 'crazyElevator_devSkip';
let devTapCount = 0, devTapTimer = null;
function isDevMode(){ try{ return localStorage.getItem(DEV_KEY) === '1'; }catch(_){ return false; } }
function syncDevBtn(){ document.getElementById('devSkipBtn').classList.toggle('hidden', !isDevMode()); }
document.getElementById('heartIcon').addEventListener('click', () => {
  devTapCount++;
  clearTimeout(devTapTimer);
  devTapTimer = setTimeout(() => { devTapCount = 0; }, 2500);
  if(devTapCount >= 10){
    devTapCount = 0;
    const on = !isDevMode();
    try{ localStorage.setItem(DEV_KEY, on ? '1' : '0'); }catch(_){}
    syncDevBtn(); ensureAudio(); sfxChest();
    setStageMsg(on ? '🧪 測試模式開啟！右上角出現 ⏭，且左上角樓層可自由選關（再連點 ❤️ 10 下可關閉）' : '🧪 測試模式已關閉');
  }
});
document.getElementById('devSkipBtn').onclick = () => {
  if(transitioning || enemyActing || anyOverlayOpen()) return;
  ensureAudio();
  const cur = ROOM_TYPES[S.roomIdx], cfg = curCfg();
  if(S.phase === 'ready' || S.phase === 'cleared'){
    const nextIdx = S.phase === 'cleared' ? S.roomIdx + 1 : S.roomIdx;
    if(nextIdx < ROOM_TYPES.length){
      enterRoom(nextIdx);
    } else if(S.floorIdx < 10){
      S.storySeen = (S.storySeen || []).filter(k => k !== 'f' + (S.floorIdx + 1));
      descendToNextFloor();
    } else {
      playStory(['ending'], showGrandVictory);
    }
    return;
  }
  if(S.phase === 'supply'){
    grantSupplyReward();
    return;
  }
  // Battle phase: instant-kill current mob or boss!
  clearAllTimers();
  sfxLaser(true); beamFx = 1.0; beamUlt = true; enemyHitFx = 1.0;
  spawnBurst(cvW*0.58, cvH*0.42, '#fde047', 26);
  floatDmg = { txt:'🧪 9999 KO!', col:'#fde047', t0: performance.now() };
  S.enemyHp = 0; S.phase = 'cleared'; S.ambushPending = false;
  bossAtkCount = 0; enemyActing = false;
  if(cur.kind === 'boss'){
    sfxWin();
    updateUI();
    if(S.floorIdx < 10){
      setStageMsg(`🧪 測試擊敗 ${cfg.boss.name}！點擊前進或再按 ⏭ 搭電梯下樓！`);
      sched(() => playStory(['b' + S.floorIdx]), 700);
    } else {
      setStageMsg('🧪 測試擊敗終極主宰！播放大結局！');
      sched(() => playStory(['ending'], showGrandVictory), 700);
    }
  } else {
    S.hp = Math.min(S.maxHp, S.hp + 12);
    setStageMsg(`🧪 測試秒殺 ${cur.name}！按前進或再按 ⏭ 進下一房！`);
    updateUI();
  }
};
syncDevBtn();

requestAnimationFrame(drawStage);
