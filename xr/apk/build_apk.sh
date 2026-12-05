#!/usr/bin/env bash
# Crystal XR → Quest용 APK (Meta PWA 패키징), Mac/Linux판. build_apk.ps1과 같은 일을 한다.
#
#   xr/apk/build_apk.sh <도메인> [APP_TOKEN] [버전번호]
#   예) xr/apk/build_apk.sh rundown-step-subsystem.ngrok-free.dev "$APP_TOKEN" 1
#
# 필요:
#   - tools/ovr-platform-util (Meta 개발자 사이트에서 Mac판을 받아 저장소의 tools/에 두고 chmod +x)
#   - Android SDK (Android Studio를 깔면 ~/Library/Android/sdk). 다른 곳이면 ANDROID_SDK=경로
# 결과: xr/apk/crystal-xr.apk  →  adb install -r xr/apk/crystal-xr.apk
#
# APK는 서버 주소를 여는 껍데기다. 시연할 때 노트북 서버와 ngrok이 켜져 있어야 한다.
# 토큰을 넣으면 APK 안 시작 주소에 들어가므로, 이 APK는 팀 밖에 나눠 주지 않는다.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
domain="${1:?도메인을 주세요 (예: name.ngrok-free.dev)}"
token="${2:-}"
version="${3:-1}"
package="${PACKAGE:-com.crystalxr.amse208}"
sdk="${ANDROID_SDK:-$HOME/Library/Android/sdk}"
ovr="${OVR:-$here/../../tools/ovr-platform-util}"
[ -x "$ovr" ] || { echo "ovr-platform-util가 없거나 실행 권한이 없습니다: $ovr (OVR=경로 로 지정 가능)"; exit 1; }
[ -d "$sdk" ] || { echo "Android SDK가 없습니다: $sdk (ANDROID_SDK=경로 로 지정 가능)"; exit 1; }

domain="${domain#http://}"; domain="${domain#https://}"; domain="${domain%%/*}"
base="https://$domain"
start="$base/index.html"
[ -n "$token" ] && start="$start?token=$token"

# 서버가 열려 있는지 먼저 확인
curl -fsS -H 'ngrok-skip-browser-warning: 1' "$base/api/health" >/dev/null \
  || echo "경고: $base/api/health 에 접속할 수 없습니다. 서버와 ngrok이 켜져 있는지 확인하세요."

mf="$here/manifest.apk.json"
cat > "$mf" <<JSON
{
  "name": "Crystal XR",
  "short_name": "Crystal XR",
  "description": "소재구조론 결정구조 XR 뷰어 + AI",
  "lang": "ko",
  "start_url": "$start",
  "scope": "$base/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#ffffff",
  "icons": [{ "src": "$base/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }]
}
JSON

out="$here/crystal-xr.apk"
"$ovr" create-pwa -o "$out" --android-sdk "$sdk" --manifest-content-file "$mf" --package-name "$package" --version-code "$version" \
  || { echo "create-pwa 실패. 옵션 이름은 '$ovr help create-pwa'로 확인하세요."; exit 1; }
echo "완료: $out"
echo "설치: $sdk/platform-tools/adb install -r \"$out\""
