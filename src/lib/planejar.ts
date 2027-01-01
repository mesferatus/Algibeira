/* Contas para olhar à frente: saldo futuro, reserva, regra 50/30/20, ano, dívidas e simuladores. Tudo em centavos e sem buscar nada fora. */
import type { Categoria, Data, Divida, Envelope, Lancamento } from './types'
import { REPETE, agenda, divisaoDe, doMes, entrouNoMes, gastoAte, limiteEm, mais, mesDe, nasContas, noEnvelope, porCategoria, raiz, saldoConta, saldoTotal, somaMes, totalInvestido, ATRAS, type Vencimento } from './contas'
import { daysBetween, today } from './date'
import { plano } from './frase'

const soma = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0)
/** gasto médio por dia que não é conta cadastrada nem compra no cartão (essas já aparecem na fatura) */
export function gastoDoDia(d: Data, hoje = today()) {
  const de = mais(hoje, -60), cartao = new Set(d.contas.filter(c => c.tipo === 'cartao').map(c => c.id)), xs = d.lancamentos.filter(l => l.tipo === 'gasto' && !l.compromissoId && l.data > de && l.data <= hoje && !cartao.has(l.contaId))
  if (!xs.length) return 0
  return Math.round(soma(xs, l => l.valor) / Math.max(14, daysBetween(xs.map(l => l.data).sort()[0], hoje) + 1))
}
export interface Dia { data: string; saldo: number; o: { nome: string; valor: number }[] }
export interface ESe { /** muda todo mês, a partir do mês que vem (+ ganha, − gasta) */ mes?: number; /** uma vez só */ uma?: { valor: number; data: string }; /** tirar esta conta */ sem?: string; diaADia?: boolean }
/** quanto deve haver nas contas em cada dia, sem o dinheiro guardado */
export function linhaDoSaldo(d: Data, dias = 90, e: ESe = {}, hoje = today()): Dia[] {
  const fim = mais(hoje, dias), ev = new Map<string, Dia['o']>(), por = (dia: string, nome: string, valor: number) => ev.set(dia, [...(ev.get(dia) ?? []), { nome, valor }])
  // na ordem em que acontecem: a divisão combinada guarda parte do que entra, e a conta com envelope usa primeiro o que está guardado
  const potes = new Map(d.envelopes.map(x => [x.id, Math.max(0, noEnvelope(d, x.id, hoje))])), quando = (v: Vencimento) => v.ref < hoje ? hoje : v.ref
  const vs = [...agenda(d, mais(hoje, -10), fim, 'receber'), ...agenda(d, mais(hoje, -ATRAS), fim, 'pagar').filter(v => v.c.id !== e.sem)].filter(v => !v.pago).sort((a, b) => quando(a).localeCompare(quando(b)))
  for (const v of vs) {
    const entra = v.c.direcao === 'receber'; por(quando(v), v.c.nome, entra ? v.valor : -v.valor)
    if (entra && !v.partes) for (const i of divisaoDe(d, v)?.itens ?? []) if (i.valor && potes.has(i.envelopeId)) { potes.set(i.envelopeId, potes.get(i.envelopeId)! + i.valor); por(quando(v), `Guardar em ${d.envelopes.find(x => x.id === i.envelopeId)!.nome}`, -i.valor) }
    const usa = entra || !v.c.envelopeId ? 0 : Math.min(v.valor, potes.get(v.c.envelopeId) ?? 0)
    if (usa) { potes.set(v.c.envelopeId!, potes.get(v.c.envelopeId!)! - usa); por(quando(v), `Do envelope ${d.envelopes.find(x => x.id === v.c.envelopeId)!.nome}`, usa) }
  }
  const fora = new Set(d.contas.filter(c => c.tipo === 'cartao').map(c => c.id))
  for (const l of d.lancamentos) if (l.data > hoje && l.data <= fim && !l.compromissoId && !fora.has(l.contaId) && l.tipo !== 'transferencia') por(l.data, l.descricao, l.tipo === 'entrada' ? l.valor : -l.valor)
  if (e.mes) for (let m = somaMes(mesDe(hoje), 1); `${m}-05` <= fim; m = somaMes(m, 1)) por(`${m}-05`, 'E se…', e.mes)
  if (e.uma && e.uma.data >= hoje) por(e.uma.data, 'E se…', e.uma.valor)
  const gasto = e.diaADia ? gastoDoDia(d, hoje) : 0; let s = nasContas(d, hoje)
  return Array.from({ length: dias + 1 }, (_, k) => { const data = mais(hoje, k), o = ev.get(data) ?? []; s += soma(o, x => x.valor) - (k ? gasto : 0); return { data, saldo: s, o } })
}
export const pior = (xs: Dia[]) => xs.reduce((a, b) => b.saldo < a.saldo ? b : a)

/** gasto médio dos últimos meses inteiros com alguma anotação */
export function mediaMensal(d: Data, hoje = today(), n = 3) { const ms = Array.from({ length: n }, (_, i) => gastoAte(d, somaMes(mesDe(hoje), -i - 1))).filter(v => v > 0); return ms.length ? Math.round(soma(ms, v => v) / ms.length) : 0 }
/** quantos meses de gastos cabem na reserva (envelope escolhido, ou o que tem "reserva" no nome) */
export function reserva(d: Data, hoje = today()) {
  const e = d.envelopes.find(x => x.id === d.settings.reservaId) ?? d.envelopes.find(x => /reserva|emerg/i.test(x.nome)), gasto = mediaMensal(d, hoje); if (!e || !gasto) return { e, gasto, meses: null }
  return { e, gasto, meses: Math.max(0, noEnvelope(d, e.id)) / gasto }
}
const PRECISO = ['casa', 'mercado', 'saude', 'transporte', 'educacao', 'estudo', 'estudos', 'contas', 'pets']
export const ehPreciso = (d: Data, c?: Categoria) => { const r = raiz(d.categorias, c?.id); return !!r && (d.settings.precisos ? d.settings.precisos.includes(r.id) : PRECISO.includes(r.id)) }
/** 50% do que preciso, 30% do que quero, 20% para guardar */
export function regra(d: Data, mes: string, hoje = today()) {
  const base = entrouNoMes(d, mes, hoje), cats = porCategoria(d, mes, hoje), preciso = soma(cats.filter(c => ehPreciso(d, d.categorias.find(x => x.id === c.id))), c => c.total), quero = soma(cats, c => c.total) - preciso, guardei = Math.max(0, base - preciso - quero)
  const p = (v: number) => base ? Math.round(v / base * 100) : 0
  return { base, linhas: [{ nome: 'Preciso', alvo: 50, v: preciso, pct: p(preciso) }, { nome: 'Quero', alvo: 30, v: quero, pct: p(quero) }, { nome: 'Sobrou para guardar', alvo: 20, v: guardei, pct: p(guardei) }] }
}
/** contas que não vêm todo mês, nos próximos 12: quanto guardar por mês para nenhuma pegar de surpresa */
export function doAno(d: Data, hoje = today()) {
  const xs = agenda({ ...d, compromissos: d.compromissos.filter(c => (REPETE[c.repete].meses ?? 0) > 1 || c.repete === 'unica') }, hoje, mais(hoje, 365), 'pagar').filter(v => !v.pago && !v.c.auto && !v.c.cartaoId), total = soma(xs, v => v.valor), tem = soma(xs.filter(v => v.c.envelopeId), v => Math.min(v.valor, Math.max(0, noEnvelope(d, v.c.envelopeId!))))
  return { xs, total, tem, porMes: Math.ceil(Math.max(0, total - tem) / 12) }
}
/** o mês contado em poucas linhas */
export function fechamento(d: Data, mes: string) {
  const antes = somaMes(mes, -1), entrou = entrouNoMes(d, mes), saiu = gastoAte(d, mes), saiuAntes = gastoAte(d, antes), a = new Map(porCategoria(d, antes).map(c => [c.id, c.total])), cats = porCategoria(d, mes)
  const estourou = d.categorias.map(c => ({ c, limite: limiteEm(c, mes) ?? 0, v: cats.find(x => x.id === c.id)?.total ?? soma(doMes(d, mes, 'gasto').filter(l => l.categoriaId === c.id), l => l.valor) })).filter(x => x.limite && x.v > x.limite).map(x => ({ nome: x.c.nome, icone: x.c.icone, passou: x.v - x.limite, limite: x.limite, v: x.v, id: x.c.id }))
  const dif = cats.map(c => ({ id: c.id, nome: c.cat?.nome ?? 'Sem categoria', dif: c.total - (a.get(c.id) ?? 0) })).filter(x => a.has(x.id)), subiu = dif.filter(x => x.dif > 0).sort((x, y) => y.dif - x.dif)[0], caiu = dif.filter(x => x.dif < 0).sort((x, y) => x.dif - y.dif)[0]
  const abertas = agenda(d, `${mes}-01`, `${mes}-31`, 'pagar').filter(v => !v.pago), guardou = soma(d.movs.filter(m => mesDe(m.data) === mes && !m.lancId), m => m.valor), maior = [...doMes(d, mes, 'gasto')].sort((x, y) => y.valor - x.valor)[0]
  return { mes, entrou, saiu, saiuAntes, sobrou: entrou - saiu, estourou, subiu, caiu, abertas, guardou, maior, n: doMes(d, mes, 'gasto').length }
}
/** nota de 0 a 100, com cada parte explicada */
export function saude(d: Data, hoje = today()) {
  const mes = somaMes(mesDe(hoje), -1), entrou = entrouNoMes(d, mes), saiu = gastoAte(d, mes), r = reserva(d, hoje), atras = agenda(d, mais(hoje, -ATRAS), mais(hoje, -1), 'pagar').filter(v => !v.pago).length, f = fechamento(d, mes), com = d.categorias.filter(c => limiteEm(c, mes)).length, sobra = entrou ? (entrou - saiu) / entrou : 0, deve = soma(d.dividas.filter(x => x.quem === 'eu'), x => devido(d, x))
  const lim = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 100) / 100
  const itens = [
    { nome: 'Gastar menos do que entra', vale: 30, tem: entrou ? lim(sobra / .2) : 0, dica: entrou ? `Sobrou ${Math.round(sobra * 100)}% no mês passado; com 20% a nota é cheia` : 'Anote o que entra para eu calcular' },
    { nome: 'Contas em dia', vale: 25, tem: lim(1 - atras / 3), dica: atras ? `${atras} ${atras === 1 ? 'conta vencida' : 'contas vencidas'} em aberto` : 'Nada vencido' },
    { nome: 'Reserva de emergência', vale: 25, tem: r.meses === null ? 0 : lim(r.meses / 6), dica: r.meses === null ? 'Crie um envelope de reserva e anote um mês de gastos' : `Cobre ${r.meses.toFixed(1).replace('.', ',')} meses; com 6 a nota é cheia` },
    { nome: 'Dentro dos limites', vale: 10, tem: com ? lim(1 - f.estourou.length / com) : 0, dica: com ? `${f.estourou.length} de ${com} limites estourados no mês passado` : 'Dê limite a algumas categorias' },
    { nome: 'Poucas dívidas', vale: 10, tem: !deve ? 1 : entrou ? lim(1 - deve / (entrou * 6)) : 0, dica: deve ? 'Conta o que você deve comparado ao que entra' : 'Nenhuma dívida cadastrada' },
  ]
  return { nota: Math.round(soma(itens, i => i.vale * i.tem)), itens }
}

// ---------------- dívidas ----------------
export const pagoDa = (d: Data, x: Divida) => soma(d.lancamentos.filter(l => l.dividaId === x.id), l => l.valor)
export const devido = (d: Data, x: Divida) => Math.max(0, x.total - pagoDa(d, x))
export interface Alvo { id: string; nome: string; saldo: number; juros: number; parcela: number }
/** paga o mínimo de todas e joga o extra numa por vez; devolve em quantos meses cada uma acaba e os juros somados */
export function quitarDividas(xs: Alvo[], extra: number, ordem: 'juros' | 'menor') {
  const ds = xs.map(x => ({ ...x })).sort((a, b) => ordem === 'juros' ? b.juros - a.juros || a.saldo - b.saldo : a.saldo - b.saldo), fim: { id: string; nome: string; mes: number }[] = []; let juros = 0
  for (let m = 1; m <= 600 && ds.some(x => x.saldo > 0); m++) {
    let livre = extra
    for (const x of ds) if (x.saldo > 0) { const j = Math.round(x.saldo * x.juros / 100); juros += j; x.saldo += j } else livre += x.parcela
    for (const x of ds) if (x.saldo > 0) { const p = Math.min(x.saldo, x.parcela); x.saldo -= p; livre += x.parcela - p }
    for (const x of ds) if (x.saldo > 0 && livre > 0) { const p = Math.min(x.saldo, livre); x.saldo -= p; livre -= p }
    for (const x of ds) if (x.saldo <= 0 && !fim.some(f => f.id === x.id)) fim.push({ id: x.id, nome: x.nome, mes: m })
  }
  return { fim, juros, meses: ds.some(x => x.saldo > 0) ? null : Math.max(0, ...fim.map(f => f.mes)) }
}

// ---------------- simuladores (taxas digitadas pela pessoa) ----------------
/** parcela fixa (tabela Price) */
export const parcelaPrice = (valor: number, jurosMes: number, n: number) => !n ? 0 : jurosMes ? Math.round(valor * (jurosMes / 100) / (1 - (1 + jurosMes / 100) ** -n)) : Math.round(valor / n)
export const taxaMes = (ano: number) => ((1 + ano / 100) ** (1 / 12) - 1) * 100
/** valor no fim: o que já tem mais um aporte no fim de cada mês */
export function futuro(tem: number, porMes: number, taxaAno: number, meses: number) { const i = taxaMes(taxaAno) / 100; return Math.round(i ? tem * (1 + i) ** meses + porMes * ((1 + i) ** meses - 1) / i : tem + porMes * meses) }
export function aportePara(meta: number, tem: number, taxaAno: number, meses: number) { const i = taxaMes(taxaAno) / 100, f = (1 + i) ** meses, falta = meta - tem * f; return falta <= 0 ? 0 : Math.ceil(i ? falta * i / (f - 1) : falta / Math.max(1, meses)) }
/** Imposto de Renda da renda fixa: cai com o tempo */
export const impostoRF = (dias: number) => dias <= 180 ? 22.5 : dias <= 360 ? 20 : dias <= 720 ? 17.5 : 15
/** rendimento líquido no período de um papel que paga `pctCdi`% do CDI */
export function liquido(pctCdi: number, cdiAno: number, dias: number, isento: boolean) { const bruto = ((1 + cdiAno / 100) ** (dias / 365) - 1) * pctCdi / 100; return bruto * (isento ? 1 : 1 - impostoRF(dias) / 100) * 100 }
/** quanto um CDB precisa pagar para empatar com uma LCI de x% */
export const empata = (pctIsento: number, dias: number) => pctIsento / (1 - impostoRF(dias) / 100)
export const patrimonioLiquido = (d: Data, hoje = today()) => saldoTotal(d, hoje) + totalInvestido(d, hoje)

/** quanto pôr no envelope agora: o que falta dividido pelos meses até o prazo, ou o costume dos últimos 3 meses; desconta o que já entrou neste mês */
export function sugestaoEnvelope(d: Data, e: Envelope, hoje = today()) {
  const mes = mesDe(hoje), tem = noEnvelope(d, e.id), entrou = (m: string) => soma(d.movs.filter(x => x.envelopeId === e.id && mesDe(x.data) === m && x.valor > 0), x => x.valor), falta = e.meta ? Math.max(0, e.meta - tem) : Infinity
  const meses = e.prazo ? Math.max(1, (Number(e.prazo.slice(0, 4)) - Number(mes.slice(0, 4))) * 12 + Number(e.prazo.slice(5, 7)) - Number(mes.slice(5))) : 0
  const alvo = e.meta && meses ? Math.ceil((falta + entrou(mes)) / meses) : Math.round((entrou(somaMes(mes, -1)) + entrou(somaMes(mes, -2)) + entrou(somaMes(mes, -3))) / 3)
  return Math.min(falta, Math.max(0, alvo - entrou(mes)))
}
/** gastos parecidos que voltam todo mês e não estão em Contas: talvez uma assinatura esquecida */
export function esquecidas(d: Data, hoje = today()) {
  const de = `${somaMes(mesDe(hoje), -4)}-01`, g = new Map<string, Lancamento[]>(), fora = new Set(d.settings.naoAssina ?? []), tem = d.compromissos.map(c => plano(c.nome))
  for (const l of d.lancamentos) if (l.tipo === 'gasto' && !l.compromissoId && !l.dividaId && !l.parcela && l.data >= de && l.data <= hoje) { const k = plano(l.descricao).replace(/[\d*/.-]+/g, ' ').replace(/\s+/g, ' ').trim(); if (k.length > 2) g.set(k, [...(g.get(k) ?? []), l]) }
  return [...g].flatMap(([k, xs]) => {
    const ms = new Set(xs.map(l => mesDe(l.data))), vs = xs.map(l => l.valor), u = [...xs].sort((a, b) => b.data.localeCompare(a.data))[0]
    // uma vez por mês, em 3 meses ou mais, com quase o mesmo valor, e ainda acontecendo
    if (ms.size < 3 || xs.length > ms.size || Math.max(...vs) > Math.min(...vs) * 1.15 || daysBetween(u.data, hoje) > 40 || fora.has(k) || tem.some(t => t.includes(k) || k.includes(t))) return []
    return [{ k, nome: u.descricao, valor: u.valor, meses: ms.size, ultimo: u }]
  }).sort((a, b) => b.valor - a.valor)
}
/** quanto dá para usar por dia em cada vale até a próxima recarga (um recebimento cadastrado nessa conta) */
export function valePorDia(d: Data, hoje = today()) {
  return d.contas.filter(c => c.tipo === 'vale' && !c.arquivada).map(c => { const prox = agenda({ ...d, compromissos: d.compromissos.filter(x => x.contaId === c.id && x.direcao === 'receber') }, mais(hoje, 1), mais(hoje, 62), 'receber')[0]?.ref, ate = prox ?? mais(`${somaMes(mesDe(hoje), 1)}-01`, 0), saldo = Math.max(0, saldoConta(d, c.id, hoje)); return { c, saldo, ate, certo: !!prox, porDia: Math.floor(saldo / Math.max(1, daysBetween(hoje, ate))) } })
}
