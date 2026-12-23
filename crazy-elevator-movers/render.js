'use strict';

if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, radii) {
    const r = Array.isArray(radii) ? radii : [radii || 0, radii || 0, radii || 0, radii || 0];
    const [tl, tr, br, bl] = [r[0]||0, r[1]??r[0]??0, r[2]??r[0]??0, r[3]??r[1]??r[0]??0];
    this.moveTo(x + tl, y);
    this.lineTo(x + w - tr, y);
    this.quadraticCurveTo(x + w, y, x + w, y + tr);
    this.lineTo(x + w, y + h - br);
    this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    this.lineTo(x + bl, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - bl);
    this.lineTo(x, y + tl);
    this.quadraticCurveTo(x, y, x + tl, y);
    this.closePath();
    return this;
  };
}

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

/* ==================== 2B. 11 層專屬童話糖果塔輕快大調 BGM ==================== */
const FLOOR_BGM = [
  // 11F 雲朵鬧鐘臥室 — Bright C Major Toy-Box Morning
  { bpm:114, mel:[72,0,76,79, 84,0,79,0, 77,0,76,74, 72,0,0,0, 74,0,77,79, 81,0,79,76, 74,0,76,74, 72,0,0,0], bass:[48,0,55,0, 48,0,55,0, 53,0,55,0, 48,0,0,0, 53,0,57,0, 55,0,52,0, 50,0,55,0, 48,0,0,0], arp:[60,64,67,0, 60,64,67,0, 65,69,72,0, 62,67,71,0] },
  // 10F 歡樂動物牧場 — Bouncy G Major Barn Hop
  { bpm:118, mel:[67,0,71,74, 79,0,76,74, 72,0,71,69, 67,0,0,0, 71,0,74,76, 79,0,81,79, 76,0,74,71, 67,0,0,0], bass:[55,0,50,0, 55,0,50,0, 48,0,50,0, 55,0,0,0, 55,0,50,0, 48,0,52,0, 50,0,54,0, 55,0,0,0], arp:[67,71,74,0, 64,67,72,0, 67,71,74,0, 62,66,69,0] },
  // 9F 草莓保健屋 — Sweet F Major Bubble Polka
  { bpm:112, mel:[65,0,69,72, 77,0,74,72, 70,0,69,67, 65,0,0,0, 69,0,72,74, 77,0,79,77, 74,0,72,69, 65,0,0,0], bass:[53,0,48,0, 53,0,48,0, 46,0,48,0, 53,0,0,0, 53,0,57,0, 46,0,50,0, 48,0,52,0, 53,0,0,0], arp:[65,69,72,0, 62,65,70,0, 65,69,72,0, 60,64,67,0] },
  // 8F 彩虹天氣樂園 — Sunny D Major Rainbow Skip
  { bpm:116, mel:[74,0,78,81, 86,0,81,78, 79,0,78,76, 74,0,0,0, 76,0,79,81, 83,0,81,78, 76,0,78,76, 74,0,0,0], bass:[50,0,57,0, 50,0,57,0, 55,0,57,0, 50,0,0,0, 55,0,59,0, 57,0,54,0, 52,0,57,0, 50,0,0,0], arp:[62,66,69,0, 67,71,74,0, 62,66,69,0, 61,64,69,0] },
  // 7F 積木小鎮大街 — Cheerful Bb Major Toy Parade
  { bpm:120, mel:[70,0,74,77, 82,0,77,74, 75,0,74,72, 70,0,0,0, 74,0,77,79, 82,0,84,82, 79,0,77,74, 70,0,0,0], bass:[46,0,53,0, 46,0,53,0, 51,0,53,0, 46,0,0,0, 51,0,55,0, 53,0,50,0, 48,0,53,0, 46,0,0,0], arp:[58,62,65,0, 63,67,70,0, 58,62,65,0, 60,65,69,0] },
  // 6F 甜點泡泡超市 — Playful C Major Candy Waltz
  { bpm:114, mel:[76,0,79,84, 83,0,79,76, 77,0,81,79, 76,0,0,0, 74,0,77,81, 79,0,76,72, 74,0,76,74, 72,0,0,0], bass:[48,0,52,0, 55,0,52,0, 53,0,57,0, 48,0,0,0, 50,0,53,0, 55,0,52,0, 50,0,55,0, 48,0,0,0], arp:[60,64,67,0, 65,69,72,0, 60,64,67,0, 62,67,71,0] },
  // 5F 奇幻玩具樹屋 — Cozy A Major Treehouse Music Box
  { bpm:110, mel:[69,0,73,76, 81,0,76,73, 74,0,73,71, 69,0,0,0, 73,0,76,78, 81,0,83,81, 78,0,76,73, 69,0,0,0], bass:[45,0,52,0, 45,0,52,0, 50,0,52,0, 45,0,0,0, 50,0,54,0, 52,0,49,0, 47,0,52,0, 45,0,0,0], arp:[57,61,64,0, 62,66,69,0, 57,61,64,0, 59,64,68,0] },
  // 4F 陽光運動遊樂場 — Peppy G Major Playground Bounce
  { bpm:122, mel:[79,0,76,74, 79,0,83,0, 81,0,79,76, 74,0,0,0, 76,0,79,81, 83,0,86,83, 81,0,79,76, 79,0,0,0], bass:[55,0,50,0, 55,0,50,0, 48,0,52,0, 50,0,0,0, 48,0,52,0, 55,0,50,0, 50,0,54,0, 55,0,0,0], arp:[67,71,74,0, 60,64,67,0, 67,71,74,0, 62,66,69,0] },
  // 3F 蘑菇森林野餐區 — Whimsical F Major Picnic Flutes
  { bpm:112, mel:[77,0,74,72, 77,0,81,0, 79,0,77,74, 72,0,0,0, 74,0,77,79, 81,0,84,81, 79,0,77,74, 77,0,0,0], bass:[53,0,48,0, 53,0,48,0, 46,0,50,0, 48,0,0,0, 46,0,50,0, 53,0,48,0, 48,0,52,0, 53,0,0,0], arp:[65,69,72,0, 58,62,65,0, 65,69,72,0, 60,64,67,0] },
  // 2F 童話故事圖書館 — Twinkling Eb Major Storybook Bells
  { bpm:108, mel:[75,0,79,82, 87,0,82,79, 80,0,79,77, 75,0,0,0, 77,0,80,82, 84,0,82,79, 77,0,79,77, 75,0,0,0], bass:[51,0,58,0, 51,0,58,0, 56,0,58,0, 51,0,0,0, 56,0,60,0, 58,0,55,0, 53,0,58,0, 51,0,0,0], arp:[63,67,70,0, 68,72,75,0, 63,67,70,0, 65,70,74,0] },
  // 1F 彩虹冰淇淋大廳 — Grand Celebration C Major Party Fanfare!
  { bpm:124, mel:[72,76,79,84, 84,0,83,81, 79,0,77,76, 74,0,79,0, 72,76,79,84, 86,0,84,83, 84,0,88,0, 84,0,0,0], bass:[48,0,55,0, 48,0,55,0, 53,0,57,0, 55,0,50,0, 48,0,55,0, 53,0,55,0, 48,0,55,0, 48,0,0,0], arp:[60,64,67,72, 65,69,72,77, 60,64,67,72, 62,67,71,74] }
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
  '瞌睡枕頭大王':'C1', '蓬蓬頭獅子王':'C3', '搗蛋蛀牙怪獸':'C1',
  '暴走彩虹雲巨人':'C1', '積木鎮長機器人':'C3', '超大草莓蛋糕怪':'C2',
  '巨大毛絨泰迪王':'C2', '金光閃閃獎盃王':'C3', '呆萌泡泡小恐龍':'C1',
  '糊塗星星魔法師':'C3', '貪吃軟糖彩虹龍':'C4'
};
const CLAW_MOBS = new Set(['cuteKangaroo','sneezeBlob','grumpyBroccoli','chubbyBee','balloonImp','lollipopSpin']);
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

/* ==================== 可愛搗蛋王變身過場動畫 ==================== */
const BOSS_TRANSFORM_DATA = [
  { item:'⏰', itemName:'小鬧鐘枕頭', taunt:'「呼嚕嚕～才七點不要吵我睡覺啦！看我變身成瞌睡枕頭大王！」', morph:'軟綿綿的雲朵跟羽毛飛起來，變成超大的瞌睡枕頭大王！' },
  { item:'🦁', itemName:'毛絨獅子娃娃', taunt:'「吼嗚～牧場裡誰的頭髮最蓬鬆？看我變大吧！」', morph:'金黃色泡泡把獅子娃娃包起來，變成蓬蓬頭獅子王！' },
  { item:'🍬', itemName:'調皮糖果球', taunt:'「嘿嘿！糖果球變身成搗蛋蛀牙怪獸，來考考你的健康英文！」', morph:'粉紫糖果光圈閃閃發亮，可愛的搗蛋蛀牙怪獸蹦出來了！' },
  { item:'🌈', itemName:'彩虹棉花糖', taunt:'「呼呼～下雨還是晴天？彩虹雲巨人登場囉！」', morph:'七彩雲朵膨脹成蓬鬆大巨人，彩虹髮帶閃閃發光！' },
  { item:'🧱', itemName:'彩色小積木', taunt:'「嗶嗶！積木合體！我是積木鎮長機器人！」', morph:'滿地彩色積木咔嚓咔嚓拼起來，變成超酷的積木機器人！' },
  { item:'🍓', itemName:'小草莓杯子蛋糕', taunt:'「噗滋！鮮奶油加倍！變身超大草莓蛋糕怪！」', morph:'香噴噴的奶油跟大草莓堆成兩層，蛋糕怪彈跳現身！' },
  { item:'🧸', itemName:'迷你小熊玩偶', taunt:'「想要下樓？先接住巨大毛絨泰迪王的大抱抱！」', morph:'溫暖金光閃過，迷你泰迪熊長大成超巨大的毛絨熊王！' },
  { item:'🏆', itemName:'小星星獎牌', taunt:'「耶！運動時間到！金光閃閃獎盃王來挑戰你！」', morph:'金色彩帶滿天飛舞，閃亮亮的獎盃王跳上舞台！' },
  { item:'🫧', itemName:'森林泡泡蛋', taunt:'「嗷嗚～泡泡破掉，呆萌泡泡小恐龍出來玩囉！」', morph:'七彩泡泡啵啵破開，綠色小恐龍搖著尾巴蹦出來！' },
  { item:'⭐', itemName:'閃亮星星書籤', taunt:'「咻咻咻！童話書打開，糊塗星星魔法師登場！」', morph:'星星與繪本在空中旋轉，可愛魔法師戴著尖尖帽現身！' },
  { item:'🍦', itemName:'彩虹冰淇淋甜筒', taunt:'「呼哇！終於到一樓啦！貪吃軟糖彩虹龍要跟你玩最終對決！」', morph:'整座糖果塔的彩虹能量匯聚，超可愛的軟糖彩虹龍張開小翅膀！' }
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

  // Rich Layered Storybook Illustrated Backdrop (No muddy dark spotlights!)
  ctx.save();
  const OL = '#5b3a29'; // Warm storybook chocolate outline

  // Soft warm floor baseboard molding
  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(0, floorY - 7, cvW, 8);
  ctx.strokeStyle = 'rgba(91,58,41,0.28)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, floorY - 7); ctx.lineTo(cvW, floorY - 7); ctx.stroke();

  if(cfg.prop === 'bedroom'){
    // 11F 雲朵鬧鐘臥室: Pastel star wallpaper, big bedroom window w/ curtains, cozy bed, nightstand, lamp & fluffy rug!
    // Subtle star wallpaper pattern
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    for(let wx=24; wx<cvW; wx+=52){
      for(let wy=22; wy<floorY-26; wy+=46){
        ctx.beginPath(); ctx.arc(wx + ((wy/46)%2)*20, wy, 4.5, 0, Math.PI*2); ctx.fill();
      }
    }
    // Arched Bedroom Window in center-left showing blue sky, sun & clouds
    const winX = cvW*0.33, winY = 26, winW = 104, winH = Math.min(110, floorY - 56);
    ctx.fillStyle = '#7dd3fc'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(winX, winY, winW, winH, [42,42,8,8]); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 2; ctx.stroke();
    // Sun & cloud inside window
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(winX+26, winY+28, 13, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(winX+70+Math.sin(t)*3, winY+42, 13, 0, Math.PI*2); ctx.arc(winX+56+Math.sin(t)*3, winY+46, 10, 0, Math.PI*2); ctx.arc(winX+82+Math.sin(t)*3, winY+46, 10, 0, Math.PI*2); ctx.fill();
    // Window crossbars
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(winX+winW/2, winY); ctx.lineTo(winX+winW/2, winY+winH); ctx.moveTo(winX, winY+winH*0.55); ctx.lineTo(winX+winW, winY+winH*0.55); ctx.stroke();
    // Cute pink curtains framing window
    ctx.fillStyle = '#f9a8d4'; ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(winX-8, winY); ctx.lineTo(winX+20, winY); ctx.quadraticCurveTo(winX+4, winY+winH*0.5, winX-6, winY+winH); ctx.lineTo(winX-12, winY+winH); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(winX+winW+8, winY); ctx.lineTo(winX+winW-20, winY); ctx.quadraticCurveTo(winX+winW-4, winY+winH*0.5, winX+winW+6, winY+winH); ctx.lineTo(winX+winW+12, winY+winH); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Cozy Bed on left side
    const bedX = 14, bedY = floorY - 58;
    ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(bedX, bedY-16, 16, 74, 6); ctx.fill(); ctx.stroke(); // headboard
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(bedX+14, bedY+4, 96, 42, 10); ctx.fill(); ctx.stroke(); // mattress
    ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.roundRect(bedX+36, bedY+6, 76, 40, 10); ctx.fill(); ctx.stroke(); // pink quilt
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.ellipse(bedX+28, bedY+6, 16, 10, -0.15, 0, Math.PI*2); ctx.fill(); ctx.stroke(); // pillow

    // Cute Bookshelf / Nightstand + Glowing Lamp on right side
    const nsX = cvW - 92, nsY = floorY - 54;
    ctx.fillStyle = '#fdba74'; ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(nsX, nsY, 64, 52, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fed7aa'; ctx.fillRect(nsX+8, nsY+8, 48, 16); ctx.strokeRect(nsX+8, nsY+8, 48, 16);
    ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.arc(nsX+32, nsY+16, 3.5, 0, Math.PI*2); ctx.fill();
    // Cute bedside lamp
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.moveTo(nsX+18, nsY-26); ctx.lineTo(nsX+46, nsY-26); ctx.lineTo(nsX+52, nsY-6); ctx.lineTo(nsX+12, nsY-6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(nsX+29, nsY-6, 6, 7);
    // Floating plush cloud rug on floor
    ctx.fillStyle = 'rgba(255,255,255,0.68)'; ctx.strokeStyle = '#f9a8d4'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(cvW*0.5, floorY+32, cvW*0.34, 18, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();

  } else if(cfg.prop === 'meadow'){
    // 10F 歡樂動物牧場: Smiling sun, rolling hills, red barn, white fence, apple tree & flowers!
    ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(54, 44, 24, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    for(let ci=0; ci<2; ci++){
      const cx = cvW*(0.42+ci*0.36) + Math.sin(t*0.5+ci)*8, cy = 42 + ci*14;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI*2); ctx.arc(cx-16, cy+6, 13, 0, Math.PI*2); ctx.arc(cx+16, cy+6, 13, 0, Math.PI*2); ctx.fill();
    }
    // Layered rolling hills
    ctx.fillStyle = '#86efac'; ctx.beginPath(); ctx.arc(cvW*0.24, floorY+30, 145, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(cvW*0.76, floorY+38, 160, Math.PI, 0); ctx.fill();
    // Cute Red Barn on right-back
    const bx = cvW - 118, by = floorY - 78;
    ctx.fillStyle = '#ef4444'; ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(bx, by+28); ctx.lineTo(bx+42, by); ctx.lineTo(bx+84, by+28); ctx.lineTo(bx+84, by+78); ctx.lineTo(bx, by+78); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(bx+28, by+42, 28, 36); ctx.strokeRect(bx+28, by+42, 28, 36);
    ctx.strokeStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(bx+28, by+42); ctx.lineTo(bx+56, by+78); ctx.moveTo(bx+56, by+42); ctx.lineTo(bx+28, by+78); ctx.stroke();
    // Cute Apple Tree on left
    ctx.fillStyle = '#92400e'; ctx.fillRect(36, floorY-56, 16, 56);
    ctx.fillStyle = '#22c55e'; ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(44, floorY-72, 30, 0, Math.PI*2); ctx.arc(24, floorY-58, 20, 0, Math.PI*2); ctx.arc(64, floorY-58, 20, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ef4444'; [[36,floorY-76],[54,floorY-64],[28,floorY-58]].forEach(([ax,ay])=>{ ctx.beginPath(); ctx.arc(ax,ay,5,0,Math.PI*2); ctx.fill(); });
    // White Picket Fence
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
    for(let fx=8; fx<cvW; fx+=28){ ctx.fillRect(fx, floorY-24, 9, 24); ctx.strokeRect(fx, floorY-24, 9, 24); }
    ctx.fillRect(0, floorY-16, cvW, 5);

  } else if(cfg.prop === 'candyClinic'){
    // 9F 草莓保健屋: Pastel striped wall, giant heart-cross badge, medicine cabinet, curtain & strawberry pots!
    for(let sx=0; sx<cvW; sx+=36){ ctx.fillStyle = (sx/36)%2===0 ? 'rgba(255,255,255,0.4)' : 'rgba(251,113,133,0.12)'; ctx.fillRect(sx, 0, 36, floorY); }
    // Center cute medical emblem sign
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cvW*0.5, 62, 28, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fb7185'; ctx.fillRect(cvW*0.5-14, 56, 28, 12); ctx.fillRect(cvW*0.5-6, 48, 12, 28);
    // Medicine cabinet on left
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(22, floorY-96, 68, 92, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e0f2fe'; ctx.fillRect(30, floorY-86, 52, 40);
    ['#fb7185','#fde047','#4ade80','#60a5fa'].forEach((bc, bi)=>{
      ctx.fillStyle = bc; ctx.beginPath(); ctx.roundRect(35+bi*11, floorY-64, 8, 16, 3); ctx.fill();
    });
    // Cute clinic bed & mint curtain on right
    ctx.fillStyle = '#a7f3d0'; ctx.strokeStyle = '#10b981'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(cvW-106, floorY-50, 88, 34, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(cvW-34, floorY-50, 14, 8, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();

  } else if(cfg.prop === 'rainbowSky'){
    // 8F 彩虹天氣樂園: Full vivid rainbow arch, floating hot-air balloon, smiling clouds, windmill & flowers!
    const rCols = ['#fb7185','#fb923c','#fde047','#4ade80','#38bdf8','#c084fc'];
    rCols.forEach((rc, ri)=>{
      ctx.strokeStyle = rc; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(cvW*0.5, floorY+14, Math.min(cvW*0.48, floorY*0.92) - ri*8, Math.PI, 0); ctx.stroke();
    });
    // Cute Hot Air Balloon floating on left!
    const bx = 66, by = 68 + Math.sin(t*1.6)*7;
    ctx.fillStyle = '#f472b6'; ctx.strokeStyle = OL; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(bx, by, 22, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.ellipse(bx, by, 10, 22, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#b45309'; ctx.fillRect(bx-7, by+28, 14, 10); ctx.strokeRect(bx-7, by+28, 14, 10);
    // Fluffy white clouds at rainbow ends
    [[42,floorY-8],[cvW-42,floorY-8]].forEach(([cx,cy])=>{
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI*2); ctx.arc(cx-18, cy+6, 16, 0, Math.PI*2); ctx.arc(cx+18, cy+6, 16, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    });

  } else if(cfg.prop === 'toyTown'){
    // 7F 積木小鎮大街: Colorful pastel toy-block houses, clock tower, streetlamp & crosswalk!
    const houses = [
      {x:14, w:74, h:92, c:'#f9a8d4', roof:'#f43f5e'},
      {x:96, w:68, h:116, c:'#fde047', roof:'#f97316'},
      {x:cvW-168, w:72, h:104, c:'#93c5fd', roof:'#2563eb'},
      {x:cvW-88, w:74, h:88, c:'#86efac', roof:'#16a34a'}
    ];
    houses.forEach(h => {
      ctx.fillStyle = h.c; ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
      ctx.fillRect(h.x, floorY - h.h, h.w, h.h); ctx.strokeRect(h.x, floorY - h.h, h.w, h.h);
      ctx.fillStyle = h.roof;
      ctx.beginPath(); ctx.moveTo(h.x-6, floorY-h.h); ctx.lineTo(h.x+h.w/2, floorY-h.h-28); ctx.lineTo(h.x+h.w+6, floorY-h.h); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Cute windows
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(h.x+12, floorY-h.h+16, 16, 18); ctx.strokeRect(h.x+12, floorY-h.h+16, 16, 18);
      ctx.fillRect(h.x+h.w-28, floorY-h.h+16, 16, 18); ctx.strokeRect(h.x+h.w-28, floorY-h.h+16, 16, 18);
      ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.roundRect(h.x+h.w/2-10, floorY-30, 20, 30, [8,8,0,0]); ctx.fill(); ctx.stroke();
    });
    // Crosswalk stripes on road floor
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for(let rx=24; rx<cvW; rx+=54){ ctx.fillRect(rx, floorY+22, 30, 8); }

  } else if(cfg.prop === 'candyShop'){
    // 6F 甜點泡泡超市: Striped bakery awning, candy shelves, giant lollipops & checkered floor!
    const seg = cvW / 10;
    for(let ai=0; ai<10; ai++){
      ctx.fillStyle = ai%2===0 ? '#fb7185' : '#ffffff';
      ctx.fillRect(ai*seg, 0, seg, 24);
      ctx.beginPath(); ctx.arc(ai*seg+seg/2, 24, seg/2, 0, Math.PI); ctx.fill();
    }
    // Display shelf in background with cakes & candy jars
    ctx.fillStyle = '#fff7ed'; ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(cvW*0.18, floorY-102, cvW*0.64, 96, 14); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#fdba74'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cvW*0.18, floorY-54); ctx.lineTo(cvW*0.82, floorY-54); ctx.stroke();
    const treats = ['#f472b6','#fde047','#38bdf8','#a78bfa','#4ade80'];
    for(let ti=0; ti<5; ti++){
      const tx = cvW*0.24 + ti*(cvW*0.13);
      ctx.fillStyle = treats[ti]; ctx.strokeStyle = OL; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(tx, floorY-70, 12, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(tx-10, floorY-34, 20, 24, 6); ctx.fill(); ctx.stroke();
    }
    // Giant lollipops on sides
    [[26,'#f472b6'],[cvW-26,'#38bdf8']].forEach(([lx,lc])=>{
      ctx.fillStyle = '#ffffff'; ctx.fillRect(lx-4, floorY-70, 8, 70);
      ctx.fillStyle = lc; ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(lx, floorY-82, 22, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(lx, floorY-82, 12, 0, Math.PI*1.6); ctx.stroke();
    });

  } else if(cfg.prop === 'treehouse'){
    // 5F 奇幻玩具樹屋: Warm wood planks, round treehouse window, leafy canopy, bunting flags & wooden ladder!
    ctx.fillStyle = '#92400e'; ctx.fillRect(0, 0, 28, floorY); ctx.fillRect(cvW-28, 0, 28, floorY);
    // Leafy canopy across top
    ctx.fillStyle = '#22c55e';
    for(let lx=0; lx<=cvW; lx+=44){ ctx.beginPath(); ctx.arc(lx, 10, 28, 0, Math.PI*2); ctx.fill(); }
    // Round porthole treehouse window
    ctx.fillStyle = '#bae6fd'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cvW*0.5, floorY*0.44, 42, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(cvW*0.5-12, floorY*0.44-10, 11, 0, Math.PI*2); ctx.fill();
    // Wooden ladder on left
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(48, 36); ctx.lineTo(48, floorY); ctx.moveTo(76, 36); ctx.lineTo(76, floorY); ctx.stroke();
    for(let ly=52; ly<floorY; ly+=22){ ctx.beginPath(); ctx.moveTo(48, ly); ctx.lineTo(76, ly); ctx.stroke(); }

  } else if(cfg.prop === 'playground'){
    // 4F 陽光運動遊樂場: Party bunting, soccer goal net, colorful balloons & green field lines!
    const bCols = ['#f472b6','#fde047','#38bdf8','#4ade80','#a78bfa'];
    for(let bi=0; bi<10; bi++){
      ctx.fillStyle = bCols[bi%bCols.length];
      ctx.beginPath(); ctx.moveTo(bi*(cvW/10),0); ctx.lineTo((bi+1)*(cvW/10),0); ctx.lineTo((bi+0.5)*(cvW/10),22); ctx.closePath(); ctx.fill();
    }
    // Soccer goal net in center-back
    const gx = cvW*0.28, gw = cvW*0.44, gh = 78;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    ctx.strokeRect(gx, floorY-gh, gw, gh);
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    for(let nx=gx+16; nx<gx+gw; nx+=16){ ctx.beginPath(); ctx.moveTo(nx, floorY-gh); ctx.lineTo(nx, floorY); ctx.stroke(); }
    for(let ny=floorY-gh+16; ny<floorY; ny+=16){ ctx.beginPath(); ctx.moveTo(gx, ny); ctx.lineTo(gx+gw, ny); ctx.stroke(); }
    // Floating colorful balloons on sides
    [[44,72,'#f43f5e'],[cvW-44,64,'#38bdf8'],[cvW-72,88,'#facc15']].forEach(([bx,by,bc])=>{
      const bob = Math.sin(t*2+bx)*5;
      ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(bx, by+18+bob); ctx.lineTo(bx, by+44+bob); ctx.stroke();
      ctx.fillStyle = bc; ctx.strokeStyle = OL; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(bx, by+bob, 15, 19, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    });

  } else if(cfg.prop === 'mushroomForest'){
    // 3F 蘑菇森林野餐區: Sparkling waterfall, pine trees, giant polka-dot mushrooms & picnic blanket!
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(cvW*0.42, 0, cvW*0.16, floorY);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for(let wy=12; wy<floorY; wy+=28){ ctx.fillRect(cvW*0.44, (wy + t*45)%floorY, cvW*0.12, 8); }
    // Pine trees
    [[78,floorY-96],[cvW-78,floorY-92]].forEach(([tx,ty])=>{
      ctx.fillStyle = '#15803d'; ctx.strokeStyle = OL; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx-32, floorY-14); ctx.lineTo(tx+32, floorY-14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#78350f'; ctx.fillRect(tx-7, floorY-16, 14, 16);
    });
    // Giant cute red polka-dot mushrooms
    [[34,floorY],[cvW-34,floorY]].forEach(([mx,my])=>{
      ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(mx-11, my-42, 22, 42, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(mx, my-40, 28, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(mx-10, my-52, 5, 0, Math.PI*2); ctx.arc(mx+9, my-49, 4.5, 0, Math.PI*2); ctx.fill();
    });

  } else if(cfg.prop === 'storybookLib'){
    // 2F 童話故事圖書館: Tall bookshelves packed with colorful books + arched star window!
    [[14,floorY-116],[cvW-94,floorY-116]].forEach(([sx,sy])=>{
      ctx.fillStyle = '#b45309'; ctx.strokeStyle = OL; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(sx, sy, 80, 116, 8); ctx.fill(); ctx.stroke();
      const bookCols = ['#f43f5e','#facc15','#38bdf8','#4ade80','#a855f7'];
      for(let row=0; row<3; row++){
        const ry = sy + 12 + row*34;
        ctx.fillStyle = '#78350f'; ctx.fillRect(sx+6, ry+22, 68, 5);
        for(let bi=0; bi<5; bi++){
          ctx.fillStyle = bookCols[(row*3+bi)%bookCols.length];
          ctx.fillRect(sx+9+bi*13, ry, 10, 22);
        }
      }
    });
    // Center magical star window
    ctx.fillStyle = '#312e81'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cvW*0.5, 76, 40, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    for(let s=0; s<8; s++){
      ctx.beginPath(); ctx.arc(cvW*0.5+Math.cos(s*0.9)*24, 76+Math.sin(s*1.3)*22, 3, 0, Math.PI*2); ctx.fill();
    }

  } else {
    // 1F 彩虹冰淇淋大廳: Grand rainbow pillars, giant ice cream cones, party banner & confetti!
    [[26,'#f472b6'],[cvW-26,'#38bdf8']].forEach(([px,pc])=>{
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = pc; ctx.lineWidth = 3;
      ctx.fillRect(px-14, 0, 28, floorY); ctx.strokeRect(px-14, 0, 28, floorY);
      // Giant ice cream scoop on pillar!
      ctx.fillStyle = pc; ctx.beginPath(); ctx.arc(px, floorY-68, 22, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(px, floorY-86, 15, 0, Math.PI*2); ctx.fill();
    });
    const cCols = ['#f43f5e','#facc15','#38bdf8','#4ade80','#a855f7'];
    for(let k=0;k<22;k++){
      const cx = ((k*67)%100)/100*cvW, cy = (((k*43 + t*24)%100)/100)*floorY;
      ctx.fillStyle = cCols[k%cCols.length]; ctx.fillRect(cx, cy, 7, 5);
    }
    ctx.fillStyle = '#ec4899'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(cvW*0.32, 24, cvW*0.36, 28, 14); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🍦 PARTY EXIT 🍦', cvW*0.5, 42);
  }
  ctx.restore();

  // Playful Cute Cartoon Boss Ultimates (C1..C4) — Rainbow Bubbles, Marshmallows, Confetti & Slime!
  if(enemyVfx){
    const ep = (now - enemyVfx.t0) / 1000 / enemyVfx.dur;
    if(ep >= 1){ enemyVfx = null; }
    else if(enemyVfx.id.startsWith('C')){
      const glow = Math.sin(Math.min(1, ep / 0.92) * Math.PI);
      ctx.save();
      ctx.globalAlpha = glow * 0.85;
      if(enemyVfx.id === 'C1'){
        ctx.fillStyle = 'rgba(224,242,254,0.45)'; ctx.fillRect(0, 0, cvW, cvH);
        const bCols = ['#f472b6','#fde047','#38bdf8','#4ade80','#c084fc'];
        for(let i=0;i<16;i++){
          const bx = ((i*53 + ep*120)%100)/100*cvW;
          const by = cvH - ((ep*1.4 + (i%5)*0.18)%1)*cvH;
          const br = 14 + (i%4)*8;
          ctx.fillStyle = bCols[i%bCols.length];
          ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI*2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.7)';
          ctx.beginPath(); ctx.arc(bx-br*0.3, by-br*0.3, br*0.28, 0, Math.PI*2); ctx.fill();
        }
      } else if(enemyVfx.id === 'C2'){
        ctx.fillStyle = 'rgba(252,231,243,0.5)'; ctx.fillRect(0, 0, cvW, cvH);
        const my = cvH*0.2 + Math.sin(ep*Math.PI)*cvH*0.35;
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.roundRect(cvW*0.35, my-32, cvW*0.3, 64, 24); ctx.fill(); ctx.stroke();
      } else if(enemyVfx.id === 'C3'){
        ctx.fillStyle = 'rgba(254,249,195,0.45)'; ctx.fillRect(0, 0, cvW, cvH);
        const sCols = ['#f43f5e','#facc15','#38bdf8','#a855f7','#22c55e'];
        for(let i=0;i<22;i++){
          const ang = ep*8 + i*0.5, rad = 25 + i*6;
          ctx.fillStyle = sCols[i%sCols.length];
          ctx.beginPath(); ctx.arc(cvW*0.5 + Math.cos(ang)*rad, cvH*0.4 + Math.sin(ang)*rad*0.5, 8, 0, Math.PI*2); ctx.fill();
        }
      } else if(enemyVfx.id === 'C4'){
        ['#fb7185','#fb923c','#fde047','#4ade80','#60a5fa'].forEach((wc, wi)=>{
          ctx.fillStyle = wc;
          ctx.beginPath(); ctx.arc(cvW*0.5, cvH*0.42, (28 + wi*14) * (0.5 + ep), 0, Math.PI*2); ctx.fill();
        });
      }
      ctx.restore();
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

/* ==================== 可愛童話 Q 版繪本小勇者（4屬性×8階段全視覺進化） ==================== */
function drawHero(x, y, t){
  drawHeroPixel(ctx, x, y, t, S, 1.0);
}
function drawHeroPixel(c, x, y, t, st, zoom=1.0){
  const wLv = Math.min(8, Math.max(1, (st && st.weaponLv) || 1));
  const aLv = Math.min(8, Math.max(1, (st && st.armorLv) || 1));
  const sLv = Math.min(8, Math.max(1, (st && st.shoeLv) || 1));
  const OL = '#4a2c1d';
  const bob = Math.sin(t * 4.2) * 2.5;
  const hit = heroHitFx > 0.15;

  c.save();
  c.translate(x, y);
  c.scale(zoom, zoom);

  // Soft pastel shadow
  c.fillStyle = 'rgba(91,58,41,0.22)';
  c.beginPath(); c.ellipse(0, 14, 24, 7, 0, 0, Math.PI*2); c.fill();

  // Flowing cute cape for armor Lv >= 2!
  const capeCols = ['','#fde047','#60a5fa','#fb923c','#f472b6','#a78bfa','#38bdf8','#facc15'];
  if(aLv >= 2){
    c.fillStyle = capeCols[aLv - 1] || '#f472b6'; c.strokeStyle = OL; c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-8, -32 + bob);
    c.quadraticCurveTo(-30 - Math.sin(t*6)*4, -14 + bob, -26 - Math.sin(t*6)*5, 4 + bob);
    c.lineTo(-6, -2 + bob); c.closePath(); c.fill(); c.stroke();
  }

  // Cute shoes (evolve color & wings!)
  const shoeCols = ['#fdba74','#fde047','#38bdf8','#f472b6','#a78bfa','#fb923c','#ffffff','#ef4444'];
  c.fillStyle = shoeCols[sLv - 1]; c.strokeStyle = OL; c.lineWidth = 2.4;
  c.beginPath(); c.ellipse(-8, 9, 9, 6, 0, 0, Math.PI*2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(9, 9, 9, 6, 0, 0, Math.PI*2); c.fill(); c.stroke();
  if(sLv >= 7){
    // Little cloud/rocket wings on shoes!
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(-18, 7, 6, 3.5, -0.3, 0, Math.PI*2); c.fill(); c.stroke();
  }

  // Chubby cute outfit body (evolves with armorLv!)
  const bodyCols = ['#93c5fd','#fde047','#cbd5e1','#60a5fa','#f9a8d4','#c084fc','#ffffff','#fef08a'];
  c.fillStyle = hit ? '#ffffff' : bodyCols[aLv - 1];
  c.strokeStyle = OL; c.lineWidth = 2.6;
  c.beginPath(); c.roundRect(-16, -30 + bob, 32, 34, 14); c.fill(); c.stroke();
  // Cute star emblem on chest!
  c.fillStyle = '#fde047'; c.beginPath(); c.arc(0, -14 + bob, 6, 0, Math.PI*2); c.fill(); c.stroke();

  // Cute Chibi Big Round Head!
  c.fillStyle = hit ? '#ffffff' : '#ffedd5';
  c.strokeStyle = OL; c.lineWidth = 2.8;
  c.beginPath(); c.arc(0, -50 + bob, 24, 0, Math.PI*2); c.fill(); c.stroke();

  // Fluffy Storybook Hair + Cute Bear Ears Hoodie / Hat!
  c.fillStyle = '#78350f';
  c.beginPath(); c.arc(0, -54 + bob, 24, Math.PI*0.95, Math.PI*2.05); c.fill(); c.stroke();
  // Cute bangs
  c.beginPath(); c.moveTo(-18, -56+bob); c.lineTo(-8, -46+bob); c.lineTo(0, -54+bob); c.lineTo(8, -46+bob); c.lineTo(18, -56+bob); c.closePath(); c.fill();
  // Cute Bear-Ear Cap on top!
  c.fillStyle = aLv >= 5 ? '#f472b6' : '#fb923c';
  c.beginPath(); c.arc(-16, -71 + bob, 8, 0, Math.PI*2); c.arc(16, -71 + bob, 8, 0, Math.PI*2); c.fill(); c.stroke();

  // Big Sparkly Kawaii Eyes & Rosy Cheeks!
  c.fillStyle = 'rgba(251,113,133,0.5)';
  c.beginPath(); c.ellipse(-10, -42+bob, 5, 3, 0, 0, Math.PI*2); c.ellipse(12, -42+bob, 5, 3, 0, 0, Math.PI*2); c.fill();
  c.fillStyle = '#1e293b';
  c.beginPath(); c.arc(-6, -48+bob, 3.8, 0, Math.PI*2); c.arc(10, -48+bob, 3.8, 0, Math.PI*2); c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath(); c.arc(-7.2, -49.5+bob, 1.5, 0, Math.PI*2); c.arc(8.8, -49.5+bob, 1.5, 0, Math.PI*2); c.fill();
  // Happy smile
  c.strokeStyle = OL; c.lineWidth = 2.2;
  c.beginPath(); c.arc(2, -43+bob, 4.5, 0.15*Math.PI, 0.85*Math.PI); c.stroke();

  // Cute Evolving Toy Weapon in right hand!
  c.save();
  c.translate(24, -18 + bob);
  c.rotate(0.28 + Math.sin(t*5)*0.08);
  // Wand/stick handle
  c.fillStyle = '#f59e0b'; c.strokeStyle = OL; c.lineWidth = 2.2;
  c.beginPath(); c.roundRect(-3, -24, 6, 30, 3); c.fill(); c.stroke();
  if(wLv === 1){
    // Bubble Wand + floating bubbles!
    c.strokeStyle = '#38bdf8'; c.lineWidth = 3.5;
    c.beginPath(); c.arc(0, -30, 9, 0, Math.PI*2); c.stroke();
    c.fillStyle = 'rgba(186,230,253,0.75)'; c.fill();
    c.fillStyle = 'rgba(125,211,252,0.8)';
    c.beginPath(); c.arc(10, -38 - ((t*18)%14), 4, 0, Math.PI*2); c.fill();
  } else if(wLv <= 3){
    // Giant Rainbow Lollipop!
    c.fillStyle = '#f472b6'; c.strokeStyle = OL; c.lineWidth = 2.4;
    c.beginPath(); c.arc(0, -32, 13, 0, Math.PI*2); c.fill(); c.stroke();
    c.strokeStyle = '#fef08a'; c.lineWidth = 3;
    c.beginPath(); c.arc(0, -32, 7, 0, Math.PI*1.6); c.stroke();
  } else {
    // Glowing Golden Star Magic Wand!
    c.fillStyle = '#fde047'; c.strokeStyle = '#f59e0b'; c.lineWidth = 2.4;
    c.beginPath();
    for(let i=0;i<10;i++){
      const rad = i%2===0 ? 15 : 7;
      const ang = i*(Math.PI/5) - Math.PI/2;
      const px = Math.cos(ang)*rad, py = -32 + Math.sin(ang)*rad;
      if(i===0) c.moveTo(px,py); else c.lineTo(px,py);
    }
    c.closePath(); c.fill(); c.stroke();
  }
  c.restore();

  // Shield bubble aura when shield is active
  if(st && st.shield){
    c.strokeStyle = 'rgba(56,189,248,0.85)'; c.lineWidth = 3.5;
    c.beginPath(); c.arc(0, -32, 46, 0, Math.PI*2); c.stroke();
  }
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

function drawCuteFace(c, x, y, r, phase, t, isBoss){
  const OL = '#4a2c1d';
  // Rosy cheeks!
  c.fillStyle = 'rgba(251,113,133,0.6)';
  c.beginPath(); c.ellipse(x - r*0.54, y + r*0.18, r*0.21, r*0.13, 0, 0, Math.PI*2); c.fill();
  c.beginPath(); c.ellipse(x + r*0.54, y + r*0.18, r*0.21, r*0.13, 0, 0, Math.PI*2); c.fill();

  if(isBoss && phase === 3){
    c.strokeStyle = OL; c.lineWidth = 2.8;
    [-r*0.34, r*0.34].forEach(ox => {
      c.beginPath();
      for(let a=0; a<Math.PI*3.4; a+=0.35){
        const sr = a * (r*0.026);
        const px = x + ox + Math.cos(a + t*8)*sr, py = y - r*0.08 + Math.sin(a + t*8)*sr;
        if(a===0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.stroke();
    });
    c.beginPath(); c.arc(x, y + r*0.36, r*0.18, Math.PI*1.15, Math.PI*1.85); c.stroke();
    c.fillStyle = '#38bdf8';
    const dy = (t*28) % 14;
    c.beginPath(); c.arc(x - r*0.62, y + dy, 4.5, 0, Math.PI*2); c.arc(x + r*0.62, y + ((dy+7)%14), 4.5, 0, Math.PI*2); c.fill();
  } else if(isBoss && phase === 2){
    c.strokeStyle = OL; c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(x - r*0.44, y - r*0.18); c.lineTo(x - r*0.22, y - r*0.04); c.lineTo(x - r*0.44, y + r*0.06); c.stroke();
    c.beginPath(); c.moveTo(x + r*0.44, y - r*0.18); c.lineTo(x + r*0.22, y - r*0.04); c.lineTo(x + r*0.44, y + r*0.06); c.stroke();
    c.beginPath(); c.arc(x, y + r*0.32, r*0.15, Math.PI, 0); c.stroke();
    c.save(); c.translate(x + r*0.46, y - r*0.34); c.rotate(-0.35);
    c.fillStyle = '#fdba74'; c.strokeStyle = '#9a3412'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(-14, -6, 28, 12, 5); c.fill(); c.stroke();
    c.fillStyle = '#fff7ed'; c.fillRect(-5, -5, 10, 10);
    c.restore();
    c.fillStyle = '#38bdf8';
    c.beginPath(); c.arc(x - r*0.72, y - r*0.35 + Math.sin(t*6)*3, 5, 0, Math.PI*2); c.fill();
  } else {
    const blink = Math.sin(t*2.6) > 0.96;
    if(blink){
      c.lineWidth = 2.8; c.strokeStyle = OL;
      c.beginPath(); c.moveTo(x - r*0.44, y - r*0.06); c.lineTo(x - r*0.22, y - r*0.06);
      c.moveTo(x + r*0.22, y - r*0.06); c.lineTo(x + r*0.44, y - r*0.06); c.stroke();
    } else {
      [-r*0.33, r*0.33].forEach(ox => {
        c.fillStyle = '#1e293b';
        c.beginPath(); c.arc(x + ox, y - r*0.08, r*0.16, 0, Math.PI*2); c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath(); c.arc(x + ox - r*0.05, y - r*0.13, r*0.065, 0, Math.PI*2); c.fill();
      });
    }
    c.strokeStyle = OL; c.lineWidth = 2.6;
    c.beginPath(); c.arc(x, y + r*0.12, r*0.17, 0.15*Math.PI, 0.85*Math.PI); c.stroke();
  }
}

function drawEntity(m, isBoss, x, y, t){
  const OL = '#4a2c1d';
  const bounce = Math.abs(Math.sin(t * (isBoss ? 3.2 : 4.1))) * (isBoss ? 12 : 10);
  const squishX = 1 + Math.sin(t * (isBoss ? 6.4 : 8.2)) * 0.04;
  const squishY = 1 - Math.sin(t * (isBoss ? 6.4 : 8.2)) * 0.04;
  ctx.fillStyle = 'rgba(91,58,41,.24)';
  ctx.beginPath(); ctx.ellipse(x, y + 12, (isBoss ? 58 : 38) * (1 - bounce*0.008), 10, 0, 0, Math.PI*2); ctx.fill();

  const cy = y - (isBoss ? 66 : 48) - bounce;
  const hit = enemyHitFx > 0.2;
  ctx.save();
  ctx.translate(x, cy);
  ctx.scale(squishX, squishY);
  ctx.translate(-x, -cy);

  if(!isBoss){
    drawMobUnique(ctx, m, x, cy, t, hit);
  } else {
    const bPh = bossPhase();
    const r = 56;
    ctx.strokeStyle = OL; ctx.lineWidth = 3.5;

    // Cute Boss Legs/Feet
    ctx.fillStyle = m.accent || '#fde047';
    ctx.beginPath(); ctx.ellipse(x - 24, cy + 52, 16, 10, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + 24, cy + 52, 16, 10, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();

    if(m.shape === 'gummyDragon'){
      ctx.fillStyle = hit ? '#fff' : '#fde047';
      ctx.beginPath(); ctx.ellipse(x - 62, cy - 4, 26, 18, -0.35, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x + 62, cy - 4, 26, 18, 0.35, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = hit ? '#fff' : '#f472b6';
      ctx.beginPath(); ctx.arc(x, cy + 4, r, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath(); ctx.ellipse(x, cy + 22, 34, 24, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(x - 26, cy - 46, 12, 0, Math.PI*2); ctx.arc(x + 26, cy - 46, 12, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    } else if(m.shape === 'fluffyLion'){
      ctx.fillStyle = hit ? '#fff' : '#f59e0b';
      for(let k=0;k<10;k++){
        const a = k * (Math.PI*2/10) + t*0.4;
        ctx.beginPath(); ctx.arc(x + Math.cos(a)*48, cy + Math.sin(a)*48, 20, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = hit ? '#fff' : '#fde68a';
      ctx.beginPath(); ctx.arc(x, cy, 46, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    } else if(m.shape === 'cakeBoss'){
      ctx.fillStyle = hit ? '#fff' : '#fda4af';
      ctx.beginPath(); ctx.roundRect(x - 52, cy - 10, 104, 60, 18); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.roundRect(x - 42, cy - 44, 84, 40, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(x, cy - 56, 16, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    } else if(m.shape === 'rainbowGiant'){
      ctx.fillStyle = hit ? '#fff' : '#ffffff';
      ctx.beginPath(); ctx.arc(x, cy, 48, 0, Math.PI*2); ctx.arc(x-40, cy+10, 30, 0, Math.PI*2); ctx.arc(x+40, cy+10, 30, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ['#fb7185','#fde047','#4ade80','#38bdf8'].forEach((rc, ri)=>{ ctx.fillStyle = rc; ctx.fillRect(x - 38, cy - 36 + ri*4, 76, 4); });
    } else if(m.shape === 'blockRobot'){
      ctx.fillStyle = hit ? '#fff' : '#60a5fa';
      ctx.beginPath(); ctx.roundRect(x - 48, cy - 44, 96, 88, 20); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, cy - 44); ctx.lineTo(x, cy - 64); ctx.stroke();
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(x, cy - 68, 10, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ['#f43f5e','#4ade80','#fde047'].forEach((bc, bi)=>{ ctx.fillStyle=bc; ctx.beginPath(); ctx.arc(x-18+bi*18, cy+28, 7, 0, Math.PI*2); ctx.fill(); ctx.stroke(); });
    } else {
      ctx.fillStyle = hit ? '#fff' : m.col;
      ctx.beginPath(); ctx.arc(x - 36, cy - 38, 18, 0, Math.PI*2); ctx.arc(x + 36, cy - 38, 18, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, cy, r, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.ellipse(x, cy + 20, 30, 20, 0, 0, Math.PI*2); ctx.fill();
    }

    // Crown (tilts in Phase 2, falls in Phase 3)
    ctx.save();
    if(bPh === 1) ctx.translate(x, cy - 58);
    else if(bPh === 2){ ctx.translate(x + 16, cy - 54); ctx.rotate(0.38); }
    else { ctx.translate(x + 64, cy + 56); ctx.rotate(0.65); }
    ctx.fillStyle = '#fde047'; ctx.strokeStyle = OL; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-22, 8); ctx.lineTo(-26, -14); ctx.lineTo(-9, -2); ctx.lineTo(0, -20); ctx.lineTo(9, -2); ctx.lineTo(26, -14); ctx.lineTo(22, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();

    drawCuteFace(ctx, x, cy - 2, r * 0.78, bPh, t, true);

    if(bPh === 3){
      ctx.fillStyle = '#fda4af'; ctx.strokeStyle = OL; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(x - 10, cy - 52, 11, Math.PI, 0); ctx.fill(); ctx.stroke();
      for(let s=0; s<3; s++){
        const sa = t*5 + s*(Math.PI*2/3);
        ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(x + Math.cos(sa)*38, cy - 60 + Math.sin(sa)*9, 5.5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      }
      const wave = Math.sin(t*12)*4;
      ctx.strokeStyle = OL; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 56, cy + 20); ctx.lineTo(x - 62, cy - 20); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(x - 62, cy - 20); ctx.lineTo(x - 90, cy - 14 + wave); ctx.lineTo(x - 60, cy - 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawMobUnique(c, m, x, cy, t, hit){
  const OL = '#4a2c1d';
  const r = 40;
  c.strokeStyle = OL; c.lineWidth = 3;

  // Cute stubby cartoon feet & waving arms for every mob!
  const armWave = Math.sin(t * 7) * 6;
  c.fillStyle = hit ? '#fff' : (m.aura || '#fde047');
  c.beginPath(); c.ellipse(x - 16, cy + r - 2, 11, 7, 0, 0, Math.PI*2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(x + 16, cy + r - 2, 11, 7, 0, 0, Math.PI*2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(x - r - 4, cy + 4 + armWave, 9, 6, -0.4, 0, Math.PI*2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(x + r + 4, cy + 4 - armWave, 9, 6, 0.4, 0, Math.PI*2); c.fill(); c.stroke();

  if(m.shape === 'alarmClock'){
    // Detailed Cute Alarm Clock with twin bells, ringing hammer & clock hands!
    const ring = Math.sin(t * 22) * 2.5;
    c.fillStyle = '#fde047';
    c.beginPath(); c.arc(x - 26 + ring, cy - 32, 13, 0, Math.PI*2); c.fill(); c.stroke();
    c.beginPath(); c.arc(x + 26 + ring, cy - 32, 13, 0, Math.PI*2); c.fill(); c.stroke();
    c.fillStyle = '#94a3b8'; c.fillRect(x - 3 + ring, cy - 46, 6, 12); c.strokeRect(x - 3 + ring, cy - 46, 6, 12);
    c.fillStyle = hit ? '#fff' : '#fb7185';
    c.beginPath(); c.arc(x, cy, r, 0, Math.PI*2); c.fill(); c.stroke();
    c.fillStyle = '#fffdf7';
    c.beginPath(); c.arc(x, cy, r * 0.78, 0, Math.PI*2); c.fill(); c.stroke();
    // Little clock ticks + subtle hands behind face
    c.strokeStyle = 'rgba(244,63,94,0.45)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x, cy); c.lineTo(x, cy - 22); c.moveTo(x, cy); c.lineTo(x + 16, cy - 6); c.stroke();
  } else if(m.shape === 'teddyBear' || m.shape === 'cutePanda'){
    const earCol = m.shape === 'cutePanda' ? '#1e293b' : '#b45309';
    c.fillStyle = hit ? '#fff' : earCol;
    c.beginPath(); c.arc(x - 26, cy - 28, 14, 0, Math.PI*2); c.fill(); c.stroke();
    c.beginPath(); c.arc(x + 26, cy - 28, 14, 0, Math.PI*2); c.fill(); c.stroke();
    c.fillStyle = hit ? '#fff' : m.col;
    c.beginPath(); c.arc(x, cy, r, 0, Math.PI*2); c.fill(); c.stroke();
    if(m.shape === 'cutePanda'){
      // Panda dark eye patches!
      c.fillStyle = '#1e293b';
      c.beginPath(); c.ellipse(x - 13, cy - 4, 10, 8, -0.25, 0, Math.PI*2); c.ellipse(x + 13, cy - 4, 10, 8, 0.25, 0, Math.PI*2); c.fill();
    } else {
      c.fillStyle = '#fef3c7'; c.beginPath(); c.ellipse(x, cy + 12, 18, 13, 0, 0, Math.PI*2); c.fill();
    }
  } else if(m.shape === 'pillowCloud' || m.shape === 'rainCloud'){
    c.fillStyle = hit ? '#fff' : m.col;
    c.beginPath(); c.arc(x, cy - 2, 32, 0, Math.PI*2); c.arc(x - 28, cy + 8, 22, 0, Math.PI*2); c.arc(x + 28, cy + 8, 22, 0, Math.PI*2); c.fill(); c.stroke();
    if(m.shape === 'rainCloud'){
      c.fillStyle = '#38bdf8';
      for(let d=-1; d<=1; d++){ c.beginPath(); c.arc(x + d*16, cy + 32 + ((t*30+d*6)%10), 4, 0, Math.PI*2); c.fill(); }
    }
  } else if(m.shape === 'cupcakeMob' || m.shape === 'mushroomHop'){
    c.fillStyle = hit ? '#fff' : '#fde68a';
    c.beginPath(); c.roundRect(x - 26, cy + 2, 52, 32, 10); c.fill(); c.stroke();
    c.fillStyle = hit ? '#fff' : m.col;
    c.beginPath(); c.arc(x, cy + 4, 36, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = m.shape === 'cupcakeMob' ? '#ef4444' : '#ffffff';
    c.beginPath(); c.arc(x, cy - 34, 8, 0, Math.PI*2); c.fill(); c.stroke();
  } else if(m.shape === 'toyBus' || m.shape === 'bouncySofa' || m.shape === 'sillyMailbox' || m.shape === 'winkLight'){
    c.fillStyle = hit ? '#fff' : m.col;
    c.beginPath(); c.roundRect(x - 38, cy - 30, 76, 60, 18); c.fill(); c.stroke();
  } else if(m.shape === 'sunnyGuy'){
    c.fillStyle = '#fb923c';
    for(let k=0;k<8;k++){ const a = k*(Math.PI/4)+t; c.beginPath(); c.arc(x+Math.cos(a)*40, cy+Math.sin(a)*40, 10, 0, Math.PI*2); c.fill(); c.stroke(); }
    c.fillStyle = hit ? '#fff' : '#fde047';
    c.beginPath(); c.arc(x, cy, 34, 0, Math.PI*2); c.fill(); c.stroke();
  } else if(m.shape === 'chubbyBee'){
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.beginPath(); c.ellipse(x - 18, cy - 34, 14, 9, -0.4, 0, Math.PI*2); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(x + 18, cy - 34, 14, 9, 0.4, 0, Math.PI*2); c.fill(); c.stroke();
    c.fillStyle = hit ? '#fff' : '#facc15';
    c.beginPath(); c.ellipse(x, cy, 40, 30, 0, 0, Math.PI*2); c.fill(); c.stroke();
    c.fillStyle = '#1e293b'; c.fillRect(x - 28, cy + 10, 56, 7);
  } else {
    c.fillStyle = hit ? '#fff' : m.col;
    c.beginPath(); c.arc(x, cy, r, 0, Math.PI*2); c.fill(); c.stroke();
    c.fillStyle = m.aura || '#fde047';
    c.beginPath(); c.arc(x, cy - r - 5, 10, 0, Math.PI*2); c.fill(); c.stroke();
  }

  drawCuteFace(c, x, cy, r * 0.82, 1, t, false);
}
