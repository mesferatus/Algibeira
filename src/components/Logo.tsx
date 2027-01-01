import { motion } from 'framer-motion'
import { useId } from 'react'

/*
 * Marca Algibeira: um bolso com uma moeda entrando. Mesma linguagem da logo do Kairotec
 * (traço grosso, sombra deslocada, cores --logo-* do tema).
 */
const BOLSO = 'M15.5 32 V37.5 A16.5 14 0 0 0 48.5 37.5 V32'
export function Logo({ size = 36, animate = true }: { size?: number; animate?: boolean }) {
  const id = useId().replace(/:/g, '')
  return <svg className="logo" width={size} height={size} viewBox="0 0 64 64" aria-label="Algibeira" role="img">
    <defs>
      <linearGradient id={`bg${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: 'var(--logo-bg1)' }} /><stop offset="1" style={{ stopColor: 'var(--logo-bg2)' }} /></linearGradient>
      <linearGradient id={`lo${id}`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" style={{ stopColor: 'var(--logo-low1)' }} /><stop offset="1" style={{ stopColor: 'var(--logo-low2)' }} /></linearGradient>
    </defs>
    <rect width="64" height="64" rx="16" fill={`url(#bg${id})`} />
    <circle cx="34.5" cy="25" r="8.5" fill="#000" fillOpacity=".22" />
    <path d={BOLSO} transform="translate(2.5 3)" stroke="#000" strokeOpacity=".22" strokeWidth="8.5" strokeLinecap="round" fill="none" />
    <motion.circle cx="32" cy="22" r="8.5" style={{ fill: 'var(--logo-top)' }} {...(animate ? { initial: { y: -16, opacity: 0 }, animate: { y: 0, opacity: 1 }, transition: { type: 'spring' as const, stiffness: 240, damping: 13, delay: .2 } } : {})} />
    <path d={BOLSO} stroke={`url(#lo${id})`} strokeWidth="8.5" strokeLinecap="round" fill="none" />
  </svg>
}

/** Ícone da aba do navegador com as cores do tema. */
export function logoSvg(c: { bg1: string; bg2: string; top: string; low1: string; low2: string }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.bg1}"/><stop offset="1" stop-color="${c.bg2}"/></linearGradient><linearGradient id="l" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${c.low1}"/><stop offset="1" stop-color="${c.low2}"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#b)"/><circle cx="34.5" cy="25" r="8.5" opacity=".22"/><g fill="none" stroke-width="8.5" stroke-linecap="round"><path d="${BOLSO}" transform="translate(2.5 3)" stroke="#000" stroke-opacity=".22"/><path d="${BOLSO}" stroke="url(#l)"/></g><circle cx="32" cy="22" r="8.5" fill="${c.top}"/></svg>`
}
