#!/usr/bin/env bash
# Prepara o que o emulador usa para conferir a atualização e os valores que vêm no APK. Tudo com chaves descartáveis e números inventados.
set -euo pipefail
export VITE_ATUALIZA_URL=http://10.0.2.2:8123/
openssl ecparam -name prime256v1 -genkey -noout | openssl pkcs8 -topk8 -nocrypt -out /tmp/teste.pem
export VITE_ATUALIZA_CHAVE=$(openssl pkey -in /tmp/teste.pem -pubout -outform DER | base64 -w0)
mkdir -p teste; echo "$VERSAO" > teste/versao.txt
# versão N+1, boa
VITE_VERSAO=$((VERSAO + 1)) npx vite build --outDir /tmp/boa --emptyOutDir
node scripts/pacote.mjs /tmp/boa $((VERSAO + 1)) 1 /tmp/teste.pem teste/boa
# versão N+2, que não abre: o app precisa voltar sozinho
mkdir -p /tmp/quebrada && echo '<!doctype html><p>quebrada</p>' > /tmp/quebrada/index.html
node scripts/pacote.mjs /tmp/quebrada $((VERSAO + 2)) 1 /tmp/teste.pem teste/quebrada
# o app de teste, versão N
VITE_VERSAO=$VERSAO npm run android
(cd android && ./gradlew assembleDebug --no-daemon)
cp android/app/build/outputs/apk/debug/app-debug.apk teste/teste.apk
# o mesmo app com valores inventados dentro, pelo mesmo caminho usado no APK de verdade
export PATH=$PATH:$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
echo '{"version":1,"contas":[{"id":"principal","nome":"Conta principal","tipo":"corrente","icone":"🏦","cor":"#7fb4ff","saldoInicial":123400}],"lancamentos":[],"compromissos":[{"id":"aluguel","nome":"Aluguel","direcao":"pagar","valor":90000,"inicio":"2027-01-05","repete":"mensal"}],"settings":{"theme":"cafe","userName":"Duda","weekStart":1}}' > /tmp/valores.json
echo senha-de-teste > /tmp/senha.txt
keytool -genkeypair -keystore /tmp/teste.p12 -storetype PKCS12 -alias teste -keyalg RSA -keysize 2048 -validity 2 -storepass senha-de-teste -dname CN=teste
scripts/apk-com-valores.sh teste/teste.apk /tmp/valores.json /tmp/teste.p12 teste /tmp/senha.txt teste/valores.apk
# e o app sem valores com a mesma assinatura, para instalar o outro por cima dele
cp teste/teste.apk /tmp/publico.apk
apksigner sign --ks /tmp/teste.p12 --ks-key-alias teste --ks-pass file:/tmp/senha.txt --min-sdk-version 22 --out teste/publico.apk /tmp/publico.apk
