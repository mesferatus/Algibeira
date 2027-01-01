#!/usr/bin/env bash
# Põe um arquivo de valores dentro do APK e assina: apk-com-valores.sh <entrada.apk> <dados.json> <chave.p12> <apelido> <arquivo da senha> <saída.apk>
# O APK que sai daqui é pessoal: não publicar.
set -euo pipefail
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
cp "$1" "$T/a.apk"; mkdir -p "$T/assets/public"; cp "$2" "$T/assets/public/meus-dados.json"
(cd "$T" && zip -q -X a.apk assets/public/meus-dados.json)
zipalign -f -p 4 "$T/a.apk" "$T/b.apk"
apksigner sign --ks "$3" --ks-key-alias "$4" --ks-pass "file:$5" --min-sdk-version 22 --out "$6" "$T/b.apk"
apksigner verify --min-sdk-version 22 "$6"
