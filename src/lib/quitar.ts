import type { Data, Lancamento } from './types'
import { divisaoDe, mesmoVenc, noEnvelope, pagamentosDe, type Vencimento } from './contas'
import { uid } from './padrao'

export interface ComoPagou { /** pagou só uma parte; o resto continua em aberto */ parcial?: boolean; /** juros (+) ou desconto (−) já dentro do valor */ extra?: number }
/** Paga ou recebe um vencimento: lança o valor, usa o envelope da conta e aplica a divisão combinada. */
export function quitar(d: Data, v: Vencimento, valor: number, contaId: string, data: string, como: ComoPagou = {}): Data {
  const c = v.c, partes = pagamentosDe(d, c.id).filter(l => l.ref && mesmoVenc(c, l.ref, v.chave))
  if (partes.some(l => !l.parcial)) return d
  const id = uid()
  const lanc: Lancamento = { id, valor, data, descricao: c.nome, contaId, compromissoId: c.id, ref: v.chave, criadoEm: new Date().toISOString(), ...(como.parcial ? { parcial: true } : {}), ...(como.extra ? { extra: como.extra } : {}),
    ...(c.direcao === 'receber' ? { tipo: 'entrada', categoriaId: c.categoriaId } : c.cartaoId ? { tipo: 'transferencia', paraContaId: c.cartaoId } : { tipo: 'gasto', categoriaId: c.categoriaId }) }
  const movs = [...d.movs]
  if (c.direcao === 'pagar' && c.envelopeId) {
    const usa = Math.min(valor, Math.max(0, noEnvelope(d, c.envelopeId)))
    if (usa) movs.push({ id: uid(), envelopeId: c.envelopeId, valor: -usa, data, lancId: id })
  }
  // a divisão entra uma vez só, no primeiro dinheiro que cair
  if (c.direcao === 'receber' && !partes.length) divisaoDe(d, v)?.itens.forEach(i => { if (i.valor) movs.push({ id: uid(), envelopeId: i.envelopeId, valor: i.valor, data, lancId: id }) })
  return { ...d, lancamentos: [...d.lancamentos, lanc], movs }
}
