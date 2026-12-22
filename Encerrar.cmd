@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -Command "$file=Join-Path $PWD 'server.cjs'; $p=Get-NetTCPConnection -LocalPort 4174 -State Listen -ErrorAction SilentlyContinue; if($p){$proc=Get-CimInstance Win32_Process -Filter ('ProcessId='+$p.OwningProcess); $parent=Get-CimInstance Win32_Process -Filter ('ProcessId='+$proc.ParentProcessId); if($parent.Name -eq 'node.exe' -and $parent.CommandLine.Contains((Join-Path $PWD 'monitor.cjs'))){Stop-Process -Id $parent.ProcessId; Write-Host 'Monitor encerrado'; exit}; if($proc.Name -eq 'node.exe' -and $proc.CommandLine.Contains($file)){Stop-Process -Id $proc.ProcessId; Write-Host 'Servidor encerrado'; exit}}; Write-Host 'Servidor desta pasta nao encontrado'"
pause
