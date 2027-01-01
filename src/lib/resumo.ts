/* O resumo que o Gibi lê em voz alta: frases curtas, sem símbolos. */
import type { Data } from './types'
import { liquidos, emAberto, gastoAte, livreAgora, mesDe, orcamento } from './contas'
import { daCasa, habitosDeHoje } from './rotina'
import { daysBetween, iso } from './date'

export function resumoFalado(d: Data, brl: (v: number) => string, agora = new Date()): string {
  const hoje = iso(agora), h = agora.getHours(), nome = d.settings.userName.split(' ')[0], livre = livreAgora(d, hoje), quieto = !!d.settings.discreto, ab = emAberto(d, 3, hoje), venc = ab.filter(v => v.ref < hoje), prox = ab.filter(v => v.ref >= hoje).slice(0, 4), o = orcamento(d, mesDe(hoje)), gastoHoje = liquidos(d).filter(l => l.tipo === 'gasto' && l.data === hoje).reduce((s, l) => s + l.valor, 0)
  const v = (c: number) => brl(c).replace(/^-?R\$\s?/, '').replace(/\./g, '').replace(/,00$/, '') + ' reais', dia = (ref: string) => { const n = daysBetween(hoje, ref); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `em ${n} dias` }, lista = (xs: string[]) => xs.length > 1 ? `${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}` : xs[0] ?? ''
  const casa = daCasa(d, hoje).filter(c => c.faltam <= 0).map(c => c.c.nome.toLowerCase()), hab = habitosDeHoje(d, hoje).filter(x => !x.dias.includes(hoje)).length, passou = o.itens.filter(i => i.nivel === 'passou').map(i => i.cat.nome)
  return [
    `${h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}${nome ? `, ${nome}` : ''}.`,
    // com os valores escondidos, a voz também não fala nenhum número de dinheiro
    ...(quieto ? [livre.livre < 0 ? 'O dinheiro está apertado até o próximo recebimento.' : 'O dinheiro livre está no azul.'] : [livre.livre < 0 ? `Faltam ${v(-livre.livre)} até o próximo dinheiro entrar.` : `Você tem ${v(livre.livre)} livres.`, gastoHoje ? `Hoje você gastou ${v(gastoHoje)}, e no mês foram ${v(gastoAte(d, mesDe(hoje), hoje))}.` : `Hoje ainda não teve gasto. No mês foram ${v(gastoAte(d, mesDe(hoje), hoje))}.`]),
    venc.length ? `${venc.length === 1 ? 'Tem uma conta vencida' : `Tem ${venc.length} contas vencidas`}: ${lista(venc.slice(0, 3).map(x => x.c.nome))}.` : '',
    prox.length ? `Nos próximos dias: ${lista(prox.map(x => `${x.c.nome} ${dia(x.ref)}${quieto ? '' : `, ${v(x.valor)}`}`))}.` : venc.length ? '' : 'Nenhuma conta vence nos próximos dias.',
    passou.length ? `${lista(passou)} ${passou.length === 1 ? 'passou' : 'passaram'} do limite.` : '',
    casa.length ? `Na casa, está na hora de ${lista(casa.slice(0, 3))}.` : '', hab ? `${hab === 1 ? 'Falta marcar um hábito' : `Faltam marcar ${hab} hábitos`} hoje.` : '', 'É isso!',
  ].filter(Boolean).join(' ')
}
