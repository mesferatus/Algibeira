import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from '../lib/store'
import { play } from '../lib/sound'
import { GibiFace } from './Gibi'
import { Btn, Modal, Seg } from './ui'

const TEMPO = 45
type Coisa = { id: number; x: number; ruim: boolean; dur: number }
/** Pegar as moedas que caem e fugir das contas. O jogo não dá pontos do Gibi: é só diversão. */
export function Jogo({ aberto, fechar }: { aberto: boolean; fechar: () => void }) {
  const { data, setSettings } = useStore(), [fase, setFase] = useState<'pronto' | 'jogando' | 'fim'>('pronto'), [pts, setPts] = useState(0), [resta, setResta] = useState(TEMPO), [xs, setXs] = useState<Coisa[]>([]), [calmo, setCalmo] = useState(!!data.settings.menosAnimacao), seq = useRef(0), recorde = data.settings.jogoRecorde ?? 0, [antes, setAntes] = useState(recorde)
  const comecar = () => { setPts(0); setResta(TEMPO); setXs([]); setAntes(recorde); setFase('jogando') }
  useEffect(() => {
    if (fase !== 'jogando') return
    const nova = () => setXs(a => [...a.slice(-12), { id: ++seq.current, x: 4 + Math.random() * 80, ruim: Math.random() < .24, dur: (calmo ? 5.5 : 3.4) + Math.random() * 1.4 }]); nova()
    const t = setInterval(() => setResta(r => r - 1), 1000), m = setInterval(nova, calmo ? 900 : 560); return () => { clearInterval(t); clearInterval(m) }
  }, [fase, calmo])
  useEffect(() => { if (fase === 'jogando' && resta <= 0) { setFase('fim'); setXs([]); play('chime'); if (pts > recorde) setSettings({ jogoRecorde: pts }) } }, [resta, fase, pts, recorde, setSettings])
  const pegar = (c: Coisa) => { setXs(a => a.filter(x => x.id !== c.id)); if (c.ruim) { setPts(p => Math.max(0, p - 3)); navigator.vibrate?.(40) } else { setPts(p => p + 1); play('coin') } }
  return <Modal open={aberto} onClose={fechar} title="🪙 Pega-moedas">
    {fase === 'jogando' ? <><div className="jogo-topo"><b>🪙 {pts}</b><span className="num">{resta}s</span></div>
      <div className="jogo-area noswipe" role="application" aria-label="Moedas caindo"><AnimatePresence>{xs.map(c => <motion.button key={c.id} type="button" className="jogo-moeda" aria-label={c.ruim ? 'Conta' : 'Moeda'} style={{ left: `${c.x}%` }} initial={{ y: -60 }} animate={{ y: 360 }} exit={{ scale: 0, transition: { duration: .12 } }} transition={{ duration: c.dur, ease: 'linear' }} onAnimationComplete={() => setXs(a => a.filter(x => x.id !== c.id))} onPointerDown={() => pegar(c)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pegar(c) } }}>{c.ruim ? '🧾' : '🪙'}</motion.button>)}</AnimatePresence></div></>
      : <div className="tocar"><GibiFace size={84} level={data.settings.gibiXp} mood={fase === 'fim' ? pts > antes ? 'wow' : 'happy' : 'idle'} />
        {fase === 'fim' ? <><b>{pts} {pts === 1 ? 'moeda' : 'moedas'}</b><p className="muted">{pts > antes ? 'Novo recorde! 🎉' : `Seu recorde é ${recorde}.`} Essas não valem no saldo, tá? 😄</p></> : <p className="muted">Toque nas moedas 🪙 e deixe as contas 🧾 passarem. Cada conta tira 3. São {TEMPO} segundos.{recorde ? ` Seu recorde é ${recorde}.` : ''}</p>}
        <Seg value={calmo ? 'c' : 'n'} onChange={v => setCalmo(v === 'c')} options={[{ v: 'c', l: 'Devagar' }, { v: 'n', l: 'Normal' }]} /><Btn variant="primary" onClick={comecar}>{fase === 'fim' ? 'Jogar de novo' : 'Começar'}</Btn></div>}
  </Modal>
}
