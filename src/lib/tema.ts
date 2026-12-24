/*
 * Tema próprio ("Meu tema"): a partir de 3 cores (fundo, texto e destaque) gera todas as
 * variáveis de cor do app, com contraste calculado para o texto sobre o destaque.
 */
import type { TemaProprio } from './types'

export const TEMA_PADRAO: TemaProprio = { fundo: '#101418', texto: '#f4f6fb', destaque: '#8fd1c4' }

const hex = (h: string) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(h.trim()); const v = m ? parseInt(m[1], 16) : 0
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}
const toHex = (c: number[]) => '#' + c.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('')
/** mistura a com b (t = 0 → a, 1 → b) */
export const mix = (a: string, b: string, t: number) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)) }
const rgba = (h: string, a: number) => `rgba(${hex(h).join(', ')}, ${a})`
/** luminância relativa (WCAG) */
const lum = (h: string) => { const [r, g, b] = hex(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b }
export const contraste = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }

/** variáveis CSS do tema a partir das 3 cores */
export function temaVars(t: TemaProprio): Record<string, string> {
  const { fundo, texto, destaque } = t
  const claro = lum(fundo) > lum(texto)
  const ink = contraste(destaque, '#111111') >= contraste(destaque, '#ffffff') ? mix(destaque, '#000000', .82) : '#ffffff'
  const st = claro
    ? { ok: '#4f8a55', warn: '#b8862f', bad: '#b54a3a', info: '#4a6fa5' }
    : { ok: '#9fcf9a', warn: '#e8b86a', bad: '#ef8a7a', info: '#b9c7e8' }
  return {
    '--bg': fundo, '--panel': mix(fundo, texto, .03), '--card': mix(fundo, texto, claro ? 0 : .06), '--card-2': mix(fundo, texto, .09),
    '--hover': mix(fundo, texto, .12), '--line': mix(fundo, texto, .15),
    '--text': texto, '--muted': mix(texto, fundo, .38), '--faint': mix(texto, fundo, .6),
    '--accent': destaque, '--accent-ink': ink, '--accent-soft': rgba(destaque, claro ? .1 : .12),
    '--hero-a': mix(fundo, destaque, claro ? .34 : .3), '--hero-b': mix(fundo, destaque, claro ? .16 : .08),
    '--ok': st.ok, '--warn': st.warn, '--bad': st.bad, '--info': st.info,
    '--c1': destaque, '--c2': mix(destaque, texto, .35), '--c3': mix(texto, fundo, .38), '--c4': st.info,
    '--logo-bg1': mix(fundo, destaque, .45), '--logo-bg2': mix(fundo, '#000000', .3), '--logo-top': destaque, '--logo-low1': mix(destaque, fundo, .35), '--logo-low2': mix(destaque, texto, .3),
    'color-scheme': claro ? 'light' : 'dark',
  }
}

const KEYS = Object.keys(temaVars(TEMA_PADRAO))
/** aplica (ou tira) o tema próprio na página */
export function aplicarTema(el: HTMLElement, tema: string, t?: TemaProprio) {
  if (tema === 'meu') { const v = temaVars(t ?? TEMA_PADRAO); for (const k of KEYS) el.style.setProperty(k, v[k]) }
  else for (const k of KEYS) el.style.removeProperty(k)
}
