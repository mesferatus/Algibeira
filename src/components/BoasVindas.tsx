import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from '../lib/store'
import { lerBackup, vazio } from '../lib/padrao'
import { THEMES } from '../lib/temas'
import { NOVIDADES } from '../lib/novidades'
import { Logo } from './Logo'
import { GibiFace } from './Gibi'
import { Btn, Icon, spring } from './ui'
import { CampoValor } from './campos'

/** Primeira abertura: nome → tema → começar do zero, com exemplos ou de um backup. */
export function BoasVindas() {
  const { data, setSettings, trocarTudo, toast } = useStore()
  const [passo, setPasso] = useState(0), [nome, setNome] = useState(data.settings.userName), [modo, setModo] = useState<'zero' | 'exemplos'>('zero'), [saldo, setSaldo] = useState(0)
  const arq = useRef<HTMLInputElement>(null)
  const fim = () => {
    const st = { userName: nome.trim(), theme: data.settings.theme, onboarded: true, novidadesVista: NOVIDADES[0].id }
    if (modo === 'exemplos') setSettings(st); else { const v = vazio(saldo); trocarTudo({ ...v, settings: { ...v.settings, ...st, exemplosVistos: true } }) }
  }
  const abrirArquivo = async (f?: File) => {
    if (!f) return
    try { const d = lerBackup(await f.text()); trocarTudo({ ...d, settings: { ...d.settings, userName: d.settings.userName || nome.trim(), onboarded: true, exemplosVistos: true, pinHash: undefined, novidadesVista: NOVIDADES[0].id } }); toast('Seus dados chegaram ✓') } catch (e) { toast((e as Error).message) }
  }
  const passos = [
    <div key="0" className="ob-step"><motion.div initial={{ scale: .6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={spring}><GibiFace size={104} mood="happy" /></motion.div>
      <h2>Oi! Eu sou o Gibi</h2><p className="muted">Cuido das suas moedas: quanto tem, quanto saiu e o que falta comprar. Tudo fica guardado só neste aparelho.</p>
      <input className="input" autoFocus aria-label="Seu nome" placeholder="Como posso te chamar?" value={nome} onChange={e => setNome(e.target.value)} onKeyDown={e => e.key === 'Enter' && setPasso(1)} style={{ textAlign: 'center', fontSize: 17, height: 50 }} /></div>,
    <div key="1" className="ob-step"><Logo size={56} animate={false} /><h2>Escolha seu tema</h2><p className="muted">São os mesmos do Kairotec. Dá para trocar depois em Ajustes.</p>
      <div className="ob-themes">{THEMES.map(t => <button key={t.id} aria-pressed={data.settings.theme === t.id} className={`ob-t ${data.settings.theme === t.id ? 'on' : ''}`} onClick={() => setSettings({ theme: t.id })}><span className="ob-sw" style={{ background: `linear-gradient(135deg, ${t.c[0]} 45%, ${t.c[1]} 45% 75%, ${t.c[2]} 75%)` }} />{t.name}</button>)}</div></div>,
    <div key="2" className="ob-step"><h2>Como quer começar?</h2>
      <div className="ob-choice"><button aria-pressed={modo === 'zero'} className={modo === 'zero' ? 'on' : ''} onClick={() => setModo('zero')}><b>✨ Do zero</b><span>Só com o que você criar</span></button>
        <button aria-pressed={modo === 'exemplos'} className={modo === 'exemplos' ? 'on' : ''} onClick={() => setModo('exemplos')}><b>👀 Com exemplos</b><span>Números inventados para explorar</span></button></div>
      {modo === 'zero' && <div className="field" style={{ width: '100%' }}><span className="qa-sec">Quanto tem na sua conta hoje? (pode deixar para depois)</span><CampoValor grande rotulo="Saldo de hoje" valor={saldo} onChange={setSaldo} /></div>}
      <button className="btn sm ghost" onClick={() => arq.current?.click()}>📂 Já tenho um arquivo de dados</button>
      <input ref={arq} type="file" accept=".json,application/json" hidden aria-label="Arquivo de dados" onChange={e => void abrirArquivo(e.target.files?.[0])} /></div>,
  ]
  return <motion.div className="overlay ob" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <motion.div className="modal ob-card" role="dialog" aria-modal="true" aria-label="Boas-vindas" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={spring}>
      <div className="ob-dots">{passos.map((_, i) => <motion.i key={i} animate={{ width: i === passo ? 22 : 7, opacity: i <= passo ? 1 : .35 }} />)}</div>
      <AnimatePresence mode="wait"><motion.div key={passo} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: .22 }}>{passos[passo]}</motion.div></AnimatePresence>
      <div className="modal-f" style={{ justifyContent: 'space-between' }}>
        {passo > 0 ? <Btn variant="ghost" onClick={() => setPasso(passo - 1)}><Icon n="left" s={15} /> Voltar</Btn> : <span />}
        {passo < 2 ? <Btn variant="primary" onClick={() => setPasso(passo + 1)}>Continuar <Icon n="right" s={15} /></Btn> : <Btn variant="primary" onClick={fim}>Começar ✨</Btn>}
      </div></motion.div></motion.div>
}
