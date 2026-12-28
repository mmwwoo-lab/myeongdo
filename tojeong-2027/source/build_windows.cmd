@echo off
setlocal
cd /d "%~dp0"
py -3.12 -m pip install pyinstaller==6.16.0
if errorlevel 1 goto fail
py -3.12 -m PyInstaller --clean --noconfirm --onefile --windowed --name Myeongdo2027 --add-data "screen.html;." --add-data "landscape.jpg;." --add-data "ink.woff;." --add-data "LICENSE*.txt;." main.py
if errorlevel 1 goto fail
echo Ready: dist\Myeongdo2027.exe
pause
exit /b 0
:fail
echo Check your Python 3.12 installation and build log.
pause
exit /b 1
