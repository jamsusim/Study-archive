/* 한자 마법 배틀 — 스테이지 몬스터 SVG, 마법사 칭호, 장원급제 뱃지 정의 */
(function () {
  'use strict';

  const WIZARD_SVG = `
  <svg viewBox="0 0 140 160" class="wizard-svg" role="img" aria-label="꼬마 마법사">
    <defs>
      <linearGradient id="wizHat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6ae0"/><stop offset="1" stop-color="#4a3391"/></linearGradient>
      <linearGradient id="wizRobe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6187df"/><stop offset="1" stop-color="#3a4f9c"/></linearGradient>
      <radialGradient id="wizOrb" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff7c9"/><stop offset="1" stop-color="#ffb52e"/></radialGradient>
    </defs>
    <circle cx="70" cy="98" r="54" fill="#ffd166" opacity=".18"/>
    <path d="M42 150 C40 114 48 96 70 96 C92 96 100 114 98 150 Z" fill="url(#wizRobe)" stroke="#2f3f86" stroke-width="3"/>
    <path d="M46 120 H94" stroke="#ffd166" stroke-width="5" stroke-linecap="round" opacity=".9"/>
    <path d="M46 112 C30 116 24 128 30 134 C36 138 46 130 52 122" fill="url(#wizRobe)" stroke="#2f3f86" stroke-width="2.5"/>
    <path d="M94 112 C110 116 116 128 110 134 C104 138 94 130 88 122" fill="url(#wizRobe)" stroke="#2f3f86" stroke-width="2.5"/>
    <circle cx="29" cy="135" r="7" fill="#ffe0bd"/>
    <circle cx="111" cy="135" r="7" fill="#ffe0bd"/>
    <path d="M112 140 L124 86" stroke="#8a5a2b" stroke-width="5.5" stroke-linecap="round"/>
    <circle cx="125" cy="83" r="17" fill="#ffd166" opacity=".28"/>
    <circle cx="125" cy="83" r="10.5" fill="url(#wizOrb)" stroke="#e09a1f" stroke-width="2.5"/>
    <circle cx="70" cy="80" r="27" fill="#ffe0bd" stroke="#e7b98d" stroke-width="1.5"/>
    <ellipse cx="59" cy="81" rx="3.6" ry="4.8" fill="#2b2724"/>
    <ellipse cx="81" cy="81" rx="3.6" ry="4.8" fill="#2b2724"/>
    <circle cx="60.4" cy="79" r="1.3" fill="#fff"/><circle cx="82.4" cy="79" r="1.3" fill="#fff"/>
    <ellipse cx="51" cy="89" rx="5" ry="3" fill="#ff9d8a" opacity=".65"/>
    <ellipse cx="89" cy="89" rx="5" ry="3" fill="#ff9d8a" opacity=".65"/>
    <path d="M64 92 Q70 97 76 92" fill="none" stroke="#7a4a38" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M70 6 C62 30 52 46 36 58 C50 62 90 62 104 58 C88 46 78 30 70 6 Z" fill="url(#wizHat)" stroke="#3a2780" stroke-width="3" stroke-linejoin="round"/>
    <rect x="37" y="51" width="66" height="11" rx="5.5" fill="#2d2170"/>
    <path d="M70 30 l3.4 7 7.6 1.1 -5.5 5.3 1.3 7.6 -6.8 -3.6 -6.8 3.6 1.3 -7.6 -5.5 -5.3 7.6 -1.1 z" fill="#ffe08a"/>
    <circle cx="70" cy="9" r="4.5" fill="#ffe08a"/>
  </svg>`;

  const GHOST_SVG = `
  <svg viewBox="0 0 160 150" class="monster-svg" role="img" aria-label="몽글 유령">
    <defs><linearGradient id="ghostG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1ff"/><stop offset="1" stop-color="#a9b8f0"/></linearGradient></defs>
    <ellipse cx="80" cy="139" rx="44" ry="8" fill="#3d3a6b" opacity=".14"/>
    <path d="M30 78 C30 40 50 18 80 18 C110 18 130 40 130 78 L130 118 C122 112 116 126 106 120 C98 114 92 128 82 122 C74 116 68 128 58 122 C50 116 42 126 30 118 Z" fill="url(#ghostG)" stroke="#7f90d8" stroke-width="4" stroke-linejoin="round"/>
    <path d="M30 78 C14 80 8 92 16 98 C22 102 30 94 32 88" fill="#c9d4ff" stroke="#7f90d8" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M130 78 C146 80 152 92 144 98 C138 102 130 94 128 88" fill="#c9d4ff" stroke="#7f90d8" stroke-width="3.5" stroke-linejoin="round"/>
    <ellipse cx="62" cy="68" rx="10" ry="12" fill="#2b2f55"/>
    <ellipse cx="98" cy="68" rx="10" ry="12" fill="#2b2f55"/>
    <circle cx="65" cy="63" r="3.6" fill="#fff"/><circle cx="101" cy="63" r="3.6" fill="#fff"/>
    <ellipse cx="47" cy="84" rx="7" ry="4.5" fill="#ff9fba" opacity=".6"/>
    <ellipse cx="113" cy="84" rx="7" ry="4.5" fill="#ff9fba" opacity=".6"/>
    <ellipse cx="80" cy="86" rx="7" ry="6" fill="#3d3a6b"/>
    <ellipse cx="80" cy="89" rx="4" ry="3" fill="#ff8fa8"/>
    <path d="M80 18 C78 9 86 4 92 8" fill="none" stroke="#7f90d8" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`;

  const DOKKAEBI_SVG = `
  <svg viewBox="0 0 160 150" class="monster-svg" role="img" aria-label="불꽃 도깨비">
    <defs>
      <linearGradient id="dokG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb056"/><stop offset="1" stop-color="#e0562b"/></linearGradient>
      <linearGradient id="flameG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff7a2f"/><stop offset="1" stop-color="#ffe066"/></linearGradient>
    </defs>
    <ellipse cx="80" cy="140" rx="46" ry="8" fill="#5a2b18" opacity=".16"/>
    <path d="M80 10 C72 22 84 26 78 40 C92 34 100 42 94 28 C106 24 98 12 90 18 C92 6 84 2 80 10 Z" fill="url(#flameG)" stroke="#e0562b" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M46 46 C34 36 32 22 40 14 C46 22 54 26 58 36 Z" fill="#ffe9c2" stroke="#c79a5a" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M114 46 C126 36 128 22 120 14 C114 22 106 26 102 36 Z" fill="#ffe9c2" stroke="#c79a5a" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M26 98 C8 100 4 114 14 118 C22 120 30 110 32 104" fill="#e0562b" stroke="#a83a1c" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M134 98 C152 100 156 114 146 118 C138 120 130 110 128 104" fill="#e0562b" stroke="#a83a1c" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M24 96 C24 58 48 40 80 40 C112 40 136 58 136 96 C136 122 112 138 80 138 C48 138 24 122 24 96 Z" fill="url(#dokG)" stroke="#a83a1c" stroke-width="4"/>
    <ellipse cx="80" cy="114" rx="30" ry="17" fill="#ffd9a0" opacity=".5"/>
    <ellipse cx="58" cy="76" rx="12" ry="13" fill="#fff"/>
    <ellipse cx="102" cy="76" rx="12" ry="13" fill="#fff"/>
    <circle cx="60" cy="78" r="6" fill="#2b1a12"/><circle cx="104" cy="78" r="6" fill="#2b1a12"/>
    <circle cx="62" cy="75" r="2" fill="#fff"/><circle cx="106" cy="75" r="2" fill="#fff"/>
    <path d="M45 61 L68 66" stroke="#7a2c12" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M115 61 L92 66" stroke="#7a2c12" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M58 97 Q80 117 102 97 Q80 104 58 97 Z" fill="#5a1d10"/>
    <path d="M66 101 l4 7 l5 -6 l5 7 l5 -7 l5 6 l4 -7" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="40" cy="92" rx="7" ry="4.5" fill="#ffcf5a" opacity=".75"/>
    <ellipse cx="120" cy="92" rx="7" ry="4.5" fill="#ffcf5a" opacity=".75"/>
  </svg>`;

  const FOX_SVG = `
  <svg viewBox="0 0 160 150" class="monster-svg" role="img" aria-label="바람 구미호">
    <defs><linearGradient id="foxG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd772"/><stop offset="1" stop-color="#eaa236"/></linearGradient></defs>
    <ellipse cx="80" cy="140" rx="44" ry="8" fill="#6b4212" opacity=".14"/>
    <path d="M124 112 C150 96 152 66 138 52 C142 74 130 84 118 86 Z" fill="#ffe6a8" stroke="#d9921f" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M120 104 C146 100 158 78 150 60 C148 80 136 92 122 94 Z" fill="#ffdf8e" stroke="#d9921f" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M114 98 C136 100 150 88 150 72 C142 86 130 92 116 90 Z" fill="#ffeec2" stroke="#d9921f" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M42 56 L34 18 L64 42 Z" fill="url(#foxG)" stroke="#b4761a" stroke-width="4" stroke-linejoin="round"/>
    <path d="M118 56 L126 18 L96 42 Z" fill="url(#foxG)" stroke="#b4761a" stroke-width="4" stroke-linejoin="round"/>
    <path d="M43 46 L39 27 L56 40 Z" fill="#ffb3a1"/>
    <path d="M117 46 L121 27 L104 40 Z" fill="#ffb3a1"/>
    <path d="M36 104 C34 76 54 60 80 60 C106 60 126 76 124 104 C122 126 104 136 80 136 C56 136 38 126 36 104 Z" fill="url(#foxG)" stroke="#b4761a" stroke-width="4"/>
    <ellipse cx="80" cy="117" rx="25" ry="14" fill="#fff4d6" opacity=".85"/>
    <path d="M52 81 Q60 72 68 81" fill="none" stroke="#5a3a10" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M92 81 Q100 72 108 81" fill="none" stroke="#5a3a10" stroke-width="4.5" stroke-linecap="round"/>
    <ellipse cx="47" cy="93" rx="7" ry="4.5" fill="#ff9a8f" opacity=".65"/>
    <ellipse cx="113" cy="93" rx="7" ry="4.5" fill="#ff9a8f" opacity=".65"/>
    <path d="M80 89 l-6 5 h12 z" fill="#5a3a10"/>
    <path d="M72 105 Q80 111 88 105" fill="none" stroke="#5a3a10" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M14 66 C26 60 32 70 22 74" fill="none" stroke="#8fd0e8" stroke-width="3" stroke-linecap="round" opacity=".85"/>
    <path d="M8 94 C20 90 26 98 16 102" fill="none" stroke="#8fd0e8" stroke-width="3" stroke-linecap="round" opacity=".75"/>
  </svg>`;

  const DRAGON_SVG = `
  <svg viewBox="0 0 160 150" class="monster-svg" role="img" aria-label="물결 해룡">
    <defs><linearGradient id="dragG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5fd0e6"/><stop offset="1" stop-color="#22789c"/></linearGradient></defs>
    <ellipse cx="82" cy="140" rx="48" ry="8" fill="#0f3f57" opacity=".16"/>
    <path d="M34 112 C30 84 48 70 74 78 C96 85 108 104 128 100 C142 97 144 112 128 122 C106 136 70 138 50 128 C40 123 35 119 34 112 Z" fill="url(#dragG)" stroke="#175a78" stroke-width="4"/>
    <path d="M52 112 C66 120 92 122 112 112" fill="none" stroke="#d5f4fa" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <path d="M44 102 C60 110 86 112 106 104" fill="none" stroke="#d5f4fa" stroke-width="3" stroke-linecap="round" opacity=".55"/>
    <path d="M44 34 C38 20 28 16 20 20 C28 26 32 34 34 42 Z" fill="#bff0f8" stroke="#175a78" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M66 31 C66 16 76 8 86 10 C78 18 76 28 76 36 Z" fill="#bff0f8" stroke="#175a78" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M84 44 C96 34 108 36 112 44 C102 46 96 52 92 58 Z" fill="#8fe3f0" stroke="#175a78" stroke-width="3" stroke-linejoin="round"/>
    <path d="M30 74 C18 58 28 36 54 32 C76 29 94 42 96 60 C97 74 84 84 64 86 C46 88 36 84 30 74 Z" fill="url(#dragG)" stroke="#175a78" stroke-width="4"/>
    <ellipse cx="62" cy="54" rx="9" ry="10" fill="#fff"/>
    <circle cx="64" cy="55" r="4.6" fill="#0f3f57"/>
    <circle cx="65.5" cy="53" r="1.6" fill="#fff"/>
    <circle cx="36" cy="60" r="2.6" fill="#0f3f57"/>
    <path d="M34 72 Q52 82 72 74" fill="none" stroke="#0f3f57" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M44 76 l4 8 l4 -6 z" fill="#fff"/>
    <path d="M32 66 C16 62 10 54 8 46" fill="none" stroke="#bff0f8" stroke-width="3" stroke-linecap="round"/>
    <path d="M40 76 C24 80 16 88 14 96" fill="none" stroke="#bff0f8" stroke-width="3" stroke-linecap="round"/>
    <circle cx="140" cy="62" r="4" fill="#8fe3f0" opacity=".8"/>
    <circle cx="148" cy="80" r="2.6" fill="#8fe3f0" opacity=".7"/>
  </svg>`;

  const DEMON_KING_SVG = `
  <svg viewBox="0 0 160 150" class="monster-svg" role="img" aria-label="한자 마왕">
    <defs><linearGradient id="kingG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a57b8"/><stop offset="1" stop-color="#3b2566"/></linearGradient></defs>
    <ellipse cx="80" cy="141" rx="48" ry="8" fill="#1a0f2e" opacity=".2"/>
    <path d="M20 136 C16 96 34 64 80 64 C126 64 144 96 140 136 Z" fill="#2a1a4a" stroke="#1b1033" stroke-width="4"/>
    <path d="M44 52 C28 44 22 28 26 14 C38 24 50 28 58 40 Z" fill="#d9c6f2" stroke="#4b2f80" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M116 52 C132 44 138 28 134 14 C122 24 110 28 102 40 Z" fill="#d9c6f2" stroke="#4b2f80" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M42 130 C42 100 58 84 80 84 C102 84 118 100 118 130 Z" fill="url(#kingG)" stroke="#2a174d" stroke-width="4"/>
    <path d="M44 100 C28 102 22 114 30 118 C36 120 44 112 48 106" fill="#3b2566" stroke="#2a174d" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M116 100 C132 102 138 114 130 118 C124 120 116 112 112 106" fill="#3b2566" stroke="#2a174d" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="80" cy="70" r="34" fill="url(#kingG)" stroke="#2a174d" stroke-width="4"/>
    <path d="M56 42 L60 22 L70 34 L80 18 L90 34 L100 22 L104 42 Z" fill="#ffd166" stroke="#b8861b" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="80" cy="30" r="3.6" fill="#e0483a"/>
    <ellipse cx="66" cy="66" rx="10" ry="8" fill="#ff5a4a"/>
    <ellipse cx="94" cy="66" rx="10" ry="8" fill="#ff5a4a"/>
    <ellipse cx="67" cy="66" rx="3.6" ry="6" fill="#3a0d18"/>
    <ellipse cx="95" cy="66" rx="3.6" ry="6" fill="#3a0d18"/>
    <path d="M52 54 L74 60" stroke="#24113d" stroke-width="5" stroke-linecap="round"/>
    <path d="M108 54 L86 60" stroke="#24113d" stroke-width="5" stroke-linecap="round"/>
    <path d="M62 86 Q80 98 98 86 Q80 92 62 86 Z" fill="#1b0b2e"/>
    <path d="M66 88 l5 9 l5 -7 z" fill="#fff"/>
    <path d="M94 88 l-5 9 l-5 -7 z" fill="#fff"/>
    <circle cx="132" cy="112" r="15" fill="#ff5a4a" opacity=".25"/>
    <circle cx="132" cy="112" r="9" fill="#ff7a4a" stroke="#b81f2e" stroke-width="2.5"/>
  </svg>`;

  const STAGES = [
    { id: 'm1', name: '몽글 유령', sub: '한자 초보 유령', hp: 150, atk: 12, accent: '#5b6fd6', accentSoft: '#e6eaff', svg: GHOST_SVG, taunt: '히히, 한자를 까먹게 해 줄게!' },
    { id: 'm2', name: '불꽃 도깨비', sub: '장난꾸러기 불 정령', hp: 180, atk: 16, accent: '#d9532b', accentSoft: '#fde4d6', svg: DOKKAEBI_SVG, taunt: '내 불꽃을 피해 봐라!' },
    { id: 'm3', name: '바람 구미호', sub: '꼬리 아홉 바람 여우', hp: 220, atk: 20, accent: '#d9921f', accentSoft: '#fbf0d2', svg: FOX_SVG, taunt: '바람처럼 슬쩍 지나갈 거야!' },
    { id: 'm4', name: '물결 해룡', sub: '깊은 바다의 용', hp: 260, atk: 24, accent: '#1f7fa4', accentSoft: '#dcf3fa', svg: DRAGON_SVG, taunt: '물결을 일으켜 한자를 삼키리라!' },
    { id: 'm5', name: '한자 마왕', sub: '어둠의 마왕', hp: 300, atk: 28, accent: '#5a3a94', accentSoft: '#ece2fb', svg: DEMON_KING_SVG, taunt: '네가 과연 나를 이길 수 있을까?' }
  ];

  const TITLES = [
    { id: 'apprentice', name: '견습 마법사', icon: '🪄', minStage: 0 },
    { id: 'student', name: '한자 수련생', icon: '📜', minStage: 1 },
    { id: 'elemental', name: '원소 마법사', icon: '🔥', minStage: 2 },
    { id: 'arch', name: '대마법사', icon: '🧙', minStage: 4 },
    { id: 'grand', name: '장원 마법사', icon: '👑', minStage: 5 }
  ];

  const BADGES = [
    { id: 'seodang', name: '서당 막내', icon: '🎒', desc: '첫 한자를 정복했어요', test: function (c) { return c.conquered >= 1; } },
    { id: 'explorer', name: '한자 탐험가', icon: '🧭', desc: '한자를 30자 정복했어요', test: function (c) { return c.conquered >= 30; } },
    { id: 'mission', name: '오늘의 모범생', icon: '🎯', desc: '오늘의 10분 미션을 완료했어요', test: function (c) { return !!c.missionDone; } },
    { id: 'brush', name: '붓글씨 수련생', icon: '✍️', desc: '따라쓰기에서 ★★★를 받았어요', test: function (c) { return c.stars3 >= 1; } },
    { id: 'flame', name: '불꽃 마법사', icon: '🔥', desc: '배틀에서 5콤보를 달성했어요', test: function (c) { return c.maxCombo >= 5; } },
    { id: 'lightning', name: '번개 마법사', icon: '⚡', desc: '스피드 퀴즈에서 100점을 넘었어요', test: function (c) { return c.speedBest >= 100; } },
    { id: 'unbeaten', name: '백전백승', icon: '🏆', desc: '한자 배틀에서 5번 승리했어요', test: function (c) { return c.wins >= 5; } },
    { id: 'collector', name: '도감 대장', icon: '🏅', desc: '한자를 100자 정복했어요', test: function (c) { return c.conquered >= 100; } },
    { id: 'grand', name: '장원급제', icon: '🏯', desc: '5개 스테이지를 모두 클리어했어요', test: function (c) { return c.clearedStages >= 5; } }
  ];

  const ELEMENT_BY_RADICAL = {
    '火': '🔥', '水': '💧', '木': '🌿', '金': '⚡', '土': '🪨', '風': '🌪️', '雨': '🌧️',
    '心': '💗', '刀': '🗡️', '馬': '🐴', '鳥': '🐦', '魚': '🐟', '龍': '🐉', '玉': '💎',
    '石': '🪨', '日': '☀️', '月': '🌙', '山': '⛰️', '艸': '🌸', '糸': '🧵', '食': '🍚', '車': '🚗'
  };
  const ELEMENT_CYCLE = ['🔥', '⚡', '💧', '🌪️', '🌿', '✨'];

  window.HANJA_BATTLE = {
    STAGES: STAGES,
    TITLES: TITLES,
    BADGES: BADGES,
    WIZARD_SVG: WIZARD_SVG,
    ELEMENT_BY_RADICAL: ELEMENT_BY_RADICAL,
    ELEMENT_CYCLE: ELEMENT_CYCLE
  };
})();
