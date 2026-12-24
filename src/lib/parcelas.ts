/* Compra parcelada: um lançamento por mês, ligados pelo mesmo grupo. */
import type { Data, Lancamento } from './types'
import { diaNoMes, mesDe, somaMes } from './contas'
import { uid } from './padrao'

/** divide em n meses sem perder centavo (a sobra vai na primeira, como faz a loja) */
export function parcelar(l: Lancamento, n: number): Lancamento[] {
  if (n < 2) return [l]
  const base = Math.floor(l.valor / n), sobra = l.valor - base * n, grupo = l.parcela?.grupo ?? uid(), dia = Number(l.data.slice(8))
  return Array.from({ length: n }, (_, k) => ({ ...l, id: k ? uid() : l.id, valor: base + (k ? 0 : sobra), data: k ? diaNoMes(somaMes(mesDe(l.data), k), dia) : l.data, parcela: { i: k + 1, n, grupo } }))
}
export const irmas = (d: Data, l: Lancamento) => l.parcela ? d.lancamentos.filter(x => x.parcela?.grupo === l.parcela!.grupo) : []
/** esta e as próximas parcelas */
export const seguintes = (d: Data, l: Lancamento) => irmas(d, l).filter(x => x.parcela!.i >= l.parcela!.i)
