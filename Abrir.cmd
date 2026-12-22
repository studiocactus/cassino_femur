@echo off
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)"
if errorlevel 1 (
 echo Instale o Node.js 22 ou superior em https://nodejs.org/
 pause
 exit /b 1
)
powershell.exe -NoProfile -Command "function Test-Painel { try { return $null -ne (Invoke-RestMethod 'http://127.0.0.1:4174/live' -TimeoutSec 2).connected } catch { return $false } }; if (!(Test-Painel)) { Start-Process node -ArgumentList ([string][char]34+(Join-Path $PWD 'monitor.cjs')+[char]34) -WindowStyle Hidden; Start-Sleep -Seconds 2 }; if (!(Test-Painel)) { exit 1 }"
if errorlevel 1 (
 echo Falha ao iniciar. Confira a porta 4174 e a pasta Dados.
 pause
 exit /b 1
)
start "" http://127.0.0.1:4174/


