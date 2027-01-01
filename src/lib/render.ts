/* Investimentos que andam sozinhos: CDB em % do CDI, comparação com CDI e inflação, divisão da carteira, proventos e resumo do Imposto de Renda. */
import type { Data, Investimento, TipoInvest } from './types'
import { mais, mesDe, pontoEm, raiz, saldoConta, somaMes, totalInvestido } from './contas'
import { util } from './feriados'
import { TIPOS_INVEST } from './nomes'
import { daysBetween, today } from './date'

const soma = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0)
/** dias úteis entre duas datas (o CDI só rende neles) */
export function uteis(de: string, ate: string) { let n = 0; for (let d = de; d < ate; d = mais(d, 1)) if (util(d)) n++; return n }
/** quanto vale hoje, antes do imposto, a partir do último valor digitado */
export function estimar(i: Investimento, cdi: number, hoje = today()): Investimento {
  const reais = i.hist.filter(h => !h.auto), p = reais.filter(h => h.data <= hoje).at(-1)
  if (!i.cdi || !cdi || !p || p.data >= hoje || !p.atual) return i
  const dia = ((1 + cdi / 100) ** (1 / 252) - 1) * i.cdi / 100, em = (d: string) => Math.round(p.atual * (1 + dia) ** uteis(p.data, d))
  // um ponto estimado no fim de cada mês que passou e outro em hoje, para o "rendeu no mês" continuar certo
  const auto = [hoje]; for (let m = mesDe(p.data); m < mesDe(hoje); m = somaMes(m, 1)) { const f = mais(`${somaMes(m, 1)}-01`, -1); if (f > p.data) auto.push(f) }
  const venceu = (d: string) => i.vencimento && d > i.vencimento ? i.vencimento : d
  const hist = [...reais, ...auto.filter(d => !reais.some(h => h.data === d)).map(d => ({ data: d, aplicado: p.aplicado, atual: em(venceu(d) < p.data ? p.data : venceu(d)), auto: true }))].sort((a, b) => a.data.localeCompare(b.data))
  return JSON.stringify(hist) === JSON.stringify(i.hist) ? i : { ...i, hist }
}
/** atualiza os que têm % do CDI; devolve o mesmo objeto se nada mudou */
export function renderSozinho(d: Data, hoje = today()): Data { const c = d.settings.taxas?.cdi; if (!c) return d; const xs = d.investimentos.map(i => estimar(i, c, hoje)); return xs.some((x, k) => x !== d.investimentos[k]) ? { ...d, investimentos: xs } : d }

/** rendimento ao ano da carteira pelos valores de cada investimento, contra o CDI e a inflação digitados */
export function contraCDI(d: Data, hoje = today()) {
  const xs = d.investimentos.flatMap(i => {
    const a = i.hist[0], b = pontoEm(i, hoje); if (!a?.atual || daysBetween(a.data, b.data) < 30) return []
    // junta os trechos entre um valor e outro, tirando o que foi aportado: cada trecho rende sobre o que havia nele
    let f = 1, p = a; for (const h of i.hist.slice(1)) { if (h.data > hoje) break; const novo = h.aplicado - p.aplicado, base = p.atual + Math.max(0, novo); if (base > 0) f *= (h.atual - Math.min(0, novo)) / base; p = h }
    return f > 0 ? [{ i, dias: daysBetween(a.data, b.data), ano: (f ** (365 / daysBetween(a.data, b.data)) - 1) * 100, vale: b.atual }] : []
  }); const v = soma(xs, x => x.vale)
  return { xs: xs.sort((a, b) => b.ano - a.ano), ano: v ? soma(xs, x => x.ano * x.vale) / v : undefined }
}
/** distância de cada tipo até o alvo; avisa quando passa de 5 pontos */
export function divisao(d: Data) {
  const alvos = d.settings.alvos ?? {}, total = totalInvestido(d), ts = Object.keys(TIPOS_INVEST) as TipoInvest[]
  return ts.map(t => { const v = soma(d.investimentos.filter(i => i.tipo === t), i => pontoEm(i).atual), pct = total ? v / total * 100 : 0, alvo = alvos[t] ?? 0; return { t, v, pct, alvo, falta: Math.round(total * alvo / 100) - v, fora: Object.values(alvos).some(Boolean) && Math.abs(pct - alvo) > 5 } }).filter(x => x.v || x.alvo)
}
/** aportes menos resgates do mês */
export const aportouNoMes = (d: Data, mes: string) => soma(d.lancamentos.filter(l => l.investimentoId && mesDe(l.data) === mes), l => l.contaId ? l.valor : -l.valor)
/** proventos recebidos por mês, do mais antigo ao mais novo */
export function proventos(d: Data, n = 12, hoje = today()) { return Array.from({ length: n }, (_, k) => { const mes = somaMes(mesDe(hoje), k - n + 1); return { mes, v: soma(d.lancamentos.filter(l => l.proventoDe && mesDe(l.data) === mes), l => l.valor) } }) }

/** o que ajuda a preencher a declaração do ano; não calcula imposto */
export function resumoIR(d: Data, ano: number) {
  const fim = `${ano}-12-31`, antes = `${ano - 1}-12-31`, doAno = d.lancamentos.filter(l => l.data.startsWith(`${ano}-`)), nomeDe = (id?: string) => d.categorias.find(c => c.id === id)?.nome ?? 'Sem categoria'
  const agrupar = (xs: { nome: string; valor: number }[]) => { const m = new Map<string, number>(); for (const x of xs) m.set(x.nome, (m.get(x.nome) ?? 0) + x.valor); return [...m].map(([nome, valor]) => ({ nome, valor })).filter(x => x.valor).sort((a, b) => b.valor - a.valor) }
  return {
    ano,
    // bens entram pelo que foi pago (custo), e não pelo valor de mercado
    bens: d.investimentos.map(i => ({ nome: i.nome, tipo: TIPOS_INVEST[i.tipo].nome, antes: pontoEm(i, antes).aplicado, fim: pontoEm(i, fim).aplicado })).filter(x => x.antes || x.fim),
    contas: d.contas.filter(c => c.tipo !== 'cartao' && c.tipo !== 'vale').map(c => ({ nome: c.nome, antes: saldoConta(d, c.id, antes), fim: saldoConta(d, c.id, fim) })).filter(x => x.antes > 0 || x.fim > 0),
    recebidos: agrupar(doAno.filter(l => l.tipo === 'entrada' && !l.reembolsoDe && !l.proventoDe && !l.dividaId).map(l => ({ nome: nomeDe(l.categoriaId), valor: l.valor }))),
    proventos: agrupar(doAno.filter(l => l.proventoDe).map(l => ({ nome: d.investimentos.find(i => i.id === l.proventoDe)?.nome ?? l.descricao, valor: l.valor }))),
    pagamentos: agrupar(doAno.filter(l => l.tipo === 'gasto' && ['saude', 'estudo', 'estudos', 'educacao'].includes(raiz(d.categorias, l.categoriaId)?.id ?? '')).map(l => ({ nome: `${raiz(d.categorias, l.categoriaId)!.nome}: ${l.descricao || 'sem descrição'}`, valor: l.valor }))),
    vale: { antes: totalInvestido(d, antes), fim: totalInvestido(d, fim) },
  }
}

// ---------------- Banco Central (só quando a pessoa toca em "Buscar") ----------------
const SGS = 'https://api.bcb.gov.br/dados/serie/bcdata.sgs.'
async function ultima(serie: number): Promise<number> { const r = await fetch(`${SGS}${serie}/dados/ultimos/1?formato=json`, { cache: 'no-store' }); if (!r.ok) throw new Error(String(r.status)); const v = Number((await r.json() as { valor?: string }[])[0]?.valor); if (!(v > -20 && v < 200)) throw new Error('valor estranho'); return v }
/** CDI anualizado (série 4389) e IPCA dos últimos 12 meses (série 13522) */
export async function buscarTaxas() { const [cdi, ipca] = await Promise.all([ultima(4389), ultima(13522)]); return { cdi, ipca, em: today() } }
