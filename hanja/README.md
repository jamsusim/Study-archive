# 어문회 준5급·6급 한자 마스터

한국어문회 제116회 한자능력검정시험 **준5급**(2027-02-27)을 준비하는 정적 학습 웹앱입니다.
8급 50자, 준7급 50자, 7급 50자, 준6급 75자, 6급 75자, 준5급 100자 — 모두 **400자**를 그림 연상, SVG 도해, 기출 유형 퀴즈, 십자 격자 쓰기로 익힙니다.

## 핵심 기능

- **한자 도감 400자**: 한자·대표 훈음·부수·총획·급수·쓰기 대상 여부, 부수 분해, 이야기, SVG 그림 도해, 활용 한자어 2~3개.
- **오늘의 10분 미션**: 6급 복습 5자 + 준5급 신출 3자 + 기출 퀴즈 10문항 + 쓰기 3자.
- **기출 유형 퀴즈**: ① 훈·음 ② 한자어 독음 ③ 뜻풀이 ④ 반의자·유의자 ⑤ 부수·장단음·동음이의어.
- **실전 모의고사**: 25문항 / 50문항 자동 채점, 70% 합격 기준, 유형별 점수, 오답 노트와 오답 다시 풀기.
- **쓰기 연습**: 준6급까지 225자 대상, 십자(+) 격자 Canvas, 연한 따라쓰기 가이드, 터치·애플펜슬 지원.\n  - iOS Safari 스크롤 흔들림 방지: `touch-action:none`·`overscroll-behavior:none`·`-webkit-user-select:none`·`-webkit-touch-callout:none`, `touchstart`/`touchmove` non-passive `preventDefault()`, 단일 `activePointerId`, `pointercancel`/`lostpointercapture` 즉시 종료.\n  - 모바일 390px에서 격자 칸 약 357×357px 정사각형.
- **자동 학습 타이머**: 화면을 보고 학습하는 동안 자동 누적, 탭이 숨겨지거나 앱을 닫으면 멈춤.
- **학습기록하기**: 이용시간과 오늘 정답률은 자동으로 채워지고, 내 점수(자가평가)와 한 줄 소감을 저장.
  - 앱 자체 기록(`localStorage`)과
  - `reading-portfolio` v60 수신 브릿지용 `localStorage['readingPortfolio.externalInbox.v1']` 배열에 함께 추가
  - 저장 후 **포트폴리오에서 확인하기**(`https://jamsusim.github.io/reading-portfolio/?importStudy=1#portfolio`) 버튼 제공

## 데이터 기준

- 8급 50 · 준7급(7급Ⅱ) 50 · 7급 50 · 준6급(6급Ⅱ) 75 · 6급 75 · 준5급(5급Ⅱ) 100 = 400자
- 쓰기 배정한자 225자 = 8급~준6급
- 훈음·부수·총획: 한국어문회 배정한자 기준을 옮긴 공개 데이터셋(`rycont/hanja-grade-dataset`, 한국어문회 배정한자 원자료 기반)을 사용하고, 훈음 표기·장단음 표시는 공개 급수표와 대조했습니다.
- 이야기·부수 분해·활용 한자어·SVG 그림 도해는 학습용으로 재구성한 연상 자료입니다. 실제 어원과 세부 글자풀이는 사전에 따라 조금 다를 수 있어요.
- 개인정보(학생 이름·학교 등)는 코드와 UI에 넣지 않았습니다.

## 파일 구성

```
index.html            화면 뼈대
styles.css            한지·먹빛 테마와 반응형 스타일
data.js              400자 학습 데이터 (window.HANJA_DATA)
diagrams.js          부수·뜻을 그림으로 잇는 SVG 연상 도해
quiz.js              기출 유형 문항·일일 미션·모의고사 생성기
app.js               타이머·미션·도감·모의고사·쓰기·기록 UI
sw.js                오프라인 캐시 (network-first)
manifest.webmanifest PWA 매니페스트
icons/               앱 아이콘
```

## 확인된 동작

- GitHub Pages: `https://jamsusim.github.io/Study-archive/hanja/`
- 모바일(iPhone 390×844) · 데스크톱(1024×900) 헤드리스 브라우저 검증: 콘솔 오류 0
- 미션 4단계 완주 → 자동 타이머 → 학습기록 저장 → `readingPortfolio.externalInbox.v1` 확인
- 25문항 모의고사 채점 → 오답 노트 저장, 400자 도감 검색·상세 시트, Canvas 필기·되돌리기·완료
