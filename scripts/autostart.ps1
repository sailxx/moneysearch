# Автозапуск Moneysearch при входе в Windows (задача в Планировщике заданий, без окна).
#   Включить:  powershell -ExecutionPolicy Bypass -File scripts\autostart.ps1
#   Выключить: powershell -ExecutionPolicy Bypass -File scripts\autostart.ps1 -Remove
# Журнал сервера: data\server.log
param([switch]$Remove)

$name = 'Moneysearch'
$project = Split-Path -Parent $PSScriptRoot

if ($Remove) {
	Unregister-ScheduledTask -TaskName $name -Confirm:$false -ErrorAction SilentlyContinue
	Write-Output 'Автозапуск Moneysearch выключен.'
	return
}

$command = "Set-Location -LiteralPath '$project'; npm start *>&1 | Out-File -FilePath 'data\server.log' -Encoding utf8"
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -Command `"$command`""
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)

Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -Description 'Moneysearch: поиск бизнесов с плохими сайтами (http://localhost:5180)' -Force | Out-Null
Write-Output 'Автозапуск Moneysearch включён: сервис запустится при следующем входе в Windows.'
Write-Output 'Запустить сейчас: Start-ScheduledTask -TaskName Moneysearch'
