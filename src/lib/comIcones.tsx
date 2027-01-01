import type { ReactNode } from 'react'
import { Ic } from '../components/Ic'
import { ICONE_DO_EMOJI } from './icones'

const nome = (emoji: string) => ICONE_DO_EMOJI[emoji.replace(/\uFE0F/g, '')]
const LISTA = Object.keys(ICONE_DO_EMOJI).join('|')
const COMECO = new RegExp(`^(${LISTA})\\uFE0F?\\s*`, 'u')
const FIM = new RegExp(`\\s*(${LISTA})\\uFE0F?$`, 'u')
const TODOS = new RegExp(`(${LISTA})\\uFE0F?`, 'u')
/** Só enfeite quando fecham a frase: saem sem virar ícone. */
const ENFEITE = new Set(['✨', '🎉', '💛', '🌙', '🌱', '🌿', '🤍'])

/**
 * Texto da interface com o emoji trocado por ícone: "📂 Abrir" vira ícone + "Abrir".
 * Só mexe no emoji do começo ou do fim, para não alterar o que a pessoa escreveu no meio.
 */
export function comIcones(x: ReactNode): ReactNode {
  if (typeof x !== 'string') return x
  const a = COMECO.exec(x)
  const b = FIM.exec(x)
  if (a) return <><Ic n={nome(a[1])} />{/\s$/.test(a[0]) && '\u00a0'}{x.slice(a[0].length, b && ENFEITE.has(b[1]) && b.index >= a[0].length ? b.index : undefined)}</>
  if (!b) return x
  const resto = x.slice(0, b.index)
  if (!resto) return <>{' '}<Ic n={nome(b[1])} /></>
  return ENFEITE.has(b[1]) ? resto : <><Ic n={nome(b[1])} />{'\u00a0'}{resto}</>
}

/** Para lugares que só aceitam texto puro (listas do sistema, etiquetas de acessibilidade). */
export const semEmoji = (x: string) => x.replace(COMECO, '').replace(FIM, '')

/** "📄 Minha página" (aba, busca): troca só o ícone padrão, nunca o que a pessoa escolheu. */
export const rotuloPagina = (x: string): ReactNode => /^(📄|🗂\uFE0F?) /u.test(x) ? comIcones(x) : x

/** Nome do ícone de linha para um emoji, se houver. */
export const nomeIcone = (emoji: string): string | undefined => nome(emoji)

/** Texto escrito pelo app (ajuda, novidades): troca os emojis em qualquer posição. */
export const todosIcones = (x: string): ReactNode =>
  x.split(TODOS).map((p, i) => i % 2 ? <Ic key={i} n={nome(p)} /> : p)

/** Ícone de uma página: o padrão vira traço; o que a pessoa escolheu continua como ela escolheu. */
export function iconePagina(icone?: string, banco = false): ReactNode {
  if (!icone) return <Ic n={banco ? 'database' : 'file-text'} />
  if (icone === '📄') return <Ic n="file-text" />
  if (icone.startsWith('🗂')) return <Ic n="database" />
  return icone
}
