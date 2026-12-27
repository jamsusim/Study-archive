# 오늘의 학습 홈

오늘의 미션·용돈 저금통·기분 다짐과 학습 웹앱 바로가기를 한곳에 모은 **우리집 학습 허브**입니다.
정적 PWA라서 아이폰·아이패드 사파리에서 **홈 화면에 추가**해 두면 앱처럼 열리고, 미션이나 앱을 누르면
확인창 없이 **원탭으로 바로** 해당 학습 웹앱이 열립니다.

- 주소: https://jamsusim.github.io/Study-archive/home/
- 파일: `index.html` · `manifest.json` · `sw.js` · `icons/` · `make-icons.py` (아이콘 다시 뽑기)

## 화면 구성

상단 탭 3개로 나뉩니다.

### 🎒 오늘의 홈 (기본)
- **오늘의 미션 7개** — 🎧 영어 흘려듣기 1시간 · 📖 영어 집중듣기·책읽기 · 📚 한글책 읽기 1시간 · 🧮 수학 연산·진단 1회 · 📚 교과서 복습/한자 10분 · 🤖 AI·코딩 놀이터 · 💪 운동·스트레칭.
  위쪽 진행판에는 오늘 완료 수(0/7)·로켓 트랙·별 7개가 차례로 차고, 7개를 다 하면 오늘의 도장이 찍힙니다.
  지난 날 도장 수와 연속 달성 일수도 함께 셉니다.
- **💰 용돈 저금통** — 미션 1개당 100원, 7개 올클리어 보너스 +300원 = 하루 최대 **1,000원**.
  오늘 모은 돈과 지금까지 **받을 저금통**(정산 전 누적)을 보여 줍니다.
  `엄마 정산 (금액)` → `금액 줬어요 (확인)` / `취소` 2번 탭으로 정산합니다.
- **오늘의 기분** 이모지 6개 · **오늘의 한 줄 다짐** 입력.
- **바로 열기 · 내 공부 앱** — `전체 앱` 탭에서 ‘아이용’으로 체크한 앱만 현재 순서대로 카드로 모입니다.
  카드는 모두 같은 창에서 그대로 열리는 일반 링크(`target="_blank"` 없음)라 뒤로 가기로 홈에 돌아옵니다.
- 피클 앱 안에서만 열리는 미니앱(꿈 보드·만다라트 등)은 깨진 버튼을 두지 않고 안내 문구로만 적어 둡니다.

### 👩 엄마용
- Study Hub (자격증·중국어) · 학습 자료실 · 잠수네 백업 드라이브 · 깃허브 전체 목록 링크.

### 📚 전체 앱
- 학습 웹앱 10개 목록. 앱마다 **아이용** 체크박스와 **▲/▼ 순서 이동** 버튼이 있고,
  누르는 즉시 이 기기의 `localStorage`에 저장됩니다. (기본 아이용: 독서·학습 포트폴리오, 영어 흘려듣기 TV,
  수학 연산·진단테스트, 교과서 복습, 한자 급수 연습, 기초 표현 스튜디오, AI·코딩 놀이터 7개)

| 앱 | 주소 |
| --- | --- |
| 독서·학습 포트폴리오 | https://jamsusim.github.io/reading-portfolio/ |
| 영어 흘려듣기 TV | https://jamsusim.github.io/Study-archive/english-listen/ |
| 수학 연산·진단테스트 | https://jamsusim.github.io/math/ |
| 교과서 복습 (초4~중3) | https://jamsusim.github.io/textbook/ |
| 한자 급수 연습 | https://jamsusim.github.io/Study-archive/hanja/ |
| 기초 표현 스튜디오 | https://jamsusim.github.io/Study-archive/basic-studio/ |
| AI·코딩 놀이터 | https://jamsusim.github.io/Study-archive/ai-play/ |
| 학습 자료실 | https://jamsusim.github.io/Study-archive/ |
| Study Hub (자격증·중국어) | https://jamsusim.github.io/Study-archive/doyeon-study/ |
| 백업 드라이브 | https://drive.google.com/drive/folders/1S9CHtJs3t0IA8ws3t167c6FOuOJYUauF |

## 홈 화면에 추가 (아이폰·아이패드)

1. 사파리에서 https://jamsusim.github.io/Study-archive/home/ 을 연다.
2. 아래 **공유** 버튼 → **홈 화면에 추가** → 이름 `학습 홈` 확인 → **추가**.
3. 홈 화면의 🚀 로켓 아이콘을 누르면 주소창 없는 앱 화면으로 열립니다.
   (안드로이드 크롬은 메뉴 ⋮ → `앱 설치` 또는 `홈 화면에 추가`.)

## 저장되는 것

모두 이 기기 브라우저의 `localStorage`에만 저장됩니다(키 앞글자 `studyHome.v1.`). 서버로 아무것도 보내지 않습니다.

- 미션 체크 · 도장 · 기분 · 한 줄 다짐: 날짜별로 저장(자정이 지나면 새 날짜로 자동 전환)
- 저금통 정산 누적(`paidOut`)
- 아이용 체크(`kid.<앱ID>`) · 앱 순서(`order`)

## PWA·업데이트

- `manifest.json` — 이름 `오늘의 학습 홈`, 짧은 이름 `학습 홈`, `display: standalone`, 아이콘 192·512·maskable·SVG.
- `sw.js` — 캐시 이름 `study-home-v1`. 화면(navigate)은 **네트워크 우선**(새 파일을 먼저 받고, 오프라인이면 캐시로 열기),
  아이콘·매니페스트는 **캐시 먼저 + 뒤에서 갱신**.
- `index.html`·`manifest.json`·`sw.js`를 고쳐 올릴 때는 `sw.js`의 `CACHE` 이름 끝 숫자를 올려 주세요(`study-home-v2` …).
- 검색엔진에는 잡히지 않도록 `robots: noindex, nofollow`를 넣었습니다.

## 아이콘 다시 만들기

```bash
python3 home/make-icons.py
```

`icons/icon.svg`(둥근 모서리)를 원본으로 192·512 PNG, maskable 512, apple-touch-icon 180을 다시 그립니다.
(필요: Python + Playwright Chromium)

## 개인정보 규칙

- 이 폴더에는 개인 기록이나 아이 본명이 들어 있지 않습니다. 화면·코드·주석·문서 어디에도 중립 표현(`오늘의 학습 홈`, `우리집 학습 허브`, `아이용`)만 씁니다.
- `home/` 폴더 바깥의 다른 앱 폴더는 건드리지 않습니다.
