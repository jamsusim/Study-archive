/* Study Hub — 중국어 기초 회화 데이터
   tones: 성조 가이드 / days: 하루 5문장씩 8일 × 5 = 40문장 (간체·병음·한글 발음 힌트·뜻) */
(function () {
  'use strict';
  window.STUDY_DATA = window.STUDY_DATA || {};

  window.STUDY_DATA.zh = {
    id: 'zh',
    name: '중국어 기초 회화',
    short: '중국어',
    icon: '🀄',
    sub: '성조부터 하루 5문장까지',
    exam: null,

    tones: [
      { n: '1성', mark: '¯', name: '높고 평평하게', zh: '妈', pinyin: 'mā', ko: '마', meaning: '엄마', tip: '처음부터 끝까지 높은 음을 그대로 유지해요.' },
      { n: '2성', mark: '´', name: '올라가듯이', zh: '麻', pinyin: 'má', ko: '마', meaning: '삼베', tip: '낮게 시작해 위로 쓸어 올리듯 발음해요.' },
      { n: '3성', mark: 'ˇ', name: '내렸다 올라가기', zh: '马', pinyin: 'mǎ', ko: '마', meaning: '말', tip: '가운데를 낮게 눌렀다가 올려요. 3성+3성은 앞이 2성처럼(你好 → ní hǎo).' },
      { n: '4성', mark: '`', name: '뚝 떨어지듯이', zh: '骂', pinyin: 'mà', ko: '마', meaning: '꾸짖다', tip: '높은 곳에서 단호하게 아래로 내려요.' },
      { n: '경성', mark: '·', name: '짧고 가볍게', zh: '吗', pinyin: 'ma', ko: '마', meaning: '의문 조사 ~까?', tip: '성조 부호 없이 짧고 약하게 붙여요. 谢谢의 둘째 谢도 경성.' }
    ],

    guide: [
      {
        title: '성모(첫 자음) 발음 포인트',
        items: [
          { zh: '你好', pinyin: 'nǐ hǎo', ko: '니 하오', meaning: '안녕하세요', note: 'n은 혀끝을 윗잇몸에 대세요.' },
          { zh: '谢谢', pinyin: 'xièxie', ko: '시에 시에', meaning: '감사합니다', note: 'x는 ‘ㅅ’보다 입술을 옆으로 넓게, 혀는 앞으로.' },
          { zh: '中国', pinyin: 'Zhōngguó', ko: '중 궈', meaning: '중국', note: 'zh·ch·sh·r은 혀를 뒤로 말아 올려요. z·c·s는 혀를 앞에 두고요.' },
          { zh: '请问', pinyin: 'qǐngwèn', ko: '칭 원', meaning: '실례합니다/여쭙겠습니다', note: 'q는 ‘ㅊ’에 가까워요. j·q·x는 모두 입술을 옆으로.' }
        ]
      },
      {
        title: '운모(모음)와 발음 힌트',
        items: [
          { zh: '多少钱', pinyin: 'duōshao qián', ko: '뚸 사오 치엔', meaning: '얼마예요?', note: 'uo는 ‘ㅝ’, ao는 ‘아오’, ian은 ‘이엔’처럼 이어 읽어요.' },
          { zh: '对不起', pinyin: 'duìbuqǐ', ko: '뚜이 부 치', meaning: '미안합니다', note: 'ui는 ‘우이’, -n은 앞니 뒤에 혀끝, -ng는 목 뒤에서 울려요.' },
          { zh: '不好', pinyin: 'bù hǎo', ko: '뿌 하오', meaning: '안 좋아요', note: 'ü는 입술을 ‘ㅜ’ 모양으로 하고 ‘ㅣ’처럼 내요. ju·qu·xu·yu에서는 점을 생략해요.' }
        ]
      },
      {
        title: '성조 부호와 변조 규칙',
        items: [
          { zh: '你好', pinyin: 'nǐ hǎo → ní hǎo', ko: '니 하오', meaning: '3성 + 3성', note: '3성이 연달아 오면 앞의 3성이 2성처럼 발음돼요.' },
          { zh: '不要', pinyin: 'bú yào', ko: '뿌 야오', meaning: '싫어요/하지 마요', note: '不(bù)는 4성 앞에서 bú(2성)로 바뀌어요.' },
          { zh: '一杯', pinyin: 'yì bēi', ko: '이 베이', meaning: '한 잔', note: '一(yī)는 4성 앞에서 yí, 1·2·3성 앞에서 yì로 바뀌어요.' },
          { zh: '汉语', pinyin: 'Hànyǔ', ko: '한 위', meaning: '중국어', note: '성조 부호는 a → o → e → i → u → ü 순서에서 먼저 오는 모음 위에 찍어요(iu·ui는 뒤 글자).' }
        ]
      }
    ],

    days: [
      {
        id: 'd1', title: '인사·기본 표현',
        items: [
          { id: 'z101', zh: '你好！', pinyin: 'nǐ hǎo', ko: '니 하오', meaning: '안녕하세요!', tip: '3성+3성이라 앞의 你는 2성처럼 ‘니’로 올려 읽어요.' },
          { id: 'z102', zh: '谢谢。', pinyin: 'xièxie', ko: '시에 시에', meaning: '감사합니다.', tip: '둘째 谢는 경성 — 짧고 가볍게.' },
          { id: 'z103', zh: '对不起。', pinyin: 'duìbuqǐ', ko: '뚜이 부 치', meaning: '죄송합니다.', tip: 'bu는 가운데에서 경성에 가깝게.' },
          { id: 'z104', zh: '我叫……。', pinyin: 'wǒ jiào ……', ko: '워 지아오 ……', meaning: '제 이름은 ……입니다.', tip: '叫 다음에 이름을 넣어요. “我叫민수”처럼.' },
          { id: 'z105', zh: '再见！', pinyin: 'zàijiàn', ko: '짜이 지엔', meaning: '안녕히 가세요 / 또 만나요!', tip: '헤어질 때 쓰는 인사. 明天见(míngtiān jiàn)은 ‘내일 봐요’.' }
        ]
      },
      {
        id: 'd2', title: '자기소개·숫자·가격',
        items: [
          { id: 'z201', zh: '我是韩国人。', pinyin: 'wǒ shì hánguórén', ko: '워 스 한 궈 런', meaning: '저는 한국 사람입니다.', tip: '是(shì)는 ‘~이다’. 韩国은 2성+2성으로 ‘한궈’.' },
          { id: 'z202', zh: '你会说英语吗？', pinyin: 'nǐ huì shuō yīngyǔ ma', ko: '니 후이 쒀 잉 위 마', meaning: '영어 할 줄 아세요?', tip: '문장 끝 吗(ma)만 붙이면 예/아니오 질문이 돼요.' },
          { id: 'z203', zh: '我不太会中文。', pinyin: 'wǒ bú tài huì Zhōngwén', ko: '워 부 타이 후이 중 원', meaning: '저는 중국어를 잘 못해요.', tip: '不는 4성 太 앞에서 bú(2성)로 변조.' },
          { id: 'z204', zh: '多少钱？', pinyin: 'duōshao qián', ko: '뚸 사오 치엔', meaning: '얼마예요?', tip: '쇼핑·택시에서 제일 많이 쓰는 질문.' },
          { id: 'z205', zh: '太贵了！', pinyin: 'tài guì le', ko: '타이 꾸이 러', meaning: '너무 비싸요!', tip: '太~了는 “너무 ~하다”. 便宜一点(piányi yìdiǎn)은 ‘좀 깎아 주세요’.' }
        ]
      },
      {
        id: 'd3', title: '공항·여행',
        items: [
          { id: 'z301', zh: '请问，机场在哪儿？', pinyin: 'qǐngwèn, jīchǎng zài nǎr', ko: '칭 원, 지 창 짜이 나르', meaning: '실례지만, 공항이 어디예요?', tip: '请问을 앞에 붙이면 공손한 질문이 돼요.' },
          { id: 'z302', zh: '我要去市中心。', pinyin: 'wǒ yào qù shì zhōngxīn', ko: '워 야오 취 스 중 신', meaning: '시내에 가고 싶어요.', tip: '要去는 ‘가고 싶다/갈 거다’.' },
          { id: 'z303', zh: '请给我一张票。', pinyin: 'qǐng gěi wǒ yì zhāng piào', ko: '칭 게이 워 이 장 피아오', meaning: '표 한 장 주세요.', tip: '一(yī)는 1성 张 앞에서 yì로 변조.' },
          { id: 'z304', zh: '这是我的护照。', pinyin: 'zhè shì wǒ de hùzhào', ko: '저 스 워 더 후 자오', meaning: '이건 제 여권이에요.', tip: '的(de)는 ‘~의’.' },
          { id: 'z305', zh: '行李在哪儿？', pinyin: 'xíngli zài nǎr', ko: '싱 리 짜이 나르', meaning: '짐이 어디에 있나요?', tip: '在哪儿는 ‘어디에 있어요?’.' }
        ]
      },
      {
        id: 'd4', title: '교통·길 찾기',
        items: [
          { id: 'z401', zh: '地铁站怎么走？', pinyin: 'dìtiě zhàn zěnme zǒu', ko: '띠 티에 잔 쩐 머 쩌우', meaning: '지하철역은 어떻게 가요?', tip: '怎么走는 ‘어떻게 가요?’.' },
          { id: 'z402', zh: '一直往前走。', pinyin: 'yìzhí wǎng qián zǒu', ko: '이 즈 왕 치엔 쩌우', meaning: '계속 앞으로 가세요.', tip: '一直은 ‘곧장/계속’, 往前走는 ‘앞으로 가다’.' },
          { id: 'z403', zh: '在左边。', pinyin: 'zài zuǒbian', ko: '짜이 쭤 비엔', meaning: '왼쪽에 있어요.', tip: '오른쪽은 在右边(zài yòubian).' },
          { id: 'z404', zh: '在这里停车。', pinyin: 'zài zhèlǐ tíngchē', ko: '짜이 저 리 팅 처', meaning: '여기서 차를 세워 주세요.', tip: '停车는 ‘차를 세우다’.' },
          { id: 'z405', zh: '到这儿要多久？', pinyin: 'dào zhèr yào duōjiǔ', ko: '따오 저르 야오 뚸 지우', meaning: '여기까지 얼마나 걸려요?', tip: '多久는 ‘얼마나 오래’.' }
        ]
      },
      {
        id: 'd5', title: '호텔',
        items: [
          { id: 'z501', zh: '我预订了房间。', pinyin: 'wǒ yùdìng le fángjiān', ko: '워 위 딩 러 팡 지엔', meaning: '방을 예약했어요.', tip: '了(le)는 완료를 나타내요.' },
          { id: 'z502', zh: '可以晚一点退房吗？', pinyin: 'kěyǐ wǎn yìdiǎn tuìfáng ma', ko: '커 이 완 이 디엔 뚜이 팡 마', meaning: '조금 늦게 체크아웃할 수 있나요?', tip: '可以~吗는 ‘~해도 되나요?’.' },
          { id: 'z503', zh: '请给我钥匙卡。', pinyin: 'qǐng gěi wǒ yàoshi kǎ', ko: '칭 게이 워 야오 스 카', meaning: '키카드 주세요.', tip: '钥匙는 ‘열쇠’, 卡는 ‘카드’.' },
          { id: 'z504', zh: '早餐几点开始？', pinyin: 'zǎocān jǐ diǎn kāishǐ', ko: '짜오 찬 지 디엔 카이 스', meaning: '아침 식사는 몇 시에 시작해요?', tip: '几点은 ‘몇 시’.' },
          { id: 'z505', zh: '房间里有Wi-Fi吗？', pinyin: 'fángjiān lǐ yǒu Wi-Fi ma', ko: '팡 지엔 리 요우 와이파이 마', meaning: '방에 와이파이가 있나요?', tip: '有는 ‘있다’, 没有는 ‘없다’.' }
        ]
      },
      {
        id: 'd6', title: '식당·카페',
        items: [
          { id: 'z601', zh: '请给我菜单。', pinyin: 'qǐng gěi wǒ càidān', ko: '칭 게이 워 차이 단', meaning: '메뉴판 주세요.', tip: '菜单(메뉴판)의 单은 ‘단’.' },
          { id: 'z602', zh: '这个很好吃！', pinyin: 'zhège hěn hǎochī', ko: '저 거 헌 하오 츠', meaning: '이거 정말 맛있어요!', tip: '好吃는 ‘맛있다’, 好喝는 ‘마시기 좋다’.' },
          { id: 'z603', zh: '我不要辣的。', pinyin: 'wǒ bú yào là de', ko: '워 부 야오 라 더', meaning: '매운 건 안 돼요(안 넣어 주세요).', tip: '辣는 ‘맵다’. 不要는 ‘원하지 않다’.' },
          { id: 'z604', zh: '请买单。', pinyin: 'qǐng mǎidān', ko: '칭 마이 단', meaning: '계산해 주세요.', tip: '结账(jiézhàng)도 ‘계산할게요’.' },
          { id: 'z605', zh: '一杯热咖啡，谢谢。', pinyin: 'yì bēi rè kāfēi, xièxie', ko: '이 베이 러 커 페이, 시에 시에', meaning: '따뜻한 커피 한 잔 주세요.', tip: '热는 ‘뜨겁다’, 冰는 ‘차갑다(얼음)’.' }
        ]
      },
      {
        id: 'd7', title: '비즈니스·업무',
        items: [
          { id: 'z701', zh: '这是我的名片。', pinyin: 'zhè shì wǒ de míngpiàn', ko: '저 스 워 더 밍 피엔', meaning: '이건 제 명함입니다.', tip: '名片은 ‘명함’.' },
          { id: 'z702', zh: '我们开会吧。', pinyin: 'wǒmen kāihuì ba', ko: '워 먼 카이 후이 바', meaning: '회의합시다.', tip: '吧(ba)는 ‘~합시다/~하자’ 권유.' },
          { id: 'z703', zh: '请把文件发给我。', pinyin: 'qǐng bǎ wénjiàn fā gěi wǒ', ko: '칭 바 원 지엔 파 게이 워', meaning: '서류를 저에게 보내 주세요.', tip: '把는 목적어를 동사 앞으로 끌어오는 표지.' },
          { id: 'z704', zh: '我能帮您什么？', pinyin: 'wǒ néng bāng nín shénme', ko: '워 넝 방 닌 션 머', meaning: '무엇을 도와드릴까요?', tip: '您(nín)은 你의 높임말.' },
          { id: 'z705', zh: '合作愉快！', pinyin: 'hézuò yúkuài', ko: '허 쭤 위 콰이', meaning: '협력해 주셔서 즐겁습니다!', tip: '거래·회의를 마칠 때 하는 인사.' }
        ]
      },
      {
        id: 'd8', title: '문제·비상·부탁',
        items: [
          { id: 'z801', zh: '请帮我一下。', pinyin: 'qǐng bāng wǒ yíxià', ko: '칭 방 워 이 시아', meaning: '좀 도와주세요.', tip: '一下는 ‘한 번/잠깐’.' },
          { id: 'z802', zh: '我不舒服。', pinyin: 'wǒ bù shūfu', ko: '워 뿌 슈 푸', meaning: '몸이 안 좋아요.', tip: '舒服는 ‘편안하다’.' },
          { id: 'z803', zh: '请叫救护车。', pinyin: 'qǐng jiào jiùhùchē', ko: '칭 지아오 지우 후 처', meaning: '구급차를 불러 주세요.', tip: '救护车는 ‘구급차’.' },
          { id: 'z804', zh: '我迷路了。', pinyin: 'wǒ mílù le', ko: '워 미 루 러', meaning: '길을 잃었어요.', tip: '迷路는 ‘길을 잃다’.' },
          { id: 'z805', zh: '请慢一点说。', pinyin: 'qǐng màn yìdiǎn shuō', ko: '칭 만 이 디엔 쒀', meaning: '조금 천천히 말해 주세요.', tip: '慢는 ‘느리다’, 一点은 ‘조금’.' }
        ]
      }
    ]
  };
})();
