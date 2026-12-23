'use strict';

/* ==================== Shared Player-Name Filter (Issue #19) ====================
 * Pure-static, zero-dependency name filter shared by:
 * - crazy-elevator/ (A2 Flyers+)
 * - crazy-elevator-movers/ (A1 Movers)
 * - shared/cloud.js (Cloud Mode displayName)
 *
 * Rejects vulgar/profane/abusive names in Traditional/Simplified Chinese, Zhuyin
 * shorthand, and English (including spacing and common leetspeak bypasses) while
 * avoiding false positives on normal children's names.
 */
(function initNameFilter(global){
  const DEFAULT_NAME = '小勇者';
  const REJECT_MESSAGE = '這個名字不太適合喔，請換一個有禮貌的好名字吧！😊';

  // Unambiguous CJK / Zhuyin vulgar, profane, sexual, or abusive terms (checked after stripping spaces/symbols)
  const CJK_BLOCKED = [
    // Taiwanese / Mandarin profanity
    '幹你', '幹您', '幹拎', '幹林', '幹破', '幹0糧', '幹零糧', '幹伊娘',
    '干你娘', '干您娘', '干林娘', '干拎娘',
    '操你', '肏你', '草你', '草泥馬', '草泥马', '操逼', '操蛋', '媽逼', '妈逼', '傻逼', '傻屄', '傻b', '装逼', '裝逼', '牛逼', '撕逼',
    '他媽', '他妈', '你媽', '你妈', '去你媽', '去你妈', '他馬的', '他马的', '媽的', '妈的', '馬的', '马的', '老母',
    '靠北', '靠腰', '靠么', '靠邀', '靠杯', '靠背', '哭爸', '哭么', '哭腰',
    '機掰', '雞掰', '鸡掰', '機八', '雞巴', '鸡巴', '機巴', '雞八', '膣屄', '屄',
    '三小', '啥小', '殺小', '沙小', '尛',
    '北七', '北棲', '白癡', '白痴', '智障', '低能', '腦殘', '脑残', '弱智', '神經病', '神经病',
    '王八蛋', '混蛋', '渾蛋', '滾蛋', '滚蛋', '臭婊', '婊子', '賤人', '贱人', '賤貨', '贱货', '破麻', '破鞋',
    '畜生', '雜種', '杂种', '廢物', '废物', '垃圾', '去死', '死全家', '全家死', '死媽', '死妈', '死爸',
    // Vulgar / sexual / anatomical
    '懶覺', '覽叫', '藍叫', '蘭叫', '老二', '雞雞', '鸡鸡', '小雞雞', '小鸡鸡', '大雞雞', '大鸡鸡',
    '龜頭', '龟头', '陰莖', '阴茎', '陰道', '阴道', '陰蒂', '阴蒂', '奶子', '大奶', '巨乳', '爆乳',
    '做愛', '做爱', '打砲', '打炮', '約砲', '约炮', '幹砲', '干炮', '口交', '肛交', '性交', '強姦', '强奸', '輪姦', '轮奸',
    '自慰', '手淫', '打手槍', '打手枪', '尻槍', '尻枪', '射精', '高潮', '色情', '黃片', '黄片', '裸體', '裸体', '情色',
    '屁眼', '吃屎', '拉屎', '狗屎', '大便', '臭屎',
    // Zhuyin profanity shorthand
    'ㄍㄋㄋ', 'ㄊㄇㄉ', 'ㄎㄅ', 'ㄐㄅ', 'ㄘㄋㄇ', '幹ㄋ娘', '幹ㄋ老師', '幹您老師'
  ];

  // Standalone single-character CJK profanity (exact match only so 幹部 / 能幹 / 樹幹 / 操作 remain allowed)
  const CJK_EXACT_BLOCKED = new Set(['幹', '操', '肏', '屌', '屎']);

  // High-severity English profanity / slurs (safe for substring match in compact form without Scunthorpe false positives)
  const EN_COMPACT_BLOCKED = [
    'fuck', 'phuck', 'motherfucker', 'mofo',
    'bullshit', 'dipshit', 'shithead',
    'bitch', 'biatch',
    'cunt', 'whore', 'slut', 'skank',
    'asshole', 'arsehole', 'jackass', 'dumbass',
    'dickhead', 'cocksucker', 'pussy', 'blowjob', 'handjob', 'rimjob',
    'penis', 'vagina', 'dildo', 'vibrator', 'orgasm', 'masturbate', 'hentai', 'pornhub', 'xvideos',
    'nigger', 'nigga', 'faggot', 'retard', 'retarded', 'bastard',
    'hitler', 'rapist',
    'stfu', 'nmsl', 'cnm'
  ];

  // Blocked if the ENTIRE compact Latin string matches (catches spaced/dotted "s.h.i.t", "f.c.k", "d i c k" without hurting Yoshito/Fukuda/Peacock/Cassie)
  const EN_EXACT_COMPACT_BLOCKED = new Set([
    'shit', 'shyt', 'fuk', 'fck', 'fuq', 'fock', 'fuc', 'ass', 'arse', 'sex', 'cum', 'dick', 'cock', 'porn', 'rape', 'nazi', 'wtf', 'kys'
  ]);

  // Short or substring-prone English vulgar/abusive words (whole-word token match only to protect names like Cassie/Hello/Peacock/Dickson/Yoshito/Fukuda/MiniGame)
  const EN_WORD_BLOCKED = new Set([
    'shit', 'shyt', 'fuk', 'fck', 'fuq', 'fock', 'fuc', 'niga',
    'ass', 'arse', 'sex', 'sexy', 'cum', 'jizz', 'tit', 'tits', 'boob', 'boobs',
    'dick', 'cock', 'fag', 'hoe', 'wtf', 'wth', 'lmfao', 'gtfo', 'kys',
    'damn', 'crap', 'piss', 'poop', 'turd', 'fart', 'butt', 'porn', 'nazi',
    'suck', 'sucks', 'idiot', 'stupid', 'moron', 'loser', 'rape', 'kill', 'nude', 'nudes', 'sb'
  ]);

  function mapLeet(str){
    return str
      .replace(/[@4]/g, 'a')
      .replace(/8/g, 'b')
      .replace(/3/g, 'e')
      .replace(/[1!|]/g, 'i')
      .replace(/0/g, 'o')
      .replace(/[$5]/g, 's')
      .replace(/7/g, 't');
  }

  function collapseRepeats(str, maxRun){
    const re = new RegExp(`(.)\\1{${maxRun},}`, 'g');
    return str.replace(re, (_, ch) => ch.repeat(maxRun));
  }

  function cleanName(rawName, maxLen){
    const limit = Number.isInteger(maxLen) && maxLen > 0 ? maxLen : 12;
    return String(rawName || '')
      .replace(/[\u0000-\u001F\u007F\u200B-\u200D\uFEFF]/g, '')
      .replace(/[<>]/g, '')
      .trim()
      .slice(0, limit);
  }

  function isInappropriate(rawName){
    const s = cleanName(rawName, 80);
    if(!s) return false;

    const nfkc = (typeof s.normalize === 'function' ? s.normalize('NFKC') : s).toLowerCase();

    // 1. CJK / Zhuyin check (strip spaces and punctuation)
    const cjkCompact = nfkc.replace(/[\s\-_.,!?;:'"`~@#$%^&*()+=\[\]{}\\|/<>！？，。、；：「」『』（）【】《》…—～·・]+/g, '');
    if(CJK_EXACT_BLOCKED.has(cjkCompact)) return true;
    for(const term of CJK_BLOCKED){
      if(cjkCompact.includes(term)) return true;
    }
    // Check explicit "a片" / "ａ片"
    if(/(?:^|[^a-z])a片/.test(cjkCompact)) return true;

    // 2. English whole-word token check (only apply leetspeak to tokens with >=1 ASCII letter and length >= 3 so 5B, S8, 717, 455 stay allowed)
    const spaced = nfkc.replace(/[^a-z0-9@!$]+/g, ' ').trim();
    if(spaced){
      const tokens = spaced.split(/\s+/);
      for(const tok of tokens){
        if(!tok) continue;
        const variants = [tok, collapseRepeats(tok, 2), collapseRepeats(tok, 1)];
        if(tok.length >= 3 && /[a-z]/.test(tok)){
          const leet = mapLeet(tok);
          variants.push(leet, collapseRepeats(leet, 2), collapseRepeats(leet, 1));
        }
        for(const v of variants){
          if(EN_WORD_BLOCKED.has(v)) return true;
        }
      }
    }

    // 3. High-severity English compact check (only when input has ASCII letters, preventing pure-digit 455/717 collisions)
    if(/[a-z]/.test(nfkc)){
      const enCompact = mapLeet(nfkc).replace(/[^a-z]+/g, '');
      if(enCompact){
        const enCollapsed2 = collapseRepeats(enCompact, 2);
        const enCollapsed1 = collapseRepeats(enCompact, 1);
        if(EN_EXACT_COMPACT_BLOCKED.has(enCompact) || EN_EXACT_COMPACT_BLOCKED.has(enCollapsed2) || EN_EXACT_COMPACT_BLOCKED.has(enCollapsed1)){
          return true;
        }
        for(const term of EN_COMPACT_BLOCKED){
          if(enCompact.includes(term) || enCollapsed2.includes(term)) return true;
          const term1 = collapseRepeats(term, 1);
          if((term1.length >= 5 || (term1.length >= 4 && term1 === term)) && enCollapsed1.includes(term1)) return true;
        }
      }
    }

    return false;
  }

  function validate(rawName, maxLen){
    const clean = cleanName(rawName, maxLen);
    if(!clean) return { ok: true, clean: '', message: '' };
    if(isInappropriate(clean)){
      return { ok: false, clean, message: REJECT_MESSAGE };
    }
    return { ok: true, clean, message: '' };
  }

  function sanitize(rawName, fallback, maxLen){
    const fb = typeof fallback === 'string' ? fallback : DEFAULT_NAME;
    const clean = cleanName(rawName, maxLen);
    if(!clean || isInappropriate(clean)) return fb;
    return clean;
  }

  global.NameFilter = {
    DEFAULT_NAME,
    MESSAGE: REJECT_MESSAGE,
    cleanName,
    isInappropriate,
    validate,
    sanitize
  };
})(typeof window !== 'undefined' ? window : globalThis);
