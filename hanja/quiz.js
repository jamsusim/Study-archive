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
    homophone: '⑤ 동음이의어',
    hunumWrite: '① 훈·음 쓰기',
    readingWrite: '② 한자어 독음 쓰기',
    wordWrite: '⑥ 한자어 손쓰기'
  };

  /* 한국어문회 주관식 대비 — 두 글자 한자어 모두 쓰기 배정한자 225자(8급~준6급) 안에서 만든 낱말만 모았습니다. */
  const WORD_WRITE = [
    ['學校', '학교', '학생을 가르치고 배우는 곳'], ['敎室', '교실', '수업을 하는 방'],
    ['敎育', '교육', '가르치고 기르는 일'], ['國家', '국가', '나라'],
    ['韓國', '한국', '우리나라'], ['外國', '외국', '다른 나라'],
    ['軍人', '군인', '군대에 속해 일하는 사람'], ['少女', '소녀', '어린 여자아이'],
    ['大學', '대학', '고등학교를 마치고 가는 학교'], ['大會', '대회', '많은 사람이 모여 벌이는 모임'],
    ['東海', '동해', '우리나라 동쪽 바다'], ['六月', '유월', '한 해의 여섯째 달'],
    ['木工', '목공', '나무로 물건을 만드는 일'], ['大門', '대문', '큰 문'],
    ['國民', '국민', '한 나라의 백성'], ['父母', '부모', '아버지와 어머니'],
    ['四月', '사월', '한 해의 넷째 달'], ['山水', '산수', '산과 물'],
    ['登山', '등산', '산에 오름'], ['山川', '산천', '산과 내'],
    ['三月', '삼월', '한 해의 셋째 달'], ['生日', '생일', '태어난 날'],
    ['生活', '생활', '살아가는 일'], ['學生', '학생', '학교에서 공부하는 사람'],
    ['先生', '선생', '학생을 가르치는 사람'], ['海水', '해수', '바닷물'],
    ['室內', '실내', '방 안'], ['十月', '시월', '한 해의 열째 달'],
    ['王女', '왕녀', '임금의 딸'], ['兄弟', '형제', '형과 아우'],
    ['弟子', '제자', '스승에게 배우는 사람'], ['中心', '중심', '한가운데'],
    ['中間', '중간', '사이 한가운데'], ['靑年', '청년', '젊은이'],
    ['靑天', '청천', '푸른 하늘'], ['土地', '토지', '땅'],
    ['八月', '팔월', '한 해의 여덟째 달'], ['火山', '화산', '마그마가 솟아 생긴 산'],
    ['家庭', '가정', '한집안'], ['時間', '시간', '흘러가는 때의 길이'],
    ['空間', '공간', '비어 있는 곳'], ['工場', '공장', '물건을 만드는 곳'],
    ['工夫', '공부', '배워서 익히는 일'], ['工業', '공업', '원료를 가공해 물건을 만드는 산업'],
    ['空氣', '공기', '우리를 둘러싼 기체'], ['勇氣', '용기', '겁내지 않는 씩씩한 마음'],
    ['男便', '남편', '여자의 배우자'], ['農業', '농업', '농사를 짓는 산업'],
    ['農夫', '농부', '농사짓는 사람'], ['農村', '농촌', '농사짓는 마을'],
    ['動物', '동물', '스스로 움직이며 사는 생물'], ['每日', '매일', '날마다'],
    ['姓名', '성명', '성과 이름'], ['有名', '유명', '이름이 널리 알려짐'],
    ['不便', '불편', '편하지 않음'], ['不安', '불안', '마음이 놓이지 않음'],
    ['事業', '사업', '계획을 세워 하는 일'], ['世界', '세계', '지구 위의 모든 나라'],
    ['手術', '수술', '몸을 잘라 고치는 치료'], ['時代', '시대', '한 시절'],
    ['市場', '시장', '물건을 사고파는 곳'], ['食事', '식사', '음식을 먹음'],
    ['安全', '안전', '위험이 없음'], ['午前', '오전', '낮 열두 시 전'],
    ['午後', '오후', '낮 열두 시 후'], ['左右', '좌우', '왼쪽과 오른쪽'],
    ['自然', '자연', '사람이 손대지 않은 세상'], ['場所', '장소', '자리나 곳'],
    ['現場', '현장', '일이 일어나는 곳'], ['電話', '전화', '소리를 주고받는 기계'],
    ['電氣', '전기', '빛과 열을 내는 에너지'], ['正直', '정직', '바르고 곧음'],
    ['平和', '평화', '다툼 없이 조용함'], ['平日', '평일', '일요일·공휴일이 아닌 날'],
    ['漢江', '한강', '서울을 지나는 강'], ['漢字', '한자', '중국에서 생겨난 글자'],
    ['海外', '해외', '바다 밖 다른 나라'], ['童話', '동화', '어린이를 위한 꾸며 낸 이야기'],
    ['活動', '활동', '힘써 움직임'], ['孝道', '효도', '부모를 정성껏 섬김'],
    ['歌手', '가수', '노래하는 사람'], ['入口', '입구', '들어가는 곳'],
    ['出口', '출구', '나가는 곳'], ['國旗', '국기', '나라를 상징하는 기'],
    ['來日', '내일', '오늘의 다음 날'], ['老人', '노인', '나이 든 사람'],
    ['場面', '장면', '어떤 일이 벌어지는 모습'], ['生命', '생명', '살아 있는 목숨'],
    ['問題', '문제', '풀거나 해결해야 할 일'], ['百姓', '백성', '나라의 국민'],
    ['計算', '계산', '셈을 함'], ['少年', '소년', '소년기 남자아이'],
    ['住所', '주소', '사는 곳의 위치'], ['數字', '숫자', '수를 나타내는 글자'],
    ['數學', '수학', '수와 셈을 다루는 학문'], ['植物', '식물', '땅에 뿌리를 내리고 자라는 생물'],
    ['國語', '국어', '한 나라의 말'], ['體育', '체육', '몸을 튼튼히 하는 교육'],
    ['入學', '입학', '학교에 들어감'], ['祖國', '조국', '조상 대대로 살아온 나라'],
    ['主人', '주인', '물건의 임자'], ['地球', '지구', '우리가 사는 둥근 별'],
    ['天地', '천지', '하늘과 땅'], ['草木', '초목', '풀과 나무'],
    ['秋夕', '추석', '음력 팔월 보름 한가위'], ['出發', '출발', '떠나기 시작함'],
    ['便利', '편리', '쓰기 편함'], ['便紙', '편지', '안부를 적어 보내는 글'],
    ['休日', '휴일', '쉬는 날'], ['時計', '시계', '시간을 알려 주는 기계'],
    ['公平', '공평', '어느 쪽에 치우치지 않음'], ['成功', '성공', '뜻한 일을 이룸'],
    ['科學', '과학', '자연의 이치를 밝히는 학문'], ['光明', '광명', '밝은 빛'],
    ['急所', '급소', '몹시 아프거나 중요한 곳'], ['食堂', '식당', '밥을 먹는 곳'],
    ['代表', '대표', '여럿을 대신하는 사람'], ['反對', '반대', '맞서서 다른 뜻을 나타냄'],
    ['地圖', '지도', '땅의 모습을 그린 그림'], ['讀書', '독서', '책을 읽음'],
    ['平等', '평등', '차별 없이 같음'], ['音樂', '음악', '소리로 마음을 표현하는 예술'],
    ['利用', '이용', '쓸모 있게 씀'], ['新聞', '신문', '새 소식을 적어 펴내는 글'],
    ['反省', '반성', '제 행동을 돌이켜 봄'], ['班長', '반장', '반의 우두머리'],
    ['發明', '발명', '새로운 물건을 만들어 냄'], ['放學', '방학', '학기 사이에 쉬는 기간'],
    ['社會', '사회', '사람들이 모여 함께 사는 곳'], ['會社', '회사', '이익을 내려고 만든 조직'],
    ['社長', '사장', '회사의 우두머리'], ['文書', '문서', '글로 적은 자료'],
    ['白雪', '백설', '흰 눈'], ['成長', '성장', '자라 남'],
    ['始作', '시작', '일을 하기 시작함'], ['身體', '신체', '몸'],
    ['神話', '신화', '옛날의 신 이야기'], ['火藥', '화약', '불로 터지게 하는 가루약'],
    ['運動', '운동', '몸을 움직여 힘을 기름'], ['幸運', '행운', '좋은 운수'],
    ['飮食', '음식', '먹을거리'], ['注意', '주의', '조심함'],
    ['作業', '작업', '일을 함'], ['昨年', '작년', '지난해'],
    ['天才', '천재', '아주 뛰어난 재주를 가진 사람'], ['主題', '주제', '중심이 되는 생각'],
    ['集中', '집중', '한 곳에 마음을 모음'], ['窓門', '창문', '창'],
    ['同窓', '동창', '같은 학교에서 배운 사람'], ['發表', '발표', '여러 사람 앞에 알림'],
    ['表現', '표현', '마음이나 생각을 드러냄'], ['風力', '풍력', '바람의 힘'],
    ['不幸', '불행', '행복하지 않음'], ['發現', '발견', '찾아냄'],
    ['形成', '형성', '이루어짐'], ['圖形', '도형', '그림 모양']
  ].filter(function (w) { return w && w[0] && w[1] && w[2]; }).map(function (w) {
    return { hanja: w[0], reading: w[1], mean: w[2] };
  });

  /* ---------- 주관식 채점 (훈·음 쓰기 / 한자어 독음 쓰기) ---------- */
  function normalizeKo(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/\s+/g, '')
      .replace(/[.,·\/\\~'"!?()\[\]{}<>:;_+\-]/g, '');
  }
  function stripEnding(x) {
    return String(x).replace(/(하다|할|을|를|는|음|다)$/, '');
  }
  function hangulStem(x) {
    // 끝 글자의 받침이 'ㄹ'이면 떼어 '가르칠'→'가르치'처럼 '~다' 꼴과 견주어 봅니다.
    const s = String(x || '');
    if (!s) return s;
    const code = s.charCodeAt(s.length - 1) - 0xAC00;
    if (code >= 0 && code < 11172) {
      const jong = code % 28;
      if (jong === 8) return s.slice(0, -1) + String.fromCharCode(s.charCodeAt(s.length - 1) - 8);
    }
    return s;
  }
  function displayHunum(h) {
    // ‘판[形局] 국’처럼 사전 주석이 붙은 훈음은 화면·채점 안내에 ‘판 국’처럼 깔끔하게 보여 줍니다.
    return String(h.hunum || '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
  }
  function meaningCores(meaningRaw) {
    const cores = {};
    String(meaningRaw || '').split('/').forEach(function (raw) {
      const x = raw.replace(/\[[^\]]*\]/g, '').replace(/\([^)]*\)/g, '').trim();
      const xBracket = raw.replace(/[\[\]]/g, '').trim();
      if (!x) return;
      [x, xBracket, stripEnding(x), hangulStem(stripEnding(x))].forEach(function (v) {
        const n = normalizeKo(v);
        if (n) cores[n] = true;
      });
    });
    return cores;
  }
  function hunumCandidates(h) {
    const out = [{ sounds: [h.sound], cores: meaningCores(h.meaning) }];
    (h.also || []).forEach(function (alt) {
      const m = String(alt).match(/^(.*?)\s+(\S+)$/);
      if (m) out.push({ sounds: [m[2]], cores: meaningCores(m[1]) });
    });
    return out;
  }
  function checkHunum(h, input) {
    const norm = normalizeKo(input);
    const answerText = displayHunum(h);
    if (!norm) return { ok: false, reason: 'empty', answerText: answerText, hint: '답을 입력해 주세요.' };
    const primaryCores = meaningCores(h.meaning);
    if (primaryCores[norm] || primaryCores[hangulStem(stripEnding(norm))]) {
      return { ok: false, reason: 'sound-missing', answerText: answerText, hint: '훈(뜻)은 맞아요! 음(소리)도 함께 써 보세요.' };
    }
    const cands = hunumCandidates(h);
    let meaningWrongWithSound = false;
    let soundOnly = false;
    for (let i = 0; i < cands.length; i++) {
      const c = cands[i];
      for (let j = 0; j < c.sounds.length; j++) {
        const snd = normalizeKo(c.sounds[j]);
        if (!snd) continue;
        if (norm.length > snd.length && norm.slice(-snd.length) === snd) {
          const mpart = norm.slice(0, -snd.length);
          if (c.cores[mpart] || c.cores[hangulStem(stripEnding(mpart))]) {
            return { ok: true, reason: 'ok', answerText: answerText };
          }
          meaningWrongWithSound = true;
        } else if (norm === snd) {
          soundOnly = true;
        }
      }
    }
    if (meaningWrongWithSound) {
      return { ok: false, reason: 'meaning', answerText: answerText, hint: '음(소리)은 맞았어요. 훈(뜻)을 다시 한번 확인해 보세요.' };
    }
    if (soundOnly) {
      return { ok: false, reason: 'sound-only', answerText: answerText, hint: '음(소리)만 적었어요. 훈(뜻)도 함께 써 보세요.' };
    }
    const cores = meaningCores(h.meaning);
    if (cores[norm] || cores[hangulStem(stripEnding(norm))]) {
      return { ok: false, reason: 'sound-missing', answerText: answerText, hint: '훈(뜻)은 맞아요! 음(소리)도 함께 써 보세요.' };
    }
    return { ok: false, reason: 'wrong', answerText: answerText, hint: '훈(뜻)과 음(소리)을 모두 다시 확인해 보세요.' };
  }
  function checkSubjective(q, input) {
    if (q.type === 'hunumWrite') {
      const h = BY_CHAR[q.char] || BY_ID[q.charId];
      if (!h) return { ok: false, reason: 'wrong', answerText: q.answerText || '' };
      return checkHunum(h, input);
    }
    const norm = normalizeKo(input);
    const answer = normalizeKo(q.answerText || '');
    if (!norm) return { ok: false, reason: 'empty', answerText: q.answerText || '', hint: '답을 입력해 주세요.' };
    if (norm === answer) return { ok: true, reason: 'ok', answerText: q.answerText };
    return { ok: false, reason: 'wrong', answerText: q.answerText, hint: '한 글자씩 소리 내어 읽어 보며 다시 확인해 보세요.' };
  }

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

  /* ---------- 보기 난이도 개편: 글자 수 일치 + 유사 오답 우선 + 상위 풀 랜덤 샘플 ---------- */
  const WORD_READING_MAP = {};
  WORDS.forEach(function (w) {
    if (!WORD_READING_MAP[w.reading]) WORD_READING_MAP[w.reading] = { text: w.reading, reading: w.reading, hanjas: [] };
    if (WORD_READING_MAP[w.reading].hanjas.indexOf(w.hanja) === -1) WORD_READING_MAP[w.reading].hanjas.push(w.hanja);
  });
  const READING_CANDIDATES = Object.keys(WORD_READING_MAP).map(function (k) { return WORD_READING_MAP[k]; });

  const WORD_HANJA_MAP = {};
  WORDS.forEach(function (w) {
    if (!WORD_HANJA_MAP[w.hanja]) WORD_HANJA_MAP[w.hanja] = { text: w.hanja, hanja: w.hanja, reading: w.reading };
  });
  MEANING_QUESTIONS.forEach(function (m) {
    if (!WORD_HANJA_MAP[m[0]]) WORD_HANJA_MAP[m[0]] = { text: m[0], hanja: m[0], reading: m[1] };
  });
  const HANJA_WORD_CANDIDATES = Object.keys(WORD_HANJA_MAP).map(function (k) { return WORD_HANJA_MAP[k]; });

  const HUNUM_CANDIDATES = ALL.map(function (h) {
    return { text: h.hunum, hanja: h.char, sound: h.sound, meaning: h.meaning, radical: h.radical, strokes: h.strokes, level: h.level, id: h.id };
  });
  const CHAR_CANDIDATES = ALL.map(function (h) {
    return { text: h.char, hanja: h.char, sound: h.sound, meaning: h.meaning, radical: h.radical, strokes: h.strokes, level: h.level, id: h.id };
  });
  const RADICAL_MAP = {};
  ALL.forEach(function (h) {
    const text = h.radical + ' (' + h.radicalKr + ')';
    if (!RADICAL_MAP[text]) {
      const rh = BY_CHAR[h.radical] || null;
      RADICAL_MAP[text] = { text: text, radical: h.radical, radicalKr: h.radicalKr, strokes: rh ? rh.strokes : 0, level: h.level };
    }
  });
  const RADICAL_CANDIDATES = Object.keys(RADICAL_MAP).map(function (k) { return RADICAL_MAP[k]; });

  function pureLen(s) {
    return (String(s == null ? '' : s).match(/[\uac00-\ud7a3\u4e00-\u9fff]/g) || []).length;
  }
  function lengthCounts(list) {
    const counts = {};
    list.forEach(function (item) { const k = pureLen(typeof item === 'object' ? item.text : item); counts[k] = (counts[k] || 0) + 1; });
    return counts;
  }
  const HUNUM_LEN_COUNTS = lengthCounts(HUNUM_CANDIDATES);
  const RADICAL_LEN_COUNTS = lengthCounts(RADICAL_CANDIDATES);
  function poolWithLengthSupport(pool, counts, textFn) {
    const safe = (pool || []).filter(function (h) { return (counts[pureLen(textFn(h))] || 0) >= 4; });
    return safe.length ? safe : pool;
  }

  function optionKey(s) { return String(s == null ? '' : s).replace(/\s+/g, ''); }
  function charSet(s) {
    const set = {};
    (String(s == null ? '' : s).match(/[\uac00-\ud7a3\u4e00-\u9fff]/g) || []).forEach(function (c) { set[c] = true; });
    return set;
  }
  function sharedUnique(a, b) {
    const sa = charSet(a), sb = charSet(b);
    let n = 0;
    Object.keys(sa).forEach(function (c) { if (sb[c]) n += 1; });
    return n;
  }
  function initialOf(ch) {
    const code = String(ch || '').charCodeAt(0) - 0xAC00;
    return (code >= 0 && code < 11172) ? Math.floor(code / 588) : -1;
  }
  function sameFirstInitial(a, b) {
    const aa = (String(a == null ? '' : a).match(/[\uac00-\ud7a3]/) || [])[0];
    const bb = (String(b == null ? '' : b).match(/[\uac00-\ud7a3]/) || [])[0];
    return aa && bb && initialOf(aa) === initialOf(bb) ? 1 : 0;
  }
  function scoreWordReading(item, text, correctReading, correctHanja) {
    let score = sharedUnique(text, correctReading) * 18;
    if (text.charAt(0) === correctReading.charAt(0)) score += 5;
    if (text.charAt(text.length - 1) === correctReading.charAt(correctReading.length - 1)) score += 5;
    score += sameFirstInitial(text, correctReading) * 2;
    let maxHanja = 0;
    (item.hanjas || [item.hanja || '']).forEach(function (hj) { maxHanja = Math.max(maxHanja, sharedUnique(hj, correctHanja)); });
    score += maxHanja * 20;
    return score;
  }
  function scoreHanjaWord(item, text, correctHanja, correctReading) {
    let score = sharedUnique(text, correctHanja) * 22;
    score += sharedUnique(item.reading || '', correctReading || '') * 12;
    if (text.charAt(0) === correctHanja.charAt(0)) score += 5;
    if (text.charAt(text.length - 1) === correctHanja.charAt(correctHanja.length - 1)) score += 5;
    return score;
  }
  function scoreCharItem(item, targetChar, targetH) {
    const h = targetH || BY_CHAR[targetChar] || {};
    const sound = h.sound || '';
    let score = 0;
    if (item.radical === h.radical) score += 18;
    if (item.sound === sound) score += 26;
    else score += sameFirstInitial(item.sound, sound) * 4;
    const diff = Math.abs((item.strokes || 0) - (h.strokes || 0));
    if (diff <= 2) score += 12;
    else if (diff <= 4) score += 4;
    if (item.level === h.level) score += 5;
    score += sharedUnique(item.meaning || '', h.meaning || '') * 5;
    return score;
  }
  function scoreHunumItem(item, targetH) {
    let score = 0;
    if (item.sound === targetH.sound) score += 32;
    else score += sameFirstInitial(item.sound, targetH.sound) * 6;
    score += sharedUnique(item.meaning || '', targetH.meaning || '') * 8;
    if (item.radical === targetH.radical) score += 14;
    const diff = Math.abs((item.strokes || 0) - (targetH.strokes || 0));
    if (diff <= 2) score += 12;
    else if (diff <= 4) score += 4;
    if (item.level === targetH.level) score += 5;
    return score;
  }
  function scoreRadicalItem(item, target) {
    let score = 0;
    if (item.radicalKr && target.radicalKr) {
      score += sharedUnique(item.radicalKr, target.radicalKr) * 8;
      if (item.radicalKr.charAt(0) === target.radicalKr.charAt(0)) score += 5;
    }
    const diff = Math.abs((item.strokes || 0) - (target.strokes || 0));
    if (diff <= 2) score += 14;
    else if (diff <= 4) score += 5;
    if (item.level === target.level) score += 3;
    return score;
  }
  function pickDistractors(correct, candidates, rng, opts) {
    opts = opts || {};
    const need = opts.need == null ? 3 : opts.need;
    const correctKey = optionKey(correct);
    const used = {};
    used[correctKey] = true;
    (opts.exclude || []).forEach(function (x) { const k = optionKey(x); if (k) used[k] = true; });
    const exact = [], other = [], seen = {};
    (candidates || []).forEach(function (item) {
      if (item == null) return;
      let text = (typeof item === 'object') ? item.text : item;
      if (text == null) return;
      text = String(text);
      const key = optionKey(text);
      if (!key || used[key] || seen[key]) return;
      seen[key] = true;
      const rec = { text: text, item: item };
      if (opts.length === false || pureLen(text) === pureLen(correct)) exact.push(rec);
      else other.push(rec);
    });
    function ranked(list) {
      return list.map(function (rec) {
        const sc = (opts.score ? opts.score(rec.item, rec.text) : 0) + rng() * 0.35;
        return { rec: rec, s: sc };
      }).sort(function (a, b) { return b.s - a.s; });
    }
    const chosen = [];
    function takeFrom(list, count) {
      if (count <= 0 || !list.length) return;
      const r = ranked(list);
      const poolSize = Math.max(count * 4, 12);
      const positive = r.filter(function (x) { return x.s > 0.5; });
      let mixed;
      if (positive.length >= count) {
        mixed = shuffle(positive.slice(0, Math.min(positive.length, Math.max(poolSize, count))).map(function (x) { return x.rec; }), rng);
      } else {
        const rest = r.filter(function (x) { return x.s <= 0.5; });
        const topRest = rest.slice(0, Math.min(rest.length, Math.max(poolSize, count))).map(function (x) { return x.rec; });
        mixed = positive.map(function (x) { return x.rec; }).concat(shuffle(topRest, rng));
      }
      for (let i = 0; i < mixed.length && chosen.length < need && count > 0; i++) {
        const key = optionKey(mixed[i].text);
        if (used[key]) continue;
        used[key] = true;
        chosen.push(mixed[i].text);
        count -= 1;
      }
    }
    if (exact.length >= need) {
      takeFrom(exact, need);
    } else {
      takeFrom(exact, exact.length);
      if (chosen.length < need) takeFrom(other, need - chosen.length);
    }
    return chosen;
  }
  function pickOptions(correct, candidates, rng, opts) {
    return makeOptions(correct, pickDistractors(correct, candidates, rng, opts), rng);
  }

  function qHunum(rng, pool) {
    pool = pool || FOCUS;
    pool = poolWithLengthSupport(pool, HUNUM_LEN_COUNTS, function (h) { return h.hunum; });
    const h = pickOne(pool, rng);
    const opt = pickOptions(h.hunum, HUNUM_CANDIDATES, rng, {
      score: function (item) { return scoreHunumItem(item, h); },
      exclude: [h.hunum]
    });
    return {
      type: 'hunum', typeLabel: TYPE_LABELS.hunum, charId: h.id, char: h.char,
      prompt: '다음 한자의 훈음으로 알맞은 것은?', displayHtml: `<span class="q-hanja big">${escapeHtml(h.char)}</span>`,
      options: opt.options, answer: opt.answer, optionClass: '',
      explain: `${h.char} = ${h.compRaw} · ${h.story}`
    };
  }

  function qReading(rng, opts) {
    opts = opts || {};
    const useSentence = !opts.forceWord && opts.variant !== 'word' && (opts.variant === 'sentence' || rng() < 0.58);
    if (useSentence) {
      const s = pickOne(SENTENCES, rng);
      const opt = pickOptions(s[2], READING_CANDIDATES, rng, {
        score: function (item, text) { return scoreWordReading(item, text, s[2], s[1]); }
      });
      const marker = '@@TARGET@@';
      const safe = escapeHtml(s[0].replace(s[1], marker));
      const marked = safe.replace(marker, `<mark class="q-mark">${escapeHtml(s[1])}</mark>`);
      return {
        type: 'reading', typeLabel: TYPE_LABELS.reading, variant: 'sentence',
        wordHanja: s[1], wordReading: s[2],
        prompt: '글 속에서 강조한 한자어의 독음으로 알맞은 것은?',
        passageHtml: marked, options: opt.options, answer: opt.answer, optionClass: '',
        explain: `‘${s[1]}’은(는) ‘${s[2]}’으로 읽어요.`
      };
    }
    const w = opts.forceWord || pickOne(WORDS, rng);
    const opt = pickOptions(w.reading, READING_CANDIDATES, rng, {
      score: function (item, text) { return scoreWordReading(item, text, w.reading, w.hanja); }
    });
    return {
      type: 'reading', typeLabel: TYPE_LABELS.reading, variant: 'word',
      wordHanja: w.hanja, wordReading: w.reading,
      prompt: '다음 한자어의 독음으로 알맞은 것은?',
      displayHtml: `<span class="q-hanja big">${escapeHtml(w.hanja)}</span>`,
      options: opt.options, answer: opt.answer, optionClass: '',
      explain: `‘${w.hanja}’은(는) ‘${w.reading}’으로 읽어요.`
    };
  }

  function qMeaning(rng, forcedHanja) {
    let item = null;
    if (forcedHanja) item = MEANING_QUESTIONS.filter(function (x) { return x[0] === forcedHanja; })[0] || null;
    if (!item) item = pickOne(MEANING_QUESTIONS, rng);
    const opt = pickOptions(item[0], HANJA_WORD_CANDIDATES, rng, {
      score: function (it, text) { return scoreHanjaWord(it, text, item[0], item[1]); }
    });
    return {
      type: 'meaning', typeLabel: TYPE_LABELS.meaning,
      wordHanja: item[0], wordReading: item[1],
      prompt: `‘${item[2]}’에 알맞은 한자어는?`,
      displayHtml: `<div class="q-passage">${escapeHtml(item[2])}</div>`,
      options: opt.options, answer: opt.answer, optionClass: 'hanja',
      explain: `${item[0]}(${item[1]}) — ${item[2]}`
    };
  }

  function qRelation(rng, kind, pool, forcedChar) {
    // 실제 시험처럼 문제와 보기 모두 한자만 보여 주고, 훈음은 고른 뒤 해설에서만 보여 줍니다.
    const pairs = kind === 'opposite' ? ANTONYM_PAIRS : SYNONYM_PAIRS;
    let pair = null;
    if (forcedChar) {
      const matching = pairs.filter(function (p) { return p[0] === forcedChar || p[1] === forcedChar; });
      if (matching.length) pair = pickOne(matching, rng);
    }
    if (!pair) pair = pickOne(pairs, rng);
    let aChar, bChar;
    if (forcedChar && (pair[0] === forcedChar || pair[1] === forcedChar)) {
      aChar = forcedChar;
      bChar = pair[0] === forcedChar ? pair[1] : pair[0];
    } else {
      const forward = rng() < 0.5;
      aChar = forward ? pair[0] : pair[1];
      bChar = forward ? pair[1] : pair[0];
    }
    const a = BY_CHAR[aChar], b = BY_CHAR[bChar];
    const forbidden = [a.char, b.char];
    pairs.forEach(function (p) {
      if (p[0] === a.char) forbidden.push(p[1]);
      if (p[1] === a.char) forbidden.push(p[0]);
    });
    const opt = pickOptions(b.char, CHAR_CANDIDATES, rng, {
      score: function (item) { return scoreCharItem(item, b.char, b); },
      exclude: forbidden
    });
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
    pool = poolWithLengthSupport(pool, RADICAL_LEN_COUNTS, function (h) { return h.radical + ' (' + h.radicalKr + ')'; });
    const h = pickOne(pool, rng);
    const correct = `${h.radical} (${h.radicalKr})`;
    const rh = BY_CHAR[h.radical] || null;
    const target = { radicalKr: h.radicalKr, strokes: rh ? rh.strokes : 0, level: h.level };
    const opt = pickOptions(correct, RADICAL_CANDIDATES, rng, {
      score: function (item) { return scoreRadicalItem(item, target); },
      exclude: [correct]
    });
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
  function qLongSound(rng, pool, forcedWord) {
    // 장단음은 낱말의 첫소리 길이로 판단합니다. 국어사전에서 장음(:)이 확인된 낱말만 사용해요.
    const LEN = window.HANJA_LENGTH;
    if (!LEN || !LEN.longWords || !LEN.longWords.length) {
      return qHunum(rng, pool);
    }
    let t = null;
    if (forcedWord) {
      t = LEN.longWords.filter(function (x) { return x.w === forcedWord || x.h === forcedWord; })[0] || null;
    }
    if (!t) t = pickOne(LEN.longWords, rng);
    const correct = lengthWordText(t);
    const cands = LEN.shortWords.map(function (x) {
      return { text: lengthWordText(x), word: x.w, hanja: x.h };
    });
    const opt = pickOptions(correct, cands, rng, {
      score: function (item, text) {
        return sharedUnique(text, correct) * 10 + sharedUnique(item.hanja || '', t.h || '') * 8;
      },
      exclude: [correct]
    });
    return {
      type: 'longsound', typeLabel: TYPE_LABELS.longsound, charId: '', char: '',
      wordReading: t.w, wordHanja: t.h,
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
    const forbidden = [t.char, p.char];
    ALL.forEach(function (x) { if (x.sound === t.sound) forbidden.push(x.char); });
    const opt = pickOptions(p.char, CHAR_CANDIDATES, rng, {
      score: function (item) {
        return scoreCharItem(item, p.char, p) * 0.65 + scoreCharItem(item, t.char, t) * 0.35
          + sameFirstInitial(item.sound, p.sound) * 5;
      },
      exclude: forbidden
    });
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

  /* ---------- 주관식 문항 생성 ---------- */
  function qHunumWrite(rng, pool) {
    pool = pool || FOCUS;
    const h = pickOne(pool, rng);
    const also = h.also && h.also.length ? ` 다른 훈음: ${h.also.join(' · ')}` : '';
    const answerText = displayHunum(h);
    return {
      type: 'hunumWrite', typeLabel: TYPE_LABELS.hunumWrite, subjective: 'text', inputMode: 'hunum',
      charId: h.id, char: h.char,
      prompt: '한자를 보고 훈(뜻)과 음(소리)을 직접 써 보세요.',
      displayHtml: `<span class="q-hanja big">${escapeHtml(h.char)}</span>`,
      placeholder: '예: 학교 교',
      hint: '띄어 쓰든 붙여 쓰든 괜찮아요. 대표 훈음 기준으로 채점해요.',
      answerText: answerText,
      explain: `${h.char} = ${h.compRaw} · 대표 훈음은 ‘${answerText}’이에요.${also ? ' ' + also : ''} ${h.story}`
    };
  }

  function euroRo(word) {
    // ‘학교’로 / ‘동물’로 / ‘재료’로 — 받침이 없거나 ㄹ 받침이면 ‘로’, 그 밖의 받침이면 ‘으로’
    const s = String(word || '');
    if (!s) return '으로';
    const code = s.charCodeAt(s.length - 1) - 0xAC00;
    if (code < 0 || code >= 11172) return '으로';
    const jong = code % 28;
    return (jong === 0 || jong === 8) ? '로' : '으로';
  }
  function qReadingWrite(rng, forcedWord) {
    const w = forcedWord || pickOne(WORDS, rng);
    return {
      type: 'readingWrite', typeLabel: TYPE_LABELS.readingWrite, subjective: 'text', inputMode: 'reading',
      prompt: '다음 한자어를 한글로 어떻게 읽는지 직접 써 보세요.',
      displayHtml: `<span class="q-hanja big word">${escapeHtml(w.hanja)}</span>`,
      placeholder: '예: 학교',
      hint: '띄어쓰기 없이 독음만 쓰면 돼요.',
      answerText: w.reading, wordHanja: w.hanja, wordReading: w.reading,
      explain: `‘${w.hanja}’은(는) ‘${w.reading}’${euroRo(w.reading)} 읽어요.`
    };
  }

  function qWordWrite(rng, forcedWord) {
    const w = forcedWord || pickOne(WORD_WRITE, rng);
    const a = BY_CHAR[w.hanja.charAt(0)], b = BY_CHAR[w.hanja.charAt(1)];
    return {
      type: 'wordWrite', typeLabel: TYPE_LABELS.wordWrite, subjective: 'write',
      prompt: '뜻과 독음을 보고, 두 글자 한자어를 십자(+) 격자에 직접 써 보세요.',
      displayHtml: `<div class="q-wordwrite"><div class="q-ww-board" aria-hidden="true"><span class="q-ww-cell">?</span><span class="q-ww-cell">?</span></div><div class="q-ww-mean">${escapeHtml(w.mean)}</div><div class="q-ww-reading">독음 <b>${escapeHtml(w.reading)}</b> · 두 글자</div></div>`,
      hanja: w.hanja, reading: w.reading, mean: w.mean, chars: [w.hanja.charAt(0), w.hanja.charAt(1)],
      answerText: `${w.hanja} (${w.reading})`,
      explain: `${w.hanja}(${w.reading}) = ${a.char}(${a.hunum}) + ${b.char}(${b.hunum}) — ${w.mean}`,
      hint: '첫 글자는 왼쪽 칸, 둘째 글자는 오른쪽 칸에 써요.'
    };
  }

  function makeSubjective(type, rng) {
    switch (type) {
      case 'hunumWrite': return qHunumWrite(rng, FOCUS);
      case 'readingWrite': return qReadingWrite(rng);
      case 'wordWrite': return qWordWrite(rng);
      default: return qHunumWrite(rng, FOCUS);
    }
  }

  const BASE25_TYPES = [
    'hunum', 'hunum', 'hunum', 'hunum', 'hunum', 'hunum',
    'reading', 'reading', 'reading', 'reading', 'reading',
    'meaning', 'meaning', 'meaning',
    'opposite', 'opposite', 'synonym',
    'radical', 'radical', 'radical',
    'longsound', 'longsound',
    'homophone', 'homophone', 'homophone'
  ];

  function subjPlanFor(size) {
    // 실제 시험처럼 주관식 비중을 절반 이상으로 둡니다. (25문항 12개 · 50문항 24개 · 100문항 55개)
    if (size >= 100) return { hunumWrite: 24, readingWrite: 19, wordWrite: 12 };
    if (size >= 50) return { hunumWrite: 10, readingWrite: 8, wordWrite: 6 };
    return { hunumWrite: 5, readingWrite: 4, wordWrite: 3 };
  }

  function buildExamPlan(size, mode, rng) {
    if (mode !== 'mixed') {
      let types = [];
      while (types.length < size) types = types.concat(BASE25_TYPES);
      return shuffle(types.slice(0, size), rng).map(function (t) { return { type: t, sub: false }; });
    }
    const subj = subjPlanFor(size);
    let subCount = 0;
    Object.keys(subj).forEach(function (k) { subCount += subj[k]; });
    if (subCount > size) {
      const cut = size - subCount; // 방어용(기본 규모에서는 일어나지 않음)
      return buildExamPlan(size, 'objective', rng);
    }
    const objCount = size - subCount;
    let objs = [];
    while (objs.length < objCount) objs = objs.concat(BASE25_TYPES);
    objs = objs.slice(0, objCount);
    const list = objs.map(function (t) { return { type: t, sub: false }; });
    Object.keys(subj).forEach(function (t) {
      for (let i = 0; i < subj[t]; i++) list.push({ type: t, sub: true });
    });
    return shuffle(list, rng);
  }

  function examPlanSummary(size, mode) {
    if (mode !== 'mixed') return { size: size, objective: size, subjective: 0, detail: {} };
    const subj = subjPlanFor(size);
    let subCount = 0;
    Object.keys(subj).forEach(function (k) { subCount += subj[k]; });
    return { size: size, objective: size - subCount, subjective: subCount, detail: subj };
  }

  function makeExamQuestions(size, opts) {
    const mode = (opts && opts.mode) || 'objective';
    const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    const rng = mulberry32(seed);
    const plan = buildExamPlan(size, mode, rng);
    const out = [];
    const seen = {};
    plan.forEach(function (p) {
      let q = null;
      for (let tries = 0; tries < 60; tries++) {
        const cand = p.sub ? makeSubjective(p.type, rng) : makeQuestion(p.type, rng, { pool: FOCUS });
        const key = cand.type + '|' + (cand.charId || cand.hanja || cand.wordHanja || '') + '|' + cand.prompt + '|' + (cand.displayHtml || cand.passageHtml || '');
        if (!seen[key]) { seen[key] = true; q = cand; break; }
      }
      if (q) out.push(q);
    });
    // 중복으로 빠진 자리는 객관식으로 채워 문항 수를 맞춥니다.
    let guard = 0;
    while (out.length < size && guard < size * 4) {
      guard++;
      const cand = qHunum(rng, FOCUS);
      const key = cand.type + '|' + cand.charId + '|' + cand.prompt + '|' + (cand.displayHtml || '');
      if (seen[key]) continue;
      seen[key] = true;
      out.push(cand);
    }
    return out.slice(0, size);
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
    const correct = lengthWordText(t);
    const cands = LEN.shortWords.map(function (x) {
      return { text: lengthWordText(x), word: x.w, hanja: x.h };
    });
    const opt = pickOptions(correct, cands, rng, {
      score: function (item, text) {
        return sharedUnique(text, correct) * 10 + sharedUnique(item.hanja || '', t.h || '') * 8;
      },
      exclude: [correct]
    });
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
    pool = poolWithLengthSupport(pool, HUNUM_LEN_COUNTS, function (h) { return h.hunum; });
    const h = pickOne(pool, rng);
    const opt = pickOptions(h.hunum, HUNUM_CANDIDATES, rng, {
      score: function (item) { return scoreHunumItem(item, h) + (item.level === h.level ? 5 : 0); },
      exclude: [h.hunum]
    });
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
    const opt = pickOptions(h.char, CHAR_CANDIDATES, rng, {
      score: function (item) {
        return scoreCharItem(item, h.char, h) + (inPool[item.id] ? 10 : 0);
      },
      exclude: [h.char]
    });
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
    const opt = pickOptions(item[0], HANJA_WORD_CANDIDATES, rng, {
      score: function (it, text) { return scoreHanjaWord(it, text, item[0], item[1]); }
    });
    const ids = [];
    for (let i = 0; i < item[0].length; i++) {
      const h = BY_CHAR[item[0].charAt(i)];
      if (h && ids.indexOf(h.id) === -1) ids.push(h.id);
    }
    return {
      type: 'meaning', typeLabel: '뜻풀이 한자어', charId: ids[0] || '', answerCharId: ids[1] || '', char: item[0].charAt(0),
      wordHanja: item[0], wordReading: item[1],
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
    const forbidden = [a.char, b.char];
    pairs.forEach(function (p) {
      if (p[0] === a.char) forbidden.push(p[1]);
      if (p[1] === a.char) forbidden.push(p[0]);
    });
    const opt = pickOptions(b.char, CHAR_CANDIDATES, rng, {
      score: function (item) { return scoreCharItem(item, b.char, b); },
      exclude: forbidden
    });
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
    const forbidden = [t.char, p.char];
    ALL.forEach(function (x) { if (x.sound === t.sound) forbidden.push(x.char); });
    const opt = pickOptions(p.char, CHAR_CANDIDATES, rng, {
      score: function (item) {
        return scoreCharItem(item, p.char, p) * 0.65 + scoreCharItem(item, t.char, t) * 0.35
          + sameFirstInitial(item.sound, p.sound) * 5;
      },
      exclude: forbidden
    });
    return {
      type: 'homophone', typeLabel: '동음이의어', charId: t.id, answerCharId: p.id, char: t.char,
      prompt: `‘${t.char}’와 음(소리)이 같은 한자는?`,
      displayHtml: `<span class="q-hanja big">${escapeHtml(t.char)}</span>`,
      options: opt.options, answer: opt.answer, optionClass: 'hanja',
      explain: `${t.char}(${t.hunum})와 ${p.char}(${p.hunum})는 모두 ‘${t.sound}’로 읽어요.`
    };
  }

  function qBattleRadical(rng, pool) {
    pool = poolWithLengthSupport(pool, RADICAL_LEN_COUNTS, function (h) { return h.radical + ' (' + h.radicalKr + ')'; });
    const h = pickOne(pool, rng);
    const correct = `${h.radical} (${h.radicalKr})`;
    const rh = BY_CHAR[h.radical] || null;
    const target = { radicalKr: h.radicalKr, strokes: rh ? rh.strokes : 0, level: h.level };
    const opt = pickOptions(correct, RADICAL_CANDIDATES, rng, {
      score: function (item) { return scoreRadicalItem(item, target); },
      exclude: [correct]
    });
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

  /* ---------- 오답 복습 큐(Spaced / Mistake Review Queue) ---------- */
  function questionQueueId(q) {
    if (!q) return '';
    if (q.type === 'reading') return q.wordHanja || q.char || '';
    if (q.type === 'meaning') return q.wordHanja || q.char || '';
    if (q.type === 'longsound') return q.wordReading || q.wordHanja || '';
    if (q.type === 'readingWrite') return q.wordHanja || '';
    if (q.type === 'wordWrite') return q.hanja || '';
    if (q.charId) return q.charId;
    if (q.wordHanja) return q.wordHanja;
    if (q.hanja) return q.hanja;
    if (q.char) return q.char;
    return '';
  }
  function questionQueueKey(q) {
    const id = questionQueueId(q);
    if (!id) return '';
    return 'quiz:' + (q.type || 'q') + ':' + id;
  }
  function queueMetaForQuestion(q) {
    const key = questionQueueKey(q);
    if (!key) return null;
    const id = questionQueueId(q);
    const h = q.charId ? BY_ID[q.charId] : (q.char ? BY_CHAR[q.char] : null);
    let char = q.char || (h ? h.char : '');
    if (!char && (q.type === 'reading' || q.type === 'meaning' || q.type === 'readingWrite' || q.type === 'wordWrite')) {
      char = q.wordHanja || q.hanja || '';
    }
    const hunum = h ? h.hunum : (q.answerText || q.wordReading || '');
    return { id: id, type: 'quiz', mode: q.type, char: char, hunum: hunum, key: key };
  }
  function makeQuestionFromQueueEntry(entry, rng) {
    if (!entry || entry.type !== 'quiz') return null;
    const mode = entry.mode;
    const id = entry.id;
    const h = BY_ID[id] || BY_CHAR[id] || BY_CHAR[entry.char] || null;
    switch (mode) {
      case 'hunum': return h ? qHunum(rng, [h]) : null;
      case 'radical': return h ? qRadical(rng, [h]) : null;
      case 'opposite':
      case 'synonym': {
        const aChar = h ? h.char : entry.char;
        return aChar ? qRelation(rng, mode, FOCUS, aChar) : null;
      }
      case 'homophone': return h ? qHomophone(rng, [h]) : null;
      case 'reading': {
        let w = WORDS.filter(function (x) { return x.hanja === id || x.hanja === entry.char; })[0];
        if (!w) w = WORDS.filter(function (x) { return x.reading === id || x.reading === entry.hunum; })[0];
        return w ? qReading(rng, { forceWord: w, variant: 'word' }) : null;
      }
      case 'meaning': {
        const item = MEANING_QUESTIONS.filter(function (x) { return x[0] === id || x[0] === entry.char; })[0];
        return qMeaning(rng, item ? item[0] : id);
      }
      case 'longsound': return qLongSound(rng, FOCUS, id || entry.char);
      case 'hunumWrite': return h ? qHunumWrite(rng, [h]) : null;
      case 'readingWrite': {
        const w = WORDS.filter(function (x) { return x.hanja === id || x.reading === id; })[0];
        return w ? qReadingWrite(rng, w) : null;
      }
      case 'wordWrite': {
        const w = WORD_WRITE.filter(function (x) { return x.hanja === id || x.reading === id; })[0];
        return w ? qWordWrite(rng, w) : null;
      }
      default: return null;
    }
  }
  function makeQuestionsFromQueue(entries, opts) {
    opts = opts || {};
    const rng = opts.rng || Math.random;
    const max = opts.max || 25;
    const includeSubjective = opts.includeSubjective !== false;
    const out = [], seen = {};
    (entries || []).forEach(function (e) {
      if (!e || out.length >= max) return;
      if (!includeSubjective && (e.mode === 'hunumWrite' || e.mode === 'readingWrite' || e.mode === 'wordWrite')) return;
      const q = makeQuestionFromQueueEntry(e, rng);
      if (!q) return;
      const k = questionQueueKey(q);
      if (!k || seen[k]) return;
      seen[k] = true;
      out.push(q);
    });
    return out;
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
    examPlanSummary: examPlanSummary,
    makeQuestion: makeQuestion,
    makeSubjective: makeSubjective,
    checkSubjective: checkSubjective,
    checkHunum: checkHunum,
    normalizeKo: normalizeKo,
    WORD_WRITE: WORD_WRITE,
    makePracticeFromWrong: makePracticeFromWrong,
    questionQueueKey: questionQueueKey,
    queueMetaForQuestion: queueMetaForQuestion,
    makeQuestionsFromQueue: makeQuestionsFromQueue,
    hashStr: hashStr,
    mulberry32: mulberry32,
    shuffle: shuffle,
    _internals: {
      pureLen: pureLen,
      pickDistractors: pickDistractors,
      pickOptions: pickOptions,
      qReading: qReading,
      qMeaning: qMeaning,
      qHunum: qHunum,
      makeQuestionFromQueueEntry: makeQuestionFromQueueEntry
    }
  };
})();
