# Crystal XR → Quest용 APK (Meta PWA 패키징)
#
#   .\build_apk.ps1 -Domain your-name.ngrok-free.app [-Token 비밀값] [-Version 1]
#
# 필요: ..\..\tools\ovr-platform-util.exe (Meta에서 직접 내려받기), Android SDK
# 결과: crystal-xr.apk  →  adb install -r crystal-xr.apk
param(
  [Parameter(Mandatory = $true)][string]$Domain,
  [string]$Token = "",
  [int]$Version = 1,
  [string]$Package = "com.crystalxr.amse208",
  [string]$Sdk = "$env:LOCALAPPDATA\Android\Sdk"
)
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$ovr = Join-Path $here "..\..\tools\ovr-platform-util.exe"
if (-not (Test-Path $ovr)) { throw "ovr-platform-util.exe가 없습니다: $ovr" }

$Domain = $Domain -replace '^https?://', '' -replace '/.*$', ''
$base = "https://$Domain"
$start = "$base/index.html"
if ($Token) { $start = "$start`?token=$Token" }

# 서버가 열려 있는지 먼저 확인 (APK는 이 주소를 여는 껍데기일 뿐)
try { Invoke-RestMethod "$base/api/health" -Headers @{ "ngrok-skip-browser-warning" = "1" } | Out-Null }
catch { Write-Warning "$base/api/health 에 접속할 수 없습니다. 서버와 ngrok이 켜져 있는지 확인하세요." }

$manifest = [ordered]@{
  name             = "Crystal XR"
  short_name       = "Crystal XR"
  description      = "소재구조론 결정구조 XR 뷰어 + AI 조교"
  start_url        = $start
  scope            = "$base/"
  display          = "standalone"
  background_color = "#0b0c0f"
  theme_color      = "#0b0c0f"
  icons            = @(@{ src = "$base/icons/icon-512.png"; sizes = "512x512"; type = "image/png" })
}
$mf = Join-Path $here "manifest.apk.json"
$manifest | ConvertTo-Json -Depth 5 | Out-File -Encoding utf8 $mf

$out = Join-Path $here "crystal-xr.apk"
& $ovr create-pwa -o $out --android-sdk $Sdk --manifest-content-file $mf --package-name $Package --version-code $Version
if ($LASTEXITCODE -ne 0) { throw "create-pwa 실패 (옵션 이름은 '$ovr help create-pwa' 로 확인)" }
Write-Host "완료: $out"
Write-Host "설치: & `"$Sdk\platform-tools\adb.exe`" install -r `"$out`""
