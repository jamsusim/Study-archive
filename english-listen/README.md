# 영어 흘려듣기 TV

보고 싶은 영어 영상만 모아 둔 **우리 집 흘려듣기 TV**입니다. YouTube 홈 피드·추천·댓글 없이
한 개의 플레이어로만 재생하고, 정해진 시간대에만 볼 수 있으며, 남은 시간과 오늘 목표를 보여 주고,
본 영상·재생 시간·별점을 독서·학습 포트폴리오에 자동으로 담아 줍니다.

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

- **한 개의 16:9 플레이어** — `youtube-nocookie.com` + IFrame API, `rel=0 · modestbranding=1 · playsinline=1 · iv_load_policy=3`.
  목록의 영상을 누르면 그 자리에서 재생하고, 화면 밖이면 플레이어로 부드럽게 올라옵니다.
- **자동 다음 영상 (기본 켜짐)** — 영상이 끝나면(`ENDED`) 지금 걸러진 목록의 다음 영상으로 바로 넘어가
  YouTube 추천 화면이 뜨지 않습니다. `이전` · `다음` · `반복 재생` · `시청 완료` 버튼이 플레이어 아래에 있습니다.
- **재생 가능 시간대 (기본 · Asia/Seoul 기기 시계)**
  - ☀️ 오전(아침밥 시간): `오전 06:00 ~ 오전 07:30`
  - 🌤️ 오후: `오전 11:00 ~ 오후 5:00`
  - 시간대 안: 플레이어 위 배너에 `오전/오후 시간 · 남은 가능 시간(실시간)`과 `오늘 목표 중 남은 시간` + 목표 막대.
  - 시간대 밖: 플레이어 위에 `지금은 쉬는 시간이에요 💤` 잠금 안내(예: `다음 열림: 🌤️ 오전 11:00`, 다음 열림 시각·남은 시간). 시간대가 끝나면 재생이 저절로 멈춥니다.
  - 시각 표기는 `00:00~11:59 → 오전 HH:MM`, `12:00~23:59 → 오후 H:MM` 으로 바르게 붙입니다(잠금 안내·배너·엄마 관리 시간표 미리보기 모두 같은 도우미 `ELCore.fmtKoreanTime` 사용).
  - 엄마 관리에서 시각·목표(기본 오전 20분 + 오후 30분 = 하루 50분)를 바꾸고, `30분 열기 · 60분 열기 · 오늘 하루 열기 · 항상 열기 · 지금 다시 잠그기`로 임시 해제할 수 있습니다.
- **오늘 목표·남은 시간** — 오늘 들은 시간, 목표 막대, 최근 7일 막대그래프. 재생(`PLAYING`) 중에만 1초씩 셉니다(일시정지·버퍼링 제외).
- **평점** — 영상이 끝나거나 `시청 완료`를 누르면 평점 패널이 펼쳐집니다. ⭐1~5 + 한마디(`재밌어!`, `또 보고 싶어`, `조금 어려워`, `쉬워`) + 한 줄 메모. 카드와 `오늘 본 영상`에 별점이 남고, 평점이 높은순으로 엄마 관리에서 모아 봅니다.
- **목록** — 분류 칩(`전체 · JD3 시리즈 · 과학·탐구 · 스토리·리딩 · 일상·재미 · 도전용 (JD4~JD6) · 내 추가 영상 · 안 본 영상`), 검색, `봤어요` 체크, `찜` 별표.
- **엄마 관리 (PIN 기본 `4788`)** — 임시 열기, 시간표·목표 수정, YouTube 주소/ID로 영상 추가(제목 자동 불러오기 — noembed → YouTube oEmbed → 직접 입력), 영상 숨기기·되살리기·삭제, 평점 모아보기, JSON 내보내기/가져오기(폰 ↔ 아이패드), PIN 변경, 오늘 타이머 초기화, 포트폴리오 연동 상태.
- **PWA** — 홈 화면에 추가하면 앱처럼 열리고(아이콘·`apple-mobile-web-app-title: 영어 흘려듣기 TV`), 서비스 워커로 오프라인에서도 화면이 뜹니다.

## 독서·학습 포트폴리오 자동 기록

같은 출처(`https://jamsusim.github.io`)의 `reading-portfolio` 와 `localStorage` 로 이어집니다.

- **과목**: `흘려듣기` → reading-portfolio 학습 항목 **`흘듣`(흘려듣기)**. (reading-portfolio 의 `extCategoryId` 가 `흘려듣기|흘듣` 를 `흘듣` 으로 잇습니다.)
- **하루 한 줄, 같은 id**: 기록 `id` 는 **`englisten-YYYY-MM-DD`** 입니다. 같은 날은 늘 같은 id라서 평점을 바꾸면 새 줄이 생기지 않고 그 줄이 그 자리에서 바뀝니다.
- **처음 기록**: reading-portfolio 공식 브릿지 인박스 `readingPortfolio.externalInbox.v1` 에 넣습니다. 포트폴리오를 열면(또는 열려 있으면 바로) 학습노트로 들어갑니다.
  ```json
  {
    "id": "englisten-2026-12-27",
    "date": "2026-12-27",
    "category": "흘려듣기",
    "title": "Curious George — Why do we brush our teeth? 외 2편",
    "minutes": 42,
    "score": 4.5,
    "memo": "오늘 본 영상 3편 · 총 42분 10초 재생\n• Curious George — Why do we brush our teeth? (⭐5 · 재밌어!) — 12분\n• …",
    "sourceApp": "영어 흘려듣기 TV",
    "createdAt": "2026-12-27T07:10:00.000Z"
  }
  ```
- **이미 들어간 줄 고치기**: 포트폴리오 저장소(`readingPortfolio.profiles.v1` 활성 프로필의 `study` 배열, 그리고 미러 `readingPortfolio.v1`)에서 같은 `extId` 줄을 찾아 `minutes · memo · title · score · category('흘듣')` 를 제자리에서 고칩니다(updatedAt 도 함께 맞춰 미러가 되돌리지 않게 합니다). reading-portfolio 코드는 건드리지 않았습니다.
- **언제 보내나**: 일시정지 · 영상 끝 · `시청 완료` · `봤어요` · 평점 저장/변경 · 90초마다 재생 중 · 페이지를 숨기거나 닫을 때.
- **상태 배지**: `✅ 포트폴리오에 자동 기록됨 · 방금 전` / `📨 포트폴리오로 보냄 · 포트폴리오를 열면 반영돼요` / `오늘 기록할 흘려듣기가 아직 없어요`.
- **한계**: 포트폴리오의 구글 시트 동기화는 포트폴리오 앱이 다음에 저장할 때 함께 올라갑니다. 포트폴리오 탭을 열어 둔 채 이 앱에서 기록하면, 그 탭에서는 새로고침(또는 다시 보기) 뒤에 보입니다.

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
tests/run_ui_test.py     Playwright UI·연동 검사 (122개)
```

## 개발 메모

- 시험:
  `LD_LIBRARY_PATH=<chromium libs> python3 projects/study-archive/english-listen/tests/run_ui_test.py`
  (로컬에서 `reading-portfolio/` 까지 같은 출처로 열어 인박스 → 학습노트 → 평점 수정까지 확인)
  · 배포 뒤: `... run_ui_test.py --live https://jamsusim.github.io/Study-archive/english-listen/`
- 시각 미리보기: 주소에 `?previewTime=06:30` · `?previewTime=09:00` 을 붙이면 그 시각인 것처럼 시간대·남은 시간을
  미리 볼 수 있습니다(평소에는 붙이지 않으면 실제 기기 시계를 씁니다. 화면 위에 미리보기 안내가 뜹니다).
- 영상 ID 를 새로 넣을 때는 YouTube oEmbed(200) + IFrame 플레이어 onReady(오류 코드 없음)를 확인한 뒤 넣습니다.
  임베드가 막힌 영상은 `errorCode 150` 으로 실패합니다.
- 알려진 한계: YouTube 자체가 잠시 멈춘 화면에서 작은 추천·정보 표시를 잠깐 보여 줄 수 있습니다(웹 임베드로 100% 가릴 수 없음).
  아이폰 사파리는 첫 재생을 손가락으로 눌러야 하고, 자동 이어 재생이 막히면 플레이어의 ▶ 를 한 번 눌러야 합니다.
