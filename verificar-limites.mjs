// Compara o resultado do JMeter com os limites de limites.json.
// Termina com erro se algum limite estourar, e é isso que reprova o pipeline.
import { appendFileSync, existsSync, readFileSync } from 'node:fs'

const ler = (caminho) => JSON.parse(readFileSync(caminho, 'utf8'))

const ESTATISTICAS = 'resultado/relatorio/statistics.json'
const AMOSTRAS = 'resultado/amostras.csv'
if (!existsSync(ESTATISTICAS)) {
  console.error('A carga não começou, porque a preparação dos dados falhou. A API está no ar?')
  if (existsSync(AMOSTRAS)) {
    const falhas = readFileSync(AMOSTRAS, 'utf8').split('\n').filter((linha) => linha.includes(',false,'))
    falhas.slice(0, 5).forEach((linha) => console.error(`- ${linha.split(',').slice(2, 5).join(' | ')}`))
  }
  console.error('Detalhes em resultado/jmeter.log.')
  process.exit(1)
}

const estatisticas = ler(ESTATISTICAS)
const limites = ler('limites.json')
const falhas = []
const linhas = []

for (const [nome, limite] of Object.entries(limites)) {
  const medido = estatisticas[nome]
  if (!medido) {
    falhas.push(`${nome}: nenhuma requisição foi feita`)
    continue
  }

  // O JMeter chama de pct2 o percentil 95: 95% das respostas foram mais rápidas que ele.
  const p95 = Math.round(medido.pct2ResTime)
  const erros = medido.errorPct
  if (p95 > limite.p95Ms) falhas.push(`${nome}: p95 de ${p95} ms, limite de ${limite.p95Ms} ms`)
  if (erros > limite.errosPct) falhas.push(`${nome}: ${erros.toFixed(2)}% de erros, limite de ${limite.errosPct}%`)

  linhas.push(
    `| ${nome} | ${medido.sampleCount} | ${medido.throughput.toFixed(1)}/s | ${Math.round(medido.medianResTime)} ms ` +
      `| ${p95} ms | ${limite.p95Ms} ms | ${erros.toFixed(2)}% | ${limite.errosPct}% |`,
  )
}

const resumo = [
  '| Requisição | Total | Vazão | Mediana | p95 | Limite p95 | Erros | Limite de erros |',
  '|---|---|---|---|---|---|---|---|',
  ...linhas,
  '',
  falhas.length ? `**Limites estourados**\n\n${falhas.map((f) => `- ${f}`).join('\n')}` : 'Todos os limites foram respeitados.',
].join('\n')

console.log(resumo)
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Carga\n\n${resumo}\n`)
if (falhas.length) process.exit(1)
