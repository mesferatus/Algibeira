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
adb shell pidof $P
if grep -E "FATAL EXCEPTION|Capacitor/Console.*(Error|Uncaught)" saida/log.txt; then echo "::error::O app deu erro ao abrir"; exit 1; fi
# a tela é desenhada no WebView: o texto aparece na árvore de acessibilidade
for i in 1 2 3; do adb shell uiautomator dump /sdcard/ui.xml >/dev/null && adb pull /sdcard/ui.xml saida/ui.xml >/dev/null && grep -q "Gibi" saida/ui.xml && exit 0; sleep 5; done
echo "::error::A tela de boas-vindas não apareceu"; exit 1
