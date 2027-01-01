import { AnimatePresence, animate, motion, type HTMLMotionProps } from 'framer-motion'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { comIcones, semEmoji } from '../lib/comIcones'
import { playConcluir } from '../lib/sound'

export const spring = { type: 'spring', stiffness: 420, damping: 32, mass: .7 } as const

const P: Record<string, string> = {
  olho: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  olhoFechado: 'M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.500 0 10 7 10 7a17 17 0 01-3 3.700M6.600 6.600A17 17 0 002 12s3.500 7 10 7a9.500 9.500 0 005.400-1.600M9.900 9.900a3 3 0 004.200 4.200',
  recibo: 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6',
  carteira: 'M4 6h13a2 2 0 012 2v1M4 6a2 2 0 010-3h12M3 4.500V18a2 2 0 002 2h14a1 1 0 001-1V10a1 1 0 00-1-1H5M16 14.500h.01',
  sacola: 'M5 8h14l1 13H4zM8.500 8V7a3.500 3.500 0 017 0v1',
  bussola: 'M12 21a9 9 0 100-18 9 9 0 000 18zM15.500 8.500l-2 5-5 2 2-5z',
  alvo: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16a4 4 0 100-8 4 4 0 000 8z',
  envelope: 'M3 6h18v13H3zM3 7l9 7 9-7',
  subir: 'M12 19V5M6 11l6-6 6 6', descer: 'M12 5v14M6 13l6 6 6-6', troca: 'M4 8h14l-4-4M20 16H6l4 4',
  home: 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  grid: 'M3 4h18v16H3zM3 9h18M3 14h18M9 4v16M15 4v16',
  board: 'M4 4h5v16H4zM10 4h5v10h-5zM16 4h4v13h-4z',
  note: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-2-4-2 1-2-2V4h-4v2L9 8 7 7 5 11l2 1v0l-2 1 2 4 2-1 2 2v2h4v-2l2-2 2 1 2-4z',
  plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4', download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  cloud: 'M7 18h10a4 4 0 00.5-8A6 6 0 006 9.5 4.3 4.3 0 007 18z', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  check: 'M5 12l5 5 9-10', pin: 'M12 17v5M8 3h8l-1 6 3 3H6l3-3z', play: 'M7 5l12 7-12 7z', sheet: 'M5 3h10l4 4v14H5zM8 11h8M8 15h8M12 11v8',
}
export function Icon({ n, s = 16 }: { n: string; s?: number }) {
  return <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={P[n]} /></svg>
}

export function Btn({ children, variant = '', ...p }: HTMLMotionProps<'button'> & { variant?: string }) {
  return <motion.button whileTap={{ scale: .96 }} transition={spring} className={`btn ${variant}`} {...p}>{children}</motion.button>
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void }) {
  const id = useId()
  return <div className="seg">{options.map(o => (
    <button key={o.v} className={o.v === value ? 'on' : ''} onClick={() => onChange(o.v)}>
      {o.v === value && <motion.div layoutId={id} className="pill" transition={spring} />}<span>{comIcones(o.l)}</span>
    </button>))}</div>
}

export function Modal({ open, onClose, title, children, footer, lado }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; /** PC: abre como painel lateral à direita */ lado?: boolean }) {
  useEffect(() => { if (!open) return; const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [open, onClose])
  // portal: a página tem transform/filtro na animação, e isso prenderia a janela dentro dela (no celular aparecia lá embaixo)
  return createPortal(<AnimatePresence>{open && (
    <motion.div className={`overlay ${lado ? 'lado' : ''}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
      <motion.div className="modal" role="dialog" aria-modal="true" aria-label={semEmoji(title)} initial={lado ? { opacity: 0, x: 60 } : { opacity: 0, y: 16, scale: .97 }} animate={lado ? { opacity: 1, x: 0 } : { opacity: 1, y: 0, scale: 1 }} exit={lado ? { opacity: 0, x: 40 } : { opacity: 0, y: 8, scale: .98 }} transition={spring} onMouseDown={e => e.stopPropagation()}>
        <div className="modal-h"><span>{comIcones(title)}</span><button className="btn ghost icon" aria-label="Fechar" onClick={onClose}><Icon n="x" /></button></div>
        <div className="modal-b">{children}</div>
        {footer && <div className="modal-f">{footer}</div>}
      </motion.div>
    </motion.div>)}</AnimatePresence>, document.body)
}

export const Card = ({ title, sub, children, delay = 0, className = '', style }: { title?: ReactNode; sub?: ReactNode; children: ReactNode; delay?: number; className?: string; style?: React.CSSProperties }) =>
  <motion.div className={`card ${className}`} style={style} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay }}>
    {title && <div className="card-h">{typeof title === 'string' ? <span>{comIcones(title)}</span> : title}{sub && <small>{comIcones(sub)}</small>}</div>}
    <div className="card-b">{children}</div>
  </motion.div>

export const Page = ({ children }: { children: ReactNode }) => useIsMobile()
  // celular: sem deslizar nem borrar (a troca de tela já faz a entrada; as duas juntas balançavam a página)
  ? <div className="page">{children}</div>
  : <motion.div className="page" initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -6, filter: 'blur(4px)' }} transition={{ duration: .28, ease: [.2, .8, .2, 1] }}>{children}</motion.div>

/** Explicação que só aparece para quem quer ler. */
export const Ajuda = ({ t = 'Como funciona', children }: { t?: string; children: ReactNode }) => <details className="ajuda"><summary>{t}</summary><div>{children}</div></details>

/** Estado vazio: ícone em círculo, frase curta e (opcional) uma ação. */
export function Empty({ icon, text, action, onAction }: { icon: string; text: string; action?: string; onAction?: () => void }) {
  return <motion.div className="empty" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .3 }}>
    <motion.span className="circ" initial={{ scale: .6, y: 6 }} animate={{ scale: 1, y: 0 }} transition={spring}><Icon n={icon} s={22} /></motion.span>
    <span>{text}</span>
    {action && <motion.button whileTap={{ scale: .95 }} className="btn sm soft" onClick={onAction}><Icon n="plus" s={14} /> {action}</motion.button>}
  </motion.div>
}

/** Bolinha de concluir com animação de "pop". */
const BURST = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return { x: Math.cos(a) * 22, y: Math.sin(a) * 22, c: ['var(--accent)', 'var(--ok)', 'var(--warn)', 'var(--info)', 'var(--c2)'][i % 5] } })
export function DoneToggle({ done, onToggle, nome, color = 'var(--accent)' }: { done: boolean; onToggle: () => void; nome: string; color?: string }) {
  const [pop, setPop] = useState(0)
  return <motion.button className={`done-t ${done ? 'on' : ''}`} aria-label={`${done ? 'Desmarcar' : 'Marcar'} ${nome}`} onClick={e => { e.stopPropagation(); if (!done) { setPop(p => p + 1); navigator.vibrate?.(18); playConcluir() } onToggle() }}
    whileTap={{ scale: .8 }} animate={done ? { scale: [1, 1.25, 1] } : { scale: 1 }} transition={{ duration: .3 }} style={{ borderColor: color, background: done ? color : 'transparent', position: 'relative', overflow: 'visible' }}>
    <AnimatePresence>{done && <motion.svg key="c" width="12" height="12" viewBox="0 0 24 24" initial={{ pathLength: 0, opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.path d="M5 12l5 5 9-10" fill="none" stroke="var(--accent-ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: .25 }} />
    </motion.svg>}</AnimatePresence>
    {pop > 0 && <span key={pop} className="burst" aria-hidden>{BURST.map((b, i) => <motion.i key={i} style={{ background: b.c }} initial={{ x: 0, y: 0, scale: 1, opacity: 1 }} animate={{ x: b.x, y: b.y, scale: 0, opacity: 0 }} transition={{ duration: .55, ease: 'easeOut' }} />)}</span>}
  </motion.button>
}

/** Número que "conta" até o valor ao aparecer. */
export function CountUp({ value, fmt = String, dur = .9 }: { value: number; fmt?: (v: number) => string; dur?: number }) {
  const [v, setV] = useState(0), de = useRef(0)
  useEffect(() => {
    const c = animate(de.current, value, { duration: dur, ease: [.2, .8, .2, 1], onUpdate: x => { de.current = x; setV(x) } })
    return () => c.stop()
  }, [value, dur])
  return <>{fmt(Math.round(v))}</>
}

/** true em telas de celular (< 900px). */
export function useIsMobile() {
  const q = '(max-width: 899px)'
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => { const mq = window.matchMedia(q); const h = () => setM(mq.matches); mq.addEventListener('change', h); return () => mq.removeEventListener('change', h) }, [])
  return m
}

/** "1 compromisso" / "2 compromissos". */
export const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
