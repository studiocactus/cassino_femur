@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$file=Join-Path $PWD 'monitor.cjs'; $link=Join-Path ([Environment]::GetFolderPath('Startup')) 'Cassino Femur.lnk'; if(Test-Path -LiteralPath $link){Remove-Item -LiteralPath $link; Write-Host 'Inicio automatico desativado'}else{$s=(New-Object -ComObject WScript.Shell).CreateShortcut($link); $s.TargetPath=(Get-Command node.exe -ErrorAction Stop).Source; $s.Arguments=[string][char]34+$file+[char]34; $s.WorkingDirectory=$PWD.Path; $s.WindowStyle=7; $s.Save(); Write-Host 'Inicio automatico ativado'}"
pause

