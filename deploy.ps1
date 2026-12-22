[CmdletBinding()]
param(
  [switch]$Push,
  [switch]$SkipInstall,
  [string]$Remote = 'origin',
  [string]$Branch = 'main',
  [string]$RepositoryUrl = 'https://github.com/oldff032-oss/skyuesim.git',
  [string]$CommitMessage = 'Signal v8.7.0 — redesigned music player with spinning vinyl, wave progress and mini player'
)

# Один скрипт для всього деплою:
#   1. ставить залежності;
#   2. перебудовує зображення, шрифти й карту;
#   3. запускає синтаксичні перевірки, аудит ассетів і тести;
#   4. комітить і пушить у GitHub (Render + Netlify деплоять автоматично).

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location -LiteralPath $projectRoot

function Step($text) { Write-Host "`n=== $text ===" -ForegroundColor Cyan }
function Ok($text) { Write-Host "OK  $text" -ForegroundColor Green }
function Fail($text) { Write-Host "FAIL $text" -ForegroundColor Red }

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js не встановлено. Поставте Node.js 20+ і повторіть.' }
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw 'npm не встановлено.' }
if (-not (Test-Path -LiteralPath 'package-lock.json')) { throw 'package-lock.json відсутній.' }

$nodeMajor = [int]((node --version).TrimStart('v').Split('.')[0])
if ($nodeMajor -lt 20) { throw "Потрібен Node.js 20 або новіший (зараз $nodeMajor)." }

Step '1/5 Залежності'
if (-not $SkipInstall) {
  & npm.cmd ci --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { throw 'npm ci завершився помилкою.' }
}
Ok 'залежності встановлено'

Step '2/5 Збірка ассетів'
& npm.cmd run build --silent
if ($LASTEXITCODE -ne 0) { throw 'Збірка зображень/шрифтів завершилася помилкою.' }
& node tools/build-map.js
if ($LASTEXITCODE -ne 0) { throw 'Не вдалося згенерувати карту.' }
Ok 'зображення, шрифти та карту оновлено'

Step '3/5 Перевірки'
& npm.cmd run check
if ($LASTEXITCODE -ne 0) { throw 'Перевірки не пройдено. Нічого не задеплоєно.' }
Ok 'синтаксис, ассети й тести зелені'

if (-not $Push) {
  Write-Host "`nУсе готово. Щоб задеплоїти, виконайте:" -ForegroundColor Yellow
  Write-Host '  .\deploy.ps1 -Push' -ForegroundColor White
  exit 0
}

Step '4/5 Git'
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Git не встановлено.' }

# Деякі Windows-конфігурації мають проблеми з TLS-бекендом schannel.
# Перевіряємо заздалегідь і за потреби перемикаємось на OpenSSL.
$gitTlsFix = @()
try {
  & git -c http.sslBackend=schannel ls-remote --heads $RepositoryUrl *> $null
  if ($LASTEXITCODE -ne 0) { $gitTlsFix = @('-c', 'http.sslBackend=openssl') }
} catch {
  $gitTlsFix = @('-c', 'http.sslBackend=openssl')
}

$insideRepository = Test-Path -LiteralPath (Join-Path $projectRoot '.git') -PathType Container
if (-not $insideRepository) {
  Write-Host 'Готуємо теку до роботи з GitHub...'
  & git init -b $Branch
  if ($LASTEXITCODE -ne 0) { throw 'Не вдалося ініціалізувати Git.' }
  & git remote add $Remote $RepositoryUrl
  & git @gitTlsFix fetch $Remote $Branch
  if ($LASTEXITCODE -ne 0) { throw 'Не вдалося отримати гілку з GitHub.' }
  & git reset "$Remote/$Branch"
  if ($LASTEXITCODE -ne 0) { throw 'Не вдалося підготувати історію.' }
} else {
  $knownRemotes = @(& git remote)
  if ($knownRemotes -notcontains $Remote) {
    & git remote add $Remote $RepositoryUrl
    if ($LASTEXITCODE -ne 0) { throw 'Не вдалося додати remote.' }
  }
}

$currentBranch = (git branch --show-current).Trim()
if (-not $currentBranch) { & git switch -c $Branch; $currentBranch = $Branch }
if ($currentBranch -ne $Branch) { throw "Ви на гілці '$currentBranch', а деплой іде з '$Branch'." }

& git add --all
if ($LASTEXITCODE -ne 0) { throw 'Не вдалося додати файли до індексу.' }

$staged = git diff --cached --name-only
if ($staged) {
  & git commit -m $CommitMessage
  if ($LASTEXITCODE -ne 0) { throw 'Коміт не створено.' }
  Ok "закомічено $([Math]::Max(1, ($staged | Measure-Object).Count)) файлів"
} else {
  Write-Host 'Змін немає — пушимо поточний коміт.' -ForegroundColor Yellow
}

Step '5/5 Push'
& git @gitTlsFix push --set-upstream $Remote $Branch
if ($LASTEXITCODE -ne 0) { throw 'Push не вдався. Перевірте доступ до GitHub.' }

Write-Host "`nГотово! Render і Netlify підхоплять новий коміт автоматично." -ForegroundColor Green
Write-Host "Перевірка після деплою:" -ForegroundColor Yellow
Write-Host '  https://signal-backend-7bov.onrender.com/api/health'
Write-Host '  https://skyesim.netlify.app/map.html'
