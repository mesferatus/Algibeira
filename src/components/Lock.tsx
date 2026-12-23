import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { hashPin } from '../lib/pin'
import { GibiFace } from './Gibi'
import { avisar } from './Dialogo'

/** Cadeado: pede o PIN ao abrir. Nada dos dados aparece atrás dele. */
export function Lock({ hash, onOpen }: { hash: string; onOpen: () => void }) {
  const [pin, setPin] = useState(''), [erro, setErro] = useState(false), el = useRef<HTMLDivElement>(null)
  useEffect(() => { el.current?.focus() }, [])
  const tecla = async (k: string) => {
    if (k === '⌫') { setPin(p => p.slice(0, -1)); return }
    const p = (pin + k).slice(0, 8); setPin(p); setErro(false)
    if (p.length >= 4 && await hashPin(p) === hash) onOpen()
    else if (p.length === 8) { setErro(true); setPin('') }
  }
  return <motion.div ref={el} className="lock" exit={{ opacity: 0 }} tabIndex={-1} onKeyDown={e => { if (/^\d$/.test(e.key)) void tecla(e.key); if (e.key === 'Backspace') void tecla('⌫') }}>
    <motion.div animate={erro ? { x: [0, -10, 10, -6, 6, 0] } : {}}><GibiFace size={76} humor={erro ? 'uau' : 'feliz'} /></motion.div>
    <b role="status">{erro ? 'PIN errado, tente de novo' : 'Digite seu PIN'}</b>
    <div className="lock-dots">{Array.from({ length: Math.max(4, pin.length) }, (_, i) => <i key={i} className={i < pin.length ? 'on' : ''} />)}</div>
    <div className="lock-pad">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) => k ? <motion.button key={i} aria-label={k === '⌫' ? 'Apagar número' : k} whileTap={{ scale: .88 }} onClick={() => void tecla(k)}>{k}</motion.button> : <span key={i} />)}</div>
    <button className="btn ghost sm" onClick={() => void avisar('O PIN só existe neste aparelho e não dá para recuperar.\n\nSe esqueceu mesmo: apague os dados do Algibeira nas configurações do navegador e restaure o seu último backup.')}>Esqueci o PIN</button>
  </motion.div>
}
