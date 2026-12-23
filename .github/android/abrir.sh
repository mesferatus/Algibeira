#!/usr/bin/env bash
# Instala o APK no emulador, abre e confere que a tela de boas-vindas aparece.
set -eu
P=com.algibeira.app
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -W -n $P/.MainActivity
sleep 15
adb exec-out screencap -p > saida/abertura.png
adb logcat -d > saida/log.txt
adb shell uiautomator dump /sdcard/ui.xml && adb pull /sdcard/ui.xml saida/ui.xml
grep -q "Gibi" saida/ui.xml || { echo "::error::A tela de boas-vindas não apareceu"; exit 1; }
adb shell pidof $P
