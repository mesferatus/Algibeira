/* As linhas do recibo do dia. */
import type { Data } from './types'
import { liquidos, emAberto, gastoAte, guardadoTotal, livreAgora, mais, mesDe, nasContas, orcamento, agenda } from './contas'
import { daCasa, habitosDeHoje } from './rotina'
import { gibiLevel } from './niveis'
import { WD, fmt, iso, parse } from './date'

export type Linha = { k: 'h' | 'l' | 'sep' | 'big' | 'small' | 'sub' | 'code'; t: string }
const FRASES = ['Um passo de cada vez ✿', 'Moedinha a moedinha ⭐', 'Respira, bebe água 💧', 'Anotado é melhor que perfeito ✓', 'Hoje vai ser leve ☁', 'Orgulho de você 💛']
const W = 30
const pontos = (l: string, r: string | number) => { const R = String(r), L = l.length > W - R.length - 4 ? l.slice(0, Math.max(6, W - R.length - 5)) + '…' : l; return `${L} ${'.'.repeat(Math.max(2, W - L.length - R.length - 2))} ${R}` }
const barra = (pct: number, n = 12) => { const x = Math.max(0, Math.min(n, Math.round(pct / 100 * n))); return '█'.repeat(x) + '░'.repeat(n - x) }

export function linhasDoRecibo(d: Data, brl: (v: number) => string, agora = new Date()): Linha[] {
  const hoje = iso(agora), mes = mesDe(hoje), l = (t: string): Linha => ({ k: 'l', t }), sub = (t: string): Linha => ({ k: 'sub', t }), h = (t: string): Linha => ({ k: 'h', t }), sep: Linha = { k: 'sep', t: '' }
  const dia = liquidos(d).filter(x => x.data === hoje), gastos = dia.filter(x => x.tipo === 'gasto'), entradas = dia.filter(x => x.tipo === 'entrada'), soma = (xs: { valor: number }[]) => xs.reduce((s, x) => s + x.valor, 0)
  const vencidas = emAberto(d, 0, hoje).filter(v => v.ref < hoje), hojeV = agenda(d, hoje, hoje).filter(v => !v.pago), prox = emAberto(d, 7, hoje).filter(v => v.ref > hoje), o = orcamento(d, mes), livre = livreAgora(d, hoje)
  const lista = d.itens.filter(i => i.lista !== 'desejos' && !i.feito), casa = daCasa(d, hoje).filter(c => c.faltam <= 0), hab = habitosDeHoje(d, hoje), lv = gibiLevel(d.settings.gibiXp)
  const n = Math.floor((parse(hoje).getTime() - new Date(agora.getFullYear(), 0, 0).getTime()) / 864e5), ola = agora.getHours() < 12 ? 'Bom dia' : agora.getHours() < 18 ? 'Boa tarde' : 'Boa noite', nome = d.settings.userName.split(' ')[0]
  return [
    { k: 'big', t: '✿ ALGIBEIRA ✿' }, { k: 'small', t: `recibo nº ${String(n).padStart(3, '0')} · ${agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` },
    { k: 'big', t: `${WD[agora.getDay()].toUpperCase()} · ${fmt(hoje)}` }, { k: 'small', t: `${ola}${nome ? `, ${nome}` : ''}!` }, sep,
    h('RESUMO'), l(pontos('Na conta', brl(nasContas(d, hoje)))), ...(guardadoTotal(d, hoje) ? [l(pontos('Guardado', brl(guardadoTotal(d, hoje))))] : []), l(pontos(`Livre até ${fmt(livre.ate)}`, brl(livre.livre))), l(pontos('Gastei no mês', brl(gastoAte(d, mes, hoje)))),
    ...(o.limite ? [l(pontos('Orçamento usado', `${Math.round(o.usado / o.limite * 100)}%`)), l(`${barra(o.usado / o.limite * 100)}`)] : []), sep,
    h('GASTOS DE HOJE'), ...(gastos.length ? [...gastos.map(x => l(pontos(x.descricao, brl(x.valor)))), l(pontos('TOTAL', brl(soma(gastos))))] : [l('nenhum até agora 🎉')]),
    ...(entradas.length ? [sep, h('ENTROU HOJE'), ...entradas.map(x => l(pontos(x.descricao, brl(x.valor))))] : []),
    ...(vencidas.length ? [sep, h(`VENCIDAS (${vencidas.length})`), ...vencidas.slice(0, 5).map(v => l(`! ${v.c.nome}, era ${fmt(v.ref)}`))] : []), sep,
    h('VENCE HOJE'), ...(hojeV.length ? hojeV.flatMap(v => [l(`[ ] ${v.c.nome}`), sub(`    ${v.c.direcao === 'pagar' ? 'pagar' : 'receber'} ${brl(v.valor)}`)]) : [l('nada ✿')]), sep,
    h('PRÓXIMOS 7 DIAS'), ...(prox.length ? prox.slice(0, 6).map(v => l(pontos(`${fmt(v.ref)} ${v.c.nome}`, brl(v.valor)))) : [l('semana livre de contas ☕')]),
    ...(lista.length ? [sep, h('COMPRAR'), ...lista.slice(0, 8).map(i => l(`[ ] ${i.nome}${i.lista === 'urgentes' ? ' ⏰' : ''}`)), ...(lista.length > 8 ? [sub(`    e mais ${lista.length - 8}`)] : [])] : []),
    ...(casa.length || hab.length ? [sep, h('CASA E HÁBITOS'), ...casa.map(c => l(`[ ] ${c.c.nome}`)), ...hab.map(x => l(`[${x.dias.includes(hoje) ? '✓' : ' '}] ${x.nome}`))] : []), sep,
    h('ONTEM'), l(pontos('Gastei', brl(soma(liquidos(d).filter(x => x.tipo === 'gasto' && x.data === mais(hoje, -1)))))), sep,
    l(pontos(`Gibi nível ${lv.n}`, lv.name.replace('Gibi ', ''))), l(`${barra(lv.pct)} ${lv.pct}%`), sep,
    { k: 'small', t: FRASES[agora.getDate() % FRASES.length] }, { k: 'code', t: '|| ||| | |||| || | ||| |' }, { k: 'small', t: 'volte sempre ✿ Gibi 👛' },
  ]
}
