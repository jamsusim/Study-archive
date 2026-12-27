# 영어 흘려듣기 TV

보고 싶은 영어 영상만 모아 둔 **우리 집 흘려듣기 TV**입니다. YouTube 홈 피드·추천·댓글 없이
한 개의 플레이어로만 재생하고, 정해진 시간대에만 볼 수 있으며, 하루 목표 60분 · 하루 최대 80분(1시간 20분)을 지켜 줍니다.
오늘 본 영상은 합산한 시간·단계([JD3]~[JD6])·별점·한마디·소감과 함께 **'📤 오늘 기록 포트폴리오에 저장'** 버튼을 누를 때만
독서·학습 포트폴리오(흘듣)로 갑니다(자동 저장 없음).

- 주소: https://jamsusim.github.io/Study-archive/english-listen/
- 같은 저장소의 다른 앱: [AI·코딩 놀이터](../ai-play/) · [기초 표현 스튜디오](../basic-studio/) · [한자 마스터](../hanja/) · [Study Hub](../doyeon-study/)
- 함께 쓰는 앱: [독서·학습 포트폴리오](https://jamsusim.github.io/reading-portfolio/)

## 영상 목록 (50편 · 모두 임베드 가능 확인)

| 분류 | 편수 | 단계 배지 | 대표 시리즈 |
|---|---:|---|---|
| JD3 시리즈 | 12 | `JD3 · 아침용` | Curious George, Ben and Holly, Clifford, Snoopy, Little Bear, Charlie and Lola, Puffin Rock, Octonauts, Peter Rabbit, Babar & Badou, Dumb Bunnies, Sheriff Labrador |
| 과학·탐구 | 12 | `JD4 추천` | Wild Kratts, SciShow Kids, Crash Course Kids, Nat Geo Kids, FreeSchool, TED-Ed |
| 스토리·리딩 | 8 | `JD4 추천` | Arthur, Liberty's Kids, Storyline Online, Vooks |
| 일상·재미 | 8 | `JD4 추천` | Bluey, Action Pack, Elena of Avalor, Vampirina, StoryBots, The Magic School Bus, Odd Squad |
| 도전용 (JD4~JD6) | 10 | `JD4 추천` · `JD5 도전` · `JD6 도전` | Ada Twist Scientist, Avatar: The Last Airbender, Pup Academy, The Smurfs, We Can Be Heroes, Moana, Frozen, How the Grinch Stole Christmas |

- 모든 영상은 YouTube oEmbed(제목·채널 확인, HTTP 200)와 IFrame 플레이어 준비(onReady, 오류 코드 없음)를
  거쳐 넣었습니다. 목록은 `assets/data.js`에 있고, 엄마 관리에서 영상을 더하거나 숨길 수 있습니다.
- 단계 배지는 JD3(아침밥 시간용 밝은 이야기), JD4(자연 속도·풍부한 어휘의 과학·모험·이야기),
  JD5·JD6(긴 호흡의 시리즈·영화 도전용)을 한눈에 보려고 붙였습니다.
  기본 비율은 JD3 12편 · JD4 29편 · JD5 8편 · JD6 1편입니다.

## 기능

- **한 개의 16:9 플레이어** — 기본 **`www.youtube.com`** + IFrame API(YouTube 프리미엄 로그인 쿠키를 써서 광고가 안 뜨게 · 엄마 관리에서 `youtube-nocookie.com` 프라이버시 모드로 바꿀 수 있음), `rel=0 · modestbranding=1 · playsinline=1 · iv_load_policy=3 · enablejsapi=1`.
  목록의 영상을 누르면 그 자리에서 재생하고, 화면 밖이면 플레이어로 부드럽게 올라옵니다.
- **유튜브 앱으로 열기 · 외부 시청 시간 기록** — 컨트롤 아래 **`▶ 유튜브 앱으로 열기`**(YouTube 앱에서 광고 없이 100% 재생)와 **`⏱ 외부 시청 시간 기록`**(누르면 시작 → `⏹ 끝내고 기록`을 누르면 실제로 흐른 시간이 오늘 흘려듣기에 더해짐).
- **자동 다음 영상 (기본 켜짐)** — 영상이 끝나면(`ENDED`) 지금 걸러진 목록의 다음 영상으로 바로 넘어가
  YouTube 추천 화면이 뜨지 않습니다. `이전` · `다음` · `반복 재생` · `시청 완료` 버튼이 플레이어 아래에 있습니다.
- **재생 가능 시간대 (기본 · Asia/Seoul 기기 시계)**
  - ☀️ 오전(아침밥 시간): `오전 06:00 ~ 오전 07:30`
  - 🌤️ 오후: `오전 11:00 ~ 오후 5:00`
  - 시간대 안: 플레이어 위 배너 오른쪽에 **`시간대 마감까지`(벽시계 · 예: 59분)** 를, 그 아래에 **`오늘 목표 60분 중 XX분 남음`** + 목표 막대를 보여 줍니다.
    (벽시계로 흐르는 시간대 마감과 실제로 본 재생 시간을 헷갈리지 않게 따로 보여 줍니다.)
  - 시간대 밖: 플레이어 위에 `지금은 쉬는 시간이에요 💤` 잠금 안내(예: `다음 열림: 🌤️ 오전 11:00`, 다음 열림 시각·남은 시간). 시간대가 끝나면 재생이 저절로 멈춥니다.
  - 시각 표기는 `00:00~11:59 → 오전 HH:MM`, `12:00~23:59 → 오후 H:MM` 으로 바르게 붙입니다(잠금 안내·배너·엄마 관리 시간표 미리보기 모두 같은 도우미 `ELCore.fmtKoreanTime` 사용).
  - 엄마 관리에서 시각·목표(기본 오전 20분 + 오후 40분 = **하루 60분**)를 바꾸고, `30분 열기 · 60분 열기 · 오늘 하루 열기 · 항상 열기 · 지금 다시 잠그기`로 임시 해제할 수 있습니다.
    목표·최대 값을 고치면 프리셋은 누르는 즉시, 입력칸은 저장(또는 닫기) 때 바로 저장되고 홈 화면에 반영됩니다(새로고침해도 유지 — 기본값 이전은 `configVer` 로 한 번만).
- **하루 최대 80분(1시간 20분)** — 열린 시간대여도 오늘 재생이 80분(기본)에 닿으면 저절로 멈추고 `오늘 1시간 20분 다 들었어요! 🎉 / 내일 또 만나요 🌙` 화면을 보여 줍니다. 엄마 관리에서 `+30분 더 열기`·`하루 최대 시간(분)`을 바꿀 수 있습니다.
- **오늘 목표·남은 시간** — 오늘 들은 시간, 목표 막대, 최근 7일 막대그래프. 재생 시간은 **YouTube IFrame API 가 `PLAYING(1)` 을 보고할 때만** 1초씩 셉니다(대기 -1 · 종료 0 · 일시정지 2 · 버퍼링 3 · 예약 5 · 카드만 누른 상태에서는 절대 세지 않음). 이벤트가 늦어도 1초마다 `getPlayerState()` 로 다시 확인하고, 5초마다 `localStorage` 에 저장합니다(`pagehide`·`visibilitychange` 에서도 저장).
- **살아 움직이는 재생 타이머** — 플레이어 아래에 **`오늘 실제 재생 00:00`** + 상태(`⏸ 대기 중` 회색 · `🟢 재생 기록 중` 초록 · `⏸ 일시정지`) + `이 영상 X분 XX초 · 오늘 최대 1시간 20분 중 X분 XX초 남음`.
- **평점·소감** — 영상이 끝나거나 `시청 완료`를 누르면 평점 패널이 펼쳐집니다. ⭐1~5 + 한마디(`재밌어!`, `또 보고 싶어`, `조금 어려워`, `쉬워`) + **`이 영상 어땠어? 한 줄 소감...`** 입력칸. 별점·한마디·소감은 누르면 바로 저장됩니다(포트폴리오로는 저장 버튼을 누를 때). 카드와 `오늘 본 영상`에 남고, 엄마 관리에서 모아 봅니다.
- **📚 포트폴리오 열기** — 저장 버튼 옆과 헤더에 바로가기 버튼. 누르면 포트폴리오의 **학습노트** 탭(`https://jamsusim.github.io/reading-portfolio/#study`)으로 바로 열립니다(학습노트 달력은 기본 접힘).
- **목록** — 분류 칩(`전체 · JD3 시리즈 · 과학·탐구 · 스토리·리딩 · 일상·재미 · 도전용 (JD4~JD6) · 내 추가 영상 · 안 본 영상`), 검색, `봤어요` 체크, `찜` 별표.
- **엄마 관리 (PIN 기본 `4788`)** — 임시 열기, 시간표·목표 수정, YouTube 주소/ID로 영상 추가(제목 자동 불러오기 — noembed → YouTube oEmbed → 직접 입력), 영상 숨기기·되살리기·삭제, 평점 모아보기, JSON 내보내기/가져오기(폰 ↔ 아이패드), PIN 변경, 오늘 타이머 초기화, 포트폴리오 연동 상태.
- **PWA** — 홈 화면에 추가하면 앱처럼 열리고(아이콘·`apple-mobile-web-app-title: 영어 흘려듣기 TV`), 서비스 워커로 오프라인에서도 화면이 뜹니다.

## 독서·학습 포트폴리오 기록 (저장 버튼)

같은 출처(`https://jamsusim.github.io`)의 `reading-portfolio` 와 `localStorage` 로 이어지고, 저장소가 분리된 곳(홈 화면 앱·인앱 브라우저)에서도 **`🔗 포트폴리오 열며 동기화`** URL 로 전달됩니다.

- **과목**: `흘려듣기` → reading-portfolio 학습 항목 **`흘듣`(흘려듣기)**, 영상 단계는 **`[JD3]`~`[JD6]` 칩**(책벌레 `[J4]` 칩과 같은 모양)으로 그려집니다.
- **하루 한 줄, 같은 id**: 기록 `id` 는 **`englisten-YYYY-MM-DD`** 입니다. 같은 날 다시 저장하면 새 줄이 아니라 그 줄이 새 합산 값으로 바뀝니다(중복 없음).
- **언제 보내나**: 자동으로 보내지 않습니다. **`📤 오늘 기록 포트폴리오에 저장`** 을 누르면 합산 미리보기(영상 수 · 총 시간 · `[JD]` 배지 · ⭐ · 한마디 · 소감)를 보여 주고, `✅ 이대로 저장` 을 눌러야 인박스(`readingPortfolio.externalInbox.v1`)에 들어갑니다. 1분 미만이면 `⚠️ 오늘 본 시간이 N초밖에 안 돼요` 경고가 뜹니다(2초 사고 탭이 가짜 '1분'으로 저장되지 않게).
- **합산**: 하루에 본 모든 영상의 초를 더해 분으로(`Math.round(총초/60)`) 씁니다. 예) 8분 20초 + 12분 25초 = **20분 45초 → `minutes: 21`**. 엄마 관리의 `⏱ 시간 수동 보정/추가` 로 빠진 시간을 더할 수 있습니다.
- **기록 모양** (`items` 가 구조화된 영상 목록 — reading-portfolio 가 칩·시간·별점·소감을 그립니다):
  ```json
  {
    "id": "englisten-2026-12-27",
    "date": "2026-12-27",
    "category": "흘려듣기",
    "title": "Curious George — Why do we brush our teeth? 외 1편",
    "minutes": 21,
    "totalSeconds": 1245,
    "score": 4.5,
    "memo": "오늘 본 영상 2편 · 총 20분 45초 재생 · 평균 ⭐4.5\n[JD3] Curious George — Why do we brush our teeth? — 8분 20초 · ⭐5 · 재밌어! · 소감: 상어 이름을 외웠어\n…",
    "sourceApp": "영어 흘려듣기 TV",
    "createdAt": "2026-12-27T07:10:00.000Z",
    "items": [
      { "level": "JD3", "title": "Curious George — Why do we brush our teeth?", "seconds": 500, "stars": 5, "reaction": "재밌어!", "note": "상어 이름을 외웠어" }
    ]
  }
  ```
- **추가로 넣은 것 (reading-portfolio v62)**: ① 같은 `extId` 를 다시 받으면 줄을 새로 만들지 않고 제자리에서 고침(내용이 같으면 건너뜀) ② `items` 로 `[JD3]` 칩 · 시간 · ⭐ · 한마디 · 소감 칩을 학습노트 카드에 그림 ③ `minutes` 가 h/m 입력칸에 채워짐.
- **분리된 저장소 대비**: `🔗 포트폴리오 열며 동기화` 링크는 `https://jamsusim.github.io/reading-portfolio/?importStudy=<base64url>#study` 로 기록을 주소에 담아 보냅니다(포트폴리오가 열면서 같은 `extId` 줄에 upsert).
- **상태 배지**: `✅ 포트폴리오에 저장됨` / `📨 저장됨 · 포트폴리오를 열면 반영돼요` / `오늘 기록할 흘려듣기가 아직 없어요`.
- **한계**: 포트폴리오의 구글 시트 동기화는 포트폴리오 앱이 다음에 저장할 때 함께 올라갑니다.

## 개인정보

- 공개 저장소에는 아이 이름·개인 기록이 없습니다. 영상 목록·빈 화면·코드뿐입니다.
- 시청 시간·평점·설정은 이 기기 `localStorage`(`englishListen.v1`)에만 저장되고 외부로 보내지 않습니다.
- 검색 페이지(`robots: noindex, nofollow`)로 두었고, 외부 분석 도구·광고·CDN 폰트를 쓰지 않습니다(YouTube 영상·썸네일, 제목 불러오기용 noembed 만 예외).

## 파일 구성

```
index.html               화면 뼈대
assets/styles.css        밝고 차분한 카드형 스타일 (모바일 우선)
assets/data.js           미리 골라 둔 영상 50편 (검증된 제목·채널·길이·분류·단계)
assets/core.js           핵심 계산 (시간대·남은 시간·주소 해석·포트폴리오 기록 모양·인박스/제자리 고치기)
assets/app.js            화면·플레이어·타이머·평점·엄마 관리
manifest.webmanifest     홈 화면 추가용
sw.js                    오프라인 캐시 (고칠 때 CACHE 의 v 숫자와 index.html 의 ?v= 를 함께 올리기)
icons/                   앱 아이콘 (make-icons.py 로 다시 만들기)
tests/run_ui_test.py     Playwright UI·연동 검사 (182개)
```

## 개발 메모

- 시험:
  `LD_LIBRARY_PATH=<chromium libs> python3 projects/study-archive/english-listen/tests/run_ui_test.py`
  (로컬 검사는 가짜 YouTube 플레이어로 재생 상태를 정확히 통제하고, `reading-portfolio/` 까지 같은 출처·분리 저장소(브리지 URL) 모두 확인)
  · 배포 뒤: `... run_ui_test.py --live https://jamsusim.github.io/Study-archive/english-listen/`
- 시각 미리보기: 주소에 `?previewTime=06:30` · `?previewTime=09:00` 을 붙이면 그 시각인 것처럼 시간대·남은 시간을
  미리 볼 수 있습니다(평소에는 붙이지 않으면 실제 기기 시계를 씁니다. 화면 위에 미리보기 안내가 뜹니다).
- 영상 ID 를 새로 넣을 때는 YouTube oEmbed(200) + IFrame 플레이어 onReady(오류 코드 없음)를 확인한 뒤 넣습니다.
  임베드가 막힌 영상은 `errorCode 150` 으로 실패합니다.
- 알려진 한계: YouTube 자체가 잠시 멈춘 화면에서 작은 추천·정보 표시를 잠깐 보여 줄 수 있습니다(웹 임베드로 100% 가릴 수 없음).
  아이폰 사파리는 첫 재생을 손가락으로 눌러야 하고, 자동 이어 재생이 막히면 플레이어의 ▶ 를 한 번 눌러야 합니다.
