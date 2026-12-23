/*
 * Todas as contas do app: saldos, gastos do mês, vencimentos, orçamento, envelopes, carteira.
 * Só funções puras (recebem os dados e a data de hoje), para dar para testar cada uma.
 */
import type { Categoria, Compromisso, Data, Investimento, Lancamento } from './types'
import { addDays, iso, pad, parse, today } from './date'

export const mesDe = (data: string) => data.slice(0, 7)
export const somaMes = (mes: string, n: number) => { const [y, m] = mes.split('-').map(Number), d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}` }
export const ultimoDia = (mes: string) => { const [y, m] = mes.split('-').map(Number); return new Date(y, m, 0).getDate() }
/** dia do mês sem estourar: dia 31 em fevereiro vira 28 */
export const diaNoMes = (mes: string, dia: number) => `${mes}-${pad(Math.min(dia, ultimoDia(mes)))}`
export const mais = (data: string, dias: number) => iso(addDays(parse(data), dias))
const soma = <T>(xs: T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0)

// ---------------- saldos ----------------
/** saldo de uma conta até a data (lançamentos futuros não entram) */
export function saldoConta(d: Data, contaId: string, ate = today()) {
  let s = d.contas.find(c => c.id === contaId)?.saldoInicial ?? 0
  for (const l of d.lancamentos) {
    if (l.data > ate) continue
    if (l.contaId === contaId) s += l.tipo === 'entrada' ? l.valor : -l.valor
    if (l.paraContaId === contaId) s += l.valor
  }
  return s
}
/** o dinheiro que existe: tudo menos cartão de crédito */
export const saldoTotal = (d: Data, ate = today()) => soma(d.contas.filter(c => c.tipo !== 'cartao'), c => saldoConta(d, c.id, ate))
/** quanto se deve nos cartões (positivo = dívida) */
export const dividaCartoes = (d: Data, ate = today()) => -soma(d.contas.filter(c => c.tipo === 'cartao'), c => saldoConta(d, c.id, ate))

// ---------------- investimentos ----------------
export const pontoEm = (i: Investimento, ate = today()) => i.hist.filter(h => h.data <= ate).at(-1) ?? { data: ate, aplicado: 0, atual: 0 }
export const totalInvestido = (d: Data, ate = today()) => soma(d.investimentos, i => pontoEm(i, ate).atual)
export const totalAplicado = (d: Data, ate = today()) => soma(d.investimentos, i => pontoEm(i, ate).aplicado)
/** dinheiro + investimentos − dívida dos cartões */
export const patrimonio = (d: Data, ate = today()) => saldoTotal(d, ate) + totalInvestido(d, ate) - dividaCartoes(d, ate)
/** patrimônio no fim de cada um dos últimos n meses (o atual vai até hoje) */
export function evolucao(d: Data, n = 6, hoje = today()) {
  return Array.from({ length: n }, (_, k) => {
    const mes = somaMes(mesDe(hoje), k - n + 1), fim = diaNoMes(mes, 31), ate = fim > hoje ? hoje : fim
    return { mes, total: patrimonio(d, ate), investido: totalInvestido(d, ate) }
  })
}
/** registra o valor numa data (o mesmo dia substitui) */
export function comPonto(i: Investimento, data: string, aplicado: number, atual: number): Investimento {
  return { ...i, hist: [...i.hist.filter(h => h.data !== data), { data, aplicado, atual }].sort((a, b) => a.data.localeCompare(b.data)) }
}
/** aporte (+) ou resgate (−): mexe no aplicado e no valor atual a partir da data */
export function comAporte(i: Investimento, data: string, valor: number): Investimento {
  const antes = pontoEm(i, data), comHoje = i.hist.some(h => h.data === data) ? i.hist : [...i.hist, { ...antes, data }]
  return { ...i, hist: comHoje.map(h => h.data >= data ? { ...h, aplicado: Math.max(0, h.aplicado + valor), atual: Math.max(0, h.atual + valor) } : h).sort((a, b) => a.data.localeCompare(b.data)) }
}

// ---------------- mês ----------------
export const doMes = (d: Data, mes: string, tipo?: Lancamento['tipo']) => d.lancamentos.filter(l => mesDe(l.data) === mes && (!tipo || l.tipo === tipo))
export const gastoAte = (d: Data, mes: string, ate = '9999') => soma(doMes(d, mes, 'gasto').filter(l => l.data <= ate), l => l.valor)
export const entrouNoMes = (d: Data, mes: string, ate = '9999') => soma(doMes(d, mes, 'entrada').filter(l => l.data <= ate), l => l.valor)
/** gasto do mês até hoje e no mesmo dia do mês passado */
export function comparaMes(d: Data, hoje = today()) {
  const mes = mesDe(hoje), ant = somaMes(mes, -1), agora = gastoAte(d, mes, hoje), antes = gastoAte(d, ant, diaNoMes(ant, Number(hoje.slice(8))))
  return { agora, antes, dif: agora - antes, pct: antes ? ((agora - antes) / antes) * 100 : null }
}

/** categoria principal (a subcategoria soma na de cima) */
export const raiz = (cats: Categoria[], id?: string) => { const c = cats.find(x => x.id === id); return c?.pai ? cats.find(x => x.id === c.pai) ?? c : c }
export function porCategoria(d: Data, mes: string, ate = '9999') {
  const m = new Map<string, number>()
  for (const l of doMes(d, mes, 'gasto')) if (l.data <= ate) { const k = raiz(d.categorias, l.categoriaId)?.id ?? ''; m.set(k, (m.get(k) ?? 0) + l.valor) }
  return [...m].map(([id, total]) => ({ id, cat: d.categorias.find(c => c.id === id), total })).sort((a, b) => b.total - a.total)
}

// ---------------- orçamento ----------------
export type Nivel = 'ok' | 'perto' | 'passou'
export const nivel = (usado: number, limite: number): Nivel => usado > limite ? 'passou' : usado >= limite * .8 ? 'perto' : 'ok'
export function orcamento(d: Data, mes: string) {
  const gastos = new Map(porCategoria(d, mes).map(x => [x.id, x.total]))
  const itens = d.categorias.filter(c => c.tipo === 'gasto' && !c.pai && c.orcamento)
    .map(cat => { const usado = gastos.get(cat.id) ?? 0, limite = cat.orcamento!; return { cat, usado, limite, resta: limite - usado, pct: (usado / limite) * 100, nivel: nivel(usado, limite) } })
    .sort((a, b) => b.pct - a.pct)
  const limite = soma(itens, i => i.limite), usado = soma(itens, i => i.usado)
  return { itens, limite, usado, resta: limite - usado }
}

// ---------------- vencimentos ----------------
/** datas em que o compromisso vence dentro do período */
export function vencimentos(c: Compromisso, de: string, ate: string): string[] {
  const fim = c.fim && c.fim < ate ? c.fim : ate
  if (c.repete === 'unica') return c.inicio >= de && c.inicio <= fim ? [c.inicio] : []
  const out: string[] = [], dia = Number(c.inicio.slice(8)), passo = c.repete === 'anual' ? 12 : 1
  let mes = mesDe(c.inicio)
  // pula direto para perto do começo do período
  if (c.repete === 'mensal' && mesDe(de) > mes) mes = mesDe(de)
  for (let i = 0; i < 600; i++, mes = somaMes(mes, passo)) {
    const v = diaNoMes(mes, dia)
    if (v > fim) break
    if (v >= de && v >= c.inicio) out.push(v)
  }
  return out
}
export const pagamento = (d: Data, id: string, ref: string) => d.lancamentos.find(l => l.compromissoId === id && l.ref === ref)
export interface Vencimento { c: Compromisso; ref: string; pago?: Lancamento }
export function agenda(d: Data, de: string, ate: string, direcao?: Compromisso['direcao']): Vencimento[] {
  return d.compromissos.filter(c => !direcao || c.direcao === direcao)
    .flatMap(c => vencimentos(c, de, ate).map(ref => ({ c, ref, pago: pagamento(d, c.id, ref) })))
    .sort((a, b) => a.ref.localeCompare(b.ref) || a.c.nome.localeCompare(b.c.nome))
}
/** em aberto: atrasadas (até 60 dias) + as que vencem até `dias` à frente */
export const emAberto = (d: Data, dias: number, hoje = today(), direcao: Compromisso['direcao'] = 'pagar') =>
  agenda(d, mais(hoje, -60), mais(hoje, dias), direcao).filter(v => !v.pago)

export function assinaturas(d: Data, hoje = today()) {
  const xs = d.compromissos.filter(c => c.assinatura && c.direcao === 'pagar' && (!c.fim || c.fim >= hoje))
  const mes = soma(xs, c => c.repete === 'mensal' ? c.valor : c.repete === 'anual' ? c.valor / 12 : 0)
  return { itens: xs, mes: Math.round(mes), ano: Math.round(mes * 12) }
}

// ---------------- envelopes ----------------
export const noEnvelope = (d: Data, id: string) => soma(d.movs.filter(m => m.envelopeId === id), m => m.valor)
export const separado = (d: Data) => soma(d.envelopes, e => Math.max(0, noEnvelope(d, e.id)))
/** quanto guardar por mês para bater a meta no prazo */
export function porMes(guardado: number, meta?: number, prazo?: string, hoje = today()) {
  if (!meta || !prazo || guardado >= meta || prazo <= hoje) return null
  const [a, b] = [hoje, prazo].map(x => x.split('-').map(Number))
  return Math.ceil((meta - guardado) / Math.max(1, (b[0] - a[0]) * 12 + b[1] - a[1]))
}
/** quanto falta separar para uma conta que tem envelope */
export const falta = (d: Data, c: Compromisso) => c.envelopeId ? Math.max(0, c.valor - noEnvelope(d, c.envelopeId)) : 0

/**
 * Plano dos próximos recebimentos, na regra "primeiro contas, depois envelopes, o resto é livre":
 * cada recebimento cobre as contas que vencem até o recebimento seguinte. Contas com envelope ficam
 * de fora (o dinheiro delas sai do que foi separado), para nada ser contado duas vezes.
 */
export function plano(d: Data, hoje = today(), n = 4) {
  const rs = agenda(d, mais(hoje, -10), mais(hoje, 120), 'receber').filter(v => !v.pago)
  return rs.slice(0, n).map((v, i) => {
    const prox = rs.slice(i + 1).find(r => r.ref > v.ref)?.ref ?? mais(v.ref, 31)
    // dois recebimentos no mesmo dia: só o último do dia carrega as contas
    const divide = rs[i + 1]?.ref !== v.ref
    const contas = divide ? agenda(d, v.ref, mais(prox, -1), 'pagar').filter(x => !x.pago && !x.c.envelopeId) : []
    const divisao = d.divisoes.find(x => x.id === `${v.c.id}:${v.ref}`)?.itens.filter(x => d.envelopes.some(e => e.id === x.envelopeId)) ?? []
    const totalContas = soma(contas, x => x.c.valor), totalDiv = soma(divisao, x => x.valor)
    return { ...v, contas, divisao, totalContas, totalDiv, livre: v.c.valor - totalContas - totalDiv }
  })
}
/** dinheiro livre agora: saldo − envelopes − contas até o próximo recebimento */
export function livreAgora(d: Data, hoje = today()) {
  const prox = agenda(d, mais(hoje, 1), mais(hoje, 45), 'receber').find(v => !v.pago)?.ref ?? diaNoMes(mesDe(hoje), 31)
  const contas = agenda(d, mais(hoje, -60), mais(prox, -1), 'pagar').filter(v => !v.pago)
  const aPagar = soma(contas, v => v.c.envelopeId ? falta(d, v.c) : v.c.valor)
  return { livre: saldoTotal(d, hoje) - separado(d) - aPagar, aPagar, ate: prox }
}
