#!/usr/bin/env bash
# Executa a carga, gera o relatório e confere os limites.
# Uso: bash rodar.sh [opções do JMeter]   Exemplo: bash rodar.sh -Jusuarios=50 -Jduracao=120
set -euo pipefail
cd "$(dirname "$0")"

VERSAO=5.6.3
SHA512=5978a1a35edb5a7d428e270564ff49d2b1b257a65e17a759d259a9283fc17093e522fe46f474a043864aea6910683486340706d745fcdf3db1505fd71e689083
JMETER=.jmeter/apache-jmeter-$VERSAO

if [ ! -d "$JMETER" ]; then
  echo "Baixando o JMeter $VERSAO. Só acontece na primeira vez."
  mkdir -p .jmeter
  curl -fsSL "https://archive.apache.org/dist/jmeter/binaries/apache-jmeter-$VERSAO.tgz" -o .jmeter/jmeter.tgz
  echo "$SHA512  .jmeter/jmeter.tgz" | shasum -a 512 -c -
  tar -xzf .jmeter/jmeter.tgz -C .jmeter
  rm .jmeter/jmeter.tgz
fi

rm -rf resultado
mkdir resultado
bash "$JMETER/bin/jmeter" -n \
  -t plano/login-e-produtos.jmx \
  -q plano/relatorio.properties \
  -l resultado/amostras.csv \
  -j resultado/jmeter.log \
  -e -o resultado/relatorio \
  "$@"

node verificar-limites.mjs
