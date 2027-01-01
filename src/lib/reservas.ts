/*
 * A reserva do cartão é uma só, e cada cofrinho do banco vale por uma reserva.
 *  • Faturas do mesmo cartão dividem uma reserva com o nome dele.
 *  • Fatura paga direto no banco fecha a conta cadastrada, mesmo que o valor tenha mudado um pouco.
 *  • O banco não manda o nome do cofrinho: a pessoa diz uma vez qual é qual, e a reserva segue o valor dele.
 */
import type { Banco } from './banco'
import { agenda, mais, noEnvelope, temFatura, type Vencimento } from './contas'
import { daysBetween, today } from './date'
import { cofrinho } from './extrato'
import type { Compromisso, Conta, Data, Envelope } from './types'

const faturasDe = (d: Data, cartao: string) => d.compromissos.filter(c => c.cartaoId === cartao && c.direcao === 'pagar')
const cartoes = (d: Data) => d.contas.filter(c => c.tipo === 'cartao' && !c.arquivada && !temFatura(c))
const abertas = (d: Data, cartao: string, hoje: string): Vencimento[] => { const cs = faturasDe(d, cartao); return cs.length ? agenda({ ...d, compromissos: cs }, mais(hoje, -40), mais(hoje, 70), 'pagar').filter(v => v.c.cartaoId === cartao && !v.c.auto && !v.pago) : [] }

/** "Cartão janeiro" e "Cartão fevereiro" viram uma reserva só, com o dinheiro das duas */
export function umaReserva(d: Data): Data {
  let r = d
  for (const c of cartoes(d)) {
    const ids = [...new Set(faturasDe(r, c.id).map(x => x.envelopeId).filter((x): x is string => !!x && r.envelopes.some(e => e.id === x)))]; if (ids.length < 2) continue
    const fica = ids[0], some = new Set(ids.slice(1)), troca = <T extends { envelopeId?: string }>(x: T): T => x.envelopeId && some.has(x.envelopeId) ? { ...x, envelopeId: fica } : x
    r = { ...r, envelopes: r.envelopes.filter(e => !some.has(e.id)).map(e => e.id === fica ? { ...e, nome: c.nome, meta: undefined, prazo: undefined, arquivado: undefined } : e), movs: r.movs.map(troca), compromissos: r.compromissos.map(troca), investimentos: r.investimentos.map(troca), itens: r.itens.map(troca),
      divisoes: r.divisoes.map(v => { const m = new Map<string, number>(); for (const i of v.itens) { const k = some.has(i.envelopeId) ? fica : i.envelopeId; m.set(k, (m.get(k) ?? 0) + i.valor) } return { ...v, itens: [...m].map(([envelopeId, valor]) => ({ envelopeId, valor })) } }) }
  }
  return r
}
/** o pagamento que já saiu do banco para o cartão fecha a fatura cadastrada de valor parecido (até 5% de diferença) */
export function fecharPagas(d: Data, hoje = today()): Data {
  let r = d
  for (const c of cartoes(d)) for (const v of abertas(d, c.id, hoje).sort((a, b) => a.ref.localeCompare(b.ref))) {
    const l = r.lancamentos.filter(l => l.tipo === 'transferencia' && l.paraContaId === c.id && !l.compromissoId && l.data <= hoje && daysBetween(l.data, v.ref) <= 25 && daysBetween(v.ref, l.data) <= 10 && Math.abs(l.valor - v.valor) <= v.valor * .05).sort((a, b) => Math.abs(a.valor - v.valor) - Math.abs(b.valor - v.valor))[0]
    if (l) r = { ...r, lancamentos: r.lancamentos.map(x => x === l ? { ...x, compromissoId: v.c.id, ref: v.chave } : x) }
  }
  return r
}
/** Uma fatura acabou de ser paga e a próxima ainda tem um valor chutado: o palpite são as compras feitas depois do pagamento anterior. */
export function proximaFatura(d: Data, hoje = today()): { v: Vencimento; conta: Conta; palpite: number } | undefined {
  for (const conta of cartoes(d)) {
    const pagos = d.lancamentos.filter(l => l.tipo === 'transferencia' && l.paraContaId === conta.id && l.data <= hoje).sort((a, b) => b.data.localeCompare(a.data)), ult = pagos[0]
    if (!ult?.fit || !ult.compromissoId || daysBetween(ult.data, hoje) > 40) continue
    const v = abertas(d, conta.id, hoje).sort((a, b) => a.ref.localeCompare(b.ref))[0]; if (!v || v.c.compras || v.c.repete !== 'unica') continue
    return { v, conta, palpite: gastoNo(d, conta.id, pagos[1]?.data ?? mais(ult.data, -30), hoje) }
  }
}
/** compras do cartão depois deste dia, com as devoluções descontadas */
const gastoNo = (d: Data, cartao: string, depois: string, ate: string) => Math.max(0, d.lancamentos.reduce((s, l) => l.contaId === cartao && l.data > depois && l.data <= ate && l.tipo !== 'transferencia' ? s + (l.tipo === 'gasto' ? l.valor : -l.valor) : s, 0))
/** a pessoa disse quanto falta: daqui em diante as compras novas do cartão entram sozinhas */
export const dizerFatura = (d: Data, c: Compromisso, valor: number, hoje = today()): Data => acompanhar({ ...d, compromissos: d.compromissos.map(x => x.id === c.id ? { ...x, valor, compras: { de: hoje, base: valor, antes: d.lancamentos.filter(l => l.contaId === c.cartaoId && l.data >= mais(hoje, -5)).map(l => l.fit ?? l.id) } } : x) }, hoje)
/** põe em dia as faturas que somam as compras, e a meta da reserva delas */
export function acompanhar(d: Data, hoje = today()): Data {
  let mudou = false; const metas = new Map<string, number>()
  const compromissos = d.compromissos.map(c => {
    if (!c.compras || !c.cartaoId || d.lancamentos.some(l => l.compromissoId === c.id && !l.parcial)) return c
    const { de, base, antes } = c.compras, ja = new Set(antes), valor = Math.max(0, base + d.lancamentos.reduce((s, l) => l.contaId === c.cartaoId && l.data >= mais(de, -5) && l.data <= hoje && !ja.has(l.fit ?? l.id) && l.tipo !== 'transferencia' ? s + (l.tipo === 'gasto' ? l.valor : -l.valor) : s, 0))
    if (c.envelopeId) metas.set(c.envelopeId, valor); if (valor === c.valor) return c
    mudou = true; return { ...c, valor }
  })
  const envelopes = d.envelopes.map(e => { const m = metas.get(e.id); if (!m || e.meta === m) return e; mudou = true; return { ...e, meta: m } })
  return mudou ? { ...d, compromissos, envelopes } : d
}

// ---------------- cofrinhos do banco ----------------
export const cofresDoBanco = (b: Banco | null) => b?.contas.filter(c => c.id.startsWith('inv:cofre:')).flatMap(c => c.partes ?? []).filter(p => p.id).sort((x, y) => y.v - x.v) ?? []
const mov = (e: Envelope) => `cofre:${e.id}`
/** a reserva fica com o valor dos cofrinhos ligados a ela; só mexe quando o banco manda um valor novo, para não desfazer o que foi guardado no app há pouco */
export function seguirCofres(d: Data, b: Banco | null, hoje = today()): Data {
  const ps = cofresDoBanco(b); if (!ps.length) return d
  let r = d
  for (const e of d.envelopes) {
    if (!e.cofres?.length) continue
    const v = ps.filter(p => e.cofres!.includes(p.id)).reduce((s, p) => s + p.v, 0); if (v === e.cofreVisto) continue
    const dif = v - noEnvelope(r, e.id), antes = r.movs.find(m => m.id === mov(e)), total = (antes?.valor ?? 0) + dif
    r = { ...r, envelopes: r.envelopes.map(x => x.id === e.id ? { ...x, cofreVisto: v } : x), movs: !dif ? r.movs : [...r.movs.filter(m => m.id !== mov(e)), ...(total ? [{ id: mov(e), envelopeId: e.id, valor: total, data: hoje, obs: 'valor do banco' }] : [])] }
  }
  return r
}
/** qual cofrinho é qual: { cofrinho: reserva } */
export function ligarCofres(d: Data, b: Banco, qual: Record<string, string>, hoje = today()): Data {
  const conta = cofrinho(d)
  return seguirCofres({ ...d, envelopes: d.envelopes.map(e => { const cofres = Object.keys(qual).filter(k => qual[k] === e.id); return cofres.length ? { ...e, cofres, cofreVisto: undefined, contaId: conta ?? e.contaId } : e.cofres ? { ...e, cofres: undefined, cofreVisto: undefined } : e }) }, b, hoje)
}
