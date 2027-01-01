/*
 * O que o Gibi aprende com a pessoa. Fica nos dados dela (entra no backup e na sincronização) e aparece em Configurar o Gibi, onde dá para apagar.
 *  • jeitos: "quando eu disser isto, entenda aquilo". Vem de tocar numa sugestão ou de repetir o pedido com outras palavras.
 *  • fatos: "lembre que…".
 *  • lembranças: um resumo curto das conversas anteriores.
 */
import { acharData, plano } from './frase'
import { today } from './date'
import type { Data } from './types'
import type { Msg } from './gibiConversa'

export interface Jeito { de: string; para: string }
const chave = (t: string) => plano(t).replace(/[^\w\s,.]/g, ' ').replace(/\s+/g, ' ').trim()

export const traduzir = (jeitos: Jeito[] | undefined, pedido: string) => { const k = chave(pedido); return jeitos?.find(j => j.de === k)?.para ?? pedido }
export const ensinar = (jeitos: Jeito[] = [], de: string, para: string): Jeito[] => { const k = chave(de); return !k || k === chave(para) ? jeitos : [...jeitos.filter(j => j.de !== k), { de: k.slice(0, 140), para: para.slice(0, 200) }].slice(-300) }
export const esquecer = (jeitos: Jeito[] = [], de: string) => { const k = chave(de); return jeitos.filter(j => j.de !== k) }
/** o segundo pedido é o primeiro dito de outro jeito? Só quando dividem uma palavra que diz alguma coisa. */
export function mesmoAssunto(a: string, b: string) {
  const ps = (t: string) => new Set(chave(t).split(' ').filter(p => p.length > 3 && !/^(quanto|quando|para|esse|este|essa|esta|como|qual|mais|minha|meus|hoje)$/.test(p))), x = ps(a)
  return [...ps(b)].some(p => x.has(p))
}

/** "lembre que o aluguel sobe em março": um fato, e não um lembrete com data nem algo para comprar */
export function fatoDe(t: string, hoje = today()): string | null {
  const m = /^(?:gibi[, ]+)?(?:lembre|lembra|guarde|guarda|grave|memorize|anote|anota)(?:-se)?\s+(?:que|isso:?)\s+(.{4,240})$/i.exec(t.trim())
  if (!m || acharData(plano(m[1]), hoje, true) || /\b(preciso|tenho (que|de)|temos que|falta|comprar|pagar|levar|buscar|ligar para)\b/.test(plano(m[1]))) return null
  return m[1].replace(/[.!]+$/, '')
}
export const guardarFato = (fatos: string[] = [], f: string) => [...fatos.filter(x => x !== f), f].slice(-100)

/** resumo de uma conversa sem precisar do cérebro: os assuntos que a pessoa puxou */
export function resumirConversa(ms: Msg[], agora = new Date()): string | null {
  const ps = [...new Set(ms.filter(m => m.de === 'eu' && m.texto.trim()).map(m => m.texto.trim().replace(/\s+/g, ' ')))].slice(-6).map(p => p.length > 80 ? `${p.slice(0, 77)}…` : p)
  if (!ps.length) return null
  const n = ms.filter(m => m.resumo?.length && !m.desfeito).length
  return `${agora.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}: você falou sobre ${ps.map(p => `“${p}”`).join('; ')}${n ? ` (e confirmou ${n} ${n === 1 ? 'pedido' : 'pedidos'})` : ''}`
}
/** o que sai das mensagens novas e vai para as lembranças; null quando não há nada novo */
export function novaLembranca(d: Data, ms: Msg[], agora = new Date()): Pick<Data['settings'], 'gibiMemorias' | 'gibiMemoriaAte'> | null {
  const ate = d.settings.gibiMemoriaAte, r = resumirConversa(ms.filter(m => !ate || (m.at ?? '') > ate), agora)
  return r ? { gibiMemorias: [...(d.settings.gibiMemorias ?? []), r].slice(-30), gibiMemoriaAte: agora.toISOString() } : null
}
/** pedidos que a pessoa mais repete */
export function frequentes(ms: Msg[], n: number): string[] {
  const c = new Map<string, { t: string; v: number }>()
  for (const m of ms) if (m.de === 'eu' && m.texto.length < 50 && !/\d/.test(m.texto)) { const k = chave(m.texto), x = c.get(k); c.set(k, { t: m.texto, v: (x?.v ?? 0) + 1 }) }
  return [...c.values()].filter(x => x.v > 1).sort((a, b) => b.v - a.v).slice(0, n).map(x => x.t)
}

/* ---------- jeito de responder ---------- */
export type Estilo = 'curto' | 'normal' | 'detalhado'
export type Persona = 'animada' | 'calma' | 'direta'
/** resposta curtinha: o começo e até 4 itens da lista */
export function noEstilo(t: string, estilo?: Estilo): string {
  if (estilo !== 'curto') return t
  const ls = t.split('\n').filter(l => l.trim())
  if (ls.length <= 2) return t.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ')
  const itens = ls.slice(1).filter(l => l.startsWith('- ')); return [ls[0], ...itens.slice(0, 4)].join('\n') + (itens.length > 4 ? `\ne mais ${itens.length - 4}` : '')
}
export function naPersona(t: string, p?: Persona): string {
  if (!p) return t
  if (p === 'direta') return t.replace(/\s*\p{Extended_Pictographic}\uFE0F?/gu, '').replace(/!+/g, '.').trim()
  if (p === 'calma') return t.replace(/!+(?=\s|$)/g, '.')
  return (/^(oi|oba|bora|vamos|solta)/i.test(t) ? '' : ['Bora! ', 'Oba! ', 'Vamos lá! ', ''][t.length % 4]) + t.replace(/\.(\s*)$/, '!$1')
}
