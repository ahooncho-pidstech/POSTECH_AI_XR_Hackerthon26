#!/usr/bin/env bash
# Crystal XR → Meta Quest 앱(APK). Meta가 지금 안내하는 방식(Bubblewrap, 몰입형 PWA)으로 만든다. Mac/Linux.
#
#   xr/apk/build_apk.sh <주소> [APP_TOKEN] [버전번호]   (버전만 줄 때는 토큰 자리에 "")
#   제출용) xr/apk/build_apk.sh ahooncho-pidstech.github.io/POSTECH_AI_XR_Hackerthon26 "" 2
#           화면은 GitHub Pages, AI 서버는 Hugging Face Space (docs/DEPLOY.md). 토큰을 넣지 않는다.
#           assetlinks.json은 주소 뿌리(https://ahooncho-pidstech.github.io/.well-known/)에 있어야 한다: 끝에 안내가 나온다.
#   개인 서버) xr/apk/build_apk.sh my-mac.tailXXXX.ts.net   (주소에 경로가 없으면 .env의 APP_TOKEN을 넣는다)
#
# 공개 주소는 ngrok 무료 주소를 쓰면 안 된다: 브라우저처럼 보이는 요청에 ngrok 경고 페이지(HTML)를 주는데,
# Quest가 /.well-known/assetlinks.json 을 그렇게 받아 확인에 실패하고 앱을 바로 닫는다 (2026-12-06 실기기 확인).
# 대신 Tailscale Funnel(무료, 경고 페이지 없음, 주소 고정): tailscale funnel --bg 8000
# 확인: curl -s -A "Mozilla/5.0" https://<주소>/.well-known/assetlinks.json 이 JSON이어야 한다.
#
# 처음 한 번:
#   npm install --global @meta-quest/bubblewrap-cli
#   (bubblewrap을 처음 실행하면 JDK 17과 Android SDK를 받을지 묻는다: 모두 Y)
#
# 하는 일:
#   1) xr/apk/build/twa-manifest.json 작성: 시작 주소 /quest/, 몰입형(immersive), 마이크 허용, Quest용
#   2) 서명 키가 없으면 만든다 (xr/apk/build/crystal.keystore, 커밋 안 됨. 잃어버리면 앱을 지우고 다시 설치)
#   3) bubblewrap update → Meta 문서대로 targetSdk 34, jcenter → mavenCentral → bubblewrap build
#   4) 서명 키 지문으로 xr/apk/assetlinks.json 작성: 서버가 /.well-known/assetlinks.json 으로 내보낸다.
#      몰입형 앱은 이 확인이 실패하면 실행되지 않는다. 서버를 다시 켤 필요는 없다(요청마다 파일을 읽음).
# 결과: xr/apk/crystal-xr.apk → adb install -r xr/apk/crystal-xr.apk
#
# APK는 화면 주소를 여는 껍데기다. 개인 서버로 만들면 노트북 서버와 공개 주소가 켜져 있어야 하고,
# 제출용(GitHub Pages)으로 만들면 화면은 늘 열리고 AI 서버가 잠들어도 기본 구조는 그대로 보인다.
# 토큰을 넣으면 APK 안 시작 주소에 들어가므로, 토큰이 든 APK는 팀 밖에 나눠 주지 않는다.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
site="${1:?주소를 주세요 (예: ahooncho-pidstech.github.io/POSTECH_AI_XR_Hackerthon26 또는 my-mac.tailXXXX.ts.net)}"
token="${2:-}"
site="${site#http://}"; site="${site#https://}"; site="${site%/}"
domain="${site%%/*}"
path=""; [ "$site" != "$domain" ] && path="/${site#*/}"      # GitHub Pages 프로젝트 주소면 /저장소이름
# 개인 서버(경로 없는 주소)에서 토큰을 안 주면 저장소의 .env에서 APP_TOKEN을 읽는다
envf="$here/../../.env"
if [ -z "$token" ] && [ -z "$path" ] && [ -f "$envf" ]; then
  token="$( (grep -E '^[[:space:]]*APP_TOKEN[[:space:]]*=' "$envf" | tail -1 || true) | sed -E 's/^[^=]*=[[:space:]]*//; s/[[:space:]]*$//; s/^["'\'']//; s/["'\'']$//')"
  [ -n "$token" ] && echo ".env의 APP_TOKEN을 씁니다 (${#token}자)."
fi
[ -n "$token" ] || echo "알림: APP_TOKEN이 없습니다. 토큰 없이 만듭니다 (서버 .env에도 APP_TOKEN이 없어야 AI가 동작합니다)."
version="${3:-1}"
package="${PACKAGE:-com.crystalxr.amse208}"
pass="${KEYSTORE_PASSWORD:-crystalxr-key}"     # 팀 안에서만 쓰는 시연용 키. 바꾸려면 KEYSTORE_PASSWORD=...
command -v bubblewrap >/dev/null || { echo "bubblewrap이 없습니다: npm install --global @meta-quest/bubblewrap-cli"; exit 1; }

root="https://$domain"                            # assetlinks.json은 여기(주소 뿌리)에 있어야 한다
base="$root$path"                                # 화면 파일이 있는 곳
start="$path/quest/index.html?app=1"             # app=1: 앱이면 버튼 없이 바로 XR로 (index.js)
[ -n "$token" ] && start="$start&token=$token"

if [ -z "$path" ]; then
  curl -fsS -H 'ngrok-skip-browser-warning: 1' "$base/api/health" >/dev/null \
    || echo "경고: $base/api/health 에 접속할 수 없습니다. 서버와 공개 주소(Tailscale Funnel)가 켜져 있는지 확인하세요."
else
  curl -fsS "$base/config.js" | grep -q "api: 'https" \
    || echo "경고: $base/config.js 에 AI 서버 주소가 없습니다. GitHub 저장소 설정의 Variables에 CX_API_URL을 넣고 Pages를 다시 배포하세요 (docs/DEPLOY.md)."
fi

# 아이콘은 이 컴퓨터에서 바로 준다: bubblewrap이 ngrok 주소로 받으면 ngrok 안내 페이지(HTML)가 와서
# "invalid Content-Type text/html"로 멈추는 일이 있었다 (서버가 꺼졌거나 ngrok 무료 경고 페이지)
web="$(cd "$here/../web" && pwd)"; iport=8765
python3 -m http.server "$iport" --bind 127.0.0.1 --directory "$web" >/dev/null 2>&1 & icons_pid=$!
trap 'kill $icons_pid 2>/dev/null' EXIT
sleep 1
ibase="http://127.0.0.1:$iport"
curl -fsS -o /dev/null "$ibase/icons/icon-512.png" || { echo "아이콘을 이 컴퓨터에서 줄 수 없습니다 ($web/icons)."; exit 1; }
ct="$(curl -sI "$base/icons/icon-512.png" | awk -F': ' 'tolower($1)=="content-type"{print $2}' | tr -d '\r')"
al="$(curl -s -A 'Mozilla/5.0 (Linux; Android 12) Chrome/120' "$root/.well-known/assetlinks.json" | head -c 1)"
[ "$al" = "[" ] || [ ! -f "$here/assetlinks.json" ] || echo "경고: 브라우저로 보면 $root/.well-known/assetlinks.json 이 JSON이 아닙니다 (ngrok 무료 경고 페이지?). 이러면 Quest에서 앱이 열리자마자 닫힙니다."
[ "$ct" = "image/png" ] || echo "경고: $base 가 그림 대신 '$ct'를 돌려줍니다. 서버와 공개 주소(Tailscale Funnel)가 켜져 있는지 확인하세요 (APK는 만들어지지만 실행하려면 필요)."

work="$here/build"; mkdir -p "$work"
ks="$work/crystal.keystore"
if [ ! -f "$ks" ]; then
  keytool -genkeypair -keystore "$ks" -alias crystal -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$pass" -keypass "$pass" -dname "CN=Crystal XR, O=POSTECH AMSE208, C=KR" >/dev/null
  echo "서명 키를 만들었습니다: $ks"
fi
fp="$(keytool -list -v -keystore "$ks" -alias crystal -storepass "$pass" | awk '/SHA256:/{print $2; exit}')"

cat > "$work/twa-manifest.json" <<JSON
{
  "packageId": "$package",
  "host": "$domain",
  "name": "Crystal XR",
  "launcherName": "Crystal XR",
  "display": "standalone",
  "themeColor": "#101114",
  "navigationColor": "#101114",
  "backgroundColor": "#101114",
  "enableNotifications": false,
  "enableMicrophone": true,
  "startUrl": "$start",
  "iconUrl": "$ibase/icons/icon-512.png",
  "maskableIconUrl": "$ibase/icons/icon-maskable-512.png",
  "splashScreenFadeOutDuration": 300,
  "signingKey": { "path": "$ks", "alias": "crystal" },
  "appVersionCode": $version,
  "appVersionName": "1.0.$version",
  "shortcuts": [],
  "generatorApp": "bubblewrap-cli",
  "webManifestUrl": "$ibase/quest/manifest.webmanifest",
  "fallbackType": "customtabs",
  "features": {},
  "enableSiteSettingsShortcut": false,
  "isChromeOSOnly": false,
  "isMetaQuest": true,
  "horizonOSAppMode": "immersive",
  "minSdkVersion": 23,
  "orientation": "landscape",
  "fingerprints": [{ "name": "crystal", "value": "$fp" }],
  "additionalTrustedOrigins": [],
  "retainedBundles": []
}
JSON

cd "$work"
bubblewrap update --skipVersionUpgrade
# 처음 실행하면 bubblewrap은 JDK·Android SDK 설치만 하고 프로젝트를 만들지 않은 채 끝날 수 있다: 한 번 더 부른다
[ -f app/build.gradle ] || bubblewrap update --skipVersionUpgrade
[ -f app/build.gradle ] || { echo "Android 프로젝트가 만들어지지 않았습니다. 'bubblewrap doctor'로 JDK와 Android SDK 경로를 확인한 뒤 다시 실행하세요."; exit 1; }
# Meta 문서: Quest용은 targetSdk 34, 사라진 jcenter 대신 mavenCentral
sed -i.bak -E 's/targetSdkVersion 32/targetSdkVersion 34/' app/build.gradle
sed -i.bak -E 's/jcenter\(\)/mavenCentral()/g' build.gradle
BUBBLEWRAP_KEYSTORE_PASSWORD="$pass" BUBBLEWRAP_KEY_PASSWORD="$pass" bubblewrap build --skipPwaValidation

cat > "$here/assetlinks.json" <<JSON
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": { "namespace": "android_app", "package_name": "$package", "sha256_cert_fingerprints": ["$fp"] }
}]
JSON
cp "$work/app-release-signed.apk" "$here/crystal-xr.apk"
echo "완료: $here/crystal-xr.apk"
echo "확인: $root/.well-known/assetlinks.json 이 열려야 앱이 실행됩니다."
if [ -n "$path" ]; then
  echo "제출용 주소입니다. 방금 만든 $here/assetlinks.json 을 $domain 저장소의 .well-known/assetlinks.json 으로 올리세요 (docs/DEPLOY.md 4단계)."
fi
echo "설치: adb install -r \"$here/crystal-xr.apk\"  (Quest 개발자 모드 + USB 연결)"
