/* O ano (ou o mês) em números, para a retrospectiva e a imagem de compartilhar. */
import type { Data } from './types'
import { entrouNoMes, gastoAte, liquidos, porCategoria, raiz } from './contas'
import { chaveLugar } from './analise'
import { recorde } from './rotina'
import { daysBetween, today } from './date'

export function retrospectiva(d: Data, ano: number, hoje = today()) {
  const ls = liquidos(d).filter(l => l.data.startsWith(`${ano}-`) && l.data <= hoje), gastos = ls.filter(l => l.tipo === 'gasto'), saiu = gastos.reduce((s, l) => s + l.valor, 0), entrou = ls.filter(l => l.tipo === 'entrada').reduce((s, l) => s + l.valor, 0)
  const cat = new Map<string, number>(), lugar = new Map<string, { nome: string; n: number; total: number }>(), dia = new Map<string, number>()
  for (const l of gastos) { const c = raiz(d.categorias, l.categoriaId)?.id ?? ''; cat.set(c, (cat.get(c) ?? 0) + l.valor); if (!l.compromissoId) { const k = chaveLugar(l.descricao), x = lugar.get(k) ?? { nome: l.descricao, n: 0, total: 0 }; x.n++; x.total += l.valor; lugar.set(k, x); dia.set(l.data, (dia.get(l.data) ?? 0) + l.valor) } }
  const meses = Array.from({ length: 12 }, (_, i) => `${ano}-${String(i + 1).padStart(2, '0')}`).map(mes => ({ mes, entrou: entrouNoMes(d, mes, hoje), saiu: gastoAte(d, mes, hoje) })).filter(m => m.entrou || m.saiu), primeiro = ls.map(l => l.data).sort()[0], fim = hoje < `${ano}-12-31` ? hoje : `${ano}-12-31`
  const diasG = new Set(gastos.map(l => l.data)).size, cats = [...cat].map(([id, total]) => ({ id, total, cat: d.categorias.find(c => c.id === id) })).sort((a, b) => b.total - a.total)
  return { ano, n: ls.length, entrou, saiu, sobrou: entrou - saiu, cats, lugar: [...lugar.values()].sort((a, b) => b.n - a.n || b.total - a.total)[0], maiorDia: [...dia].sort((a, b) => b[1] - a[1])[0], semGasto: primeiro ? daysBetween(primeiro, fim) + 1 - diasG : 0,
    melhor: meses.filter(m => m.entrou > 0).sort((a, b) => (b.entrou - b.saiu) - (a.entrou - a.saiu))[0], azuis: meses.filter(m => m.entrou > m.saiu).length, meses: meses.length,
    guardou: d.movs.filter(m => m.data.startsWith(`${ano}-`) && m.valor > 0).reduce((s, m) => s + m.valor, 0), habito: d.habitos.map(h => ({ h, r: recorde(h.dias.filter(x => x.startsWith(`${ano}-`))) })).sort((a, b) => b.r - a.r)[0], desejos: d.compras.filter(c => c.lista === 'desejos' && c.data.startsWith(`${ano}-`)).length }
}
export const resumoDoMes = (d: Data, mes: string, hoje = today()) => { const entrou = entrouNoMes(d, mes, hoje), saiu = gastoAte(d, mes, hoje); return { mes, entrou, saiu, sobrou: entrou - saiu, cats: porCategoria(d, mes, hoje) } }
