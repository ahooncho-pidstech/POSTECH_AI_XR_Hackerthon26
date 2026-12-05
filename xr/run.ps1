# 서버 + ngrok 고정 도메인을 한 번에 켠다.
#   .\run.ps1 -Domain your-name.ngrok-free.app
#   .\run.ps1                      # ngrok 없이 로컬만 (PC 브라우저 / adb reverse 테스트)
param([string]$Domain = "", [int]$Port = 8000)
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$py = Join-Path $here "..\.venv\Scripts\python.exe"
$envFile = Join-Path $here "..\.env"
$hasToken = $env:APP_TOKEN -or ((Test-Path $envFile) -and (Select-String -Quiet -Pattern '^\s*APP_TOKEN\s*=\s*\S' $envFile))
if ($Domain -and -not $hasToken) {
  Write-Warning "APP_TOKEN이 없습니다. 외부에 공개하면 누구나 API 키를 쓸 수 있으니 ..\.env 에 APP_TOKEN=임의의값 을 넣으세요."
}
$server = Start-Process -PassThru -NoNewWindow $py -ArgumentList "`"$here\server.py`"", "--port", $Port, "--preload-stt"
try {
  if ($Domain) {
    $Domain = $Domain -replace '^https?://', ''
    Write-Host "공개 주소: https://$Domain"
    ngrok http --url=$Domain $Port
  } else {
    Write-Host "로컬: http://localhost:$Port  (Ctrl+C로 종료)"
    Wait-Process -Id $server.Id
  }
} finally { if (-not $server.HasExited) { Stop-Process -Id $server.Id } }
