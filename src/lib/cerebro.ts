/*
 * Cérebro maior do Gibi (opcional): um modelo de linguagem que roda na placa de vídeo do próprio aparelho.
 *  • Só entra quando as regras de conversa.ts não entendem o pedido.
 *  • Ele nunca mexe em nada: quando a pessoa quer anotar algo, devolve uma frase simples ("FAZER: …") que passa pelas regras e vira uma proposta para confirmar.
 *  • O modelo é baixado uma vez do Hugging Face. As conversas e os dados não saem do aparelho.
 */
import type { Data } from './types'
import { emAberto, livreAgora, mesDe, orcamento, saldoTotal, entrouNoMes, gastoAte } from './contas'
import { fmt, today } from './date'

export const CEREBROS = [
  { id: 'Qwen3.5-0.8B-q4f16_1-MLC', nome: 'Leve · uns 600 MB · para celular bom' },
  { id: 'Qwen3.5-2B-q4f16_1-MLC', nome: 'Médio · uns 1,5 GB · para computador' },
  { id: 'Qwen3.5-4B-q4f16_1-MLC', nome: 'Grande · uns 2,8 GB · para computador com placa de vídeo' },
]
const K = 'algibeira:cerebro'
/** qual está ligado neste aparelho; vazio = desligado */
export const cerebroAtual = () => { try { const x = localStorage.getItem(K) ?? ''; return CEREBROS.some(c => c.id === x) ? x : '' } catch { return '' } }
const guardar = (id: string) => { try { if (id) localStorage.setItem(K, id); else localStorage.removeItem(K) } catch { /* sem acesso */ } }
type Gpu = { requestAdapter(): Promise<{ features: Set<string> } | null> }
const gpu = () => (navigator as unknown as { gpu?: Gpu }).gpu
export const temPlaca = async () => !!await gpu()?.requestAdapter().catch(() => null)

type Motor = import('@mlc-ai/web-llm').MLCEngineInterface
let motor: Promise<Motor> | null = null, qual = ''
export function acordar(id = cerebroAtual(), prog?: (p: number) => void): Promise<Motor> {
  if (motor && qual === id) return motor
  const velho = motor; qual = id
  motor = (async () => {
    await velho?.then(m => m.unload()).catch(() => { /* já tinha falhado */ })
    const placa = await gpu()?.requestAdapter(); if (!placa) throw new Error('sem placa')
    const m = await import('@mlc-ai/web-llm')
    // sem contas de 16 bits na placa, usa a versão de 32 do mesmo modelo
    return m.CreateMLCEngine(placa.features.has('shader-f16') ? id : id.replace('q4f16', 'q4f32'), { initProgressCallback: r => prog?.(r.progress), logLevel: 'ERROR' })
  })()
  motor.catch(() => { if (qual === id) motor = null }); return motor
}
/** baixa, testa e só então liga */
export async function ligarCerebro(id: string, prog: (p: number) => void) { await acordar(id, prog); guardar(id) }
/** desliga e devolve o espaço */
export async function desligarCerebro() {
  const id = cerebroAtual(); guardar(''); await motor?.then(m => m.unload()).catch(() => { /* nada carregado */ }); motor = null
  const m = await import('@mlc-ai/web-llm'); for (const x of [id, id.replace('q4f16', 'q4f32')]) if (x) await m.deleteModelAllInfoInCache(x).catch(() => { /* não estava baixado */ })
}

/** o que o modelo recebe sobre a pessoa: só um resumo, em texto */
export function contexto(d: Data, brl: (v: number) => string, hoje = today()): string {
  const mes = mesDe(hoje), o = orcamento(d, mes), l = livreAgora(d, hoje)
  return [`Hoje é ${hoje}.`, `Tem nas contas: ${brl(saldoTotal(d, hoje))}. Livre até o próximo dinheiro: ${brl(l.livre)}.`, `Neste mês gastou ${brl(gastoAte(d, mes, hoje))} e recebeu ${brl(entrouNoMes(d, mes, hoje))}.`,
    `Limites do mês: ${o.itens.slice(0, 12).map(i => `${i.cat.nome} ${Math.round(i.pct)}% usado`).join('; ') || 'nenhum'}.`,
    `Contas dos próximos 30 dias: ${emAberto(d, 30, hoje).slice(0, 12).map(v => `${v.c.nome} ${brl(v.valor)} ${fmt(v.ref)}`).join('; ') || 'nenhuma'}.`,
    `Últimos gastos: ${d.lancamentos.filter(x => x.tipo === 'gasto' && x.data <= hoje).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 12).map(x => `${fmt(x.data)} ${x.descricao || 'sem nome'} ${brl(x.valor)}`).join('; ') || 'nenhum'}.`,
    `Lista de compras: ${d.itens.filter(i => !i.feito).slice(0, 15).map(i => i.nome).join(', ') || 'vazia'}.`].join('\n')
}
const REGRAS = `Você é o Gibi, um porta-moedas simpático dentro de um app de dinheiro e casa. Responda em português do Brasil, em até 4 frases curtas, com gentileza e sem julgar gastos.
Use só os números dos DADOS; se não souber, diga que não sabe. Não invente valores nem recomende investimentos específicos.
Se a pessoa pedir para anotar, lembrar ou pôr algo na lista, responda só com uma linha neste formato, sem mais nada:
FAZER: gastei 30 no mercado
FAZER: recebi 200 de presente
FAZER: preciso comprar leite e pão
FAZER: me lembra de pagar a luz dia 10`
/** separa o que é conversa do que é pedido para fazer */
export function lerResposta(bruto: string): { texto: string; fazer?: string } {
  const t = bruto.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim(), f = /^\W*FAZER:\s*(.{3,200})$/im.exec(t)
  return f ? { texto: t.replace(f[0], '').trim(), fazer: f[1].trim().replace(/[*`]+$/, '') } : { texto: t }
}
export async function perguntarAoCerebro(d: Data, brl: (v: number) => string, antes: { de: 'eu' | 'gibi'; texto: string }[]): Promise<{ texto: string; fazer?: string }> {
  const e = await acordar(), r = await e.chat.completions.create({
    messages: [{ role: 'system', content: `${REGRAS}\n\nDADOS:\n${contexto(d, brl)}` }, ...antes.slice(-6).map(m => ({ role: m.de === 'eu' ? 'user' as const : 'assistant' as const, content: m.texto.slice(0, 600) }))],
    temperature: .3, max_tokens: 260, extra_body: { enable_thinking: false },
  })
  return lerResposta(r.choices[0]?.message.content ?? '')
}
