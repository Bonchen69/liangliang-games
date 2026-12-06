import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { getDatabase, ref, onValue, get, set, update, runTransaction, onDisconnect } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-database.js';

const fb = initializeApp({
  apiKey: 'AIzaSyAwRxF_MwhZHg-KfVrv5pMIsjjOd03u4d8',
  authDomain: 'liangliang-games-2026.firebaseapp.com',
  databaseURL: 'https://liangliang-games-2026-default-rtdb.firebaseio.com',
  projectId: 'liangliang-games-2026',
  appId: '1:770744772965:web:782eea9cf105f364d5d98c'
});
const auth = getAuth(fb);
const db = getDatabase(fb);

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const LS = {
  get: k => { try { return localStorage.getItem('gab_' + k); } catch { return null; } },
  set: (k, v) => { try { v == null ? localStorage.removeItem('gab_' + k) : localStorage.setItem('gab_' + k, v); } catch { } }
};
let offset = 0;
const now = () => Date.now() + offset;
const toast = (t, ms = 2600) => { const el = $('toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, ms); };
const show = id => ['home', 'lobby', 'game'].forEach(s => $(s).hidden = s !== id);

const enc = s => btoa([...s].map((c, i) => String.fromCharCode(c.charCodeAt(0) + 17 + i * 3)).join('') + '|' + Math.random().toString(36).slice(2, 8));
const dec = e => { try { return [...atob(e).split('|')[0]].map((c, i) => String.fromCharCode(c.charCodeAt(0) - 17 - i * 3)).join(''); } catch { return ''; } };
const genSecret = d => shuffle([...'0123456789']).slice(0, d).join('');
function scoreAB(g, s) { let a = 0, b = 0; for (let i = 0; i < g.length; i++) { if (g[i] === s[i]) a++; else if (s.includes(g[i])) b++; } return { a, b }; }

/* ---------- penalties & voice lines ---------- */
const ACTS = {
  adult: ['喝一口 🍺', '喝一口 🍺', '喝一口 🍺', '乾杯！🍻', '指定別人喝一口 👉🍺'],
  kid: ['做鬼臉 10 秒 😜', '伏地挺身 5 下 💪', '學一種動物叫（大家指定）🐮', '讓別人彈額頭一下 👆', '原地轉 3 圈 🌀', '青蛙跳 5 下 🐸', '用屁股寫自己的名字 🍑', '學機器人說一句話 🤖', '單腳站 10 秒 🦩', '大聲說三次「我是猜數字小天才」📣']
};
const TAUNT = {
  kid: ['快一點啦，蝸牛都要超車了！', '你是在想晚餐吃什麼嗎？', '大腦加油，轉起來轉起來！', '時間一直跑，你一直想～', '再不猜，數字都要睡著了！', '我數到三喔，一、二……還沒好？', '隊友都在打哈欠了！', '你是不是在跟數字玩捉迷藏？', '答案就在你腦袋裡，快挖出來！', '時鐘先生在偷笑喔！', '要不要請恐龍來幫你猜？', '烏龜都已經猜完了耶！'],
  adult: ['這速度，啤酒都退冰了。', '你在等酒醒嗎？', '再拖下去，下一杯就是你的。', '想這麼久，答案寫在杯底嗎？', '大家杯子都倒好了，就等你。', '你是來喝酒的，還是來猜數字的？', '這麼猶豫，難怪每次都是你在喝。', '腦袋是不是已經先醉了？', '再想下去，我先幫你倒酒囉。', '快點，啤酒都要沒氣了！', '猜錯沒關係，反正你酒量好。', '你的腦細胞今天請假嗎？']
};

/* ---------- voice ---------- */
let voiceOn = false, muted = LS.get('mute') === '1';
function pickVoice() { const vs = speechSynthesis.getVoices() || []; return vs.find(v => /zh[-_]TW/i.test(v.lang)) || vs.find(v => /zh[-_](HK|Hant)/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null; }
function speak(text, interrupt = true) {
  try {
    if (!voiceOn || muted || !text || !('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, ''));
    const v = pickVoice(); if (v) u.voice = v; u.lang = v ? v.lang : 'zh-TW'; u.rate = 1.08; u.pitch = 1.1;
    if (interrupt) speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch { }
}
const busy = () => { try { return speechSynthesis.speaking || speechSynthesis.pending; } catch { return false; } };
function unlockVoice() {
  if (voiceOn) return; voiceOn = true;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch { }
  paintSound();
}
function paintSound() {
  const b = $('soundBtn');
  if (!voiceOn) { b.className = 'sound off'; b.textContent = '🔈 點我開聲音'; }
  else if (muted) { b.className = 'sound'; b.textContent = '🔇 已靜音'; }
  else { b.className = 'sound'; b.textContent = '🔊 聲音開'; }
}
$('soundBtn').onclick = () => { if (!voiceOn) { unlockVoice(); speak('聲音開了！準備被嗆吧！'); return; } muted = !muted; LS.set('mute', muted ? '1' : '0'); if (muted) try { speechSynthesis.cancel(); } catch { } paintSound(); };
document.addEventListener('touchend', unlockVoice, { once: true, capture: true });
document.addEventListener('click', unlockVoice, { once: true, capture: true });

let wake = null;
async function keepAwake(on) {
  try {
    if (on && !wake && 'wakeLock' in navigator && document.visibilityState === 'visible') { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); }
    if (!on && wake) { await wake.release(); wake = null; }
  } catch { }
}

/* ---------- state ---------- */
let uid = null, code = null, room = null, unsubRoom = null, discRef = null;
const G = () => room && room.game;
const P = () => (room && room.players) || {};
const nameOf = u => (P()[u] && P()[u].name) || (room && room.names && room.names[u]) || '（離開了）';
const isHost = () => room && room.hostUid === uid;
const secret = () => dec((room && room.secret) || '');

onValue(ref(db, '.info/serverTimeOffset'), s => offset = s.val() || 0);
window.__gab = { get room() { return room; }, get uid() { return uid; }, secret, now };

/* ---------- boot ---------- */
$('nameIn').value = LS.get('name') || '';
const qsRoom = new URLSearchParams(location.search).get('room');
if (qsRoom) $('codeIn').value = qsRoom.replace(/\D/g, '').slice(0, 4);
show('home');
onAuthStateChanged(auth, async user => {
  if (!user) return;
  uid = user.uid;
  const saved = LS.get('room');
  if (saved) {
    try {
      const s = await get(ref(db, `rooms/${saved}/players/${uid}`));
      if (s.exists()) { enterRoom(saved); return; }
    } catch { }
    LS.set('room', null);
  }
});
signInAnonymously(auth).catch(e => { $('err').textContent = '連線失敗，請檢查網路後重新整理。(' + e.code + ')'; });

function needName() {
  const n = $('nameIn').value.trim().slice(0, 12);
  if (!n) { $('err').textContent = '先輸入你的名字喔'; $('nameIn').focus(); return null; }
  LS.set('name', n); return n;
}
$('createBtn').onclick = async () => {
  const name = needName(); if (!name || !uid) return;
  $('createBtn').disabled = true; $('err').textContent = '';
  try {
    for (let t = 0; t < 10; t++) {
      const c = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
      const ex = await get(ref(db, `rooms/${c}/hostUid`));
      if (ex.exists()) continue;
      await set(ref(db, `rooms/${c}`), {
        hostUid: uid, createdAt: now(),
        settings: { digits: 4, timer: 45, penalty: 'kid', mode: 'team' },
        players: { [uid]: { name, joinedAt: now(), online: true, seen: now() } }
      });
      enterRoom(c); return;
    }
    $('err').textContent = '房號產生失敗，再試一次';
  } catch (e) { $('err').textContent = '開房失敗：' + e.message; }
  finally { $('createBtn').disabled = false; }
};
$('joinBtn').onclick = async () => {
  const name = needName(); if (!name || !uid) return;
  const c = $('codeIn').value.replace(/\D/g, '');
  if (c.length !== 4) { $('err').textContent = '房號是 4 位數字'; return; }
  $('joinBtn').disabled = true; $('err').textContent = '';
  try {
    const s = await get(ref(db, `rooms/${c}`));
    if (!s.exists()) { $('err').textContent = '找不到這個房間，房號對嗎？'; return; }
    const r = s.val();
    if (r.kicked && r.kicked[uid]) { $('err').textContent = '你被房主請出這個房間了'; return; }
    const ps = r.players || {};
    let n = name; const taken = new Set(Object.entries(ps).filter(([k]) => k !== uid).map(([, p]) => p.name));
    for (let i = 2; taken.has(n); i++) n = name.slice(0, 10) + i;
    await set(ref(db, `rooms/${c}/players/${uid}`), { name: n, joinedAt: (ps[uid] && ps[uid].joinedAt) || now(), online: true, seen: now() });
    enterRoom(c);
  } catch (e) { $('err').textContent = '加入失敗：' + e.message; }
  finally { $('joinBtn').disabled = false; }
};

function enterRoom(c) {
  code = c; LS.set('room', c);
  if (unsubRoom) unsubRoom();
  const me = ref(db, `rooms/${c}/players/${uid}`);
  discRef = onDisconnect(ref(db, `rooms/${c}/players/${uid}/online`));
  unsubRoom = onValue(ref(db, `rooms/${c}`), s => {
    room = s.val();
    if (!room) { leaveLocal('房間已經關掉了'); return; }
    if (!room.players || !room.players[uid]) { leaveLocal(room.kicked && room.kicked[uid] ? '你被房主請出房間了' : '你已離開房間'); return; }
    render();
  }, e => leaveLocal('讀取房間失敗：' + e.message));
  presenceUnsub && presenceUnsub();
  presenceUnsub = onValue(ref(db, '.info/connected'), s => {
    if (s.val() === true && code === c) { discRef.set(false).catch(() => { }); update(me, { online: true, seen: now() }).catch(() => { }); }
  });
}
let presenceUnsub = null;
function leaveLocal(msg) {
  if (unsubRoom) unsubRoom(); unsubRoom = null;
  if (presenceUnsub) presenceUnsub(); presenceUnsub = null;
  if (discRef) discRef.cancel().catch(() => { }); discRef = null;
  room = null; code = null; LS.set('room', null); keepAwake(false);
  $('penOv').hidden = true; $('flashOv').hidden = true;
  show('home'); if (msg) $('err').textContent = msg;
}
$('leaveBtn').onclick = async () => {
  if (isHost()) {
    if (!confirm('你是房主，離開會關掉整個房間，確定嗎？')) return;
    await set(ref(db, `rooms/${code}`), null).catch(() => { });
  } else {
    if (!confirm('確定離開房間？')) return;
    await set(ref(db, `rooms/${code}/players/${uid}`), null).catch(() => { });
  }
  leaveLocal('');
};

/* ---------- lobby ---------- */
const joinUrl = () => location.origin + location.pathname + '?room=' + code;
let qrFor = null;
function renderLobby() {
  show('lobby');
  const host = isHost(), st = room.settings || {};
  $('lobbyCode').textContent = code;
  if (qrFor !== code) {
    qrFor = code;
    try { const q = qrcode(0, 'M'); q.addData(joinUrl()); q.make(); $('qr').innerHTML = q.createImgTag(6, 8, '掃描加入房間'); } catch { $('qr').textContent = joinUrl(); }
  }
  const ps = Object.entries(P()).sort((a, b) => a[1].joinedAt - b[1].joinedAt);
  $('pcount').textContent = ps.length + ' 人';
  $('plist').innerHTML = ps.map(([k, p]) => `<li><span class="dot ${p.online ? 'on' : ''}"></span><span class="nm">${esc(p.name)}${k === room.hostUid ? ' 👑' : ''}${k === uid ? ' <small>(你)</small>' : ''}</span>${host && k !== uid ? `<button class="kick danger" data-kick="${k}">請出</button>` : ''}</li>`).join('');
  $('lobbyHint').textContent = ps.length < 2 ? '至少要 2 個人才能開始，叫大家掃 QR Code 加入！' : (st.mode === 'team' ? `會隨機分成 ${Math.floor(ps.length / 2)} 隊${ps.length % 2 ? '（有一隊 3 人）' : ''}` : '');
  const seg = (id, v) => $(id).querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.v == v); b.disabled = !host; });
  seg('segMode', st.mode); seg('segDigits', st.digits); seg('segPen', st.penalty);
  $('tVal').textContent = st.timer + ' 秒'; $('tMinus').disabled = $('tPlus').disabled = !host;
  $('hostOnly').textContent = host ? '' : '（房主設定）';
  $('modeDesc').textContent = st.mode === 'team'
    ? '隨機兩人一隊，每回合重抽主攻和助攻。主攻先自己猜（不能討論），助攻看了結果再幫忙猜。大家的結果都公開。主攻每回合可以「指認」一次。'
    : '每個人自己猜，看不到別人的結果，最少次猜中的人贏（同一回合猜中算平手）。';
  $('startBtn').hidden = !host; $('startBtn').disabled = ps.length < 2;
  $('leaveBtn').textContent = host ? '關閉房間' : '離開房間';
}
$('plist').onclick = e => { const k = e.target.dataset.kick; if (k) kick(k); };
$('gplist').onclick = e => { const k = e.target.dataset.kick; if (k) kick(k); };
const setSetting = (k, v) => isHost() && update(ref(db, `rooms/${code}/settings`), { [k]: v });
$('segMode').onclick = e => e.target.dataset.v && setSetting('mode', e.target.dataset.v);
$('segDigits').onclick = e => e.target.dataset.v && setSetting('digits', +e.target.dataset.v);
$('segPen').onclick = e => e.target.dataset.v && setSetting('penalty', e.target.dataset.v);
$('tMinus').onclick = () => setSetting('timer', Math.max(15, room.settings.timer - 5));
$('tPlus').onclick = () => setSetting('timer', Math.min(180, room.settings.timer + 5));
$('copyBtn').onclick = () => { navigator.clipboard?.writeText(code).then(() => toast('已複製房號 ' + code)).catch(() => toast('房號：' + code)); };
$('shareBtn').onclick = () => { const u = joinUrl(); if (navigator.share) navigator.share({ title: '來玩幾A幾B！', text: '房號 ' + code, url: u }).catch(() => { }); else navigator.clipboard?.writeText(u).then(() => toast('已複製連結')); };

async function kick(k) {
  if (!isHost() || !confirm(`確定請 ${nameOf(k)} 離開？`)) return;
  await update(ref(db, `rooms/${code}`), { [`players/${k}`]: null, [`kicked/${k}`]: true, [`names/${k}`]: nameOf(k) }).catch(e => toast('失敗：' + e.message));
}

/* ---------- game engine (runs inside transactions) ---------- */
function teamsOf(ps, mode) {
  if (mode === 'duel') return ps.map(u => [u]);
  const s = shuffle(ps), teams = [];
  for (let i = 0; i + 1 < s.length; i += 2) teams.push([s[i], s[i + 1]]);
  if (s.length % 2) teams[Math.floor(Math.random() * teams.length)].push(s[s.length - 1]);
  return teams;
}
function buildOrder(g) {
  const ps = P(), T = g.teams.length, start = (g.round - 1) % T, order = [];
  for (let k = 0; k < T; k++) {
    const ti = (start + k) % T;
    shuffle(g.teams[ti].filter(u => ps[u])).forEach((u, i) => order.push({ uid: u, team: ti, role: g.mode === 'duel' ? 'solo' : (i === 0 ? 'main' : 'assist'), claimed: false }));
  }
  return order;
}
function beginTurnAt(g, i) {
  const ps = P();
  while (i < g.order.length && !ps[g.order[i].uid]) i++;
  g.idx = i; g.turnSeq = (g.turnSeq || 0) + 1; g.turnStart = now();
  if (i >= g.order.length) endRound(g);
}
const advance = g => beginTurnAt(g, g.idx + 1);
function actsFor(n, ver) { const out = []; for (let i = 0; i < n; i++) out.push(pick(ACTS[ver])); return out; }
function buildPen(items, ver) {
  return Object.entries(items).map(([u, why]) => ({ uid: u, name: nameOf(u), why, acts: actsFor(why.length, ver) }));
}
function addTotals(g, list) { g.totals = g.totals || {}; list.forEach(x => g.totals[x.uid] = (g.totals[x.uid] || 0) + x.acts.length); }
function endRound(g) {
  const r = g.round, items = {}, ps = P();
  const add = (u, w) => { if (ps[u]) (items[u] = items[u] || []).push(w); };
  (g.rp || []).filter(x => x.r === r).forEach(x => add(x.uid, x.why));
  const gs = (g.log || []).filter(e => e.k === 'g' && e.r === r);
  const sc = {}; gs.forEach(e => sc[e.uid] = 2 * e.a + e.b);
  if (gs.length >= 2) {
    const min = Math.min(...Object.values(sc));
    Object.keys(sc).forEach(u => sc[u] === min && add(u, g.mode === 'duel' ? '本回合分數最低' : `本回合分數最低（${min} 分）`));
  }
  gs.forEach(e => { if (e.a === 0 && e.b === 0) add(e.uid, '0A0B 完全沒中'); if (e.rep) add(e.uid, '猜的數字有重複'); });
  g.stats = g.stats || {};
  g.order.forEach(o => {
    if (!ps[o.uid]) return;
    const st = g.stats[o.uid] = g.stats[o.uid] || { best: -1, stall: 0 };
    const s = sc[o.uid];
    if (s !== undefined && s > st.best) { st.best = s; st.stall = 0; }
    else if (++st.stall >= 3) { add(o.uid, '連續 3 回合沒進步'); st.stall = 0; }
  });
  if (g.mode === 'team') {
    g.teams.forEach((_, ti) => {
      const m = g.order.find(o => o.team === ti && o.role === 'main');
      if (!m || sc[m.uid] === undefined) return;
      if (g.order.some(o => o.team === ti && o.role === 'assist' && sc[o.uid] !== undefined && sc[o.uid] > sc[m.uid])) add(m.uid, '助攻分數比主攻高');
    });
  }
  if (g.mode === 'duel' && g.winners && g.winners.length) { finishGame(g, g.winners, items); return; }
  g.pen = { r, list: buildPen(items, g.penalty) };
  addTotals(g, g.pen.list);
  g.penSeq = (g.penSeq || 0) + 1;
  g.status = 'roundEnd';
}
function finishGame(g, winners, roundItems) {
  const r = g.round, ps = P(), all = g.teams.flat().filter(u => ps[u]);
  const items = roundItems || {};
  const add = (u, w) => { if (ps[u]) (items[u] = items[u] || []).push(w); };
  if (!roundItems) (g.rp || []).filter(x => x.r === r).forEach(x => add(x.uid, x.why));
  let losers;
  if (g.mode === 'team' && g.teams.length > 1) { const wt = new Set(winners.map(w => g.teams.findIndex(t => t.includes(w)))); losers = all.filter(u => !wt.has(g.teams.findIndex(t => t.includes(u)))); }
  else losers = all.filter(u => !winners.includes(u));
  losers.forEach(u => add(u, '別人猜中了，你輸了'));
  g.final = buildPen(items, g.penalty);
  addTotals(g, g.final);
  g.winners = winners; g.picker = winners[0]; g.double = null;
  g.status = 'ended'; g.endedAt = now(); g.penSeq = (g.penSeq || 0) + 1;
}
const tx = fn => runTransaction(ref(db, `rooms/${code}/game`), g => { if (!g) return g; return fn(g); }, { applyLocally: false })
  .catch(e => { toast('同步失敗：' + e.message); });

async function startGame() {
  if (!isHost()) return;
  const ps = Object.entries(P()).sort((a, b) => a[1].joinedAt - b[1].joinedAt).map(([k]) => k);
  if (ps.length < 2) return toast('至少要 2 個人');
  const st = room.settings, prev = G();
  const g = { status: 'turn', gid: ((prev && prev.gid) || 0) + 1, mode: st.mode, digits: st.digits, timer: st.timer, penalty: st.penalty, round: 1, teams: teamsOf(ps, st.mode), turnSeq: 0, idx: 0 };
  g.order = buildOrder(g);
  beginTurnAt(g, 0);
  await update(ref(db, `rooms/${code}`), { secret: enc(genSecret(st.digits)), game: g }).catch(e => toast('開始失敗：' + e.message));
}
$('startBtn').onclick = startGame;

function submitGuess(guess, seq) {
  return tx(g => {
    const o = g.order && g.order[g.idx];
    if (g.status !== 'turn' || !o || o.uid !== uid || g.turnSeq !== seq) return;
    const s = secret(); if (s.length !== g.digits) return;
    const { a, b } = scoreAB(guess, s);
    g.log = g.log || [];
    g.log.push({ k: 'g', r: g.round, uid, team: o.team, role: o.role, g: guess, a, b, rep: new Set(guess).size !== guess.length, t: now() });
    if (a === g.digits) {
      if (g.mode === 'team') { finishGame(g, [uid], null); return g; }
      g.winners = (g.winners || []).concat(uid);
    }
    advance(g); return g;
  });
}
function canClaim(g) {
  const o = g && g.order && g.order[g.idx];
  if (!o || g.mode !== 'team' || g.status !== 'turn' || o.uid !== uid) return { ok: false, why: '' };
  if (o.role !== 'main') return { ok: false, why: '只有主攻可以指認' };
  if (o.claimed) return { ok: false, why: '這回合已經指認過了' };
  if (!(g.log || []).some(e => e.k === 'g' && e.team === o.team && e.a > 0)) return { ok: false, why: '你們隊還沒出現過 A，還不能指認' };
  return { ok: true, why: '' };
}
function claim(pos, d, seq) {
  return tx(g => {
    if (g.turnSeq !== seq || !canClaim(g).ok) return;
    const o = g.order[g.idx]; g.revealed = g.revealed || {};
    if (g.revealed['p' + pos] != null) return;
    const ok = secret()[pos] === d;
    g.log = g.log || []; g.log.push({ k: 'c', r: g.round, uid, team: o.team, pos, d, ok, t: now() });
    o.claimed = true;
    const ps = P(); let targets;
    if (ok) targets = g.teams.length > 1 ? g.teams.flatMap((t, i) => i === o.team ? [] : t) : g.order.filter(x => x.team === o.team && x.role === 'assist').map(x => x.uid);
    else targets = g.teams.length > 1 ? g.teams[o.team].slice() : [uid];
    targets = targets.filter(u => ps[u]);
    g.rp = g.rp || [];
    targets.forEach(u => g.rp.push({ r: g.round, uid: u, why: ok ? `${nameOf(uid)} 指認成功（第${pos + 1}位是${d}）` : `指認失敗（第${pos + 1}位不是${d}）` }));
    if (ok) g.revealed['p' + pos] = d;
    g.flash = { seq: ((g.flash && g.flash.seq) || 0) + 1, ok, by: uid, pos, d, uids: targets, at: now() };
    return g;
  });
}
function timeoutTurn(seq) {
  return tx(g => {
    if (g.status !== 'turn' || g.turnSeq !== seq || now() < g.turnStart + g.timer * 1000) return;
    const o = g.order[g.idx]; if (!o) return;
    g.log = g.log || []; g.log.push({ k: 't', r: g.round, uid: o.uid, team: o.team, role: o.role, t: now() });
    g.rp = g.rp || []; g.rp.push({ r: g.round, uid: o.uid, why: '時間到還沒猜' });
    advance(g); return g;
  });
}
function skipTurn(seq, reason) {
  return tx(g => {
    if (g.status !== 'turn' || g.turnSeq !== seq) return;
    const o = g.order[g.idx]; if (!o) return;
    g.log = g.log || []; g.log.push({ k: 's', r: g.round, uid: o.uid, team: o.team, role: o.role, why: reason, t: now() });
    advance(g); return g;
  });
}
function nextRound() {
  const seq = G().penSeq;
  return tx(g => {
    if (g.status !== 'roundEnd' || g.penSeq !== seq) return;
    g.round++; g.status = 'turn'; g.order = buildOrder(g);
    if (!g.order.length) { g.status = 'ended'; g.winners = []; return g; }
    beginTurnAt(g, 0); return g;
  });
}
function pickDouble(u) {
  return tx(g => {
    if (g.status !== 'ended' || g.picker !== uid || g.double) return;
    g.double = { uid: u, name: nameOf(u), acts: actsFor(2, g.penalty) };
    g.totals = g.totals || {}; g.totals[u] = (g.totals[u] || 0) + 2;
    return g;
  });
}
$('skipBtn').onclick = () => { const g = G(); if (g && g.status === 'turn' && confirm(`跳過 ${nameOf(g.order[g.idx].uid)}？（不罰）`)) skipTurn(g.turnSeq, '房主跳過'); };
$('endBtn').onclick = () => { if (confirm('確定結束這局？會公開答案。')) tx(g => { if (g.status === 'ended') return; g.status = 'ended'; g.winners = []; g.final = []; g.endedAt = now(); return g; }); };

/* ---------- referee loop: host first, everyone else is a fallback ---------- */
function refereeRank() {
  const ps = P();
  if (uid === room.hostUid) return 0;
  const hostOn = ps[room.hostUid] && ps[room.hostUid].online;
  const online = Object.entries(ps).filter(([, p]) => p.online).sort((a, b) => a[1].joinedAt - b[1].joinedAt).map(([k]) => k);
  if (!hostOn && online[0] === uid) return 1;
  return 2;
}
const hostAway = () => { const h = P()[room.hostUid]; return !h || !h.online; };
let tried = {};
function refTick() {
  const g = G(); if (!g || g.status !== 'turn' || !g.order) return;
  const o = g.order[g.idx]; if (!o) return;
  const rank = refereeRank();
  if (!P()[o.uid]) { if (rank < 2 && tried['s' + g.turnSeq] !== 1) { tried['s' + g.turnSeq] = 1; skipTurn(g.turnSeq, '玩家離開'); } return; }
  const lag = rank === 0 ? 400 : o.uid === uid ? 1200 : rank === 1 ? 1500 : 5000;
  if (now() > g.turnStart + g.timer * 1000 + lag && (tried['t' + g.turnSeq] || 0) < now() - 3000) { tried['t' + g.turnSeq] = now(); timeoutTurn(g.turnSeq); }
}

/* ---------- game UI ---------- */
let typed = '', typedSeq = -1, claimPos = null, claimDigit = null, lastSpokenSeq = -1, warned = {}, nextTaunt = 0, lastPenSeq = null, lastFlashSeq = null, lastGid = null;
const roleName = r => r === 'main' ? '主攻' : r === 'assist' ? '助攻' : '';
const roleChip = r => r === 'main' ? '<span class="chip main">主攻</span>' : r === 'assist' ? '<span class="chip assist">助攻</span>' : '';
const teamLabel = (g, ti) => g.mode === 'duel' ? '' : `第${ti + 1}隊`;

function buildPad() {
  $('pad').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}">${n}</button>`).join('') + '<button class="fn" data-n="clr">清除</button><button data-n="0">0</button><button class="fn" data-n="del">⌫</button>';
  $('claimPad').innerHTML = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-d="${n}" style="min-height:52px;font-size:24px">${n}</button>`).join('');
}
buildPad();
$('pad').onclick = e => {
  const n = e.target.dataset.n; const g = G(); if (n == null || !g) return;
  if (n === 'clr') typed = ''; else if (n === 'del') typed = typed.slice(0, -1); else if (typed.length < g.digits) typed += n;
  paintSlots();
};
function paintSlots() {
  const g = G(); if (!g) return;
  const d = g.digits, cnt = {}; [...typed].forEach(c => cnt[c] = (cnt[c] || 0) + 1);
  $('slots').innerHTML = Array.from({ length: d }, (_, i) => `<span class="${typed[i] && cnt[typed[i]] > 1 ? 'dup' : ''}">${typed[i] ?? ''}</span>`).join('');
  $('padWarn').textContent = Object.values(cnt).some(v => v > 1) ? '⚠️ 數字重複會被罰喔！' : '';
  $('sendBtn').disabled = typed.length !== d;
}
$('sendBtn').onclick = async () => {
  const g = G(); if (!g || typed.length !== g.digits) return;
  const guess = typed; $('sendBtn').disabled = true;
  await submitGuess(guess, typedSeq);
};
$('claimBtn').onclick = () => { const g = G(); if (!canClaim(g).ok) return; claimPos = null; claimDigit = null; $('claimPanel').hidden = false; $('claimBtn').hidden = true; paintClaim(); };
$('claimCancel').onclick = () => { $('claimPanel').hidden = true; $('claimBtn').hidden = false; };
$('claimPos').onclick = e => { if (e.target.dataset.p != null && !e.target.disabled) { claimPos = +e.target.dataset.p; paintClaim(); } };
$('claimPad').onclick = e => { if (e.target.dataset.d != null) { claimDigit = e.target.dataset.d; paintClaim(); } };
$('claimGo').onclick = async () => {
  if (claimPos == null || claimDigit == null) return;
  if (!confirm(`確定指認「第${claimPos + 1}位是 ${claimDigit}」？錯了你們隊要罰喔！`)) return;
  $('claimPanel').hidden = true; $('claimBtn').hidden = false;
  await claim(claimPos, claimDigit, typedSeq);
};
function paintClaim() {
  const g = G(); const rv = g.revealed || {};
  $('claimPos').innerHTML = Array.from({ length: g.digits }, (_, i) => `<button data-p="${i}" class="${claimPos === i ? 'on' : ''}" ${rv['p' + i] != null ? 'disabled' : ''}>第${i + 1}位</button>`).join('');
  $('claimPad').querySelectorAll('button').forEach(b => b.style.background = b.dataset.d === claimDigit ? '#f6c445' : '#fff');
  $('claimGo').disabled = claimPos == null || claimDigit == null;
}

function render() {
  const g = G();
  if (!g || g.status === 'lobby') { $('penOv').hidden = true; $('flashOv').hidden = true; keepAwake(false); renderLobby(); return; }
  show('game'); keepAwake(true);
  if (lastGid !== g.gid) { lastGid = g.gid; tried = {}; warned = {}; lastSpokenSeq = -1; lastPenSeq = g.penSeq ?? null; lastFlashSeq = g.flash ? g.flash.seq : null; if (g.status === 'turn' && g.round === 1 && g.idx === 0) announceStart(g); }
  const host = isHost(), mine = g.status === 'turn' && g.order[g.idx] && g.order[g.idx].uid === uid;
  $('gCode').textContent = code; $('gRound').textContent = `第 ${g.round} 回合`;
  $('gMode').textContent = (g.mode === 'team' ? '🤝 合作對抗' : '⚔️ 對戰') + ' · ' + (g.penalty === 'adult' ? '🍺 大人版' : '🧒 親子版') + ' · ' + g.digits + '位數';
  // turn card
  const o = g.order && g.order[g.idx];
  const myOrder = g.order && g.order.find(x => x.uid === uid);
  const inGame = g.teams.flat().includes(uid);
  if (g.status === 'turn' && o) {
    $('turnCard').className = 'card turn' + (mine ? ' mine' : '');
    const tl = teamLabel(g, o.team);
    $('turnWho').innerHTML = mine
      ? `<div class="who">輪到你了！${roleChip(o.role)}</div><div class="hint">${o.role === 'main' ? '主攻：自己決定，不能討論 🤐' : o.role === 'assist' ? '助攻：看主攻的結果來幫忙猜 💡' : '自己猜，別人看不到你的結果 🙈'}</div>`
      : `<div class="muted">${tl} ${roleName(o.role)}</div><div class="who">等 ${esc(nameOf(o.uid))} 猜…</div>${myOrder ? `<div class="muted">你這回合是 ${teamLabel(g, myOrder.team)} ${roleName(myOrder.role)}</div>` : inGame ? '' : '<div class="muted">你是觀眾，下一局才會加入</div>'}`;
    $('orderChips').innerHTML = g.order.map((x, i) => `<span class="chip ${x.role} ${i === g.idx ? 'now' : ''} ${i < g.idx ? 'done' : ''}">${i < g.idx ? '✓ ' : ''}${esc(nameOf(x.uid))}</span>`).join('');
    $('timer').parentElement.querySelectorAll('.timer,.timebar').forEach(el => el.hidden = false);
  } else {
    $('turnCard').className = 'card turn';
    $('turnWho').innerHTML = `<div class="who">${g.status === 'ended' ? '遊戲結束' : '回合結束'}</div>${g.status === 'ended' ? '<button id="reopenEnd" class="gold">看結果／再來一局</button>' : ''}`;
    const ro = $('reopenEnd'); if (ro) ro.onclick = () => { endClosed = null; render(); };
    $('orderChips').innerHTML = '';
    $('timer').hidden = true; $('timebar').hidden = true;
  }
  // input
  $('inputCard').hidden = !mine;
  if (mine && typedSeq !== g.turnSeq) { typed = ''; typedSeq = g.turnSeq; $('claimPanel').hidden = true; $('claimBtn').hidden = false; try { scrollTo({ top: 0, behavior: 'smooth' }); } catch { } }
  if (mine) {
    paintSlots();
    $('claimBox').hidden = g.mode !== 'team' || o.role !== 'main';
    const cc = canClaim(g); $('claimBtn').disabled = !cc.ok; $('claimWhy').textContent = cc.why;
    if (!$('claimPanel').hidden) paintClaim();
  }
  // revealed
  const rv = g.revealed || {}, claims = (g.log || []).filter(e => e.k === 'c');
  $('revealCard').hidden = g.mode !== 'team' || !claims.length;
  $('reveal').innerHTML = Array.from({ length: g.digits }, (_, i) => `<span class="${rv['p' + i] != null ? 'k' : ''}">${rv['p' + i] ?? '?'}</span>`).join('');
  $('nots').textContent = claims.filter(c => !c.ok).map(c => `第${c.pos + 1}位不是${c.d}`).join('、');
  renderTeams(g);
  // board
  const tot = g.totals || {};
  $('board').innerHTML = g.teams.flat().map(u => `<span>${esc(nameOf(u))} <b>${tot[u] || 0}</b></span>`).join('');
  // host
  $('hostCard').hidden = !host;
  if (host) $('gplist').innerHTML = Object.entries(P()).filter(([k]) => k !== uid).map(([k, p]) => `<li><span class="dot ${p.online ? 'on' : ''}"></span><span class="nm">${esc(p.name)}</span><button class="kick danger" data-kick="${k}">請出</button></li>`).join('');
  $('skipBtn').disabled = g.status !== 'turn';
  renderOverlays(g);
  if (mine) $('flashOv').hidden = true;
  tick();
}

function entryHtml(g, e, showName = true) {
  const nm = showName ? esc(nameOf(e.uid)) : '';
  if (e.k === 'g') return `<li><span class="r">R${e.r}</span><span class="n">${nm} ${roleChip(e.role)}</span><span class="g">${esc(e.g)}</span><span class="ab ${e.a === g.digits ? 'win' : ''}">${e.a === g.digits ? '🎉 全中' : `${e.a}A${e.b}B`}</span></li>`;
  if (e.k === 'c') return `<li class="claim"><span class="r">R${e.r}</span><span class="n">🎯 ${nm} 指認 第${e.pos + 1}位是 ${e.d}</span><span class="ab">${e.ok ? '✅ 對' : '❌ 錯'}</span></li>`;
  if (e.k === 't') return `<li class="to"><span class="r">R${e.r}</span><span class="n">⏰ ${nm} 超時</span><span class="ab">—</span></li>`;
  if (e.k === 's') return `<li class="to"><span class="r">R${e.r}</span><span class="n">⏭ ${nm} ${esc(e.why || '跳過')}</span><span class="ab">—</span></li>`;
  return '';
}
function renderTeams(g) {
  const log = g.log || [], open = g.status === 'ended';
  if (g.mode === 'duel') {
    const mineLog = log.filter(e => e.uid === uid);
    let html = '';
    if (g.teams.flat().includes(uid)) html += `<div class="card team"><h3>🙈 我的紀錄</h3><ul class="log">${mineLog.map(e => entryHtml(g, e, false)).join('') || '<li class="muted">還沒猜</li>'}</ul></div>`;
    html += g.teams.map(t => t[0]).filter(u => open || u !== uid).map(u => {
      const L = log.filter(e => e.uid === u);
      return `<div class="card team"><h3>${esc(nameOf(u))} <span class="chip">猜了 ${L.filter(e => e.k === 'g').length} 次</span></h3>${open ? `<ul class="log">${L.map(e => entryHtml(g, e, false)).join('')}</ul>` : '<div class="muted">結果藏起來了，遊戲結束才公開</div>'}</div>`;
    }).join('');
    $('teams').innerHTML = html; return;
  }
  $('teams').innerHTML = g.teams.map((t, ti) => {
    const roles = {}; (g.order || []).forEach(o => { if (o.team === ti) roles[o.uid] = o.role; });
    const L = log.filter(e => e.team === ti).slice().reverse();
    const mineT = t.includes(uid);
    return `<div class="card team" ${mineT ? 'style="border-color:#125a47;border-width:2px"' : ''}><h3>第${ti + 1}隊${mineT ? '（你的隊）' : ''}：${t.map(u => `${esc(nameOf(u))}${roleChip(roles[u])}`).join(' ')}</h3><ul class="log">${L.map(e => entryHtml(g, e)).join('') || '<li class="muted">還沒有紀錄</li>'}</ul></div>`;
  }).join('');
}

function penList(list, ver) {
  return `<ul class="pen">${list.map(p => `<li class="${p.uid === uid ? 'mine' : ''}"><div class="pn">${esc(p.name)}${p.uid === uid ? '（你）' : ''}</div><div class="act">${p.acts.map(esc).join('、')}</div><div class="why">原因：${p.why.map(esc).join('；')}</div></li>`).join('')}</ul>${ver === 'adult' && list.length ? '<div class="water">💧 不想喝酒的人可以喝水代替</div>' : ''}`;
}
function renderOverlays(g) {
  const ps = P(), host = isHost(), canNext = host || hostAway();
  if (g.status === 'roundEnd' && g.pen) {
    const list = g.pen.list || [], me = list.some(p => p.uid === uid);
    $('penCard').className = 'pcard';
    const gs = (g.log || []).filter(e => e.k === 'g' && e.r === g.round);
    const summary = g.mode === 'team' ? `<div class="board" style="justify-content:center;margin:6px 0">${gs.map(e => `<span>${esc(nameOf(e.uid))} ${e.a}A${e.b}B = ${2 * e.a + e.b}分</span>`).join('')}</div>` : '';
    $('penCard').innerHTML = `<div class="muted">第 ${g.round} 回合結束</div><div class="big">${g.penalty === 'adult' ? '🍺' : '😈'} 懲罰時間！</div>${me ? '<div class="me">你要被罰！</div>' : ''}${summary}${list.length ? penList(list, g.penalty) : '<p>這回合大家都很強，沒人被罰！</p>'}<p class="muted">計分：A = 2 分，B = 1 分</p>${canNext ? '<button id="nextBtn" class="primary">▶️ 下一回合</button>' : '<p class="muted">罰完了等房主按「下一回合」</p>'}`;
    $('penOv').hidden = false;
    const nb = $('nextBtn'); if (nb) nb.onclick = () => { nb.disabled = true; nextRound(); };
    if (lastPenSeq !== g.penSeq) { lastPenSeq = g.penSeq; if (refereeRank() < 2) speak('懲罰時間！' + list.map(p => p.name + '，' + p.acts.join('，')).join('。')); }
  } else if (g.status === 'ended') {
    const s = secret(), W = g.winners || [], meWin = W.includes(uid);
    const final = g.final || [];
    let dbl = '';
    if (W.length) {
      if (g.double) dbl = `<div class="pen"><li class="${g.double.uid === uid ? 'mine' : ''}" style="list-style:none"><div class="pn">🔥 ${esc(g.double.name)} 被指定加倍！</div><div class="act">${g.double.acts.map(esc).join('、')}</div></li></div>`;
      else if (g.picker === uid) dbl = `<p><b>你贏了！指定一個人加倍罰：</b></p><div class="row">${g.teams.flat().filter(u => u !== uid && ps[u]).map(u => `<button class="gold" data-dbl="${u}">${esc(nameOf(u))}</button>`).join('')}</div>`;
      else dbl = `<p class="muted">等 ${esc(nameOf(g.picker))} 指定一個人加倍罰…</p>`;
    }
    $('penCard').className = 'pcard red';
    $('penCard').innerHTML = `<div class="big">${W.length ? '🎉 猜中了！' : '遊戲結束'}</div>${W.length ? `<div style="font-size:22px;font-weight:800">${W.map(u => esc(nameOf(u))).join('、')} 贏了${g.mode === 'team' && g.teams.length > 1 ? `（第${g.teams.findIndex(t => t.includes(W[0])) + 1}隊）` : ''}！</div>` : ''}${meWin ? '<div class="me" style="background:#125a47">你贏了！🏆</div>' : ''}<div class="muted">答案是</div><div class="secret">${esc(s)}</div>${final.length ? penList(final, g.penalty) : ''}${dbl}${host ? '<div class="row" style="margin-top:10px"><button id="rematchBtn" class="primary" style="margin:0">🔁 再來一局</button><button id="lobbyBtn" style="flex:none">回大廳</button></div>' : '<p class="muted">等房主開下一局</p>'}<button id="closeEnd" style="width:100%;margin-top:8px">看紀錄</button>`;
    $('penOv').hidden = false;
    $('penCard').querySelectorAll('[data-dbl]').forEach(b => b.onclick = () => { if (confirm(`指定 ${nameOf(b.dataset.dbl)} 加倍罰？`)) pickDouble(b.dataset.dbl); });
    const rb = $('rematchBtn'); if (rb) rb.onclick = startGame;
    const lb = $('lobbyBtn'); if (lb) lb.onclick = () => update(ref(db, `rooms/${code}`), { game: null, secret: null });
    $('closeEnd').onclick = () => { $('penOv').hidden = true; endClosed = g.endedAt; };
    if (endClosed === g.endedAt) $('penOv').hidden = true;
    if (lastPenSeq !== g.penSeq) { lastPenSeq = g.penSeq; if (refereeRank() < 2) speak((W.length ? nameOf(W[0]) + '猜中了！答案是' : '遊戲結束，答案是') + [...s].join(' ')); }
  } else $('penOv').hidden = true;
  // flash for 指認
  const f = g.flash;
  if (f && f.seq !== lastFlashSeq) {
    lastFlashSeq = f.seq;
    if (now() - f.at < 20000 && f.by === uid) {
      toast(f.ok ? `✅ 指認對了！第${f.pos + 1}位是 ${f.d}，對手要罰！` : `❌ 指認錯了！第${f.pos + 1}位不是 ${f.d}`, 4000);
      speak(f.ok ? '指認成功！' : '指認失敗，要罰囉！');
    } else if (now() - f.at < 20000 && g.status === 'turn' && g.order[g.idx] && g.order[g.idx].uid === uid) {
      const hit = (f.uids || []).includes(uid);
      toast(`🎯 ${nameOf(f.by)} 指認第${f.pos + 1}位是 ${f.d}：${f.ok ? '✅ 對' : '❌ 錯'}${hit ? '，你要被罰！' : ''}`, 5000);
    } else if (now() - f.at < 20000) {
      const hit = (f.uids || []).includes(uid);
      $('flashCard').className = 'pcard ' + (f.ok ? '' : 'red');
      $('flashCard').innerHTML = `<div class="big">🎯 ${esc(nameOf(f.by))} 指認</div><div style="font-size:24px;font-weight:800">第${f.pos + 1}位是 ${f.d}？</div><div class="big" style="color:${f.ok ? '#125a47' : '#be433c'}">${f.ok ? '✅ 對了！' : '❌ 錯了！'}</div>${hit ? '<div class="me">你要被罰！</div>' : ''}<p>要罰：${(f.uids || []).map(u => esc(nameOf(u))).join('、') || '（無）'}</p><p class="muted">回合結束時一起算在懲罰卡上</p><button id="flashOk" class="primary">知道了</button>`;
      $('flashOv').hidden = false; $('flashOv').onclick = $('flashOk').onclick = () => $('flashOv').hidden = true;
      clearTimeout(renderOverlays.ft); renderOverlays.ft = setTimeout(() => $('flashOv').hidden = true, 6000);
      if (refereeRank() < 2) speak(`${nameOf(f.by)}指認第${f.pos + 1}位是${f.d}，${f.ok ? (g.teams.length > 1 ? '答對了！對手全部要罰！' : '答對了！助攻要罰！') : (g.teams.length > 1 ? '答錯了！自己隊要罰！' : '答錯了！主攻自己罰！')}`);
    }
  }
}
let endClosed = null;

function announceStart(g) {
  if (refereeRank() < 2) speak(g.mode === 'team' ? '遊戲開始！主攻手先猜，不准討論喔！' : '遊戲開始！各猜各的，不准偷看！');
}

/* ---------- timer tick + pressure voice ---------- */
function tick() {
  const g = G(); if (!g || g.status !== 'turn' || !g.order) return;
  const o = g.order[g.idx]; if (!o) return;
  const left = Math.max(0, g.turnStart + g.timer * 1000 - now()), sec = Math.ceil(left / 1000);
  $('timer').textContent = sec; const hurry = sec <= 10;
  $('timer').classList.toggle('hurry', hurry); $('timebar').classList.toggle('hurry', hurry);
  $('timefill').style.width = (100 * left / (g.timer * 1000)) + '%';
  if (o.uid !== uid) return;
  const ver = g.penalty, me = nameOf(uid);
  if (lastSpokenSeq !== g.turnSeq) {
    lastSpokenSeq = g.turnSeq; warned = {}; nextTaunt = now() + 7000 + Math.random() * 5000;
    speak(o.role === 'main' ? `輪到${me}了，主攻手，自己想，不准討論！` : o.role === 'assist' ? `${me}，換你助攻，看清楚主攻的結果！` : `輪到${me}了！`);
    return;
  }
  for (const w of [20, 10, 5]) {
    if (g.timer > w + 3 && sec <= w && sec > w - 2 && !warned[w]) { warned[w] = 1; speak(w === 20 ? '剩二十秒喔！' : w === 10 ? `剩十秒！${me}快快快！` : '五、四、三、二、一！'); nextTaunt = now() + 6000; return; }
  }
  if (sec > 6 && now() > nextTaunt && !busy()) { nextTaunt = now() + 8000 + Math.random() * 6000; speak(pick(TAUNT[ver])); }
  if (left <= 0 && !warned.end) { warned.end = 1; speak(ver === 'adult' ? '時間到！罰酒！' : '時間到！要被罰囉！'); }
}
setInterval(() => { if (room && G()) { tick(); refTick(); } }, 250);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && G() && G().status !== 'lobby') keepAwake(true); });
