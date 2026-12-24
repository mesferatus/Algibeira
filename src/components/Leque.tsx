import { comIcones } from '../lib/comIcones'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useEditores } from './editores'

/** Celular: o "+" da barra abre um leque com o que dá para criar. */
export function Leque({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  const { abrir } = useEditores()
  const ops: [string, string, () => void][] = [
    ['💸', 'Gasto', () => abrir({ k: 'lancar', tipo: 'gasto' })], ['💰', 'Entrada', () => abrir({ k: 'lancar', tipo: 'entrada' })],
    ['🛒', 'Item', () => abrir({ k: 'item', lista: 'mercado' })], ['📅', 'Conta', () => abrir({ k: 'compromisso' })],
    ['📷', 'Câmera', () => abrir({ k: 'camera' })], ['🔁', 'Transferir', () => abrir({ k: 'lancar', tipo: 'transferencia' })], ['✉️', 'Envelope', () => abrir({ k: 'envelope' })], ['📈', 'Investir', () => abrir({ k: 'invest' })],
  ]
  return createPortal(<AnimatePresence>{aberto && <motion.div className="leque-bg" onClick={fechar} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <div className="leque" role="menu" aria-label="Criar">{ops.map(([ic, l, f], i) => <motion.button key={l} role="menuitem" className="leque-b" initial={{ opacity: 0, y: 30, scale: .6 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 30, scale: .6 }} transition={{ type: 'spring', stiffness: 520, damping: 26, delay: i * .035 }}
      onClick={e => { e.stopPropagation(); fechar(); f() }}><span>{comIcones(ic)}</span>{l}</motion.button>)}</div></motion.div>}</AnimatePresence>, document.body)
}
