#!/usr/bin/env bash
# Instala o APK no emulador e usa o app por dentro do WebView (conferir.mjs): primeira abertura, dados guardados,
# atualização sozinha, volta quando a versão nova não abre e valores que vêm dentro do APK.
set -u
P=com.algibeira.app; R=0; N=$(cat teste/versao.txt)
falhou() { echo "FALHOU: $1"; R=1; }
# liga a porta 9222 ao WebView do app que está aberto agora: espera o endereço existir de verdade, em vez de confiar num tempo fixo
ligar() {
  local s; for _ in $(seq 40); do s=$(adb shell cat /proc/net/unix | tr -d '\r' | grep -o "webview_devtools_remote_$(adb shell pidof $P | tr -d '\r')$" | head -1); [ -n "$s" ] && break; sleep 1; done
  echo "WebView: ${s:-nenhum}"; [ -n "$s" ] || { quem; s=webview_devtools_remote_$(adb shell pidof $P | tr -d '\r'); }; adb forward tcp:9222 "localabstract:$s"
}
# por que o app não está de pé: o que o Android anotou sobre ele
quem() { echo "processo: $(adb shell pidof $P)"; adb logcat -d | grep -E "$P" | grep -E "ActivityManager|died|Killing|ANR|crash|lowmemory" | tail -15; }
# O emulador novo atualiza os serviços do Google durante o teste, e o Android fecha junto quem está usando algo deles.
# Só nesse caso, escrito pelo próprio Android, abre de novo uma vez e avisa; qualquer outra queda continua sendo falha.
# uso: iniciar <segundos> <comando de abrir, para o shell do aparelho>
iniciar() {
  local pid; timeout 60 adb shell "$2"; pid=$(adb shell pidof $P | tr -d '\r'); [ -n "$pid" ] || pid=$(adb logcat -d | grep -oE "Start proc [0-9]+:$P/" | tail -1 | grep -oE '[0-9]+' | head -1); sleep "$1"
  if [ -z "$(adb shell pidof $P | tr -d '\r')" ] && [ -n "$pid" ] && adb logcat -d | grep "Killing $pid:$P" | grep -q "depends on provider com.google.android.gms/"; then
    echo "AVISO: o Android fechou o app junto com os serviços do Google; abrindo de novo"; timeout 60 adb shell "$2"; sleep "$1"
  fi
  ligar
}
abrir() { timeout 20 adb shell am force-stop $P; iniciar "${1:-12}" "am start -W -n $P/.MainActivity"; }
# a ligação do adb com o emulador às vezes cai entre duas etapas e leva a porta junto, com o app aberto: só refaz a porta
conferir() { adb forward --list | grep -q tcp:9222 || { echo "AVISO: a porta do adb caiu; ligando de novo"; adb wait-for-device; ligar; }; timeout "${T:-60}" node .github/android/conferir.mjs "$@" || { falhou "$*"; quem; }; }
servir() { [ -n "${S:-}" ] && kill $S; (cd "teste/$1" && exec python3 -m http.server 8123 >/dev/null 2>&1) & S=$!; sleep 1; }
# o emulador não tem placa de vídeo: o WebView desenha pelo processador, sem GPU (só vale neste aparelho de teste)
adb shell "echo '_ --disable-gpu-rasterization --disable-accelerated-2d-canvas' > /data/local/tmp/webview-command-line"
adb install -r teste/teste.apk || exit 1
adb logcat -c
abrir 20; T=150 conferir
timeout 40 adb exec-out screencap -p > saida/tela.png
abrir 15; conferir reaberto
echo "ligações com os serviços do Google: $(adb shell dumpsys activity providers | grep -E "$P" | grep -iE "gms" | sort -u | head -5)"
conferir cupom
T=120 conferir banco
sleep 5; timeout 40 adb exec-out screencap -p > saida/reaberto.png
echo "== aviso do banco vira gasto na hora"
adb shell cmd notification allow_listener $P/$P.AvisoBanco; sleep 3
adb shell "cmd notification post -t 'Itaú' um 'Você enviou R\$ 25,90 via Pix para Padaria Exemplo'"; conferir aviso 2590
# com o app em segundo plano: entra quando a pessoa volta
adb shell input keyevent KEYCODE_HOME; sleep 3; adb shell "cmd notification post -t 'Itaú' dois 'Você enviou R\$ 31,40 via Pix para Mercado Exemplo'"; adb shell "cmd notification post -t 'Itaú' tres 'Pix agendado de R\$ 77,00 para Ana'"; sleep 3
adb shell am start -W -n $P/.MainActivity; sleep 3; conferir aviso 3140
echo "== atalho e compartilhar de outro app"
timeout 60 adb shell am start -W -n $P/.MainActivity --es atalho gasto; conferir janela 'Novo lançamento'
timeout 20 adb shell am force-stop $P; iniciar 12 "am start -W -n $P/.MainActivity -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'Comprovante de Pix R\$ 45,90 para Padaria Exemplo'"; conferir janela '45,90'
adb shell dumpsys appwidget | grep -q WidgetSaldo || falhou "widget não registrado"
adb shell dumpsys shortcut $P | grep -q "id=gibi" || falhou "atalhos do ícone"
echo "== atualização sozinha"
servir boa; abrir; T=90 conferir pronta $((N + 1))
# sai do app: ele troca sozinho em segundo plano; ao voltar, já é a versão nova com os mesmos dados
adb shell input keyevent KEYCODE_HOME; sleep 30; adb shell am start -W -n $P/.MainActivity; sleep 8; conferir versao $((N + 1))
abrir; conferir versao $((N + 1)) # continua nela
echo "== versão que não abre"
servir quebrada; abrir; T=90 conferir pronta $((N + 2))
sleep 10 # o Android leva alguns segundos para gravar no disco
# só abre e fecha: a versão quebrada não tem o que conferir, e procurar o WebView dela gastava minutos
for i in 1 2 3 4; do timeout 20 adb shell am force-stop $P; timeout 60 adb shell am start -W -n $P/.MainActivity; sleep 8; done
abrir; conferir versao "$N" # voltou para a do APK, com os dados
kill $S
echo "== valores dentro do APK"
timeout 40 adb logcat -d > saida/log.txt; adb uninstall $P; adb install teste/valores.apk || falhou "instalar com valores"
abrir 15; T=100 conferir valores
timeout 40 adb exec-out screencap -p > saida/valores.png
abrir; T=100 conferir valores # sem repetir nem duplicar
echo "== valores por cima de quem estava nos exemplos, um gasto novo e uma atualização sozinha"
adb uninstall $P; adb install teste/publico.apk || falhou "instalar sem valores"
abrir 15; T=150 conferir
adb install -r teste/valores.apk || falhou "instalar por cima"
abrir 15; T=100 conferir valores
timeout 60 adb shell am start -W -n $P/.MainActivity --es atalho gasto; conferir janela 'Novo lançamento'; conferir anotar
sleep 10; servir boa; abrir; T=90 conferir pronta $((N + 1))
adb shell input keyevent KEYCODE_HOME; sleep 30; adb shell am start -W -n $P/.MainActivity; sleep 8; conferir versao $((N + 1)); conferir mantidos
abrir; conferir mantidos
conferir procurar $((N + 1))
kill $S
grep -E "FATAL EXCEPTION" -A8 saida/log.txt && echo "(queda do app acima)"
exit $R
