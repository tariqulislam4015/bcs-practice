@echo off
chcp 65001 >nul
echo === BCS Practice Site - GitHub Deploy ===
where git >nul 2>nul || (echo Git install nei. https://git-scm.com/download/win theke install korun, tarpor abar chalan. & pause & exit /b)
set /p USERNAME=GitHub username: 
set /p REPO=Repository name (e.g. bcs-practice): 
echo.
echo Age github.com e giye "New repository" theke "%REPO%" naame EKTI KHALI PUBLIC repository banan (README/gitignore tick dibenna). Hoye gele Enter chapun.
pause
if not exist .git git init
git add .
git commit -m "BCS practice site"
git branch -M main
git remote remove origin >nul 2>nul
git remote add origin https://github.com/%USERNAME%/%REPO%.git
git push -u origin main
echo.
echo Upload sesh! Ebar: https://github.com/%USERNAME%/%REPO%/settings/pages
echo Source = "Deploy from a branch", Branch = main, Folder = /(root), Save.
echo 1-2 minute pore site: https://%USERNAME%.github.io/%REPO%/
pause
