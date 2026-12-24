import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { createPortal } from 'react-dom'
import { useStore } from '../lib/store'
import { NOVIDADES } from '../lib/novidades'
import { play } from '../lib/sound'
import { GibiFace } from './Gibi'
import { Btn, Modal } from './ui'

const PASSOS = [
  { e: '👋', t: 'Oi! Eu sou o Gibi', x: 'Bem rapidinho, 6 dicas.' },
  { e: '💬', t: 'Anotar é só escrever', x: 'Toque em mim e diga “gastei 32 no mercado ontem”.' },
  { e: '🧾', t: 'Recibo do dia', x: 'A impressorinha no Início imprime o seu dia.' },
  { e: '📅', t: 'Tudo no calendário', x: 'O que vence, o que entra e o que saiu, dia a dia.' },
  { e: '🔔', t: 'Eu te lembro', x: 'Ligue os lembretes em Ajustes e aviso antes de vencer.' },
  { e: '🎨', t: 'Do seu jeito', x: 'São 67 temas, cartões que você organiza e roupinhas para mim.' },
]
/** Dicas rápidas na primeira vez. Dá para rever em Ajustes. */
export function Tour() {
  const { setSettings } = useStore(), [i, setI] = useState(0), p = PASSOS[i], fim = () => setSettings({ tourVisto: true })
  const prox = () => { play('tap'); if (i + 1 < PASSOS.length) setI(i + 1); else { play('chime'); fim() } }
  useEffect(() => { const h = (e: KeyboardEvent) => { if (e.key === 'Escape') fim(); if (e.key === 'ArrowRight') prox(); if (e.key === 'ArrowLeft') setI(x => Math.max(0, x - 1)) }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) })
  return createPortal(<motion.div className="tour2" role="dialog" aria-modal="true" aria-label="Dicas do Gibi" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={fim}>
    <motion.div className="tour2-card" onClick={e => e.stopPropagation()} initial={{ y: 40, scale: .9 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}>
      <AnimatePresence mode="wait"><motion.div key={i} className="tour2-body" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: .2 }}>
        <div className="tour2-art"><GibiFace size={64} mood={i ? 'happy' : 'wow'} /><motion.span className="tour2-e" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: .15, type: 'spring' }}>{p.e}</motion.span></div><b>{p.t}</b><p>{p.x}</p></motion.div></AnimatePresence>
      <span className="tour-dots">{PASSOS.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</span>
      <div className="row" style={{ gap: 8, width: '100%' }}><button className="btn ghost" style={{ flex: 1 }} onClick={fim}>Pular</button><button className="btn primary" style={{ flex: 2 }} autoFocus onClick={prox}>{i + 1 >= PASSOS.length ? 'Bora! 🎉' : 'Próximo'}</button></div>
    </motion.div></motion.div>, document.body)
}
/** Mostra uma vez o que mudou desde a última versão. */
export function Novidades({ aberta }: { aberta: boolean }) {
  const { setSettings } = useStore(), n = NOVIDADES[0], fechar = () => setSettings({ novidadesVista: n.id, tourVisto: true })
  return <Modal open={aberta} onClose={fechar} title="✨ O que há de novo" footer={<Btn variant="primary" onClick={fechar}>Legal!</Btn>}>
    <div className="nov-l"><div className="nov-g">{n.itens.map(([e, x]) => <div key={x} className="nov-c"><span className="nov-e" aria-hidden>{e}</span><span>{x}</span></div>)}</div></div></Modal>
}
