/*
 * Todas as contas do app: saldos, gastos do mês, vencimentos, orçamento, envelopes, carteira.
 * Só funções puras (recebem os dados e a data de hoje), para dar para testar cada uma.
 */
import type { Categoria, Compromisso, Conta, Data, Envelope, Investimento, Lancamento, Repete } from './types'
import { addDays, daysBetween, iso, pad, parse, today } from './date'
import { diaUtil, util } from './feriados'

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
export const totalInvestido = (d: Data, ate = today()) => soma(d.investimentos.filter(i => !i.dentro), i => pontoEm(i, ate).atual)
export const totalAplicado = (d: Data, ate = today()) => soma(d.investimentos.filter(i => !i.dentro), i => pontoEm(i, ate).aplicado)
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
/** quantas cotas esse dinheiro compra pelo último preço conhecido */
export function cotasDe(i: Investimento, valor: number) { const v = i.hist.at(-1)?.atual; return i.qtd && v ? Math.round(Math.abs(valor) / (v / i.qtd) * 1e8) / 1e8 : 0 }
/** aporte (+) ou resgate (−): mexe no aplicado e no valor atual a partir da data */
/** quanto rendeu no mês, tirando o que foi aplicado ou resgatado; null sem valor anotado antes do mês */
export function rendeuNoMes(i: Investimento, mes = mesDe(today())) {
  const a = i.hist.filter(h => h.data < `${mes}-01`).at(-1), b = i.hist.filter(h => mesDe(h.data) <= mes).at(-1)
  return a && b && mesDe(b.data) === mes ? b.atual - a.atual - (b.aplicado - a.aplicado) : null
}
export function comAporte(i: Investimento, data: string, valor: number, cotas = cotasDe(i, valor)): Investimento {
  // o valor estimado do dia vira ponto de verdade: senão a próxima estimativa esqueceria o aporte
  const antes = pontoEm(i, data), comHoje = i.hist.some(h => h.data === data) ? i.hist : [...i.hist, { ...antes, data }]
  return { ...i, ...(i.qtd !== undefined && { qtd: Math.max(0, Math.round((i.qtd + Math.sign(valor) * cotas) * 1e8) / 1e8) }), hist: comHoje.map(h => h.data >= data ? { data: h.data, aplicado: Math.max(0, h.aplicado + valor), atual: Math.max(0, h.atual + valor) } : h).sort((a, b) => a.data.localeCompare(b.data)) }
}

// ---------------- mês ----------------
type Guarda<T> = { n: number; c: Data['contas']; f?: boolean; x: T }
const guardaLiq = new WeakMap<Lancamento[], Guarda<Lancamento[]>>(), guardaMes = new WeakMap<Lancamento[], Guarda<Map<string, Lancamento[]>>>()
const lembra = <T,>(g: WeakMap<Lancamento[], Guarda<T>>, d: Data, faz: () => T): T => { const p = g.get(d.lancamentos), f = d.settings.faturaPaga; if (p && p.n === d.lancamentos.length && p.c === d.contas && p.f === f) return p.x; const x = faz(); g.set(d.lancamentos, { n: d.lancamentos.length, c: d.contas, f, x }); return x }
/** categoria da fatura paga, quando o cartão conta no pagamento */
export const CAT_FATURA = 'fatura-cartao'
/**
 * O que conta em entradas e saídas:
 *  • o reembolso abate do gasto, e só conta o que passar do valor dele;
 *  • o que a pessoa marcou para não contar fica de fora, e dinheiro que entra no cartão nunca é renda;
 *  • guardar e resgatar se anulam: do resgate, só o rendimento conta;
 *  • com `faturaPaga`, o gasto do cartão é a fatura, no dia em que sai da conta, e não cada compra.
 */
export const liquidos = (d: Data): Lancamento[] => lembra(guardaLiq, d, () => {
  const gastos = new Map(d.lancamentos.filter(l => l.tipo === 'gasto').map(l => [l.id, l])), volta = new Map<string, number>(), sobra = new Map<string, number>()
  for (const l of d.lancamentos) { const g = l.tipo === 'entrada' && l.reembolsoDe ? gastos.get(l.reembolsoDe) : undefined; if (!g) continue; const usa = Math.min(l.valor, g.valor - (volta.get(g.id) ?? 0)); volta.set(g.id, (volta.get(g.id) ?? 0) + usa); sobra.set(l.id, l.valor - usa) }
  const xs = volta.size ? d.lancamentos.map(l => volta.has(l.id) ? { ...l, valor: l.valor - volta.get(l.id)! } : sobra.has(l.id) ? { ...l, valor: sobra.get(l.id)! } : l).filter(l => l.valor > 0) : d.lancamentos
  const cartao = new Set(d.contas.filter(c => c.tipo === 'cartao').map(c => c.id)), paga = d.settings.faturaPaga, rend = d.categorias.find(c => c.tipo === 'entrada' && /rend|invest/i.test(c.nome))?.id
  return xs.flatMap((l): Lancamento[] => l.fora || cartao.has(l.contaId) && (l.tipo === 'entrada' || paga && l.tipo === 'gasto') ? []
    : paga && l.tipo === 'transferencia' && l.contaId && l.paraContaId && cartao.has(l.paraContaId) && !cartao.has(l.contaId) ? [{ ...l, tipo: 'gasto', categoriaId: CAT_FATURA }]
    : l.tipo === 'transferencia' && l.rendeu ? [{ ...l, tipo: 'entrada', valor: l.rendeu, categoriaId: rend }] : [l])
})
/** lançamentos do mês; o índice por mês é montado uma vez por versão dos dados, para anos de uso não pesarem */
export function doMes(d: Data, mes: string, tipo?: Lancamento['tipo']) {
  const xs = lembra(guardaMes, d, () => { const ix = new Map<string, Lancamento[]>(); for (const l of liquidos(d)) { const m = mesDe(l.data), v = ix.get(m); if (v) v.push(l); else ix.set(m, [l]) } return ix }).get(mes) ?? []; return tipo ? xs.filter(l => l.tipo === tipo) : [...xs]
}
/** liga ou desliga o cartão contando no pagamento */
export const contarFatura = (d: Data, sim: boolean): Data => ({ ...d, settings: { ...d.settings, faturaPaga: sim || undefined }, categorias: !sim || d.categorias.some(c => c.id === CAT_FATURA) ? d.categorias : [...d.categorias, { id: CAT_FATURA, nome: 'Fatura do cartão', icone: '💳', cor: '#8b7fb8', tipo: 'gasto' }] })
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
/** limite da categoria naquele mês (o do mês vence o de sempre) */
export const limiteEm = (c: Categoria, mes: string) => c.limites?.[mes] ?? c.orcamento
/** sobra (+) ou estouro (−) que vem dos meses anteriores, nas categorias que acumulam */
export function veioDeAntes(d: Data, c: Categoria, mes: string) {
  if (!c.acumula || c.acumula >= mes) return 0
  let s = 0; for (let m = c.acumula < somaMes(mes, -24) ? somaMes(mes, -24) : c.acumula; m < mes; m = somaMes(m, 1)) { const l = limiteEm(c, m); if (l) s += l - soma(doMes(d, m, 'gasto').filter(x => c.pai ? x.categoriaId === c.id : raiz(d.categorias, x.categoriaId)?.id === c.id), x => x.valor) }
  return s
}
export function orcamento(d: Data, mes: string) {
  const gastos = new Map(porCategoria(d, mes).map(x => [x.id, x.total]))
  const porSub = new Map<string, number>(); for (const l of doMes(d, mes, 'gasto')) if (l.categoriaId) porSub.set(l.categoriaId, (porSub.get(l.categoriaId) ?? 0) + l.valor)
  const conta = (cat: Categoria) => { const usado = (cat.pai ? porSub : gastos).get(cat.id) ?? 0, veio = veioDeAntes(d, cat, mes), limite = Math.max(0, limiteEm(cat, mes)! + veio); return { cat, usado, limite, veio, resta: limite - usado, pct: limite ? (usado / limite) * 100 : usado ? 999 : 0, nivel: nivel(usado, limite) } }
  const com = d.categorias.filter(c => c.tipo === 'gasto' && limiteEm(c, mes)).map(conta).sort((a, b) => b.pct - a.pct), itens = com.filter(i => !i.cat.pai), subs = com.filter(i => i.cat.pai)
  const limite = soma(itens, i => i.limite), usado = soma(itens, i => i.usado)
  return { itens, subs, limite, usado, resta: limite - usado }
}

// ---------------- vencimentos ----------------
export const REPETE: Record<Repete, { nome: string; meses?: number; dias?: number }> = {
  semanal: { nome: 'Toda semana', dias: 7 }, quinzenal: { nome: 'A cada 2 semanas', dias: 14 }, mensal: { nome: 'Todo mês', meses: 1 }, bimestral: { nome: 'A cada 2 meses', meses: 2 },
  trimestral: { nome: 'A cada 3 meses', meses: 3 }, semestral: { nome: 'A cada 6 meses', meses: 6 }, anual: { nome: 'Todo ano', meses: 12 }, unica: { nome: 'Só uma vez' },
}
/** datas combinadas em que o compromisso vence dentro do período (antes de empurrar fim de semana) */
export function vencimentos(c: Compromisso, de: string, ate: string): string[] {
  const fim = c.fim && c.fim < ate ? c.fim : ate, fora = (v: string) => !!c.pulados?.includes(v)
  if (c.repete === 'unica') return c.inicio >= de && c.inicio <= fim && !fora(c.inicio) ? [c.inicio] : []
  const out: string[] = [], { dias, meses = 1 } = REPETE[c.repete] ?? REPETE.mensal
  if (dias) {
    const pula = Math.max(0, Math.floor(daysBetween(c.inicio, de) / dias))
    for (let v = mais(c.inicio, pula * dias), i = 0; v <= fim && i < 2000; v = mais(v, dias), i++) if (v >= de && !fora(v)) out.push(v)
    return out
  }
  const dia = Number(c.inicio.slice(8)), [ay, am] = c.inicio.split('-').map(Number), [by, bm] = de.split('-').map(Number)
  // pula direto para perto do começo do período
  let mes = somaMes(mesDe(c.inicio), Math.max(0, Math.floor(((by - ay) * 12 + bm - am) / meses)) * meses)
  for (let i = 0; i < 600; i++, mes = somaMes(mes, meses)) {
    const v = c.diaUtil ? diaUtil(mes, c.diaUtil) : diaNoMes(mes, dia)
    if (v > fim) break
    if (v >= de && v >= c.inicio && !fora(v)) out.push(v)
  }
  return out
}
/** o dia em que cai de verdade, se a conta foge de fim de semana e feriado */
export const cairEm = (c: Compromisso, ref: string) => { if (!c.ajuste) return ref; let d = ref; while (!util(d)) d = mais(d, c.ajuste === 'antes' ? -1 : 1); return d }

/** o vencimento gravado no pagamento é o mesmo deste? Compara o período, para mudar o dia da conta não desfazer o que já foi pago. */
export function mesmoVenc(c: Compromisso, a: string, b: string) {
  if (a === b || c.repete === 'unica') return true
  const { dias, meses = 1 } = REPETE[c.repete] ?? REPETE.mensal
  return dias ? Math.abs(daysBetween(a, b)) < dias / 2 : meses === 12 ? a.slice(0, 4) === b.slice(0, 4) : mesDe(a) === mesDe(b)
}
const porConta = new WeakMap<Lancamento[], Map<string, Lancamento[]>>()
/** pagamentos de cada compromisso (o índice vale enquanto a lista de lançamentos não muda) */
export function pagamentosDe(d: Data, id: string): Lancamento[] {
  let m = porConta.get(d.lancamentos)
  if (!m) { m = new Map(); for (const l of d.lancamentos) if (l.compromissoId) m.set(l.compromissoId, [...(m.get(l.compromissoId) ?? []), l]); porConta.set(d.lancamentos, m) }
  return m.get(id) ?? []
}
/** média dos últimos pagamentos de uma conta que varia; sem histórico, o valor cadastrado */
export function valorPrevisto(d: Data, c: Compromisso, ref: string) {
  const fixo = Object.entries(c.valores ?? {}).find(([k]) => mesmoVenc(c, k, ref))
  if (fixo) return fixo[1]
  if (!c.varia) return c.valor
  const xs = pagamentosDe(d, c.id).filter(l => l.ref && l.ref < ref && !l.parcial).sort((a, b) => b.ref!.localeCompare(a.ref!)).slice(0, 3)
  return xs.length ? Math.round(soma(xs, l => l.valor) / xs.length) : c.valor
}
/** `ref` é o dia que aparece; `chave` é a data combinada, que identifica o vencimento. `valor` é o que ainda falta pagar. */
export interface Vencimento { c: Compromisso; ref: string; chave: string; valor: number; total: number; pago?: Lancamento; partes: number }
export function agenda(d: Data, de: string, ate: string, direcao?: Compromisso['direcao']): Vencimento[] {
  return [...d.compromissos, ...faturas(d)].filter(c => !direcao || c.direcao === direcao).flatMap(c => {
    const pg = pagamentosDe(d, c.id), folga = c.ajuste ? 7 : 0
    return vencimentos(c, mais(de, -folga), mais(ate, folga)).flatMap((chave): Vencimento[] => {
      const ref = cairEm(c, chave); if (ref < de || ref > ate) return []
      const meus = pg.filter(l => l.ref && mesmoVenc(c, l.ref, chave)), total = c.auto ? valorFatura(d, c.cartaoId!, chave) : valorPrevisto(d, c, chave), partes = soma(meus.filter(l => l.parcial), l => l.valor)
      const pago = meus.find(l => !l.parcial) ?? (partes > 0 && partes >= total ? meus.at(-1) : undefined)
      if (!pago && (c.auto ? total <= 0 : c.pausado)) return []
      return [{ c, ref, chave, total, valor: Math.max(0, total - partes), partes, pago }]
    })
  }).sort((a, b) => a.ref.localeCompare(b.ref) || a.c.nome.localeCompare(b.c.nome))
}
/** até onde o app olha para trás atrás de conta esquecida */
export const ATRAS = 730
/** em aberto: tudo que venceu e não foi pago + o que vence até `dias` à frente */
export const emAberto = (d: Data, dias: number, hoje = today(), direcao: Compromisso['direcao'] = 'pagar') =>
  agenda(d, mais(hoje, direcao === 'pagar' ? -ATRAS : -60), mais(hoje, dias), direcao).filter(v => !v.pago)

/** quanto a conta pesa por mês, na média */
export const porMesDe = (c: Compromisso) => { const { dias, meses } = REPETE[c.repete]; return dias ? c.valor * 365 / 12 / dias : meses ? c.valor / meses : 0 }
export function assinaturas(d: Data, hoje = today()) {
  const xs = d.compromissos.filter(c => c.assinatura && c.direcao === 'pagar' && !c.pausado && (!c.fim || c.fim >= hoje)), mes = soma(xs, porMesDe)
  return { itens: xs, mes: Math.round(mes), ano: Math.round(mes * 12) }
}

// ---------------- cartão ----------------
export const temFatura = (c: Conta) => c.tipo === 'cartao' && !!c.fecha && !!c.vence && !!c.desde
/** em qual fatura entra uma compra feita neste dia: quando ela fecha e quando vence. No dia do fechamento já conta na próxima. */
export function cicloDe(c: Conta, dia: string) {
  let mes = mesDe(dia); if (dia >= diaNoMes(mes, c.fecha!)) mes = somaMes(mes, 1)
  return { de: diaNoMes(somaMes(mes, -1), c.fecha!), fecha: diaNoMes(mes, c.fecha!), vence: diaNoMes(c.vence! > c.fecha! ? mes : somaMes(mes, 1), c.vence!) }
}
const cicloQueVence = (c: Conta, vence: string) => cicloDe(c, mais(diaNoMes(somaMes(mesDe(vence), c.vence! > c.fecha! ? 0 : -1), c.fecha!), -1))
export const idFatura = (cartaoId: string) => `fatura:${cartaoId}`
/** as faturas que o app monta, uma por cartão com os dias cadastrados */
export const faturas = (d: Data): Compromisso[] => d.contas.filter(c => temFatura(c) && !c.arquivada).map(c => ({
  id: idFatura(c.id), nome: /fatura/i.test(c.nome) ? c.nome : `Fatura ${c.nome}`, direcao: 'pagar', valor: 0, inicio: cicloDe(c, c.desde!).vence, repete: 'mensal', contaId: c.pagaCom, cartaoId: c.id, auto: true,
}))
/** compras da fatura que vence neste dia (reembolso entra diminuindo) */
export function comprasDaFatura(d: Data, cartaoId: string, vence: string): Lancamento[] {
  const c = d.contas.find(x => x.id === cartaoId)
  if (!c || !temFatura(c)) return []
  const f = cicloQueVence(c, vence)
  return d.lancamentos.filter(l => l.data >= f.de && l.data < f.fecha && l.data >= c.desde! && (l.contaId === cartaoId || l.paraContaId === cartaoId && !l.compromissoId))
}
/** o que já se devia antes de ligar a fatura automática e que nenhuma conta cadastrada cobre */
function dividaAntiga(d: Data, c: Conta) {
  const antes = mais(c.desde!, -1), manual = d.compromissos.filter(x => x.cartaoId === c.id && x.repete === 'unica' && !pagamentosDe(d, x.id).some(l => l.data <= antes))
  return Math.max(0, -saldoConta(d, c.id, antes) - soma(manual, x => x.valor))
}
export function valorFatura(d: Data, cartaoId: string, vence: string) {
  const c = d.contas.find(x => x.id === cartaoId); if (!c || !temFatura(c)) return 0
  const primeira = mesDe(cicloDe(c, c.desde!).vence) === mesDe(vence)
  return Math.max(0, soma(comprasDaFatura(d, cartaoId, vence), l => l.contaId === cartaoId && l.tipo !== 'entrada' ? l.valor : -l.valor) + (primeira ? dividaAntiga(d, c) : 0))
}
/** tudo que está comprometido no cartão, inclusive as parcelas que ainda vão cair */
export const usadoNoCartao = (d: Data, id: string) => Math.max(0, -saldoConta(d, id, '9999-12-31'))
/** Dívida de cartão sem fatura automática que nenhuma conta em aberto cobre: ela também sai do dinheiro livre. */
export function cartaoSolto(d: Data, hoje = today()) {
  const ab = emAberto(d, 400, hoje).filter(v => v.c.cartaoId && !v.c.auto)
  return soma(d.contas.filter(c => c.tipo === 'cartao' && !temFatura(c)), c => {
    const minhas = ab.filter(v => v.c.cartaoId === c.id), unicas = minhas.filter(v => v.c.repete === 'unica'), prox = minhas.find(v => v.c.repete !== 'unica')
    return Math.max(0, -saldoConta(d, c.id, hoje) - soma(unicas, v => v.valor) - (prox?.valor ?? 0))
  })
}

// ---------------- envelopes ----------------
/** divisão combinada para este recebimento (acha mesmo se o dia dele mudou depois) */
export const divisaoDe = (d: Data, v: Pick<Vencimento, 'c' | 'chave'>) => d.divisoes.find(x => x.id === `${v.c.id}:${v.chave}`) ?? d.divisoes.find(x => x.id.startsWith(`${v.c.id}:`) && mesmoVenc(v.c, x.id.slice(v.c.id.length + 1), v.chave))
/** o que está no envelope mais o que ele tem investido: é o que conta para a meta */
export const totalEnvelope = (d: Data, id: string) => Math.max(0, noEnvelope(d, id)) + soma(d.investimentos.filter(i => i.envelopeId === id), i => pontoEm(i).atual)
export const noEnvelope = (d: Data, id: string, ate = '9999') => soma(d.movs.filter(m => m.envelopeId === id && m.data <= ate), m => m.valor)
/** contas de onde dá para guardar dinheiro */
export const contasDeGuardar = (d: Data) => d.contas.filter(c => c.tipo !== 'cartao' && c.tipo !== 'vale' && !c.arquivada)
/** de qual conta saiu o dinheiro do envelope: a escolhida ou, sem escolha, a principal */
export function contaDoEnvelope(d: Data, e: Envelope) {
  const xs = contasDeGuardar(d)
  return d.contas.find(c => c.id === e.contaId && c.tipo !== 'cartao') ?? xs.find(c => c.id === d.settings.contaPadrao) ?? xs.find(c => c.tipo === 'corrente') ?? xs[0] ?? d.contas.find(c => c.tipo !== 'cartao')
}
/** quanto desta conta está guardado em envelopes */
export const guardadoDaConta = (d: Data, contaId: string, ate = today()) => soma(d.envelopes.filter(e => contaDoEnvelope(d, e)?.id === contaId), e => Math.max(0, noEnvelope(d, e.id, ate)))
/** o que a conta mostra: o saldo sem o dinheiro guardado, como no app do banco */
export const naConta = (d: Data, contaId: string, ate = today()) => saldoConta(d, contaId, ate) - guardadoDaConta(d, contaId, ate)
/** dinheiro do dia a dia: poupança conta como guardado, e cartão é dívida */
export const doDiaADia = (c: Data['contas'][number]) => c.tipo !== 'cartao' && c.tipo !== 'poupanca'
/** a soma do que está nas contas do dia a dia, sem o dinheiro guardado */
export const nasContas = (d: Data, ate = today()) => soma(d.contas.filter(doDiaADia), c => naConta(d, c.id, ate))
export const guardadoTotal = (d: Data, ate = today()) => saldoTotal(d, ate) - nasContas(d, ate)
export const separado = (d: Data) => soma(d.envelopes, e => Math.max(0, noEnvelope(d, e.id)))
/** quanto guardar por mês para bater a meta no prazo */
export function porMes(guardado: number, meta?: number, prazo?: string, hoje = today()) {
  if (!meta || !prazo || guardado >= meta || prazo <= hoje) return null
  const [a, b] = [hoje, prazo].map(x => x.split('-').map(Number))
  return Math.ceil((meta - guardado) / Math.max(1, (b[0] - a[0]) * 12 + b[1] - a[1]))
}
/** os que estão em uso, na ordem escolhida */
export const envelopesVivos = (d: Data) => d.envelopes.filter(e => !e.arquivado).map((e, i) => ({ e, o: e.ordem ?? i })).sort((a, b) => a.o - b.o).map(x => x.e)
/** no ritmo dos últimos 3 meses, em que mês a meta é batida ("AAAA-MM"); null se não está crescendo */
export function quandoBate(d: Data, e: Envelope, hoje = today()) {
  const tem = noEnvelope(d, e.id); if (!e.meta || tem >= e.meta) return null
  const de = mais(hoje, -90), ms = d.movs.filter(m => m.envelopeId === e.id && m.data > de && m.data <= hoje), inicio = ms.map(m => m.data).sort()[0]
  if (!inicio) return null
  const porDia = soma(ms, m => m.valor) / Math.max(30, daysBetween(inicio, hoje)); if (porDia <= 0) return null
  const dias = Math.ceil((e.meta - tem) / porDia); return dias > 3650 ? null : mesDe(mais(hoje, dias))
}
/** quanto falta separar para uma conta que tem envelope */
export const falta = (d: Data, c: Compromisso, valor = c.valor) => c.envelopeId ? Math.max(0, valor - noEnvelope(d, c.envelopeId)) : 0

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
    const divisao = divisaoDe(d, v)?.itens.filter(x => d.envelopes.some(e => e.id === x.envelopeId)) ?? []
    const totalContas = soma(contas, x => x.valor), totalDiv = soma(divisao, x => x.valor)
    return { ...v, contas, divisao, totalContas, totalDiv, livre: v.valor - totalContas - totalDiv }
  })
}
/** dinheiro livre agora: saldo − envelopes − contas até o próximo recebimento */
export function livreAgora(d: Data, hoje = today()) {
  const prox = agenda(d, mais(hoje, 1), mais(hoje, 45), 'receber').find(v => !v.pago)?.ref ?? diaNoMes(mesDe(hoje), 31)
  const contas = agenda(d, mais(hoje, -ATRAS), mais(prox, -1), 'pagar').filter(v => !v.pago)
  const aPagar = soma(contas, v => v.c.envelopeId ? falta(d, v.c, v.valor) : v.valor) + cartaoSolto(d, hoje)
  return { livre: nasContas(d, hoje) - aPagar, aPagar, ate: prox }
}
