@echo off
rem Musiqiy kvest serverini ishga tushiradi. Oynani yopsangiz, server ham to'xtaydi.
title Musiqiy kvest serveri
cd /d "%~dp0.."
node server\start.mjs
pause
