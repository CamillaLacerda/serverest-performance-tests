# Testes de performance: ServeRest

[![Teste de carga](https://github.com/CamillaLacerda/serverest-performance-tests/actions/workflows/carga.yml/badge.svg)](https://github.com/CamillaLacerda/serverest-performance-tests/actions/workflows/carga.yml)

Teste de carga da [ServeRest](https://serverest.dev), uma API REST de loja virtual, com Apache JMeter. Ele mede o login e a lista de produtos com 50 clientes ao mesmo tempo e reprova o pipeline quando a API fica lenta ou começa a falhar.

A mesma aplicação é testada em outros projetos: [API com RestAssured](https://github.com/CamillaLacerda/serverest-api-tests) e [Web com Selenium e Cucumber](https://github.com/CamillaLacerda/serverest-web-tests).

## Resultados

| Requisição | Total | Vazão | Mediana | p95 | Erros |
|---|---|---|---|---|---|
| Login | 2010 | 22,6/s | 1 ms | 2 ms | 0% |
| Listar produtos | 1984 | 22,6/s | 1 ms | 2 ms | 0% |

Resultado da [execução na `main` em 31/12/2026](https://github.com/CamillaLacerda/serverest-performance-tests/actions/runs/53020447005). O relatório é publicado de novo a cada mudança na `main`: **[ver o relatório mais recente](https://camillalacerda.github.io/serverest-performance-tests/)**.

![Resumo do relatório do JMeter, com 3994 requisições e nenhuma falha](docs/imagens/relatorio-resumo.png)

O tempo médio de resposta durante a carga:

![Gráfico do tempo médio de resposta do login e da lista de produtos, em milissegundos](docs/imagens/tempo-de-resposta.png)

## A carga

| O quê | Valor padrão | Opção |
|---|---|---|
| Clientes ao mesmo tempo | 50 | `-Jusuarios` |
| Tempo até todos entrarem | 20 segundos | `-Jrampa` |
| Duração | 90 segundos | `-Jduracao` |
| Produtos na lista | 100 | `-Jprodutos` |

Cada cliente tem o próprio cadastro. Ele faz login, consulta a lista de produtos e repete até o tempo acabar, com pausas de 0,5 a 1,5 segundo entre as ações.

## Limites

Ficam em [`limites.json`](limites.json). O teste falha se um deles estourar:

| Requisição | p95 do tempo de resposta | Erros |
|---|---|---|
| Login | até 100 ms | até 1% |
| Listar produtos | até 100 ms | até 1% |

O p95 é o tempo que 95% das respostas não passaram. Ele mostra melhor do que a média o que os clientes mais lentos enfrentam.

Os limites têm bastante folga em relação aos resultados acima, porque a API roda na mesma máquina da carga. Eles pegam pioras grandes; as pequenas aparecem ao comparar os relatórios.

Uma resposta também conta como erro quando chega com o status certo e o conteúdo errado, como um login sem token.

## Tecnologias

Apache JMeter 5.6.3, Node.js e GitHub Actions.

## Como rodar

Você precisa do Java 21 ou superior e do Node.js 22. No Windows, use o Git Bash. O JMeter é baixado na primeira execução.

1. Em um terminal, inicie a API em `http://localhost:3000`:

   ```
   npx serverest@3.8.0 --nodoc
   ```

2. Em outro terminal, na pasta do projeto, rode a carga:

   ```
   bash rodar.sh
   ```

3. Abra `resultado/relatorio/index.html` no navegador.

Para mudar a carga, passe as opções da tabela: `bash rodar.sh -Jusuarios=100 -Jduracao=180`.

**Não aponte a carga para `serverest.dev`.** O servidor público é compartilhado, e um teste de carga atrapalha quem está usando.

Para ver ou editar o plano na interface do JMeter, abra `plano/login-e-produtos.jmx`.

## Organização

| Arquivo | Responsabilidade |
|---|---|
| `plano/login-e-produtos.jmx` | Plano do JMeter: preparação, carga e limpeza |
| `plano/relatorio.properties` | Opções do relatório HTML |
| `limites.json` | Limites de tempo e de erro |
| `verificar-limites.mjs` | Compara o resultado com os limites |
| `rodar.sh` | Baixa o JMeter, executa a carga e confere os limites |

## Decisões

- **Preparação fora da medição:** os usuários e produtos são criados antes da carga e apagados depois. Essas requisições não entram no relatório nem nos limites. Se a própria preparação falhar, a carga não começa e o que já foi criado fica na API.
- **API dentro do pipeline:** o GitHub Actions inicia uma ServeRest própria, com versão fixa, para a carga não atingir outras pessoas.
- **O que os números dizem:** o JMeter e a API rodam na mesma máquina do GitHub. Os tempos servem para comparar uma execução com outra e perceber pioras, não para prever o desempenho em produção.
