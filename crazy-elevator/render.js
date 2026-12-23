'use strict';

/* ==================== 2. 音效與語音 ==================== */
let audioCtx=null, muted=false, audioUnlocked=false;
function ensureAudio(){
  if(!audioCtx){ const AC=window.AudioContext||window.webkitAudioContext; if(AC) audioCtx=new AC(); }
  if(!audioCtx) return;
  if(audioCtx.state==='suspended') audioCtx.resume().catch(()=>{});
  if(!audioUnlocked){
    try{
      const buf = audioCtx.createBuffer(1, 1, 22050);
      const src = audioCtx.createBufferSource();
      src.buffer = buf; src.connect(audioCtx.destination); src.start(0);
      audioUnlocked = true;
    }catch(_){}
  }
  if(!muted) startBgm();
}
['touchstart','pointerdown','click','keydown'].forEach(ev => {
  window.addEventListener(ev, () => { if(!muted) ensureAudio(); }, { passive:true });
});
function beep(f,d,t='sine',v=0.11,sl=0){
  if(muted||!audioCtx) return;
  const now=audioCtx.currentTime, o=audioCtx.createOscillator(), g=audioCtx.createGain();
  o.type=t; o.frequency.setValueAtTime(f,now);
  if(sl) o.frequency.exponentialRampToValueAtTime(Math.max(40,f+sl),now+d);
  g.gain.setValueAtTime(v,now); g.gain.exponentialRampToValueAtTime(0.001,now+d);
  o.connect(g); g.connect(audioCtx.destination); o.start(now); o.stop(now+d);
}
function sfxLaser(ult){ beep(ult?820:540,ult?0.3:0.16,'sawtooth',ult?0.15:0.11,ult?-480:-280); if(ult) setTimeout(()=>beep(1240,0.22,'triangle',0.12,-600),70); }
function sfxEnemyCharge(ult){ beep(ult?180:220,ult?0.42:0.28,'sawtooth',ult?0.11:0.08,ult?280:160); }
function sfxEnemyAtk(ult){ beep(ult?460:340,ult?0.32:0.2,'square',ult?0.13:0.1,ult?-320:-200); if(ult) setTimeout(()=>beep(220,0.26,'sawtooth',0.11,-140),80); }
function sfxHurt(){ beep(150,0.22,'square',0.13,-80); }
function sfxChest(){ beep(523,0.09,'triangle',0.12); setTimeout(()=>beep(659,0.09,'triangle',0.12),80); setTimeout(()=>beep(880,0.16,'triangle',0.12),160); }
function sfxStep(){ beep(180,0.06,'triangle',0.07,40); }
function sfxDoorSlide(open){ beep(open?140:210,0.22,'sawtooth',0.07,open?90:-95); }
function sfxBossWarn(){ beep(260,0.16,'sawtooth',0.12,-40); setTimeout(()=>beep(195,0.22,'sawtooth',0.12,-30),160); }
function sfxElevDown(){ [660,554,440,330].forEach((n,i)=>setTimeout(()=>beep(n,0.18,'triangle',0.11),i*120)); }
function sfxWin(){ [523,659,784,1046].forEach((n,i)=>setTimeout(()=>beep(n,0.16,'triangle',0.13),i*100)); }
function speakWord(w){
  try{
    if(muted||!window.speechSynthesis||!w) return;
    duckBgm(1600);
    window.speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(w); u.lang='en-US'; u.rate=0.92; window.speechSynthesis.speak(u);
  }catch(_){}
}

/* ==================== 2B. 11 層專屬 D&D 奇幻冒險 MIDI 背景音樂（柔和濾波音色＋史詩加速 Boss 版） ==================== */
const FLOOR_BGM = [
  // 11F 劇院後台 — Gentle Baroque Harp & Flute Waltz (D minor)
  { bpm:102, mel:[62,0,65,0, 69,0,65,64, 62,0,65,69, 74,0,0,0, 72,0,70,0, 69,0,65,0, 64,0,67,65, 62,0,0,0], bass:[50,0,0,0, 53,0,0,0, 46,0,0,0, 45,0,0,0, 50,0,0,0, 46,0,0,0, 45,0,0,0, 50,0,0,0], arp:[57,62,65,0, 57,62,65,0, 58,62,65,0, 57,61,64,0] },
  // 10F 警衛辦公樓 — Noble Castle Patrol (C Dorian)
  { bpm:106, mel:[60,0,63,0, 67,0,65,63, 62,0,60,0, 67,0,0,0, 70,0,69,67, 65,0,63,0, 62,0,63,65, 60,0,0,0], bass:[48,0,0,0, 55,0,0,0, 53,0,0,0, 50,0,0,0, 48,0,0,0, 51,0,0,0, 53,0,55,0, 48,0,0,0], arp:[55,60,63,0, 53,57,60,0, 55,60,63,0, 55,58,62,0] },
  // 9F 時光檔案室 — Mystical Music-Box & Clockwork (A minor)
  { bpm:98,  mel:[69,0,64,67, 69,0,72,0, 71,0,67,0, 64,0,0,0, 69,0,72,74, 76,0,74,72, 71,0,67,69, 64,0,0,0], bass:[45,0,0,0, 52,0,0,0, 48,0,0,0, 40,0,0,0, 41,0,0,0, 45,0,0,0, 40,0,47,0, 45,0,0,0], arp:[57,60,64,0, 57,60,64,0, 53,57,60,0, 52,56,59,0] },
  // 8F 廢棄體育館 — Bright Adventurer's Meadow March (F Major)
  { bpm:110, mel:[65,0,69,0, 72,0,74,72, 69,0,67,0, 65,0,0,0, 69,0,72,0, 77,0,76,74, 72,0,69,67, 65,0,0,0], bass:[53,0,0,0, 48,0,0,0, 46,0,0,0, 53,0,0,0, 53,0,0,0, 57,0,0,0, 48,0,55,0, 53,0,0,0], arp:[60,65,69,0, 58,62,65,0, 60,65,69,0, 60,64,67,0] },
  // 7F 暗夜祭典廳 — Warm Tavern Bard Lute Dance (E minor)
  { bpm:112, mel:[64,0,67,71, 72,0,71,67, 66,0,64,0, 71,0,0,0, 76,0,74,71, 72,0,71,67, 66,0,67,66, 64,0,0,0], bass:[40,0,0,0, 47,0,0,0, 45,0,0,0, 47,0,0,0, 40,0,0,0, 43,0,0,0, 47,0,54,0, 40,0,0,0], arp:[52,55,59,0, 57,60,64,0, 52,55,59,0, 54,59,63,0] },
  // 6F 地下捷運站 — Dwarven Cavern Journey (G minor)
  { bpm:112, mel:[67,0,70,0, 74,0,72,70, 69,0,67,0, 65,0,0,0, 67,0,70,72, 74,0,77,0, 74,0,72,70, 67,0,0,0], bass:[43,0,0,0, 46,0,0,0, 48,0,0,0, 50,0,0,0, 43,0,0,0, 48,0,0,0, 50,0,46,0, 43,0,0,0], arp:[55,58,62,0, 55,60,63,0, 53,58,62,0, 57,62,65,0] },
  // 5F 太空實驗室 — Dreamy Starlight Astral Harp (D Lydian)
  { bpm:100, mel:[62,0,66,69, 73,0,74,0, 73,0,69,0, 66,0,0,0, 69,0,74,76, 78,0,76,73, 74,0,69,66, 62,0,0,0], bass:[50,0,0,0, 57,0,0,0, 52,0,0,0, 54,0,0,0, 50,0,0,0, 52,0,0,0, 49,0,57,0, 50,0,0,0], arp:[62,66,69,0, 64,68,71,0, 66,69,73,0, 61,64,69,0] },
  // 4F 古董博物館 — Ancient Oasis Caravan (E Phrygian)
  { bpm:104, mel:[64,0,65,68, 71,0,69,68, 65,0,64,0, 68,0,0,0, 71,0,72,71, 68,0,65,0, 64,0,68,65, 64,0,0,0], bass:[40,0,0,0, 41,0,0,0, 40,0,0,0, 47,0,0,0, 40,0,0,0, 45,0,0,0, 41,0,40,0, 40,0,0,0], arp:[52,56,59,0, 53,57,60,0, 52,56,59,0, 53,56,59,0] },
  // 3F 手作工坊區 — Cozy Dwarven Workshop (Bb minor)
  { bpm:108, mel:[70,0,73,0, 77,0,75,73, 72,0,70,0, 68,0,0,0, 70,0,73,75, 77,0,80,0, 77,0,75,73, 70,0,0,0], bass:[46,0,0,0, 53,0,0,0, 49,0,0,0, 53,0,0,0, 44,0,0,0, 48,0,0,0, 53,0,46,0, 46,0,0,0], arp:[58,61,65,0, 56,61,65,0, 56,60,63,0, 57,60,65,0] },
  // 2F 靜謐診療翼 — Calm Moonlit Sanctum (F# minor)
  { bpm:94,  mel:[66,0,69,0, 73,0,71,69, 68,0,66,0, 73,0,0,0, 76,0,75,73, 71,0,69,0, 68,0,69,68, 66,0,0,0], bass:[42,0,0,0, 49,0,0,0, 45,0,0,0, 49,0,0,0, 47,0,0,0, 50,0,0,0, 49,0,44,0, 42,0,0,0], arp:[54,57,61,0, 57,61,64,0, 59,62,66,0, 56,61,65,0] },
  // 1F 大廳逃生口 — Heroic Castle Finale (C minor)
  { bpm:114, mel:[60,0,63,67, 72,0,70,68, 67,0,65,0, 67,0,0,0, 63,0,67,72, 75,0,74,72, 71,0,72,74, 72,0,0,0], bass:[48,0,0,0, 44,0,0,0, 46,0,0,0, 43,0,0,0, 48,0,0,0, 51,0,0,0, 47,0,43,0, 48,0,0,0], arp:[60,63,67,0, 56,60,63,0, 58,62,65,0, 55,59,62,0] }
];

let bgmTimer = null, bgmStep = 0, bgmBar = 0, bgmGain = null, bgmFilter = null, bgmDuckUntil = 0;
let bgmKey = '';
function midiFreq(m){ return m > 0 ? 440 * Math.pow(2, (m - 69) / 12) : 0; }
function duckBgm(ms){ bgmDuckUntil = performance.now() + ms; }
function getBgmMode(){
  const cur = ROOM_TYPES[S.roomIdx];
  const isBoss = !!(cur && cur.kind === 'boss' && S.phase === 'battle');
  return { fIdx: S.floorIdx, isBoss };
}
function playMidiVoice(freq, dur, wave, vol, startOffset=0){
  if(!audioCtx || muted || !freq || !bgmFilter) return;
  const now = audioCtx.currentTime + startOffset;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = wave;
  o.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(vol, now + 0.028); // soft musical attack (no click!)
  g.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.08, dur));
  o.connect(g); g.connect(bgmFilter);
  o.start(now); o.stop(now + dur + 0.03);
}
function playBgmDrum(isKick, vol){
  if(!audioCtx || muted || !bgmFilter) return;
  const now = audioCtx.currentTime;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  if(isKick){
    // Soft orchestral timpani
    o.type = 'sine';
    o.frequency.setValueAtTime(98, now);
    o.frequency.exponentialRampToValueAtTime(44, now + 0.14);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  } else {
    // Gentle wooden shaker / rim tap (no harsh buzz!)
    o.type = 'triangle';
    o.frequency.setValueAtTime(240, now);
    o.frequency.exponentialRampToValueAtTime(120, now + 0.04);
    g.gain.setValueAtTime(vol * 0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
  }
  o.connect(g); g.connect(bgmFilter);
  o.start(now); o.stop(now + 0.17);
}
function stopBgm(){
  if(bgmTimer){ clearInterval(bgmTimer); bgmTimer = null; }
  bgmKey = '';
}
function startBgm(){
  if(muted || !audioCtx || document.hidden) return;
  if(window.CloudSync && typeof window.CloudSync.isCloudMode === 'function' && window.CloudSync.isCloudMode() && !window.CloudSync.isOnline()) return;
  if(!bgmGain){
    bgmGain = audioCtx.createGain();
    bgmGain.gain.value = 0.13;
    bgmFilter = audioCtx.createBiquadFilter();
    bgmFilter.type = 'lowpass';
    bgmFilter.frequency.value = 1050; // Warm mellow RPG synth tone!
    bgmFilter.Q.value = 0.7;
    bgmFilter.connect(bgmGain);
    bgmGain.connect(audioCtx.destination);
  }
  const mode = getBgmMode();
  const key = `${mode.fIdx}:${mode.isBoss ? 'boss' : 'norm'}`;
  if(bgmKey === key && bgmTimer) return;
  stopBgm();
  bgmKey = key;
  bgmStep = 0; bgmBar = 0;

  const tr = FLOOR_BGM[mode.fIdx] || FLOOR_BGM[0];
  // Boss battle speeds up tempo (~1.20x) with richer orchestral horn filter
  const bpm = mode.isBoss ? Math.round(tr.bpm * 1.20) : tr.bpm;
  const stepMs = Math.round((60000 / bpm) / 2); // eighth-note steps
  const stepSec = stepMs / 1000;
  bgmFilter.frequency.setTargetAtTime(mode.isBoss ? 1450 : 1050, audioCtx.currentTime, 0.1);

  bgmTimer = setInterval(() => {
    if(muted || !audioCtx || document.hidden) return;
    if(audioCtx.state === 'suspended'){ audioCtx.resume().catch(()=>{}); return; }
    const ducked = performance.now() < bgmDuckUntil;
    bgmGain.gain.setTargetAtTime(ducked ? 0.02 : (mode.isBoss ? 0.165 : 0.13), audioCtx.currentTime, 0.08);

    const s = bgmStep % 32;
    const shift = (mode.isBoss && (bgmBar % 2 === 1)) ? 2 : 0; // epic +2 semitone modulation on second phrase in Boss mode
    const mNote = tr.mel[s];
    const bNote = tr.bass[s];
    const aNote = tr.arp[s % 16];

    // Warm flute/harp lead (filtered triangle + gentle sine octave; warm horn in Boss mode)
    if(mNote){
      playMidiVoice(midiFreq(mNote + shift), stepSec * (mode.isBoss ? 1.8 : 1.9), 'triangle', mode.isBoss ? 0.42 : 0.36);
      playMidiVoice(midiFreq(mNote + shift + 12), stepSec * 1.4, 'sine', mode.isBoss ? 0.14 : 0.10);
      if(mode.isBoss){
        playMidiVoice(midiFreq(mNote + shift - 12), stepSec * 1.5, 'triangle', 0.24);
      }
    }
    // Gentle harp arpeggio
    if(aNote){
      playMidiVoice(midiFreq(aNote + shift), stepSec * 1.15, 'sine', mode.isBoss ? 0.20 : 0.17);
    }
    // Warm cello bass
    const bassPitch = bNote || (mode.isBoss && s % 4 === 2 ? tr.bass[s - 2] : 0);
    if(bassPitch){
      playMidiVoice(midiFreq(bassPitch + shift), stepSec * (mode.isBoss ? 1.3 : 2.2), 'triangle', mode.isBoss ? 0.34 : 0.28);
    }
    // Soft timpani percussion (quiet in exploration, heroic war-drum pulse in Boss battle)
    if(mode.isBoss){
      if(s % 4 === 0 || s % 16 === 10 || s % 16 === 14) playBgmDrum(true, 0.44);
      if(s % 4 === 2) playBgmDrum(false, 0.28);
    } else {
      if(s % 8 === 0) playBgmDrum(true, 0.22);
    }

    bgmStep++;
    if(bgmStep % 32 === 0) bgmBar++;
  }, stepMs);
}
function syncBgm(){
  if(muted || !audioCtx) return;
  startBgm();
}
document.addEventListener('visibilitychange', () => {
  if(document.hidden) stopBgm();
  else if(!muted && audioCtx) startBgm();
});

const BOSS_VFX_MAP = {
  '幻影國王':'C1', '午夜指揮家':'C1', '情緒迷霧魔導':'C1',
  '超級警長機甲':'C2', '失控霓虹列車長':'C2', '瘋狂電梯終極主宰':'C2',
  '時間守門巨像':'C3', '古代法老守衛':'C3',
  '暗黑冠軍巨人':'C4', '星際重力魔像':'C4', '鋼鐵工匠巨獸':'C4'
};
const CLAW_MOBS = new Set(['theaterGhost','hauntedMirror','conductor','shadowBall','glovePuppet','dinoSkull','marionette','gearSpider','voltReaper']);
function drawLightningBolt(c, x1, y1, x2, y2, col, width){
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = col; c.lineWidth = width; c.lineCap = 'round';
  c.shadowColor = col; c.shadowBlur = 22;
  c.beginPath(); c.moveTo(x1, y1);
  const segs = 7;
  for(let i = 1; i < segs; i++){
    const pp = i / segs;
    c.lineTo(x1 + (x2 - x1) * pp + (Math.random() - 0.5) * 32, y1 + (y2 - y1) * pp + (Math.random() - 0.5) * 18);
  }
  c.lineTo(x2, y2); c.stroke();
  c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(2, width * 0.36); c.stroke();
  c.restore();
}

/* ==================== 魔王暗影變身過場動畫（6.5~8秒 變形金剛/美少女戰士式演出） ==================== */
const BOSS_TRANSFORM_DATA = [
  { item:'👑', itemName:'道具紙皇冠', taunt:'「哼哼哼…亮亮，以為走到劇院盡頭就過關了嗎？看我把這頂紙皇冠變成你的噩夢！」', morph:'紫藍暗影能量注入紙皇冠，布料與金紙瘋狂膨脹變形！' },
  { item:'🚨', itemName:'桌上的小警燈', taunt:'「竟然還敢往下層跑？這顆小小的警燈，馬上就會變成最強的守衛機甲！」', morph:'小警燈吸收整層電流，金屬裝甲與機械手腳接連展開！' },
  { item:'⏰', itemName:'舊鬧鐘', taunt:'「你的考試時間不多囉！看我把這顆舊鬧鐘魔化成時間巨像，把你永遠困住！」', morph:'時鐘齒輪在紫藍光渦中加速旋轉，巨大石臂破空長出！' },
  { item:'🏆', itemName:'角落的舊獎盃', taunt:'「哈哈哈！這座沒人要的舊獎盃，就讓它變成一百連勝的暗黑巨人來收拾你！」', morph:'舊獎盃吞噬全場陰影，巨漢身軀與鐵拳轟然成形！' },
  { item:'🪄', itemName:'斷掉的指揮棒', taunt:'「來聽聽這首停不下來的惡夢交響曲吧！指揮棒——暗影覺醒！」', morph:'樂譜與音符被吸入紫光旋渦，午夜指揮家華麗現身！' },
  { item:'🚃', itemName:'玩具小列車', taunt:'「想搭車逃去 1 樓？我把這台玩具列車變成失控霓虹列車長，誰都別想上車！」', morph:'霓虹軌道能量狂湧而入，鋼鐵車頭與雙臂高速變形！' },
  { item:'🪐', itemName:'小行星模型', taunt:'「宇宙的重力可是很沉重的喔！行星模型——吸收暗物質，進化吧！」', morph:'周圍星塵被吸入紫藍黑洞，星際魔像重裝組裝完成！' },
  { item:'🏺', itemName:'迷你小陶像', taunt:'「古老的詛咒可不是鬧著玩的！這尊迷你石像，即將甦醒成千年法老守衛！」', morph:'黃金沙塵與紫藍咒文交織，法老王座與權杖拔地而起！' },
  { item:'🔩', itemName:'生鏽小螺絲', taunt:'「只剩三層了就想得意？一顆小螺絲，就夠我造出鋼鐵工匠巨獸把門焊死！」', morph:'滿地齒輪與鐵塊飛旋合體，巨獸軀幹與巨鎚轟隆誕生！' },
  { item:'🔮', itemName:'小玻璃彈珠', taunt:'「明天就是 Flyers 考試了，你一定很害怕吧？玻璃珠——吞噬他的勇氣！」', morph:'幽藍迷霧狂湧進玻璃珠，詭異魔導師緩緩展開雙臂！' },
  { item:'🛗', itemName:'瘋狂電梯核心', taunt:'「終於走到 1 樓了，亮亮！這次我不派手下了——我要親手解放電梯核心的真身！」', morph:'整棟 11 層大樓的紫藍能量全部匯聚，終極主宰龍翼張開！' }
];
let btRaf = 0;
function playBossTransformCutscene(r, onDone){
  const ov = document.getElementById('bossTransOverlay');
  const bcv = document.getElementById('btCanvas');
  const fl = document.getElementById('btFlash');
  const badge = document.getElementById('btBadge');
  const spk = document.getElementById('btSpeaker');
  const line = document.getElementById('btLine');
  const dlg = document.getElementById('btDialog');
  const progFill = document.getElementById('btProgFill');
  const skipBtn = document.getElementById('btSkipBtn');

  const data = BOSS_TRANSFORM_DATA[S.floorIdx] || BOSS_TRANSFORM_DATA[0];
  const boss = r.mob;
  const bIntro = BOSS_INTROS[(boss && boss.name) || ''] || { line:'「準備好接受挑戰了嗎！」', tag:'🔥 BOSS 降臨' };

  ov.classList.remove('hidden');
  dlg.classList.remove('bossReady');
  spk.className = 'btSpeaker';
  spk.textContent = '🐉 瘋狂電梯終極主宰';
  line.textContent = subName(data.taunt);
  badge.textContent = `⚠️ ${curCfg().floor}F 魔王誕生 · ${data.item} ${data.itemName}`;
  progFill.style.width = '0%';

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth, h = window.innerHeight;
  bcv.width = Math.round(w * dpr); bcv.height = Math.round(h * dpr);
  const bc = bcv.getContext('2d');
  bc.setTransform(dpr, 0, 0, dpr, 0, 0);

  const TOTAL_SEC = 7.6;
  const t0 = performance.now();
  let stage = 0; // 0:taunt, 1:infect, 2:morph, 3:reveal
  let finished = false;

  // Swirling energy ribbons & orbs sucked inward during transformation
  const orbs = Array.from({length: 36}, (_, i) => ({
    ang: (i / 36) * Math.PI * 2,
    dist: 120 + (i % 5) * 42,
    sp: 1.8 + (i % 4) * 0.65,
    col: i % 3 === 0 ? '#a855f7' : i % 3 === 1 ? '#38bdf8' : '#fde047',
    sz: 3 + (i % 4) * 2
  }));

  function finishCutscene(){
    if(finished) return;
    finished = true;
    cancelAnimationFrame(btRaf);
    btRaf = 0;
    ov.classList.add('hidden');
    if(onDone) onDone();
  }
  skipBtn.onclick = () => finishCutscene();

  // Stage 0 sound: ominous boss laugh/warn
  sfxBossWarn();

  function frame(now){
    if(finished) return;
    const el = (now - t0) / 1000;
    const t = now / 1000;
    progFill.style.width = Math.min(100, (el / TOTAL_SEC) * 100).toFixed(1) + '%';

    // Stage transitions + SFX
    if(stage === 0 && el >= 2.0){
      stage = 1;
      badge.textContent = `🟣 紫藍暗影感染：${data.itemName} 正在異變！`;
      line.textContent = data.morph;
      beep(210, 0.35, 'sawtooth', 0.12, 180);
      setTimeout(() => beep(320, 0.35, 'sawtooth', 0.12, 240), 320);
    } else if(stage === 1 && el >= 3.7){
      stage = 2;
      badge.textContent = '⚡ 吸收周圍能量 · 變形合體中！';
      // Rising Transformer-style mechanical power-up arpeggio
      [260, 330, 415, 520, 660, 820].forEach((f, idx) => {
        setTimeout(() => { if(!finished) beep(f, 0.16, 'sawtooth', 0.11, 90); }, idx * 280);
      });
    } else if(stage === 2 && el >= 5.7){
      stage = 3;
      fl.classList.add('on');
      setTimeout(() => fl.classList.remove('on'), 180);
      sfxWin();
      beep(110, 0.45, 'square', 0.14, -45);
      badge.textContent = `${bIntro.tag || '🔥 BOSS 降臨'} · ${r.icon} ${boss.name}`;
      dlg.classList.add('bossReady');
      spk.className = 'btSpeaker gold';
      spk.textContent = `${r.icon} ${boss.name}`;
      line.textContent = bIntro.line;
    }
    if(el >= TOTAL_SEC){ finishCutscene(); return; }

    bc.clearRect(0, 0, w, h);
    bc.save();

    // Screen shake during infection & morphing & reveal boom
    const shakeMag = stage === 1 ? 4 : stage === 2 ? 7 * ((el - 3.7) / 2.0) : (stage === 3 && el < 6.2 ? 12 * (1 - (el - 5.7) / 0.5) : 0);
    if(shakeMag > 0.3){
      bc.translate((Math.random() - 0.5) * shakeMag * 2, (Math.random() - 0.5) * shakeMag * 2);
    }

    // Dramatic dark-fantasy backdrop
    const bg = bc.createRadialGradient(w * 0.5, h * 0.44, 20, w * 0.5, h * 0.44, Math.max(w, h) * 0.72);
    if(stage === 3){
      bg.addColorStop(0, boss.aura || '#a855f7');
      bg.addColorStop(0.45, '#1e1033');
      bg.addColorStop(1, '#05030d');
    } else {
      bg.addColorStop(0, stage >= 1 ? '#3b0764' : '#1e1b4b');
      bg.addColorStop(0.55, '#0f0a24');
      bg.addColorStop(1, '#04020a');
    }
    bc.fillStyle = bg;
    bc.fillRect(0, 0, w, h);

    // Spinning Sailor-Moon / Anime transformation speed-rays behind center!
    const cx = w * 0.5, cy = h * 0.46;
    if(stage >= 1){
      bc.save();
      bc.translate(cx, cy);
      bc.rotate(t * (stage === 2 ? 2.6 : 0.9));
      const rayCount = 12;
      for(let i = 0; i < rayCount; i++){
        bc.rotate((Math.PI * 2) / rayCount);
        bc.fillStyle = i % 2 === 0 ? 'rgba(168,85,247,0.16)' : 'rgba(56,189,248,0.14)';
        bc.beginPath(); bc.moveTo(0, 0); bc.lineTo(-22, -Math.max(w, h)); bc.lineTo(22, -Math.max(w, h)); bc.closePath(); bc.fill();
      }
      bc.restore();
    }

    // Glowing magic pedestal circle
    const pedY = cy + 66;
    bc.save();
    bc.strokeStyle = stage === 3 ? '#fde047' : stage >= 1 ? '#c084fc' : '#38bdf8';
    bc.lineWidth = 3;
    bc.beginPath(); bc.ellipse(cx, pedY, 96 + Math.sin(t * 6) * 6, 20, 0, 0, Math.PI * 2); bc.stroke();
    bc.fillStyle = 'rgba(168,85,247,0.22)';
    bc.beginPath(); bc.ellipse(cx, pedY, 88, 17, 0, 0, Math.PI * 2); bc.fill();
    bc.restore();

    // Final Boss Dragon looming at upper-left during Stages 0 & 1 (casting corruption beam!)
    if(stage <= 1){
      const dAlpha = stage === 1 && el > 3.2 ? Math.max(0, 1 - (el - 3.2) / 0.5) : 1;
      const dx = w * 0.22, dy = h * 0.22 + Math.sin(t * 4) * 7;
      bc.save();
      bc.globalAlpha = dAlpha;
      bc.shadowColor = '#a855f7'; bc.shadowBlur = 26;
      bc.font = `${Math.min(96, Math.round(w * 0.22))}px sans-serif`;
      bc.textAlign = 'center'; bc.textBaseline = 'middle';
      bc.fillText('🐉', dx, dy);
      // Purple-blue corruption beam shooting into tiny item in Stage 1!
      if(stage === 1){
        const bp = Math.min(1, (el - 2.0) / 0.35);
        const bx = dx + (cx - dx) * bp, by = dy + (cy - dy) * bp;
        bc.strokeStyle = '#a855f7'; bc.lineWidth = 18; bc.lineCap = 'round';
        bc.shadowColor = '#38bdf8'; bc.shadowBlur = 24;
        bc.beginPath(); bc.moveTo(dx + 18, dy + 14); bc.lineTo(bx, by); bc.stroke();
        bc.strokeStyle = '#67e8f9'; bc.lineWidth = 7;
        bc.beginPath(); bc.moveTo(dx + 18, dy + 14); bc.lineTo(bx, by); bc.stroke();
      }
      bc.restore();
    }

    // === STAGE 0 & 1: Tiny everyday object getting infected with purple/blue dark aura & shaking! ===
    if(stage <= 1){
      const inf = stage === 1 ? Math.min(1, (el - 2.0) / 1.7) : 0;
      const jx = inf > 0 ? Math.sin(t * 48) * (4 + inf * 9) : 0;
      const jy = inf > 0 ? -inf * 32 + Math.cos(t * 42) * (3 + inf * 5) : Math.sin(t * 3) * 4;
      const sc = 1 + inf * 0.55;
      if(inf > 0){
        bc.save();
        const ig = bc.createRadialGradient(cx + jx, cy + jy, 8, cx + jx, cy + jy, 52 + inf * 56);
        ig.addColorStop(0, 'rgba(103,232,249,0.85)');
        ig.addColorStop(0.5, 'rgba(168,85,247,0.65)');
        ig.addColorStop(1, 'rgba(0,0,0,0)');
        bc.fillStyle = ig;
        bc.beginPath(); bc.arc(cx + jx, cy + jy, 108, 0, Math.PI * 2); bc.fill();
        bc.restore();
      }
      bc.save();
      bc.translate(cx + jx, cy + jy);
      bc.rotate(inf > 0 ? Math.sin(t * 34) * 0.25 * inf : 0);
      bc.scale(sc, sc);
      bc.font = '56px sans-serif'; bc.textAlign = 'center'; bc.textBaseline = 'middle';
      bc.fillText(data.item, 0, 0);
      bc.restore();
    }

    // === STAGE 2: Absorbing energy ribbons + Transforming silhouette sprouting arms, legs, armor & horns! ===
    if(stage === 2){
      const mp = Math.min(1, (el - 3.7) / 2.0); // 0 -> 1 morph progress

      // Swirling energy orbs & light ribbons sucked inward from edges!
      orbs.forEach(o => {
        const pull = (1 - ((mp * 1.6 + o.dist / 360) % 1));
        const rDist = 18 + pull * (Math.min(w, h) * 0.48);
        const ang = o.ang + t * o.sp * 1.8;
        const ox = cx + Math.cos(ang) * rDist;
        const oy = cy - 10 + Math.sin(ang) * rDist * 0.72;
        bc.strokeStyle = o.col; bc.lineWidth = 2.2;
        bc.beginPath();
        bc.moveTo(ox, oy);
        bc.lineTo(cx + Math.cos(ang - 0.18) * (rDist + 24), cy - 10 + Math.sin(ang - 0.18) * (rDist + 24) * 0.72);
        bc.stroke();
        bc.fillStyle = '#fff';
        bc.beginPath(); bc.arc(ox, oy, o.sz * 0.65, 0, Math.PI * 2); bc.fill();
      });

      // Transforming Silhouette: core grows -> sprouts legs (mp>0.2) -> sprouts arms (mp>0.4) -> shoulders/horns/wings (mp>0.65)!
      bc.save();
      bc.translate(cx, cy + 10);
      bc.shadowColor = mp > 0.7 ? '#fde047' : '#38bdf8';
      bc.shadowBlur = 24 + mp * 24;
      const bodyCol = mp > 0.75 ? '#e0f2fe' : '#a855f7';
      const edgeCol = mp > 0.75 ? '#fde047' : '#38bdf8';
      bc.fillStyle = bodyCol; bc.strokeStyle = edgeCol; bc.lineWidth = 3.5;

      // Growing core torso
      const tw = 26 + mp * 44, th = 28 + mp * 52;
      bc.fillRect(-tw / 2, -th * 0.7, tw, th);
      bc.strokeRect(-tw / 2, -th * 0.7, tw, th);

      // Sprouting legs!
      if(mp > 0.18){
        const lp = Math.min(1, (mp - 0.18) / 0.35);
        const lh = lp * 48;
        bc.fillRect(-tw * 0.38, th * 0.25, 16, lh);
        bc.fillRect(tw * 0.38 - 16, th * 0.25, 16, lh);
        bc.strokeRect(-tw * 0.38, th * 0.25, 16, lh);
        bc.strokeRect(tw * 0.38 - 16, th * 0.25, 16, lh);
      }
      // Sprouting arms & fists!
      if(mp > 0.38){
        const ap = Math.min(1, (mp - 0.38) / 0.35);
        const aw = ap * 54;
        bc.fillRect(-tw / 2 - aw, -th * 0.55, aw, 18);
        bc.fillRect(tw / 2, -th * 0.55, aw, 18);
        bc.strokeRect(-tw / 2 - aw, -th * 0.55, aw, 18);
        bc.strokeRect(tw / 2, -th * 0.55, aw, 18);
      }
      // Head, horns / crown & glowing eyes!
      if(mp > 0.55){
        const hp2 = Math.min(1, (mp - 0.55) / 0.35);
        const hr = 18 * hp2;
        bc.beginPath(); bc.arc(0, -th * 0.75 - hr * 0.5, hr, 0, Math.PI * 2); bc.fill(); bc.stroke();
        // Horns / crown spikes unfolding
        bc.fillStyle = '#fde047';
        bc.beginPath(); bc.moveTo(-hr, -th * 0.85); bc.lineTo(-hr - 18 * hp2, -th * 0.85 - 26 * hp2); bc.lineTo(-hr * 0.2, -th * 0.9); bc.closePath(); bc.fill();
        bc.beginPath(); bc.moveTo(hr, -th * 0.85); bc.lineTo(hr + 18 * hp2, -th * 0.85 - 26 * hp2); bc.lineTo(hr * 0.2, -th * 0.9); bc.closePath(); bc.fill();
        // Glowing menacing eyes
        bc.fillStyle = '#fef08a';
        bc.fillRect(-9 * hp2, -th * 0.78 - hr * 0.5, 6 * hp2, 4 * hp2);
        bc.fillRect(3 * hp2, -th * 0.78 - hr * 0.5, 6 * hp2, 4 * hp2);
      }
      bc.restore();
    }

    // === STAGE 3: FULL GIANT BOSS REVEAL! ===
    if(stage === 3){
      const rp = Math.min(1, (el - 5.7) / 0.45);
      // Expanding golden shockwave ring
      if(rp < 1){
        bc.save();
        bc.strokeStyle = '#fde047'; bc.lineWidth = 7 * (1 - rp);
        bc.beginPath(); bc.arc(cx, cy, 40 + rp * 220, 0, Math.PI * 2); bc.stroke();
        bc.restore();
      }
      // Render the actual giant Boss on the pedestal using drawEntity!
      bc.save();
      const origCtx = ctx;
      bc.translate(cx, pedY - 6);
      const popSc = 1.25 + (1 - rp) * 0.35;
      bc.scale(popSc, popSc);
      // Draw boss directly onto bc by temporarily redirecting helper? Safer: draw boss on an offscreen/direct canvas call!
      drawBossOnCanvas(bc, boss, 0, 0, t);
      bc.restore();
    }

    bc.restore();
    btRaf = requestAnimationFrame(frame);
  }
  btRaf = requestAnimationFrame(frame);
}

function drawBossOnCanvas(targetCtx, boss, x, y, t){
  const prev = ctx;
  ctx = targetCtx;
  try { drawEntity(boss, true, x, y, t); }
  finally { ctx = prev; }
}

/* ==================== 6. 11 層專屬舞台與獨立怪物／頭目繪製 ==================== */
const cv = document.getElementById('stageCanvas');
let ctx = cv.getContext('2d');
let cvW = 390, cvH = 380;
function resizeCanvas(){
  const r = cv.parentElement.getBoundingClientRect();
  if(r.width < 10 || r.height < 10) return;
  const dpr = Math.min(window.devicePixelRatio||1, 2);
  cvW = r.width; cvH = r.height;
  cv.width = Math.round(cvW*dpr); cv.height = Math.round(cvH*dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
if(typeof ResizeObserver !== 'undefined') new ResizeObserver(resizeCanvas).observe(cv.parentElement);
resizeCanvas();

function drawStage(now){
  requestAnimationFrame(drawStage);
  const cw = cv.clientWidth, ch = cv.clientHeight;
  if(cw > 10 && ch > 10 && (Math.abs(cw - cvW) > 1 || Math.abs(ch - cvH) > 1)) resizeCanvas();
  const dt = lastFrameNow ? Math.min(0.05, (now - lastFrameNow) / 1000) : 0.016;
  lastFrameNow = now;
  const t = now/1000, cfg = curCfg();

  // Advance ATB turn-order race during battle (pauses during modals, transitions, animations & player turn!)
  if(S.phase === 'battle' && !transitioning && !enemyActing && !playerWaitingTurn && !anyOverlayOpen()){
    if(atbPauseTimer > 0){
      atbPauseTimer = Math.max(0, atbPauseTimer - dt);
    } else if(beamFx <= 0.08){
      const rateScale = 0.38; // ~2.6s for SPD 100 to fill 0 -> 100%
      heroAtb = Math.min(100, heroAtb + baseSpd() * rateScale * dt);
      enemyAtb = Math.min(100, enemyAtb + curEnemySpd() * rateScale * dt);
      if(enemyAtb >= 100){
        enemyAtb = 0;
        resolveEnemyHit(false, true, 0);
      } else if(heroAtb >= 100){
        heroAtb = 100;
        playerWaitingTurn = true;
        updateUI();
      } else {
        syncAtbUI();
      }
    }
  }
  // Hit-Stop freeze frame for cinema impact!
  if(hitStopTimer > 0){
    hitStopTimer = Math.max(0, hitStopTimer - dt);
    if(invertFlashFx > 0){
      ctx.save();
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.82, invertFlashFx * 0.82)})`;
      ctx.fillRect(0, 0, cvW, cvH);
      ctx.restore();
      invertFlashFx = Math.max(0, invertFlashFx - dt * 5.5);
    }
    return;
  }

  // Smooth Cinema Camera Zoom interpolation
  camZoom += (camTargetZoom - camZoom) * Math.min(1, dt * 8);

  ctx.clearRect(0,0,cvW,cvH);
  ctx.save();
  if(Math.abs(camZoom - 1) > 0.002){
    const fx = cvW * camFxX, fy = cvH * camFxY;
    ctx.translate(fx, fy);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-fx, -fy);
  }
  if(stageShakeFx > 0.02){
    const mag = stageShakeFx * (enemyAtkUlt ? 11 : 6);
    ctx.translate((Math.random()-0.5)*mag*2, (Math.random()-0.5)*mag*1.5);
  }

  // Per-floor themed backdrop
  const bg = ctx.createLinearGradient(0,0,0,cvH);
  bg.addColorStop(0, cfg.bg[0]); bg.addColorStop(0.62, cfg.bg[1]); bg.addColorStop(1, cfg.bg[2]);
  ctx.fillStyle = bg; ctx.fillRect(0,0,cvW,cvH);

  const floorY = cvH * 0.66;
  const fg = ctx.createLinearGradient(0,floorY,0,cvH);
  fg.addColorStop(0, cfg.floorC[0]); fg.addColorStop(1, cfg.floorC[1]);
  ctx.fillStyle = fg; ctx.fillRect(0,floorY,cvW,cvH-floorY);
  ctx.strokeStyle = 'rgba(0,0,0,.26)'; ctx.lineWidth = 1.4;
  for(let i=0;i<6;i++){ const y=floorY+(cvH-floorY)*(i/6); ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(cvW,y); ctx.stroke(); }
  // Scrolling corridor perspective stripes during post-story walk-in
  if(corridorWalkFx > 0.01){
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2;
    const scrollX = ((1 - corridorWalkFx) * 420) % 64;
    for(let x = cvW + 64 - scrollX; x > -64; x -= 64){
      ctx.beginPath(); ctx.moveTo(x, floorY); ctx.lineTo(x - 36, cvH); ctx.stroke();
    }
    ctx.restore();
  }

  // Dual Atmospheric Spotlights
  const sp1 = ctx.createLinearGradient(cvW*0.25,0,cvW*0.58,floorY);
  sp1.addColorStop(0, cfg.spot1); sp1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sp1; ctx.beginPath(); ctx.moveTo(cvW*0.2,0); ctx.lineTo(cvW*0.32,0); ctx.lineTo(cvW*0.76,floorY); ctx.lineTo(cvW*0.36,floorY); ctx.closePath(); ctx.fill();

  const sp2 = ctx.createLinearGradient(cvW*0.72,0,cvW*0.48,floorY);
  sp2.addColorStop(0, cfg.spot2); sp2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sp2; ctx.beginPath(); ctx.moveTo(cvW*0.66,0); ctx.lineTo(cvW*0.78,0); ctx.lineTo(cvW*0.68,floorY); ctx.lineTo(cvW*0.32,floorY); ctx.closePath(); ctx.fill();

  // Floor-specific architectural props
  if(cfg.prop === 'curtain' || cfg.prop === 'festival'){
    ctx.fillStyle = cfg.accent;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(cvW*0.16,0); ctx.quadraticCurveTo(cvW*0.09,cvH*0.35,cvW*0.03,floorY); ctx.lineTo(0,floorY); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cvW,0); ctx.lineTo(cvW*0.84,0); ctx.quadraticCurveTo(cvW*0.91,cvH*0.35,cvW*0.97,floorY); ctx.lineTo(cvW,floorY); ctx.closePath(); ctx.fill();
  } else if(cfg.prop === 'space'){
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for(let k=0;k<22;k++){ ctx.beginPath(); ctx.arc(((k*73)%100)/100*cvW, ((k*41)%60)/100*cvH, k%3===0?2:1, 0, Math.PI*2); ctx.fill(); }
  } else if(cfg.prop === 'lobby'){
    ctx.fillStyle = '#dc2626'; ctx.fillRect(cvW*0.42, 34, 62, 24);
    ctx.fillStyle = '#fff'; ctx.font = '900 13px sans-serif'; ctx.textAlign='center'; ctx.fillText('EXIT', cvW*0.42+31, 51);
  } else {
    // Pillars on left/right
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(10, 0, 26, floorY); ctx.fillRect(cvW-36, 0, 26, floorY);
    ctx.fillStyle = cfg.accent; ctx.fillRect(10, floorY-14, 26, 6); ctx.fillRect(cvW-36, floorY-14, 26, 6);
  }

  // Background Full-Screen Terror Layers for Boss C1..C4 Ultimates!
  if(enemyVfx){
    const ep = (now - enemyVfx.t0) / 1000 / enemyVfx.dur;
    if(ep >= 1){ enemyVfx = null; }
    else if(enemyVfx.id.startsWith('C')){
      const dark = Math.sin(Math.min(1, ep / 0.92) * Math.PI);
      if(enemyVfx.id === 'C1'){
        ctx.fillStyle = `rgba(10,0,12,${0.86 * dark})`; ctx.fillRect(0, 0, cvW, cvH);
        const openP = Math.max(0, Math.min(1, (ep - 0.06) / 0.25));
        const eyeY = cvH * 0.34;
        ctx.save();
        ctx.globalAlpha = dark;
        ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 36;
        ctx.fillStyle = '#450a0a'; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cvW * 0.08, eyeY);
        ctx.quadraticCurveTo(cvW * 0.5, eyeY - 110 * openP, cvW * 0.92, eyeY);
        ctx.quadraticCurveTo(cvW * 0.5, eyeY + 110 * openP, cvW * 0.08, eyeY);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        if(openP > 0.22){
          const irisR = 40 * openP;
          const lookX = cvW * 0.5 - 30 * Math.min(1, ep * 1.5);
          const lookY = eyeY + 14 * Math.min(1, ep * 1.5);
          const ig = ctx.createRadialGradient(lookX, lookY, 3, lookX, lookY, irisR);
          ig.addColorStop(0, '#fef08a'); ig.addColorStop(0.45, '#ef4444'); ig.addColorStop(1, '#7f1d1d');
          ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(lookX, lookY, irisR, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#050505';
          ctx.beginPath(); ctx.ellipse(lookX, lookY, ep > 0.42 ? 6 : 16, irisR * 0.82, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      } else if(enemyVfx.id === 'C2'){
        ctx.fillStyle = `rgba(42,4,14,${0.78 * dark})`; ctx.fillRect(0, 0, cvW, cvH);
        ctx.save(); ctx.globalAlpha = dark;
        const my = cvH * 0.38 - ep * 32;
        ctx.shadowColor = '#dc2626'; ctx.shadowBlur = 45;
        const mg = ctx.createRadialGradient(cvW * 0.5, my, 10, cvW * 0.5, my, 82);
        mg.addColorStop(0, '#fca5a5'); mg.addColorStop(0.55, '#dc2626'); mg.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(cvW * 0.5, my, 78, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if(enemyVfx.id === 'C3'){
        ctx.fillStyle = `rgba(14,4,32,${0.84 * dark})`; ctx.fillRect(0, 0, cvW, cvH);
      } else if(enemyVfx.id === 'C4'){
        ctx.fillStyle = `rgba(8,5,24,${0.82 * dark})`; ctx.fillRect(0, 0, cvW, cvH);
        ctx.save(); ctx.globalAlpha = dark;
        const bhR = 22 + Math.sin(ep * Math.PI) * 46;
        ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 36;
        ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(cvW * 0.5, cvH * 0.34, bhR + 8, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#030108'; ctx.beginPath(); ctx.arc(cvW * 0.5, cvH * 0.34, bhR, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  }

  // Room Entity (Chest / Monster / Boss) with varied entrance animations!
  const cur = ROOM_TYPES[S.roomIdx];
  const p = 1 - enemyEnterFx; // 0 (start of entrance) -> 1 (settled)
  const chargeBack = enemyChargeFx > 0 ? 18 * (0.6 + 0.4 * Math.sin(t * 28)) : 0;
  const atkLunge = enemyAtkFx > 0 ? -Math.sin(Math.min(1, enemyAtkFx) * Math.PI) * (enemyAtkUlt ? 64 : 48) : 0;
  let ex = cvW*0.58 + chargeBack + atkLunge + (enemyHitFx>0 ? Math.sin(now/20)*10*enemyHitFx : 0);
  let ey = floorY - 22 - (enemyChargeFx>0 ? Math.abs(Math.sin(t*18))*8 : 0);
  let eAlpha = 1, eScaleX = 1, eScaleY = 1, eRot = 0;

  if(enemyEnterFx > 0.005){
    const st = enemyEnterStyle;
    if(cur.kind === 'supply'){
      ex += enemyEnterFx * enemyEnterFx * cvW * 0.45;
      ey -= Math.sin(enemyEnterFx * Math.PI) * 18;
    } else if(st === 'drop' || st === 'sirenDrop' || st === 'dunkSlam' || st === 'dragonDescent'){
      const fallP = Math.min(1, p / 0.48);
      ey -= (1 - fallP * fallP) * (cvH * 0.78);
      if(p > 0.48 && p < 0.72){
        const sq = Math.sin(((p - 0.48) / 0.24) * Math.PI);
        eScaleX = 1 + sq * 0.24; eScaleY = 1 - sq * 0.22;
      }
      if(st === 'dragonDescent' && p < 0.5) ex += (1 - p * 2) * 55;
    } else if(st === 'fade' || st === 'timeVortex' || st === 'mistEyes'){
      const vis = Math.max(0, (p - 0.22) / 0.78);
      eAlpha = vis * (0.55 + 0.45 * Math.abs(Math.sin(p * Math.PI * 5)));
      ey -= (1 - vis) * 28;
    } else if(st === 'bounce'){
      ex += (1 - p) * cvW * 0.52;
      ey -= Math.abs(Math.sin(p * Math.PI * 3)) * 54 * (1 - p * 0.55);
      eRot = (1 - p) * -0.45;
    } else if(st === 'warp' || st === 'gravityWarp'){
      const sc = Math.max(0.05, Math.min(1, (p - 0.15) / 0.65));
      eScaleX = sc; eScaleY = sc;
      eAlpha = Math.min(1, sc * 1.4);
    } else if(st === 'swing'){
      const dropP = Math.min(1, p / 0.65);
      ey -= (1 - dropP) * (cvH * 0.65);
      ex += Math.sin(p * Math.PI * 4) * 34 * (1 - p);
      eRot = Math.sin(p * Math.PI * 4) * 0.18 * (1 - p);
    } else if(st === 'kingDrop'){
      // King rushes in late after his crown tumbles in, trips slightly!
      const runP = Math.max(0, Math.min(1, (p - 0.22) / 0.55));
      ex += (1 - runP) * cvW * 0.58;
      if(p > 0.52 && p < 0.85) eRot = Math.sin(((p - 0.52) / 0.33) * Math.PI) * -0.32;
    } else if(st === 'spotlightFlash'){
      eAlpha = p < 0.45 ? 0 : Math.min(1, (p - 0.45) / 0.2);
      if(p >= 0.45 && p < 0.7){ const pop = 1 + Math.sin(((p-0.45)/0.25)*Math.PI)*0.25; eScaleX=pop; eScaleY=pop; }
    } else if(st === 'sandRise'){
      const riseP = Math.min(1, p / 0.75);
      ey += (1 - riseP) * 115;
      eAlpha = Math.min(1, riseP * 1.4);
    } else if(st === 'hammerBonk'){
      const runP = Math.max(0, Math.min(1, (p - 0.30) / 0.45));
      ex += (1 - runP) * cvW * 0.55;
      ey -= Math.abs(Math.sin(runP * Math.PI * 2)) * 26 * (1 - runP * 0.5);
    } else {
      // 'rush' & 'neonRush': high-speed dash + skid lean!
      const dashP = Math.min(1, p / 0.55);
      ex += (1 - dashP) * (1 - dashP) * cvW * 0.68;
      if(p > 0.45 && p < 0.8) eRot = Math.sin(((p - 0.45) / 0.35) * Math.PI) * 0.22;
    }
  }

  if(cur.kind === 'supply') drawChest(ex, ey, t, chestOpenFx>0 || S.phase==='cleared');
  else if(S.phase === 'battle' || enemyHitFx > 0.05) {
    // Pre-entity entrance VFX (teleport beam, strings, vortex, sirens, mist, props!)
    if(enemyEnterFx > 0.02){
      ctx.save();
      const st = enemyEnterStyle;
      if(st === 'warp' || st === 'gravityWarp'){
        const bw = (st === 'gravityWarp' ? 68 : 42) * Math.sin(p * Math.PI);
        const col = st === 'gravityWarp' ? 'rgba(168,85,247,.55)' : 'rgba(56,189,248,.55)';
        ctx.fillStyle = col; ctx.fillRect(ex - bw/2, 0, bw, floorY + 10);
        if(st === 'gravityWarp'){
          ctx.fillStyle = '#c084fc';
          for(let k=0;k<8;k++){ const rx=ex-55+k*16, ry=floorY - ((p*140+k*23)%130); ctx.fillRect(rx, ry, 5, 5); }
        }
      } else if(st === 'swing'){
        ctx.strokeStyle = 'rgba(226,232,240,.75)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ex-12, 0); ctx.lineTo(ex-12, ey-30); ctx.moveTo(ex+12, 0); ctx.lineTo(ex+12, ey-30); ctx.stroke();
      } else if(st === 'rush' || st === 'neonRush'){
        ctx.strokeStyle = st === 'neonRush' ? '#22d3ee' : 'rgba(255,255,255,.55)';
        ctx.lineWidth = st === 'neonRush' ? 4 : 2.5;
        for(let k=0;k<5;k++){ const ly = ey - 75 + k*22; ctx.beginPath(); ctx.moveTo(ex+30, ly); ctx.lineTo(ex+120+k*12, ly); ctx.stroke(); }
      } else if(st === 'sirenDrop'){
        ctx.fillStyle = Math.floor(t*10)%2===0 ? 'rgba(239,68,68,.24)' : 'rgba(59,130,246,.24)';
        ctx.fillRect(0, 0, cvW, cvH);
      } else if(st === 'timeVortex'){
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
        for(let r=0;r<3;r++){ ctx.beginPath(); ctx.arc(ex, ey-40, 26+r*22+Math.sin(t*8+r)*6, t*4+r, t*4+r+Math.PI*1.3); ctx.stroke(); }
      } else if(st === 'spotlightFlash' && p < 0.48){
        ctx.fillStyle = 'rgba(0,0,0,.78)'; ctx.fillRect(0, 0, cvW, cvH);
      } else if(st === 'sandRise'){
        ctx.fillStyle = 'rgba(251,191,36,.45)';
        for(let k=0;k<18;k++){ ctx.beginPath(); ctx.arc(((k*53+t*360)%cvW), floorY-40+Math.sin(k+t*6)*35, 3, 0, Math.PI*2); ctx.fill(); }
      } else if(st === 'mistEyes'){
        ctx.fillStyle = `rgba(15,23,42,${0.65*(1-p*0.6)})`; ctx.fillRect(0, 0, cvW, cvH);
        if(p < 0.55){
          ctx.fillStyle = '#5eead4'; ctx.shadowColor = '#5eead4'; ctx.shadowBlur = 16;
          ctx.beginPath(); ctx.arc(ex-14, ey-54, 6, 0, Math.PI*2); ctx.arc(ex+14, ey-54, 6, 0, Math.PI*2); ctx.fill();
        }
      } else if(st === 'dragonDescent'){
        ctx.fillStyle = `rgba(127,29,29,${0.48*(1-p*0.4)})`; ctx.fillRect(0, 0, cvW, cvH);
        if(p < 0.55 && Math.floor(t*14)%2===0){
          ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(ex-10, 0); ctx.lineTo(ex+18, floorY*0.4); ctx.lineTo(ex-14, floorY*0.7); ctx.lineTo(ex+8, floorY); ctx.stroke();
        }
      }
      ctx.restore();
    }

    if(enemyChargeFx > 0){
      ctx.save();
      const pulse = 0.55 + 0.45 * Math.sin(t * 24);
      const rg = ctx.createRadialGradient(ex, ey-44, 6, ex, ey-44, enemyAtkUlt ? 76 + pulse*22 : 58 + pulse*16);
      rg.addColorStop(0, enemyAtkUlt ? 'rgba(253,224,71,.75)' : 'rgba(248,113,113,.65)');
      rg.addColorStop(0.55, enemyAtkCol);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.45 + 0.35 * pulse;
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(ex, ey-44, enemyAtkUlt ? 96 : 74, 0, Math.PI*2); ctx.fill();
      ctx.restore();
    }
    const weakBoss = isBossWeak();
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, eAlpha * (weakBoss ? (0.78 + 0.14 * Math.sin(t * 14)) : 1)));
    const weakShakeX = weakBoss ? Math.sin(t * 26) * 2.5 : 0;
    const weakDroopY = weakBoss ? 12 + Math.abs(Math.sin(t * 4.5)) * 5 : 0;
    const weakTilt = weakBoss ? 0.11 + Math.sin(t * 4.5) * 0.04 : 0;
    ctx.translate(ex + weakShakeX, ey + weakDroopY);
    ctx.rotate(eRot + weakTilt);
    ctx.scale(eScaleX * (weakBoss ? 0.94 : 1), eScaleY * (weakBoss ? (0.90 + Math.sin(t * 5) * 0.04) : 1));
    drawEntity(cur.mob, cur.kind==='boss', 0, 0, t);
    ctx.restore();

    // Weakened Boss visual indicators: dripping sweat 💦, panting breath, dark smoke puffs!
    if(weakBoss && enemyEnterFx <= 0.02){
      ctx.save();
      ctx.font = '20px sans-serif'; ctx.textAlign = 'center';
      const swY = (t * 28) % 24;
      ctx.globalAlpha = 1 - swY / 24;
      ctx.fillText('💦', ex - 44, ey - 82 + swY);
      ctx.fillText('💦', ex + 40, ey - 74 + ((swY + 12) % 24));
      ctx.globalAlpha = 0.85;
      ctx.fillText('💫', ex + Math.cos(t * 5) * 24, ey - 118 + Math.sin(t * 5) * 6);
      ctx.restore();
      if(Math.random() < 0.12){
        particles.push({ x:ex + (Math.random()-0.5)*50, y:ey - 55, vx:(Math.random()-0.5)*16, vy:-34 - Math.random()*20, life:0.55, col:'#64748b', r:4 });
      }
    }

    // Funny Boss flying props (King's tumbling crown, Dunk basketball, Craftsman's falling hammer!)
    if(enemyEnterFx > 0.02){
      ctx.save();
      ctx.font = '32px sans-serif'; ctx.textAlign = 'center';
      if(enemyEnterStyle === 'kingDrop' && p < 0.72){
        const cp = Math.min(1, p / 0.45);
        const cx = cvW*0.58 - (1 - cp)*30 + Math.sin(p*12)*10;
        const cy = (floorY - 14) - Math.abs(Math.sin(cp*Math.PI*2))*85*(1-cp*0.5);
        ctx.fillText('👑', cx, cy);
      } else if(enemyEnterStyle === 'dunkSlam' && p < 0.65){
        const bp = p / 0.65;
        ctx.fillText('🏀', cvW*0.58 - 40 + bp*50, floorY - 20 - Math.abs(Math.sin(bp*Math.PI*2.5))*110);
      } else if(enemyEnterStyle === 'hammerBonk' && p < 0.65){
        const hp = p / 0.65;
        ctx.fillText(hp < 0.45 ? '🔨' : '💫', cvW*0.58 - 10, floorY - 35 - Math.abs(Math.sin(hp*Math.PI*2))*95);
      } else if(enemyEnterStyle === 'spotlightFlash' && p >= 0.45){
        ctx.fillText('🎵', ex - 48, ey - 65 - Math.sin(t*8)*10);
        ctx.fillText('🎶', ex + 48, ey - 75 + Math.sin(t*8)*10);
      }
      ctx.restore();
    }
  }

  // Hero Explorer (dash + afterimages during A1 Slash, collapse rotation when KO, spring hop on revive!)
  const enterH = heroEnterFx * heroEnterFx;
  const walkBob = corridorWalkFx > 0 ? Math.abs(Math.sin(t * 16)) * 9 * corridorWalkFx : 0;
  const standHopY = heroStandHop > 0 ? Math.sin(heroStandHop * Math.PI) * 30 : 0;
  let hx = cvW*0.25 - enterH*cvW*0.38 + (heroHitFx>0 ? Math.sin(now/20)*8 : 0);
  const hy = floorY + 38 - (heroFallAngle > 0.1 ? 0 : Math.abs(Math.sin(t*3))*3) - Math.sin(heroEnterFx*Math.PI)*14 - walkBob - standHopY;
  if(playerVfx && (playerVfx.id === 'A1' || playerVfx.id === 'A1_LITE')){
    const pp = (now - playerVfx.t0) / 1000 / playerVfx.dur;
    if(pp < 1){
      const dashTarget = ex - 64;
      const origX = hx;
      if(pp < 0.22) hx = origX + (dashTarget - origX) * (pp / 0.22);
      else if(pp < 0.72) hx = dashTarget;
      else hx = dashTarget + (origX - dashTarget) * ((pp - 0.72) / 0.28);
      if(pp < 0.30){
        ctx.save();
        ctx.globalAlpha = 0.28; drawHero(origX + (hx - origX) * 0.35, hy, t);
        ctx.globalAlpha = 0.52; drawHero(origX + (hx - origX) * 0.70, hy, t);
        ctx.restore();
      }
    }
  }

  // Radiant GREEN holy revive light pillar behind/around hero!
  if(reviveBeamFx > 0.02){
    ctx.save();
    const bw = 64 * Math.sin(Math.min(1, reviveBeamFx) * Math.PI * 0.8 + 0.2) + 22;
    const grd = ctx.createLinearGradient(hx - bw, 0, hx + bw, 0);
    grd.addColorStop(0, 'rgba(74,222,128,0)');
    grd.addColorStop(0.3, `rgba(74,222,128,${0.55 * reviveBeamFx})`);
    grd.addColorStop(0.5, `rgba(220,252,231,${0.88 * reviveBeamFx})`);
    grd.addColorStop(0.7, `rgba(74,222,128,${0.55 * reviveBeamFx})`);
    grd.addColorStop(1, 'rgba(74,222,128,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(hx - bw, 0, bw * 2, hy + 24);
    ctx.strokeStyle = `rgba(134,239,172,${reviveBeamFx})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(hx, hy + 16, 46 + (1 - reviveBeamFx) * 32, 11, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  if(heroFallAngle > 0.01){
    // Pivot around hero's feet so he visibly collapses backward onto the floor!
    const pivX = hx - 4, pivY = hy + 14;
    ctx.translate(pivX, pivY);
    ctx.rotate(-heroFallAngle * (Math.PI * 0.48));
    ctx.translate(-pivX, -pivY);
  }
  drawHero(hx, hy, t);
  ctx.restore();

  // Dizzy spinning stars above collapsed hero!
  if(heroFallAngle > 0.7){
    ctx.save();
    ctx.font = '18px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('💫', hx - 48 + Math.cos(t * 7) * 14, hy - 8 + Math.sin(t * 7) * 5);
    ctx.fillText('⭐', hx - 48 - Math.cos(t * 7) * 14, hy - 14 - Math.sin(t * 7) * 5);
    ctx.restore();
  }

  // Swaying pink Revive Heart floating down left-right-left-right ("咚咚咚咚") onto hero!
  if(reviveHeartProg >= 0 && reviveHeartProg <= 1){
    const hp = reviveHeartProg;
    const sway = Math.sin(hp * Math.PI * 5.5) * 44 * (1 - hp * 0.65);
    const heartX = hx - 10 + sway;
    const heartY = 26 + hp * (hy - 32);
    const pulse = 1 + Math.abs(Math.sin(hp * Math.PI * 8)) * 0.34;
    ctx.save();
    ctx.shadowColor = '#f472b6'; ctx.shadowBlur = 20;
    ctx.translate(heartX, heartY);
    ctx.scale(pulse, pulse);
    ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('💗', 0, 0);
    ctx.restore();
    if(Math.random() < 0.35){
      particles.push({ x:heartX, y:heartY, vx:(Math.random()-0.5)*35, vy:-20-Math.random()*25, life:0.55, col:'#f9a8d4', r:3 });
    }
  }

  // === MAX-2D ADDITIVE CINEMA PLAYER ATTACK VFX (A1 Slash / A2 Starlight Meteor / A3 Hyper Railgun) ===
  if(playerVfx){
    const pp = (now - playerVfx.t0) / 1000 / playerVfx.dur;
    if(pp >= 1){ playerVfx = null; }
    else {
      const id = playerVfx.id;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if(id === 'A1' || id === 'A1_LITE'){
        const slashes = id === 'A1'
          ? [
              { s:0.12, e:0.46, x1:ex-72, y1:ey-108, x2:ex+74, y2:ey-10, col:'#38bdf8', w:20 },
              { s:0.24, e:0.58, x1:ex+76, y1:ey-112, x2:ex-74, y2:ey-12, col:'#f472b6', w:20 },
              { s:0.38, e:0.74, x1:ex-98, y1:ey-62,  x2:ex+98, y2:ey-62, col:'#fde047', w:24 },
              { s:0.50, e:0.90, x1:ex,    y1:ey-130, x2:ex,    y2:ey+12, col:'#fef08a', w:26 }
            ]
          : [
              { s:0.10, e:0.55, x1:ex-60, y1:ey-95, x2:ex+62, y2:ey-15, col:'#38bdf8', w:15 },
              { s:0.28, e:0.80, x1:ex+64, y1:ey-98, x2:ex-62, y2:ey-18, col:'#fde047', w:16 }
            ];
        slashes.forEach(sl => {
          if(pp >= sl.s && pp <= sl.e){
            const sp = (pp - sl.s) / (sl.e - sl.s);
            ctx.globalAlpha = 1 - sp;
            ctx.strokeStyle = sl.col; ctx.lineWidth = sl.w * (1 - sp * 0.45); ctx.lineCap = 'round';
            ctx.shadowColor = sl.col; ctx.shadowBlur = 26;
            ctx.beginPath(); ctx.moveTo(sl.x1, sl.y1); ctx.lineTo(sl.x2, sl.y2); ctx.stroke();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(4, sl.w * 0.34); ctx.stroke();
          }
        });
      } else if(id === 'A2'){
        // 6 falling starlight comets + giant heavenly pillar!
        for(let i = 0; i < 6; i++){
          const st = i * 0.065;
          if(pp > st && pp < st + 0.34){
            const cp = (pp - st) / 0.34;
            const cx = ex - 65 + i * 26 - (1 - cp) * 120;
            const cy = (ey - 40) - (1 - cp) * 250;
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 10; ctx.shadowColor = '#fde047'; ctx.shadowBlur = 20;
            ctx.beginPath(); ctx.moveTo(cx - 38, cy - 72); ctx.lineTo(cx, cy); ctx.stroke();
            ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
          }
        }
        if(pp > 0.38 && pp < 0.90){
          const bp = (pp - 0.38) / 0.52;
          const bw = 90 * Math.sin(bp * Math.PI);
          const grd = ctx.createLinearGradient(ex - bw, 0, ex + bw, 0);
          grd.addColorStop(0, 'rgba(56,189,248,0)'); grd.addColorStop(0.35, 'rgba(56,189,248,0.85)');
          grd.addColorStop(0.5, 'rgba(255,255,255,0.98)'); grd.addColorStop(0.65, 'rgba(250,204,21,0.85)'); grd.addColorStop(1, 'rgba(250,204,21,0)');
          ctx.fillStyle = grd; ctx.fillRect(ex - bw, 0, bw * 2, floorY + 26);
        }
      } else if(id === 'A3' || id === 'A3_LITE'){
        const isBig = id === 'A3';
        const gx = hx + 34, gy = hy - 44;
        const alpha = Math.sin(pp * Math.PI);
        ctx.globalAlpha = Math.min(1, alpha * 1.4);
        ctx.strokeStyle = isBig ? '#fde047' : '#38bdf8';
        ctx.lineWidth = (isBig ? 52 : 24) * alpha; ctx.lineCap = 'round';
        ctx.shadowColor = isBig ? '#fde047' : '#38bdf8'; ctx.shadowBlur = 32;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(isBig ? cvW + 30 : ex, ey - 50); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = (isBig ? 20 : 9) * alpha; ctx.stroke();
        drawLightningBolt(ctx, gx, gy, ex, ey - 50, isBig ? '#fde047' : '#67e8f9', isBig ? 6 : 4);
      } else {
        // Upgraded crisp additive normal beam + shock ring
        const gx = hx + 34, gy = hy - 44;
        const alpha = 1 - pp;
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 14 * alpha; ctx.lineCap = 'round';
        ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 20;
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(ex, ey - 48); ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * alpha; ctx.stroke();
        ctx.beginPath(); ctx.arc(ex, ey - 48, 12 + pp * 48, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
  }

  // === MAX-2D CINEMA ENEMY & FULL-SCREEN TERROR BOSS VFX (B1/B2 & C1..C4) ===
  if(enemyVfx){
    const ep = (now - enemyVfx.t0) / 1000 / enemyVfx.dur;
    if(ep < 1){
      const id = enemyVfx.id;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if(id === 'B1'){
        // 3 crimson-purple claw slashes ripping across hero!
        [-22, 0, 22].forEach((off, idx) => {
          const lp = Math.max(0, Math.min(1, (ep - idx * 0.10) * 2.1));
          if(lp > 0){
            ctx.globalAlpha = 1 - ep * 0.8;
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 12; ctx.lineCap = 'round';
            ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 20;
            const x1 = hx + 44 + off, y1 = hy - 84 + off * 0.45;
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 92 * lp, y1 + 92 * lp); ctx.stroke();
            ctx.strokeStyle = '#fecaca'; ctx.lineWidth = 3.5; ctx.stroke();
          }
        });
      } else if(id === 'B2'){
        // 4 curving homing energy orbs!
        for(let i = 0; i < 4; i++){
          const st = i * 0.11;
          if(ep > st && ep < st + 0.46){
            const bp = (ep - st) / 0.46;
            const arc = (i % 2 === 0 ? -1 : 1) * (58 + i * 14);
            const ox = ex + (hx - ex) * bp;
            const oy = (ey - 55) + ((hy - 34) - (ey - 55)) * bp + Math.sin(bp * Math.PI) * arc;
            ctx.shadowColor = '#f97316'; ctx.shadowBlur = 20;
            ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(ox, oy, 13, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(ox, oy, 6, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else if(id === 'C1' && ep > 0.32 && ep < 0.90){
        const bp = (ep - 0.32) / 0.58;
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 44 * Math.sin(bp * Math.PI); ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 34;
        ctx.beginPath(); ctx.moveTo(cvW * 0.46, cvH * 0.36); ctx.lineTo(hx, hy - 36); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 14 * Math.sin(bp * Math.PI); ctx.stroke();
      } else if(id === 'C2' && ep > 0.20 && ep < 0.88){
        for(let i = 0; i < 7; i++){
          const bx = cvW * (0.10 + i * 0.13);
          if(ep > 0.20 + i * 0.055 && ep < 0.50 + i * 0.055){
            drawLightningBolt(ctx, bx + 16, 0, bx - 10, floorY + 34, i % 2 === 0 ? '#a855f7' : '#fde047', 10);
          }
        }
      } else if(id === 'C3'){
        const crP = Math.min(1, ep / 0.38);
        ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3.5; ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 18;
        [[cvW*0.5,cvH*0.4,cvW*0.06,cvH*0.08],[cvW*0.5,cvH*0.4,cvW*0.94,cvH*0.14],[cvW*0.5,cvH*0.4,cvW*0.10,cvH*0.86],[cvW*0.5,cvH*0.4,cvW*0.90,cvH*0.84],[cvW*0.5,cvH*0.4,cvW*0.46,0]].forEach(([x1,y1,x2,y2]) => {
          const mx = x1 + (x2 - x1) * 0.5 + 16, my = y1 + (y2 - y1) * 0.5 - 12;
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + (mx - x1) * crP, y1 + (my - y1) * crP); ctx.lineTo(x1 + (x2 - x1) * crP, y1 + (y2 - y1) * crP); ctx.stroke();
        });
        if(ep > 0.42 && ep < 0.88){
          const cp = (ep - 0.42) / 0.46;
          [-40, 0, 40].forEach(off => {
            ctx.globalAlpha = 1 - cp * 0.65;
            ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 26; ctx.lineCap = 'round';
            ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 26;
            ctx.beginPath(); ctx.moveTo(cvW, off + 36); ctx.lineTo(cvW * (1 - cp * 1.35), cvH * 0.68 + off); ctx.stroke();
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 8; ctx.stroke();
          });
        }
      } else if(id === 'C4' && ep > 0.24 && ep < 0.92){
        for(let i = 0; i < 8; i++){
          const st = 0.24 + i * 0.05;
          if(ep > st && ep < st + 0.36){
            const mp = (ep - st) / 0.36;
            const mx = cvW * (0.18 + i * 0.13) - mp * 150;
            const my = -30 + mp * (cvH + 60);
            ctx.strokeStyle = '#f97316'; ctx.lineWidth = 24; ctx.lineCap = 'round';
            ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 24;
            ctx.beginPath(); ctx.moveTo(mx + 52, my - 88); ctx.lineTo(mx, my); ctx.stroke();
            ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(mx, my, 12, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
      ctx.restore();
    }
  }

  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => {
    p.life -= 0.022; p.x += p.vx*0.016; p.y += p.vy*0.016; p.vy += 120*0.016;
    ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2); ctx.fill(); ctx.globalAlpha = 1;
  });

  // Post-processing: Manga Impact Flash + RGB Chromatic Glitch Scanlines (Boss Terror!)
  if(invertFlashFx > 0.02){
    ctx.save();
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.75, invertFlashFx * 0.75)})`;
    ctx.fillRect(0, 0, cvW, cvH);
    ctx.restore();
  }
  if(glitchFx > 0.04){
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for(let k = 0; k < 5; k++){
      const gy = Math.random() * cvH, gh = 3 + Math.random() * 14;
      ctx.fillStyle = k % 2 === 0 ? `rgba(239,68,68,${0.32 * glitchFx})` : `rgba(56,189,248,${0.30 * glitchFx})`;
      ctx.fillRect(0, gy, cvW, gh);
    }
    ctx.restore();
  }

  ctx.restore();

  // Render floating damage text in unzoomed screen space so camera zoom/shake never clips edges
  if(floatDmg){
    const dt = (now - floatDmg.t0)/1000;
    if(dt < 1.15){
      const rawFx = (floatDmg.x !== undefined) ? floatDmg.x : ex;
      const fy = (floatDmg.y !== undefined) ? floatDmg.y : (ey - 75);
      ctx.save(); ctx.globalAlpha = 1 - dt/1.15;
      ctx.font = '900 22px -apple-system,sans-serif'; ctx.textAlign='center';
      const maxW = Math.max(80, cvW - 24);
      const tw = Math.min(maxW, ctx.measureText(floatDmg.txt).width);
      const fx = Math.max(tw / 2 + 12, Math.min(cvW - tw / 2 - 12, rawFx));
      ctx.lineWidth = 5; ctx.strokeStyle = '#1c1917';
      const floatY = Math.max(26, fy - dt*42);
      ctx.strokeText(floatDmg.txt, fx, floatY, maxW);
      ctx.fillStyle = floatDmg.col; ctx.fillText(floatDmg.txt, fx, floatY, maxW);
      ctx.restore();
    } else floatDmg = null;
  }

  if(invertFlashFx>0) invertFlashFx = Math.max(0, invertFlashFx - dt * 4.5);
  if(glitchFx>0) glitchFx = Math.max(0, glitchFx - dt * 1.4);
  if(beamFx>0) beamFx = Math.max(0, beamFx-0.055);
  if(enemyHitFx>0) enemyHitFx = Math.max(0, enemyHitFx-0.05);
  if(heroHitFx>0) heroHitFx = Math.max(0, heroHitFx-0.04);
  if(enemyAtkFx>0) enemyAtkFx = Math.max(0, enemyAtkFx-0.018);
  if(stageShakeFx>0) stageShakeFx = Math.max(0, stageShakeFx-0.032);
  if(walkFx>0) walkFx = Math.max(0, walkFx-0.05);
  if(corridorWalkFx>0) corridorWalkFx = Math.max(0, corridorWalkFx - dt / 1.15);
  if(heroEnterFx>0) heroEnterFx = Math.max(0, heroEnterFx - dt / 0.55);
  if(enemyEnterFx>0) enemyEnterFx = Math.max(0, enemyEnterFx - dt / Math.max(0.35, enemyEnterDur));
  if(bossIntroFx>0) bossIntroFx = Math.max(0, bossIntroFx - dt / 1.95);
  if(heroFallAngle !== heroFallTarget){
    const dir = heroFallTarget > heroFallAngle ? 1 : -1;
    heroFallAngle = dir > 0 ? Math.min(heroFallTarget, heroFallAngle + dt * 3.4) : Math.max(heroFallTarget, heroFallAngle - dt * 4.5);
  }
  if(reviveHeartProg >= 0){
    reviveHeartProg = Math.min(1, reviveHeartProg + dt / 1.5);
  }
  if(reviveBeamFx > 0) reviveBeamFx = Math.max(0, reviveBeamFx - dt / 0.95);
  if(heroStandHop > 0) heroStandHop = Math.max(0, heroStandHop - dt / 0.45);
}

function snapshotHero(){
  return { weaponLv:S.weaponLv, armorLv:S.armorLv, shoeLv:S.shoeLv, hpLv:S.hpLv, shield:S.shield };
}

/* ==================== 專屬裝備／體格進化動畫 ==================== */
let upgRaf = 0;
function playUpgradeAnim(info){
  const ov = document.getElementById('upgradeOverlay');
  const ucv = document.getElementById('upgCanvas');
  const fl = document.getElementById('upgFlash');
  const okBtn = document.getElementById('upgOkBtn');
  document.getElementById('upgTag').textContent = info.tag;
  document.getElementById('upgLvRow').textContent = `Lv.${info.oldLv} ➔ Lv.${info.newLv}`;
  document.getElementById('upgName').textContent = '進化蓄力中…';
  document.getElementById('upgStat').textContent = info.stat;
  okBtn.disabled = true;
  okBtn.style.opacity = '0.5';
  ov.classList.remove('hidden');

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = ucv.parentElement.getBoundingClientRect();
  const w = Math.max(240, rect.width || 300), h = Math.max(180, rect.height || 210);
  ucv.width = Math.round(w * dpr); ucv.height = Math.round(h * dpr);
  const uctx = ucv.getContext('2d');
  uctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  uctx.imageSmoothingEnabled = false;

  const t0 = performance.now();
  let transformed = false;
  const sparks = Array.from({length: 28}, (_, i) => ({
    ang: (i / 28) * Math.PI * 2,
    r: 20 + Math.random() * 75,
    sp: 2 + Math.random() * 3,
    col: i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#38bdf8' : '#f472b6',
    sz: 3 + (i % 3) * 2
  }));

  // Charge-up chime
  beep(330, 0.14, 'triangle', 0.11, 140);
  setTimeout(() => beep(440, 0.14, 'triangle', 0.11, 180), 220);
  setTimeout(() => beep(587, 0.16, 'triangle', 0.12, 220), 460);

  cancelAnimationFrame(upgRaf);
  function loop(now){
    const el = (now - t0) / 1000;
    const t = now / 1000;
    uctx.clearRect(0, 0, w, h);

    // Pedestal & radial glow
    const cx = w * 0.5, cy = h * 0.74;
    const rg = uctx.createRadialGradient(cx, cy - 36, 10, cx, cy - 36, 108);
    rg.addColorStop(0, transformed ? 'rgba(250,204,21,0.42)' : 'rgba(56,189,248,0.32)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    uctx.fillStyle = rg;
    uctx.fillRect(0, 0, w, h);

    // Pixel magic pedestal
    uctx.fillStyle = 'rgba(250,204,21,0.22)';
    uctx.beginPath(); uctx.ellipse(cx, cy + 16, 62, 13, 0, 0, Math.PI * 2); uctx.fill();
    uctx.strokeStyle = transformed ? '#fde047' : '#38bdf8';
    uctx.lineWidth = 2.5;
    uctx.beginPath(); uctx.ellipse(cx, cy + 16, 62 + Math.sin(t * 6) * 4, 13, 0, 0, Math.PI * 2); uctx.stroke();

    // Charge-up light pillars before transformation
    if(el < 0.85){
      const cp = el / 0.85;
      uctx.fillStyle = `rgba(254,240,138,${0.12 + cp * 0.45})`;
      const bw = 34 + cp * 48;
      uctx.fillRect(cx - bw / 2, 0, bw, h);
    }

    // Transformation moment at 0.85s!
    if(!transformed && el >= 0.85){
      transformed = true;
      fl.classList.add('on');
      setTimeout(() => fl.classList.remove('on'), 120);
      sfxWin();
      document.getElementById('upgName').textContent = info.name;
      okBtn.disabled = false;
      okBtn.style.opacity = '1';
    }

    // Pixel sparkles (inward during charge, outward celebration after!)
    sparks.forEach(sp => {
      let sx, sy;
      if(!transformed){
        const r = sp.r * (1 - el / 0.85) + 12;
        sx = cx + Math.cos(sp.ang + el * sp.sp * 2) * r;
        sy = cy - 42 + Math.sin(sp.ang + el * sp.sp * 2) * r * 0.65;
      } else {
        const dt2 = el - 0.85;
        const r = 18 + (dt2 * 78 + sp.r) % 95;
        sx = cx + Math.cos(sp.ang + dt2 * 1.4) * r;
        sy = cy - 46 + Math.sin(sp.ang + dt2 * 1.4) * r * 0.6 - Math.sin(dt2 * 4) * 8;
      }
      uctx.fillStyle = sp.col;
      uctx.fillRect(Math.round(sx), Math.round(sy), sp.sz, sp.sz);
    });

    // Draw Zoomed-In Pixel Hero (OLD before 0.85s -> NEW after 0.85s!)
    const bounce = transformed ? Math.abs(Math.sin((el - 0.85) * 6.5)) * 10 * Math.max(0.25, 1 - (el - 0.85) * 0.35) : Math.sin(el * 28) * 2;
    drawHeroPixel(uctx, cx - 4, cy - bounce, t, transformed ? info.next : info.prev, 1.42);

    if(!ov.classList.contains('hidden')) upgRaf = requestAnimationFrame(loop);
  }
  upgRaf = requestAnimationFrame(loop);

  okBtn.onclick = () => {
    cancelAnimationFrame(upgRaf);
    ov.classList.add('hidden');
    spawnBurst(cvW * 0.25, cvH * 0.62, '#fde047', 22);
    updateUI();
  };
}

/* ==================== 勇者鬥惡龍風格高解析像素主角（4屬性×8階段全視覺進化） ==================== */
function drawHero(x, y, t){
  drawHeroPixel(ctx, x, y, t, S, 1.32);
}

function drawHeroPixel(c, x, y, t, st, zoom=1.0){
  const wLv = Math.min(8, Math.max(1, st.weaponLv || 1));
  const aLv = Math.min(8, Math.max(1, st.armorLv || 1));
  const sLv = Math.min(8, Math.max(1, st.shoeLv || 1));
  const hLv = Math.min(8, Math.max(1, st.hpLv || 1));

  // Height & muscle scaling driven by hpLv (1..8)! Sleek JRPG proportions even at Lv.1-2!
  const hScale = 1.06 + (hLv - 1) * 0.055; // 1.06 (agile kid) -> 1.44 (tall heroic)
  const wScale = 0.82 + (hLv - 1) * 0.046; // 0.82 (slim) -> 1.14 (broad & muscular)
  const u = 3.0 * zoom;                    // Crisp pixel unit size
  const rideLift = (sLv >= 7 ? 7 : sLv === 6 ? 5 : sLv === 5 ? 3 : 0) * zoom;
  const stepPhase = (corridorWalkFx > 0 || heroEnterFx > 0) ? Math.sin(t * 20) : Math.sin(t * 3.5) * 0.25;

  c.save();
  c.imageSmoothingEnabled = false;

  // Ground shadow
  c.fillStyle = 'rgba(0,0,0,.46)';
  c.beginPath();
  c.ellipse(x, y + 17 * zoom, (22 + hLv * 1.4) * zoom, 6.5 * zoom, 0, 0, Math.PI * 2);
  c.fill();

  // Vitality / Legendary Aura (high HP or high Armor)
  if(hLv >= 6 || aLv >= 6){
    c.save();
    const auraCol = aLv >= 8 ? 'rgba(253,224,71,.75)' : aLv >= 7 ? 'rgba(192,132,252,.65)' : hLv >= 7 ? 'rgba(74,222,128,.6)' : 'rgba(56,189,248,.55)';
    c.strokeStyle = auraCol;
    c.lineWidth = (2 + (aLv >= 7 ? 1.5 : 0.6)) * zoom;
    c.shadowColor = auraCol; c.shadowBlur = 12 * zoom;
    c.beginPath();
    c.ellipse(x, y - 24 * hScale * zoom, (28 + hLv * 1.2) * zoom, (34 * hScale) * zoom, 0, 0, Math.PI * 2);
    c.stroke();
    c.restore();
  }

  // Active Shop Shield bubble
  if(st.shield){
    c.save();
    c.strokeStyle = 'rgba(56,189,248,.92)'; c.lineWidth = 3 * zoom;
    c.shadowColor = '#38bdf8'; c.shadowBlur = 14 * zoom;
    c.beginPath(); c.arc(x, y - 28 * zoom, 42 * zoom + Math.sin(t * 6) * 2, 0, Math.PI * 2); c.stroke();
    c.restore();
  }

  // Helper: draw crisp pixel block in hero-local pixel grid (origin at feet center)
  const ox = x, oy = y + 14 * zoom - rideLift;
  const px = (gx, gy, gw, gh, col) => {
    c.fillStyle = col;
    c.fillRect(
      Math.round(ox + gx * u * wScale),
      Math.round(oy + gy * u * hScale),
      Math.max(1, Math.round(gw * u * wScale)),
      Math.max(1, Math.round(gh * u * hScale))
    );
  };
  // Unscaled-height helper for shoes/vehicles so wheels stay crisp circles/pixels
  const fx = (gx, gy, gw, gh, col) => {
    c.fillStyle = col;
    c.fillRect(
      Math.round(ox + gx * u),
      Math.round(oy + gy * u),
      Math.max(1, Math.round(gw * u)),
      Math.max(1, Math.round(gh * u))
    );
  };
  const OUT = '#111827';

  // === 1. BACK CAPE / BACKPACK (behind body) ===
  if(aLv === 1){
    // School backpack
    px(-7.8, -15.6, 5, 8, OUT);
    px(-6.8, -14.6, 3, 6, '#92400e');
    px(-6.8, -13.6, 3, 1, '#f59e0b');
  } else if(aLv >= 5){
    // Flowing Dragon Quest Hero Cape!
    const flutter = Math.round(Math.sin(t * 7) * 1.2);
    const capeCol = aLv >= 8 ? '#facc15' : aLv >= 7 ? '#581c87' : '#dc2626';
    const capeDark = aLv >= 8 ? '#b45309' : aLv >= 7 ? '#3b0764' : '#991b1b';
    px(-9.8 + flutter, -15.6, 7, 13.5, OUT);
    px(-8.8 + flutter, -14.6, 5, 11.5, capeCol);
    px(-8.8 + flutter, -5.2, 5, 2, capeDark);
  }

  // === 2. AGILITY / FOOTWEAR & VEHICLES (Lv.1 光腳 → Lv.8 極光風火輪) ===
  const lOff = Math.round(stepPhase * 1.4);
  const rOff = -lOff;
  if(sLv === 6){
    // Lv.6 街頭滑板 (Skateboard under feet!)
    const sbTilt = Math.sin(t * 5) * 0.8;
    fx(-9, 1 + sbTilt, 18, 2.5, OUT);
    fx(-8, 1.3 + sbTilt, 16, 1.6, '#14b8a6');
    fx(-6, 1.3 + sbTilt, 12, 0.8, '#fde047');
    fx(-7, 3.2 + sbTilt, 3, 2.2, '#f97316');
    fx(4, 3.2 + sbTilt, 3, 2.2, '#f97316');
    fx(-6, 3.8 + sbTilt, 1, 1, '#fff');
    fx(5, 3.8 + sbTilt, 1, 1, '#fff');
  } else if(sLv >= 7){
    // Lv.7 哪吒風火輪 / Lv.8 極光風火輪 (Twin blazing spinning fire wheels!)
    const isL8 = sLv >= 8;
    const flk = Math.floor(t * 14) % 2;
    [-4.5, 4.5].forEach(wx => {
      c.save();
      c.shadowColor = isL8 ? '#38bdf8' : '#f97316'; c.shadowBlur = 12 * zoom;
      fx(wx - 3, 0, 6, 6, isL8 ? '#0ea5e9' : '#dc2626');
      fx(wx - 2, 1, 4, 4, isL8 ? '#fef08a' : '#f97316');
      fx(wx - 1, 2, 2, 2, '#ffffff');
      // Trailing pixel flames
      fx(wx - 5 - flk, 1, 2, 2, isL8 ? '#67e8f9' : '#fde047');
      fx(wx - 6 + flk, 3, 2, 1.5, isL8 ? '#fde047' : '#ef4444');
      if(isL8){
        // Lv.8 Pixel speed wings behind ankles
        fx(-11, -3 + flk, 5, 2, '#fef08a');
        fx(-13, -5 + flk, 4, 2, '#67e8f9');
      }
      c.restore();
    });
  }

  // === 3. LEGS & FEET ===
  const pantCol = aLv >= 7 ? '#1e1b4b' : aLv >= 5 ? '#1e3a8a' : aLv >= 3 ? '#334155' : '#1e293b';
  // Left leg (taller heroic stride)
  px(-4.4, -6.8, 3.8, 6.8, OUT); px(-3.7, -6.2, 2.5, 5.9, pantCol);
  // Right leg
  px(0.6, -6.8, 3.8, 6.8, OUT); px(1.3, -6.2, 2.5, 5.9, pantCol);

  // Feet / Shoes (Lv.1..5+ on feet)
  const drawFoot = (fxPos, dy) => {
    if(sLv === 1){
      // Lv.1 光腳 (barefoot!)
      fx(fxPos - 0.5, -0.5 + dy, 4.8, 2.5, OUT);
      fx(fxPos, 0 + dy, 3.8, 1.7, '#f6c79c');
      fx(fxPos + 2.8, 0.4 + dy, 1, 1.2, '#e0a579');
    } else if(sLv === 2){
      // Lv.2 藍白拖鞋
      fx(fxPos - 0.5, -0.5 + dy, 5.2, 2.7, OUT);
      fx(fxPos, 0.5 + dy, 4.2, 1.3, '#ffffff');
      fx(fxPos + 0.6, -0.1 + dy, 2.8, 1.1, '#2563eb');
    } else if(sLv === 3){
      // Lv.3 帆布鞋
      fx(fxPos - 0.5, -0.8 + dy, 5.2, 3, OUT);
      fx(fxPos, -0.2 + dy, 4.2, 1.8, '#1e3a8a');
      fx(fxPos + 2.8, 0.3 + dy, 1.4, 1.2, '#ffffff');
      fx(fxPos, 1.2 + dy, 4.2, 0.7, '#e2e8f0');
    } else if(sLv === 4){
      // Lv.4 運動球鞋
      fx(fxPos - 0.6, -1.1 + dy, 5.5, 3.3, OUT);
      fx(fxPos, -0.6 + dy, 4.4, 2.1, '#ef4444');
      fx(fxPos + 0.8, 0 + dy, 2.6, 0.8, '#fde047');
      fx(fxPos, 1.1 + dy, 4.5, 0.8, '#ffffff');
    } else if(sLv === 5){
      // Lv.5 直排溜冰鞋 (inline skates!)
      fx(fxPos - 0.6, -1.4 + dy, 5.6, 3.2, OUT);
      fx(fxPos, -0.9 + dy, 4.4, 2.1, '#38bdf8');
      fx(fxPos + 0.5, -0.3 + dy, 3.2, 0.7, '#e0f2fe');
      fx(fxPos + 0.2, 1.6 + dy, 1.2, 1.3, '#fde047');
      fx(fxPos + 1.8, 1.6 + dy, 1.2, 1.3, '#22d3ee');
      fx(fxPos + 3.4, 1.6 + dy, 1.2, 1.3, '#fde047');
    } else {
      // Lv.6..8 sleek hero boots atop skateboard / fire-wheels
      const bCol = sLv >= 8 ? '#fde047' : sLv === 7 ? '#ef4444' : '#0f766e';
      fx(fxPos - 0.5, -1.2, 5.2, 2.8, OUT);
      fx(fxPos, -0.7, 4.2, 1.8, bCol);
      fx(fxPos + 0.5, 0.3, 3.2, 0.7, '#fef08a');
    }
  };
  drawFoot(-4.5, lOff * 0.35);
  drawFoot(0.5, rOff * 0.35);

  // === 4. TORSO / ARMOR (Lv.1..8) + MUSCLE DEFINITION (hpLv 4..8) ===
  const armPal = [
    null,
    { main:'#ea580c', hi:'#fb923c', trim:'#fde047', belt:'#78350f' }, // Lv1 學生便服
    { main:'#a16207', hi:'#ca8a04', trim:'#fef3c7', belt:'#451a03' }, // Lv2 皮革背心
    { main:'#64748b', hi:'#cbd5e1', trim:'#94a3b8', belt:'#1e293b' }, // Lv3 鋼板胸甲
    { main:'#cbd5e1', hi:'#f8fafc', trim:'#38bdf8', belt:'#1d4ed8' }, // Lv4 騎士銀甲
    { main:'#0284c7', hi:'#67e8f9', trim:'#e0f2fe', belt:'#f59e0b' }, // Lv5 秘銀戰甲
    { main:'#f8fafc', hi:'#ffffff', trim:'#facc15', belt:'#b45309' }, // Lv6 聖騎士金甲
    { main:'#581c87', hi:'#a855f7', trim:'#fde047', belt:'#dc2626' }, // Lv7 龍鱗紫金甲
    { main:'#facc15', hi:'#fef9c3', trim:'#38bdf8', belt:'#ffffff' }  // Lv8 傳說永恆聖甲
  ][aLv];

  // Torso base
  px(-5.6, -16.2, 11.2, 10.2, OUT);
  px(-4.6, -15.2, 9.2, 8.2, armPal.main);
  // Chest highlight / armor breastplate pixels
  px(-3.4, -14.3, 6.8, 3.2, armPal.hi);
  // Center emblem for Lv.3+ armor
  if(aLv >= 3){
    px(-1.2, -13.9, 2.4, 2.6, armPal.trim);
  }
  // Sculpted muscle chest / abs pixels for high hpLv (Lv.5+)!
  if(hLv >= 5){
    px(-3.4, -10.9, 2.7, 1.3, armPal.hi);
    px(0.7, -10.9, 2.7, 1.3, armPal.hi);
    if(hLv >= 7){
      px(-2.7, -9.3, 2.1, 1.1, armPal.hi);
      px(0.6, -9.3, 2.1, 1.1, armPal.hi);
    }
  }
  // Belt + buckle
  px(-4.6, -8.2, 9.2, 1.4, armPal.belt);
  px(-1.2, -8.4, 2.4, 1.8, '#fde047');

  // Shoulder Pauldrons (armor Lv.3+) & Broad Muscular Shoulders (hpLv 4+)
  if(aLv >= 3 || hLv >= 4){
    const pCol = aLv >= 3 ? armPal.hi : '#f6c79c';
    const pW = hLv >= 6 ? 4.2 : 3.2;
    px(-6.2 - (pW - 3), -16.4, pW + 0.9, 4.2, OUT);
    px(-5.5 - (pW - 3), -15.6, pW - 0.4, 2.8, pCol);
    px(4.3, -16.4, pW + 0.9, 4.2, OUT);
    px(4.9, -15.6, pW - 0.4, 2.8, pCol);
  }
  // Blue scarf for Lv.4 Knight
  if(aLv === 4){
    px(-5.3, -16.2, 10.6, 2.2, '#38bdf8');
    px(-7.2, -15.1, 2.4, 4.5, '#0284c7');
  }

  // Left arm (biceps grow with hpLv!)
  const armW = hLv >= 6 ? 3.8 : hLv >= 4 ? 3.1 : 2.5;
  px(-6.0 - (armW - 2.5), -13.1, armW + 1.1, 6.2, OUT);
  px(-5.3 - (armW - 2.5), -12.4, armW, 4.8, hLv >= 5 ? '#f6c79c' : armPal.main);
  if(hLv >= 6) px(-5.0 - (armW - 2.5), -11.8, 1.7, 2.0, '#fde68a'); // bicep shine!

  // === 5. HEAD (Dragon Quest Pixel Hero Face & Spiky Hair!) ===
  px(-5.0, -25.2, 10.0, 9.2, OUT);
  px(-4.0, -24.2, 8.0, 7.4, '#f6c79c'); // face
  px(-4.0, -18.5, 8.0, 1.6, '#e5b085'); // chin shading
  // Expressive DQ pixel eyes (facing right)
  px(-1.3, -21.9, 1.7, 2.6, '#0f172a');
  px(-1.1, -21.7, 0.8, 0.9, '#ffffff');
  px(1.9, -21.9, 1.7, 2.6, '#0f172a');
  px(2.1, -21.7, 0.8, 0.9, '#ffffff');
  // Determined pixel smile
  px(0.2, -18.5, 2.3, 0.9, '#9a3412');

  // Spiky DQ Hero Hair
  px(-5.6, -26.9, 11.2, 4.5, OUT);
  px(-4.6, -26.2, 9.2, 3.2, '#451a03');
  px(-5.0, -24.7, 2.1, 4.2, '#451a03'); // sideburn
  px(-2.8, -25.9, 4.3, 1.2, '#78350f'); // hair shine
  px(2.4, -27.7, 2.5, 2.0, '#451a03');  // hero hair spike!

  // Headgear (Armor Lv.6 Circlet / Lv.7 Dragon Helm / Lv.8 Royal Crown!)
  if(aLv === 6){
    px(-4.8, -24.7, 9.6, 1.8, '#facc15');
    px(0.2, -25.1, 2.0, 2.2, '#38bdf8');
  } else if(aLv === 7){
    px(-5.6, -27.1, 11.2, 3.4, '#581c87');
    px(-6.5, -28.9, 2.1, 3.2, '#fde047'); // left horn
    px(4.4, -28.9, 2.1, 3.2, '#fde047');  // right horn
    px(-0.2, -25.9, 2.1, 1.8, '#ef4444');
  } else if(aLv >= 8){
    px(-5.0, -28.2, 10.0, 3.8, OUT);
    px(-4.2, -27.5, 8.4, 2.6, '#facc15');
    px(-4.2, -28.9, 1.9, 2.0, '#fde047');
    px(-0.9, -29.5, 2.1, 2.6, '#fde047');
    px(2.3, -28.9, 1.9, 2.0, '#fde047');
    px(-0.6, -27.1, 1.7, 1.6, '#38bdf8');
  }

  // === 6. RIGHT ARM & 8-STAGE PIXEL WEAPON (Lv.1 手電筒 → Lv.8 傳說王者聖劍) ===
  const wSwing = beamFx > 0.05 ? 0.55 : Math.sin(t * 3.5) * 0.06;
  const handX = ox + 5.0 * u * wScale;
  const handY = oy - 12.2 * u * hScale;
  // Right hand pixel
  px(4.0, -13.2, 3.5, 3.6, OUT);
  px(4.6, -12.6, 2.3, 2.4, '#f6c79c');

  c.save();
  c.translate(Math.round(handX), Math.round(handY));
  c.rotate(-0.42 + wSwing);
  const wx = (gx, gy, gw, gh, col) => {
    c.fillStyle = col;
    c.fillRect(Math.round(gx * u), Math.round(gy * u), Math.max(1, Math.round(gw * u)), Math.max(1, Math.round(gh * u)));
  };
  if(wLv === 1){
    // Lv.1 手電筒
    wx(-1, -1.8, 7.5, 3.6, OUT);
    wx(0, -1.2, 5.5, 2.4, '#334155');
    wx(5.2, -1.6, 2.0, 3.2, '#38bdf8');
    wx(6.8, -1.0, 1.2, 2.0, '#bae6fd');
  } else if(wLv === 2){
    // Lv.2 木劍
    wx(-1.5, -1, 3, 2, '#78350f');
    wx(1, -2.5, 1.5, 5, '#451a03');
    wx(2.5, -1.6, 9.5, 3.2, OUT);
    wx(2.5, -1.0, 8.8, 2.0, '#d97706');
    wx(2.5, -1.0, 8.2, 0.8, '#fbbf24');
  } else if(wLv === 3){
    // Lv.3 精鋼鐵劍
    wx(-2, -1, 3.5, 2, '#92400e');
    wx(1, -3, 1.8, 6, '#facc15');
    wx(2.8, -1.8, 11.5, 3.6, OUT);
    wx(2.8, -1.2, 10.6, 2.4, '#cbd5e1');
    wx(2.8, -1.2, 10.0, 1.0, '#ffffff');
  } else if(wLv === 4){
    // Lv.4 騎士長劍
    wx(-2.2, -1.1, 3.8, 2.2, '#1d4ed8');
    wx(1.2, -3.5, 2.0, 7, '#facc15');
    wx(3.2, -2.0, 13.5, 4.0, OUT);
    wx(3.2, -1.4, 12.6, 2.8, '#e2e8f0');
    wx(3.2, -0.5, 11.2, 0.9, '#38bdf8');
  } else if(wLv === 5){
    // Lv.5 烈焰魔劍
    c.shadowColor = '#f97316'; c.shadowBlur = 10 * zoom;
    wx(-2.2, -1.1, 3.8, 2.2, '#7f1d1d');
    wx(1.2, -3.8, 2.2, 7.6, '#f59e0b');
    wx(3.4, -2.4, 14.2, 4.8, '#991b1b');
    wx(3.4, -1.6, 13.4, 3.2, '#f97316');
    wx(4.0, -0.7, 12.2, 1.4, '#fef08a');
    wx(9 + Math.sin(t*14)*2, -3.6, 1.6, 1.6, '#fde047');
  } else if(wLv === 6){
    // Lv.6 雷電光劍
    c.shadowColor = '#38bdf8'; c.shadowBlur = 12 * zoom;
    wx(-2.2, -1.1, 3.8, 2.2, '#0f172a');
    wx(1.2, -3.8, 2.2, 7.6, '#38bdf8');
    wx(3.4, -2.2, 15.0, 4.4, '#0284c7');
    wx(3.4, -1.3, 14.4, 2.6, '#67e8f9');
    wx(3.8, -0.5, 13.6, 1.0, '#ffffff');
    wx(11, -3.8 + (Math.floor(t*16)%2)*6, 2.0, 1.4, '#fde047');
  } else if(wLv === 7){
    // Lv.7 星辰聖劍
    c.shadowColor = '#c084fc'; c.shadowBlur = 14 * zoom;
    wx(-2.5, -1.2, 4.2, 2.4, '#3b0764');
    wx(1.4, -4.4, 2.4, 8.8, '#e879f9');
    wx(3.8, -2.6, 16.0, 5.2, '#312e81');
    wx(3.8, -1.8, 15.2, 3.6, '#818cf8');
    wx(4.4, -0.7, 14.0, 1.4, '#f5d0fe');
    wx(8, -1.0, 1.4, 1.4, '#ffffff');
    wx(14, 0.2, 1.4, 1.4, '#fde047');
  } else {
    // Lv.8 傳說王者聖劍 (Dragon Quest Legendary Greatsword!)
    c.shadowColor = '#fde047'; c.shadowBlur = 18 * zoom;
    wx(-3.0, -1.3, 4.8, 2.6, '#991b1b');
    wx(-3.8, -2.0, 1.8, 4.0, '#facc15'); // pommel
    wx(1.4, -5.2, 2.8, 10.4, '#facc15'); // winged gold crossguard
    wx(0.6, -6.0, 2.0, 2.2, '#fef08a');
    wx(0.6, 3.8, 2.0, 2.2, '#fef08a');
    wx(1.8, -1.0, 1.8, 2.0, '#ef4444');  // ruby gem
    wx(4.2, -3.0, 17.5, 6.0, '#b45309');
    wx(4.2, -2.1, 16.6, 4.2, '#fde047');
    wx(4.6, -0.9, 15.6, 1.8, '#ffffff');
    wx(13 + Math.sin(t*12)*3, -4.4, 1.8, 1.8, '#ffffff');
    wx(16 - Math.sin(t*12)*2, 3.2, 1.8, 1.8, '#67e8f9');
  }
  c.restore();
  c.restore();
}

function drawChest(x, y, t, opened){
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(x,y+10,36,10,0,0,Math.PI*2); ctx.fill();
  ctx.save(); ctx.shadowColor = '#facc15'; ctx.shadowBlur = 16 + Math.sin(t*4)*8;
  ctx.fillStyle = '#92400e'; ctx.fillRect(x-30,y-26,60,34);
  ctx.fillStyle = opened ? '#fde047' : '#b45309'; ctx.fillRect(x-32, opened?y-42:y-38, 64, 14);
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; ctx.strokeRect(x-30,y-26,60,34);
  ctx.fillStyle = '#fef08a'; ctx.fillRect(x-6,y-20,12,12);
  ctx.restore();
}

function drawEntity(m, isBoss, x, y, t){
  const hover = Math.sin(t*3.2) * (isBoss ? 9 : 7);
  ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.beginPath(); ctx.ellipse(x, y+12, isBoss?48:34, 10, 0, 0, Math.PI*2); ctx.fill();
  const cy = y - 55 + hover, hit = enemyHitFx > 0.2;
  ctx.save();
  ctx.shadowColor = m.aura || '#38bdf8'; ctx.shadowBlur = isBoss ? 28 : 18;

  if(!isBoss){
    drawMobUnique(ctx, m, x, cy, t, hit);
  } else if(isBoss){
    // EPIC GIANT BOSSES (2x towering scale, pulsing floor aura, massive shoulders/wings/crown, floating energy orbs!)
    const bx = x, by = y - 82 + hover;
    // Giant pulsing floor magic circle
    ctx.save();
    ctx.strokeStyle = m.aura; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(bx, y+14, 78 + Math.sin(t*4)*5, 16, 0, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.ellipse(bx, y+14, 70, 14, 0, 0, Math.PI*2); ctx.fill();
    ctx.restore();

    // Orbiting energy wisps around ALL bosses (lose orbs as they weaken across Phases 1 -> 2 -> 3!)
    const bPh = bossPhase();
    const orbCnt = bPh === 3 ? 1 : bPh === 2 ? 2 : 4;
    for(let k=0;k<orbCnt;k++){
      const ang = t*2.4 + k*(Math.PI*2/Math.max(1, orbCnt));
      const ox = bx + Math.cos(ang)*72, oy = by + Math.sin(ang)*26;
      ctx.fillStyle = bPh === 3 ? '#94a3b8' : m.accent;
      ctx.beginPath(); ctx.arc(ox, oy, bPh === 3 ? 4.5 : 6, 0, Math.PI*2); ctx.fill();
    }

    ctx.fillStyle = hit ? '#ffffff' : (bPh === 3 ? '#3b1d26' : m.col);
    ctx.strokeStyle = bPh === 3 ? '#fb923c' : m.accent; ctx.lineWidth = 4;

    if(m.shape === 'dragon'){
      // Dragon 3-Phase Dramatic Visual Damage
      if(bPh === 3){
        // Phase 3: Both wings snapped & tattered stubs + broken wing pieces on the floor!
        ctx.beginPath();
        ctx.moveTo(bx-14, by+2); ctx.lineTo(bx-46, by+12); ctx.lineTo(bx-36, by+34); ctx.lineTo(bx-24, by+40); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx+14, by+4); ctx.lineTo(bx+42, by+18); ctx.lineTo(bx+34, by+36); ctx.lineTo(bx+22, by+42); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Fallen broken wingtips on floor
        ctx.save(); ctx.translate(bx+64, y+8); ctx.rotate(0.55);
        ctx.beginPath(); ctx.moveTo(-22,0); ctx.lineTo(22,-14); ctx.lineTo(14,12); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
        ctx.save(); ctx.translate(bx-66, y+6); ctx.rotate(-0.45);
        ctx.beginPath(); ctx.moveTo(-20,-10); ctx.lineTo(20,2); ctx.lineTo(-10,12); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else if(bPh === 2){
        // Phase 2: Left wing notched, RIGHT wing SNAPPED OFF and lying on the floor!
        ctx.beginPath();
        ctx.moveTo(bx-18, by-10); ctx.lineTo(bx-92, by-44); ctx.lineTo(bx-74, by-4); ctx.lineTo(bx-84, by+18); ctx.lineTo(bx-48, by+46); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Broken right wing stub
        ctx.beginPath();
        ctx.moveTo(bx+18, by-6); ctx.lineTo(bx+48, by-16); ctx.lineTo(bx+38, by+4); ctx.lineTo(bx+46, by+22); ctx.lineTo(bx+32, by+40); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Fallen right wingtip on the ground!
        ctx.save(); ctx.translate(bx+68, y+6); ctx.rotate(0.42);
        ctx.beginPath(); ctx.moveTo(-24,-6); ctx.lineTo(24,-18); ctx.lineTo(14,14); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.moveTo(bx-18, by-10); ctx.lineTo(bx-98, by-55); ctx.lineTo(bx-82, by+20); ctx.lineTo(bx-48, by+48); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx+18, by-10); ctx.lineTo(bx+98, by-55); ctx.lineTo(bx+82, by+20); ctx.lineTo(bx+48, by+48); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } else if(m.shape === 'mechBoss' || m.shape === 'titan'){
      // Mech / Titan 3-Phase Dramatic Visual Damage (Arms & shoulders snap off onto the floor!)
      ctx.save();
      if(bPh === 3){ ctx.translate(bx, by+18); ctx.rotate(-0.14); ctx.translate(-bx, -(by+18)); }
      ctx.fillRect(bx-68, by-24, 136, 76); ctx.strokeRect(bx-68, by-24, 136, 76);
      // Left shoulder: intact in P1 & P2, blown off in P3!
      if(bPh < 3){
        ctx.fillStyle = m.accent;
        ctx.fillRect(bx-84, by-32, 34, 44);
      } else {
        // Sparking exposed left socket
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(bx-68, by-10); ctx.lineTo(bx-86, by-18); ctx.moveTo(bx-68, by); ctx.lineTo(bx-84, by+8); ctx.stroke();
      }
      // Right shoulder: intact in P1 ONLY; snapped off in P2 & P3 with sparking wires!
      if(bPh === 1){
        ctx.fillStyle = m.accent;
        ctx.fillRect(bx+50, by-32, 34, 44);
      } else {
        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(bx+68, by-14); ctx.lineTo(bx+86, by-22); ctx.moveTo(bx+68, by-2); ctx.lineTo(bx+88, by+6); ctx.moveTo(bx+68, by+8); ctx.lineTo(bx+82, by+18); ctx.stroke();
      }
      // Chest core
      ctx.fillStyle = bPh === 3 ? (Math.sin(t*22)>0 ? '#ef4444' : '#334155') : bPh === 2 ? '#fb923c' : m.aura;
      ctx.beginPath(); ctx.arc(bx, by+16, bPh === 3 ? 13 : 20, 0, Math.PI*2); ctx.fill();
      if(bPh >= 2){
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(bx-40, by-20); ctx.lineTo(bx-14, by+6); ctx.lineTo(bx-28, by+34); ctx.stroke();
        if(bPh === 3){ ctx.beginPath(); ctx.moveTo(bx+36, by-18); ctx.lineTo(bx+10, by+14); ctx.lineTo(bx+26, by+44); ctx.stroke(); }
      }
      ctx.restore();
      // Fallen detached right shoulder/arm lying on the floor in P2 & P3!
      if(bPh >= 2){
        ctx.save(); ctx.translate(bx+68, y+6); ctx.rotate(0.62);
        ctx.fillStyle = bPh === 3 ? '#78716c' : m.accent; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
        ctx.fillRect(-18, -16, 36, 32); ctx.strokeRect(-18, -16, 36, 32);
        ctx.restore();
      }
      // Fallen detached left arm lying on the floor in P3!
      if(bPh === 3){
        ctx.save(); ctx.translate(bx-68, y+8); ctx.rotate(-0.55);
        ctx.fillStyle = '#78716c'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
        ctx.fillRect(-18, -15, 36, 30); ctx.strokeRect(-18, -15, 36, 30);
        ctx.restore();
      }
    } else if(m.shape === 'golem'){
      // Monolith Golem 3-Phase Dramatic Visual Damage (Hands crash to floor & body splits in two!)
      if(bPh === 3){
        // Body split into two crooked sliding stone halves!
        ctx.save(); ctx.translate(bx-8, by-10); ctx.rotate(-0.14);
        ctx.beginPath(); ctx.moveTo(-54, 4); ctx.lineTo(0, -40); ctx.lineTo(54, 4); ctx.lineTo(44, 24); ctx.lineTo(-46, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
        ctx.save(); ctx.translate(bx+8, by+32); ctx.rotate(0.10);
        ctx.beginPath(); ctx.moveTo(-46, -12); ctx.lineTo(46, -8); ctx.lineTo(40, 32); ctx.lineTo(-40, 32); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
        // BOTH floating hands crashed onto the floor!
        ctx.fillStyle = '#64748b';
        ctx.beginPath(); ctx.arc(bx-68, y+6, 15, 0, Math.PI*2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(bx+68, y+8, 15, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      } else if(bPh === 2){
        ctx.beginPath(); ctx.moveTo(bx-58, by-12); ctx.lineTo(bx, by-52); ctx.lineTo(bx+58, by-12); ctx.lineTo(bx+44, by+62); ctx.lineTo(bx-44, by+62); ctx.closePath(); ctx.fill(); ctx.stroke();
        // Huge diagonal fracture across stone body
        ctx.save(); ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(bx-38, by-24); ctx.lineTo(bx-4, by+4); ctx.lineTo(bx+18, by+2); ctx.lineTo(bx+42, by+38); ctx.stroke();
        ctx.restore();
        // Left hand still floating, RIGHT hand crashed onto the ground!
        ctx.fillStyle = m.accent;
        ctx.beginPath(); ctx.arc(bx-76, by+18+Math.sin(t*4)*8, 18, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(bx+68, y+6, 16, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(bx-58, by-12); ctx.lineTo(bx, by-52); ctx.lineTo(bx+58, by-12); ctx.lineTo(bx+44, by+62); ctx.lineTo(bx-44, by+62); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = m.accent;
        ctx.beginPath(); ctx.arc(bx-76, by+18+Math.sin(t*4)*8, 18, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(bx+76, by+18-Math.sin(t*4)*8, 18, 0, Math.PI*2); ctx.fill();
      }
    } else {
      // Royal Cape (King / Maestro / Pharaoh) 3-Phase Dramatic Visual Damage
      if(bPh === 3){
        // Shredded rags + fallen cape scrap on floor
        ctx.beginPath();
        ctx.moveTo(bx-44, by+48); ctx.quadraticCurveTo(bx-40, by-24, bx, by-40);
        ctx.quadraticCurveTo(bx+40, by-24, bx+44, by+42);
        ctx.lineTo(bx+26, by+22); ctx.lineTo(bx+14, by+52); ctx.lineTo(bx, by+26); ctx.lineTo(bx-14, by+54); ctx.lineTo(bx-28, by+24); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Fallen tattered cape cloth on floor
        ctx.save(); ctx.translate(bx-64, y+8); ctx.rotate(-0.35);
        ctx.beginPath(); ctx.moveTo(-24,0); ctx.lineTo(22,-8); ctx.lineTo(14,10); ctx.lineTo(-18,12); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else if(bPh === 2){
        // Right half of cape violently torn off + torn piece lying on floor!
        ctx.beginPath();
        ctx.moveTo(bx-76, by+70); ctx.quadraticCurveTo(bx-60, by-34, bx, by-46);
        ctx.quadraticCurveTo(bx+44, by-32, bx+46, by+14);
        ctx.lineTo(bx+24, by+24); ctx.lineTo(bx+34, by+52); ctx.lineTo(bx, by+44); ctx.lineTo(bx-34, by+66); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Torn cape chunk lying on floor to the right
        ctx.save(); ctx.translate(bx+64, y+8); ctx.rotate(0.4);
        ctx.beginPath(); ctx.moveTo(-22,-6); ctx.lineTo(20,-10); ctx.lineTo(16,12); ctx.lineTo(-18,8); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.moveTo(bx-78, by+72); ctx.quadraticCurveTo(bx-62, by-36, bx, by-48);
        ctx.quadraticCurveTo(bx+62, by-36, bx+78, by+72); ctx.lineTo(bx+32, by+56); ctx.lineTo(bx, by+76); ctx.lineTo(bx-32, by+56); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    }

    // Glowing giant head / mask — KNOCKED CROOKED in Phase 2, SLUMPED SIDEWAYS in Phase 3!
    ctx.save();
    if(bPh === 2){
      ctx.translate(bx - 5, by - 16);
      ctx.rotate(-0.22);
      ctx.translate(-bx, -(by - 20));
    } else if(bPh === 3){
      ctx.translate(bx + 8, by - 6);
      ctx.rotate(0.36);
      ctx.translate(-bx, -(by - 20));
    }
    ctx.fillStyle = hit ? '#fff' : (bPh === 3 ? '#64748b' : m.aura);
    ctx.beginPath(); ctx.arc(bx, by-24, 44, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = hit ? '#fff' : m.accent;
    ctx.beginPath(); ctx.ellipse(bx, by-20, 32, 36, 0, 0, Math.PI*2); ctx.fill();

    // Eyes: P1 fierce glow -> P2 one eye squinting ">" in pain -> P3 dizzy/exhausted X / > < eyes!
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
    if(bPh === 3){
      // Exhausted "> <" wincing eyes
      ctx.beginPath(); ctx.moveTo(bx-20, by-31); ctx.lineTo(bx-8, by-25); ctx.lineTo(bx-20, by-19); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx+20, by-31); ctx.lineTo(bx+8, by-25); ctx.lineTo(bx+20, by-19); ctx.stroke();
    } else if(bPh === 2){
      // Left eye wincing ">", right eye shocked wide!
      ctx.beginPath(); ctx.moveTo(bx-20, by-31); ctx.lineTo(bx-8, by-25); ctx.lineTo(bx-20, by-19); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(bx+12, by-26, 8, 7, 0.1, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(bx+12, by-26, 3.2, 0, Math.PI*2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.ellipse(bx-12, by-26, 8, 6, -0.2, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx+12, by-26, 8, 6, 0.2, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(bx-12, by-26, 3.5, 0, Math.PI*2); ctx.arc(bx+12, by-26, 3.5, 0, Math.PI*2); ctx.fill();
    }

    // Cracks & battle band-aid on face in P2 & P3
    if(bPh >= 2){
      ctx.save();
      ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(bx-18, by-50); ctx.lineTo(bx-6, by-34); ctx.lineTo(bx-14, by-18); ctx.stroke();
      // Band-aid on cheek in P2 & P3!
      ctx.translate(bx+16, by-12); ctx.rotate(-0.35);
      ctx.fillStyle = '#fde68a'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.5;
      ctx.fillRect(-10, -4, 20, 8); ctx.strokeRect(-10, -4, 20, 8);
      ctx.restore();
      if(bPh === 3){
        ctx.save(); ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(bx+20, by-46); ctx.lineTo(bx+10, by-28); ctx.lineTo(bx+18, by-10); ctx.stroke();
        ctx.restore();
      }
    }

    // Mouth: P1 confident grin -> P2 shocked wavy frown -> P3 pained grimace
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
    if(bPh === 3){
      ctx.beginPath(); ctx.arc(bx, by+4, 13, 1.15*Math.PI, 1.85*Math.PI); ctx.stroke();
    } else if(bPh === 2){
      ctx.beginPath(); ctx.moveTo(bx-14, by-4); ctx.quadraticCurveTo(bx-5, by-12, bx, by-4); ctx.quadraticCurveTo(bx+5, by+2, bx+14, by-6); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(bx, by-10, 15, 0.12*Math.PI, 0.88*Math.PI); ctx.stroke();
    }

    // Crown + Emblem: P1 straight on head -> P2 knocked sideways -> P3 FALLEN OFF onto the floor!
    if(bPh < 3){
      ctx.save();
      if(bPh === 2){ ctx.translate(bx + 14, by - 56); ctx.rotate(0.42); ctx.translate(-bx, -(by - 56)); }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(bx-30, by-54); ctx.lineTo(bx-20, by-82); ctx.lineTo(bx, by-62); ctx.lineTo(bx+20, by-82); ctx.lineTo(bx+30, by-54);
      ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0; ctx.font = '34px "Apple Color Emoji","Segoe UI Emoji",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(m.icon, bx, by-90);
      ctx.restore();
    }
    ctx.restore(); // end crooked head transform

    // In Phase 3: Crown & boss emblem completely knocked off onto the floor beside the boss!
    if(bPh === 3){
      ctx.save();
      ctx.translate(bx - 52, y + 6);
      ctx.rotate(-0.85);
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.moveTo(-22, 8); ctx.lineTo(-14, -14); ctx.lineTo(0, 2); ctx.lineTo(14, -14); ctx.lineTo(22, 8);
      ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0; ctx.font = '26px "Apple Color Emoji","Segoe UI Emoji",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(m.icon, 0, -22);
      ctx.restore();
    }
  }
  ctx.restore();
}
function drawMobUnique(ctx, m, x, cy, t, hit){
  const s = m.shape;
  ctx.fillStyle = hit ? '#ffffff' : m.col;
  if(s === 'cop'){
    const siren = Math.sin(t*10) > 0;
    ctx.fillRect(x-20,cy-4,40,48);
    ctx.fillStyle = '#f1c27d'; ctx.beginPath(); ctx.arc(x,cy-20,16,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.fillRect(x-20,cy-36,40,11);
    ctx.fillStyle = siren?'#ef4444':'#3b82f6'; ctx.beginPath(); ctx.arc(x,cy-40,6,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#fde047'; ctx.fillRect(x+4,cy+4,8,8);
  } else if(s === 'riotCop'){
    const siren = Math.sin(t*11) > 0;
    ctx.fillRect(x-24,cy-8,48,54);
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(x,cy-22,19,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(x-14,cy-26,28,8); // glowing visor
    ctx.fillStyle = siren?'#ef4444':'#3b82f6'; ctx.fillRect(x-28,cy-12,8,10); ctx.fillRect(x+20,cy-12,8,10);
    // Riot shield on left
    ctx.fillStyle = 'rgba(56,189,248,.35)'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
    ctx.fillRect(x-38,cy-10,16,46); ctx.strokeRect(x-38,cy-10,16,46);
  } else if(s === 'swatBot'){
    const siren = Math.sin(t*14) > 0;
    ctx.fillStyle = hit?'#fff':'#0f172a'; ctx.fillRect(x-30,cy-14,60,60);
    ctx.strokeStyle = siren?'#ef4444':'#3b82f6'; ctx.lineWidth = 3; ctx.strokeRect(x-30,cy-14,60,60);
    // Heavy horned tactical helmet + glowing crimson visor
    ctx.fillStyle = '#1e293b'; ctx.fillRect(x-22,cy-42,44,28);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(x-16,cy-32,32,7);
    ctx.fillStyle = siren?'#ef4444':'#38bdf8'; ctx.beginPath(); ctx.arc(x-26,cy-18,7,0,Math.PI*2); ctx.arc(x+26,cy-18,7,0,Math.PI*2); ctx.fill();
  } else if(s === 'theaterGhost'){
    // Tattered theater cloak + comedy/tragedy split mask
    ctx.beginPath(); ctx.arc(x,cy-14,28,Math.PI,0);
    ctx.lineTo(x+32,cy+38); ctx.lineTo(x+12,cy+24); ctx.lineTo(x,cy+40); ctx.lineTo(x-12,cy+24); ctx.lineTo(x-32,cy+38); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fef3c7'; ctx.beginPath(); ctx.ellipse(x,cy-12,18,22,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(x-7,cy-16,4.5,0,Math.PI*2); ctx.arc(x+7,cy-16,4.5,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x,cy-6,8,0.1*Math.PI,0.9*Math.PI); ctx.stroke();
  } else if(s === 'hauntedMirror'){
    // Cracked antique mirror + shadow claws reaching out
    ctx.fillStyle = '#78350f'; ctx.fillRect(x-28,cy-40,56,80);
    ctx.fillStyle = hit?'#fff':'#2e1065'; ctx.fillRect(x-22,cy-34,44,68);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x-20,cy-30); ctx.lineTo(x+4,cy-4); ctx.lineTo(x+18,cy+22); ctx.stroke();
    ctx.fillStyle = '#e879f9'; ctx.beginPath(); ctx.arc(x-8,cy-10,5,0,Math.PI*2); ctx.arc(x+8,cy-10,5,0,Math.PI*2); ctx.fill();
    // Reaching shadow claws
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x-22,cy+4); ctx.lineTo(x-42,cy+16+Math.sin(t*6)*4); ctx.moveTo(x+22,cy+4); ctx.lineTo(x+42,cy+16-Math.sin(t*6)*4); ctx.stroke();
  } else if(s === 'ironGuard'){
    // Single red-eye CCTV surveillance mech + twin pincers
    ctx.fillRect(x-24,cy-12,48,52);
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(x,cy-22,22,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(x,cy-22,9+Math.sin(t*8)*2,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x-24,cy+4); ctx.lineTo(x-40,cy+14); ctx.moveTo(x+24,cy+4); ctx.lineTo(x+40,cy+14); ctx.stroke();
  } else if(s === 'hourglass'){
    // Floating golden hourglass spirit with skull core
    ctx.fillStyle = '#78350f'; ctx.fillRect(x-26,cy-40,52,8); ctx.fillRect(x-26,cy+34,52,8);
    ctx.fillStyle = hit?'#fff':'rgba(253,224,71,.78)';
    ctx.beginPath(); ctx.moveTo(x-22,cy-32); ctx.lineTo(x+22,cy-32); ctx.lineTo(x+4,cy); ctx.lineTo(x+22,cy+34); ctx.lineTo(x-22,cy+34); ctx.lineTo(x-4,cy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(x-7,cy-18,4,0,Math.PI*2); ctx.arc(x+7,cy-18,4,0,Math.PI*2); ctx.fill();
  } else if(s === 'flyPage'){
    // Jagged flapping winged book with giant staring center eye
    const flap = Math.sin(t*9)*14;
    ctx.fillStyle = hit?'#fff':'#e2e8f0';
    ctx.beginPath(); ctx.moveTo(x,cy); ctx.lineTo(x-44,cy-22+flap); ctx.lineTo(x-36,cy+22+flap); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x,cy); ctx.lineTo(x+44,cy-22+flap); ctx.lineTo(x+36,cy+22+flap); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(x,cy,14,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#991b1b'; ctx.beginPath(); ctx.arc(x,cy,6,0,Math.PI*2); ctx.fill();
  } else if(s === 'shadowBall'){
    // Jagged-toothed smoky dark basketball
    ctx.beginPath(); ctx.arc(x,cy+2,30,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x-30,cy+2); ctx.lineTo(x+30,cy+2); ctx.moveTo(x,cy-28); ctx.lineTo(x,cy+32); ctx.stroke();
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.moveTo(x-16,cy-8); ctx.lineTo(x-4,cy-2); ctx.lineTo(x-16,cy-1); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x+16,cy-8); ctx.lineTo(x+4,cy-2); ctx.lineTo(x+16,cy-1); ctx.closePath(); ctx.fill();
    // Jagged white teeth grin
    ctx.fillStyle = '#fff';
    for(let k=-2;k<=2;k++){ ctx.beginPath(); ctx.moveTo(x+k*8-4,cy+10); ctx.lineTo(x+k*8,cy+19); ctx.lineTo(x+k*8+4,cy+10); ctx.closePath(); ctx.fill(); }
  } else if(s === 'glovePuppet'){
    // Marionette cross-bar controlling two giant floating boxing gloves + hollow mask
    ctx.strokeStyle = '#d6d3d1'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x-34,cy-46); ctx.lineTo(x+34,cy-46); ctx.moveTo(x-28,cy-46); ctx.lineTo(x-28,cy+6); ctx.moveTo(x+28,cy-46); ctx.lineTo(x+28,cy+6); ctx.stroke();
    ctx.fillStyle = hit?'#fff':'#dc2626';
    ctx.beginPath(); ctx.arc(x-28,cy+12+Math.sin(t*7)*6,18,0,Math.PI*2); ctx.arc(x+28,cy+12-Math.sin(t*7)*6,18,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.ellipse(x,cy-14,16,20,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(x-6,cy-16,4,0,Math.PI*2); ctx.arc(x+6,cy-16,4,0,Math.PI*2); ctx.fill();
  } else if(s === 'drumImp'){
    // Horned Oni war-drum with floating burning drumsticks
    ctx.beginPath(); ctx.arc(x,cy+2,28,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#fef3c7'; ctx.beginPath(); ctx.arc(x,cy+2,21,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#facc15'; // horns
    ctx.beginPath(); ctx.moveTo(x-18,cy-22); ctx.lineTo(x-28,cy-44); ctx.lineTo(x-6,cy-26); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x+18,cy-22); ctx.lineTo(x+28,cy-44); ctx.lineTo(x+6,cy-26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#991b1b'; ctx.beginPath(); ctx.arc(x-8,cy-2,4.5,0,Math.PI*2); ctx.arc(x+8,cy-2,4.5,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x-38,cy-18+Math.sin(t*10)*8); ctx.lineTo(x-16,cy+2); ctx.moveTo(x+38,cy-18-Math.sin(t*10)*8); ctx.lineTo(x+16,cy+2); ctx.stroke();
  } else if(s === 'violinWisp'){
    // Flaming spectral violin ghost
    ctx.fillStyle = hit?'#fff':'#6b21a8';
    ctx.beginPath(); ctx.arc(x,cy-14,18,0,Math.PI*2); ctx.arc(x,cy+14,24,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#1c1917'; ctx.fillRect(x-4,cy-46,8,34);
    ctx.fillStyle = '#67e8f9'; ctx.beginPath(); ctx.arc(x-8,cy+10,5,0,Math.PI*2); ctx.arc(x+8,cy+10,5,0,Math.PI*2); ctx.fill();
  } else if(s === 'trafficEye'){
    // Tall dark traffic monolith with 3 staring glowing eyes + iron tentacles
    ctx.fillStyle = hit?'#fff':'#1e293b'; ctx.fillRect(x-20,cy-42,40,84);
    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 3; ctx.strokeRect(x-20,cy-42,40,84);
    ['#ef4444','#facc15','#22c55e'].forEach((c,k) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, cy-24+k*24, 9, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(x+Math.sin(t*3)*3, cy-24+k*24, 3.5, 0, Math.PI*2); ctx.fill();
    });
  } else if(s === 'conductor'){
    // Faceless dark trenchcoat conductor holding eerie green lantern
    ctx.fillStyle = hit?'#fff':'#115e59';
    ctx.beginPath(); ctx.moveTo(x-26,cy+44); ctx.lineTo(x-18,cy-14); ctx.lineTo(x+18,cy-14); ctx.lineTo(x+26,cy+44); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#042f2e'; ctx.beginPath(); ctx.arc(x,cy-24,16,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.fillRect(x-24,cy-38,48,8); ctx.fillRect(x-16,cy-50,32,12);
    // Glowing green lantern on right
    ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(x+32,cy+6+Math.sin(t*5)*4,10,0,Math.PI*2); ctx.fill();
  } else if(s === 'ufoBug'){
    // Metal saucer with dangling glowing tentacles + tractor beam
    ctx.fillStyle = 'rgba(56,189,248,.22)';
    ctx.beginPath(); ctx.moveTo(x-18,cy+6); ctx.lineTo(x+18,cy+6); ctx.lineTo(x+38,cy+48); ctx.lineTo(x-38,cy+48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = hit?'#fff':'#475569'; ctx.beginPath(); ctx.ellipse(x,cy-6,38,14,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(x,cy-12,18,Math.PI,0); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
    for(let k=-2;k<=2;k++){ ctx.beginPath(); ctx.moveTo(x+k*10,cy+6); ctx.quadraticCurveTo(x+k*14+Math.sin(t*6+k)*6,cy+24,x+k*10,cy+40); ctx.stroke(); }
  } else if(s === 'nebulaSlime'){
    // Multi-eyed cosmic tentacle horror
    ctx.fillStyle = hit?'#fff':'#312e81';
    ctx.beginPath(); ctx.arc(x,cy,32,0,Math.PI*2); ctx.fill();
    for(let k=0;k<6;k++){ const a=k/6*Math.PI*2+t; ctx.beginPath(); ctx.arc(x+Math.cos(a)*28,cy+Math.sin(a)*24,10,0,Math.PI*2); ctx.fill(); }
    [[-12,-8,6],[10,-12,8],[2,8,5]].forEach(([dx,dy,r]) => {
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(x+dx,cy+dy,r,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(x+dx,cy+dy,r*0.45,0,Math.PI*2); ctx.fill();
    });
  } else if(s === 'dinoSkull'){
    // Floating T-Rex fossil skull with burning orange eyes & sharp jaw
    ctx.fillStyle = hit?'#fff':'#e7e5e4';
    ctx.beginPath(); ctx.roundRect(x-32,cy-28,64,34,10); ctx.fill();
    ctx.fillRect(x-24,cy+12,48,16); // lower jaw
    // Sharp bone teeth
    for(let k=-2;k<=2;k++){ ctx.beginPath(); ctx.moveTo(x+k*10-4,cy+6); ctx.lineTo(x+k*10,cy+15); ctx.lineTo(x+k*10+4,cy+6); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(x-12,cy-12,7,0,Math.PI*2); ctx.arc(x+12,cy-12,7,0,Math.PI*2); ctx.fill();
  } else if(s === 'terracotta'){
    // Cracked clay warrior leaking golden spectral mist
    ctx.fillStyle = hit?'#fff':'#7c2d12'; ctx.fillRect(x-24,cy-12,48,54);
    ctx.fillStyle = '#9a3412'; ctx.beginPath(); ctx.arc(x,cy-24,19,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x-12,cy-8); ctx.lineTo(x+4,cy+14); ctx.lineTo(x-6,cy+34); ctx.stroke();
    ctx.fillStyle = '#fde047'; ctx.fillRect(x-11,cy-28,8,5); ctx.fillRect(x+3,cy-28,8,5);
  } else if(s === 'marionette'){
    // Creepy tilted-head stitched wooden puppet on dangling strings
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x-24,cy-52); ctx.lineTo(x-20,cy+6); ctx.moveTo(x+24,cy-52); ctx.lineTo(x+20,cy+6); ctx.moveTo(x,cy-52); ctx.lineTo(x,cy-20); ctx.stroke();
    ctx.save(); ctx.translate(x, cy-18); ctx.rotate(Math.sin(t*3)*0.22);
    ctx.fillStyle = hit?'#fff':'#92400e'; ctx.beginPath(); ctx.arc(0,0,22,0,Math.PI*2); ctx.fill();
    // Button eyes + stitched grin
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(-8,-4,6,0,Math.PI*2); ctx.arc(8,-4,6,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(-8,-4,2,0,Math.PI*2); ctx.arc(8,-4,2,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-12,10); ctx.lineTo(12,10); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#78350f'; ctx.fillRect(x-16,cy+4,32,36);
  } else if(s === 'gearSpider'){
    // 6-legged jagged mechanical spider with 3 glowing red eyes
    ctx.strokeStyle = '#a1a1aa'; ctx.lineWidth = 4;
    for(let k=-1;k<=1;k++){
      const w = Math.sin(t*10 + k)*7;
      ctx.beginPath(); ctx.moveTo(x-18,cy+k*8); ctx.lineTo(x-42,cy-10+k*14+w); ctx.lineTo(x-48,cy+22+k*10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x+18,cy+k*8); ctx.lineTo(x+42,cy-10+k*14-w); ctx.lineTo(x+48,cy+22+k*10); ctx.stroke();
    }
    ctx.fillStyle = hit?'#fff':'#27272a'; ctx.beginPath(); ctx.arc(x,cy,26,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(x-10,cy-4,4.5,0,Math.PI*2); ctx.arc(x,cy-10,5.5,0,Math.PI*2); ctx.arc(x+10,cy-4,4.5,0,Math.PI*2); ctx.fill();
  } else if(s === 'balloonFace'){
    // Pale eerie grinning floating balloon with dark shadowy strings
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x,cy+20); ctx.quadraticCurveTo(x+Math.sin(t*4)*12,cy+38,x,cy+54); ctx.stroke();
    ctx.fillStyle = hit?'#fff':'#e2e8f0'; ctx.beginPath(); ctx.ellipse(x,cy-10,28,34,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.ellipse(x-10,cy-18,6,9,0,0,Math.PI*2); ctx.ellipse(x+10,cy-18,6,9,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#5eead4'; ctx.beginPath(); ctx.arc(x-10,cy-18,2.5,0,Math.PI*2); ctx.arc(x+10,cy-18,2.5,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(x,cy-2,14,0.1*Math.PI,0.9*Math.PI); ctx.stroke();
  } else if(s === 'pillBot'){
    // Split glowing capsule bot with crackling electric arc core
    ctx.fillStyle = hit?'#fff':'#be123c'; ctx.beginPath(); ctx.arc(x,cy-18,22,Math.PI,0); ctx.fill();
    ctx.fillStyle = hit?'#fff':'#f8fafc'; ctx.beginPath(); ctx.arc(x,cy+18,22,0,Math.PI); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x-20,cy-10); ctx.lineTo(x-6,cy+2); ctx.lineTo(x+6,cy-8); ctx.lineTo(x+20,cy+6); ctx.stroke();
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(x-8,cy-22,4,0,Math.PI*2); ctx.arc(x+8,cy-22,4,0,Math.PI*2); ctx.fill();
  } else {
    // voltReaper (1F final floor mob!): Hooded shadow wraith with electric arcs & glowing scythe
    ctx.fillStyle = hit?'#fff':'#09090b';
    ctx.beginPath(); ctx.moveTo(x,cy-46); ctx.lineTo(x+32,cy+42); ctx.lineTo(x+10,cy+30); ctx.lineTo(x,cy+44); ctx.lineTo(x-10,cy+30); ctx.lineTo(x-32,cy+42); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(x-8,cy-18,4.5,0,Math.PI*2); ctx.arc(x+8,cy-18,4.5,0,Math.PI*2); ctx.fill();
    // Glowing electric scythe blade on right
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x+24,cy+40); ctx.lineTo(x+34,cy-44); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.moveTo(x+34,cy-44); ctx.quadraticCurveTo(x+6,cy-54,x-6,cy-28); ctx.quadraticCurveTo(x+18,cy-34,x+34,cy-32); ctx.closePath(); ctx.fill();
  }
}
