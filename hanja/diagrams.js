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

  function legacySvgFor(h) {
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

  /* ===== v4: 준5급 신출 100자 전용 그림 연상 도해 =====
     - 글자 속 그림: 글자의 뜻을 그림으로 깔고, 실제 한자 획(strokes.js)을 그 위에 겹쳐 보여 줍니다.
     - 부품 조합: components의 부품마다 [부품 한자 + 미니 그림 + 뜻 라벨] 타일을 놓고 결과 글자로 이어 줍니다. */
  const FONT_HANJA = 'Noto Serif CJK KR, Nanum Myeongjo, AppleMyungjo, Batang, serif';
  const FONT_SANS = 'Pretendard, Apple SD Gothic Neo, Noto Sans KR, sans-serif';

  const MOTIFS = {
    priceTag: `
      <path d="M18 46 L60 20 H104 V64 L62 106 L18 62Z" fill="#FFF3D6" stroke="#C89B47" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="88" cy="38" r="6" fill="#C89B47"/>
      <circle cx="52" cy="66" r="18" fill="#E3B24F" stroke="#B6832C" stroke-width="3"/>
      <text x="52" y="73" text-anchor="middle" font-size="21" font-weight="800" fill="#7A5216" font-family="sans-serif">원</text>
      <path d="M84 82 l4 8 9 1 -7 6 2 9 -8 -5 -8 5 2 -9 -7 -6 9 -1z" fill="#EAB949"/>
    `,
    guest: `
      <path d="M4 58 L60 14 L116 58Z" fill="#B85B43"/>
      <rect x="24" y="56" width="72" height="52" rx="4" fill="#FFF1D4" stroke="#B99D71" stroke-width="3"/>
      <rect x="42" y="72" width="26" height="36" rx="3" fill="#8A5B3A"/>
      <circle cx="88" cy="68" r="10" fill="#F0C39E"/>
      <path d="M88 78 C77 78 72 88 73 102 H103 C104 88 99 78 88 78Z" fill="#4D7FA6"/>
      <circle cx="103" cy="96" r="8" fill="#CF9A3D"/>
      <path d="M97 96 h12 M103 90 v12" stroke="#fff7e0" stroke-width="2"/>
      <path d="M18 58 H102" stroke="#B85B43" stroke-width="4" stroke-linecap="round"/>
    `,
    lattice: `
      <rect x="14" y="18" width="92" height="84" rx="6" fill="#F6E3C4" stroke="#9A6B42" stroke-width="5"/>
      <path d="M44 18 V102 M74 18 V102 M14 46 H106 M14 74 H106" stroke="#9A6B42" stroke-width="5"/>
      <path d="M22 28 h14 M52 56 h14 M82 84 h14" stroke="#D9B98A" stroke-width="4" stroke-linecap="round"/>
    `,
    bigEye: `
      <path d="M10 48 Q60 10 110 48 Q60 84 10 48Z" fill="#FFF9ED" stroke="#7B6C5A" stroke-width="4"/>
      <circle cx="60" cy="48" r="17" fill="#5F8F87"/>
      <circle cx="60" cy="48" r="9" fill="#2F332F"/>
      <circle cx="54" cy="42" r="4.5" fill="#FFFFFF"/>
      <path d="M40 100 Q50 80 44 66 M80 100 Q70 80 76 66" stroke="#E8B88E" stroke-width="9" stroke-linecap="round" fill="none"/>
    `,
    knot: `
      <path d="M40 58 C18 26 12 52 32 64 M80 58 C102 26 108 52 88 64" fill="none" stroke="#D9634C" stroke-width="10" stroke-linecap="round"/>
      <circle cx="60" cy="62" r="16" fill="#E8745C" stroke="#A83A28" stroke-width="3"/>
      <path d="M52 76 Q38 96 50 110 M68 76 Q82 96 70 110" fill="none" stroke="#C54832" stroke-width="7" stroke-linecap="round"/>
      <path d="M60 48 V76" stroke="#FFD9CC" stroke-width="4" stroke-linecap="round"/>
    `,
    dam: `
      <rect x="8" y="38" width="40" height="50" rx="3" fill="#B99D71" stroke="#8A6B44" stroke-width="3"/>
      <rect x="72" y="38" width="40" height="50" rx="3" fill="#B99D71" stroke="#8A6B44" stroke-width="3"/>
      <path d="M48 54 Q60 42 72 54 V100 H48Z" fill="#6CB1D1"/>
      <path d="M32 100 Q52 88 60 100 T90 100" fill="none" stroke="#3E7FA6" stroke-width="7" stroke-linecap="round"/>
      <path d="M52 66 Q60 60 68 66 M56 80 Q60 76 64 80" stroke="#E8F5FB" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M20 44 l10 -8 M100 44 l-10 -8" stroke="#8A6B44" stroke-width="4" stroke-linecap="round"/>
    `,
    bow: `
      <circle cx="42" cy="48" r="14" fill="#F0C39E"/>
      <path d="M42 60 C20 62 10 80 16 100 H74 C78 82 64 62 42 60Z" fill="#4D7FA6"/>
      <path d="M22 68 L4 84 M28 78 L10 92" stroke="#E8B88E" stroke-width="7" stroke-linecap="round"/>
      <rect x="90" y="34" width="12" height="66" rx="4" fill="#9A6B42"/>
      <circle cx="96" cy="28" r="10" fill="#EAB949"/>
      <path d="M82 100 H112" stroke="#86B394" stroke-width="5" stroke-linecap="round"/>
    `,
    ox: `
      <path d="M24 40 Q8 24 18 12 Q34 18 34 36" fill="none" stroke="#8A5B3A" stroke-width="7" stroke-linecap="round"/>
      <path d="M96 40 Q112 24 102 12 Q86 18 86 36" fill="none" stroke="#8A5B3A" stroke-width="7" stroke-linecap="round"/>
      <ellipse cx="60" cy="64" rx="34" ry="30" fill="#D8A774"/>
      <ellipse cx="60" cy="78" rx="18" ry="13" fill="#F7E7D2"/>
      <circle cx="48" cy="56" r="4" fill="#3D2E24"/><circle cx="72" cy="56" r="4" fill="#3D2E24"/>
      <ellipse cx="60" cy="72" rx="6" ry="4.5" fill="#7A4E3A"/>
      <path d="M60 88 v8" stroke="#7A4E3A" stroke-width="3" stroke-linecap="round"/>
    `,
    notebook: `
      <path d="M12 34 Q34 26 60 38 Q86 26 108 34 V94 Q86 86 60 98 Q34 86 12 94Z" fill="#FFF6E2" stroke="#A78558" stroke-width="3"/>
      <path d="M60 38 V98" stroke="#A78558" stroke-width="3"/>
      <path d="M22 48 Q34 44 48 49 M22 62 Q34 58 48 63 M72 49 Q86 44 98 48 M72 63 Q86 58 98 62" fill="none" stroke="#C7B497" stroke-width="3" stroke-linecap="round"/>
      <path d="M82 20 L104 52 L94 58 L72 26Z" fill="#EAB949"/>
      <path d="M72 26 L82 20 L76 14Z" fill="#D9634C"/>
    `,
    path: `
      <path d="M16 106 Q34 76 58 86 Q84 96 102 62 Q112 44 100 20" fill="none" stroke="#E4C992" stroke-width="15" stroke-linecap="round"/>
      <path d="M16 106 Q34 76 58 86 Q84 96 102 62" fill="none" stroke="#B99A66" stroke-width="2.5" stroke-dasharray="7 6"/>
      <g fill="#8A6B44">
        <ellipse cx="32" cy="94" rx="5" ry="3" transform="rotate(-30 32 94)"/>
        <ellipse cx="58" cy="82" rx="5" ry="3"/>
        <ellipse cx="86" cy="76" rx="5" ry="3" transform="rotate(-30 86 76)"/>
        <ellipse cx="102" cy="46" rx="5" ry="3" transform="rotate(-70 102 46)"/>
      </g>
    `,
    telescope: `
      <path d="M24 64 L82 32 L92 48 L34 80Z" fill="#5D86A8"/>
      <path d="M78 24 L100 14 L108 30 L86 40Z" fill="#86A9C4"/>
      <path d="M36 80 L40 102 M36 80 L18 102 M36 80 L60 102" stroke="#8A5B3A" stroke-width="5" stroke-linecap="round"/>
      <path d="M104 28 l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1z" fill="#EAB949"/>
      <circle cx="96" cy="62" r="3.5" fill="#EAB949"/><circle cx="86" cy="86" r="4" fill="#EAB949"/>
    `,
    latch: `
      <rect x="20" y="14" width="80" height="92" rx="5" fill="#8B6441"/>
      <rect x="30" y="26" width="28" height="68" rx="3" fill="#C89B67"/>
      <rect x="62" y="26" width="28" height="68" rx="3" fill="#D6AA78"/>
      <rect x="12" y="54" width="96" height="13" rx="6" fill="#A85C41" stroke="#5D4129" stroke-width="2"/>
      <circle cx="60" cy="60" r="7" fill="#EAB949" stroke="#5D4129" stroke-width="2"/>
      <path d="M10 14 H110" stroke="#5D4129" stroke-width="7" stroke-linecap="round"/>
    `,
    widefield: `
      <rect x="4" y="62" width="112" height="46" rx="8" fill="#EACB7E"/>
      <path d="M4 70 Q60 54 116 70" fill="#F2D999"/>
      <circle cx="92" cy="28" r="13" fill="#EAB949"/>
      <path d="M16 82 h16 M42 90 h20 M76 82 h18 M30 98 h14 M64 100 h16" stroke="#B9964E" stroke-width="4" stroke-linecap="round"/>
      <path d="M8 28 Q20 18 32 26 M20 42 Q30 34 42 40" stroke="#86BBD4" stroke-width="4" fill="none" stroke-linecap="round"/>
    `,
    toolbox: `
      <rect x="14" y="52" width="92" height="46" rx="8" fill="#5D86A8"/>
      <rect x="14" y="52" width="92" height="14" rx="6" fill="#42698B"/>
      <path d="M46 40 V52 M74 40 V52 M46 30 H74 V40 H46Z" fill="none" stroke="#3D3530" stroke-width="5" stroke-linejoin="round"/>
      <path d="M32 46 L38 24 M56 44 L56 20 M78 44 L86 26" stroke="#B8C4CE" stroke-width="7" stroke-linecap="round"/>
      <rect x="50" y="68" width="20" height="12" rx="3" fill="#EAB949"/>
    `,
    oldnest: `
      <path d="M18 54 Q60 40 102 54 M30 66 Q60 54 90 66 M40 78 Q60 68 80 78" stroke="#A77C43" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="56" cy="42" r="14" fill="#C89B67"/>
      <circle cx="51" cy="38" r="2.5" fill="#3D2E24"/>
      <path d="M68 42 L84 46 L68 52Z" fill="#EAB949"/>
      <path d="M20 90 Q60 102 100 90" stroke="#86B394" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="88" cy="26" r="4" fill="#D9BE89"/><circle cx="76" cy="18" r="3" fill="#D9BE89"/>
    `,
    board: `
      <rect x="14" y="20" width="92" height="84" rx="6" fill="#E9CC94" stroke="#9A6B42" stroke-width="4"/>
      <path d="M36 20 V104 M60 20 V104 M84 20 V104 M14 40 H106 M14 62 H106 M14 84 H106" stroke="#9A6B42" stroke-width="2"/>
      <circle cx="48" cy="51" r="8" fill="#2B2724"/>
      <circle cx="72" cy="73" r="8" fill="#FFFDF6" stroke="#2B2724" stroke-width="2"/>
    `,
    foundation: `
      <rect x="14" y="74" width="92" height="26" rx="5" fill="#B99D71" stroke="#8A6B44" stroke-width="3"/>
      <path d="M44 74 V100 M76 74 V100" stroke="#8A6B44" stroke-width="3"/>
      <rect x="28" y="24" width="18" height="50" rx="3" fill="#D9C6A1" stroke="#8A6B44" stroke-width="3"/>
      <rect x="74" y="24" width="18" height="50" rx="3" fill="#D9C6A1" stroke="#8A6B44" stroke-width="3"/>
      <path d="M22 24 H98" stroke="#B85B43" stroke-width="7" stroke-linecap="round"/>
    `,
    bodyBent: `
      <circle cx="66" cy="24" r="12" fill="#F0C39E"/>
      <path d="M66 36 C46 40 34 56 36 78 C38 94 52 100 74 98 L90 96 L88 82 L70 84 C60 84 56 78 56 68 C56 56 66 50 78 48Z" fill="#4D7FA6"/>
      <path d="M56 68 Q44 74 34 94" stroke="#4D7FA6" stroke-width="9" stroke-linecap="round" fill="none"/>
      <path d="M28 104 H94" stroke="#86B394" stroke-width="4" stroke-linecap="round"/>
    `,
    thought: `
      <circle cx="40" cy="74" r="22" fill="#F0C39E"/>
      <path d="M18 72 C18 44 56 44 64 64 C56 54 44 54 36 60 C30 64 26 72 18 72Z" fill="#4E3B31"/>
      <circle cx="72" cy="30" r="17" fill="#FFF9ED" stroke="#C89B47" stroke-width="3"/>
      <circle cx="90" cy="14" r="8" fill="#FFF9ED" stroke="#C89B47" stroke-width="3"/>
      <circle cx="58" cy="48" r="5" fill="#FFF9ED" stroke="#C89B47" stroke-width="3"/>
      <path d="M72 20 C66 32 66 38 72 42 C78 38 78 32 72 20Z" fill="#EAB949"/>
    `,
    bear: `
      <circle cx="34" cy="30" r="12" fill="#9A6B42"/><circle cx="86" cy="30" r="12" fill="#9A6B42"/>
      <circle cx="60" cy="54" r="32" fill="#B98A5E"/>
      <ellipse cx="60" cy="68" rx="18" ry="14" fill="#F0D9BE"/>
      <circle cx="48" cy="48" r="4" fill="#3D2E24"/><circle cx="72" cy="48" r="4" fill="#3D2E24"/>
      <ellipse cx="60" cy="62" rx="6" ry="4.5" fill="#3D2E24"/>
      <path d="M60 66 Q56 74 50 70 M60 66 Q64 74 70 70" stroke="#6D4A34" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M52 84 Q44 96 52 104 M68 84 Q76 96 68 104" stroke="#B98A5E" stroke-width="9" stroke-linecap="round" fill="none"/>
    `,
    circlePeople: `
      <circle cx="60" cy="62" r="40" fill="none" stroke="#C89B47" stroke-width="5" stroke-dasharray="10 8"/>
      <g fill="#4D7FA6"><circle cx="60" cy="20" r="10"/><path d="M46 54 C46 36 74 36 74 54Z"/></g>
      <g fill="#D9634C"><circle cx="100" cy="70" r="10"/><path d="M86 104 C86 86 114 86 114 104Z"/></g>
      <g fill="#2F6A5D"><circle cx="20" cy="70" r="10"/><path d="M6 104 C6 86 34 86 34 104Z"/></g>
      <circle cx="60" cy="72" r="13" fill="#EAB949"/>
      <path d="M60 62 V82 M50 72 H70" stroke="#fff7e0" stroke-width="3" stroke-linecap="round"/>
    `,
    flagField: `
      <rect x="10" y="62" width="100" height="42" rx="8" fill="#D9BE89" stroke="#A98752" stroke-width="3"/>
      <path d="M10 80 H110 M44 62 V104 M76 62 V104" stroke="#A98752" stroke-width="2.5" opacity=".65"/>
      <path d="M60 10 V62" stroke="#8A5B3A" stroke-width="5" stroke-linecap="round"/>
      <path d="M60 12 L92 22 L60 34Z" fill="#D9634C"/>
      <circle cx="60" cy="82" r="7" fill="#2F6A5D"/>
    `,
    straightPath: `
      <path d="M46 110 L54 60 L66 60 L74 110Z" fill="#E4C992" stroke="#A98752" stroke-width="2"/>
      <path d="M60 106 V64" stroke="#A98752" stroke-width="2" stroke-dasharray="5 5"/>
      <circle cx="60" cy="26" r="10" fill="#F0C39E"/>
      <path d="M60 36 C48 36 44 48 45 62 H75 C76 48 72 36 60 36Z" fill="#4D7FA6"/>
      <path d="M54 44 C50 50 50 54 54 55 C58 54 58 50 54 44Z" fill="#E8745C"/>
      <path d="M44 110 L58 76 M76 110 L62 76" stroke="#4D7FA6" stroke-width="7" stroke-linecap="round"/>
    `,
    flagGoal: `
      <path d="M8 102 Q32 72 56 102Z" fill="#86B394"/>
      <path d="M56 102 L66 42" stroke="#8A5B3A" stroke-width="5" stroke-linecap="round"/>
      <path d="M66 44 L100 54 L66 66Z" fill="#D9634C"/>
      <path d="M12 50 Q36 42 56 52" stroke="#C54832" stroke-width="5" stroke-dasharray="8 6" fill="none" stroke-linecap="round"/>
      <path d="M50 42 L62 52 L50 62" stroke="#C54832" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    `,
    loneDog: `
      <circle cx="94" cy="24" r="12" fill="#F0CC6B"/>
      <path d="M4 102 Q32 66 60 102Z" fill="#86B394"/>
      <path d="M22 74 C30 60 54 60 60 74 C64 86 58 100 42 100 C26 100 18 88 22 74Z" fill="#D8A774"/>
      <circle cx="54" cy="72" r="3" fill="#3D2E24"/>
      <path d="M26 72 L14 58 L22 80Z" fill="#9A704F"/>
      <path d="M30 98 V108 M52 98 V108" stroke="#6A6158" stroke-width="5" stroke-linecap="round"/>
    `,
    brightMoon: `
      <circle cx="60" cy="60" r="30" fill="#F8D776"/><circle cx="60" cy="60" r="20" fill="#FFF1BF"/>
      <g stroke="#EAB949" stroke-width="5" stroke-linecap="round">
        <path d="M60 10 V20"/><path d="M60 100 V110"/><path d="M10 60 H20"/><path d="M100 60 H110"/>
        <path d="M25 25 L32 32"/><path d="M95 25 L88 32"/><path d="M25 95 L32 88"/><path d="M95 95 L88 88"/>
      </g>
      <path d="M98 92 l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1z" fill="#EAB949"/>
    `,
    goodFruit: `
      <path d="M56 108 Q54 84 58 62" stroke="#5C9165" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M58 82 C36 80 26 66 26 48 C46 48 58 60 58 82Z" fill="#7CB77D"/>
      <circle cx="72" cy="42" r="17" fill="#D9634C"/>
      <path d="M72 26 Q74 18 82 16" stroke="#5C9165" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M66 34 Q68 30 72 32" stroke="#F8BDB2" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M96 58 l2 5 6 1 -4 3 1 6 -5 -3 -5 3 1 -6 -4 -3 6 -1z" fill="#EAB949"/>
    `,
    traveler: `
      <circle cx="44" cy="24" r="11" fill="#F0C39E"/>
      <path d="M44 35 C30 36 28 52 30 68 L58 68 C60 52 58 36 44 35Z" fill="#4D7FA6"/>
      <rect x="54" y="36" width="18" height="26" rx="6" fill="#CF9A3D"/>
      <path d="M44 68 L34 106 M44 68 L56 106" stroke="#3D5F86" stroke-width="7" stroke-linecap="round"/>
      <path d="M90 12 V106" stroke="#8A5B3A" stroke-width="4" stroke-linecap="round"/>
      <path d="M90 14 L108 22 L90 32Z" fill="#D9634C"/>
      <path d="M10 106 H108" stroke="#86B394" stroke-width="4" stroke-linecap="round"/>
    `,
    forestTrail: `
      <path d="M4 106 Q38 76 72 106Z" fill="#86B394"/>
      <rect x="24" y="66" width="8" height="26" rx="3" fill="#9A6B42"/><circle cx="28" cy="56" r="16" fill="#5F9F69"/>
      <rect x="80" y="58" width="9" height="30" rx="3" fill="#9A6B42"/><circle cx="84" cy="46" r="19" fill="#6FAE7B"/>
      <path d="M40 102 Q62 90 88 98" stroke="#E4C992" stroke-width="8" fill="none" stroke-linecap="round"/>
      <g fill="#8A6B44"><ellipse cx="50" cy="96" rx="4" ry="2.5"/><ellipse cx="70" cy="95" rx="4" ry="2.5"/></g>
    `,
    loom: `
      <rect x="14" y="30" width="40" height="66" rx="6" fill="#D98A66"/>
      <rect x="10" y="22" width="48" height="12" rx="6" fill="#A85C41"/><rect x="10" y="92" width="48" height="12" rx="6" fill="#A85C41"/>
      <path d="M20 46 H48 M20 58 H48 M20 70 H48 M20 82 H48" stroke="#F6C6AA" stroke-width="3" opacity=".8"/>
      <path d="M54 46 Q78 46 94 56 V100 H54Z" fill="#DCEEE6" stroke="#2F6A5D" stroke-width="3"/>
      <path d="M62 58 H86 M62 70 H86 M62 82 H86" stroke="#8FC2B2" stroke-width="3"/>
      <path d="M54 46 Q64 42 68 52" fill="none" stroke="#C54832" stroke-width="4" stroke-linecap="round"/>
    `,
    sweatWork: `
      <circle cx="98" cy="22" r="13" fill="#EAB949"/>
      <circle cx="42" cy="36" r="13" fill="#F0C39E"/>
      <path d="M42 48 C26 50 22 68 24 88 L60 90 C62 68 58 50 42 48Z" fill="#4D7FA6"/>
      <path d="M30 56 L10 36 M54 56 L76 28" stroke="#E8B88E" stroke-width="8" stroke-linecap="round"/>
      <rect x="62" y="36" width="26" height="20" rx="4" fill="#B99D71" stroke="#8A6B44" stroke-width="2"/>
      <path d="M18 106 H92" stroke="#86B394" stroke-width="5" stroke-linecap="round"/>
      <path d="M76 60 Q82 68 76 72 Q70 68 76 60Z" fill="#6CB1D1"/>
      <path d="M34 64 Q40 72 34 76 Q28 72 34 64Z" fill="#6CB1D1"/>
    `,
    flowRiver: `
      <path d="M82 10 V92" stroke="#8A5B3A" stroke-width="4" stroke-linecap="round"/>
      <path d="M82 12 Q100 18 110 12 Q104 30 82 32Z" fill="#D9634C"/>
      <g fill="none" stroke-linecap="round">
        <path d="M6 64 Q18 54 30 64 T54 64 T78 64 T102 64" stroke="#3E7FA6" stroke-width="6"/>
        <path d="M12 82 Q24 72 36 82 T60 82 T84 82 T108 82" stroke="#6CB1D1" stroke-width="6"/>
        <path d="M6 100 Q20 92 34 100 T62 100 T90 100" stroke="#86BBD4" stroke-width="5"/>
      </g>
    `,
    group: `
      <circle cx="60" cy="60" r="44" fill="#FFF6E2" stroke="#C89B47" stroke-width="3"/>
      <g fill="#E4B94F">
        <ellipse cx="60" cy="30" rx="8" ry="13"/><ellipse cx="60" cy="90" rx="8" ry="13"/>
        <ellipse cx="30" cy="60" rx="13" ry="8"/><ellipse cx="90" cy="60" rx="13" ry="8"/>
      </g>
      <circle cx="60" cy="60" r="11" fill="#D9634C"/>
      <path d="M55 60 h10 M60 55 v10" stroke="#fff7e0" stroke-width="3" stroke-linecap="round"/>
    `,
    hillLand: `
      <path d="M4 98 Q28 82 52 98 T104 98 V110 H4Z" fill="#86BBD4"/>
      <path d="M12 94 Q40 52 68 78 Q86 52 110 94Z" fill="#86B394"/>
      <path d="M34 76 Q48 66 58 74 M70 74 Q80 66 90 76" stroke="#5F9F69" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="92" cy="24" r="11" fill="#EAB949"/>
    `,
    moonGaze: `
      <circle cx="86" cy="30" r="20" fill="#F0CC6B"/><circle cx="94" cy="24" r="16" fill="#FFF8E4"/>
      <path d="M4 106 Q34 72 66 106Z" fill="#5B9274"/>
      <circle cx="40" cy="58" r="8" fill="#F0C39E"/>
      <path d="M40 66 C30 66 26 78 28 94 L52 94 C54 78 50 66 40 66Z" fill="#4D7FA6"/>
      <path d="M52 60 L62 48" stroke="#E8B88E" stroke-width="5" stroke-linecap="round"/>
      <circle cx="66" cy="44" r="3" fill="#EAB949"/>
    `,
    scales: `
      <path d="M60 16 V102 M36 102 H84" stroke="#8A5B3A" stroke-width="5" stroke-linecap="round"/>
      <path d="M24 30 H96" stroke="#8A5B3A" stroke-width="5" stroke-linecap="round"/>
      <circle cx="60" cy="18" r="6" fill="#CF9A3D"/>
      <path d="M24 30 L12 56 M24 30 L36 56" stroke="#8A6B44" stroke-width="2.5"/>
      <path d="M8 56 H40 L24 74Z" fill="#E3B24F" stroke="#B6832C" stroke-width="2"/>
      <path d="M84 30 L72 56 M84 30 L96 56" stroke="#8A6B44" stroke-width="2.5"/>
      <path d="M68 56 H100 L84 74Z" fill="#E3B24F" stroke="#B6832C" stroke-width="2"/>
    `,
    butterfly: `
      <path d="M6 86 Q16 78 26 86 T46 86" stroke="#5F9F69" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M54 72 H72 M66 64 L74 72 L66 80" stroke="#C54832" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M90 58 C74 34 60 46 76 64 C62 74 74 92 90 72 C106 92 118 74 104 64 C120 46 106 34 90 58Z" fill="#EAB949" stroke="#CF9A3D" stroke-width="2"/>
      <path d="M90 56 V78" stroke="#8A5B3A" stroke-width="3" stroke-linecap="round"/>
    `,
    soldier: `
      <path d="M42 12 V108" stroke="#8A5B3A" stroke-width="5" stroke-linecap="round"/>
      <path d="M42 10 L52 24 L42 32 L32 24Z" fill="#A9BCC9" stroke="#60798A" stroke-width="2"/>
      <path d="M52 32 C74 38 82 66 70 94 C62 104 54 106 50 102 C42 94 38 60 52 32Z" fill="#5D86A8" stroke="#3D5F86" stroke-width="3"/>
      <path d="M52 48 V90 M46 60 H68" stroke="#BCD2E4" stroke-width="3" stroke-linecap="round"/>
      <circle cx="86" cy="34" r="9" fill="#F0C39E"/>
      <path d="M86 43 C76 44 74 56 76 70 H98 C100 56 96 44 86 43Z" fill="#4D7FA6"/>
    `,
    luckyBag: `
      <path d="M30 44 Q60 60 90 44 L102 96 Q60 110 18 96Z" fill="#D9634C" stroke="#9F3423" stroke-width="3"/>
      <path d="M32 40 Q60 54 88 40 L84 24 H36Z" fill="#C54832"/>
      <path d="M44 46 Q60 54 76 46" stroke="#EAB949" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="60" cy="74" r="15" fill="#E3B24F" stroke="#B6832C" stroke-width="3"/>
      <rect x="53" y="67" width="14" height="14" rx="2" fill="#FFF7DF" stroke="#B6832C" stroke-width="2.5"/>
      <path d="M100 22 l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1z" fill="#EAB949"/>
    `,
    offering: `
      <path d="M16 86 Q18 104 40 104 H80 Q102 104 104 86 L86 76 H34Z" fill="#E9B98E"/>
      <path d="M16 86 Q30 98 42 84 M104 86 Q90 98 78 84" stroke="#C88C61" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="44" y="42" width="32" height="30" rx="5" fill="#CF9A3D" stroke="#9A6B2C" stroke-width="3"/>
      <path d="M44 56 H76 M60 42 V72" stroke="#9A6B2C" stroke-width="3"/>
      <path d="M60 42 Q48 24 40 32 Q48 44 60 42 Q72 24 80 32 Q72 44 60 42Z" fill="#D9634C"/>
      <path d="M26 20 l3 7 M94 20 l-3 7" stroke="#EAB949" stroke-width="4" stroke-linecap="round"/>
    `,
    historyScroll: `
      <rect x="20" y="24" width="66" height="76" rx="4" fill="#FFF6E2" stroke="#A78558" stroke-width="3"/>
      <rect x="14" y="18" width="78" height="12" rx="6" fill="#8A5B3A"/><rect x="14" y="94" width="78" height="12" rx="6" fill="#8A5B3A"/>
      <path d="M30 44 H68 M30 56 H74 M30 68 H60 M30 80 H70" stroke="#C7B497" stroke-width="3" stroke-linecap="round"/>
      <path d="M84 82 L104 30" stroke="#8A5B3A" stroke-width="5" stroke-linecap="round"/>
      <path d="M102 32 L112 26 L110 38Z" fill="#2B2724"/>
    `,
    scholar: `
      <circle cx="60" cy="44" r="18" fill="#F0C39E"/>
      <path d="M42 38 C42 20 52 12 60 12 C68 12 78 20 78 38Z" fill="#3B2D25"/>
      <rect x="48" y="4" width="24" height="9" rx="3" fill="#2B2724"/>
      <path d="M60 62 L30 106 H90Z" fill="#4D7FA6"/>
      <path d="M32 80 H88" stroke="#FFF6E2" stroke-width="4"/>
      <circle cx="53" cy="44" r="2.4" fill="#3B2D25"/><circle cx="67" cy="44" r="2.4" fill="#3B2D25"/>
      <path d="M54 52 Q60 56 66 52" stroke="#B97058" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    `,
    serve: `
      <circle cx="32" cy="46" r="10" fill="#F0C39E"/>
      <path d="M32 56 C20 58 18 72 20 88 L50 88 C52 72 48 58 32 56Z" fill="#4D7FA6"/>
      <path d="M22 72 L8 86 M42 72 L56 80" stroke="#E8B88E" stroke-width="6" stroke-linecap="round"/>
      <circle cx="86" cy="34" r="13" fill="#F0C39E"/>
      <path d="M72 32 C72 16 100 16 100 32Z" fill="#3B2D25"/>
      <path d="M86 48 L68 100 H104Z" fill="#2F6A5D"/>
      <path d="M14 100 H106" stroke="#86B394" stroke-width="4" stroke-linecap="round"/>
    `,
    birth: `
      <path d="M6 102 Q40 70 74 102Z" fill="#86B394"/>
      <path d="M40 96 Q40 62 46 36" stroke="#5C9165" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M46 62 C26 60 18 46 20 34 C38 34 48 46 46 62Z" fill="#7CB77D"/>
      <path d="M46 50 C62 48 72 38 74 26 C58 26 48 36 46 50Z" fill="#5F9F69"/>
      <circle cx="88" cy="76" r="16" fill="#FFF6E2" stroke="#D9C6A1" stroke-width="3"/>
      <path d="M82 76 Q88 70 94 76 Q88 83 82 76Z" fill="#EAB949"/>
    `,
    market: `
      <path d="M14 40 H106 L98 22 H22Z" fill="#D9634C"/>
      <path d="M14 40 V62 H106 V40" fill="none" stroke="#9F3423" stroke-width="3"/>
      <path d="M14 44 H106" stroke="#FFF6E2" stroke-width="5" stroke-dasharray="12 10"/>
      <rect x="16" y="62" width="88" height="10" rx="3" fill="#9A6B42"/>
      <rect x="22" y="72" width="10" height="28" fill="#8A5B3A"/><rect x="88" y="72" width="10" height="28" fill="#8A5B3A"/>
      <circle cx="42" cy="84" r="9" fill="#E3B24F" stroke="#B6832C" stroke-width="2"/>
      <rect x="54" y="78" width="22" height="16" rx="4" fill="#86A9C4"/>
      <circle cx="84" cy="86" r="8" fill="#E3B24F" stroke="#B6832C" stroke-width="2"/>
    `,
    treeEye: `
      <rect x="24" y="60" width="11" height="46" rx="4" fill="#9A6B42"/>
      <circle cx="30" cy="42" r="22" fill="#6FAE7B"/><circle cx="44" cy="54" r="14" fill="#88C28F"/>
      <circle cx="82" cy="62" r="22" fill="#FFF9ED" stroke="#7B6C5A" stroke-width="4"/>
      <circle cx="82" cy="62" r="10" fill="#5F8F87"/><circle cx="82" cy="62" r="5" fill="#2F332F"/>
      <circle cx="77" cy="56" r="3" fill="#FFFFFF"/>
      <path d="M98 78 L112 92" stroke="#7B6C5A" stroke-width="6" stroke-linecap="round"/>
    `,
    freshFish: `
      <ellipse cx="60" cy="88" rx="46" ry="14" fill="#E5ECF6" stroke="#B7C7DE" stroke-width="3"/>
      <path d="M18 68 C32 44 68 42 86 64 L106 48 L102 70 L108 90 L86 76 C66 96 32 92 18 68Z" fill="#6FAFC7"/>
      <circle cx="36" cy="64" r="4" fill="#FFFFFF"/><circle cx="36" cy="64" r="2" fill="#2D3338"/>
      <path d="M50 56 Q60 68 50 80" stroke="#CBE7F1" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M92 20 l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1z" fill="#EAB949"/>
      <path d="M20 28 l2 5 M30 18 l1 4" stroke="#EAB949" stroke-width="3" stroke-linecap="round"/>
    `,
    hermit: `
      <path d="M2 102 L36 36 L56 70 L78 26 L118 102Z" fill="#7FA893"/>
      <path d="M78 26 L88 46 L80 42 L74 50 L66 40Z" fill="#F5F0DF"/>
      <path d="M6 84 Q24 76 42 84" stroke="#FFF9ED" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="56" cy="62" r="8" fill="#F0C39E"/>
      <path d="M56 70 C46 72 44 82 46 94 H66 C68 82 66 72 56 70Z" fill="#FFF6E2"/>
      <path d="M56 74 C48 80 48 84 56 86 C64 84 64 80 56 74Z" fill="#EAB949"/>
    `,
    explain: `
      <path d="M10 22 H72 A9 9 0 0 1 81 31 V62 A9 9 0 0 1 72 71 H42 L26 88 L30 71 H10 A9 9 0 0 1 1 62 V31 A9 9 0 0 1 10 22Z" fill="#FFF6DF" stroke="#C89B47" stroke-width="3"/>
      <path d="M18 40 H64 M18 52 H52" stroke="#C89B47" stroke-width="4" stroke-linecap="round"/>
      <circle cx="90" cy="76" r="17" fill="#EAB949"/>
      <path d="M85 94 H95 M87 101 H93" stroke="#9A6B14" stroke-width="4" stroke-linecap="round"/>
      <path d="M90 64 V82 M82 72 H98" stroke="#FFF3CB" stroke-width="3" stroke-linecap="round"/>
      <circle cx="92" cy="44" r="14" fill="#DCEAF6" stroke="#86A9C4" stroke-width="2"/>
      <path d="M86 44 H98 M92 38 V50" stroke="#3D5F86" stroke-width="3" stroke-linecap="round"/>
    `,
    seedHeart: `
      <path d="M60 102 C26 78 14 54 24 36 C34 16 56 21 60 38 C64 21 86 16 96 36 C106 54 94 78 60 102Z" fill="#E8745C"/>
      <path d="M60 80 Q58 64 60 50" stroke="#5C9165" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M60 62 C48 60 42 52 44 44 C54 44 60 52 60 62Z" fill="#DCEECF"/>
      <path d="M60 56 C72 54 78 46 76 38 C66 38 60 46 60 56Z" fill="#DCEECF"/>
    `,
    wash: `
      <path d="M20 12 H56 V30 Q56 38 46 38 H30 Q20 38 20 30Z" fill="#B8C4CE"/>
      <path d="M38 38 V48" stroke="#B8C4CE" stroke-width="8" stroke-linecap="round"/>
      <path d="M38 52 V66 M30 72 V78 M46 72 V78" stroke="#3E7FA6" stroke-width="4" stroke-linecap="round"/>
      <path d="M16 82 Q28 76 38 82 Q48 88 58 82 L70 96 Q48 108 22 98Z" fill="#E9B98E"/>
      <path d="M70 96 L88 80 M64 90 L80 74" stroke="#E9B98E" stroke-width="7" stroke-linecap="round"/>
      <path d="M88 44 Q94 52 88 56 Q82 52 88 44Z" fill="#6CB1D1"/>
    `,
    calendar: `
      <rect x="18" y="20" width="84" height="82" rx="8" fill="#FFFDF6" stroke="#B99D71" stroke-width="3"/>
      <rect x="18" y="20" width="84" height="20" rx="8" fill="#D9634C"/>
      <circle cx="34" cy="16" r="4" fill="#8A5B3A"/><circle cx="86" cy="16" r="4" fill="#8A5B3A"/>
      <circle cx="40" cy="58" r="11" fill="#EAB949"/>
      <path d="M74 48 C62 50 58 66 66 76 C72 82 82 82 88 78 C74 78 68 66 74 56Z" fill="#F0CC6B"/>
      <path d="M30 90 H90" stroke="#C89B47" stroke-width="4" stroke-linecap="round"/>
    `,
    bundle: `
      <g fill="#C89B67" stroke="#8A5B3A" stroke-width="2">
        <rect x="12" y="60" width="16" height="42" rx="5"/><rect x="30" y="56" width="16" height="46" rx="5"/>
        <rect x="48" y="58" width="16" height="44" rx="5"/><rect x="66" y="56" width="16" height="46" rx="5"/>
        <rect x="84" y="60" width="16" height="42" rx="5"/>
      </g>
      <path d="M6 74 H114" stroke="#D9634C" stroke-width="7" stroke-linecap="round"/>
      <path d="M6 90 H114" stroke="#D9634C" stroke-width="7" stroke-linecap="round"/>
      <path d="M60 94 Q70 104 84 100" stroke="#C54832" stroke-width="4" fill="none" stroke-linecap="round"/>
    `,
    headFace: `
      <ellipse cx="60" cy="66" rx="32" ry="36" fill="#F0C39E"/>
      <path d="M28 58 C26 28 44 16 60 16 C78 16 94 30 92 58 C82 44 72 40 60 40 C47 40 36 46 28 58Z" fill="#4E3B31"/>
      <path d="M52 12 H68 M60 12 V22" stroke="#4E3B31" stroke-width="6" stroke-linecap="round"/>
      <circle cx="47" cy="66" r="3" fill="#3B2D25"/><circle cx="73" cy="66" r="3" fill="#3B2D25"/>
      <path d="M50 86 Q60 92 70 86" stroke="#B7735A" stroke-width="3" fill="none" stroke-linecap="round"/>
    `,
    inn: `
      <path d="M8 56 L60 16 L112 56Z" fill="#B85B43"/>
      <rect x="22" y="54" width="76" height="52" rx="4" fill="#FFF1D4" stroke="#B99D71" stroke-width="3"/>
      <rect x="32" y="78" width="56" height="18" rx="6" fill="#86A9C4"/>
      <rect x="36" y="66" width="20" height="14" rx="6" fill="#FFFDF6" stroke="#B7C7DE" stroke-width="2"/>
      <circle cx="78" cy="70" r="7" fill="#F0C39E"/>
      <text x="88" y="38" font-size="17" font-weight="800" fill="#3D5F86" font-family="sans-serif">Z</text>
      <text x="100" y="24" font-size="13" font-weight="800" fill="#3D5F86" font-family="sans-serif">z</text>
    `,
    riverFlow: `
      <path d="M60 6 Q52 28 60 48 Q68 66 60 86" stroke="#3E7FA6" stroke-width="14" fill="none" stroke-linecap="round"/>
      <path d="M48 92 L60 108 L72 92" stroke="#3E7FA6" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <g fill="none" stroke-linecap="round" stroke="#86BBD4" stroke-width="5">
        <path d="M12 34 Q22 26 32 34 T52 34"/><path d="M70 26 Q80 18 90 26 T108 26"/>
        <path d="M8 66 Q18 58 28 66"/><path d="M92 66 Q102 58 110 66"/>
      </g>
    `,
    ideaNote: `
      <rect x="14" y="20" width="64" height="80" rx="8" fill="#FFF6E2" stroke="#A78558" stroke-width="3"/>
      <path d="M26 40 H60 M26 54 H66 M26 68 H52" stroke="#C7B497" stroke-width="4" stroke-linecap="round"/>
      <circle cx="84" cy="74" r="18" fill="#EAB949"/>
      <path d="M76 74 L82 80 L93 68" stroke="#fffaf0" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M84 20 V32" stroke="#C54832" stroke-width="5" stroke-linecap="round"/>
      <path d="M84 20 L104 24 L84 30Z" fill="#D9634C"/>
    `,
    courtBow: `
      <rect x="78" y="24" width="30" height="30" rx="6" fill="#CF9A3D" stroke="#9A6B2C" stroke-width="3"/>
      <circle cx="93" cy="16" r="10" fill="#F0C39E"/>
      <path d="M84 10 H102 L98 4 H88Z" fill="#EAB949"/>
      <rect x="74" y="54" width="38" height="46" rx="4" fill="#B85B43"/>
      <circle cx="42" cy="48" r="13" fill="#F0C39E"/>
      <path d="M42 61 C22 64 14 80 18 102 H70 C74 80 62 64 42 61Z" fill="#4D7FA6"/>
      <path d="M26 74 L8 92" stroke="#E8B88E" stroke-width="7" stroke-linecap="round"/>
      <path d="M6 106 H114" stroke="#86B394" stroke-width="4" stroke-linecap="round"/>
    `,
    fruitRoof: `
      <path d="M6 44 L60 10 L114 44Z" fill="#B85B43"/>
      <circle cx="38" cy="72" r="14" fill="#D9634C"/><circle cx="70" cy="62" r="12" fill="#E8745C"/><circle cx="84" cy="88" r="15" fill="#D9634C"/>
      <path d="M38 58 q0 -8 8 -8 M84 74 q2 -8 10 -6 M70 50 q0 -6 6 -6" stroke="#5C9165" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M20 102 H100" stroke="#B99D71" stroke-width="5" stroke-linecap="round"/>
    `,
    child: `
      <circle cx="28" cy="34" r="12" fill="#4E3B31"/><circle cx="92" cy="34" r="12" fill="#4E3B31"/>
      <circle cx="60" cy="58" r="30" fill="#F0C39E"/>
      <path d="M32 48 C34 28 48 20 60 20 C74 20 88 30 88 48 C78 36 68 34 60 34 C50 34 40 38 32 48Z" fill="#4E3B31"/>
      <circle cx="48" cy="58" r="3.5" fill="#3B2D25"/><circle cx="72" cy="58" r="3.5" fill="#3B2D25"/>
      <path d="M52 72 Q60 80 68 72" stroke="#B97058" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="42" cy="68" r="4" fill="#F8BDB2" opacity=".8"/><circle cx="78" cy="68" r="4" fill="#F8BDB2" opacity=".8"/>
    `,
    angry: `
      <circle cx="60" cy="60" r="34" fill="#D9634C"/>
      <path d="M38 44 L54 52 M82 44 L66 52" stroke="#7A2418" stroke-width="5" stroke-linecap="round"/>
      <circle cx="46" cy="60" r="4" fill="#3D1B14"/><circle cx="74" cy="60" r="4" fill="#3D1B14"/>
      <path d="M44 82 Q60 70 76 82" stroke="#3D1B14" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M28 30 l8 -8 M92 30 l-8 -8" stroke="#EAB949" stroke-width="5" stroke-linecap="round"/>
      <path d="M98 84 Q106 92 100 98 Q94 94 98 84Z" fill="#3D5F86"/>
    `,
    promise: `
      <rect x="14" y="46" width="76" height="34" rx="6" fill="#FFF6E2" stroke="#A78558" stroke-width="3"/>
      <rect x="8" y="40" width="12" height="46" rx="6" fill="#9A6B42"/><rect x="84" y="40" width="12" height="46" rx="6" fill="#9A6B42"/>
      <circle cx="88" cy="84" r="13" fill="#D9634C" stroke="#9F3423" stroke-width="2"/>
      <path d="M82 88 Q76 100 84 108 M94 88 Q100 100 92 108" stroke="#C54832" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M82 80 L88 86 L94 80" stroke="#FFE3D8" stroke-width="3" fill="none" stroke-linecap="round"/>
    `,
    feedSheep: `
      <circle cx="42" cy="50" r="20" fill="#F6F1E4"/><circle cx="30" cy="62" r="12" fill="#FFFDF6"/><circle cx="56" cy="64" r="12" fill="#EFE8D8"/>
      <ellipse cx="62" cy="52" rx="11" ry="13" fill="#8C8176"/>
      <circle cx="58" cy="48" r="2.5" fill="#FFFFFF"/><circle cx="67" cy="48" r="2.5" fill="#FFFFFF"/>
      <path d="M22 82 V102 M38 84 V102 M52 84 V102" stroke="#6A6158" stroke-width="5" stroke-linecap="round"/>
      <path d="M68 88 H108 C104 104 90 110 78 108 C72 104 70 96 68 88Z" fill="#D9875B"/>
      <path d="M74 88 C78 80 90 78 96 82 C102 80 106 84 104 88Z" fill="#FFF8E9"/>
      <circle cx="96" cy="34" r="10" fill="#86C2D6" stroke="#3E7FA6" stroke-width="2"/>
      <rect x="92" y="20" width="8" height="8" rx="3" fill="#3E7FA6"/>
    `,
    key: `
      <circle cx="38" cy="62" r="20" fill="none" stroke="#CF9A3D" stroke-width="9"/>
      <path d="M56 62 H106" stroke="#CF9A3D" stroke-width="9" stroke-linecap="round"/>
      <path d="M88 62 V80 M102 62 V76" stroke="#CF9A3D" stroke-width="8" stroke-linecap="round"/>
      <circle cx="38" cy="62" r="8" fill="#FFF6E2" stroke="#9A6B2C" stroke-width="3"/>
      <path d="M92 20 l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1z" fill="#EAB949"/>
    `,
    claspHands: `
      <path d="M8 64 L36 44 Q46 38 56 46 L78 64 Q86 72 78 80 Q70 88 60 80 L46 68Z" fill="#E9B98E"/>
      <path d="M112 64 L84 44 Q74 38 64 46 L44 64 Q36 72 44 80 Q52 88 62 80 L76 68Z" fill="#F1C6A0"/>
      <path d="M48 68 Q58 62 68 68 M46 78 Q58 72 70 78" stroke="#C88C61" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M60 22 C52 30 52 36 60 38 C68 36 68 30 60 22Z" fill="#D9634C"/>
    `,
    cloudRise: `
      <ellipse cx="60" cy="68" rx="40" ry="24" fill="#F6F9FC" stroke="#9BB4C4" stroke-width="4"/>
      <circle cx="42" cy="54" r="18" fill="#FFFFFF" stroke="#9BB4C4" stroke-width="4"/>
      <circle cx="72" cy="48" r="20" fill="#FFFFFF" stroke="#9BB4C4" stroke-width="4"/>
      <path d="M30 100 Q40 90 50 100 T70 100 T90 100" stroke="#86BBD4" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M52 32 Q46 22 54 16 Q62 10 60 22" stroke="#86BBD4" stroke-width="4" fill="none" stroke-linecap="round"/>
    `,
    crownPerson: `
      <circle cx="60" cy="52" r="22" fill="#F0C39E"/>
      <path d="M38 40 L42 16 L52 30 L60 12 L68 30 L78 16 L82 40Z" fill="#EAB949" stroke="#9A6B2C" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="60" cy="12" r="5" fill="#D9634C"/>
      <circle cx="48" cy="54" r="3" fill="#3B2D25"/><circle cx="72" cy="54" r="3" fill="#3B2D25"/>
      <path d="M52 66 Q60 72 68 66" stroke="#B97058" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M60 74 L38 108 H82Z" fill="#4D7FA6"/>
      <circle cx="60" cy="90" r="9" fill="#EAB949"/>
      <text x="60" y="95" text-anchor="middle" font-size="13" font-weight="800" fill="#7A5216" font-family="sans-serif">1</text>
    `,
    greatPerson: `
      <circle cx="60" cy="24" r="12" fill="#F0C39E"/>
      <path d="M60 36 C40 38 34 56 36 80 L84 80 C86 56 80 38 60 36Z" fill="#2F6A5D"/>
      <path d="M40 48 L12 38 M80 48 L108 38" stroke="#E8B88E" stroke-width="8" stroke-linecap="round"/>
      <path d="M46 80 L42 108 M74 80 L78 108" stroke="#3D5F86" stroke-width="8" stroke-linecap="round"/>
      <path d="M22 68 L6 60 M98 68 L114 60" stroke="#CF9A3D" stroke-width="4" stroke-linecap="round"/>
      <path d="M14 84 L4 78 M106 84 L116 78" stroke="#CF9A3D" stroke-width="4" stroke-linecap="round"/>
    `,
    usingTool: `
      <path d="M20 62 Q24 48 42 50 L70 62 Q84 70 76 82 Q68 92 52 84 L28 74Z" fill="#E9B98E"/>
      <path d="M62 58 L98 22" stroke="#8A5B3A" stroke-width="9" stroke-linecap="round"/>
      <path d="M90 14 L108 20 L102 36 L88 32Z" fill="#8A93A0" stroke="#5D6873" stroke-width="2"/>
      <path d="M10 98 Q26 90 42 98" stroke="#86B394" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M78 86 l6 6 M88 80 l5 5" stroke="#CF9A3D" stroke-width="4" stroke-linecap="round"/>
    `,
    carryLoad: `
      <circle cx="42" cy="38" r="12" fill="#F0C39E"/>
      <path d="M42 50 C28 52 24 66 26 86 L58 86 C60 66 56 52 42 50Z" fill="#4D7FA6"/>
      <path d="M38 54 L30 28" stroke="#E8B88E" stroke-width="7" stroke-linecap="round"/>
      <rect x="22" y="10" width="42" height="24" rx="4" fill="#D9BE89" stroke="#A98752" stroke-width="3"/>
      <path d="M36 86 L28 110 M48 86 L56 110" stroke="#3D5F86" stroke-width="7" stroke-linecap="round"/>
      <path d="M82 68 h20 M82 84 h20 M82 100 h20" stroke="#CF9A3D" stroke-width="4" stroke-linecap="round"/>
    `,
    treasure: `
      <path d="M16 56 H104 V98 H16Z" fill="#8A5B3A"/>
      <path d="M16 56 Q60 22 104 56Z" fill="#C89B67" stroke="#8A5B3A" stroke-width="3"/>
      <path d="M16 68 H104 M60 56 V98" stroke="#EAB949" stroke-width="5"/>
      <circle cx="60" cy="68" r="7" fill="#EAB949" stroke="#9A6B2C" stroke-width="2"/>
      <circle cx="26" cy="88" r="10" fill="#E3B24F" stroke="#B6832C" stroke-width="2"/>
      <circle cx="98" cy="86" r="10" fill="#E3B24F" stroke="#B6832C" stroke-width="2"/>
      <path d="M96 22 l3 6 7 1 -5 4 2 7 -6 -3 -6 3 2 -7 -5 -4 7 -1z" fill="#EAB949"/>
    `,
    logs: `
      <g stroke="#8A5B3A" stroke-width="3">
        <rect x="14" y="62" width="42" height="20" rx="10" fill="#C89B67"/><rect x="60" y="62" width="42" height="20" rx="10" fill="#D6AA78"/>
        <rect x="38" y="34" width="42" height="20" rx="10" fill="#D6AA78"/><rect x="16" y="84" width="42" height="20" rx="10" fill="#D6AA78"/>
        <rect x="62" y="84" width="42" height="20" rx="10" fill="#C89B67"/>
      </g>
      <circle cx="24" cy="72" r="5" fill="#E8CFA8"/><circle cx="70" cy="44" r="5" fill="#E8CFA8"/><circle cx="102" cy="72" r="5" fill="#E8CFA8"/>
      <path d="M66 24 Q56 16 64 8 Q72 14 66 24Z" fill="#6FAE7B"/>
    `,
    bullseye: `
      <circle cx="60" cy="62" r="42" fill="#FFFDF6" stroke="#C54832" stroke-width="8"/>
      <circle cx="60" cy="62" r="28" fill="none" stroke="#C54832" stroke-width="7"/>
      <circle cx="60" cy="62" r="14" fill="#C54832"/>
      <path d="M60 62 L102 20" stroke="#8A5B3A" stroke-width="5" stroke-linecap="round"/>
      <path d="M100 22 L110 12 M104 16 l8 -2 M98 12 l2 -8" stroke="#5D86A8" stroke-width="5" stroke-linecap="round"/>
      <circle cx="60" cy="62" r="4" fill="#FFF3CB"/>
    `,
    relay: `
      <circle cx="24" cy="46" r="11" fill="#F0C39E"/>
      <path d="M24 57 C12 58 8 72 10 90 H40 C42 72 36 58 24 57Z" fill="#4D7FA6"/>
      <circle cx="96" cy="46" r="11" fill="#F0C39E"/>
      <path d="M96 57 C84 58 80 72 82 90 H112 C114 72 108 58 96 57Z" fill="#2F6A5D"/>
      <rect x="42" y="34" width="36" height="24" rx="4" fill="#FFF6E2" stroke="#C89B47" stroke-width="3"/>
      <path d="M42 36 L60 50 L78 36" stroke="#C89B47" stroke-width="3" fill="none"/>
      <path d="M48 100 H78 M70 92 L80 100 L70 108" stroke="#C54832" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    `,
    lawBook: `
      <rect x="20" y="20" width="80" height="84" rx="8" fill="#5D86A8" stroke="#3D5F86" stroke-width="3"/>
      <rect x="20" y="20" width="16" height="84" rx="6" fill="#3D5F86"/>
      <rect x="44" y="40" width="42" height="40" rx="6" fill="#FFF6E2" stroke="#C89B47" stroke-width="2"/>
      <path d="M65 46 V74 M52 52 H78" stroke="#8A5B3A" stroke-width="4" stroke-linecap="round"/>
      <path d="M52 52 L46 62 M52 52 L58 62 M78 52 L72 62 M78 52 L84 62" stroke="#8A5B3A" stroke-width="2.5" fill="none"/>
      <path d="M72 20 V44 L78 38 L84 44 V20Z" fill="#D9634C"/>
    `,
    unroll: `
      <rect x="30" y="24" width="60" height="28" rx="4" fill="#F2D999" stroke="#B9964E" stroke-width="3"/>
      <rect x="22" y="52" width="76" height="30" rx="4" fill="#FFF6E2" stroke="#C89B47" stroke-width="3"/>
      <rect x="14" y="82" width="92" height="26" rx="4" fill="#F6E3C4" stroke="#B9964E" stroke-width="3"/>
      <path d="M26 96 H94" stroke="#C89B47" stroke-width="3" stroke-dasharray="6 5"/>
      <path d="M8 100 Q18 92 28 100 M112 100 Q102 92 92 100" stroke="#E9B98E" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M100 14 V70 M94 22 L100 12 L106 22 M94 62 L100 72 L106 62" stroke="#C54832" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    `,
    bamboo: `
      <rect x="50" y="8" width="20" height="104" rx="6" fill="#6FAE7B"/>
      <path d="M50 36 H70 M50 64 H70 M50 92 H70" stroke="#3F7F5A" stroke-width="5"/>
      <path d="M70 36 Q88 28 100 34 Q88 42 70 40Z" fill="#88C28F"/>
      <path d="M50 64 Q32 56 18 62 Q32 70 50 68Z" fill="#88C28F"/>
      <path d="M70 92 Q88 84 100 90 Q88 98 70 96Z" fill="#88C28F"/>
    `,
    cut: `
      <path d="M12 74 H68 V94 H12Z" fill="#D9BE89" stroke="#A98752" stroke-width="3"/>
      <path d="M66 74 H106 V94 H66Z" fill="#D9BE89" stroke="#A98752" stroke-width="3"/>
      <path d="M30 56 L84 12 L94 20 L74 62 L58 62 L54 46Z" fill="#A9BCC9" stroke="#60798A" stroke-width="3" stroke-linejoin="round"/>
      <path d="M56 62 L74 22" stroke="#E8F2F7" stroke-width="3" stroke-linecap="round"/>
      <path d="M92 64 l8 -4 M96 76 l8 0 M92 88 l8 4" stroke="#C54832" stroke-width="4" stroke-linecap="round"/>
    `,
    shop: `
      <rect x="16" y="42" width="88" height="62" rx="4" fill="#FFF1D4" stroke="#B99D71" stroke-width="3"/>
      <path d="M10 42 H110 L102 20 H18Z" fill="#D9634C"/>
      <path d="M10 44 H110" stroke="#FFF6E2" stroke-width="5" stroke-dasharray="12 10"/>
      <rect x="26" y="56" width="30" height="26" rx="3" fill="#A7CEE0" stroke="#B99D71" stroke-width="2"/>
      <rect x="66" y="62" width="24" height="42" rx="3" fill="#8A5B3A"/>
      <circle cx="84" cy="84" r="3" fill="#EAB949"/>
      <rect x="34" y="4" width="52" height="18" rx="7" fill="#2F6A5D"/>
      <text x="60" y="17" text-anchor="middle" font-size="12" font-weight="800" fill="#FFF6E2" font-family="sans-serif">가게</text>
    `,
    heartSky: `
      <path d="M60 104 C26 80 12 54 24 36 C34 16 56 21 60 38 C64 21 86 16 96 36 C106 54 92 80 60 104Z" fill="#7FB2D9"/>
      <path d="M32 56 Q42 44 58 46" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>
      <circle cx="78" cy="52" r="8" fill="#EAB949"/>
      <path d="M28 80 Q40 72 52 80 T76 80" stroke="#FFFFFF" stroke-width="4" fill="none" stroke-linecap="round" opacity=".75"/>
    `,
    tune: `
      <rect x="52" y="54" width="16" height="50" rx="6" fill="#B8C4CE"/>
      <path d="M44 26 V54 Q44 64 52 64 M76 26 V54 Q76 64 68 64" stroke="#8A93A0" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M34 30 Q24 40 34 50 M86 30 Q96 40 86 50 M24 20 Q8 40 24 60 M96 20 Q112 40 96 60" stroke="#CF9A3D" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="60" cy="106" r="6" fill="#CF9A3D"/>
    `,
    finishFlag: `
      <path d="M30 12 V110" stroke="#8A5B3A" stroke-width="5" stroke-linecap="round"/>
      <g>
        <rect x="30" y="14" width="20" height="16" fill="#2B2724"/><rect x="50" y="14" width="20" height="16" fill="#FFFDF6"/><rect x="70" y="14" width="20" height="16" fill="#2B2724"/>
        <rect x="30" y="30" width="20" height="16" fill="#FFFDF6"/><rect x="50" y="30" width="20" height="16" fill="#2B2724"/><rect x="70" y="30" width="20" height="16" fill="#FFFDF6"/>
        <rect x="30" y="46" width="20" height="16" fill="#2B2724"/><rect x="50" y="46" width="20" height="16" fill="#FFFDF6"/><rect x="70" y="46" width="20" height="16" fill="#2B2724"/>
      </g>
      <path d="M12 108 H108" stroke="#C54832" stroke-width="6" stroke-linecap="round"/>
    `,
    seedRice: `
      <path d="M56 110 Q54 64 64 16" fill="none" stroke="#A77C43" stroke-width="5" stroke-linecap="round"/>
      <g fill="#E4B94F">
        <ellipse cx="44" cy="44" rx="8" ry="13" transform="rotate(-32 44 44)"/><ellipse cx="74" cy="40" rx="8" ry="13" transform="rotate(32 74 40)"/>
        <ellipse cx="42" cy="66" rx="8" ry="13" transform="rotate(-32 42 66)"/><ellipse cx="76" cy="62" rx="8" ry="13" transform="rotate(32 76 62)"/>
        <ellipse cx="46" cy="88" rx="8" ry="13" transform="rotate(-32 46 88)"/><ellipse cx="76" cy="84" rx="8" ry="13" transform="rotate(32 76 84)"/>
      </g>
      <circle cx="58" cy="100" r="7" fill="#D9A441"/>
      <path d="M64 16 Q74 8 82 14" stroke="#6FAE7B" stroke-width="5" fill="none" stroke-linecap="round"/>
    `,
    week: `
      <circle cx="60" cy="60" r="32" fill="#FFFDF6" stroke="#B99D71" stroke-width="3"/>
      <g fill="#DCEAF6" stroke="#86A9C4" stroke-width="1.5">
        <circle cx="60" cy="22" r="8"/><circle cx="87" cy="37" r="8"/><circle cx="87" cy="69" r="8"/>
        <circle cx="60" cy="84" r="8"/><circle cx="33" cy="69" r="8"/><circle cx="33" cy="37" r="8"/>
      </g>
      <text x="60" y="68" text-anchor="middle" font-size="24" font-weight="800" fill="#C54832" font-family="sans-serif">7</text>
      <path d="M60 30 V32 M80 40 L78 42 M80 66 L78 64 M60 76 V74 M40 66 L42 64 M40 40 L42 42" stroke="#86A9C4" stroke-width="3"/>
    `,
    streams: `
      <path d="M22 10 Q14 40 24 66 T20 110" stroke="#3E7FA6" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M44 10 Q54 40 44 66 T48 110" stroke="#6CB1D1" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M76 10 Q68 40 78 66 T74 110" stroke="#3E7FA6" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M98 10 Q106 40 96 66 T100 110" stroke="#6CB1D1" stroke-width="8" fill="none" stroke-linecap="round"/>
      <rect x="54" y="34" width="12" height="6" rx="1" fill="#8A5B3A"/><rect x="54" y="56" width="12" height="6" rx="1" fill="#8A5B3A"/><rect x="54" y="78" width="12" height="6" rx="1" fill="#8A5B3A"/>
      <circle cx="60" cy="30" r="5" fill="#D9634C"/><circle cx="60" cy="52" r="5" fill="#D9634C"/><circle cx="60" cy="74" r="5" fill="#D9634C"/>
    `,
    arrowIdea: `
      <circle cx="44" cy="66" r="26" fill="#F0C39E"/>
      <path d="M18 64 C18 34 60 34 72 56 C64 48 52 46 42 50 C34 54 26 62 18 64Z" fill="#4E3B31"/>
      <circle cx="82" cy="34" r="16" fill="#FFE9A8" stroke="#CF9A3D" stroke-width="3"/>
      <path d="M78 50 H86 M74 56 H90" stroke="#CF9A3D" stroke-width="4" stroke-linecap="round"/>
      <path d="M82 24 V38 M75 31 H89" stroke="#CF9A3D" stroke-width="3" stroke-linecap="round"/>
      <path d="M92 12 L98 4 M100 26 L110 22 M70 12 L66 4" stroke="#EAB949" stroke-width="4" stroke-linecap="round"/>
    `,
    gemBase: `
      <rect x="14" y="70" width="92" height="14" rx="4" fill="#D9BE89"/>
      <rect x="14" y="84" width="92" height="14" rx="4" fill="#B99D71"/>
      <rect x="14" y="98" width="92" height="10" rx="4" fill="#9C9C93"/>
      <path d="M44 36 L60 22 L76 36 L68 64 H52Z" fill="#86C7D9" stroke="#3E7FA6" stroke-width="3"/>
      <path d="M44 36 H76 M52 64 L60 36 L68 64" stroke="#E8F5FB" stroke-width="3" fill="none"/>
      <path d="M86 30 l3 6 7 1 -5 4 2 7 -7 -4 -7 4 2 -7 -5 -4 7 -1z" fill="#CF9A3D"/>
    `,
    sticker: `
      <rect x="22" y="22" width="74" height="74" rx="6" fill="#FFF0A8" stroke="#D9B24C" stroke-width="3" transform="rotate(-4 59 59)"/>
      <path d="M34 44 H82 M34 58 H74 M34 72 H64" stroke="#C89B47" stroke-width="4" stroke-linecap="round" transform="rotate(-4 59 59)"/>
      <circle cx="88" cy="24" r="9" fill="#D9634C"/><circle cx="85" cy="21" r="3" fill="#F8BDB2"/>
      <path d="M14 106 H104" stroke="#B99D71" stroke-width="4" stroke-linecap="round"/>
    `,
    starsGather: `
      <path d="M60 14 l10 22 24 3 -17 17 4 24 -21 -11 -21 11 4 -24 -17 -17 24 -3z" fill="#EAB949" stroke="#CF9A3D" stroke-width="3"/>
      <circle cx="20" cy="34" r="6" fill="#5D86A8"/><circle cx="102" cy="40" r="6" fill="#5D86A8"/>
      <circle cx="14" cy="80" r="6" fill="#D9634C"/><circle cx="106" cy="86" r="6" fill="#2F6A5D"/>
      <circle cx="40" cy="104" r="5" fill="#D9634C"/><circle cx="82" cy="104" r="5" fill="#5D86A8"/>
    `,
    scold: `
      <path d="M14 40 H64 A8 8 0 0 1 72 48 V68 A8 8 0 0 1 64 76 H40 L24 90 L28 76 H14 A8 8 0 0 1 6 68 V48 A8 8 0 0 1 14 40Z" fill="#FDF1ED" stroke="#C54832" stroke-width="3"/>
      <path d="M39 48 V62 M39 70 V72" stroke="#C54832" stroke-width="7" stroke-linecap="round"/>
      <path d="M96 68 L72 48" stroke="#E9B98E" stroke-width="10" stroke-linecap="round"/>
      <circle cx="98" cy="74" r="14" fill="#E9B98E"/>
      <path d="M84 58 l6 6 M92 52 l6 6" stroke="#C88C61" stroke-width="3" stroke-linecap="round"/>
    `,
    charge: `
      <rect x="14" y="40" width="80" height="46" rx="8" fill="#FFFDF6" stroke="#3D5F86" stroke-width="4"/>
      <rect x="96" y="52" width="10" height="22" rx="3" fill="#3D5F86"/>
      <rect x="22" y="48" width="22" height="30" rx="4" fill="#6FAE7B"/>
      <rect x="48" y="48" width="22" height="30" rx="4" fill="#6FAE7B"/>
      <rect x="74" y="48" width="14" height="30" rx="4" fill="#88C28F"/>
      <path d="M62 10 L50 32 H62 L54 54 L76 28 H62 L70 10Z" fill="#EAB949" stroke="#CF9A3D" stroke-width="2" stroke-linejoin="round"/>
    `,
    houseHome: `
      <path d="M12 58 L60 18 L108 58Z" fill="#B85B43"/>
      <rect x="26" y="56" width="68" height="50" rx="4" fill="#FFF1D4" stroke="#B99D71" stroke-width="3"/>
      <rect x="51" y="74" width="22" height="32" rx="3" fill="#8A5B3A"/>
      <rect x="32" y="66" width="14" height="14" rx="2" fill="#A7CEE0"/>
      <rect x="76" y="66" width="14" height="14" rx="2" fill="#A7CEE0"/>
      <rect x="78" y="20" width="10" height="24" rx="2" fill="#9A6B42"/>
      <circle cx="90" cy="14" r="5" fill="#DCEAF6"/><circle cx="97" cy="6" r="4" fill="#DCEAF6"/>
    `,
    prizes: `
      <rect x="34" y="16" width="52" height="34" rx="5" fill="#EAB949" stroke="#9A6B2C" stroke-width="3"/>
      <rect x="12" y="64" width="44" height="38" rx="5" fill="#E5ECF6" stroke="#86A9C4" stroke-width="3"/>
      <rect x="64" y="64" width="44" height="38" rx="5" fill="#FDE8D7" stroke="#E7BFA0" stroke-width="3"/>
      <path d="M34 33 H86 M12 83 H56 M64 83 H108" stroke="#C89B47" stroke-width="3"/>
      <path d="M60 16 V50" stroke="#C89B47" stroke-width="3" opacity=".6"/>
      <circle cx="60" cy="33" r="6" fill="#FFF7DF"/>
    `,
    mustCheck: `
      <circle cx="60" cy="60" r="38" fill="#FFF6E2" stroke="#C54832" stroke-width="5"/>
      <path d="M38 62 L54 78 L86 40" stroke="#C54832" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M60 20 C54 28 54 34 60 36 C66 34 66 28 60 20Z" fill="#EAB949"/>
    `,
    brush: `
      <path d="M40 110 L82 32" stroke="#8A5B3A" stroke-width="10" stroke-linecap="round"/>
      <path d="M82 32 L96 14" stroke="#D9BE89" stroke-width="12" stroke-linecap="round"/>
      <path d="M96 14 Q118 20 104 46 Q96 42 88 34Z" fill="#2B2724"/>
      <path d="M16 94 Q32 86 48 94 Q60 100 72 90" stroke="#2B2724" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
    `,
    damage: `
      <path d="M34 30 H86 L80 44 Q98 60 92 82 Q86 104 60 106 Q34 104 28 82 Q22 60 40 44Z" fill="#86A9C4" stroke="#3D5F86" stroke-width="3"/>
      <path d="M60 50 L52 64 L64 72 L54 88" stroke="#FFF6E2" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M82 20 L108 20 L95 44Z" fill="#EAB949" stroke="#9A6B2C" stroke-width="3" stroke-linejoin="round"/>
      <path d="M95 26 V34 M95 38 V40" stroke="#7A5216" stroke-width="4" stroke-linecap="round"/>
    `,
    changeSwirl: `
      <path d="M22 44 A38 38 0 0 1 92 28" stroke="#3E7FA6" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M98 20 L94 34 L80 32" stroke="#3E7FA6" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M98 80 A38 38 0 0 1 28 96" stroke="#D9634C" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M22 104 L26 90 L40 92" stroke="#D9634C" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="60" cy="58" r="12" fill="#F0C39E"/>
      <path d="M60 70 C46 72 42 84 44 98 H76 C78 84 74 72 60 70Z" fill="#CF9A3D"/>
      <path d="M60 46 C66 46 70 52 68 58 C66 52 62 50 58 52Z" fill="#4E3B31"/>
    `,
    copyModel: `
      <rect x="12" y="20" width="42" height="56" rx="5" fill="#FFF6E2" stroke="#A78558" stroke-width="3"/>
      <path d="M20 34 H46 M20 46 H46 M20 58 H38" stroke="#C7B497" stroke-width="4" stroke-linecap="round"/>
      <path d="M60 48 H74 M68 40 L76 48 L68 56" stroke="#C54832" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      <rect x="66" y="46" width="42" height="54" rx="5" fill="#DCEEE6" stroke="#2F6A5D" stroke-width="3"/>
      <path d="M74 60 H98 M74 72 H98 M74 84 H90" stroke="#8FC2B2" stroke-width="4" stroke-linecap="round"/>
      <circle cx="98" cy="90" r="12" fill="#EAB949"/>
      <path d="M92 90 L97 95 L105 85" stroke="#fffaf0" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    `,
    pitTrap: `
      <path d="M8 44 H112 L94 104 H26Z" fill="#5D5147"/>
      <path d="M8 44 L30 66 L44 44 L58 68 L72 44 L88 66 L112 44" fill="none" stroke="#8A7E72" stroke-width="3"/>
      <g fill="#E8DCC8">
        <path d="M26 104 L38 72 L50 104Z"/><path d="M50 104 L60 76 L70 104Z"/><path d="M70 104 L82 72 L94 104Z"/>
      </g>
      <path d="M14 30 L26 22 M94 22 L106 30 M60 20 V28" stroke="#C54832" stroke-width="5" stroke-linecap="round"/>
    `,
    /* --- 부품 타일용 작은 그림 --- */
    piece: `
      <path d="M30 30 H50 A8 8 0 1 1 70 30 H90 V48 A8 8 0 1 1 90 68 V90 H68 A8 8 0 1 0 50 90 H30 V68 A8 8 0 1 0 30 50Z" fill="#E7DCC6" stroke="#B99D71" stroke-width="3"/>
    `,
    bird: `
      <path d="M20 66 C30 44 60 38 78 52 L102 42 L94 62 L104 78 L80 72 C66 90 34 88 20 66Z" fill="#86A9C4"/>
      <circle cx="40" cy="58" r="4" fill="#FFFFFF"/><circle cx="40" cy="58" r="2" fill="#2D3338"/>
      <path d="M22 66 L6 60 L14 74Z" fill="#5D86A8"/>
      <path d="M56 50 Q66 60 56 74" stroke="#DCEAF6" stroke-width="3" fill="none"/>
    `,
    flag: `
      <path d="M34 12 V108" stroke="#8A5B3A" stroke-width="5" stroke-linecap="round"/>
      <path d="M34 16 L92 30 L34 50Z" fill="#D9634C"/>
      <path d="M14 106 H60" stroke="#86B394" stroke-width="4" stroke-linecap="round"/>
    `,
    arrow: `
      <path d="M12 96 L94 24" stroke="#8A5B3A" stroke-width="7" stroke-linecap="round"/>
      <path d="M74 20 L100 20 L94 46Z" fill="#A9BCC9" stroke="#60798A" stroke-width="3" stroke-linejoin="round"/>
      <path d="M18 78 L8 88 M26 102 L16 112" stroke="#D9634C" stroke-width="4" stroke-linecap="round"/>
    `,
    altar: `
      <rect x="26" y="64" width="68" height="12" rx="3" fill="#B85B43"/>
      <rect x="36" y="76" width="10" height="28" fill="#9A6B42"/><rect x="74" y="76" width="10" height="28" fill="#9A6B42"/>
      <path d="M44 62 Q40 44 48 36 M76 62 Q80 44 72 36" stroke="#EAB949" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="60" cy="44" r="10" fill="#F6E3C4" stroke="#C89B47" stroke-width="3"/>
      <path d="M60 54 V62" stroke="#C89B47" stroke-width="4" stroke-linecap="round"/>
    `,
    crown: `
      <path d="M18 72 L24 32 L42 52 L60 24 L78 52 L96 32 L102 72Z" fill="#EAB949" stroke="#9A6B2C" stroke-width="3" stroke-linejoin="round"/>
      <rect x="18" y="74" width="84" height="14" rx="5" fill="#CF9A3D" stroke="#9A6B2C" stroke-width="3"/>
      <circle cx="60" cy="24" r="6" fill="#D9634C"/>
    `
  };
  const ALL_MOTIFS = Object.assign({}, SCENES, MOTIFS);

  /* 준5급 신출 100자: m=그림(모티프), h=한 줄 연상, s=상형·지사(모양으로 익히기) */
  const J5 = {
    '價': { m: 'priceTag', h: '사람(亻)이 물건 옆에서 값(賈)을 불러요' },
    '客': { m: 'guest', h: '지붕(宀) 아래로 손님(各)이 찾아와요' },
    '格': { m: 'lattice', h: '나무(木)로 칸을 나누어 격식(各)을 매겨요' },
    '見': { m: 'bigEye', h: '눈(目)을 크게 뜨고 사람(儿)이 바라봐요', s: true },
    '結': { m: 'knot', h: '실(糸)을 길(吉)하게 단단히 매듭지어요' },
    '決': { m: 'dam', h: '막힌 물(氵)을 터놓아(夬) 시원히 흘려요' },
    '敬': { m: 'bow', h: '몸을 낮추고 조심조심(攴) 공경해요' },
    '告': { m: 'ox', h: '소(牛)를 바치고 입(口)으로 하늘에 알려요' },
    '課': { m: 'notebook', h: '말(言)로 배운 것을 열매(果)처럼 매듭져요' },
    '過': { m: 'path', h: '발걸음(辵)이 기운 길(咼)을 지나가요' },
    '觀': { m: 'telescope', h: '황새(雚)처럼 목을 빼고 자세히 봐요' },
    '關': { m: 'latch', h: '문(門)에 빗장(關)을 걸어 잠가요' },
    '廣': { m: 'widefield', h: '집(广)이 누렇게(黃) 너른 들판처럼 넓어요' },
    '具': { m: 'toolbox', h: '눈(目)에 보이는 것을 여덟(八) 가지 갖춰요' },
    '舊': { m: 'oldnest', h: '풀섶(艹) 사이 낡은 새(隹) 둥지와 절구(臼)' },
    '局': { m: 'board', h: '몸(尸)을 구부려 글귀(句)처럼 판에 들어가요' },
    '基': { m: 'foundation', h: '그(其) 건물을 받쳐 세운 흙(土) 터' },
    '己': { m: 'bodyBent', h: '굽은 사람의 몸을 본떠 만든 글자', s: true },
    '念': { m: 'thought', h: '이제(今) 마음(心)에 떠오르는 생각' },
    '能': { m: 'bear', h: '고기(月)를 잘 다루는 재주 많은 곰' },
    '團': { m: 'circlePeople', h: '담(囗) 안에 사람들이 둥글게 모여요' },
    '當': { m: 'flagField', h: '마땅히(尚) 밭(田)을 맡아야 할 몫' },
    '德': { m: 'straightPath', h: '곧은 눈(目)과 한 마음(心)으로 길(彳)을 걸어요' },
    '到': { m: 'flagGoal', h: '칼(刂)이 꽂히듯 목적한 곳(至)에 이르러요' },
    '獨': { m: 'loneDog', h: '개(犭) 한 마리가 외딴 곳(蜀)에 홀로' },
    '朗': { m: 'brightMoon', h: '어질고(良) 깨끗한 달(月)빛이 환해요' },
    '良': { m: 'goodFruit', h: '그치지 않고(艮) 바르게 뻗은 좋은 결실', s: true },
    '旅': { m: 'traveler', h: '깃발(方)을 앞세우고 사람(人)들이 떠나요' },
    '歷': { m: 'forestTrail', h: '언덕(厂)과 수풀(林)을 발(止)로 지나온 길' },
    '練': { m: 'loom', h: '실(糸)을 골라(柬) 고운 천을 짜며 익혀요' },
    '勞': { m: 'sweatWork', h: '불(火) 아래서 온 힘(力)을 써서 일해요' },
    '流': { m: 'flowRiver', h: '깃발(㐬)처럼 물(氵)이 길게 흘러요' },
    '類': { m: 'group', h: '쌀(米)·개(犬)·머리(頁)처럼 닮은 것끼리 무리' },
    '陸': { m: 'hillLand', h: '언덕(阝)과 흙(坴)이 이어진 높은 뭍' },
    '望': { m: 'moonGaze', h: '달(月) 아래 임금(王)이 먼 곳을 바라봐요' },
    '法': { m: 'scales', h: '물(氵)이 흘러가(去) 모두에게 공평한 기준' },
    '變': { m: 'butterfly', h: '말(言)·실(糸)을 손질(攴)해 다른 모습으로 변해요' },
    '兵': { m: 'soldier', h: '언덕(丘) 위에 여덟(八) 방향으로 늘어선 병사' },
    '福': { m: 'luckyBag', h: '제단(礻)에 항아리(畐)를 가득 채워 비는 복' },
    '奉': { m: 'offering', h: '두 손(廾)으로 풍성한(丰) 예물을 받들어요' },
    '史': { m: 'historyScroll', h: '손(又)에 붓을 쥐고 가운데(中)에 기록해요', s: true },
    '士': { m: 'scholar', h: '한 줄기 큰 뜻을 세운 사람의 모습', s: true },
    '仕': { m: 'serve', h: '선비(士) 곁을 사람(亻)이 따라다니며 섬겨요' },
    '産': { m: 'birth', h: '언덕(厂)에서 새싹이 나고(生) 아이를 낳아요' },
    '商': { m: 'market', h: '머리(亠)를 굴리며 입(口)으로 값을 불러요' },
    '相': { m: 'treeEye', h: '나무(木)를 눈(目)으로 유심히 살펴요' },
    '鮮': { m: 'freshFish', h: '물고기(魚)와 양(羊)처럼 신선하고 고워요' },
    '仙': { m: 'hermit', h: '산(山)속에 살며 속세를 떠난 사람(亻)' },
    '說': { m: 'explain', h: '입(言)으로 즐겁게(兌) 풀어 설명해요' },
    '性': { m: 'seedHeart', h: '날 때부터(生) 마음(忄)에 새겨진 바탕' },
    '洗': { m: 'wash', h: '무엇보다 먼저(先) 물(氵)로 씻어요' },
    '歲': { m: 'calendar', h: '걸음(步)이 해마다 겨울(戌)까지 이어지는 시간' },
    '束': { m: 'bundle', h: '나무(木)를 동그랗게(口) 묶어 놓았어요', s: true },
    '首': { m: 'headFace', h: '머리카락이 자란 정수리의 머리', s: true },
    '宿': { m: 'inn', h: '집(宀) 안에 사람(亻)이 하룻밤(百) 자요' },
    '順': { m: 'riverFlow', h: '물줄기(川)처럼 머리(頁)부터 거스름없이 흘러요' },
    '識': { m: 'ideaNote', h: '말(言)을 마음에 표시(戠)하듯 새겨 알아요' },
    '臣': { m: 'courtBow', h: '눈을 크게 뜨고 임금을 우러러보는 신하', s: true },
    '實': { m: 'fruitRoof', h: '지붕(宀) 아래에 열매(貫)가 알차게 맺혔어요' },
    '兒': { m: 'child', h: '머리 위에 땋은 머리(臼)가 있는 작은 사람(儿)' },
    '惡': { m: 'angry', h: '마음(心)이 굽어(亞) 버금처럼 못된 짓' },
    '約': { m: 'promise', h: '실(糸)로 구기(勺)처럼 매듭지어 약속해요' },
    '養': { m: 'feedSheep', h: '양(羊)을 밥(食)으로 잘 먹여 길러요' },
    '要': { m: 'key', h: '허리를 굽혀(襾) 꼭 필요한 부분을 챙겨요' },
    '友': { m: 'claspHands', h: '두 손(又)을 마주 잡고 나란히 가는 벗', s: true },
    '雨': { m: 'rain', h: '하늘에서 빗방울이 듬뿍 내려요', s: true },
    '雲': { m: 'cloudRise', h: '비(雨)를 품은 수증기가 올라가(云) 뭉쳤어요' },
    '元': { m: 'crownPerson', h: '사람(儿)의 맨 위(二)가 되는 으뜸', s: true },
    '偉': { m: 'greatPerson', h: '가죽(韋)을 크게 펼친 듯 사람(亻)의 도량이 커요' },
    '以': { m: 'usingTool', h: '사람(人)이 도구(丶)를 써서 일을 해내요', s: true },
    '任': { m: 'carryLoad', h: '사람(亻)이 맡은 일을 굳건히(壬) 해내요' },
    '財': { m: 'treasure', h: '재주(才)와 노력으로 모은 조개돈(貝)' },
    '材': { m: 'logs', h: '쓸모 있는 재주(才)를 지닌 나무(木)' },
    '的': { m: 'bullseye', h: '하얀(白) 과녁 한가운데를 구기(勺)로 콕' },
    '傳': { m: 'relay', h: '사람(亻)이 오로지(專) 맡아 이야기를 전해요' },
    '典': { m: 'lawBook', h: '책상 위에 굽은 다리(曲)를 펼쳐 놓은 법전' },
    '展': { m: 'unroll', h: '두 손(廾)으로 접힌 물건을 쫙 펼쳐요' },
    '節': { m: 'bamboo', h: '대(竹)에 마디가 곧(即) 있는 것처럼 구분해요' },
    '切': { m: 'cut', h: '칼(刀)로 일곱(七) 조각으로 싹둑 잘라요' },
    '店': { m: 'shop', h: '집(广)을 점찍어(占) 손님을 맞는 가게' },
    '情': { m: 'heartSky', h: '푸른(靑) 하늘처럼 맑게 일어나는 마음(忄)' },
    '調': { m: 'tune', h: '말(言)을 두루(周) 맞추어 고르게 조율해요' },
    '卒': { m: 'finishFlag', h: '따라(从) 마지막 열(十)까지 다다른 끝' },
    '種': { m: 'seedRice', h: '무거운(重) 벼 이삭(禾)마다 가득 든 씨앗' },
    '週': { m: 'week', h: '발길(辵)이 일주일(周)마다 한 바퀴 돌아와요' },
    '州': { m: 'streams', h: '물줄기(巛) 사이에 점점이 생긴 고을', s: true },
    '知': { m: 'arrowIdea', h: '화살(矢)처럼 곧은 말(口)로 바로 알아요' },
    '質': { m: 'gemBase', h: '두 도끼(斤)로 조개(貝)를 재어 보는 바탕' },
    '着': { m: 'sticker', h: '눈(目)으로 양(羊)의 털을 살펴 붙어 있어요' },
    '參': { m: 'starsGather', h: '큰(大) 별 아래 사람(厶)들이 별(彡)처럼 모여요' },
    '責': { m: 'scold', h: '가로 막아 세운(龶) 조개(貝) 값을 따져 꾸짖어요' },
    '充': { m: 'charge', h: '진실로(允) 머리(亠)까지 가득 차올라요' },
    '宅': { m: 'houseHome', h: '지붕(宀)을 올린 사람이 편히 사는 터(乇)' },
    '品': { m: 'prizes', h: '입 세 개(口)를 나란히 놓아 물건 등급을 매겨요', s: true },
    '必': { m: 'mustCheck', h: '마음(心)을 가로로 꿰뚫는(丿) 꼭 지킬 선' },
    '筆': { m: 'brush', h: '대(竹) 막대에 짐승 털(毛)을 달아 만든 붓' },
    '害': { m: 'damage', h: '지붕(宀) 아래 물건(丰)을 입(口)으로 해쳐요' },
    '化': { m: 'changeSwirl', h: '사람(亻)이 몸을 뒤집어(匕) 다른 모습이 돼요', s: true },
    '效': { m: 'copyModel', h: '서로(交) 부딪치고 채찍질(攴)하며 본받아요' },
    '凶': { m: 'pitTrap', h: '움푹 팬 구덩이(凵)에 날카로운 흉터(乂)', s: true }
  };

  const PART_RULES = [
    [/사람/, 'person'], [/계집|여자/, 'girl'], [/아이/, 'child'], [/나무|수풀/, 'tree'],
    [/물/, 'water'], [/마음/, 'heart'], [/말|글귀|글/, 'speech'], [/입/, 'mouth'], [/눈/, 'eye'],
    [/손/, 'hand'], [/발|걸음|걸을/, 'foot'], [/집|지붕/, 'house'], [/문/, 'gate'],
    [/칼|비수|도끼/, 'blade'], [/실/, 'thread'], [/힘/, 'arm'], [/불/, 'fire'], [/달|고기/, 'moon'],
    [/^해$/, 'sun'], [/벼|곡식|쌀|열매|실과|가득|풍성|모을|모일|무거울/, 'grain'],
    [/풀|싹|^날$/, 'sprout'], [/산|뫼|언덕|절구/, 'mountain'], [/흙|터$|밭|에운담/, 'field'],
    [/황새|^새$/, 'bird'], [/^개$/, 'dog'], [/물고기/, 'fish'], [/^양$/, 'sheep'], [/^소$/, 'ox'],
    [/조개|값/, 'coin'], [/재주|진실로|길할|기쁠/, 'spark'], [/머리/, 'head'], [/귀/, 'ear'],
    [/깃발/, 'flag'], [/화살/, 'arrow'], [/제사/, 'altar'], [/밥/, 'bowl'], [/임금|왕/, 'crown'],
    [/^대$/, 'bamboo'], [/^비$/, 'rain'], [/구름/, 'cloudRise'], [/빗장/, 'latch'],
    [/터놓을/, 'dam'], [/입벌릴/, 'pitTrap'], [/공손할/, 'bow'], [/^볼$/, 'eye'], [/푸를|누를|^흰$/, 'sun']
  ];

  function partSceneKey(glyph, gloss) {
    const t = String(gloss || '');
    for (let i = 0; i < PART_RULES.length; i++) {
      if (PART_RULES[i][0].test(t)) return PART_RULES[i][1];
    }
    const g = String(glyph || '');
    if (g === '亻' || g === '人' || g === '儿') return 'person';
    if (g === '氵') return 'water';
    if (g === '忄') return 'heart';
    if (g === '扌') return 'hand';
    if (g === '言') return 'speech';
    if (g === '糸') return 'thread';
    if (g === '艹') return 'sprout';
    if (g === '辶' || g === '辵' || g === '彳') return 'foot';
    if (g === '宀' || g === '广') return 'house';
    if (g === '門') return 'gate';
    if (g === '刀' || g === '刂') return 'blade';
    if (g === '雨') return 'rain';
    if (g === '竹') return 'bamboo';
    if (g === '貝') return 'coin';
    if (g === '頁' || g === '首') return 'head';
    return 'piece';
  }

  function glyphOutline(char) {
    const data = (window.HANJA_STROKES || {})[char];
    if (!data || !data.strokes || !data.strokes.length) return '';
    return data.strokes.map(function (d) { return `<path d="${d}"/>`; }).join('');
  }

  function sceneSvg(key, x, y, size) {
    const s = ALL_MOTIFS[key] || ALL_MOTIFS.spark;
    const k = size / 120;
    return `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
  }

  function miniSceneSvg(key, cx, cy, r, clipId) {
    const k = (r * 2) / 120;
    const s = ALL_MOTIFS[key] || ALL_MOTIFS.piece;
    return `<clipPath id="${clipId}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFF6E2" stroke="#E3D2B4" stroke-width="1.5"/>
      <g clip-path="url(#${clipId})"><g transform="translate(${cx - r} ${cy - r}) scale(${k})">${s}</g></g>`;
  }

  function hintCharUnits(ch) {
    if (ch === ' ') return 0.42;
    if (/[()\[\],.·]/.test(ch)) return 0.44;
    if (/[A-Za-z0-9]/.test(ch)) return 0.6;
    return 1;
  }
  function wrapHint(str, fontSize, maxW) {
    // 띄어쓰기 단위로 먼저 줄을 바꿔 '을/를'처럼 조사만 다음 줄로 떨어지지 않게 합니다.
    const chars = Array.from(String(str || ''));
    const tokens = [];
    let cur = '';
    chars.forEach(function (ch) {
      if (ch === ' ') { if (cur) { tokens.push(cur); cur = ''; } tokens.push(' '); }
      else cur += ch;
    });
    if (cur) tokens.push(cur);
    const lines = [];
    let line = '';
    let w = 0;
    function flush() { if (line.trim()) lines.push(line.trim()); line = ''; w = 0; }
    tokens.forEach(function (tk) {
      if (tk === ' ') { if (line) { line += ' '; w += hintCharUnits(' ') * fontSize; } return; }
      const units = Array.from(tk).reduce(function (a, c) { return a + hintCharUnits(c); }, 0);
      let tw = units * fontSize;
      if (line.trim() && w + tw > maxW) flush();
      if (!line.trim() && tw > maxW) {
        // 한 덩어리가 너무 길면 글자 단위로 나눕니다.
        Array.from(tk).forEach(function (c) {
          const cw = hintCharUnits(c) * fontSize;
          if (w + cw > maxW && line) flush();
          line += c; w += cw;
        });
        return;
      }
      line += tk; w += tw;
    });
    flush();
    return lines;
  }
  function fitHint(hint, maxW) {
    const sizes = [27, 25, 23, 21, 19.5, 18];
    for (let i = 0; i < sizes.length; i++) {
      const lines = wrapHint(hint, sizes[i], maxW);
      if (lines.length <= 2) return { fs: sizes[i], lines: lines };
    }
    const lines = wrapHint(hint, 19.5, maxW);
    return { fs: 19.5, lines: lines.slice(0, 3) };
  }

  function tileHtml(h, c, x, y, w, th, i, big) {
    const key = partSceneKey(c.glyph, c.gloss);
    const glyphLen = Array.from(String(c.glyph || '')).length;
    const baseFs = big ? 42 : 30;
    const gfs = glyphLen > 1 ? baseFs * 0.68 : baseFs;
    const gloss = c.gloss || '';
    const lfs = big ? (gloss.length > 3 ? 15 : 18) : (gloss.length > 3 ? 13 : 15);
    const clipId = `pclip-${h.id}-${i}`;
    if (big) {
      return `<rect x="${x}" y="${y}" width="${w}" height="${th}" rx="16" fill="#FFFDF8" stroke="#E6D6B8" stroke-width="1.5"/>
        <text x="${x + 34}" y="${y + th / 2 + gfs * 0.36}" text-anchor="middle" font-family="${FONT_HANJA}" font-size="${gfs}" font-weight="700" fill="#2B2724">${escapeSvg(c.glyph)}</text>
        ${miniSceneSvg(key, x + 96, y + th / 2, 22, clipId)}
        <text x="${x + 124}" y="${y + th / 2 + 6}" font-family="${FONT_SANS}" font-size="${lfs}" font-weight="800" fill="#5E554C">${escapeSvg(gloss)}</text>`;
    }
    return `<rect x="${x}" y="${y}" width="${w}" height="${th}" rx="14" fill="#FFFDF8" stroke="#E6D6B8" stroke-width="1.5"/>
      <text x="${x + 28}" y="${y + 34}" text-anchor="middle" font-family="${FONT_HANJA}" font-size="${gfs}" font-weight="700" fill="#2B2724">${escapeSvg(c.glyph)}</text>
      ${miniSceneSvg(key, x + 78, y + 24, 16, clipId)}
      <text x="${x + w / 2}" y="${y + th - 8}" text-anchor="middle" font-family="${FONT_SANS}" font-size="${lfs}" font-weight="800" fill="#5E554C">${escapeSvg(gloss)}</text>`;
  }

  function partsPanelHtml(h) {
    const comps = (h.components || []).map(splitComp);
    const n = comps.length;
    let body = '';
    if (n <= 1) {
      const g = comps[0] || { glyph: h.char, gloss: h.meaning };
      body = `<text x="550" y="102" text-anchor="middle" font-family="${FONT_HANJA}" font-size="64" font-weight="700" fill="#2B2724">${escapeSvg(g.glyph)}</text>
        <text x="550" y="138" text-anchor="middle" font-family="${FONT_SANS}" font-size="20" font-weight="800" fill="#75695B">${escapeSvg(g.gloss || h.meaning)}</text>
        <text x="550" y="188" text-anchor="middle" font-family="${FONT_SANS}" font-size="16" font-weight="700" fill="#9A8B77">부품으로 나누지 않고</text>
        <text x="550" y="212" text-anchor="middle" font-family="${FONT_SANS}" font-size="16" font-weight="700" fill="#9A8B77">글자 전체가 그림이에요</text>`;
      return body;
    }
    if (n === 2) {
      comps.forEach(function (c, i) {
        body += tileHtml(h, c, 450, i === 0 ? 54 : 150, 200, 70, i, true);
      });
      body += `<circle cx="550" cy="137" r="13" fill="#FFF3D6" stroke="#E3C88F" stroke-width="2"/><text x="550" y="143" text-anchor="middle" font-family="${FONT_SANS}" font-size="19" font-weight="900" fill="#B18643">+</text>`;
      const resFs = h.hunum.length > 8 ? 13 : 16;
      body += `<text x="550" y="244" text-anchor="middle" font-family="${FONT_SANS}" font-size="${resFs}" font-weight="800" fill="#2F6A5D">→ ${escapeSvg(h.char)} · ${escapeSvg(h.hunum)}</text>`;
      return body;
    }
    const cols = 2, tw = 106, th = 78, gapX = 6, gapY = 6, x0 = 444, y0 = 50;
    comps.forEach(function (c, i) {
      const col = i % cols, row = Math.floor(i / cols);
      body += tileHtml(h, c, x0 + col * (tw + gapX), y0 + row * (th + gapY), tw, th, i, false);
    });
    const resY = y0 + Math.ceil(n / cols) * (th + gapY) + 17;
    body += `<text x="550" y="${Math.min(resY, 246)}" text-anchor="middle" font-family="${FONT_SANS}" font-size="15" font-weight="800" fill="#2F6A5D">→ ${escapeSvg(h.char)} (${escapeSvg(h.sound)})</text>`;
    return body;
  }

  function j5SvgFor(h) {
    const info = J5[h.char] || {};
    const motifKey = info.m || 'spark';
    const hint = info.h || h.story;
    const picto = !!info.s;
    const comps = h.components || [];
    const single = comps.length <= 1;
    const kindLabel = single ? '한 글자가 그림' : (picto ? '모양으로 익히기 · 상형·지사' : '부품을 합쳐 익히기 · 회의·형성');
    const titleRight = single ? '글자 전체가 그림' : '부품 조합';
    const hunumFs = h.hunum.length > 8 ? 15 : (h.hunum.length > 6 ? 17 : 21);
    const fit = fitHint(hint, 448);
    const hintFs = fit.fs;
    const baseY = fit.lines.length > 1 ? 345 : 358;
    const hintSvg = fit.lines.map(function (ln, i) {
      return `<text x="198" y="${baseY + i * (hintFs + 8)}" font-family="${FONT_SANS}" font-size="${hintFs}" font-weight="800" fill="#3B332C">${escapeSvg(ln)}</text>`;
    }).join('');
    const glyph = glyphOutline(h.char);
    const glyphSvg = glyph
      ? `<g class="dg4-glyph" transform="translate(221 66) scale(0.1565)"><g transform="scale(1,-1) translate(0,-900)" fill="#2B2724" fill-opacity=".84" stroke="#FFFDF6" stroke-opacity=".62" stroke-width="22" stroke-linejoin="round" paint-order="stroke">${glyph}</g></g>`
      : `<text x="303" y="196" text-anchor="middle" font-family="${FONT_HANJA}" font-size="124" font-weight="700" fill="#2B2724" fill-opacity=".86">${escapeSvg(h.char)}</text>`;
    return `
<svg class="diagram-svg diagram-v4" data-diagram="v4" viewBox="0 0 680 420" role="img" aria-label="${escapeSvg(h.char + ' ' + h.hunum + ' 그림 연상 도해: ' + hint)}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="paperGrad4-${h.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF9EB"/><stop offset="1" stop-color="#F5EAD4"/></linearGradient>
    <filter id="softShadow4-${h.id}" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#6B4E27" flood-opacity=".10"/></filter>
  </defs>
  <rect x="1" y="1" width="678" height="418" rx="24" fill="url(#paperGrad4-${h.id})" stroke="#E3D5B9" stroke-width="2"/>
  <!-- 한자 카드 -->
  <rect x="18" y="18" width="148" height="384" rx="22" fill="#FFFDF7" stroke="#D7C5A4" stroke-width="2" filter="url(#softShadow4-${h.id})"/>
  <line x1="92" y1="40" x2="92" y2="236" stroke="#E9DCC5" stroke-width="2" stroke-dasharray="6 6"/>
  <line x1="28" y1="138" x2="156" y2="138" stroke="#E9DCC5" stroke-width="2" stroke-dasharray="6 6"/>
  <text x="92" y="176" text-anchor="middle" font-family="${FONT_HANJA}" font-size="98" font-weight="700" fill="#2B2724">${escapeSvg(h.char)}</text>
  <text x="92" y="286" text-anchor="middle" font-family="${FONT_SANS}" font-size="${hunumFs}" font-weight="800" fill="#443C34">${escapeSvg(h.hunum)}</text>
  <line x1="34" y1="304" x2="150" y2="304" stroke="#E9DCC5" stroke-width="2"/>
  <text x="92" y="334" text-anchor="middle" font-family="${FONT_SANS}" font-size="15" font-weight="800" fill="#75695B">${escapeSvg(h.radical)}(${escapeSvg(h.radicalKr)})</text>
  <text x="92" y="360" text-anchor="middle" font-family="${FONT_SANS}" font-size="14" font-weight="700" fill="#918574">${h.strokes}획 · ${escapeSvg(h.level)}</text>
  <text x="92" y="384" text-anchor="middle" font-family="${FONT_SANS}" font-size="13" font-weight="700" fill="#A09380">${single ? '한 글자가 그림' : (picto ? '상형 · 지사' : '회의 · 형성')}</text>
  <!-- 글자 속 그림 -->
  <rect x="178" y="18" width="250" height="250" rx="22" fill="#FFFDF9" stroke="#ECD9B7" stroke-width="2" filter="url(#softShadow4-${h.id})"/>
  <text x="303" y="44" text-anchor="middle" font-family="${FONT_SANS}" font-size="17" font-weight="800" fill="#B18643" letter-spacing=".5">글자 속 그림</text>
  ${sceneSvg(motifKey, 218, 60, 170)}
  ${glyphSvg}
  <!-- 부품 조합 -->
  <rect x="438" y="18" width="224" height="250" rx="22" fill="#FFFDF9" stroke="#E6D6B8" stroke-width="2" filter="url(#softShadow4-${h.id})"/>
  <text x="550" y="44" text-anchor="middle" font-family="${FONT_SANS}" font-size="17" font-weight="800" fill="#2F6A5D" letter-spacing=".5">${titleRight}</text>
  ${partsPanelHtml(h)}
  <!-- 한 줄 연상 -->
  <rect x="178" y="280" width="484" height="122" rx="22" fill="#FFFDF9" stroke="#ECD9B7" stroke-width="2"/>
  <text x="198" y="310" font-family="${FONT_SANS}" font-size="15" font-weight="800" fill="#B18643">${kindLabel}</text>
  ${hintSvg}
</svg>`;
  }

  function svgFor(h) {
    if (h && h.level === '준5급' && J5[h.char]) return j5SvgFor(h);
    return legacySvgFor(h);
  }

  window.HANJA_DIAGRAMS = {
    svgFor: svgFor,
    hasV4: function (char) { return !!J5[char]; },
    v4Chars: Object.keys(J5),
    partSceneKey: partSceneKey
  };
})();
