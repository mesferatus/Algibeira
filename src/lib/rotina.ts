/* Rotina: hábitos com sequência e cuidados da casa que voltam a cada tantos dias. */
import type { Cuidado, Data } from './types'
import { mais } from './contas'
import { daysBetween, today } from './date'

/** dias seguidos até hoje (se hoje ainda não foi feito, conta até ontem) */
export function sequencia(dias: string[], hoje = today()) {
  const s = new Set(dias); let d = s.has(hoje) ? hoje : mais(hoje, -1), n = 0
  while (s.has(d)) { n++; d = mais(d, -1) }
  return n
}
export function recorde(dias: string[]) {
  let melhor = 0, atual = 0, antes = ''
  for (const d of [...new Set(dias)].sort()) { atual = antes && mais(antes, 1) === d ? atual + 1 : 1; antes = d; melhor = Math.max(melhor, atual) }
  return melhor
}
export const ultimaVez = (c: Cuidado) => c.feitos.length ? [...c.feitos].sort().at(-1) : undefined
export const proximaVez = (c: Cuidado) => { const u = ultimaVez(c); return u ? mais(u, c.cada) : c.inicio }
/** cuidados em ordem de quem está mais perto (negativo = atrasado) */
export const daCasa = (d: Data, hoje = today()) => d.cuidados.map(c => ({ c, quando: proximaVez(c), faltam: daysBetween(hoje, proximaVez(c)) })).sort((a, b) => a.faltam - b.faltam)
export const marcarDia = (dias: string[], dia: string) => dias.includes(dia) ? dias.filter(x => x !== dia) : [...dias, dia]
export const cadaTexto = (n: number) => n === 1 ? 'todo dia' : n === 7 ? 'toda semana' : n === 14 ? 'a cada 2 semanas' : n === 30 ? 'todo mês' : n === 90 ? 'a cada 3 meses' : n === 180 ? 'a cada 6 meses' : n === 365 ? 'todo ano' : `a cada ${n} dias`
