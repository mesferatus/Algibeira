/* Vida pessoal: garantias, documentos, remédios, consultas, veículo, pets, viagens, estudos e diário. Contas puras, sem tela. */
import type { Data, Evento, Ficha, Lancamento, TipoFicha } from './types'
import { liquidos, mais, mesDe, somaMes } from './contas'
import { daysBetween, today } from './date'
import { norm } from './mercado'

const soma = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((s, x) => s + f(x), 0)
export const VIDA: { t: TipoFicha; icone: string; l: string; um: string; dica: string }[] = [
  { t: 'saude', icone: '🩺', l: 'Consultas e exames', um: 'Consulta ou exame', dica: 'Data, lugar e o resultado guardado junto' },
  { t: 'remedio', icone: '💊', l: 'Remédios', um: 'Remédio', dica: 'Horários, quantos restam e aviso para comprar mais' },
  { t: 'aniversario', icone: '🎂', l: 'Aniversários', um: 'Aniversário', dica: 'Ideia de presente e quanto separar' },
  { t: 'documento', icone: '🪪', l: 'Documentos', um: 'Documento', dica: 'CNH, passaporte e tudo que vence' },
  { t: 'bem', icone: '🧾', l: 'Garantias e bens', um: 'Item', dica: 'O que há de valor em casa, com nota e garantia' },
  { t: 'veiculo', icone: '🛵', l: 'Moto e carro', um: 'Veículo', dica: 'Combustível, revisão e custo por mês' },
  { t: 'pet', icone: '🐾', l: 'Pets', um: 'Pet', dica: 'Vacinas, ração e quanto custam por mês' },
  { t: 'viagem', icone: '🧳', l: 'Viagens', um: 'Viagem', dica: 'Roteiro, mala e orçamento ligado aos gastos' },
  { t: 'estudo', icone: '🎓', l: 'Estudos', um: 'Curso', dica: 'Prazos e quanto você já investiu' },
  { t: 'passos', icone: '⏱️', l: 'Rotinas em passos', um: 'Rotina', dica: 'Manhã e noite, com o tempo de cada passo' },
  { t: 'diario', icone: '📔', l: 'Diário', um: 'Dia', dica: 'Humor e uma frase por dia' },
]
export const infoDe = (t: TipoFicha) => VIDA.find(v => v.t === t)!
export const HUMOR = ['😞', '😕', '😐', '🙂', '😄']
export const fichasDe = (d: Data, t: TipoFicha) => d.fichas.filter(f => f.tipo === t && !f.arquivado)

/** o mesmo dia do ano, a partir de hoje; 29/02 cai em 28/02 fora do ano bissexto */
export function proximoAniversario(data: string, hoje = today()) {
  const em = (ano: number) => { const s = `${ano}${data.slice(4)}`; return data.endsWith('-02-29') && new Date(ano, 1, 29).getMonth() !== 1 ? `${ano}-02-28` : s }
  const ano = Number(hoje.slice(0, 4)), q = em(ano); return q >= hoje ? q : em(ano + 1)
}
/** quantos anos faz no próximo aniversário (sem o ano de nascimento, nada) */
export const idadeEm = (data: string, quando: string) => { const n = Number(quando.slice(0, 4)) - Number(data.slice(0, 4)); return Number(data.slice(0, 4)) > 1904 && n > 0 ? n : undefined }

// ---------------- remédios ----------------
export const porDiaDe = (f: Ficha) => (f.horas?.length ?? 0) * (f.dose ?? 1)
/** dia em que a caixa acaba, no ritmo dos horários */
export function acabaEm(f: Ficha, hoje = today()) { const n = porDiaDe(f); if (!n || f.resta === undefined) return undefined; const hojeFalta = Math.max(0, (f.horas!.length - (f.tomou?.[hoje] ?? 0)) * (f.dose ?? 1)); return f.resta < hojeFalta ? hoje : mais(hoje, 1 + Math.floor((f.resta - hojeFalta) / n)) }
/** marca (+1) ou desfaz (−1) uma dose de hoje */
export function tomar(f: Ficha, passo: 1 | -1 = 1, hoje = today()): Ficha {
  const n = f.tomou?.[hoje] ?? 0, novo = Math.max(0, n + passo); if (novo === n) return f
  const dias = Object.fromEntries(Object.entries({ ...f.tomou, [hoje]: novo }).filter(([k, v]) => v > 0 && k > mais(hoje, -120)))
  return { ...f, tomou: dias, resta: f.resta === undefined ? undefined : Math.max(0, f.resta - passo * (f.dose ?? 1)) }
}

// ---------------- veículo e pet ----------------
const emOrdem = (f: Ficha) => [...(f.eventos ?? [])].sort((a, b) => a.data.localeCompare(b.data) || (a.km ?? 0) - (b.km ?? 0))
export const kmDe = (f: Ficha) => Math.max(0, ...(f.eventos ?? []).map(e => e.km ?? 0))
export const ehRevisao = (e: Evento) => /revis|oleo/.test(norm(e.nome))
/** km por litro entre abastecimentos: os litros de cada um repõem o que foi gasto desde o anterior */
export function consumo(f: Ficha) { const xs = emOrdem(f).filter(e => e.litros && e.km); if (xs.length < 2) return undefined; const km = xs.at(-1)!.km! - xs[0].km!, l = soma(xs.slice(1), e => e.litros!); return km > 0 && l > 0 ? km / l : undefined }
/** gasto médio por mês desde o primeiro registro, em até 12 meses */
export function custoMensal(f: Ficha, hoje = today()) {
  const de = mais(hoje, -365), xs = emOrdem(f).filter(e => e.valor && e.data > de && e.data <= hoje); if (!xs.length) return 0
  return Math.round(soma(xs, e => e.valor!) / Math.max(1, daysBetween(xs[0].data, hoje) / 30.4))
}
/** próxima revisão por data e por km; por km a data é estimada pelo ritmo de uso */
export function revisao(f: Ficha, hoje = today()): { data?: string; km?: number; faltaKm?: number } {
  const xs = emOrdem(f), u = xs.filter(ehRevisao).at(-1), base = u ?? xs[0]; if (!base) return {}
  const r: { data?: string; km?: number; faltaKm?: number } = {}
  if (f.cadaMeses) { const m = somaMes(mesDe(base.data), f.cadaMeses), ult = new Date(Number(m.slice(0, 4)), Number(m.slice(5)), 0).getDate(); r.data = `${m}-${String(Math.min(ult, Number(base.data.slice(8)))).padStart(2, '0')}` }
  if (f.cadaKm && base.km !== undefined) {
    r.km = base.km + f.cadaKm; r.faltaKm = r.km - kmDe(f)
    const c = xs.filter(e => e.km), dias = c.length > 1 ? daysBetween(c[0].data, c.at(-1)!.data) : 0, ritmo = dias > 13 ? (c.at(-1)!.km! - c[0].km!) / dias : 0
    if (r.faltaKm <= 0) r.data = hoje; else if (ritmo > 0) { const q = mais(c.at(-1)!.data, Math.min(3650, Math.round(r.faltaKm / ritmo))); if (!r.data || q < r.data) r.data = q }
  }
  return r
}

// ---------------- viagem e estudo ----------------
/** gastos com a etiqueta desta ficha, já descontando reembolso */
export function gastosDa(d: Data, f: Ficha): Lancamento[] { const t = f.tag && norm(f.tag); return t ? liquidos(d).filter(l => l.tipo === 'gasto' && l.tags?.some(x => norm(x) === t)) : [] }
export const gastoNa = (d: Data, f: Ficha) => soma(gastosDa(d, f), l => l.valor)

// ---------------- o que vem por aí ----------------
export interface Proximo { f: Ficha; chave: string; data: string; icone: string; nome: string; /** com quantos dias de antecedência lembrar, além do próprio dia */ antes: number[]; hora?: string }
/** tudo que tem data na vida pessoal, do mais perto ao mais longe (vencido há até 60 dias ainda aparece) */
export function proximos(d: Data, hoje = today()): Proximo[] {
  const out: Proximo[] = [], por = (f: Ficha, k: string, data: string | undefined, icone: string, nome: string, antes: number[], hora?: string) => { if (data && data >= mais(hoje, -60)) out.push({ f, chave: `${f.id}:${k}:${data}`, data, icone, nome, antes, hora }) }
  for (const f of d.fichas) {
    if (f.arquivado) continue
    if (f.tipo === 'saude' && f.data! >= hoje) por(f, 'c', f.data, '🩺', f.nome, [1], f.hora)
    if (f.tipo === 'aniversario' && f.data) { const q = proximoAniversario(f.data, hoje), n = idadeEm(f.data, q); por(f, 'a', q, '🎂', `${f.nome} faz ${n ? `${n} anos` : 'aniversário'}`, f.presente || f.valor ? [14, 3] : [7]) }
    if (f.tipo === 'documento') por(f, 'd', f.ate, '🪪', `${f.nome} vence`, [60, 15])
    if (f.tipo === 'bem' && f.ate && f.ate >= hoje) por(f, 'g', f.ate, '🧾', `Garantia de ${f.nome} acaba`, [30, 7])
    if (f.tipo === 'remedio') { const q = acabaEm(f, hoje); if (q) por(f, 'r', q, '💊', `${f.nome} acaba`, [5]) }
    if (f.tipo === 'veiculo') por(f, 'v', revisao(f, hoje).data, '🔧', `Revisão: ${f.nome}`, [7])
    if (f.tipo === 'pet') for (const e of f.eventos ?? []) if (e.volta && !f.eventos!.some(x => x.data > e.data && norm(x.nome) === norm(e.nome))) por(f, `p${e.id}`, e.volta, '🐾', `${f.nome}: ${e.nome}`, [3])
    if (f.tipo === 'viagem' && f.data && f.data >= hoje) por(f, 'i', f.data, '🧳', `Viagem: ${f.nome}`, [7, 1])
    if (f.tipo === 'estudo') for (const p of f.passos ?? []) if (p.data && !p.ok) por(f, `e${p.id}`, p.data, '🎓', `${p.nome} (${f.nome})`, [3])
  }
  return out.sort((a, b) => a.data.localeCompare(b.data))
}

// ---------------- diário ----------------
/** gasto médio por dia em cada humor (contas fixas ficam de fora: elas não dependem do dia) */
export function humorEDinheiro(d: Data, hoje = today()) {
  const porDia = new Map<string, number>(); for (const l of liquidos(d)) if (l.tipo === 'gasto' && !l.compromissoId) porDia.set(l.data, (porDia.get(l.data) ?? 0) + l.valor)
  const dias = fichasDe(d, 'diario').filter(f => f.humor && f.data && f.data <= hoje), g = [1, 2, 3, 4, 5].map(h => { const xs = dias.filter(f => f.humor === h); return { h, n: xs.length, media: xs.length ? Math.round(soma(xs, f => porDia.get(f.data!) ?? 0) / xs.length) : 0 } })
  const lado = (hs: number[]) => { const xs = dias.filter(f => hs.includes(f.humor!)); return xs.length >= 4 ? Math.round(soma(xs, f => porDia.get(f.data!) ?? 0) / xs.length) : undefined }
  return { g, n: dias.length, ruins: lado([1, 2]), bons: lado([4, 5]) }
}
/** de quem é a vez neste cuidado */
export const vezDe = (c: { pessoas?: string[]; feitos: string[] }) => c.pessoas?.length ? c.pessoas[c.feitos.length % c.pessoas.length] : undefined
