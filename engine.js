/* Scoring + matching engine (experimental, not psychometrically validated). Pure functions, no DOM. */
(function (g) {
  const { QS, QMAP, MATRIX } = g.QB;
  const AREAS = ['values', 'pers', 'emo', 'future', 'prac', 'comm', 'life'];
  const DEFAULT_W = { values: 20, pers: 20, emo: 15, future: 15, prac: 15, comm: 10, life: 5 };
  const AREA_NAME = {
    values: ['핵심 가치관', 'Core values'], pers: ['성격 및 기질', 'Personality & temperament'], emo: ['연애 및 정서적 궁합', 'Romantic & emotional fit'],
    future: ['결혼 및 미래 방향성', 'Marriage & future direction'], prac: ['현실적 조건 및 선호도', 'Practical fit & preferences'], comm: ['소통 및 갈등 해결', 'Communication & conflict'], life: ['라이프스타일', 'Lifestyle']
  };
  const AREA_SHORT = {
    values: ['가치관', 'Values'], pers: ['성격 궁합', 'Personality'], emo: ['정서적 교류', 'Emotional connection'], future: ['미래 방향성', 'Future direction'],
    prac: ['현실적 조건', 'Practical fit'], comm: ['소통 방식', 'Communication'], life: ['라이프스타일', 'Lifestyle']
  };
  const IMP_MULT = [0.6, 1, 1.25, 1.5];           // importance -> area weight multiplier
  const IMP_W = [0, 1, 1.6, 2.2];                  // importance -> per-item weight in practical area
  const METRO = { NY: 'nyc', NJ: 'nyc', CT: 'nyc', MA: 'bos', NH: 'bos', RI: 'bos', ME: 'bos', VT: 'bos', PA: 'phl', DE: 'phl', DC: 'dc', MD: 'dc', VA: 'dc', WV: 'dc', NC: 'se', SC: 'se', GA: 'se', FL: 'se', TN: 'se', AL: 'se', MS: 'se', KY: 'se', OH: 'mw', MI: 'mw', IN: 'mw', IL: 'mw', WI: 'mw', MN: 'mw', IA: 'mw', MO: 'mw', ND: 'mw', SD: 'mw', NE: 'mw', KS: 'mw', TX: 'tx', OK: 'tx', AR: 'tx', LA: 'tx', AZ: 'sw', NM: 'sw', NV: 'sw', UT: 'sw', CO: 'sw', CA: 'ca', HI: 'ca', WA: 'pnw', OR: 'pnw', ID: 'pnw', MT: 'pnw', WY: 'pnw', AK: 'pnw', OT: 'other' };
  const EDU_IDX = { hs: 0, assoc: 1, bach: 2, mast: 3, doc: 4, prof: 4 };
  const INC_IDX = { i0: 0, i1: 1, i2: 2, i3: 3 };
  const AXD = {
    97: { constant: 100, many: 75, few: 40, free: 15 }, 98: { daily: 100, mid: 70, low: 35 }, 99: { together: 100, balance: 60, plenty: 20 },
    100: { share: 90, contact: 65, bound: 45, auto: 15 }, 117: { y1: 10, y12: 25, y23: 45, y35: 70 }, 119: { right: 10, y12: 30, y3: 65 },
    53: { none: 0, occ: 30, wk12: 65, wk3: 100 }, 55: { e0: 0, e1: 30, e2: 65, e3: 100 }, 59: { rare: 0, y1: 30, y2: 65, often: 100 },
    24: { rare: 0, few: 30, yearly: 60, often: 100 }, 47: { daily: 100, weekly: 70, monthly: 40, rare: 10 }, 50: { daily: 100, weekly: 75, monthly: 50, events: 25, min: 5 }
  };
  const M = (keys, rows) => (a, b) => { const i = keys.indexOf(a), j = keys.indexOf(b); return i < 0 || j < 0 ? null : rows[i][j]; };
  const N = near => (a, b) => a === b ? 100 : (near[a + '~' + b] || near[b + '~' + a] || 55);
  const MAT = {
    106: M(['now', 'later', 'wait', 'avoid'], [[100, 85, 60, 35], [85, 100, 70, 40], [60, 70, 35, 20], [35, 40, 20, 25]]),
    107: M(['direct', 'soft', 'alone', 'none'], [[100, 85, 55, 35], [85, 100, 65, 40], [55, 65, 60, 30], [35, 40, 30, 25]]),
    109: M(['logic', 'emotion', 'compromise', 'respect'], [[100, 55, 75, 80], [55, 100, 75, 85], [75, 75, 100, 90], [80, 85, 90, 100]]),
    112: M(['talk', 'standard', 'observe', 'reconsider'], [[100, 80, 65, 40], [80, 100, 70, 50], [65, 70, 100, 50], [40, 50, 50, 100]]),
    101: M(['cheer', 'min', 'express', 'adjust'], [[100, 60, 65, 85], [60, 100, 70, 85], [65, 70, 100, 80], [85, 85, 80, 100]]),
    102: N({ 'stable~daily': 80, 'spark~daily': 70, 'mind~growth': 85, 'stable~growth': 65, 'spark~mind': 60 }),
    103: N({ 'rest~apart': 75, 'new~culture': 75, 'social~new': 65, 'culture~rest': 65, 'apart~culture': 65 }),
    104: N({ 'ask~find': 85, 'observe~find': 80, 'ask~observe': 65 }),
    105: N({ 'friends~grow': 70, 'family~friends': 65, 'grow~indep': 80, 'friends~indep': 75 }),
    52: M(['none', 'occ', 'vape', 'smoker'], [[100, 70, 55, 25], [70, 100, 85, 70], [55, 85, 100, 80], [25, 70, 80, 100]]),
    56: M(['morning', 'evening', 'flex'], [[100, 40, 80], [40, 100, 80], [80, 80, 100]]),
    60: M(['have', 'plan', 'no', 'any'], [[100, 90, 40, 85], [90, 100, 45, 85], [40, 45, 100, 85], [85, 85, 85, 100]]),
    116: M(['serious', 'marriage', 'explore'], [[100, 80, 60], [80, 100, 30], [60, 30, 100]]),
    118: M(['yes', 'no', 'tbd'], [[100, 0, 65], [0, 100, 65], [65, 65, 80]]),
    120: M(['dual', 'single', 'depends'], [[100, 40, 80], [40, 100, 80], [80, 80, 100]]),
    121: M(['us', 'kr', 'other', 'flex'], [[100, 10, 40, 70], [10, 100, 40, 70], [40, 40, 100, 70], [70, 70, 70, 100]]),
    123: M(['joint', 'sep', 'mix'], [[100, 40, 80], [40, 100, 80], [80, 80, 100]]),
    124: M(['equal', 'depends', 'assign'], [[100, 80, 60], [80, 100, 80], [60, 80, 100]]),
    23: M(['ko', 'en', 'both'], [[100, 50, 85], [50, 100, 85], [85, 85, 100]])
  };
  const P108 = { empathy: 0, solution: 1, ask: 2, space: 3 };
  const R94 = { listen: [100, 40, 85, 30], solve: [55, 100, 70, 30], presence: [80, 40, 55, 55], alone: [55, 30, 45, 100] };
  const CR1 = (a, b) => R94[a] && P108[b] != null ? R94[a][P108[b]] : null;       // need(94) x provide(108)
  const CR3 = M(['apology', 'change', 'empathy', 'alone'], [[100, 60, 70, 40], [60, 100, 65, 45], [65, 55, 100, 55], [45, 50, 55, 100]]);      // want(111) x style(110)
  const P110 = { words: 0, behavior: 1, talk: 2, time: 3 };
  const CR2 = N({ 'words~acts': 60, 'time~acts': 65, 'words~time': 60 });                                                               // receive(96) x express(95)

  /* ---------- helpers ---------- */
  const has = v => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length);
  const mean = (arr, w) => { let n = 0, d = 0; arr.forEach((x, i) => { if (x != null && !isNaN(x)) { const ww = w ? w[i] : 1; n += x * ww; d += ww; } }); return d ? n / d : null; };
  const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
  const val5 = (p, id) => { const v = p.ans[id]; return typeof v === 'number' ? (v - 1) * 25 : null; };
  const opt = (p, id) => { let v = p.ans[id]; if (Array.isArray(v) && (id === 95 || id === 102)) v = v[0]; return typeof v === 'string' && v ? v : null; };
  const ind = p => { const i = opt(p, 30); return i === 'student' && opt(p, '29a') ? opt(p, '29a') : i; };
  const list = (p, id) => Array.isArray(p.ans[id]) ? p.ans[id] : [];
  const consent = (p, k) => !!(p.consents && p.consents[k]);
  function age(p, today) {
    const d = p.ans[4]; if (!d) return null; const b = new Date(d); if (isNaN(b)) return null; const t = today || new Date();
    let a = t.getFullYear() - b.getFullYear(); const m = t.getMonth() - b.getMonth(); if (m < 0 || (m === 0 && t.getDate() < b.getDate())) a--; return a;
  }
  const metro = p => METRO[opt(p, 10)] || null;
  const ax = (p, id) => { const o = opt(p, id); return o && AXD[id] && AXD[id][o] != null ? AXD[id][o] : null; };
  const imp = (p, key) => { const m = p.ans.M; return m && m[key] != null ? m[key] : 1; };
  const hasChildren = p => list(p, 46).includes('children');
  const prevMarried = p => ['divorced', 'widowed'].includes(opt(p, 7));
  const heightCm = p => { const h = p.ans[8]; return h && typeof h.cm === 'number' ? h.cm : (typeof h === 'number' ? h : null); };

  /* ---------- traits & DNA metrics ---------- */
  function traits(p) {
    const out = {};
    ['O', 'C', 'E', 'A', 'ES'].forEach(t => {
      const items = QS.filter(q => q.trait === t).map(q => { const v = val5(p, q.id); return v == null ? null : (q.rev ? 100 - v : v); });
      out[t] = mean(items);
    });
    return out;
  }
  const AMBIT = { stable: 25, expert: 70, income: 85, startup: 90, balance: 20, family: 15, challenge: 80, explore: 40 };
  const ambition = p => mean(list(p, 35).map(k => AMBIT[k]));
  const COMFORT_ID = { listen: 90, presence: 70, solve: 50, alone: 25 };
  function metrics(p) {
    const T = traits(p);
    const tog = mean([ax(p, 97), ax(p, 99), ax(p, 98)]);
    const direct = { direct: 100, soft: 75, alone: 35, none: 15 }[opt(p, 107)];
    const respond = { empathy: 100, ask: 80, solution: 50, space: 35 }[opt(p, 108)];
    const wk = list(p, 57);
    return {
      emoEx: mean([ax(p, 97), ax(p, 99), direct, COMFORT_ID[opt(p, 94)]]),
      indep: mean([tog == null ? null : 100 - tog, ax(p, 100) == null ? null : 100 - ax(p, 100), val5(p, 89) == null ? null : 100 - val5(p, 89)]),
      growth: mean([val5(p, 88), val5(p, 86), ambition(p), T.O]),
      social: mean([T.E, wk.length ? (wk.includes('friends') || wk.includes('out') ? 80 : 40) : null]),
      stab: mean([val5(p, 86) == null ? null : 100 - val5(p, 86), T.ES, T.C, val5(p, 41)]),
      empath: mean([T.A, respond]),
      famOrient: mean([val5(p, 87), val5(p, 49)]), fin: mean([val5(p, 40), val5(p, 41)]), direct, T
    };
  }
  const ARCH = [
    [['emoEx', 'empath'], 'The Thoughtful Companion', '깊이 헤아리는 동반자', 'Attuned to feelings and good at making room for them.', '감정을 섬세하게 헤아리고 마음이 머물 자리를 만들어 주는 편이에요.'],
    [['growth', 'indep'], 'The Independent Explorer', '자유로운 탐험가', 'Drawn to growth and wants a relationship with room to breathe.', '성장과 새로움에 끌리고, 숨 쉴 여유가 있는 관계를 원하는 편이에요.'],
    [['stab', 'empath'], 'The Steady Anchor', '든든한 닻', 'Calm, caring and reliable when things get uncertain.', '불확실한 순간에도 차분하고 다정하게 중심을 잡아 주는 편이에요.'],
    [['growth', 'stab'], 'The Builder', '함께 짓는 사람', 'Plans ahead and builds a future step by step.', '계획을 세우고 한 걸음씩 함께 미래를 쌓아 가는 편이에요.'],
    [['social', 'emoEx'], 'The Warm Connector', '따뜻한 연결자', 'Brings people together and keeps closeness alive.', '사람을 이어 주고 가까움을 따뜻하게 이어 가는 편이에요.'],
    [['indep', 'stab'], 'The Quiet Craftsperson', '조용한 장인', 'Values calm routines and meaningful solitude.', '차분한 일상과 의미 있는 혼자만의 시간을 소중히 여기는 편이에요.'],
    [['social', 'growth'], 'The Adventurous Spark', '활기찬 모험가', 'Energetic, curious and happiest when doing things together.', '에너지가 넘치고 호기심이 많아 함께 무언가를 할 때 가장 빛나는 편이에요.']
  ];
  const AXN = { emoEx: ['정서적 교류', 'Emotional exchange'], indep: ['독립성', 'Independence'], growth: ['성장 지향성', 'Growth orientation'], social: ['사회성', 'Sociability'], stab: ['안정 지향성', 'Stability orientation'], empath: ['공감 성향', 'Empathic tendency'] };
  const AXS = {
    emoEx: ['감정과 일상을 자주 나누는 관계에서 안정감을 느껴요.', 'You feel secure in a relationship where feelings and daily life are shared often.', '마음을 나누는 빈도에 대한 기대를 미리 맞춰 보면 좋아요.', 'It may help to agree early on how often you like to connect.'],
    indep: ['각자의 시간과 공간을 존중하며 건강한 거리를 지켜요.', 'You respect personal time and space and keep a healthy distance.', '혼자만의 시간이 거리감으로 읽히지 않도록 의도를 설명해 두면 좋아요.', 'Explaining what alone time means to you can keep it from reading as distance.'],
    growth: ['새로운 목표와 배움을 꾸준히 이어 가는 힘이 있어요.', 'You keep going with new goals and learning.', '성장 속도가 다른 상대와는 서로의 리듬을 이야기해 보면 좋아요.', 'With a partner who moves at a different pace, talk about each other’s rhythm.'],
    social: ['사람들과 어울리며 에너지를 얻고 관계를 넓혀 가요.', 'You gain energy from people and widen your circle.', '쉬는 시간이 필요한 순간을 솔직히 나누면 좋아요.', 'Sharing honestly when you need to recharge can help.'],
    stab: ['꾸준함과 예측 가능한 일상에서 힘을 얻어요.', 'You draw strength from consistency and predictable routines.', '예상 밖의 변화가 올 때 서로 어떻게 대응할지 이야기해 두면 좋아요.', 'Talking through how you each handle unexpected change can help.'],
    empath: ['상대의 마음과 입장을 먼저 헤아리려고 해요.', 'You tend to consider the other person’s feelings and position first.', '내 필요도 같은 무게로 말하는 연습이 도움이 될 수 있어요.', 'Practicing saying your own needs with equal weight can help.']
  };
  function dna(p) {
    const m = metrics(p), keys = Object.keys(AXN), vals = keys.map(k => m[k]);
    const filled = vals.filter(v => v != null).length;
    const sorted = keys.filter(k => m[k] != null).sort((a, b) => m[b] - m[a]);
    let arch = ARCH.find(a => a[0].every(k => sorted.slice(0, 3).includes(k)));
    if (!arch) arch = ['', 'The Balanced Partner', '균형 잡힌 파트너', 'Flexible and many-sided, with no single dominant pattern.', '한쪽으로 치우치지 않고 상황에 맞게 균형을 잡는 편이에요.'];
    return { axes: keys.map(k => ({ k, v: m[k] == null ? null : Math.round(m[k]) })), top: sorted.slice(0, 3), low: sorted.slice(-2).reverse(), arch, traits: m.T, m, filled };
  }

  /* ---------- scorers ---------- */
  const SC = [];
  const S = (id, area, w, topic, f, o) => SC.push(Object.assign({ id, area, w, topic, f }, o || {}));
  const simAx = (a, b, k = 0.85) => a == null || b == null ? null : 100 - k * Math.abs(a - b);
  const catS = id => (A, B) => { const a = opt(A, id), b = opt(B, id); return a && b ? MAT[id](a, b) : null; };
  const axS = (id, k) => (A, B) => simAx(ax(A, id), ax(B, id), k || 0.9);
  const scS = (id, k) => (A, B) => simAx(val5(A, id), val5(B, id), k || 0.85);
  // Personality
  const T5 = (t, f) => (A, B) => { const a = traits(A)[t], b = traits(B)[t]; return a == null || b == null ? null : f(a, b); };
  S('O', 'pers', 1, ['새로운 경험에 대한 개방성', 'Openness to new experiences'], T5('O', (a, b) => 100 - 0.9 * Math.abs(a - b)));
  S('C', 'pers', 1, ['계획성과 생활 방식', 'Planning and everyday habits'], T5('C', (a, b) => 100 - 0.9 * Math.abs(a - b)));
  S('E', 'pers', 0.7, ['사교 에너지의 균형', 'Balance of social energy'], T5('E', (a, b) => 100 - 0.6 * Math.abs(a - b)));
  S('A', 'pers', 1.2, ['상대의 입장을 헤아리는 태도', 'Taking each other’s perspective'], T5('A', (a, b) => 0.5 * (a + b) / 2 + 0.5 * (100 - Math.abs(a - b))));
  S('ES', 'pers', 1.2, ['스트레스 후 감정 회복의 리듬', 'How each of you recovers emotionally from stress'], T5('ES', (a, b) => 0.5 * (a + b) / 2 + 0.5 * (100 - Math.abs(a - b))));
  // Values
  S(84, 'values', 3, ['삶에서 중요하게 여기는 가치', 'The values that matter most in life'], (A, B) => {
    const a = list(A, 84), b = list(B, 84); if (!a.length || !b.length) return null;
    let sh = 0; a.forEach((k, i) => { const j = b.indexOf(k); if (j >= 0) sh += (5 - i) * (5 - j); });
    return 50 + 50 * Math.min(1, sh / 55);
  });
  S(86, 'values', 1, ['안정과 도전 사이의 선호', 'Preference between stability and challenge'], scS(86));
  S(87, 'values', 1.2, ['커리어와 가정의 우선순위', 'Priority between career and home life'], scS(87));
  S(88, 'values', 1, ['배움과 성장의 중요도', 'Importance of learning and growth'], scS(88));
  S(89, 'values', 1, ['자유와 관계 책임의 균형', 'Balance of freedom and relationship responsibility'], scS(89));
  S(91, 'values', 1, ['경제적 풍요와 여유로운 일상', 'Financial abundance vs a relaxed life'], scS(91));
  S(92, 'values', 1, ['다른 가치관을 대하는 유연성', 'Flexibility toward different values'], (A, B) => { const a = val5(A, 92), b = val5(B, 92); return a == null || b == null ? null : 0.6 * (100 - 0.85 * Math.abs(a - b)) + 0.4 * (a + b) / 2; });
  S(90, 'values', 1, ['신앙과 종교적 가치의 비중', 'The weight of faith and religious values'], (A, B) => { if (!consent(A, 'sens') || !consent(B, 'sens')) return null; const f = p => { const o = opt(p, 90); return o && o !== 'na' ? (+o[1] - 1) * 25 : null; }; return simAx(f(A), f(B)); });
  S(35, 'values', 0.6, ['커리어 목표와 야망의 방향', 'Direction of career goals and ambition'], (A, B) => simAx(ambition(A), ambition(B), 0.8));
  // Emotional fit (directional: A's need vs B's way of providing)
  S('94', 'emo', 2, ['힘든 날 서로에게 필요한 위로 방식', 'The comfort each of you needs on a hard day'], (A, B) => { const a = opt(A, 94), b = opt(B, 108); return a && b ? CR1(a, b) : null; }, { dir: 1 });
  S('96', 'emo', 1.5, ['사랑을 주고받는 방식', 'How each of you gives and receives love'], (A, B) => { const a = opt(A, 96), b = opt(B, 95); return a && b ? CR2(a, b) : null; }, { dir: 1 });
  S('111', 'emo', 1.2, ['다툼 뒤에 필요한 것과 사과 방식', 'What you need after conflict and how you apologize'], (A, B) => { const a = opt(A, 111), b = opt(B, 110); const rows = { apology: [100, 60, 70, 40], change: [60, 100, 65, 45], empathy: [65, 55, 100, 55], alone: [45, 50, 55, 100] }; return a && b && P110[b] != null ? rows[a][P110[b]] : null; }, { dir: 1 });
  S(97, 'emo', 1, ['연락 빈도에 대한 기대', 'Expectations around how often to be in touch'], axS(97));
  S(98, 'emo', 1, ['만남 빈도에 대한 기대', 'Expectations around how often to meet'], axS(98));
  S(99, 'emo', 1.2, ['혼자만의 시간과 함께하는 시간', 'Time alone vs time together'], axS(99));
  S(100, 'emo', 0.8, ['서로의 자율성에 대한 경계', 'Boundaries around each other’s autonomy'], axS(100));
  [101, 102, 103, 104, 105].forEach(id => S(id, 'emo', id === 102 ? 1.5 : 0.8, ({ 101: ['바쁜 시기를 함께 지나는 방식', 'Getting through busy seasons together'], 102: ['관계에서 가장 중요하게 여기는 것', 'What matters most to each of you in a relationship'], 103: ['이상적인 주말의 모습', 'Your ideal weekend'], 104: ['표현 방식이 다를 때의 대처', 'Handling differences in expressing affection'], 105: ['관계가 깊어졌을 때 그리는 모습', 'The picture you hold of a deeper relationship'] })[id], catS(id)));
  // Communication
  S(106, 'comm', 2, ['다툼 직후의 행동 방식', 'What each of you does right after an argument'], catS(106));
  S(107, 'comm', 1.5, ['서운함을 표현하는 방식', 'How you each express hurt feelings'], catS(107));
  S(109, 'comm', 1, ['의견 차이에서 중요하게 여기는 것', 'What matters in a disagreement'], catS(109));
  S(112, 'comm', 1, ['약속이 반복해서 깨질 때의 대응', 'Responding when promises are repeatedly broken'], catS(112));
  S('113', 'comm', 1, ['갈등 중 힘들게 느끼는 행동', 'Behaviors that are hardest during conflict'], (A, B) => { const h = opt(A, 113), c = opt(B, 106); if (!h || !c) return null; if (c === 'avoid' && (h === 'avoid' || h === 'ignore')) return h === 'avoid' ? 25 : 40; return 90; }, { dir: 1 });
  S(114, 'comm', 0.8, ['피드백을 받아들이는 방식', 'How each of you takes feedback'], (A, B) => { const a = opt(A, 114), b = opt(B, 114); if (!a || !b) return null; const d = (a === 'defend') + (b === 'defend'); return d === 2 ? 25 : d === 1 ? 60 : 90; });
  S(115, 'comm', 1.5, ['갈등을 해결하려는 의지', 'Willingness to work through conflict'], (A, B) => { const a = val5(A, 115), b = val5(B, 115); return a == null || b == null ? null : 0.6 * (100 - 0.85 * Math.abs(a - b)) + 0.4 * (a + b) / 2; });
  // Future
  S(116, 'future', 2, ['관계에서 원하는 진지함의 정도', 'How serious a relationship each of you wants'], catS(116));
  S(117, 'future', 1.5, ['결혼 시기에 대한 생각', 'Your thoughts on timing of marriage'], (A, B) => { const a = opt(A, 117), b = opt(B, 117); if (!a || !b) return null; if (a === 'tbd' || b === 'tbd') return 70; return simAx(AXD[117][a], AXD[117][b], 1.2); });
  S(118, 'future', 2.5, ['자녀에 대한 계획', 'Plans around having children'], catS(118));
  S(119, 'future', 1, ['자녀를 갖고 싶은 시기', 'Timing of having children'], (A, B) => { const a = opt(A, 119), b = opt(B, 119); if (!a || !b || a === 'na' || b === 'na') return null; if (a === 'tbd' || b === 'tbd') return 70; return simAx(AXD[119][a], AXD[119][b], 1.1); });
  S(120, 'future', 1, ['맞벌이와 외벌이에 대한 생각', 'Dual income vs single income'], catS(120));
  S('reloc', 'future', 1.5, ['함께 살 나라와 이주 가능성', 'Where to live together and willingness to relocate'], (A, B) => {
    const a = opt(A, 121), b = opt(B, 121); if (!a || !b) return null; const base = MAT[121](a, b);
    if (base >= 70) return base; const ra = opt(A, 122), rb = opt(B, 122); if (!ra && !rb) return base; const w = k => ({ yes: 100, cond: 60, hard: 15 }[k]);
    const best = Math.max(w(ra) ?? 0, w(rb) ?? 0); return Math.round(0.5 * base + 0.5 * best);
  });
  S(123, 'future', 1, ['재정을 함께 관리하는 방식', 'How you would manage money together'], catS(123));
  S(124, 'future', 1, ['가사와 육아 분담', 'Sharing housework and childcare'], catS(124));
  // Practical (directional preference fit, weighted by the evaluator's importance)
  const inRange = (r, v, k) => !r || v == null ? null : (v >= r.min && v <= r.max ? 100 : Math.max(0, 100 - k * (v < r.min ? r.min - v : v - r.max)));
  S('age', 'prac', 1.2, ['선호하는 나이 범위', 'Preferred age range'], (A, B) => inRange(A.ans[126], age(B), 12), { dir: 1, imp: 'age' });
  S('height', 'prac', 0.8, ['선호하는 키 범위', 'Preferred height range'], (A, B) => inRange(A.ans[127], heightCm(B), 6), { dir: 1, imp: 'height' });
  S('edu', 'prac', 0.8, ['학력에 대한 선호', 'Preference around education'], (A, B) => { const r = opt(A, 129), b = opt(B, 26); if (!r || r === 'any' || !b) return null; const gap = EDU_IDX[r] - EDU_IDX[b]; return gap <= 0 ? 100 : Math.max(0, 100 - 35 * gap); }, { dir: 1, imp: 'education' });
  S('job', 'prac', 0.8, ['직업·산업군에 대한 선호', 'Preference around occupation or industry'], (A, B) => { const l = list(A, 130), b = ind(B); if (!l.length || !b) return null; return l.includes(b) ? 100 : 55; }, { dir: 1, imp: 'job' });
  S('fin', 'prac', 1, ['경제적 안정에 대한 기대와 태도', 'Expectations and attitudes about financial stability'], (A, B) => {
    const out = []; const e = val5(A, 132), m = mean([val5(B, 40), val5(B, 41)]); if (e != null && m != null) out.push(100 - 0.8 * Math.max(0, e - m));
    const r = opt(A, 131); if (r && r !== 'any' && consent(A, 'fin') && consent(B, 'fin') && opt(B, 36) && opt(B, 36) !== 'na') { const gap = INC_IDX[r] - INC_IDX[opt(B, 36)]; out.push(gap <= 0 ? 100 : Math.max(0, 100 - 30 * gap)); }
    return mean(out);
  }, { dir: 1, imp: 'financial' });
  S('finatt', 'prac', 1, ['저축과 소비에 대한 태도', 'Attitudes toward saving and spending'], (A, B) => simAx(mean([val5(A, 40), val5(A, 41)]), mean([val5(B, 40), val5(B, 41)]), 0.8), { dir: 1, imp: 'financial' });
  S('region', 'prac', 1.2, ['거주 지역과 거리', 'Region and distance'], (A, B) => {
    const m = metro(B), l = list(A, 133); if (!m || !metro(A)) return null; if (l.includes('us')) return 100; const same = metro(A) === m; const d = opt(A, 134);
    if (!same && d === 'no') return 0; if (!l.length) return same ? 100 : ({ yes: 80, cond: 55 }[d] ?? null);
    if (l.includes(m)) return 100; return { yes: 75, cond: 45, no: 0 }[d] ?? 40;
  }, { dir: 1, imp: 'region' });
  S('relig', 'prac', 1, ['종교적 가치관의 방향', 'Direction of religious values'], (A, B) => {
    if (!consent(A, 'sens') || !consent(B, 'sens')) return null; const r = opt(A, 135), o = opt(B, 62); if (!r || r === 'any' || r === 'na' || !o || o === 'na') return null; const lv = +o[1], mine = opt(A, 62) && opt(A, 62) !== 'na' ? +opt(A, 62)[1] : null;
    if (r === 'similar') return mine == null ? null : 100 - 25 * Math.abs(lv - mine); if (r === 'faith') return lv >= 4 ? 100 : lv === 3 ? 65 : 30; return lv <= 2 ? 100 : lv === 3 ? 65 : 30;
  }, { dir: 1, imp: 'religion' });
  const cultCheck = (k, B) => k === 'kofl' ? (B.ans[21] >= 4 ? 1 : B.ans[21] ? 0 : null) : k === 'enfl' ? (B.ans[22] >= 4 ? 1 : B.ans[22] ? 0 : null) : k === 'kocul' ? (B.ans[25] ? (B.ans[25] <= 3 ? 1 : 0) : null) : k === 'uscul' ? (B.ans[25] ? (B.ans[25] >= 3 ? 1 : 0) : null) : (B.ans[25] ? (B.ans[25] === 3 ? 1 : 0) : null);
  S('culture', 'prac', 1, ['언어와 문화적 친숙도', 'Language and cultural familiarity'], (A, B) => {
    const l = list(A, 136); const parts = [];
    if (l.length) { const r = l.map(k => cultCheck(k, B)).filter(x => x != null); if (r.length) parts.push(100 * mean(r)); }
    const lang = opt(A, 23) && opt(B, 23) ? MAT[23](opt(A, 23), opt(B, 23)) : null; if (lang != null) parts.push(lang);
    const c = A.ans[25] && B.ans[25] ? 100 - 0.2 * 25 * Math.abs(A.ans[25] - B.ans[25]) * 1.0 : null; if (c != null) parts.push(c);
    return mean(parts);
  }, { dir: 1, imp: 'culture' });
  S('prevm', 'prac', 0.8, ['과거 결혼 경험에 대한 생각', 'Views on a partner’s previous marriage'], (A, B) => { const a = opt(A, 137); if (!a || !opt(B, 7)) return null; if (!prevMarried(B)) return 100; return { ok: 100, depends: 75, hard: 10 }[a]; }, { dir: 1 });
  S('kids', 'prac', 0.8, ['자녀가 있는 상대에 대한 생각', 'Views on dating someone who has children'], (A, B) => { const a = opt(A, 138); if (!a || !has(B.ans[46])) return null; if (!hasChildren(B)) return 100; return { ok: 100, depends: 75, hard: 10 }[a]; }, { dir: 1 });
  const TMAP = {
    warm: B => traits(B).A, affect: B => traits(B).A, empathy: B => traits(B).A, care: B => traits(B).A, respect: B => traits(B).A, homey: B => metrics(B).famOrient, devote: B => metrics(B).famOrient,
    calm: B => traits(B).ES, extro: B => traits(B).E, intro: B => { const e = traits(B).E; return e == null ? null : 100 - e; }, smart: B => traits(B).O, frank: B => metrics(B).direct,
    flex: B => val5(B, 92), express: B => metrics(B).direct, diligent: B => traits(B).C, resp: B => traits(B).C, plan: B => traits(B).C, growth: B => val5(B, 88),
    ambit: B => ambition(B), money: B => metrics(B).fin, indep: B => metrics(B).indep
  };
  S('tags', 'prac', 1, ['상대에게 바라는 성격 특성', 'Traits you hope for in a partner'], (A, B) => { const l = list(A, 139); if (!l.length) return null; const self = list(B, '139s'); const v = l.map(k => mean([self.length ? (self.includes(k) ? 100 : 30) : null, TMAP[k] ? TMAP[k](B) : null])).filter(x => x != null); return v.length ? mean(v) : null; }, { dir: 1 });
  S('fam', 'prac', 1, ['가족과의 거리감과 교류 방식', 'Closeness and contact with family'], (A, B) => mean([scS(49)(A, B), axS(47)(A, B), axS(50)(A, B)]), { dir: 1, imp: 'family' });
  // Lifestyle
  S(52, 'life', 2, ['흡연 습관', 'Smoking habits'], catS(52));
  S(53, 'life', 1.2, ['음주 습관', 'Drinking habits'], axS(53));
  S('DRK', 'life', 1, ['상대의 음주 생활에 대한 선호', 'Preference about a partner’s drinking'], (A, B) => { const m = A.ans.DRK, k = opt(B, 53); if (!m || !k || !m[k] || m[k] === 'ok') return null; return m[k] === 'want' ? 100 : 10; }, { dir: 1 });
  S(55, 'life', 1, ['운동 습관', 'Exercise habits'], axS(55));
  S(56, 'life', 0.8, ['생활 리듬 (아침형/저녁형)', 'Daily rhythm (morning or evening)'], catS(56));
  const jac = (id, ex) => (A, B) => { const a = list(A, id).filter(x => x !== ex), b = list(B, id).filter(x => x !== ex); if (!a.length || !b.length) return null; const i = a.filter(x => b.includes(x)).length, u = new Set([...a, ...b]).size; return 40 + 60 * Math.min(1, (i / u) * 2.2); };
  S(57, 'life', 1, ['평소 주말 보내는 방식', 'How you spend weekends'], jac(57));
  S(58, 'life', 1.2, ['함께 즐길 수 있는 취미', 'Hobbies you could enjoy together'], jac(58, 'relig'));
  S(59, 'life', 0.8, ['여행 빈도', 'Travel frequency'], axS(59));
  S(60, 'life', 0.8, ['반려동물에 대한 생각', 'Views on pets'], catS(60));
  S(24, 'life', 0.4, ['한국과의 연결감', 'Connection to Korea'], axS(24, 0.7));

  /* ---------- eligibility ---------- */
  const EDUKEY = { education: 'education' };
  function checkKey(U, C, key) {
    switch (key) {
      case 'age': { const r = U.ans[126], a = age(C); if (!r) return null; return a == null ? null : a >= r.min && a <= r.max; }
      case 'height': { const r = U.ans[127], h = heightCm(C); if (!r) return true; return h == null ? null : h >= r.min && h <= r.max; }
      case 'education': { const r = opt(U, 129); if (!r || r === 'any') return true; const b = opt(C, 26); return b ? EDU_IDX[b] >= EDU_IDX[r] : null; }
      case 'job': { const l = list(U, 130); if (!l.length) return true; const b = ind(C); return b ? l.includes(b) : null; }
      case 'financial': case 'income': { const r = opt(U, 131); if (!r || r === 'any') return true; if (!consent(U, 'fin') || !consent(C, 'fin')) return null; const b = opt(C, 36); return b && b !== 'na' ? INC_IDX[b] >= INC_IDX[r] : null; }
      case 'family': { const a = U.ans[49], b = C.ans[49]; return a && b ? Math.abs(a - b) <= 1 : null; }
      case 'region': { const l = list(U, 133), m = metro(C); if (!m) return null; if (!l.length || l.includes('us')) return true; return l.includes(m) || opt(U, 134) === 'yes' || (opt(U, 134) === 'cond' && metro(U) === m); }
      case 'religion': { const r = opt(U, 135); if (!r || r === 'any' || r === 'na') return true; if (!consent(U, 'sens') || !consent(C, 'sens')) return null; const o = opt(C, 62); if (!o || o === 'na') return null; const lv = +o[1]; if (r === 'faith') return lv >= 4; if (r === 'secular') return lv <= 2; const mine = opt(U, 62); return mine && mine !== 'na' ? Math.abs(lv - +mine[1]) <= 1 : null; }
      case 'culture': { const l = list(U, 136); if (!l.length) return true; const r = l.map(k => cultCheck(k, C)); if (r.includes(null)) return null; return r.every(x => x === 1); }
      case 'marriage': { const a = opt(U, 118), b = opt(C, 118), c = opt(U, 116), d = opt(C, 116); if (!a || !b || !c || !d) return null; return !((a === 'yes' && b === 'no') || (a === 'no' && b === 'yes')) && !((c === 'marriage' && d === 'explore') || (c === 'explore' && d === 'marriage')); }
      case 'lifestyle': { const s1 = opt(U, 52), s2 = opt(C, 52), d1 = ax(U, 53), d2 = ax(C, 53); if (!s1 || !s2 || d1 == null || d2 == null) return null; return MAT[52](s1, s2) >= 60 && Math.abs(d1 - d2) <= 40; }
      default: return true;                                    // character / values / emotional / looks: weights only, never automated filters
    }
  }
  const DB_MAP = { age: 'age', height: 'height', edu: 'education', job: 'job', income: 'financial', family: 'family', region: 'region', religion: 'religion', culture: 'culture', marriage: 'marriage', lifestyle: 'lifestyle' };
  function musts(U) {
    const s = new Set(); MATRIX.forEach(([k]) => { if (imp(U, k) === 3) s.add(k); }); list(U, 140).forEach(k => DB_MAP[k] && s.add(DB_MAP[k])); return [...s];
  }
  function mutualGender(A, B) { const sa = opt(A, 5), sb = opt(B, 5), la = list(A, 6), lb = list(B, 6); return !!(sa && sb && la.includes(sb) && lb.includes(sa)); }
  function elig(U, C, ctx) {
    ctx = ctx || {};
    if (U.id === C.id) return { ok: false, why: 'self' };
    if (C.status !== 'approved' || U.status !== 'approved') return { ok: false, why: 'inactive' };
    if (!consent(C, 'match') || !consent(U, 'match')) return { ok: false, why: 'consent' };
    const a1 = age(U), a2 = age(C); if (a1 == null || a2 == null || a1 < 18 || a2 < 18) return { ok: false, why: 'adult' };
    if (opt(C, 152) === 'partner' || opt(U, 152) === 'partner') return { ok: false, why: 'paused' };
    if (!mutualGender(U, C)) return { ok: false, why: 'gender' };
    if ((ctx.blocks || []).includes(C.id) || (ctx.blockedBy || []).includes(C.id)) return { ok: false, why: 'blocked' };
    if (ctx.history && ctx.history[C.id]) return { ok: false, why: 'history' };
    const unc = [];
    for (const [X, Y] of [[U, C], [C, U]]) {
      for (const k of musts(X)) { const r = checkKey(X, Y, k); if (r === null) { unc.push({ key: k, side: X === U ? 'U' : 'C' }); continue; } if (r !== true) return { ok: false, why: 'must', key: k, unknown: false, side: X === U ? 'U' : 'C' }; }
      if (opt(X, 134) === 'no' && metro(X) && metro(Y) && metro(X) !== metro(Y)) return { ok: false, why: 'must', key: 'region', side: X === U ? 'U' : 'C' };
    }
    return { ok: true, unconfirmed: unc };
  }

  /* ---------- compatibility ---------- */
  function compat(U, C, W) {
    W = W || DEFAULT_W; const ar = {}; AREAS.forEach(a => ar[a] = { nab: 0, dab: 0, nba: 0, dba: 0, wTot: 0, wPres: 0, items: [] });
    SC.forEach(sc => {
      const t = ar[sc.area]; t.wTot += sc.w;
      if (sc.dir) {
        const ab = sc.f(U, C), ba = sc.f(C, U); const wab = sc.imp ? sc.w * IMP_W[imp(U, sc.imp)] : sc.w, wba = sc.imp ? sc.w * IMP_W[imp(C, sc.imp)] : sc.w;
        if (ab != null && wab > 0) { t.nab += wab * ab; t.dab += wab; } if (ba != null && wba > 0) { t.nba += wba * ba; t.dba += wba; }
        if ((ab != null && wab > 0) || (ba != null && wba > 0)) { t.wPres += sc.w * ((ab != null ? 1 : 0) + (ba != null ? 1 : 0)) / 2; t.items.push({ id: sc.id, topic: sc.topic, ab, ba, w: sc.w, dir: 1 }); }
      } else {
        const v = sc.f(U, C); if (v != null) { t.nab += sc.w * v; t.dab += sc.w; t.nba += sc.w * v; t.dba += sc.w; t.wPres += sc.w; t.items.push({ id: sc.id, topic: sc.topic, ab: v, ba: v, w: sc.w }); }
      }
    });
    const areas = {}; let num = 0, den = 0, covNum = 0, covDen = 0;
    const mult = { pers: (IMP_MULT[imp(U, 'character')] + IMP_MULT[imp(C, 'character')]) / 2, values: (IMP_MULT[imp(U, 'values')] + IMP_MULT[imp(C, 'values')]) / 2, emo: (IMP_MULT[imp(U, 'emotional')] + IMP_MULT[imp(C, 'emotional')]) / 2, future: (IMP_MULT[imp(U, 'marriage')] + IMP_MULT[imp(C, 'marriage')]) / 2, life: (IMP_MULT[imp(U, 'lifestyle')] + IMP_MULT[imp(C, 'lifestyle')]) / 2 };
    const simM = (ks) => { const f = X => ks.some(k => X.ans.SIM && X.ans.SIM[k] === 'similar') ? 1.15 : 1; return (f(U) + f(C)) / 2; };
    mult.pers *= simM(['character']); mult.values *= simM(['values']); mult.future *= simM(['family']); mult.life *= simM(['lifestyle', 'culture']); mult.prac = (mult.prac || 1) * simM(['financial', 'education', 'job']);
    AREAS.forEach(a => {
      const t = ar[a], cov = t.wTot ? Math.min(1, t.wPres / t.wTot) : 0; let s = null;
      if (t.dab > 0 && t.dba > 0) s = Math.sqrt((t.nab / t.dab) * (t.nba / t.dba)); else if (t.dab > 0) s = t.nab / t.dab; else if (t.dba > 0) s = t.nba / t.dba;
      const w = (W[a] || 0) * (mult[a] || 1); covNum += w * cov; covDen += w;
      areas[a] = { s: s == null ? null : Math.round(s), cov: Math.round(cov * 100), items: t.items, used: s != null && cov >= 0.25 };
      if (areas[a].used) { num += w * s; den += w; }
    });
    return { overall: den ? Math.round(num / den) : null, areas, conf: covDen ? Math.round(100 * covNum / covDen) : 0 };
  }
  function explain(U, C, r) {
    const items = []; AREAS.forEach(a => r.areas[a].items.forEach(i => items.push(Object.assign({ area: a, min: Math.min(i.ab == null ? 101 : i.ab, i.ba == null ? 101 : i.ba) }, i))));
    const shared = items.filter(i => i.min >= 85 && ['values', 'pers', 'life', 'future', 'comm'].includes(i.area) && !i.dir).sort((a, b) => b.min * b.w - a.min * a.w).slice(0, 3);
    const complements = items.filter(i => i.dir && i.min >= 80 && ['emo', 'comm'].includes(i.area)).slice(0, 2);
    const talk = items.filter(i => i.min < 70).sort((a, b) => a.min - b.min).slice(0, 3);
    const lowAreas = AREAS.filter(a => r.areas[a].used).sort((a, b) => r.areas[a].s - r.areas[b].s).slice(0, 2);
    const va = list(U, 84), vb = list(C, 84), sv = va.filter(k => vb.includes(k));
    return { shared, complements, talk, lowAreas, sharedValues: sv };
  }
  function rank(U, pool, ctx, W, min) {
    const out = []; pool.forEach(C => { const e = elig(U, C, ctx); if (!e.ok) return; const r = compat(U, C, W); if (r.overall == null || r.conf < (min == null ? 50 : min)) return; out.push({ C, e, r }); });
    return out.sort((a, b) => b.r.overall - a.r.overall);
  }
  /* required-question completeness */
  function visible(q, ans) { if (!q.cond) return true; if (Array.isArray(q.cond[0])) return q.cond.some(c => visible({ cond: c }, ans)); const [id, op, vals] = q.cond; const v = ans[id]; if (v == null || v === '' || (Array.isArray(v) && !v.length)) return false; const arr = Array.isArray(v) ? v : [v]; return op === 'in' ? arr.some(x => vals.includes(x)) : !arr.some(x => vals.includes(x)); }
  function answered(q, v) {
    if (q.type === 'matrix') return !!v && v._touched; if (q.type === 'consent') return v === true;
    if (q.type === 'yn') return [151, 153, 154].includes(q.id) ? v === 'yes' : !!v;
    if (q.type === 'rank') return Array.isArray(v) && v.length >= (q.max || 1); if (q.type === 'consents') return Array.isArray(v) && v.includes('match'); if (q.type === 'range') return !!v && v.min <= v.max;
    if (q.type === 'height') return !!(v && v.cm); if (q.type === 'cult') return typeof v === 'number';
    return has(v);
  }
  /* MBTI-style type from 20 self-made forced-choice items (informal, not the official MBTI instrument) */
  const MB_AX = ['EI', 'SN', 'TF', 'JP'];
  const MB_TYPES = { ISTJ: ['신중한 현실주의자', 'The Careful Realist'], ISFJ: ['따뜻한 수호자', 'The Warm Protector'], INFJ: ['통찰력 있는 조언자', 'The Insightful Counselor'], INTJ: ['전략적인 설계자', 'The Strategic Planner'], ISTP: ['차분한 해결사', 'The Calm Problem-Solver'], ISFP: ['온화한 예술가', 'The Gentle Artist'], INFP: ['이상을 품은 몽상가', 'The Idealistic Dreamer'], INTP: ['호기심 많은 탐구자', 'The Curious Thinker'], ESTP: ['활동적인 모험가', 'The Energetic Adventurer'], ESFP: ['분위기를 밝히는 사교가', 'The Lively Entertainer'], ENFP: ['영감을 주는 탐험가', 'The Inspiring Explorer'], ENTP: ['재치 있는 도전자', 'The Witty Challenger'], ESTJ: ['믿음직한 조직가', 'The Dependable Organizer'], ESFJ: ['다정한 조율자', 'The Caring Harmonizer'], ENFJ: ['사람을 이끄는 응원가', 'The Encouraging Leader'], ENTJ: ['추진력 있는 리더', 'The Driven Leader'] };
  function mbti(p) {
    const res = MB_AX.map(ax => { const qs = QS.filter(q => q.mb === ax), c = { [ax[0]]: 0, [ax[1]]: 0 }; let n = 0; qs.forEach(q => { const v = p.ans[q.id]; if (v === ax[0] || v === ax[1]) { c[v]++; n++; } }); return { ax, a: ax[0], b: ax[1], ca: c[ax[0]], cb: c[ax[1]], n, tot: qs.length, pick: n === 0 ? null : (c[ax[0]] >= c[ax[1]] ? ax[0] : ax[1]) }; });
    const done = res.every(r => r.n === r.tot);
    return { axes: res, done, type: done ? res.map(r => r.pick).join('') : null, name: done ? MB_TYPES[res.map(r => r.pick).join('')] : null };
  }
  g.EN = { mbti, AREAS, DEFAULT_W, AREA_NAME, AREA_SHORT, SC, age, metro, traits, metrics, dna, AXN, AXS, elig, checkKey, musts, compat, explain, rank, visible, answered, opt, list, has, imp, METRO, mean, consent, mutualGender };
})(typeof window !== 'undefined' ? window : globalThis);
