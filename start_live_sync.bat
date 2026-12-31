@echo off
title AirNova RADIUS Live Auto-Sync
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0live_sync.ps1"
pause
