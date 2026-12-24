import type { Colecao, Data, Lancamento } from './types'
import { comAporte } from './contas'

/** Tira um item e tudo que dependia dele. */
export function remover(d: Data, c: Colecao, id: string): Data {
  let n = { ...d, [c]: (d[c] as { id: string }[]).filter(x => x.id !== id) } as Data
  if (c === 'lancamentos') {
    const l = d.lancamentos.find(x => x.id === id)
    n.movs = n.movs.filter(m => m.lancId !== id)
    if (l?.investimentoId) n = mexerInvest(n, l, l.contaId ? -1 : 1)
  }
  if (c === 'envelopes') n = { ...n, movs: n.movs.filter(m => m.envelopeId !== id), divisoes: n.divisoes.map(x => ({ ...x, itens: x.itens.filter(i => i.envelopeId !== id) })), compromissos: n.compromissos.map(x => x.envelopeId === id ? { ...x, envelopeId: undefined } : x), itens: n.itens.map(x => x.envelopeId === id ? { ...x, envelopeId: undefined } : x) }
  if (c === 'compromissos') n = { ...n, divisoes: n.divisoes.filter(x => !x.id.startsWith(id + ':')) }
  if (c === 'categorias') n = { ...n, categorias: n.categorias.map(x => x.pai === id ? { ...x, pai: undefined } : x) }
  return n
}
const mexerInvest = (d: Data, l: Lancamento, sinal: number): Data => ({ ...d, investimentos: d.investimentos.map(i => i.id === l.investimentoId ? comAporte(i, l.data, sinal * l.valor, l.cotas) : i) })
