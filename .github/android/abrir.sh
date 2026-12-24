#!/usr/bin/env bash
# Instala o APK no emulador, abre e usa o app por dentro do WebView (conferir.mjs).
set -u
P=com.algibeira.app
# o emulador não tem placa de vídeo: o WebView desenha pelo processador, sem GPU (só vale neste aparelho de teste)
adb shell "echo '_ --disable-gpu-rasterization --disable-accelerated-2d-canvas' > /data/local/tmp/webview-command-line"
adb install -r teste.apk || exit 1
adb logcat -c
adb shell am start -W -n $P/.MainActivity
sleep 20
PID=$(adb shell pidof $P | tr -d '\r')
adb forward tcp:9222 localabstract:webview_devtools_remote_$PID
timeout 150 node .github/android/conferir.mjs; R=$?
timeout 40 adb logcat -d > saida/log-uso.txt
timeout 40 adb exec-out screencap -p > saida/tela.png
# o app precisa abrir de novo com os dados guardados
timeout 20 adb shell am force-stop $P; timeout 60 adb shell am start -W -n $P/.MainActivity; sleep 15
adb forward tcp:9222 localabstract:webview_devtools_remote_$(adb shell pidof $P | tr -d '\r')
timeout 60 node .github/android/conferir.mjs reaberto || R=1
sleep 5
timeout 40 adb exec-out screencap -p > saida/reaberto.png
timeout 40 adb logcat -d > saida/log.txt
grep -E "FATAL EXCEPTION|Capacitor/Console" saida/log.txt && echo "(mensagens do app acima)"
exit $R
