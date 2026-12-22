# 구글 심사 제출 자료 (프로젝트 calenda-3d)

작성 2026-12-22. 콘솔에 붙여 넣을 문구와 영상 대본입니다.

## 순서

1. Search Console에서 `https://infgrp.github.io/` 소유 확인
2. 데이터 액세스에 `calendar.events.owned` 추가 → 고친 사이트 배포 → 연결 시험 → 옛 `calendar.events` 삭제
3. 브랜딩에서 앱 이름을 고치고 저장 → 브랜딩 인증 → 브랜딩 게시
4. 영상을 찍어 YouTube에 "일부 공개"로 올리기
5. 데이터 액세스에 사유와 영상 링크를 넣고 저장 → 인증 센터에서 제출

영상은 반드시 2번과 3번 뒤에 찍습니다. 동의 화면의 앱 이름과 권한이 제출 내용과 같아야 하기 때문입니다.

## 진행 기록 (2026-12-22)

- 끝남: Search Console 소유 확인(학교 계정, 저장소 `infgrp.github.io`의 `googlebba81d828161df87.html`, 지우지 말 것)
- 끝남: `calendar.events.owned` 추가, 고친 사이트 배포, 앱 이름 변경
- 막힘: 브랜딩 자동 인증. "홈페이지가 나에게 등록되어 있지 않다"고 나옴. 구글 안내대로 24시간 뒤(12월 23일 밤 이후) "문제 보기 → 문제를 해결함"으로 다시 요청
- 남음: 새 권한으로 연결 시험, 옛 `calendar.events` 삭제, 브랜딩 게시, 영상, 제출

## 브랜딩 값

| 칸 | 값 |
|---|---|
| 앱 이름 | `입체 달력 (3D Calendar)` |
| 홈페이지 | `https://infgrp.github.io/calendar-2027-3d/about.html` |
| 개인정보처리방침 | `https://infgrp.github.io/calendar-2027-3d/privacy.html` |
| 서비스 약관 | `https://infgrp.github.io/calendar-2027-3d/terms.html` |
| 승인된 도메인 | `infgrp.github.io` |

## 권한

`https://www.googleapis.com/auth/calendar.events.owned`

## 권한이 필요한 이유 (1000자 이내, 그대로 붙여 넣기)

```text
3D Calendar is a browser-based calendar. When the user clicks the "G" (Connect Google) button, the app uses calendar.events.owned on the user's primary calendar only:
- events.list: show the events of the year being viewed on the 3D month, week and year views.
- events.insert: save an event the user adds in the app.
- events.patch: update an event the user edits or drags to a new time.
- events.delete: remove an event the user deletes.

Narrower scopes are not enough. calendar.events.owned.readonly cannot save, edit or delete events, so two-way sync would break. calendar.app.created only covers secondary calendars made by the app, so the user's existing primary calendar events could not be shown or edited. We do not request calendar.events or calendar because we do not need shared calendars or calendar settings.

The app has no backend. Data goes directly between the browser and Google and is cached only in that browser.
```

## 영상 대본 (약 2~3분)

준비
- 크롬 창을 주소창이 보이게 띄우고 화면을 녹화합니다. 다른 탭과 알림은 닫습니다.
- 구글 계정 언어를 English로 바꿉니다. 동의 화면 왼쪽 아래에서도 바꿀 수 있습니다.
- 개인 일정이 찍히지 않도록 시험용 계정을 쓰고, 그 계정의 구글 캘린더에 `Team meeting` 일정을 하나 넣어 둡니다.
- 앱에서 이미 연결했다면 G 메뉴 → 연결 끊기를 누르고 시작합니다.
- 앱 화면이 한국어이므로 아래 영어 문장을 자막이나 음성으로 넣습니다.

| 장면 | 할 일 | 영어 자막 |
|---|---|---|
| 1 | 소개 페이지를 열고 개인정보처리방침 링크를 가리킨 뒤 앱 열기 | This is 3D Calendar, a web calendar. The home page links to our privacy policy. |
| 2 | G 구글 연결 단추 누르기 | The user clicks "G" to connect their own Google Calendar. |
| 3 | 로그인 창에서 계정 고르기 | The user signs in with Google. |
| 4 | 동의 화면에서 멈추고 주소창을 눌러 `client_id=1044847486245-…`가 보이게 하기 | The address bar shows our OAuth client ID. |
| 5 | 앱 이름과 권한 문구를 3초쯤 보여 준 뒤 허용 | The consent screen shows the app name and the only scope we request: calendar.events.owned. |
| 6 | 달력에 `Team meeting`이 나타난 모습 | READ: events from the primary calendar appear in the app. |
| 7 | 날짜를 눌러 `Demo event` 추가 → 구글 캘린더 탭에서 확인 | CREATE: an event added here is saved to Google Calendar. |
| 8 | 제목을 `Demo event 2`로 고치기 → 구글 캘린더 탭에서 확인 | UPDATE: edits are reflected in Google Calendar. |
| 9 | 그 일정 지우기 → 구글 캘린더 탭에서 확인 | DELETE: deleting the event removes it from Google Calendar. |
| 10 | G 메뉴 → 연결 끊기 | Disconnect revokes the token and clears cached Google events. |

경고 화면("Google hasn't verified this app")이 나오면 자르지 말고 그대로 찍고 계속 진행합니다. 심사 전에는 정상입니다.

YouTube 제목: `3D Calendar - OAuth scope demo (calendar.events.owned)`, 공개 범위: 일부 공개(Unlisted)
