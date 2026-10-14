# Открывает Moneysearch отдельным окном (ярлык «Moneysearch» на рабочем столе и в Пуске).
# Если сервер не запущен — запускает его (задача «Moneysearch» или npm start в фоне) и показывает заставку.
$port = 5180
$url = "http://localhost:$port/today"
$project = Split-Path -Parent $PSScriptRoot

$running = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
if (-not $running) {
	$task = Get-ScheduledTask -TaskName 'Moneysearch' -ErrorAction SilentlyContinue
	if ($task) {
		Start-ScheduledTask -TaskName 'Moneysearch'
	} else {
		$command = "Set-Location -LiteralPath '$project'; npm start *>&1 | Out-File -FilePath 'data\server.log' -Encoding utf8"
		Start-Process powershell.exe -WindowStyle Hidden -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', $command
	}
	# Заставка ждёт сервер и сама переходит на него.
	$url = ([uri](Join-Path $PSScriptRoot 'starting.html')).AbsoluteUri
}

$browsers = @(
	"$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
	"${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
	"$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
	"${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
	"$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
)
$browser = $browsers | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
if ($browser) {
	Start-Process -FilePath $browser -ArgumentList "--app=$url", '--window-size=1280,860'
} else {
	Start-Process $url
}
