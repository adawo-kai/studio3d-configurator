@echo off
cd /d "%~dp0"
start "" http://localhost:5181
npx vite --port 5181
