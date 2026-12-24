import type { Data, Lancamento } from './types'
import { noEnvelope, type Vencimento } from './contas'
import { uid } from './padrao'

/** Paga ou recebe um vencimento: lança o valor, usa o envelope da conta e aplica a divisão combinada. */
export function quitar(d: Data, v: Vencimento, valor: number, contaId: string, data: string): Data {
  if (d.lancamentos.some(l => l.compromissoId === v.c.id && l.ref === v.ref)) return d
  const id = uid(), c = v.c
  const lanc: Lancamento = { id, valor, data, descricao: c.nome, contaId, compromissoId: c.id, ref: v.ref, criadoEm: new Date().toISOString(),
    ...(c.direcao === 'receber' ? { tipo: 'entrada', categoriaId: c.categoriaId } : c.cartaoId ? { tipo: 'transferencia', paraContaId: c.cartaoId } : { tipo: 'gasto', categoriaId: c.categoriaId }) }
  const movs = [...d.movs]
  if (c.direcao === 'pagar' && c.envelopeId) {
    const usa = Math.min(valor, Math.max(0, noEnvelope(d, c.envelopeId)))
    if (usa) movs.push({ id: uid(), envelopeId: c.envelopeId, valor: -usa, data, lancId: id })
  }
  if (c.direcao === 'receber') d.divisoes.find(x => x.id === `${c.id}:${v.ref}`)?.itens.forEach(i => { if (i.valor) movs.push({ id: uid(), envelopeId: i.envelopeId, valor: i.valor, data, lancId: id }) })
  return { ...d, lancamentos: [...d.lancamentos, lanc], movs }
}
