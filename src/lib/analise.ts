/* Números para a tela Insights: período contra período, por mês, por dia da semana e previsão do mês. */
import type { Data, Lancamento } from './types'
import { daysBetween, parse, today } from './date'
import { agenda, diaNoMes, entrouNoMes, gastoAte, liquidos, mais, mesDe, raiz, somaMes, ultimoDia } from './contas'

const soma = <T>(xs: T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0)
const VAZIAS = /\b(ltda|me|sa|s a|eireli|com br|com|br|viage[mn]s?|trip|pag|pgto|pagto|pagamento|compra|cartao|debito|credito|pix|enviado|sao paulo|loja|filial)\b/g
/** "UBER *TRIP 123", "Uber viagem" e "uber" viram o mesmo lugar */
export function chaveLugar(nome: string) { const n = nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]+/g, ' '), k = n.replace(VAZIAS, ' ').replace(/\s+/g, ' ').trim(); return k.length > 1 ? k : nome.toLowerCase().trim() }
export function periodo(d: Data, dias: number, ate = today()) {
  const de = mais(ate, 1 - dias), ls = liquidos(d).filter(l => l.data >= de && l.data <= ate), gastos = ls.filter(l => l.tipo === 'gasto'), entradas = ls.filter(l => l.tipo === 'entrada')
  const saiu = soma(gastos, l => l.valor), entrou = soma(entradas, l => l.valor)
  // dias de uso: quem começou há 5 dias não divide o gasto por 30
  const primeiro = d.lancamentos.reduce((m, l) => l.data < m ? l.data : m, ate), usados = Math.max(1, Math.min(dias, daysBetween(primeiro, ate) + 1))
  const cat = new Map<string, number>(), lugar = new Map<string, { nome: string; n: number; total: number }>(), semana = Array.from({ length: 7 }, () => 0)
  for (const l of gastos) {
    const k = raiz(d.categorias, l.categoriaId)?.id ?? ''; cat.set(k, (cat.get(k) ?? 0) + l.valor)
    const nk = chaveLugar(l.descricao), v = lugar.get(nk) ?? { nome: l.descricao, n: 0, total: 0 }; v.n++; v.total += l.valor; lugar.set(nk, v)
    semana[parse(l.data).getDay()] += l.valor
  }
  return {
    de, ate, saiu, entrou, sobrou: entrou - saiu, porDia: Math.round(saiu / usados), guardou: entrou ? Math.round((entrou - saiu) / entrou * 100) : null, n: gastos.length,
    maior: [...gastos].sort((a, b) => b.valor - a.valor)[0], semana, semGasto: Math.max(0, usados - new Set(gastos.map(l => l.data)).size),
    cats: [...cat].map(([id, total]) => ({ id, total, cat: d.categorias.find(c => c.id === id) })).sort((a, b) => b.total - a.total),
    lugares: [...lugar.values()].sort((a, b) => b.total - a.total).slice(0, 8),
  }
}
export const mesAMes = (d: Data, n = 6, hoje = today()) => Array.from({ length: n }, (_, i) => { const mes = somaMes(mesDe(hoje), i - n + 1); return { mes, entrou: entrouNoMes(d, mes, hoje), saiu: gastoAte(d, mes, hoje) } })
/** o mesmo gasto apareceu uma vez só e também no mês passado */
const mensal = (d: Data, l: Lancamento) => d.lancamentos.some(x => x !== l && x.tipo === 'gasto' && x.descricao.toLowerCase() === l.descricao.toLowerCase() && mesDe(x.data) === somaMes(mesDe(l.data), -1)) && l.valor >= 20000
/**
 * Quanto o mês deve fechar: o que já saiu + contas em aberto do mês + o ritmo do dia a dia nos dias que faltam.
 * O ritmo deixa de fora os pagamentos de contas fixas, que já entram pelo valor delas.
 */
export function previsao(d: Data, hoje = today()) {
  const mes = mesDe(hoje), dia = Number(hoje.slice(8)), faltam = ultimoDia(mes) - dia, saiu = gastoAte(d, mes, hoje)
  const soltos = d.lancamentos.filter(l => l.tipo === 'gasto' && !l.compromissoId && !l.parcela && l.data > mais(hoje, -30) && l.data <= hoje), valores = soltos.map(l => l.valor).sort((a, b) => a - b), meio = valores[valores.length >> 1] ?? 0
  // aluguel, IPVA, um móvel: um gasto muito maior que o de costume acontece uma vez, não um pouco por dia
  const solto = soma(soltos.filter(l => l.valor < meio * 8 || soltos.length < 3 && !mensal(d, l)), l => l.valor)
  const jaMarcadas = soma(d.lancamentos.filter(l => l.tipo === 'gasto' && l.data > hoje && mesDe(l.data) === mes), l => l.valor)
  const contas = soma(agenda(d, diaNoMes(mes, 1), diaNoMes(mes, 31), 'pagar').filter(v => !v.pago && !v.c.cartaoId), v => v.valor)
  return { saiu, contas: contas + jaMarcadas, ritmo: Math.round(solto / 30 * faltam), total: saiu + contas + jaMarcadas + Math.round(solto / 30 * faltam) }
}
/** aumento em % (null quando não há com o que comparar) */
export const variacao = (agora: number, antes: number) => antes > 0 ? Math.round((agora - antes) / antes * 100) : null
