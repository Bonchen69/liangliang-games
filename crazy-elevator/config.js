'use strict';

/* ==================== Game & Balance Configuration (Flyers+) ==================== */
const SAVE_KEY = 'crazyElevatorDQ_full11_v1';
const CAT_LABEL = { v:'單字', g:'文法', r:'課文', hw:'功課特訓' };

const BALANCE = {
  // Per-floor damage curve calibrated for 0.8-1.2 deaths/floor across all 5 builds (mobBaseHp unchanged)
  MOB_BASE_ATK: [26, 30, 32, 41, 51, 53, 55, 62, 67, 80, 62],
  BOSS_BASE_ATK: [19, 20, 22, 29, 36, 38, 39, 44, 49, 57, 45],
  mobBaseHp: { base: 450, perFloor: 105, quadCoeff: 4.5, oddRoomBonus: 120 },
  mobBaseSpd: { base: 74, perFloor: 8.2 },
  bossBaseSpd: { base: 88, perFloor: 9.0 },
  bossAtkArchCap: 1.12,
  dmgVariance: {
    spread: 0.25,
    bossUltMult: 1.5,
    critThreshold: 0.72,
    glancingThreshold: 0.28,
    defFloorMult: 0.55,
    defDivisor: 100
  },
  healAmt: { base: 38, maxHpPct: 0.05 },
  reviveTarget: 3,
  shopPrices: { shield: 120, heal: 120, healAmount: 70, charge: 160, atkBuff: 140 }
};

const WPN_ATK = [0, 100, 145, 195, 250, 310, 380, 460, 550];
const WPN_NAME = ['', '手電筒', '木劍', '精鋼鐵劍', '騎士長劍', '烈焰魔劍', '雷電光劍', '星辰聖劍', '傳說王者聖劍'];
const ARM_DEF = [0, 0, 6, 11, 18, 25, 33, 42, 51];
const ARM_NAME = ['', '學生便服', '皮革背心', '鋼板胸甲', '騎士銀甲', '秘銀戰甲', '聖騎士金甲', '龍鱗紫金甲', '傳說永恆聖甲'];
const SHOE_SPD = [0, 100, 113, 127, 141, 156, 172, 189, 206];
const SHOE_NAME = ['', '光腳', '藍白拖鞋', '帆布鞋', '運動球鞋', '直排溜冰鞋', '街頭滑板', '哪吒風火輪', '極光風火輪'];
const HP_MAX = [0, 100, 120, 140, 160, 180, 200, 220, 240];
const HP_NAME = ['', '瘦小少年', '活力少年', '健壯少年', '運動體格', '精實勇者', '肌肉戰士', '鋼鐵壯漢', '傳說巨漢體格'];

const FAST_SHAPES = new Set(['voltReaper','gearSpider','shadowBall','ufoBug','flyPage','marionette','dragon']);
const SLOW_SHAPES = new Set(['ironGuard','terracotta','hourglass','dinoSkull','nebulaSlime','golem','titan']);

/* 11 層樓獨立場景色系、專屬小怪與大頭目 */
const FLOOR_CONFIGS = [
  { floor:11, theme:'劇院後台',   bg:['#1e0e1e','#2d1420','#120a0d'], floorC:['#5e3920','#26140b'], spot1:'rgba(254,240,138,.22)', spot2:'rgba(168,85,247,.20)', accent:'#881b2c', prop:'curtain',
    mobs:[{icon:'🎭',name:'戲服幽靈',col:'#94a3b8',aura:'#67e8f9',eye:'#facc15',shape:'theaterGhost'},{icon:'🪞',name:'魔鏡影子',col:'#3b0764',aura:'#a855f7',eye:'#e879f9',shape:'hauntedMirror'},{icon:'👮',name:'劇院巡警',col:'#1e3a8a',aura:'#ef4444',eye:'#fff',shape:'cop'}],
    boss:{icon:'👑',name:'幻影國王',col:'#581c87',aura:'#38bdf8',accent:'#facc15',shape:'king'} },
  { floor:10, theme:'警衛辦公樓', bg:['#0f172a','#1e293b','#0b1120'], floorC:['#334155','#1e293b'], spot1:'rgba(96,165,250,.22)',  spot2:'rgba(239,68,68,.18)',  accent:'#1e3a8a', prop:'office',
    mobs:[{icon:'👮',name:'防暴巡警',col:'#1e3a8a',aura:'#3b82f6',eye:'#38bdf8',shape:'riotCop'},{icon:'🤖',name:'鐵皮監視機',col:'#475569',aura:'#ef4444',eye:'#ef4444',shape:'ironGuard'}],
    boss:{icon:'🚨',name:'超級警長機甲',col:'#1d4ed8',aura:'#ef4444',accent:'#fde047',shape:'mechBoss'} },
  { floor:9,  theme:'時光檔案室', bg:['#1c140d','#2d2013','#120d08'], floorC:['#6b4c2a','#2c1d0f'], spot1:'rgba(253,224,71,.20)',  spot2:'rgba(217,119,6,.18)',  accent:'#92400e', prop:'clock',
    mobs:[{icon:'⏳',name:'沙漏幽魂',col:'#a16207',aura:'#fde047',eye:'#fef08a',shape:'hourglass'},{icon:'📅',name:'飛頁怪',col:'#cbd5e1',aura:'#f59e0b',eye:'#ef4444',shape:'flyPage'},{icon:'👮',name:'時間巡警',col:'#1e3a8a',aura:'#facc15',eye:'#fde047',shape:'riotCop'}],
    boss:{icon:'🕰️',name:'時間守門巨像',col:'#78350f',aura:'#facc15',accent:'#38bdf8',shape:'golem'} },
  { floor:8,  theme:'廢棄體育館', bg:['#0b1f17','#133326','#08140f'], floorC:['#9a6332','#4f3015'], spot1:'rgba(74,222,128,.20)',  spot2:'rgba(251,146,60,.18)', accent:'#15803d', prop:'gym',
    mobs:[{icon:'🏀',name:'暗影裂齒球',col:'#c2410c',aura:'#fb923c',eye:'#fef08a',shape:'shadowBall'},{icon:'🥊',name:'提線拳套傀儡',col:'#991b1b',aura:'#f87171',eye:'#fde047',shape:'glovePuppet'},{icon:'👮',name:'場館警衛',col:'#1e3a8a',aura:'#34d399',eye:'#fff',shape:'riotCop'}],
    boss:{icon:'🏆',name:'暗黑冠軍巨人',col:'#7c2d12',aura:'#fbbf24',accent:'#fef08a',shape:'titan'} },
  { floor:7,  theme:'暗夜祭典廳', bg:['#240b24','#3b1238','#140714'], floorC:['#581c4f','#240a21'], spot1:'rgba(232,121,249,.22)', spot2:'rgba(250,204,21,.20)', accent:'#a21caf', prop:'festival',
    mobs:[{icon:'🥁',name:'鬼面戰鼓精靈',col:'#be123c',aura:'#fb7185',eye:'#fde047',shape:'drumImp'},{icon:'🎻',name:'燃火音符鬼',col:'#7e22ce',aura:'#e879f9',eye:'#67e8f9',shape:'violinWisp'},{icon:'👮',name:'祭典維安警',col:'#1e3a8a',aura:'#e879f9',eye:'#fff',shape:'riotCop'}],
    boss:{icon:'🎪',name:'午夜指揮家',col:'#6b21a8',aura:'#f472b6',accent:'#fde047',shape:'king'} },
  { floor:6,  theme:'地下捷運站', bg:['#11131a','#1f2430','#090b10'], floorC:['#475569','#1e293b'], spot1:'rgba(250,204,21,.20)',  spot2:'rgba(34,211,238,.20)', accent:'#ca8a04', prop:'subway',
    mobs:[{icon:'🚦',name:'三眼號誌怪',col:'#1e293b',aura:'#22c55e',eye:'#ef4444',shape:'trafficEye'},{icon:'🚇',name:'無臉幽靈車長',col:'#0f766e',aura:'#2dd4bf',eye:'#4ade80',shape:'conductor'},{icon:'👮',name:'捷運巡警',col:'#1e3a8a',aura:'#38bdf8',eye:'#fff',shape:'riotCop'}],
    boss:{icon:'🚂',name:'失控霓虹列車長',col:'#0f172a',aura:'#22d3ee',accent:'#facc15',shape:'mechBoss'} },
  { floor:5,  theme:'太空實驗室', bg:['#061224','#0c2442','#040a14'], floorC:['#1e3a5f','#0b192c'], spot1:'rgba(56,189,248,.24)',  spot2:'rgba(129,140,248,.22)',accent:'#0284c7', prop:'space',
    mobs:[{icon:'🛸',name:'觸鬚飛碟怪',col:'#334155',aura:'#38bdf8',eye:'#4ade80',shape:'ufoBug'},{icon:'👾',name:'多眼星雲怪',col:'#312e81',aura:'#818cf8',eye:'#fef08a',shape:'nebulaSlime'},{icon:'👮',name:'太空站特警',col:'#1e3a8a',aura:'#38bdf8',eye:'#38bdf8',shape:'swatBot'}],
    boss:{icon:'🌌',name:'星際重力魔像',col:'#1e1b4b',aura:'#38bdf8',accent:'#c084fc',shape:'golem'} },
  { floor:4,  theme:'古董博物館', bg:['#21170e','#362516','#140d07'], floorC:['#78593a','#382616'], spot1:'rgba(251,191,36,.22)',  spot2:'rgba(249,115,22,.18)', accent:'#b45309', prop:'museum',
    mobs:[{icon:'🦖',name:'燃眼暴龍骨靈',col:'#e7e5e4',aura:'#f97316',eye:'#ef4444',shape:'dinoSkull'},{icon:'🏺',name:'裂紋陶俑衛兵',col:'#7c2d12',aura:'#fb923c',eye:'#fde047',shape:'terracotta'},{icon:'👮',name:'古館重裝警',col:'#1e3a8a',aura:'#fbbf24',eye:'#fde047',shape:'swatBot'}],
    boss:{icon:'🗿',name:'古代法老守衛',col:'#92400e',aura:'#fde047',accent:'#38bdf8',shape:'king'} },
  { floor:3,  theme:'手作工坊區', bg:['#1c1612','#2e231c','#120d0a'], floorC:['#574335','#291f18'], spot1:'rgba(251,146,60,.22)',  spot2:'rgba(250,204,21,.18)', accent:'#c2410c', prop:'workshop',
    mobs:[{icon:'🪵',name:'歪頭提線木偶',col:'#78350f',aura:'#fb923c',eye:'#fef08a',shape:'marionette'},{icon:'⚙️',name:'六足齒輪蜘蛛',col:'#27272a',aura:'#ef4444',eye:'#ef4444',shape:'gearSpider'},{icon:'👮',name:'工坊重裝官',col:'#1e3a8a',aura:'#fb923c',eye:'#f97316',shape:'swatBot'}],
    boss:{icon:'🔩',name:'鋼鐵工匠巨獸',col:'#3f3f46',aura:'#f97316',accent:'#facc15',shape:'titan'} },
  { floor:2,  theme:'靜謐診療翼', bg:['#0a1f22','#133438','#071416'], floorC:['#264d52','#12292c'], spot1:'rgba(94,234,212,.22)',  spot2:'rgba(167,139,250,.20)',accent:'#0f766e', prop:'clinic',
    mobs:[{icon:'👻',name:'蒼白詭笑氣球',col:'#cbd5e1',aura:'#5eead4',eye:'#0f172a',shape:'balloonFace'},{icon:'💊',name:'電弧裂甲醫機',col:'#be123c',aura:'#38bdf8',eye:'#fef08a',shape:'pillBot'},{icon:'👮',name:'深層特警',col:'#0f172a',aura:'#ef4444',eye:'#ef4444',shape:'swatBot'}],
    boss:{icon:'🔮',name:'情緒迷霧魔導',col:'#4c1d95',aura:'#5eead4',accent:'#f472b6',shape:'golem'} },
  { floor:1,  theme:'大廳逃生口', bg:['#141926','#222b3f','#0b0f18'], floorC:['#475569','#1e293b'], spot1:'rgba(248,113,113,.24)', spot2:'rgba(250,204,21,.22)', accent:'#dc2626', prop:'lobby',
    mobs:[{icon:'🚔',name:'精英黑甲特警',col:'#0f172a',aura:'#ef4444',eye:'#ef4444',shape:'swatBot'},{icon:'⚡',name:'高壓雷電鐮靈',col:'#0c0a09',aura:'#38bdf8',eye:'#facc15',shape:'voltReaper'}],
    boss:{icon:'🐉',name:'瘋狂電梯終極主宰',col:'#7f1d1d',aura:'#facc15',accent:'#38bdf8',shape:'dragon'} }
];
