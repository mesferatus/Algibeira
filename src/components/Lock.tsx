import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { errouPin, esperaPin, hashPin, limpaErros } from '../lib/pin'
import { pedirDigital } from '../lib/aparelho'
import { nativo } from '../lib/nativo'
import { GibiFace } from './Gibi'
import { avisar } from './Dialogo'

/** Cadeado: pede o PIN ao abrir. Nada dos dados aparece atrás dele. */
export function Lock({ hash, digital, onOpen }: { hash: string; digital?: boolean; onOpen: () => void }) {
  const [pin, setPin] = useState(''), [erro, setErro] = useState(false), el = useRef<HTMLDivElement>(null)
  const [espera, setEspera] = useState(esperaPin)
  useEffect(() => { el.current?.focus() }, [])
  const abrirRef = useRef(onOpen); abrirRef.current = onOpen
  const usarDigital = async () => { if (await pedirDigital()) { limpaErros(); abrirRef.current() } }
  useEffect(() => { if (digital) void usarDigital() }, [digital]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!espera) return; const t = setInterval(() => setEspera(esperaPin()), 500); return () => clearInterval(t) }, [espera])
  const tecla = async (k: string) => {
    if (espera) return
    if (k === '⌫') { setPin(p => p.slice(0, -1)); return }
    const p = (pin + k).slice(0, 8); setPin(p); setErro(false)
    if (p.length >= 4 && await hashPin(p) === hash) { limpaErros(); onOpen() }
    else if (p.length === 8) { setErro(true); setPin(''); errouPin(); setEspera(esperaPin()) }
  }
  return <motion.div ref={el} className="lock" exit={{ opacity: 0 }} tabIndex={-1} onKeyDown={e => { if (/^\d$/.test(e.key)) void tecla(e.key); if (e.key === 'Backspace') void tecla('⌫') }}>
    <motion.div animate={erro ? { x: [0, -10, 10, -6, 6, 0] } : {}}><GibiFace size={76} mood={erro ? 'wow' : 'happy'} /></motion.div>
    <b role="status">{espera ? `Muitas tentativas. Espere ${espera >= 60 ? `${Math.ceil(espera / 60)} min` : `${espera} s`}` : erro ? 'PIN errado, tente de novo' : 'Digite seu PIN'}</b>
    <div className="lock-dots">{Array.from({ length: Math.max(4, pin.length) }, (_, i) => <i key={i} className={i < pin.length ? 'on' : ''} />)}</div>
    <div className="lock-pad">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) => k ? <motion.button key={i} aria-label={k === '⌫' ? 'Apagar número' : k} whileTap={{ scale: .88 }} onClick={() => void tecla(k)}>{k}</motion.button> : <span key={i} />)}</div>
    {digital && <button className="btn soft" onClick={() => void usarDigital()}>Usar a digital</button>}
    <button className="btn ghost sm" onClick={() => void avisar('O PIN só existe neste aparelho e não dá para recuperar.\n\nSe esqueceu mesmo: ' + (nativo ? 'segure o ícone do app, toque em Informações, Armazenamento e Limpar dados. Isso apaga tudo que está no app. Depois restaure' : 'apague os dados do Algibeira nas configurações do navegador e restaure') + ' o seu último backup.')}>Esqueci o PIN</button>
  </motion.div>
}
