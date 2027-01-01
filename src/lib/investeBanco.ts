/*
 * A carteira segue o banco: CDB e ações com o valor de lá, e cada aplicação e resgate da conta refletido aqui.
 *  • Cofrinhos já são uma conta do app (dinheiro guardado): entram na tela Investir, mas não somam duas vezes no patrimônio.
 *  • Guardar e resgatar se anulam. Só o rendimento de um resgate é dinheiro novo, e só quando dá para saber quanto foi posto.
 */
import type { Conta, Data, Investimento, Lancamento } from './types'
import { MARCA, chegou, eCofre, type Banco } from './banco'
import { comPonto, doMes, pontoEm, saldoConta, totalAplicado, totalInvestido } from './contas'
import { daysBetween, today } from './date'
import { plano } from './frase'
import type { Achado } from './extrato'
import { uid } from './padrao'

const COFRE = /cofrinho|caixinha/, ACAO = /\b(acoes|acao|bolsa|b3|corretora)\b/
type Tipo = 'cofre' | 'renda' | 'acao'
/** de que é esta aplicação ou resgate; undefined = não é uma */
export function tipoDe(descricao: string): Tipo | undefined { const n = plano(descricao); return COFRE.test(n) ? 'cofre' : !/\b(aplicacao|aplic|resgate|resg)\b/.test(n) || /\baut\w*\b/.test(n) ? undefined : ACAO.test(n) ? 'acao' : 'renda' }

/** Quanto rendeu cada resgate: o que voltou menos o que foi posto. Só casa com um depósito que o tempo explica; na dúvida, zero. */
export function rendeuCada(xs: { id: string; data: string; valor: number }[]): Map<string, number> {
  const postos: { data: string; v: number }[] = [], r = new Map<string, number>()
  // no mesmo dia, o depósito vem antes do resgate
  for (const x of [...xs].sort((a, b) => a.data.localeCompare(b.data) || b.valor - a.valor)) {
    if (x.valor > 0) { postos.push({ data: x.data, v: x.valor }); continue }
    const v = -x.valor, k = postos.map((p, i) => ({ i, dif: v - p.v, teto: Math.ceil(p.v * .0007 * (daysBetween(p.data, x.data) + 1)) + 1 })).filter(p => p.dif >= 0 && p.dif <= p.teto).sort((a, b) => a.dif - b.dif || b.i - a.i)[0]
    r.set(x.id, k?.dif ?? 0); if (k) postos.splice(k.i, 1)
  }
  return r
}
/** valor de hoje menos o aplicado; undefined se faltar saber de algum */
const lucroDe = (ps?: { v: number; posto?: number }[]) => ps?.length && ps.every(p => p.posto !== undefined) ? ps.reduce((s, p) => s + p.v - p.posto!, 0) : undefined
/** soma do que foi posto e ainda não voltou */
const aplicadoDe = (xs: { id: string; valor: number }[], rende: Map<string, number>) => xs.reduce((s, x) => s + x.valor + (rende.get(x.id) ?? 0), 0)

/** O banco manda cofrinho e CDB com o mesmo nome. O que a conta aplicou em CDB diz qual é o CDB; se mais de um couber, undefined. */
export function cdbPelaConta(b: Banco, aplicado: number): string[] | undefined {
  if (aplicado <= 0) return undefined
  const ps = b.contas.flatMap(c => c.partes ?? []).filter(p => !p.acao && p.id), xs = ps.filter(p => p.v >= aplicado * .97 && p.v <= aplicado * 1.15); return xs.length === 1 ? [xs[0].id] : undefined
}
/** o que já se sabia do investimento novo: quanto estava aplicado depois de cada movimento */
const historia = (ms: { id: string; data: string; valor: number }[], rs: Map<string, number>) => { let s = 0; const h = new Map<string, number>(); for (const m of [...ms].sort((a, b) => a.data.localeCompare(b.data))) h.set(m.data, s = Math.max(0, s + m.valor + (rs.get(m.id) ?? 0))); return [...h].map(([data, v]) => ({ data, aplicado: v, atual: v })) }
const doTipo = (i: Investimento, t: Tipo) => t === 'acao' ? i.tipo === 'acoes' || i.tipo === 'fii' : ['cdb', 'lci', 'tesouro', 'fundo', 'outro'].includes(i.tipo)
const movimentos = (xs: Achado[], t: Tipo) => xs.filter(x => x.fit && tipoDe(x.descricao) === t).map(x => ({ id: x.fit!, data: x.data, valor: -x.valor }))
/** quanto a conta aplicou em CDB e ainda não resgatou */
export const emCdb = (d: Data, b: Banco) => { const ms = movimentos(chegou(d, b), 'renda'); return aplicadoDe(ms, rendeuCada(ms)) }

/** deixa a carteira igual ao banco. Não apaga nada: o que a pessoa cadastrou como cofrinho só deixa de somar de novo. */
export function seguirBanco(d: Data, b: Banco, hoje = today()): Data {
  const xs = chegou(d, b), cofre = b.contas.find(c => c.id.startsWith('inv:cofre') && d.contas.some(x => x.id === c.para)), sumidos = new Set(d.apagados.map(a => a.id))
  let inv = d.investimentos, ls = d.lancamentos
  if (cofre && inv.some(i => COFRE.test(plano(i.nome)) && i.dentro === undefined)) inv = inv.map(i => COFRE.test(plano(i.nome)) && i.dentro === undefined ? { ...i, dentro: true } : i)
  // o que rendeu o dinheiro que está nos cofrinhos agora
  const lucro = cofre ? lucroDe(cofre.partes) : undefined, contas = cofre && d.contas.some(c => c.id === cofre.para && c.rendendo !== lucro) ? d.contas.map(c => c.id === cofre.para ? { ...c, rendendo: lucro } : c) : d.contas
  const rende = new Map<string, number>(rendeuCada(movimentos(xs, 'cofre'))), destino = new Map<Tipo, string>()
  for (const t of ['renda', 'acao'] as const) {
    const partes = b.contas.filter(c => c.id.startsWith('inv:resto')).flatMap(c => c.partes ?? []).filter(p => !!p.acao === (t === 'acao')), atual = partes.reduce((s, p) => s + p.v, 0), ms = movimentos(xs, t), rs = rendeuCada(ms), lucro = lucroDe(partes), posto = lucro === undefined ? aplicadoDe(ms, rs) : atual - lucro
    rs.forEach((v, k) => rende.set(k, v))
    const id = `banco:${t}`, livres = inv.filter(i => !i.dentro && !i.exemplo && !i.papel && !COFRE.test(plano(i.nome)) && doTipo(i, t)), eu = inv.find(i => i.banco === t) ?? (livres.length === 1 ? livres[0] : livres.find(i => t === 'renda' && i.tipo === 'cdb' && livres.filter(x => x.tipo === 'cdb').length === 1))
    // sem saber qual dos cadastrados é, ou com cotação própria, não cria outro por cima
    if (!eu && (!atual || sumidos.has(id) || livres.length || inv.some(i => i.papel && doTipo(i, t)))) continue
    if (eu && !atual && !(eu.banco && posto <= 0)) continue
    const antes = eu ? pontoEm(eu, hoje) : undefined, cabe = posto > 0 && posto <= atual * 1.3 && atual <= posto * 1.5, aplicado = !atual ? 0 : cabe ? posto : antes?.aplicado || atual
    destino.set(t, eu?.id ?? id)
    if (eu && eu.banco === t && antes!.data === hoje && antes!.atual === atual && antes!.aplicado === aplicado) continue
    const novo = comPonto({ ...(eu ?? { id, nome: t === 'acao' ? 'Ações' : 'CDB', tipo: t === 'acao' ? 'acoes' : 'cdb', hist: cabe ? historia(ms, rs) : [] }), banco: t }, hoje, aplicado, atual); inv = eu ? inv.map(i => i.id === eu.id ? novo : i) : [...inv, novo]
  }
  // aplicação e resgate que o app não tem entram como transferência, da conta para o investimento ou de volta
  const conv = new Map<string, Achado & { alvo: string }>(), novas: Lancamento[] = []
  for (const x of xs) {
    const t = tipoDe(x.descricao), alvo = t && t !== 'cofre' ? destino.get(t) : undefined; if (!alvo || !x.fit?.startsWith(MARCA)) continue
    if (x.ja) { if (x.ja.tipo !== 'transferencia' && !x.ja.compromissoId && !x.ja.dividaId && !x.ja.reembolsoDe) conv.set(x.ja.id, { ...x, alvo }); continue }
    novas.push({ id: uid(), criadoEm: new Date().toISOString(), tipo: 'transferencia', valor: Math.abs(x.valor), data: x.data, descricao: x.descricao, contaId: x.valor < 0 ? x.conta : '', ...(x.valor > 0 ? { paraContaId: x.conta } : {}), investimentoId: alvo, fit: x.fit })
  }
  if (conv.size || novas.length) ls = [...ls.map(l => { const x = conv.get(l.id); return x ? { ...l, tipo: 'transferencia' as const, categoriaId: undefined, fora: undefined, investimentoId: x.alvo, contaId: x.valor < 0 ? x.conta : '', paraContaId: x.valor > 0 ? x.conta : undefined } : l }), ...novas]
  // o rendimento de cada resgate que já está no app
  const certo = (l: Lancamento) => l.tipo === 'transferencia' && l.fit && rende.has(l.fit) ? rende.get(l.fit) || undefined : l.rendeu
  if (ls.some(l => certo(l) !== l.rendeu)) ls = ls.map(l => { const v = certo(l); return v === l.rendeu ? l : { ...l, rendeu: v } })
  return inv === d.investimentos && ls === d.lancamentos && contas === d.contas ? d : { ...d, contas, investimentos: inv, lancamentos: ls }
}

/** a caixinha de investimentos: quanto tem hoje, e quanto foi guardado e resgatado no mês. O que veio do banco vale mais que o anotado à mão. */
export function caixinha(d: Data, mes: string, hoje = today()): { total: number; guardou: number; tirou: number } {
  const cofres = new Set(d.contas.filter(eCofre).map(c => c.id)), xs = d.lancamentos.filter(l => l.tipo === 'transferencia' && l.data.startsWith(mes) && l.data <= hoje && (l.investimentoId || cofres.has(l.contaId) !== cofres.has(l.paraContaId ?? ''))), doBanco = xs.filter(l => l.fit), ys = doBanco.length ? doBanco : xs
  let guardou = 0, tirou = 0; for (const l of ys) if (l.investimentoId ? l.contaId : cofres.has(l.paraContaId ?? '')) guardou += l.valor; else tirou += l.valor
  return { total: totalInvestido(d, hoje) + guardadosDa(d, hoje).reduce((s, x) => s + x.atual, 0), guardou, tirou }
}
/** Do que saiu a mais no mês (`falta`), quanto foi pago com dinheiro tirado dos cofrinhos. Desconta o que foi guardado no mesmo mês e o rendimento, que já conta como entrada. */
export function doCofrinho(d: Data, mes: string, falta: number, hoje = today()): number {
  if (falta <= 0) return 0
  const cofres = new Set(d.contas.filter(eCofre).map(c => c.id)), xs = d.lancamentos.filter(l => l.tipo === 'transferencia' && !l.investimentoId && l.data.startsWith(mes) && l.data <= hoje && cofres.has(l.contaId) !== cofres.has(l.paraContaId ?? '')), doBanco = xs.filter(l => l.fit)
  return Math.min(falta, Math.max(0, (doBanco.length ? doBanco : xs).reduce((s, l) => s + (cofres.has(l.contaId) ? l.valor - (l.rendeu ?? 0) : -l.valor), 0)))
}
/** quanto rendeu: o que está aplicado hoje e, à parte, o que já voltou para a conta no mês */
export function rendimento(d: Data, mes: string, hoje = today()): { agora: number; voltou: number; sabe: boolean } {
  const cs = guardadosDa(d, hoje), agora = totalInvestido(d, hoje) - totalAplicado(d, hoje) + cs.reduce((s, x) => s + x.atual - x.aplicado, 0), voltou = doMes(d, mes, 'entrada').reduce((s, l) => s + (l.rendeu ?? 0), 0)
  return { agora, voltou, sabe: agora !== 0 || voltou !== 0 || cs.some(x => x.conta.rendendo !== undefined) }
}
/** cofrinhos e poupança como aparecem na tela Investir: quanto tem e quanto foi posto, quando os movimentos explicam o saldo */
export function guardadosDa(d: Data, hoje = today()): { conta: Conta; atual: number; aplicado: number; dentro: Investimento[] }[] {
  const dentro = d.investimentos.filter(i => i.dentro), xs = d.contas.filter(c => !c.arquivada && eCofre(c)).map(conta => {
    const atual = saldoConta(d, conta.id, hoje), posto = d.lancamentos.reduce((s, l) => l.tipo !== 'transferencia' || l.data > hoje ? s : l.paraContaId === conta.id ? s + l.valor : l.contaId === conta.id ? s - l.valor + (l.rendeu ?? 0) : s, 0)
    return { conta, atual, aplicado: conta.rendendo !== undefined ? atual - conta.rendendo : posto > 0 && posto <= atual && atual <= posto * 1.15 ? posto : atual, dentro: [] as Investimento[] }
  }).filter(x => x.atual > 0)
  const alvo = xs.find(x => COFRE.test(plano(x.conta.nome))) ?? xs[0]; if (alvo) alvo.dentro = dentro; return xs
}
