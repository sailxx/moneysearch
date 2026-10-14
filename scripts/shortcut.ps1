# Создаёт ярлыки «Moneysearch» с иконкой на рабочем столе и в меню «Пуск» (закрепить на панели задач — ПКМ по ярлыку).
#   powershell -ExecutionPolicy Bypass -File scripts\shortcut.ps1
#   Убрать: powershell -ExecutionPolicy Bypass -File scripts\shortcut.ps1 -Remove
param([switch]$Remove)

$project = Split-Path -Parent $PSScriptRoot
$places = @(
	[Environment]::GetFolderPath('Desktop'),
	(Join-Path ([Environment]::GetFolderPath('Programs')) '')
)
$shell = New-Object -ComObject WScript.Shell
foreach ($dir in $places) {
	$path = Join-Path $dir 'Moneysearch.lnk'
	if ($Remove) {
		Remove-Item -LiteralPath $path -ErrorAction SilentlyContinue
		continue
	}
	$lnk = $shell.CreateShortcut($path)
	$lnk.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
	$lnk.Arguments = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$project\scripts\open.ps1`""
	$lnk.WorkingDirectory = $project
	$lnk.IconLocation = "$project\tools\icon\moneysearch.ico,0"
	$lnk.Description = 'Moneysearch: поиск бизнесов с плохими сайтами'
	$lnk.WindowStyle = 7
	$lnk.Save()
}
if ($Remove) { Write-Output 'Ярлыки Moneysearch удалены.' } else { Write-Output 'Ярлыки Moneysearch созданы: рабочий стол и меню «Пуск».' }
