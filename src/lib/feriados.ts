/* Feriados nacionais (e o carnaval, em que banco não abre), calculados no aparelho. */
import { addDays, iso, pad, parse } from './date'

/** domingo de Páscoa pelo algoritmo de Meeus */
function pascoa(ano: number) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return new Date(ano, Math.floor(n / 31) - 1, n % 31 + 1)
}
const feitos = new Map<number, Map<string, string>>()
export function feriadosDe(ano: number): Map<string, string> {
  const ja = feitos.get(ano); if (ja) return ja
  const p = pascoa(ano), m = new Map<string, string>([
    [`${ano}-01-01`, 'Ano-Novo'], [iso(addDays(p, -48)), 'Carnaval'], [iso(addDays(p, -47)), 'Carnaval'], [iso(addDays(p, -2)), 'Sexta-feira Santa'], [iso(p), 'Páscoa'],
    [`${ano}-04-21`, 'Tiradentes'], [`${ano}-05-01`, 'Dia do Trabalho'], [iso(addDays(p, 60)), 'Corpus Christi'], [`${ano}-09-07`, 'Independência'],
    [`${ano}-10-12`, 'Nossa Senhora Aparecida'], [`${ano}-11-02`, 'Finados'], [`${ano}-11-15`, 'Proclamação da República'], ...(ano >= 2024 ? [[`${ano}-11-20`, 'Consciência Negra'] as [string, string]] : []), [`${ano}-12-25`, 'Natal'],
  ])
  feitos.set(ano, m); return m
}
export const feriado = (dia: string) => feriadosDe(Number(dia.slice(0, 4))).get(dia)
/** dia em que banco abre */
export const util = (dia: string) => parse(dia).getDay() % 6 !== 0 && !feriado(dia)
/** n-ésimo dia útil do mês (se o mês tiver menos, o último) */
export function diaUtil(mes: string, n: number) {
  let achou = `${mes}-01`, k = 0
  for (let d = 1; d <= 31 && k < n; d++) { const v = `${mes}-${pad(d)}`; if (iso(parse(v)) !== v) break; if (util(v)) { k++; achou = v } }
  return achou
}
