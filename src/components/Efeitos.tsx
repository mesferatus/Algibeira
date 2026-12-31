import { useEffect } from 'react'
import { motion } from 'framer-motion'

/* Efeitos visuais da tela: confete das comemorações e fundos animados. Saiu do App.tsx. */
const CONF = Array.from({ length: 46 }, (_, i) => ({ x: Math.random() * 100, d: Math.random() * .5, r: Math.random() * 540 - 270, s: 6 + Math.random() * 7, c: ['var(--accent)', 'var(--ok)', 'var(--warn)', 'var(--info)', 'var(--c2)', 'var(--gibi-cheek)'][i % 6], round: i % 3 === 0 }))
export function Confetti({ done, icon }: { done: () => void; icon?: string }) {
  useEffect(() => { const t = setTimeout(done, 2600); return () => clearTimeout(t) }, [done])
  // cada conquista comemora do seu jeito: chuva do ícone dela + confete
  return <motion.div className="confetti" aria-hidden initial={{ opacity: 1 }} exit={{ opacity: 0 }}>
    {icon && CONF.slice(0, 18).map((c, i) => <motion.b key={'e' + i} style={{ position: 'absolute', left: `${(c.x + 7) % 100}%`, fontSize: 18 + c.s * 1.6 }}
      initial={{ y: -40, rotate: 0, scale: .6 }} animate={{ y: '105vh', rotate: c.r / 3, scale: [.6, 1.2, 1] }} transition={{ duration: 2.4 + c.d, delay: c.d + .1, ease: 'easeIn' }}>{icon}</motion.b>)}
    {CONF.map((c, i) => <motion.i key={i} style={{ left: `${c.x}%`, width: c.s, height: c.round ? c.s : c.s * .45, background: c.c, borderRadius: c.round ? '50%' : 2 }}
      initial={{ y: -30, rotate: 0, opacity: 1 }} animate={{ y: '105vh', rotate: c.r, x: [0, 20, -14, 8], opacity: [1, 1, .8, 0] }} transition={{ duration: 2.2 + c.d, delay: c.d, ease: 'easeIn' }} />)}
  </motion.div>
}

/** Fundo animado: partículas leves atrás de tudo (some com "reduzir movimento"). */
const PART = Array.from({ length: 22 }, (_, i) => ({ x: (i * 37) % 100, d: 9 + (i * 7) % 11, a: -((i * 13) % 17), s: .6 + ((i * 5) % 7) / 10 }))
export function FundoAnimado({ tipo }: { tipo: string }) {
  const ch = tipo === 'neve' ? '❄' : tipo === 'estrelas' ? '✦' : tipo === 'folhas' ? '🍃' : tipo === 'chuva' ? '❘' : tipo === 'vagalumes' ? '•' : tipo === 'confete' ? '▪' : tipo === 'borboletas' ? '🦋' : tipo === 'brasas' ? '•' : tipo === 'luas' ? '☾' : '○'
  return <div className={`fundo-anim fa-${tipo}`} aria-hidden>{PART.map((p, i) => <span key={i} style={{ left: `${p.x}%`, animationDuration: `${p.d}s`, animationDelay: `${p.a}s`, fontSize: `${p.s}rem` }}>{tipo === 'luas' && i % 3 ? '✦' : ch}</span>)}</div>
}

/** Fundo animado que combina com o tema (opção em Ajustes). */
// eslint-disable-next-line react-refresh/only-export-components
export function fundoDoTema(t: string): string | undefined {
  if (/taro|cristais|eclipse|oraculo|zodiaco|fantasma/.test(t)) return 'luas'
  if (/fenix|dragao/.test(t)) return 'brasas'
  if (/bosque|mariposa/.test(t)) return 'borboletas'
  if (t === 'kitsune') return 'folhas'
  if (t === 'alquimia') return 'bolhas'
  if (/espaco|galaxia|meianoite|noite|magia|aurora|show|neon|formatura|arcade|heroina|misterio|unicornio/.test(t)) return 'estrelas'
  if (/praia|oceano|ceu|nuvem|sereia|lagoa|pirata/.test(t)) return 'bolhas'
  if (/jardim|floresta|primavera|matcha|oliva|menta|limao|abobora|fada|jurassico|bambu|colmeia/.test(t)) return 'folhas'
  if (t === 'chuva') return 'chuva'
  if (/algodao|creme|papel|contraste/.test(t)) return undefined
  return new Date().getMonth() === 11 ? 'neve' : undefined
}
