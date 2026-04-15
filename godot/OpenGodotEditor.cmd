@echo off
setlocal EnableExtensions
cd /d "%~dp0"

set "EXE="
if defined GODOT_EXE set "EXE=%GODOT_EXE%"
if defined EXE goto launch
if exist "C:\Users\mhink\OneDrive\Desktop\Godot_v4.5.1-stable_win64.exe" set "EXE=C:\Users\mhink\OneDrive\Desktop\Godot_v4.5.1-stable_win64.exe"
if defined EXE goto launch
for %%F in ("%USERPROFILE%\OneDrive\Desktop\Godot*.exe") do (set "EXE=%%~fF" & goto launch)
for %%F in ("%USERPROFILE%\Desktop\Godot*.exe") do (set "EXE=%%~fF" & goto launch)

echo Godot not found. Install Godot 4.x from https://godotengine.org
echo Put the .exe on your Desktop, or set environment variable GODOT_EXE to its full path.
pause
exit /b 1

:launch
REM Windows "start" needs a quoted window title before the program path when using quotes.
start "Club Fight - Godot" "%EXE%" --editor --path "%CD%"
exit /b 0
