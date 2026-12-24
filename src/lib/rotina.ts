/* Rotina: hábitos com sequência e cuidados da casa que voltam a cada tantos dias. */
import type { Cuidado, Data, Habito } from './types'
import { mais } from './contas'
import { WD, daysBetween, parse, today } from './date'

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
const dow = (d: string) => parse(d).getDay(), segunda = (d: string) => mais(d, -((dow(d) + 6) % 7))
const naSemana = (h: Habito, d: string) => { const s = segunda(d), f = mais(s, 6); return new Set(h.dias.filter(x => x >= s && x <= f)).size }
/** o hábito é para este dia? Nos de "tantas vezes por semana", enquanto a semana não estiver completa. */
export const valeEm = (h: Habito, dia = today()) => h.semana?.length ? h.semana.includes(dow(dia)) : h.vezes ? h.dias.includes(dia) || naSemana(h, dia) < h.vezes : true
/** sequência que respeita os dias combinados: folga não quebra, e "vezes por semana" conta semanas */
export function sequenciaDe(h: Habito, hoje = today()): { n: number; semanas: boolean } {
  if (h.vezes && !h.semana?.length) { let s = segunda(hoje), n = 0; if (naSemana(h, s) < h.vezes) s = mais(s, -7); while (naSemana(h, s) >= h.vezes) { n++; s = mais(s, -7) } return { n, semanas: true } }
  if (!h.semana?.length) return { n: sequencia(h.dias, hoje), semanas: false }
  const feito = new Set(h.dias), ini = [...h.dias].sort()[0]; let n = 0
  for (let d = feito.has(hoje) ? hoje : mais(hoje, -1); ini && d >= ini; d = mais(d, -1)) if (feito.has(d)) n++; else if (h.semana.includes(dow(d))) break
  return { n, semanas: false }
}
/** hábitos que contam hoje */
export const habitosDeHoje = (d: Data, hoje = today()) => d.habitos.filter(h => !h.arquivado && valeEm(h, hoje))
export const semCampos = <T extends object, K extends keyof T>(o: T, ...ks: K[]): Omit<T, K> => { const n = { ...o }; for (const k of ks) delete n[k]; return n }
/** um toque: marca, desmarca ou, quando tem quantidade, soma mais um */
export function tocar(h: Habito, dia = today()): Habito {
  if (!h.meta || h.meta < 2) return { ...h, dias: marcarDia(h.dias, dia) }
  const q = h.dias.includes(dia) ? 0 : (h.qtd?.[dia] ?? 0) + 1, resto = semCampos(h.qtd ?? {}, dia), dias = h.dias.filter(x => x !== dia)
  return { ...h, qtd: q ? { ...resto, [dia]: q } : resto, dias: q >= h.meta ? [...dias, dia] : dias }
}
export const cumprir = (h: Habito, dia = today()): Habito => h.dias.includes(dia) ? h : { ...h, dias: [...h.dias, dia], ...(h.meta ? { qtd: { ...h.qtd, [dia]: h.meta } } : {}) }
export const quandoTexto = (h: Habito) => h.semana?.length ? h.semana.length === 7 ? 'todo dia' : [...h.semana].sort((a, b) => (a + 6) % 7 - (b + 6) % 7).map(x => WD[x].toLowerCase()).join(', ') : h.vezes ? `${h.vezes}x por semana` : 'todo dia'
export const gastoCom = (c: Cuidado) => Object.values(c.custos ?? {}).reduce((s, v) => s + v, 0)
export const ultimaVez = (c: Cuidado) => c.feitos.length ? [...c.feitos].sort().at(-1) : undefined
export const proximaVez = (c: Cuidado) => { const u = ultimaVez(c); return u ? mais(u, c.cada) : c.inicio }
/** cuidados em ordem de quem está mais perto (negativo = atrasado) */
export const daCasa = (d: Data, hoje = today()) => d.cuidados.map(c => ({ c, quando: proximaVez(c), faltam: daysBetween(hoje, proximaVez(c)) })).sort((a, b) => a.faltam - b.faltam)
export const marcarDia = (dias: string[], dia: string) => dias.includes(dia) ? dias.filter(x => x !== dia) : [...dias, dia]
export const cadaTexto = (n: number) => n === 1 ? 'todo dia' : n === 7 ? 'toda semana' : n === 14 ? 'a cada 2 semanas' : n === 30 ? 'todo mês' : n === 90 ? 'a cada 3 meses' : n === 180 ? 'a cada 6 meses' : n === 365 ? 'todo ano' : `a cada ${n} dias`

export const FREQ = [1, 2, 3, 7, 14, 30, 60, 90, 180, 365]
