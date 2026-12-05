# Meta Quest 앱 규칙 요약 (2026-12-05에 developers.meta.com에서 읽음)

원문을 옮기지 않고 이 앱에 필요한 것만 우리 말로 적었다. 숫자는 각 쪽에서 확인한 것.

## 앱으로 묶기 (PWA → APK)
- 지금 방식은 Meta판 Bubblewrap: `npm install --global @meta-quest/bubblewrap-cli` → `bubblewrap init --manifest=<https 매니페스트 주소> --metaquest` → `bubblewrap build` → `adb install app-release-signed.apk`. 예전 `ovr-platform-util create-pwa`가 아님. (web/pwa-packaging)
- 처음 실행 때 JDK 17과 Android 명령줄 도구를 스스로 받는다. Node 18 이상.
- 앱 방식: `2D`(창) 또는 `immersive`(켜자마자 WebXR). immersive는 `twa-manifest.json`의 `horizonOSAppMode`.
- 서명 키의 SHA-256을 `bubblewrap fingerprint add`로 넣고, 만들어진 `assetlinks.json`을 서버의 `/.well-known/assetlinks.json`에 올려야 한다. 이게 틀리면 immersive 앱은 아예 안 켜진다.
- `build.gradle`의 targetSdk는 34, `jcenter()`는 `mavenCentral()`로.
- immersive 앱은 첫 화면 없이 페이지가 뜨자마자 `requestSession`을 부른다. 앱 아이콘을 누른 것이 사용자 동작으로 쳐진다. PWA 안인지는 `window.getDigitalGoodsService`가 있는지로 본다. (web/pwa-webxr)
- 매니페스트는 https로 열려야 하고 `start_url`은 `scope` 안. (web/pwa-overview-gs)

## 화면 배치
- 오래 보는 메뉴와 창은 0.5 m보다 가깝게 두지 않는다. 1 m가 편하다는 보고가 많다. (design/display)
- 혼합현실에서 물체는 대략 1 m, 시선보다 조금 아래. 손과 컨트롤러를 둘 다 쓰면 창은 약 70 cm, 잡아서 옮기는 손잡이를 준다. 직접 손으로 누를 창은 약 45 cm. (design/mr-design-guideline)
- 글은 사용자를 향하게(빌보드), 멀어지면 각도 크기를 유지하도록 키우는 방법을 권한다.
- 머리에 붙은 HUD는 패스스루에서 쉽게 피곤하다.
- 창 아래 가운데에 잡는 막대(Control Bar)를 두고, 모서리나 막대를 잡아 옮긴다. (design/panels)

## 글자, 버튼, 색
- 글자 크기(dp): 제목1 32/36, 제목2 24/28, 제목3 20/24, 본문1 14/20, 본문2 11/16. 이탤릭은 몰입 화면에서 잘 안 보여 쓰지 않는다. 몰입 화면 아이콘은 채운(filled) 아이콘. (design/fonts-icons)
- 눌리는 곳은 최소 48×48 dp, 손 추적까지 생각하면 주요 버튼 60×60. (design/buttons, design/pwa)
- 대비 4.5:1(본문), 3:1(제목과 버튼 배경). 순백 #FFFFFF와 순흑 #000000 대신 밝은/어두운 회색, 밝은 배경은 #DADADA보다 밝지 않게. (design/pwa)
- 버튼 종류: primary, secondary, borderless, destructive. 라벨은 되도록 한 단어.
- 부품 모음: Figma와 Unity용 Meta Horizon OS UI Set. 웹은 Meta의 Immersive Web SDK가 `@pmndrs/uikit` + horizon 부품을 기본으로 쓴다 (`meta/immersive-web-sdk`, `DEFAULT_UIKITML_KIT = 'horizon'`).
