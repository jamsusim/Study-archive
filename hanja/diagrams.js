/* 한자 연상 도해 SVG — 부수와 글자 모양을 그림으로 연결합니다. */
(function () {
  'use strict';

  const SCENES = {
    water: `
      <path d="M8 72 Q22 55 36 72 T64 72 T92 72 T120 72" fill="none" stroke="#3E7FA6" stroke-width="7" stroke-linecap="round"/>
      <path d="M16 91 Q30 75 44 91 T72 91 T100 91 T128 91" fill="none" stroke="#86BBD4" stroke-width="6" stroke-linecap="round"/>
      <path d="M60 22 C46 40 40 49 40 59 A20 20 0 0 0 80 59 C80 49 74 40 60 22Z" fill="#6CB1D1"/>
      <circle cx="53" cy="57" r="4" fill="#E8F5FB"/>
    `,
    tree: `
      <rect x="52" y="58" width="16" height="51" rx="7" fill="#9A6B42"/>
      <path d="M52 80 L32 64 M68 82 L88 64" stroke="#9A6B42" stroke-width="7" stroke-linecap="round"/>
      <circle cx="45" cy="42" r="22" fill="#6FAE7B"/>
      <circle cx="73" cy="36" r="24" fill="#4E8E67"/>
      <circle cx="61" cy="54" r="21" fill="#88C28F"/>
      <circle cx="52" cy="44" r="4" fill="#D9F0D8"/>
    `,
    person: `
      <circle cx="60" cy="27" r="16" fill="#E8B88E"/>
      <path d="M60 43 C43 43 37 57 38 77 L43 108 H77 L82 77 C83 57 77 43 60 43Z" fill="#4D7FA6"/>
      <path d="M40 61 L20 79 M80 61 L100 79" stroke="#E8B88E" stroke-width="8" stroke-linecap="round"/>
      <path d="M49 58 Q60 67 71 58" fill="none" stroke="#C9865A" stroke-width="3" stroke-linecap="round"/>
    `,
    heart: `
      <path d="M60 101 C26 77 16 55 24 36 C33 16 56 21 60 38 C64 21 87 16 96 36 C104 55 94 77 60 101Z" fill="#D9634C"/>
      <path d="M41 40 Q48 31 57 36" fill="none" stroke="#F8BDB2" stroke-width="5" stroke-linecap="round"/>
      <path d="M90 36 l4 -8 M97 44 l9 -2" stroke="#E6A04B" stroke-width="4" stroke-linecap="round"/>
    `,
    speech: `
      <path d="M14 24 H100 A10 10 0 0 1 110 34 V78 A10 10 0 0 1 100 88 H57 L34 108 L39 88 H14 A10 10 0 0 1 4 78 V34 A10 10 0 0 1 14 24Z" fill="#FFF6DF" stroke="#C89B47" stroke-width="3"/>
      <circle cx="34" cy="56" r="7" fill="#C89B47"/>
      <circle cx="60" cy="56" r="7" fill="#C89B47"/>
      <circle cx="86" cy="56" r="7" fill="#C89B47"/>
    `,
    sun: `
      <circle cx="60" cy="60" r="29" fill="#EAB949"/>
      <circle cx="60" cy="60" r="20" fill="#F8D776"/>
      <g stroke="#EAB949" stroke-width="6" stroke-linecap="round">
        <path d="M60 12 V3"/><path d="M60 108 V117"/><path d="M12 60 H3"/><path d="M108 60 H117"/>
        <path d="M26 26 L19 19"/><path d="M94 26 L101 19"/><path d="M26 94 L19 101"/><path d="M94 94 L101 101"/>
      </g>
      <path d="M50 60 Q55 54 60 60 Q65 66 70 60" fill="none" stroke="#9A6B14" stroke-width="3" stroke-linecap="round"/>
    `,
    moon: `
      <path d="M76 20 C47 25 32 56 46 82 C56 100 81 105 100 91 C65 89 50 63 62 40 C67 30 72 24 76 20Z" fill="#F0CC6B"/>
      <path d="M94 27 l4 9 10 1 -8 7 2 10 -8 -5 -9 5 2 -10 -7 -7 10 -1z" fill="#D7A63C"/>
      <circle cx="34" cy="30" r="3" fill="#D7A63C"/><circle cx="102" cy="70" r="2.5" fill="#D7A63C"/>
    `,
    fire: `
      <path d="M60 109 C31 106 27 82 39 64 C48 51 51 39 49 22 C70 35 79 52 74 67 C83 59 86 49 85 41 C105 65 97 104 60 109Z" fill="#DF5B38"/>
      <path d="M60 104 C45 100 43 84 52 72 C57 65 60 56 59 48 C71 61 74 73 69 82 C75 78 78 72 78 66 C86 82 78 101 60 104Z" fill="#F3A33F"/>
      <path d="M60 100 C53 94 54 84 60 76 C66 86 68 94 60 100Z" fill="#FBE08B"/>
    `,
    hand: `
      <rect x="33" y="54" width="55" height="47" rx="17" fill="#E9B98E"/>
      <rect x="27" y="48" width="14" height="42" rx="7" fill="#F1C6A0" transform="rotate(-18 34 69)"/>
      <rect x="43" y="35" width="14" height="45" rx="7" fill="#F1C6A0"/>
      <rect x="59" y="30" width="14" height="50" rx="7" fill="#E9B98E"/>
      <rect x="75" y="38" width="13" height="44" rx="6.5" fill="#E9B98E" transform="rotate(12 82 60)"/>
      <rect x="88" y="58" width="16" height="12" rx="6" fill="#E9B98E" transform="rotate(26 96 64)"/>
      <path d="M42 80 Q61 88 80 78" fill="none" stroke="#C88C61" stroke-width="3" stroke-linecap="round"/>
    `,
    mouth: `
      <path d="M21 59 Q60 37 99 59 Q88 96 60 96 Q32 96 21 59Z" fill="#D9725F"/>
      <path d="M26 61 Q60 50 94 61 Q60 72 26 61Z" fill="#FFF7EC"/>
      <path d="M32 78 Q60 90 88 78" fill="none" stroke="#A7483A" stroke-width="3" stroke-linecap="round"/>
    `,
    mountain: `
      <path d="M2 102 L37 43 L55 70 L72 31 L119 102Z" fill="#5B9274"/>
      <path d="M72 31 L85 54 L77 50 L70 58 L63 49 L56 55Z" fill="#F5F0DF"/>
      <circle cx="25" cy="24" r="11" fill="#EAB949"/>
      <path d="M2 102 Q38 94 59 102 T119 102 V120 H2Z" fill="#86B394"/>
    `,
    coin: `
      <circle cx="60" cy="60" r="44" fill="#E3B24F" stroke="#B6832C" stroke-width="4"/>
      <circle cx="60" cy="60" r="34" fill="none" stroke="#F5D88E" stroke-width="3"/>
      <rect x="47" y="47" width="26" height="26" rx="3" fill="#FFF7DF" stroke="#B6832C" stroke-width="4"/>
      <path d="M28 35 Q36 26 47 24" fill="none" stroke="#F9E6AF" stroke-width="5" stroke-linecap="round"/>
    `,
    thread: `
      <rect x="36" y="27" width="48" height="48" rx="10" fill="#D98A66"/>
      <rect x="28" y="18" width="64" height="13" rx="6.5" fill="#A85C41"/>
      <rect x="28" y="70" width="64" height="13" rx="6.5" fill="#A85C41"/>
      <path d="M84 45 Q104 55 94 74 Q84 94 108 99" fill="none" stroke="#C54832" stroke-width="5" stroke-linecap="round"/>
      <path d="M36 45 H84 M36 56 H84 M36 67 H84" stroke="#F6C6AA" stroke-width="2.5" opacity=".7"/>
    `,
    sprout: `
      <path d="M60 108 Q58 80 62 53" fill="none" stroke="#5C9165" stroke-width="7" stroke-linecap="round"/>
      <path d="M62 68 C38 68 26 54 24 37 C45 35 61 46 62 68Z" fill="#7CB77D"/>
      <path d="M62 56 C82 55 96 43 99 25 C78 24 64 36 62 56Z" fill="#5F9F69"/>
      <path d="M30 103 Q60 108 92 103" fill="none" stroke="#B88B58" stroke-width="5" stroke-linecap="round"/>
    `,
    house: `
      <path d="M8 58 L60 16 L112 58Z" fill="#B85B43"/>
      <rect x="22" y="56" width="76" height="52" rx="4" fill="#FFF1D4" stroke="#B99D71" stroke-width="3"/>
      <rect x="49" y="75" width="23" height="33" rx="3" fill="#8A5B3A"/>
      <rect x="30" y="68" width="14" height="15" rx="2" fill="#A7CEE0"/>
      <rect x="77" y="68" width="14" height="15" rx="2" fill="#A7CEE0"/>
      <path d="M21 62 H99" stroke="#B85B43" stroke-width="4"/>
    `,
    gate: `
      <rect x="18" y="15" width="84" height="90" rx="5" fill="#8B6441"/>
      <rect x="28" y="28" width="30" height="68" rx="3" fill="#C89B67"/>
      <rect x="62" y="28" width="30" height="68" rx="3" fill="#D6AA78"/>
      <circle cx="52" cy="62" r="3.5" fill="#5D4129"/><circle cx="68" cy="62" r="3.5" fill="#5D4129"/>
      <path d="M54 28 V96 M66 28 V96" stroke="#805532" stroke-width="2"/>
      <path d="M8 15 H112" stroke="#5D4129" stroke-width="7" stroke-linecap="round"/>
    `,
    cart: `
      <rect x="12" y="42" width="78" height="39" rx="9" fill="#5D86A8"/>
      <path d="M88 51 H106 L114 70 V82 H88Z" fill="#86A9C4"/>
      <rect x="34" y="26" width="42" height="20" rx="5" fill="#42698B"/>
      <circle cx="36" cy="90" r="15" fill="#3D3530"/><circle cx="36" cy="90" r="7" fill="#E8D9B9"/>
      <circle cx="90" cy="90" r="15" fill="#3D3530"/><circle cx="90" cy="90" r="7" fill="#E8D9B9"/>
      <path d="M100 30 H118" stroke="#3D3530" stroke-width="4" stroke-linecap="round"/>
    `,
    foot: `
      <path d="M45 31 C57 22 73 28 73 43 C72 56 64 62 65 76 C66 91 76 97 70 106 C63 114 44 111 37 99 C27 83 28 66 35 51 C39 43 40 36 45 31Z" fill="#E4B58C"/>
      <circle cx="45" cy="78" r="5" fill="#C89267"/><circle cx="51" cy="66" r="4.5" fill="#C89267"/><circle cx="54" cy="54" r="4" fill="#C89267"/><circle cx="56" cy="43" r="3.5" fill="#C89267"/><circle cx="56" cy="33" r="3" fill="#C89267"/>
      <path d="M22 106 Q48 116 82 106" fill="none" stroke="#86B394" stroke-width="4" stroke-linecap="round"/>
    `,
    eye: `
      <path d="M7 62 Q60 18 113 62 Q60 105 7 62Z" fill="#FFF9ED" stroke="#7B6C5A" stroke-width="4"/>
      <circle cx="60" cy="62" r="21" fill="#5F8F87"/>
      <circle cx="60" cy="62" r="10" fill="#2F332F"/>
      <circle cx="53" cy="54" r="5" fill="#FFFDF4"/>
      <path d="M14 56 Q30 42 47 39" fill="none" stroke="#C9B89B" stroke-width="3" stroke-linecap="round"/>
    `,
    ear: `
      <path d="M44 101 C26 92 29 74 37 59 C45 43 48 20 71 19 C95 18 102 43 94 61 C87 76 77 75 75 88 C74 102 61 109 44 101Z" fill="#EAB88F"/>
      <path d="M57 39 C72 35 79 49 74 61 C70 70 60 70 59 83" fill="none" stroke="#B87E58" stroke-width="4" stroke-linecap="round"/>
      <path d="M50 64 C56 56 64 58 65 67" fill="none" stroke="#B87E58" stroke-width="4" stroke-linecap="round"/>
      <path d="M23 44 Q15 57 23 72" fill="none" stroke="#D8A460" stroke-width="4" stroke-linecap="round"/>
    `,
    girl: `
      <circle cx="60" cy="35" r="19" fill="#F0C39E"/>
      <path d="M40 34 C39 15 52 8 64 10 C82 9 85 25 80 40 C74 27 62 27 54 30 C49 32 45 39 40 34Z" fill="#5D4032"/>
      <path d="M40 44 Q28 47 30 68 Q36 58 42 56Z" fill="#5D4032"/>
      <path d="M60 54 L38 106 H82Z" fill="#D97C6A"/>
      <path d="M44 66 L34 88 M76 66 L86 88" stroke="#F0C39E" stroke-width="7" stroke-linecap="round"/>
      <circle cx="53" cy="36" r="2.2" fill="#403127"/><circle cx="67" cy="36" r="2.2" fill="#403127"/>
      <path d="M55 44 Q60 48 65 44" fill="none" stroke="#B97058" stroke-width="2.5" stroke-linecap="round"/>
    `,
    blade: `
      <path d="M97 12 L78 51 L54 58 L44 82 L39 77 L49 53 L26 58 L84 19Z" fill="#A9BCC9" stroke="#60798A" stroke-width="3" stroke-linejoin="round"/>
      <path d="M26 58 L44 82 L34 91 L16 69Z" fill="#B87D49"/>
      <path d="M24 78 l12 12" stroke="#EDCDAB" stroke-width="3" stroke-linecap="round"/>
      <path d="M60 40 L75 26" stroke="#E8F2F7" stroke-width="3" stroke-linecap="round"/>
    `,
    arm: `
      <path d="M19 100 C13 79 23 57 43 48 C50 45 55 35 57 22 C60 7 82 11 83 27 C84 43 74 52 67 62 C65 76 62 94 58 108Z" fill="#E7B58D"/>
      <path d="M55 54 Q66 44 76 54" fill="none" stroke="#C48C63" stroke-width="4" stroke-linecap="round"/>
      <path d="M26 94 Q44 86 60 94" fill="none" stroke="#D9A078" stroke-width="3" stroke-linecap="round"/>
      <circle cx="69" cy="31" r="5" fill="#F4D5B8"/>
    `,
    rain: `
      <path d="M25 67 A21 21 0 0 1 31 28 C39 13 61 10 73 23 C94 20 105 40 95 58 A16 16 0 0 1 84 67Z" fill="#9BB4C4"/>
      <path d="M27 78 L20 95 M48 78 L41 103 M70 78 L63 100 M90 78 L84 95" stroke="#4D8CB2" stroke-width="5" stroke-linecap="round"/>
      <path d="M34 42 A15 15 0 0 1 47 27" fill="none" stroke="#DCEAF2" stroke-width="4" stroke-linecap="round"/>
    `,
    bowl: `
      <path d="M16 57 H104 C100 86 84 103 60 103 C36 103 20 86 16 57Z" fill="#D9875B"/>
      <path d="M24 68 Q60 82 96 68" fill="none" stroke="#F0BE99" stroke-width="4" stroke-linecap="round"/>
      <path d="M31 55 C35 34 48 27 60 27 C72 27 85 34 89 55Z" fill="#FFF8E9" stroke="#D6C4A4" stroke-width="2"/>
      <path d="M46 23 Q40 15 48 10 M64 22 Q59 14 67 8" fill="none" stroke="#B9AA93" stroke-width="3" stroke-linecap="round"/>
      <rect x="49" y="103" width="22" height="8" rx="4" fill="#B56743"/>
    `,
    shell: `
      <path d="M60 103 C36 96 17 73 22 47 C26 25 45 17 60 32 C75 17 94 25 98 47 C103 73 84 96 60 103Z" fill="#E3B6A0" stroke="#B57F68" stroke-width="3"/>
      <path d="M60 38 V101 M42 43 L54 101 M26 58 L50 101 M78 43 L66 101 M94 58 L70 101" stroke="#C48E77" stroke-width="3" stroke-linecap="round"/>
      <path d="M42 36 Q55 26 60 32 Q65 26 78 36" fill="none" stroke="#F5D9CC" stroke-width="3" stroke-linecap="round"/>
    `,
    head: `
      <ellipse cx="60" cy="56" rx="32" ry="38" fill="#EFC198"/>
      <path d="M28 51 C26 24 43 12 60 12 C80 12 95 27 92 52 C82 39 72 35 60 35 C47 35 36 41 28 51Z" fill="#4E3B31"/>
      <circle cx="47" cy="58" r="3" fill="#3B2D25"/><circle cx="73" cy="58" r="3" fill="#3B2D25"/>
      <path d="M50 75 Q60 82 70 75" fill="none" stroke="#B7735A" stroke-width="3" stroke-linecap="round"/>
      <path d="M81 88 Q86 104 75 110" fill="none" stroke="#D9A46F" stroke-width="4" stroke-linecap="round"/>
    `,
    sheep: `
      <circle cx="42" cy="48" r="21" fill="#F6F1E4"/>
      <circle cx="63" cy="37" r="22" fill="#FFFDF6"/>
      <circle cx="82" cy="52" r="19" fill="#EFE8D8"/>
      <circle cx="57" cy="63" r="20" fill="#F9F5EA"/>
      <ellipse cx="76" cy="52" rx="14" ry="17" fill="#8C8176"/>
      <circle cx="71" cy="49" r="2.5" fill="#FFF"/><circle cx="82" cy="49" r="2.5" fill="#FFF"/>
      <path d="M42 77 V104 M58 78 V104 M78 78 V104 M91 76 V101" stroke="#6A6158" stroke-width="5" stroke-linecap="round"/>
    `,
    dog: `
      <path d="M31 44 L18 20 Q35 18 43 34Z" fill="#9A704F"/>
      <path d="M89 44 L102 20 Q85 18 77 34Z" fill="#9A704F"/>
      <circle cx="60" cy="61" r="35" fill="#D8A774"/>
      <ellipse cx="60" cy="77" rx="18" ry="14" fill="#F7E7D2"/>
      <circle cx="47" cy="55" r="4" fill="#3D2E24"/><circle cx="73" cy="55" r="4" fill="#3D2E24"/>
      <ellipse cx="60" cy="70" rx="6" ry="4.5" fill="#3D2E24"/>
      <path d="M60 75 Q55 84 48 80 M60 75 Q65 84 72 80" fill="none" stroke="#6D4A34" stroke-width="3" stroke-linecap="round"/>
    `,
    fish: `
      <path d="M16 60 C28 34 64 28 86 54 L107 35 L102 60 L108 86 L86 67 C64 92 28 86 16 60Z" fill="#6FAFC7"/>
      <path d="M48 42 Q65 60 48 79" fill="none" stroke="#CBE7F1" stroke-width="4" stroke-linecap="round"/>
      <circle cx="35" cy="55" r="5" fill="#FFFDF2"/><circle cx="35" cy="55" r="2.5" fill="#2D3338"/>
      <path d="M61 42 Q68 33 78 37" fill="none" stroke="#3F7F9B" stroke-width="4" stroke-linecap="round"/>
      <circle cx="64" cy="70" r="3" fill="#BFE2ED"/><circle cx="76" cy="76" r="2" fill="#BFE2ED"/>
    `,
    rock: `
      <path d="M13 95 L27 48 L48 27 L82 33 L105 66 L99 96Z" fill="#9C9C93"/>
      <path d="M27 48 L54 61 L48 27 M54 61 L83 49 L82 33 M54 61 L62 96" fill="none" stroke="#777A74" stroke-width="3" stroke-linecap="round"/>
      <path d="M34 84 Q52 78 67 88" fill="none" stroke="#C7C7BD" stroke-width="4" stroke-linecap="round"/>
      <path d="M10 101 H110" stroke="#88B394" stroke-width="4" stroke-linecap="round"/>
    `,
    field: `
      <rect x="11" y="29" width="98" height="69" rx="10" fill="#D9BE89" stroke="#A98752" stroke-width="3"/>
      <path d="M11 52 H109 M11 75 H109 M38 29 V98 M60 29 V98 M82 29 V98" stroke="#A98752" stroke-width="2.5" opacity=".65"/>
      <path d="M23 42 H29 M47 42 H53 M69 42 H75 M91 42 H97 M23 86 H29 M47 86 H53 M69 86 H75 M91 86 H97" stroke="#6FA36E" stroke-width="5" stroke-linecap="round"/>
    `,
    grain: `
      <path d="M58 108 Q58 62 64 16" fill="none" stroke="#A77C43" stroke-width="5" stroke-linecap="round"/>
      <g fill="#E4B94F">
        <ellipse cx="47" cy="42" rx="8" ry="13" transform="rotate(-32 47 42)"/>
        <ellipse cx="73" cy="38" rx="8" ry="13" transform="rotate(32 73 38)"/>
        <ellipse cx="44" cy="63" rx="8" ry="13" transform="rotate(-32 44 63)"/>
        <ellipse cx="74" cy="59" rx="8" ry="13" transform="rotate(32 74 59)"/>
        <ellipse cx="47" cy="84" rx="8" ry="13" transform="rotate(-32 47 84)"/>
        <ellipse cx="73" cy="80" rx="8" ry="13" transform="rotate(32 73 80)"/>
      </g>
      <path d="M63 22 L56 10 M64 22 L73 12" stroke="#E4B94F" stroke-width="4" stroke-linecap="round"/>
    `,
    rice: `
      <path d="M23 57 Q29 26 60 25 Q91 26 97 57Z" fill="#FFF8E9" stroke="#D8C5A5" stroke-width="2"/>
      <path d="M13 56 H107 V65 H13Z" fill="#B46946"/>
      <path d="M19 65 H101 C97 89 83 104 60 104 C37 104 23 89 19 65Z" fill="#7B9A88"/>
      <path d="M34 78 Q60 90 86 78" fill="none" stroke="#BBD2C6" stroke-width="4" stroke-linecap="round"/>
    `,
    book: `
      <path d="M12 26 Q34 18 60 31 Q86 18 108 26 V97 Q86 89 60 102 Q34 89 12 97Z" fill="#FFF6E2" stroke="#A78558" stroke-width="3"/>
      <path d="M60 31 V102" stroke="#A78558" stroke-width="3"/>
      <path d="M22 42 Q37 37 50 43 M22 55 Q37 50 50 56 M22 68 Q37 63 50 69 M70 43 Q83 37 98 42 M70 56 Q83 50 98 55 M70 69 Q83 63 98 68" fill="none" stroke="#C7B497" stroke-width="3" stroke-linecap="round"/>
    `,
    spark: `
      <circle cx="60" cy="60" r="20" fill="#D9A441"/>
      <path d="M60 13 V29 M60 91 V107 M13 60 H29 M91 60 H107 M27 27 L38 38 M82 82 L93 93 M93 27 L82 38 M38 82 L27 93" stroke="#D9A441" stroke-width="6" stroke-linecap="round"/>
      <circle cx="60" cy="60" r="8" fill="#FFF3CB"/>
    `
  };

  function sceneKey(h) {
    const r = h.radical;
    if (['水', '氵', '巛', '冫', '雨'].includes(r)) return r === '雨' ? 'rain' : 'water';
    if (r === '木' || r === '竹') return 'tree';
    if (['艸', '艹'].includes(r)) return 'sprout';
    if (r === '禾') return 'grain';
    if (['言', '訁'].includes(r)) return 'speech';
    if (['心', '忄'].includes(r)) return 'heart';
    if (['口', '欠'].includes(r)) return 'mouth';
    if (['人', '亻', '儿', '大', '子', '立'].includes(r)) return 'person';
    if (['宀', '广', '尸', '戶'].includes(r)) return 'house';
    if (['辵', '辶', '足', '止', '彳', '行', '癶'].includes(r)) return 'foot';
    if (r === '糸') return 'thread';
    if (['田', '里', '囗', '邑'].includes(r)) return 'field';
    if (['力', '廴'].includes(r)) return 'arm';
    if (['土', '山', '阜', '阝'].includes(r)) return 'mountain';
    if (['刀', '刂', '斤', '戈', '攴', '弋'].includes(r)) return 'blade';
    if (['玉', '王', '金', '貝'].includes(r)) return 'coin';
    if (r === '日') return 'sun';
    if (['月', '夕'].includes(r)) return 'moon';
    if (['火', '灬'].includes(r)) return 'fire';
    if (['手', '扌', '又', '寸'].includes(r)) return 'hand';
    if (r === '門') return 'gate';
    if (r === '車') return 'cart';
    if (['目', '見'].includes(r)) return 'eye';
    if (r === '耳') return 'ear';
    if (r === '女') return 'girl';
    if (['食', '米', '酉'].includes(r)) return r === '米' ? 'rice' : 'bowl';
    if (['頁', '首', '自'].includes(r)) return 'head';
    if (r === '羊') return 'sheep';
    if (['犬', '犭'].includes(r)) return 'dog';
    if (r === '魚') return 'fish';
    if (r === '石') return 'rock';
    if (h.char === '休') return 'tree';
    return 'spark';
  }

  function splitComp(c) {
    const m = String(c).match(/^(.+?)\((.*)\)$/);
    if (m) return { glyph: m[1], gloss: m[2] };
    return { glyph: String(c), gloss: '' };
  }

  function escapeSvg(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  const TILE_COLORS = [
    { fill: '#FDE8D7', stroke: '#E7BFA0' },
    { fill: '#DCEEE6', stroke: '#A9D0C1' },
    { fill: '#FFF0C7', stroke: '#DEC17A' },
    { fill: '#E5ECF6', stroke: '#B7C7DE' }
  ];

  function svgFor(h) {
    const comps = h.components.slice(0, 4).map(splitComp);
    const cols = comps.length <= 2 ? Math.max(1, comps.length) : 2;
    const tileW = 96, tileH = 56, gapX = 12, gapY = 12;
    const gridW = cols * tileW + (cols - 1) * gapX;
    const rows = Math.ceil(comps.length / cols);
    const startX = 226 + Math.max(0, (268 - gridW) / 2);
    const startY = rows === 1 ? 94 : 58;
    let tiles = '';
    comps.forEach((c, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * (tileW + gapX);
      const y = startY + row * (tileH + gapY);
      const colr = TILE_COLORS[i % TILE_COLORS.length];
      const len = Array.from(c.glyph).length;
      const glyphSize = len > 2 ? 19 : (len === 2 ? 24 : 31);
      const gx = x + 12;
      const glossX = x + (len > 1 ? 52 : 51);
      tiles += `
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="15" fill="${colr.fill}" stroke="${colr.stroke}" stroke-width="2"/>
        <text x="${gx}" y="${y + 37}" font-family="Noto Serif CJK KR, Nanum Myeongjo, AppleMyungjo, serif" font-size="${glyphSize}" font-weight="700" fill="#2B2724">${escapeSvg(c.glyph)}</text>
        ${c.gloss ? `<text x="${glossX}" y="${y + 34}" font-family="Pretendard, Apple SD Gothic Neo, sans-serif" font-size="${len > 1 ? 9.5 : 11}" font-weight="700" fill="#75695B">${escapeSvg(c.gloss)}</text>` : ''}
      `;
      if (col < cols - 1 && i < comps.length - 1) {
        tiles += `<text x="${x + tileW + 6}" y="${y + 36}" text-anchor="middle" font-size="17" font-weight="800" fill="#A0937E">+</text>`;
      }
    });
    const scene = SCENES[sceneKey(h)] || SCENES.spark;
    const hunum = `${h.meaning} ${h.sound}`;
    const also = h.also && h.also.length ? h.also[0] : '';
    const alt = `${h.char} 부수 분해 그림: ${h.compRaw}. ${h.story}`;
    return `
<svg class="diagram-svg" viewBox="0 0 680 284" role="img" aria-label="${escapeSvg(alt)}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="paperGrad-${h.id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFF9EB"/><stop offset="1" stop-color="#F7EEDB"/>
    </linearGradient>
    <filter id="softShadow-${h.id}" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#6B4E27" flood-opacity=".10"/>
    </filter>
  </defs>
  <rect x="1" y="1" width="678" height="282" rx="24" fill="url(#paperGrad-${h.id})" stroke="#E3D5B9" stroke-width="2"/>
  <!-- 한자 카드 -->
  <rect x="24" y="24" width="176" height="236" rx="22" fill="#FFFDF7" stroke="#D7C5A4" stroke-width="2" filter="url(#softShadow-${h.id})"/>
  <line x1="112" y1="44" x2="112" y2="240" stroke="#E9DCC5" stroke-width="2" stroke-dasharray="6 6"/>
  <line x1="38" y1="142" x2="186" y2="142" stroke="#E9DCC5" stroke-width="2" stroke-dasharray="6 6"/>
  <text x="112" y="158" text-anchor="middle" font-family="Noto Serif CJK KR, Nanum Myeongjo, AppleMyungjo, serif" font-size="104" font-weight="700" fill="#2B2724">${escapeSvg(h.char)}</text>
  <text x="112" y="228" text-anchor="middle" font-family="Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif" font-size="17" font-weight="800" fill="#443C34">${escapeSvg(hunum)}</text>
  <text x="112" y="248" text-anchor="middle" font-family="Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif" font-size="11.5" font-weight="700" fill="#918574">${escapeSvg(h.radical)}(${escapeSvg(h.radicalKr)}) · ${h.strokes}획${h.writing ? ' · 쓰기 대상' : ''}</text>

  <!-- 부수 분해 -->
  <text x="232" y="39" font-family="Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif" font-size="12" font-weight="800" fill="#9A8B77" letter-spacing="1">부수 분해</text>
  ${tiles}
  <text x="232" y="259" font-family="Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif" font-size="12" font-weight="700" fill="#8E826F">${escapeSvg(h.char)} = ${escapeSvg(h.compRaw)}</text>
  ${also ? `<text x="232" y="275" font-family="Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif" font-size="11" fill="#A09380">다른 훈음: ${escapeSvg(also)}</text>` : ''}

  <!-- 그림 연상 카드 -->
  <rect x="514" y="26" width="148" height="196" rx="24" fill="#FFFDF6" stroke="#ECD9B7" stroke-width="2" filter="url(#softShadow-${h.id})"/>
  <text x="588" y="47" text-anchor="middle" font-family="Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif" font-size="11.5" font-weight="800" fill="#B18643" letter-spacing=".5">그림처럼 기억해요</text>
  <g transform="translate(526, 55) scale(1.02)">${scene}</g>
  <text x="588" y="210" text-anchor="middle" font-family="Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif" font-size="12" font-weight="800" fill="#75695B">${escapeSvg(h.radicalKr)} · ${escapeSvg(h.level)}</text>
</svg>`;
  }

  window.HANJA_DIAGRAMS = { svgFor: svgFor };
})();
