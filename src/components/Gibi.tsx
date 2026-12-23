import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion'
import { createPortal } from 'react-dom'
import { play } from '../lib/sound'

/*
 * Gibi — mascote do Algibeira: uma bolsinha de moedas de fecho dourado (uma "algibeira").
 * A boca do fecho abre para guardar moedas quando entra dinheiro e solta uma quando sai.
 * As cores vêm do tema (--gibi-body, --gibi-ink, --gibi-cheek, --gibi-star), então combina com todos.
 */
export type Humor = 'normal' | 'feliz' | 'dormindo' | 'uau' | 'preocupado' | 'amor'
export type Gesto = 'guardar' | 'gastar' | 'festa' | 'pulo' | 'balanco' | 'espiar'
/** Pede um gesto de qualquer lugar do app: gibiFaz('guardar') */
export const gibiFaz = (g: Gesto) => window.dispatchEvent(new CustomEvent('algibeira:gibi', { detail: g }))

const CORPO = 'M14 25 C7 34 4 45 9 52 Q13 58 23 58 H41 Q51 58 55 52 C60 45 57 34 50 25 Z'
const reduz = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function GibiFace({ size = 48, humor = 'normal', olhar = { x: 0, y: 0 }, gesto }: { size?: number; humor?: Humor; olhar?: { x: number; y: number }; gesto?: Gesto }) {
  const [pisca, setPisca] = useState(false)
  useEffect(() => {
    if (humor !== 'normal') return
    let t: ReturnType<typeof setTimeout>
    const loop = () => { t = setTimeout(() => { setPisca(true); setTimeout(() => setPisca(false), 140); loop() }, 2400 + Math.random() * 2600) }
    loop(); return () => clearTimeout(t)
  }, [humor])
  const ink = 'var(--gibi-ink)', ouro = 'var(--gibi-star)', ex = olhar.x * 2, ey = olhar.y * 1.6
  const aberta = gesto === 'guardar' || gesto === 'gastar'
  const olho = (cx: number) => humor === 'feliz' ? <path d={`M${cx - 4} 41 q4 -5.5 8 0`} stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    : humor === 'dormindo' ? <path d={`M${cx - 4} 40 q4 3.6 8 0`} stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      : humor === 'amor' ? <path transform={`translate(${cx} 40) scale(.55)`} d="M0 5C-9-2-6-9 0-5 6-9 9-2 0 5z" fill="#ff5d8f" />
        : <g>
          <motion.ellipse cx={cx + ex} cy={40 + ey} rx={humor === 'uau' ? 4 : 3.4} initial={{ ry: 4.2 }} animate={{ ry: pisca ? .4 : 4.2 }} transition={{ duration: .07 }} fill={ink} />
          {!pisca && <circle cx={cx + ex + 1.2} cy={38.4 + ey} r="1.1" fill="#fff" />}
          {humor === 'preocupado' && <path d={cx < 32 ? `M${cx - 4.5} 34.5 l8 -2.4` : `M${cx + 4.5} 34.5 l-8 -2.4`} stroke={ink} strokeWidth="2" strokeLinecap="round" />}
        </g>
  return <svg width={size} height={size} viewBox="0 0 64 64" className="gibi-face" overflow="visible" aria-hidden>
    {/* pezinhos */}
    <ellipse cx="22" cy="59" rx="6" ry="3.2" fill="var(--gibi-body)" /><ellipse cx="42" cy="59" rx="6" ry="3.2" fill="var(--gibi-body)" />
    <ellipse cx="22" cy="59" rx="6" ry="3.2" fill={ink} opacity=".18" /><ellipse cx="42" cy="59" rx="6" ry="3.2" fill={ink} opacity=".18" />
    {/* boca da bolsa por dentro (aparece quando abre) */}
    {aberta && <ellipse cx="32" cy="24" rx="17" ry="5.5" fill={ink} />}
    {/* moeda entrando ou saindo */}
    {aberta && <motion.g initial={gesto === 'guardar' ? { y: -26, opacity: 0 } : { y: 6, opacity: 1 }} animate={gesto === 'guardar' ? { y: [-26, -14, 8], opacity: [0, 1, 1] } : { y: [6, -20, -26], opacity: [1, 1, 0], x: [0, 5, 12] }} transition={{ duration: .75, ease: 'easeIn' }}>
      <circle cx="32" cy="17" r="7" fill={ouro} stroke={ink} strokeOpacity=".35" strokeWidth="1.4" /><path d="M32 13.5v7M29.8 15.4h3.4M30.8 18.6h3.4" stroke={ink} strokeOpacity=".55" strokeWidth="1.4" strokeLinecap="round" /></motion.g>}
    <path d={CORPO} fill="var(--gibi-body)" />
    <path d="M15.5 33 Q11 41 12 47" stroke="#fff" strokeOpacity=".38" strokeWidth="3" fill="none" strokeLinecap="round" />
    {/* costura */}
    <path d="M13 50.5 Q17 54.5 24 54.5 H40 Q47 54.5 51 50.5" stroke={ink} strokeOpacity=".3" strokeWidth="1.5" strokeDasharray="3 2.6" fill="none" strokeLinecap="round" />
    {/* fecho dourado: arco e as duas bolinhas que se cruzam */}
    <path d="M13 26.5 Q32 21.5 51 26.5" stroke={ink} strokeOpacity=".25" strokeWidth="5" fill="none" strokeLinecap="round" transform="translate(0 1.6)" />
    <motion.g animate={{ y: aberta ? -5 : 0, rotate: aberta ? -5 : 0 }} transition={{ type: 'spring', stiffness: 420, damping: 18 }} style={{ transformOrigin: '13px 26px' }}>
      <path d="M13 26 Q32 17 51 26" stroke={ouro} strokeWidth="4.6" fill="none" strokeLinecap="round" />
      <path d="M17 23.6 Q26 20.4 33 20.4" stroke="#fff" strokeOpacity=".55" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <path d="M31 21 L28 15 M33 21 L36 15" stroke={ouro} strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="27.4" cy="12.6" r="4" fill={ouro} /><circle cx="36.6" cy="12.6" r="4" fill={ouro} />
      <circle cx="26.2" cy="11.4" r="1.2" fill="#fff" opacity=".7" /><circle cx="35.4" cy="11.4" r="1.2" fill="#fff" opacity=".7" />
    </motion.g>
    {olho(24)}{olho(40)}
    <ellipse cx="17.5" cy="46" rx="3.8" ry="2.3" fill="var(--gibi-cheek)" opacity=".8" /><ellipse cx="46.5" cy="46" rx="3.8" ry="2.3" fill="var(--gibi-cheek)" opacity=".8" />
    {humor === 'uau' ? <ellipse cx="32" cy="48" rx="2.4" ry="3" fill={ink} />
      : humor === 'dormindo' ? <path d="M30 47.5h4" stroke={ink} strokeWidth="2" strokeLinecap="round" />
        : humor === 'preocupado' ? <path d="M28.5 49 q1.8 -2.6 3.5 -.8 t3.5 -.8" stroke={ink} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          : humor === 'feliz' || humor === 'amor' ? <path d="M28 45.5 h8 q-.6 5.4 -4 5.4 t-4 -5.4z" fill={ink} />
            : <path d="M28.6 46.4 q3.4 3.6 6.8 0" stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />}
    {humor === 'dormindo' && <motion.text x="52" y="20" fontSize="10" fontWeight="700" fill="var(--muted)" animate={{ y: [20, 13, 20], opacity: [.2, .8, .2] }} transition={{ repeat: Infinity, duration: 2.6 }}>z</motion.text>}
  </svg>
}

type Brilho = { id: number; x: number; y: number; dx: number; dy: number; k: '✦' | '💛' }
let seq = 0

/** Gibi na tela: olha para o dedo, pode ser arrastado (volta quicando), dorme quando ninguém mexe e reage ao dinheiro. */
export function GibiBuddy({ size = 46, humor = 'normal', onTap, label }: { size?: number; humor?: Humor; onTap?: () => void; label: string }) {
  const ref = useRef<HTMLButtonElement>(null), ctrl = useAnimationControls()
  const [olhar, setOlhar] = useState({ x: 0, y: 0 }), [gesto, setGesto] = useState<Gesto>(), [arrasta, setArrasta] = useState(false), [cochilo, setCochilo] = useState(false)
  const [brilhos, setBrilhos] = useState<Brilho[]>([])
  const ocupado = useRef(false), mexeu = useRef(Date.now()), arrastou = useRef(false)
  const visivel = () => !!ref.current?.getClientRects().length

  useEffect(() => {
    const h = (e: PointerEvent) => {
      mexeu.current = Date.now(); setCochilo(false)
      const r = ref.current?.getBoundingClientRect(); if (!r?.width) return
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.max(Math.hypot(dx, dy), 120)
      setOlhar({ x: dx / d, y: dy / d })
    }
    window.addEventListener('pointermove', h, { passive: true }); window.addEventListener('pointerdown', h, { passive: true })
    return () => { window.removeEventListener('pointermove', h); window.removeEventListener('pointerdown', h) }
  }, [])

  const solta = (k: Brilho['k'], n: number) => {
    const r = ref.current?.getBoundingClientRect(); if (!r?.width || reduz()) return
    const novos = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return { id: ++seq, k, x: r.left + r.width / 2, y: r.top + r.height / 2, dx: Math.cos(a) * 44, dy: k === '💛' ? -36 - i * 6 : Math.sin(a) * 44 } })
    setBrilhos(b => [...b, ...novos]); setTimeout(() => setBrilhos(b => b.filter(x => !novos.some(y => y.id === x.id))), 1100)
  }
  const faz = async (g: Gesto) => {
    if (ocupado.current || !visivel()) return
    ocupado.current = true; setCochilo(false); mexeu.current = Date.now(); setGesto(g)
    try {
      if (g === 'guardar') { setTimeout(() => play('coin'), 450); await ctrl.start({ scaleY: [1, 1.06, .9, 1.04, 1], transition: { duration: .95, times: [0, .4, .75, .88, 1] } }); solta('✦', 6) }
      else if (g === 'gastar') await ctrl.start({ scaleY: [1, .88, 1.08, 1], rotate: [0, -5, 4, 0], transition: { duration: .8 } })
      else if (g === 'festa') { solta('✦', 9); await ctrl.start({ y: [0, -18, 0, -10, 0], rotate: [0, -10, 10, -5, 0], transition: { duration: 1 } }) }
      else if (g === 'pulo') await ctrl.start({ y: [0, -12, 0, -4, 0], scaleY: [1, 1.08, .9, 1.03, 1], transition: { duration: .7 } })
      else if (g === 'balanco') await ctrl.start({ rotate: [0, -9, 8, -5, 3, 0], transition: { duration: 1.1 } })
      else await ctrl.start({ y: [0, 4, 4, 0], scaleY: [1, .92, .92, 1], transition: { duration: 1.4 } })
    } finally { ocupado.current = false; setGesto(undefined) }
  }
  const fazRef = useRef(faz); fazRef.current = faz
  useEffect(() => {
    const h = (e: Event) => void fazRef.current((e as CustomEvent<Gesto>).detail)
    window.addEventListener('algibeira:gibi', h)
    // de vez em quando se mexe; depois de 2 min sem ninguém por perto, cochila
    const i = setInterval(() => { if (document.hidden || reduz()) return; if (Date.now() - mexeu.current > 120_000) setCochilo(true); else if (Math.random() < .5) void fazRef.current((['pulo', 'balanco', 'espiar'] as const)[Math.floor(Math.random() * 3)]) }, 14_000)
    return () => { window.removeEventListener('algibeira:gibi', h); clearInterval(i) }
  }, [])

  const rosto: Humor = arrasta || gesto === 'gastar' ? 'uau' : gesto === 'guardar' || gesto === 'festa' ? 'feliz' : cochilo ? 'dormindo' : humor
  return <>
    <motion.button ref={ref} className={`gibi-buddy ${arrasta ? 'drag' : ''}`} aria-label={label} drag dragSnapToOrigin dragElastic={.9} dragTransition={{ bounceStiffness: 260, bounceDamping: 13 }}
      onDragStart={() => { setArrasta(true); arrastou.current = true }} onDragEnd={() => { setArrasta(false); play('boing'); setTimeout(() => { arrastou.current = false }, 60) }}
      onClick={() => { if (arrastou.current) return; play('pop'); solta('💛', 3); onTap?.() }} whileTap={{ scale: .92 }}>
      <motion.span className="gibi-bob" animate={reduz() ? undefined : { y: [0, -2, 0] }} transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}>
        <motion.span style={{ display: 'grid', transformOrigin: '50% 95%' }} animate={ctrl}><GibiFace size={size} humor={rosto} olhar={olhar} gesto={gesto} /></motion.span>
      </motion.span>
    </motion.button>
    {createPortal(<div className="gibi-fx" aria-hidden><AnimatePresence>{brilhos.map(b => <motion.span key={b.id} className={`gibi-p ${b.k === '✦' ? 'star' : 'heart'}`} style={{ left: b.x, top: b.y }}
      initial={{ opacity: 1, scale: .3, x: '-50%', y: '-50%' }} animate={{ opacity: 0, scale: 1.1, x: `calc(-50% + ${b.dx}px)`, y: `calc(-50% + ${b.dy}px)` }} transition={{ duration: 1, ease: 'easeOut' }}>{b.k}</motion.span>)}</AnimatePresence></div>, document.body)}
  </>
}
