/* 기출 유형 문항 생성기 — 훈음·독음·뜻풀이·반의/유의·부수·장단음·동음이의어 */
(function () {
  'use strict';

  const APP = window.HANJA_DATA;
  const ALL = APP.hanja;
  const BY_ID = {};
  const BY_CHAR = {};
  const BY_LEVEL = {};
  const BY_SOUND = {};
  ALL.forEach(function (h) {
    BY_ID[h.id] = h;
    BY_CHAR[h.char] = h;
    (BY_LEVEL[h.level] = BY_LEVEL[h.level] || []).push(h);
    (BY_SOUND[h.sound] = BY_SOUND[h.sound] || []).push(h);
  });
  const FOCUS = [].concat(BY_LEVEL['6급'] || [], BY_LEVEL['준5급'] || []);
  const WRITING = ALL.filter(function (h) { return h.writing; });

  const WORDS = [];
  const seenWords = {};
  ALL.forEach(function (h) {
    h.words.forEach(function (w) {
      if (!seenWords[w.hanja]) {
        seenWords[w.hanja] = true;
        WORDS.push({ hanja: w.hanja, reading: w.reading, ownerId: h.id });
      }
    });
  });

  const MEANING_QUESTIONS = [
    ['學校', '학교', '학생을 가르치고 배우는 곳'],
    ['敎室', '교실', '수업을 하는 방'],
    ['先生', '선생', '학생을 가르치는 사람'],
    ['讀書', '독서', '책을 읽는 일'],
    ['旅行', '여행', '먼 곳으로 떠나는 일'],
    ['家族', '가족', '부부와 자녀 등 한집안 사람들'],
    ['公園', '공원', '사람들이 쉬고 산책하는 꾸며 놓은 곳'],
    ['市場', '시장', '물건을 사고파는 곳'],
    ['銀行', '은행', '돈을 맡기고 찾는 곳'],
    ['電話', '전화', '멀리 있는 사람과 소리를 주고받는 기계'],
    ['音樂', '음악', '소리로 마음을 표현하는 예술'],
    ['美術', '미술', '그림·조각처럼 눈으로 보는 예술'],
    ['運動', '운동', '몸을 움직여 힘을 기르는 일'],
    ['空氣', '공기', '우리 주위를 채우고 숨 쉬게 하는 기체'],
    ['海洋', '해양', '넓고 깊은 바다'],
    ['平和', '평화', '다툼 없이 조용하고 편안한 상태'],
    ['安全', '안전', '위험이 없이 편안한 상태'],
    ['交通', '교통', '사람이나 물건이 길을 통해 오가는 일'],
    ['新聞', '신문', '새 소식을 적어 펴내는 글'],
    ['科學', '과학', '자연의 원리를 밝혀내는 학문'],
    ['地球', '지구', '우리가 사는 둥근 별'],
    ['世界', '세계', '지구 위의 모든 나라와 사람들'],
    ['文化', '문화', '한 사회가 이어 온 생활 방식과 예술'],
    ['民族', '민족', '같은 말과 역사를 이어 온 겨레'],
    ['時間', '시간', '흘러가는 동안의 길이'],
    ['約束', '약속', '서로 꼭 지키기로 한 일'],
    ['友情', '우정', '친구 사이의 다정한 마음'],
    ['展望', '전망', '앞일을 내다보며 바라는 것'],
    ['幸福', '행복', '마음이 흐뭇하고 즐거운 상태'],
    ['全力', '전력', '있는 힘을 모두 다함'],
    ['勇氣', '용기', '겁내지 않고 맞서는 씩씩한 마음'],
    ['感情', '감정', '마음에 일어나는 느낌'],
    ['變化', '변화', '다른 모습으로 바뀌는 일'],
    ['方法', '방법', '어떤 일을 해내는 길과 방식'],
    ['問題', '문제', '풀거나 해결해야 할 일'],
    ['社會', '사회', '사람들이 모여 함께 생활하는 곳'],
    ['歷史', '역사', '오늘까지 이어져 온 지난 일'],
    ['動物', '동물', '스스로 움직이며 사는 생물'],
    ['植物', '식물', '땅에 뿌리를 내리고 자라는 생물'],
    ['果實', '과실', '꽃이 진 뒤 맺히는 열매'],
    ['節約', '절약', '아껴서 쓸 것을 줄이는 일']
  ];

  const SENTENCES = [
    ['아침 일곱 시에 일어나 學校에 갈 준비를 했다.', '學校', '학교'],
    ['도서관에서 讀書를 하고 친구와 이야기를 나눴다.', '讀書', '독서'],
    ['주말에 家族과 함께 公園을 산책했다.', '公園', '공원'],
    ['먼 곳으로 旅行을 떠나기 전에 約束을 확인했다.', '旅行', '여행'],
    ['아침 공기가 차가워서 따뜻한 衣服을 입었다.', '衣服', '의복'],
    ['봄이 되면 校庭에 예쁜 花가 핀다.', '校庭', '교정'],
    ['그는 音樂을 들으며 美術 공부를 했다.', '音樂', '음악'],
    ['넓고 푸른 海洋을 바라보며 깊게 숨을 쉬었다.', '海洋', '해양'],
    ['우리는 世界 여러 나라의 文化를 배웠다.', '文化', '문화'],
    ['친구와의 友情을 잃지 않으려고 努力했다.', '友情', '우정'],
    ['매일 運動을 하면 身體가 튼튼해진다.', '運動', '운동'],
    ['어머니께 電話를 걸어 오늘 늦게 온다고 말씀드렸다.', '電話', '전화'],
    ['그 問題를 풀기 위해 여러 方法을 생각했다.', '方法', '방법'],
    ['그의 勇氣 있는 행동에 모두 感動했다.', '感動', '감동'],
    ['새로운 變化를 希望하며 계획을 세웠다.', '希望', '희망'],
    ['交通安全을 위해 信號를 잘 지켰다.', '信號', '신호'],
    ['동생은 音樂을, 나는 美術을 좋아한다.', '美術', '미술'],
    ['어제 新聞에서 科學 記事를 읽었다.', '新聞', '신문'],
    ['그 問題로 社會가 시끄러웠다.', '社會', '사회'],
    ['물과 전기를 아끼는 節約을 실천했다.', '節約', '절약'],
    ['그는 天才적인 才能을 가졌다.', '才能', '재능'],
    ['땅 위에 植物을 심고 植樹를 했다.', '植物', '식물']
  ];

  const ANTONYM_PAIRS = [
    ['大', '小'], ['多', '少'], ['上', '下'], ['左', '右'], ['前', '後'], ['內', '外'],
    ['男', '女'], ['父', '母'], ['兄', '弟'], ['東', '西'], ['南', '北'], ['春', '秋'],
    ['夏', '冬'], ['朝', '夕'], ['晝', '夜'], ['老', '少'], ['生', '死'], ['出', '入'],
    ['開', '關'], ['強', '弱'], ['遠', '近'], ['長', '短'], ['新', '舊'], ['同', '別'],
    ['陸', '海'], ['分', '合'], ['天', '地'], ['主', '客'], ['苦', '樂'], ['愛', '惡'],
    ['利', '害'], ['正', '反']
  ];
  const SYNONYM_PAIRS = [
    ['見', '觀'], ['言', '語'], ['知', '識'], ['家', '宅'], ['道', '路'], ['村', '里'],
    ['木', '樹'], ['果', '實'], ['衣', '服'], ['明', '朗'], ['急', '速'], ['舊', '古'],
    ['産', '生'], ['育', '養'], ['海', '洋'], ['敎', '訓']
  ];

  const TYPE_LABELS = {
    hunum: '① 훈·음 맞히기',
    reading: '② 한자어 독음',
    meaning: '③ 뜻풀이 한자어',
    opposite: '④ 반의자',
    synonym: '④ 유의자',
    radical: '⑤ 부수',
    longsound: '⑤ 장단음',
    homophone: '⑤ 동음이의어'
  };

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  function pickOne(arr, rng) {
    return arr[Math.floor(rng() * arr.length)];
  }
  function uniqPush(list, seen, value) {
    if (value && !seen[value]) { seen[value] = true; list.push(value); }
    return list;
  }
  function makeOptions(correct, distractorPool, rng, maxDistractors) {
    const need = maxDistractors == null ? 3 : maxDistractors;
    const used = {};
    used[correct] = true;
    const ds = [];
    const shuffled = shuffle(distractorPool, rng);
    for (let i = 0; i < shuffled.length && ds.length < need; i++) {
      const d = shuffled[i];
      if (d && !used[d]) { used[d] = true; ds.push(d); }
    }
    const entries = [{ text: correct, ok: true }].concat(ds.map(function (d) { return { text: d, ok: false }; }));
    const mixed = shuffle(entries, rng);
    return { options: mixed.map(function (x) { return x.text; }), answer: mixed.findIndex(function (x) { return x.ok; }) };
  }
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function uniqueValues(arr) {
    const seen = {}, out = [];
    arr.forEach(function (x) { uniqPush(out, seen, x); });
    return out;
  }

  function qHunum(rng, pool) {
    pool = pool || FOCUS;
    const h = pickOne(pool, rng);
    const ds = shuffle(ALL.filter(function (x) { return x.id !== h.id && x.hunum !== h.hunum; }), rng)
      .slice(0, 4).map(function (x) { return x.hunum; });
    const opt = makeOptions(h.hunum, ds, rng);
    return {
      type: 'hunum', typeLabel: TYPE_LABELS.hunum, charId: h.id, char: h.char,
      prompt: '다음 한자의 훈음으로 알맞은 것은?', displayHtml: `<span class="q-hanja big">${escapeHtml(h.char)}</span>`,
      options: opt.options, answer: opt.answer, optionClass: '',
      explain: `${h.char} = ${h.compRaw} · ${h.story}`
    };
  }

  function qReading(rng) {
    if (rng() < 0.58) {
      const s = pickOne(SENTENCES, rng);
      const ds = shuffle(uniqueValues(WORDS.map(function (w) { return w.reading; }).filter(function (r) { return r !== s[2]; })), rng).slice(0, 4);
      const opt = makeOptions(s[2], ds, rng);
      const marker = '@@TARGET@@';
      const safe = escapeHtml(s[0].replace(s[1], marker));
      const marked = safe.replace(marker, `<mark class="q-mark">${escapeHtml(s[1])}</mark>`);
      return {
        type: 'reading', typeLabel: TYPE_LABELS.reading, variant: 'sentence',
        prompt: '글 속에서 강조한 한자어의 독음으로 알맞은 것은?',
        passageHtml: marked, options: opt.options, answer: opt.answer, optionClass: '',
        explain: `‘${s[1]}’은(는) ‘${s[2]}’으로 읽어요.`
      };
    }
    const w = pickOne(WORDS, rng);
    const ds = shuffle(uniqueValues(WORDS.map(function (x) { return x.reading; }).filter(function (r) { return r !== w.reading; })), rng).slice(0, 4);
    const opt = makeOptions(w.reading, ds, rng);
    return {
      type: 'reading', typeLabel: TYPE_LABELS.reading, variant: 'word',
      prompt: '다음 한자어의 독음으로 알맞은 것은?',
      displayHtml: `<span class="q-hanja big">${escapeHtml(w.hanja)}</span>`,
      options: opt.options, answer: opt.answer, optionClass: '',
      explain: `‘${w.hanja}’은(는) ‘${w.reading}’으로 읽어요.`
    };
  }

  function qMeaning(rng) {
    const item = pickOne(MEANING_QUESTIONS, rng);
    const ds = shuffle(MEANING_QUESTIONS.filter(function (x) { return x[0] !== item[0]; }), rng).slice(0, 4)
      .map(function (x) { return x[0]; });
    const opt = makeOptions(item[0], ds, rng);
    return {
      type: 'meaning', typeLabel: TYPE_LABELS.meaning,
      prompt: `‘${item[2]}’에 알맞은 한자어는?`,
      displayHtml: `<div class="q-passage">${escapeHtml(item[2])}</div>`,
      options: opt.options, answer: opt.answer, optionClass: 'hanja',
      explain: `${item[0]}(${item[1]}) — ${item[2]}`
    };
  }

  function qRelation(rng, kind, pool) {
    // 실제 시험처럼 문제와 보기 모두 한자만 보여 주고, 훈음은 고른 뒤 해설에서만 보여 줍니다.
    const pairs = kind === 'opposite' ? ANTONYM_PAIRS : SYNONYM_PAIRS;
    const pair = pickOne(pairs, rng);
    const forward = rng() < 0.5;
    const a = BY_CHAR[forward ? pair[0] : pair[1]];
    const b = BY_CHAR[forward ? pair[1] : pair[0]];
    const correct = b.char;
    const ds = shuffle(ALL.filter(function (x) {
      return x.char !== a.char && x.char !== b.char && x.hunum !== b.hunum;
    }), rng).slice(0, 4).map(function (x) { return x.char; });
    const opt = makeOptions(correct, ds, rng);
    return {
      type: kind, typeLabel: TYPE_LABELS[kind], charId: a.id, char: a.char,
      prompt: kind === 'opposite'
        ? `‘${a.char}’의 반대 뜻을 가진 한자는?`
        : `‘${a.char}’와 뜻이 비슷한 한자는?`,
      displayHtml: `<span class="q-hanja big">${escapeHtml(a.char)}</span>`,
      options: opt.options, answer: opt.answer, optionClass: 'hanja',
      explain: kind === 'opposite'
        ? `${a.char}(${a.hunum}) ↔ ${b.char}(${b.hunum})`
        : `${a.char}(${a.hunum}) = ${b.char}(${b.hunum})`
    };
  }

  function qRadical(rng, pool) {
    pool = pool || FOCUS;
    const h = pickOne(pool, rng);
    const correct = `${h.radical} (${h.radicalKr})`;
    const ds = shuffle(uniqueValues(ALL.map(function (x) {
      return x.radical + ' (' + x.radicalKr + ')';
    }).filter(function (v) { return v !== correct; })), rng).slice(0, 4);
    const opt = makeOptions(correct, ds, rng);
    return {
      type: 'radical', typeLabel: TYPE_LABELS.radical, charId: h.id, char: h.char,
      prompt: '다음 한자의 부수로 알맞은 것은?',
      displayHtml: `<span class="q-hanja big">${escapeHtml(h.char)}</span>`,
      options: opt.options, answer: opt.answer, optionClass: 'hanja',
      explain: `${h.char}의 부수는 ${h.radical}(${h.radicalKr})이고, 모두 ${h.strokes}획이에요.`
    };
  }

  function lengthWordText(x) {
    return x.h ? `${x.w}(${x.h})` : x.w;
  }
  function qLongSound(rng, pool) {
    // 장단음은 낱말의 첫소리 길이로 판단합니다. 국어사전에서 장음(:)이 확인된 낱말만 사용해요.
    const LEN = window.HANJA_LENGTH;
    if (!LEN || !LEN.longWords || !LEN.longWords.length) {
      return qHunum(rng, pool);
    }
    const t = pickOne(LEN.longWords, rng);
    const used = {};
    used[t.w.charAt(0)] = true;
    const ds = [];
    shuffle(LEN.shortWords, rng).forEach(function (x) {
      if (ds.length < 3 && !used[x.w.charAt(0)]) {
        used[x.w.charAt(0)] = true;
        ds.push(lengthWordText(x));
      }
    });
    const correct = lengthWordText(t);
    const opt = makeOptions(correct, ds, rng);
    return {
      type: 'longsound', typeLabel: TYPE_LABELS.longsound, charId: '', char: '',
      prompt: '다음 중 첫소리를 길게 읽는 낱말은?',
      displayHtml: `<div class="q-passage">첫음절(첫소리)을 길게 읽는 낱말을 골라 보세요.</div>`,
      options: opt.options, answer: opt.answer, optionClass: 'word',
      explain: `${t.w}(${t.h}) [${t.p}] — 첫소리 ‘${t.w.charAt(0)}’를 길게 읽어요.`
    };
  }

  function qHomophone(rng, pool) {
    // 문제·보기 모두 한자만 보여 주고(훈음 제거), 정답 뒤 해설에서만 훈음을 보여 줍니다.
    pool = pool || FOCUS;
    let cands = pool.filter(function (h) { return (BY_SOUND[h.sound] || []).length > 1; });
    if (!cands.length) cands = ALL.filter(function (h) { return (BY_SOUND[h.sound] || []).length > 1; });
    const t = pickOne(cands, rng);
    const partners = BY_SOUND[t.sound].filter(function (x) { return x.id !== t.id; });
    const p = pickOne(partners, rng);
    const correct = p.char;
    const ds = shuffle(ALL.filter(function (x) {
      return x.sound !== t.sound && x.id !== t.id && x.id !== p.id && x.hunum !== p.hunum;
    }), rng).slice(0, 4).map(function (x) { return x.char; });
    const opt = makeOptions(correct, ds, rng);
    return {
      type: 'homophone', typeLabel: TYPE_LABELS.homophone, charId: t.id, char: t.char,
      prompt: `‘${t.char}’와 음(소리)이 같은 한자는?`,
      displayHtml: `<span class="q-hanja big">${escapeHtml(t.char)}</span>`,
      options: opt.options, answer: opt.answer, optionClass: 'hanja',
      explain: `${t.char}(${t.hunum})와 ${p.char}(${p.hunum})는 모두 ‘${t.sound}’로 읽어요.`
    };
  }

  function makeQuestion(type, rng, opts) {
    const pool = (opts && opts.pool) || FOCUS;
    switch (type) {
      case 'hunum': return qHunum(rng, pool);
      case 'reading': return qReading(rng);
      case 'meaning': return qMeaning(rng);
      case 'opposite': return qRelation(rng, 'opposite', pool);
      case 'synonym': return qRelation(rng, 'synonym', pool);
      case 'radical': return qRadical(rng, pool);
      case 'longsound': return qLongSound(rng, pool);
      case 'homophone': return qHomophone(rng, pool);
      default: return qHunum(rng, pool);
    }
  }

  function buildDailyPlan(dateStr) {
    const rng = mulberry32(hashStr(dateStr + '|hanja-5ii-plan-v1'));
    const review = shuffle(BY_LEVEL['6급'], rng).slice(0, 5).map(function (h) { return h.id; });
    const fresh = shuffle(BY_LEVEL['준5급'], rng).slice(0, 3).map(function (h) { return h.id; });
    const writing = shuffle(WRITING, rng).slice(0, 3).map(function (h) { return h.id; });
    const qrng = mulberry32(hashStr(dateStr + '|hanja-5ii-quiz-v1'));
    const types = ['hunum', 'hunum', 'hunum', 'reading', 'reading', 'meaning', 'opposite', 'radical', 'longsound', 'homophone'];
    const quiz = [];
    const seen = {};
    types.forEach(function (t) {
      let q = null;
      for (let tries = 0; tries < 12; tries++) {
        q = makeQuestion(t, qrng, { pool: FOCUS });
        const key = q.type + '|' + q.prompt + '|' + (q.displayHtml || q.passageHtml || '');
        if (!seen[key]) { seen[key] = true; break; }
      }
      quiz.push(q);
    });
    return { review: review, new: fresh, writing: writing, quiz: quiz };
  }

  function makeExamQuestions(size) {
    const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    const rng = mulberry32(seed);
    const base25 = [
      'hunum', 'hunum', 'hunum', 'hunum', 'hunum', 'hunum',
      'reading', 'reading', 'reading', 'reading', 'reading',
      'meaning', 'meaning', 'meaning',
      'opposite', 'opposite', 'synonym',
      'radical', 'radical', 'radical',
      'longsound', 'longsound',
      'homophone', 'homophone', 'homophone'
    ];
    let types = [];
    while (types.length < size) types = types.concat(base25);
    types = shuffle(types.slice(0, size), rng);
    const out = [];
    const seen = {};
    types.forEach(function (t) {
      let q = null;
      for (let tries = 0; tries < 16; tries++) {
        q = makeQuestion(t, rng, { pool: FOCUS });
        const key = q.type + '|' + q.prompt + '|' + (q.displayHtml || q.passageHtml || '');
        if (!seen[key]) { seen[key] = true; break; }
      }
      out.push(q);
    });
    return out;
  }

  function makePracticeFromWrong(notes) {
    return notes.slice(0, 30).map(function (n) { return n.question; }).filter(Boolean);
  }

  function buildLengthQuestion(rng, kinds) {
    // 전용 장음 퀴즈 문항: 실제 4급 시험처럼 '두 낱말 중 첫소리가 긴 것' 또는 '네 낱말 중 긴 것'
    const LEN = window.HANJA_LENGTH;
    const pool = (LEN.pairPool || []).slice();
    if (LEN.nativePairs) {
      LEN.nativePairs.forEach(function (np) {
        pool.push({ long: np.a, short: np.b, note: np.a.note + ' / ' + np.b.note, kind: '한글 낱말' });
      });
    }
    const usePair = !kinds || kinds.indexOf('pair') !== -1 ? rng() < 0.6 : false;
    if (usePair && pool.length) {
      const p = pickOne(pool, rng);
      const longFirst = rng() < 0.5;
      const seq = longFirst ? [p.long, p.short] : [p.short, p.long];
      return {
        kind: 'pair', typeLabel: '장음 고르기 · 두 낱말',
        prompt: '두 낱말 중 첫소리를 길게 읽는 것은?',
        displayHtml: '',
        options: seq.map(lengthWordText), answer: longFirst ? 0 : 1, optionClass: 'word',
        explain: `${p.long.w}(${p.long.h}) [${p.long.p}]는 첫소리를 길게, ${p.short.w}(${p.short.h}) [${p.short.p}]는 짧게 읽어요. (${p.note})`
      };
    }
    const t = pickOne(LEN.longWords, rng);
    const used = {}; used[t.w.charAt(0)] = true;
    const ds = [];
    shuffle(LEN.shortWords, rng).forEach(function (x) {
      if (ds.length < 3 && !used[x.w.charAt(0)]) { used[x.w.charAt(0)] = true; ds.push(lengthWordText(x)); }
    });
    const correct = lengthWordText(t);
    const opt = makeOptions(correct, ds, rng);
    return {
      kind: 'one', typeLabel: '장음 고르기 · 네 낱말',
      prompt: '다음 중 첫소리를 길게 읽는 낱말은?',
      displayHtml: '',
      options: opt.options, answer: opt.answer, optionClass: 'word',
      explain: `${t.w}(${t.h}) [${t.p}] — 첫소리 ‘${t.w.charAt(0)}’를 길게 읽어요.`
    };
  }

  function buildLengthQuestions(count) {
    const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    const rng = mulberry32(seed);
    const out = [];
    const seen = {};
    let guard = 0;
    while (out.length < count && guard < count * 20) {
      guard++;
      const q = buildLengthQuestion(rng);
      const key = q.prompt + '|' + q.options.slice().sort().join(',');
      if (seen[key]) continue;
      seen[key] = true;
      out.push(q);
    }
    return out;
  }

  /* ---------- 한자 마법 배틀 문항 (급수 필터: 전체 / 6급 범위 / 준5급 신출) ---------- */
  function battlePoolFor(grade) {
    if (grade === '6급') return ALL.filter(function (h) { return ['8급', '준7급', '7급', '준6급', '6급'].indexOf(h.level) !== -1; });
    if (grade === '준5급') return (BY_LEVEL['준5급'] || []).slice();
    return ALL.slice();
  }

  function qBattleHunum(rng, pool) {
    const h = pickOne(pool, rng);
    const ds = shuffle(ALL.filter(function (x) { return x.id !== h.id && x.hunum !== h.hunum; }), rng).slice(0, 4).map(function (x) { return x.hunum; });
    const opt = makeOptions(h.hunum, ds, rng);
    return {
      type: 'hunum', typeLabel: '훈음 맞히기', charId: h.id, char: h.char,
      prompt: '다음 한자의 훈음으로 알맞은 것은?',
      displayHtml: `<span class="q-hanja big">${escapeHtml(h.char)}</span>`,
      options: opt.options, answer: opt.answer, optionClass: '',
      explain: `${h.char} = ${h.compRaw} · ${h.story}`
    };
  }

  function qBattlePickHanja(rng, pool) {
    const h = pickOne(pool, rng);
    const inPool = {};
    pool.forEach(function (x) { inPool[x.id] = true; });
    const same = shuffle(pool.filter(function (x) { return x.id !== h.id && x.char !== h.char && x.hunum !== h.hunum; }), rng);
    const other = shuffle(ALL.filter(function (x) { return x.id !== h.id && x.char !== h.char && x.hunum !== h.hunum && !inPool[x.id]; }), rng);
    const ds = same.slice(0, 2).concat(other.slice(0, 2), same.slice(2), other.slice(2)).slice(0, 4).map(function (x) { return x.char; });
    const opt = makeOptions(h.char, ds, rng);
    return {
      type: 'pickhanja', typeLabel: '한자 고르기', charId: h.id, char: h.char,
      prompt: '훈음에 알맞은 한자를 고르세요.',
      displayHtml: `<span class="q-hunum-big">${escapeHtml(h.hunum)}</span>`,
      options: opt.options, answer: opt.answer, optionClass: 'hanja',
      explain: `‘${h.hunum}’은 ${h.char} 자예요. ${h.story}`
    };
  }

  function qBattleMeaning(rng) {
    const item = pickOne(MEANING_QUESTIONS, rng);
    const ds = shuffle(MEANING_QUESTIONS.filter(function (x) { return x[0] !== item[0]; }), rng).slice(0, 4).map(function (x) { return x[0]; });
    const opt = makeOptions(item[0], ds, rng);
    const ids = [];
    for (let i = 0; i < item[0].length; i++) {
      const h = BY_CHAR[item[0].charAt(i)];
      if (h && ids.indexOf(h.id) === -1) ids.push(h.id);
    }
    return {
      type: 'meaning', typeLabel: '뜻풀이 한자어', charId: ids[0] || '', answerCharId: ids[1] || '', char: item[0].charAt(0),
      prompt: `‘${item[2]}’에 알맞은 한자어는?`,
      displayHtml: `<div class="q-passage">${escapeHtml(item[2])}</div>`,
      options: opt.options, answer: opt.answer, optionClass: 'hanja',
      explain: `${item[0]}(${item[1]}) — ${item[2]}`
    };
  }

  function qBattleRelation(rng, kind, pool) {
    const pairs = kind === 'opposite' ? ANTONYM_PAIRS : SYNONYM_PAIRS;
    const inPool = {};
    pool.forEach(function (h) { inPool[h.char] = true; });
    let eligible = pairs.filter(function (p) { return inPool[p[0]] && inPool[p[1]]; });
    if (!eligible.length) eligible = pairs.filter(function (p) { return inPool[p[0]] || inPool[p[1]]; });
    if (!eligible.length) eligible = pairs;
    const pair = pickOne(eligible, rng);
    const aIn = !!inPool[pair[0]], bIn = !!inPool[pair[1]];
    let aChar, bChar;
    if (aIn && bIn) { const fwd = rng() < 0.5; aChar = fwd ? pair[0] : pair[1]; bChar = fwd ? pair[1] : pair[0]; }
    else if (aIn) { aChar = pair[0]; bChar = pair[1]; }
    else { aChar = pair[1]; bChar = pair[0]; }
    const a = BY_CHAR[aChar], b = BY_CHAR[bChar];
    const ds = shuffle(ALL.filter(function (x) { return x.char !== a.char && x.char !== b.char && x.hunum !== b.hunum; }), rng).slice(0, 4).map(function (x) { return x.char; });
    const opt = makeOptions(b.char, ds, rng);
    return {
      type: kind, typeLabel: kind === 'opposite' ? '반의자' : '유의자', charId: a.id, answerCharId: b.id, char: a.char,
      prompt: kind === 'opposite' ? `‘${a.char}’의 반대 뜻을 가진 한자는?` : `‘${a.char}’와 뜻이 비슷한 한자는?`,
      displayHtml: `<span class="q-hanja big">${escapeHtml(a.char)}</span>`,
      options: opt.options, answer: opt.answer, optionClass: 'hanja',
      explain: kind === 'opposite' ? `${a.char}(${a.hunum}) ↔ ${b.char}(${b.hunum})` : `${a.char}(${a.hunum}) = ${b.char}(${b.hunum})`
    };
  }

  function qBattleHomophone(rng, pool) {
    let cands = pool.filter(function (h) { return (BY_SOUND[h.sound] || []).length > 1; });
    if (!cands.length) cands = ALL.filter(function (h) { return (BY_SOUND[h.sound] || []).length > 1; });
    const t = pickOne(cands, rng);
    const partners = BY_SOUND[t.sound].filter(function (x) { return x.id !== t.id; });
    const p = pickOne(partners, rng);
    const ds = shuffle(ALL.filter(function (x) { return x.sound !== t.sound && x.id !== t.id && x.id !== p.id && x.hunum !== p.hunum; }), rng).slice(0, 4).map(function (x) { return x.char; });
    const opt = makeOptions(p.char, ds, rng);
    return {
      type: 'homophone', typeLabel: '동음이의어', charId: t.id, answerCharId: p.id, char: t.char,
      prompt: `‘${t.char}’와 음(소리)이 같은 한자는?`,
      displayHtml: `<span class="q-hanja big">${escapeHtml(t.char)}</span>`,
      options: opt.options, answer: opt.answer, optionClass: 'hanja',
      explain: `${t.char}(${t.hunum})와 ${p.char}(${p.hunum})는 모두 ‘${t.sound}’로 읽어요.`
    };
  }

  function qBattleRadical(rng, pool) {
    const h = pickOne(pool, rng);
    const correct = `${h.radical} (${h.radicalKr})`;
    const ds = shuffle(uniqueValues(ALL.map(function (x) { return x.radical + ' (' + x.radicalKr + ')'; }).filter(function (v) { return v !== correct; })), rng).slice(0, 4);
    const opt = makeOptions(correct, ds, rng);
    return {
      type: 'radical', typeLabel: '부수 맞히기', charId: h.id, char: h.char,
      prompt: '다음 한자의 부수로 알맞은 것은?',
      displayHtml: `<span class="q-hanja big">${escapeHtml(h.char)}</span>`,
      options: opt.options, answer: opt.answer, optionClass: 'hanja',
      explain: `${h.char}의 부수는 ${h.radical}(${h.radicalKr})이고, 모두 ${h.strokes}획이에요.`
    };
  }

  function makeBattleQuestion(rng, opts) {
    const grade = (opts && opts.grade) || '전체';
    const pool = battlePoolFor(grade);
    const bag = [];
    const weights = [['hunum', 4], ['pickhanja', 3], ['opposite', 2], ['synonym', 2], ['homophone', 2], ['radical', 1]];
    if (grade === '전체') weights.push(['meaning', 2]);
    weights.forEach(function (w) { for (let i = 0; i < w[1]; i++) bag.push(w[0]); });
    const t = pickOne(bag, rng);
    switch (t) {
      case 'hunum': return qBattleHunum(rng, pool);
      case 'pickhanja': return qBattlePickHanja(rng, pool);
      case 'meaning': return qBattleMeaning(rng);
      case 'opposite': return qBattleRelation(rng, 'opposite', pool);
      case 'synonym': return qBattleRelation(rng, 'synonym', pool);
      case 'homophone': return qBattleHomophone(rng, pool);
      case 'radical': return qBattleRadical(rng, pool);
      default: return qBattleHunum(rng, pool);
    }
  }

  window.HANJA_QUIZ = {
    TYPE_LABELS: TYPE_LABELS,
    battlePoolFor: battlePoolFor,
    makeBattleQuestion: makeBattleQuestion,
    buildLengthQuestion: buildLengthQuestion,
    buildLengthQuestions: buildLengthQuestions,
    SENTENCES: SENTENCES,
    MEANING_QUESTIONS: MEANING_QUESTIONS,
    WORDS: WORDS,
    buildDailyPlan: buildDailyPlan,
    makeExamQuestions: makeExamQuestions,
    makeQuestion: makeQuestion,
    makePracticeFromWrong: makePracticeFromWrong,
    hashStr: hashStr,
    mulberry32: mulberry32,
    shuffle: shuffle
  };
})();
