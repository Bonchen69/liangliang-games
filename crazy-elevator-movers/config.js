'use strict';

/* ==================== Game & Balance Configuration (Movers) ==================== */
const SAVE_KEY = 'crazyElevatorDQ_movers_v1';
const CAT_LABEL = { v:'單字', g:'文法', r:'故事', hw:'特訓' };

const BALANCE = {
  // Per-floor damage curve calibrated for kid-friendly 0.4-0.7 deaths/floor across all 5 builds (mobBaseHp unchanged)
  MOB_BASE_ATK: [31, 40, 46, 51, 61, 64, 74, 83, 89, 97, 89],
  BOSS_BASE_ATK: [18, 24, 27, 30, 36, 38, 44, 50, 54, 58, 54],
  mobBaseHp: { base: 360, perFloor: 82, quadCoeff: 3.2, oddRoomBonus: 80 },
  mobBaseSpd: { base: 66, perFloor: 7.0 },
  bossBaseSpd: { base: 76, perFloor: 7.8 },
  bossAtkArchCap: 1.08,
  dmgVariance: {
    spread: 0.15,
    bossUltMult: 1.5,
    critThreshold: 0.80,
    glancingThreshold: 0.20,
    defFloorMult: 0.55,
    defDivisor: 115
  },
  healAmt: { base: 56, maxHpPct: 0.04 },
  reviveTarget: 2,
  shopPrices: { shield: 120, heal: 120, healAmount: 70, charge: 160, atkBuff: 140 }
};

/* 可愛童話塔 4 屬性 × 8 階段（低中年級親切平衡） */
const WPN_ATK = [0, 115, 165, 220, 280, 345, 420, 505, 600];
const WPN_NAME = ['', '肥皂泡泡棒', '彩虹木棒', '超大棒棒糖', '星星魔法棒', '彈簧拳套', '彩虹糖果劍', '獨角獸閃亮杖', '傳說彩虹王者杖'];
const ARM_DEF = [0, 2, 8, 14, 21, 29, 38, 48, 58];
const ARM_NAME = ['', '小熊睡衣', '雨衣小披風', '紙箱機器人甲', '牛仔小背心', '軟糖彈力衣', '彩虹騎士斗篷', '星星太空裝', '傳說毛絨絨聖甲'];
const SHOE_SPD = [0, 108, 122, 136, 150, 166, 182, 198, 216];
const SHOE_NAME = ['', '小熊室內拖', '彩色雨鞋', '發光運動鞋', '彈跳彈簧鞋', '泡泡直排輪', '香蕉滑板', '雲朵飛天鞋', '彩虹火箭鞋'];
const HP_MAX = [0, 120, 145, 170, 195, 220, 245, 270, 300];
const HP_NAME = ['', '軟萌小豆丁', '元氣小太陽', '活力小超人', '元氣蹦蹦跳', '元氣小勇者', '彩虹小英雄', '無敵元氣王', '傳說棉花糖大力士'];

const FAST_SHAPES = new Set(['alarmClock','cuteKangaroo','chubbyBee','happyBall','balloonImp','lollipopSpin','gummyDragon']);
const SLOW_SHAPES = new Set(['pillowCloud','cutePanda','bouncySofa','cakeBoss','giantTeddy','rainbowGiant']);

const FLOOR_CONFIGS = [
  { floor:11, theme:'雲朵鬧鐘臥室', bg:['#bae6fd','#e0f2fe','#fef9c3'], floorC:['#fde68a','#f59e0b'], spot1:'rgba(255,255,255,.45)', spot2:'rgba(253,224,71,.30)', accent:'#f472b6', prop:'bedroom',
    mobs:[{icon:'⏰',name:'賴床小鬧鐘',col:'#fb7185',aura:'#fde047',eye:'#1e293b',shape:'alarmClock'},{icon:'🧸',name:'迷糊小泰迪',col:'#d97706',aura:'#fed7aa',eye:'#1e293b',shape:'teddyBear'},{icon:'☁️',name:'打哈欠枕頭雲',col:'#ffffff',aura:'#93c5fd',eye:'#334155',shape:'pillowCloud'}],
    boss:{icon:'😴',name:'瞌睡枕頭大王',col:'#a78bfa',aura:'#f9a8d4',accent:'#fde047',shape:'sleepyKing'} },
  { floor:10, theme:'歡樂動物牧場', bg:['#7dd3fc','#bae6fd','#dcfce7'], floorC:['#86efac','#22c55e'], spot1:'rgba(254,240,138,.40)', spot2:'rgba(255,255,255,.35)', accent:'#16a34a', prop:'meadow',
    mobs:[{icon:'🐼',name:'滾滾竹子熊貓',col:'#f8fafc',aura:'#86efac',eye:'#0f172a',shape:'cutePanda'},{icon:'🦘',name:'彈跳袋鼠寶寶',col:'#f59e0b',aura:'#fde047',eye:'#1e293b',shape:'cuteKangaroo'},{icon:'🐧',name:'滑冰小企鵝',col:'#334155',aura:'#7dd3fc',eye:'#0f172a',shape:'cutePenguin'}],
    boss:{icon:'🦁',name:'蓬蓬頭獅子王',col:'#fb923c',aura:'#fde047',accent:'#f59e0b',shape:'fluffyLion'} },
  { floor:9,  theme:'草莓保健屋',   bg:['#fce7f3','#ffe4e6','#fff1f2'], floorC:['#fda4af','#fb7185'], spot1:'rgba(255,255,255,.45)', spot2:'rgba(167,243,208,.32)', accent:'#ec4899', prop:'candyClinic',
    mobs:[{icon:'🫧',name:'哈啾泡泡菌',col:'#6ee7b7',aura:'#a7f3d0',eye:'#065f46',shape:'sneezeBlob'},{icon:'🩹',name:'蹦蹦OK繃怪',col:'#fdba74',aura:'#fef08a',eye:'#7c2d12',shape:'bandaidHopper'},{icon:'🌡️',name:'臉紅溫度計',col:'#f87171',aura:'#fecdd3',eye:'#1e293b',shape:'blushThermo'}],
    boss:{icon:'👾',name:'搗蛋蛀牙怪獸',col:'#c084fc',aura:'#f472b6',accent:'#fef08a',shape:'cavityMonster'} },
  { floor:8,  theme:'彩虹天氣樂園', bg:['#38bdf8','#bae6fd','#fef9c3'], floorC:['#a7f3d0','#34d399'], spot1:'rgba(254,240,138,.45)', spot2:'rgba(244,114,182,.25)', accent:'#38bdf8', prop:'rainbowSky',
    mobs:[{icon:'🌧️',name:'噴水小烏雲',col:'#94a3b8',aura:'#7dd3fc',eye:'#1e293b',shape:'rainCloud'},{icon:'⛄',name:'融化小雪人',col:'#ffffff',aura:'#bae6fd',eye:'#0f172a',shape:'miniSnowman'},{icon:'☀️',name:'墨鏡太陽仔',col:'#facc15',aura:'#fef08a',eye:'#0f172a',shape:'sunnyGuy'}],
    boss:{icon:'🌈',name:'暴走彩虹雲巨人',col:'#60a5fa',aura:'#f472b6',accent:'#fde047',shape:'rainbowGiant'} },
  { floor:7,  theme:'積木小鎮大街', bg:['#e0f2fe','#fef3c7','#fce7f3'], floorC:['#cbd5e1','#94a3b8'], spot1:'rgba(255,255,255,.40)', spot2:'rgba(253,224,71,.30)', accent:'#ef4444', prop:'toyTown',
    mobs:[{icon:'🚌',name:'嘟嘟小校車',col:'#facc15',aura:'#fef08a',eye:'#1e293b',shape:'toyBus'},{icon:'📮',name:'吞信小郵筒',col:'#ef4444',aura:'#fca5a5',eye:'#1e293b',shape:'sillyMailbox'},{icon:'🚦',name:'眨眼紅綠燈',col:'#475569',aura:'#4ade80',eye:'#fde047',shape:'winkLight'}],
    boss:{icon:'🤖',name:'積木鎮長機器人',col:'#3b82f6',aura:'#fde047',accent:'#f43f5e',shape:'blockRobot'} },
  { floor:6,  theme:'甜點泡泡超市', bg:['#fff1f2','#fef3c7','#fce7f3'], floorC:['#fbcfe8','#f472b6'], spot1:'rgba(255,255,255,.45)', spot2:'rgba(253,186,116,.32)', accent:'#f43f5e', prop:'candyShop',
    mobs:[{icon:'🧁',name:'奶油杯子蛋糕',col:'#f9a8d4',aura:'#fef08a',eye:'#7c2d12',shape:'cupcakeMob'},{icon:'🥦',name:'傲嬌綠花椰',col:'#22c55e',aura:'#bbf7d0',eye:'#14532d',shape:'grumpyBroccoli'},{icon:'🍩',name:'滾滾甜甜圈',col:'#fb923c',aura:'#fbcfe8',eye:'#7c2d12',shape:'donutRoll'}],
    boss:{icon:'🍰',name:'超大草莓蛋糕怪',col:'#fb7185',aura:'#fef08a',accent:'#ffffff',shape:'cakeBoss'} },
  { floor:5,  theme:'奇幻玩具樹屋', bg:['#fef3c7','#fde68a','#dcfce7'], floorC:['#d97706','#92400e'], spot1:'rgba(255,255,255,.40)', spot2:'rgba(250,204,21,.30)', accent:'#b45309', prop:'treehouse',
    mobs:[{icon:'🛋️',name:'彈跳小沙發',col:'#60a5fa',aura:'#bfdbfe',eye:'#1e3a8a',shape:'bouncySofa'},{icon:'🦆',name:'泡泡浴缸鴨',col:'#facc15',aura:'#7dd3fc',eye:'#1e293b',shape:'rubberDuck'},{icon:'💡',name:'調皮小檯燈',col:'#fef08a',aura:'#fb923c',eye:'#7c2d12',shape:'hopLamp'}],
    boss:{icon:'🧸',name:'巨大毛絨泰迪王',col:'#b45309',aura:'#fde047',accent:'#f472b6',shape:'giantTeddy'} },
  { floor:4,  theme:'陽光運動遊樂場', bg:['#7dd3fc','#bbf7d0','#fef9c3'], floorC:['#4ade80','#16a34a'], spot1:'rgba(254,240,138,.42)', spot2:'rgba(96,165,250,.28)', accent:'#0ea5e9', prop:'playground',
    mobs:[{icon:'⚽',name:'彈跳笑臉球',col:'#ffffff',aura:'#60a5fa',eye:'#0f172a',shape:'happyBall'},{icon:'🎨',name:'亂噴顏料桶',col:'#ec4899',aura:'#fde047',eye:'#1e293b',shape:'paintBucket'},{icon:'🎸',name:'搖滾小吉他',col:'#f97316',aura:'#fde047',eye:'#1e293b',shape:'rockGuitar'}],
    boss:{icon:'🏆',name:'金光閃閃獎盃王',col:'#f59e0b',aura:'#fef08a',accent:'#38bdf8',shape:'trophyKing'} },
  { floor:3,  theme:'蘑菇森林野餐區', bg:['#a7f3d0','#d9f99d','#fef9c3'], floorC:['#86efac','#15803d'], spot1:'rgba(254,240,138,.40)', spot2:'rgba(167,243,208,.35)', accent:'#ef4444', prop:'mushroomForest',
    mobs:[{icon:'🍄',name:'蹦蹦紅蘑菇',col:'#ef4444',aura:'#fde047',eye:'#1e293b',shape:'mushroomHop'},{icon:'🐸',name:'唱歌小青蛙',col:'#4ade80',aura:'#bbf7d0',eye:'#14532d',shape:'singFrog'},{icon:'🐝',name:'嗡嗡胖蜜蜂',col:'#facc15',aura:'#fef08a',eye:'#1e293b',shape:'chubbyBee'}],
    boss:{icon:'🦕',name:'呆萌泡泡小恐龍',col:'#34d399',aura:'#fde047',accent:'#f472b6',shape:'cuteDino'} },
  { floor:2,  theme:'童話故事圖書館', bg:['#e9d5ff','#fce7f3','#e0f2fe'], floorC:['#c4b5fd','#8b5cf6'], spot1:'rgba(254,240,138,.40)', spot2:'rgba(244,114,182,.30)', accent:'#8b5cf6', prop:'storybookLib',
    mobs:[{icon:'📖',name:'拍翅繪本精靈',col:'#60a5fa',aura:'#fef08a',eye:'#1e3a8a',shape:'bookFairy'},{icon:'✏️',name:'塗鴉小鉛筆',col:'#facc15',aura:'#f9a8d4',eye:'#1e293b',shape:'crayonKid'},{icon:'🦉',name:'眼鏡貓頭鷹',col:'#a16207',aura:'#fde68a',eye:'#1e293b',shape:'owlNerd'}],
    boss:{icon:'🧙',name:'糊塗星星魔法師',col:'#7c3aed',aura:'#fde047',accent:'#f472b6',shape:'starWizard'} },
  { floor:1,  theme:'彩虹冰淇淋大廳', bg:['#fce7f3','#fef9c3','#bae6fd'], floorC:['#f9a8d4','#ec4899'], spot1:'rgba(254,240,138,.45)', spot2:'rgba(125,211,252,.38)', accent:'#ec4899', prop:'iceCreamHall',
    mobs:[{icon:'🎈',name:'搗蛋氣球精靈',col:'#f43f5e',aura:'#fde047',eye:'#1e293b',shape:'balloonImp'},{icon:'🍭',name:'旋轉棒棒糖怪',col:'#ec4899',aura:'#bae6fd',eye:'#1e293b',shape:'lollipopSpin'},{icon:'🧸',name:'派對小熊兵',col:'#f59e0b',aura:'#fbcfe8',eye:'#1e293b',shape:'teddyBear'}],
    boss:{icon:'🐉',name:'貪吃軟糖彩虹龍',col:'#f472b6',aura:'#fde047',accent:'#38bdf8',shape:'gummyDragon'} }
];
