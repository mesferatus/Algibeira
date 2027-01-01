import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { createPortal } from 'react-dom'
import { useBrl, useStore } from '../lib/store'
import { linhasDoRecibo } from '../lib/recibo'
import { entregarArquivo, nativo } from '../lib/nativo'
import { play } from '../lib/sound'
import { today } from '../lib/date'
import { GibiFace } from './Gibi'
import { Btn, Icon } from './ui'

/** A impressorinha: imprime o resumo do dia linha por linha, com o Gibi em cima. */
export function Recibo({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  return createPortal(<AnimatePresence>{aberto && <Impressora fechar={fechar} />}</AnimatePresence>, document.body)
}
function Impressora({ fechar }: { fechar: () => void }) {
  const { data, toast } = useStore(), brl = useBrl(), linhas = useMemo(() => linhasDoRecibo(data, brl), [data, brl])
  const [n, setN] = useState(0), [ligada, setLigada] = useState(false), papel = useRef<HTMLDivElement>(null), pronto = n > 0 && n >= linhas.length, rodando = ligada && !pronto
  useEffect(() => { const h = (e: KeyboardEvent) => e.key === 'Escape' && fechar(); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [fechar])
  useEffect(() => {
    if (!rodando) return
    const k = linhas[n]?.k, t = setTimeout(() => { setN(n + 1); play(n + 1 >= linhas.length ? 'ding' : 'tick'); if (n % 3 === 0) navigator.vibrate?.(4) }, k === 'sep' ? 70 : k === 'sub' ? 90 : 130)
    return () => clearTimeout(t)
  }, [rodando, n, linhas])
  useEffect(() => { const o = papel.current; if (o && rodando) o.scrollTo({ top: o.scrollHeight, behavior: 'smooth' }) }, [n, rodando])
  const texto = () => linhas.map(l => l.k === 'sep' ? '- - - - - - - - - - - - - - - -' : l.t).join('\n')
  const termica = (mm: number) => {
    const st = document.createElement('style'); st.textContent = `@page { size: ${mm}mm auto; margin: 0 } #recibo { width: ${mm - 6}mm !important; padding: 0 3mm !important; font-size: ${mm === 58 ? 10 : 11.5}px !important; color: #000 !important }`
    document.head.appendChild(st); setTimeout(() => { window.print(); setTimeout(() => st.remove(), 500) }, 50)
  }
  return <motion.div className="overlay rc-over" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={fechar}>
    <motion.div className="rc" role="dialog" aria-modal="true" aria-label="Recibo do dia" onMouseDown={e => e.stopPropagation()} initial={{ y: 40, scale: .96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 30, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }}>
      <button className="btn ghost icon rc-x" onClick={fechar} aria-label="Fechar"><Icon n="x" /></button>
      <div className="rc-printer">
        <div className="rc-gibi"><motion.div animate={rodando ? { y: [0, -4, 0], rotate: [0, -4, 4, 0] } : { y: [0, -2, 0] }} transition={{ repeat: Infinity, duration: rodando ? .5 : 2.4 }}><GibiFace size={58} mood={n ? 'happy' : 'idle'} level={data.settings.gibiXp} /></motion.div></div>
        <div className="rc-body"><span className={`rc-led ${rodando ? 'on' : ''}`} /><span className="rc-label">{rodando ? '₊ ⊹ imprimindo ⊹ ₊' : pronto ? '✿ prontinho ✿' : '₊✩ me imprima ✩₊'}</span>
          <motion.button className="rc-btn" autoFocus whileTap={{ scale: .9, y: 2 }} disabled={rodando} onClick={() => { setN(0); setLigada(true) }}>{pronto ? 'De novo' : 'Imprimir'}</motion.button></div>
        <div className="rc-slot" />
      </div>
      <div className="rc-paper-wrap" ref={papel} tabIndex={0} role="region" aria-label="Papel do recibo"><motion.div className="rc-paper" id="recibo" layout>
        {linhas.slice(0, n).map((l, i) => <motion.div key={i} className={`rc-${l.k}`} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .18 }}>{l.k === 'sep' ? '- - - - - - - - - - - - - - - -' : l.t}</motion.div>)}
        {pronto && <div className="rc-tear" />}</motion.div></div>
      {pronto && <motion.div className="row" style={{ justifyContent: 'center', gap: 8, marginTop: 12 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {nativo ? <Btn variant="sm" onClick={() => void entregarArquivo(`recibo-${today()}.txt`, texto()).catch(() => toast('Não consegui compartilhar'))}><Icon n="download" s={14} /> Compartilhar</Btn>
          : <><Btn variant="sm" onClick={() => window.print()}><Icon n="download" s={14} /> Imprimir de verdade</Btn>
            <select className="input sm" aria-label="Imprimir em impressora térmica" value="" style={{ width: 'auto', height: 32 }} onChange={e => { const mm = Number(e.target.value); if (mm) termica(mm) }}><option value="">🧾 Térmica…</option><option value="58">Rolo de 58 mm</option><option value="80">Rolo de 80 mm</option></select></>}
      </motion.div>}
    </motion.div></motion.div>
}
