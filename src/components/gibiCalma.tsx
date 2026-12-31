import { createContext, createElement, useContext, type ComponentProps, type ReactElement, type SVGProps } from 'react'
import { motion } from 'framer-motion'

/*
 * Gibi sem gastar o celular: cada enfeite que balança "para sempre" era redesenhado 60 vezes por segundo.
 *  • 'viva'   (PC): tudo se mexe;
 *  • 'calma'  (celular): os enfeites sem fim ficam parados; gestos, piscadas e reações continuam;
 *  • 'parada' (carinhas pequenas, como as da conversa): só o desenho.
 */
export type RitmoGibi = 'viva' | 'calma' | 'parada'
export const Ritmo = createContext<RitmoGibi>('viva')

type Tag = 'path' | 'g' | 'circle' | 'ellipse' | 'text'
/** Atributos do SVG que a animação controla: parada, a peça precisa ficar com um valor deles. */
const ATRIBUTOS = ['d', 'rx', 'ry', 'r', 'opacity'] as const

/** Quadro parado de uma animação: o primeiro valor de cada atributo (na opacidade, o mais visível). */
export function quadroParado(animate: unknown): Record<string, string | number> {
  const out: Record<string, string | number> = {}
  if (!animate || typeof animate !== 'object') return out
  for (const k of ATRIBUTOS) {
    const v = (animate as Record<string, unknown>)[k]
    if (v === undefined) continue
    out[k] = k === 'opacity' && Array.isArray(v) ? Math.max(...v as number[]) : (Array.isArray(v) ? v[0] : v) as string | number
  }
  return out
}

function peca<T extends Tag>(tag: T) {
  const Viva = motion[tag] as unknown as (p: ComponentProps<(typeof motion)[T]>) => ReactElement
  return function Peca(p: ComponentProps<(typeof motion)[T]>) {
    const ritmo = useContext(Ritmo)
    const { animate, transition } = p as Record<string, unknown>
    const semFim = (transition as { repeat?: number } | undefined)?.repeat === Infinity
    if (ritmo === 'viva' || (ritmo === 'calma' && !semFim)) return <Viva {...p} />
    const resto: Record<string, unknown> = { ...p }; for (const k of ['animate', 'initial', 'transition']) delete resto[k]
    return createElement(tag, { ...resto, ...quadroParado(animate) } as SVGProps<SVGElement>)
  }
}

/** Mesmas peças do `motion`, que respeitam o ritmo do Gibi. */
export const km = { path: peca('path'), g: peca('g'), circle: peca('circle'), ellipse: peca('ellipse'), text: peca('text') }
