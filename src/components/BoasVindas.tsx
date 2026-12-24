import { comIcones } from '../lib/comIcones'
import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useStore } from '../lib/store'
import { lerBackup, uid, vazio } from '../lib/padrao'
import { NOVIDADES } from '../lib/novidades'
import { GibiFace } from './Gibi'
import { Btn, Icon, spring } from './ui'
import { Campo, CampoValor } from './campos'
import { diaNoMes, mesDe, somaMes } from '../lib/contas'
import { today } from '../lib/date'
import type { Compromisso } from '../lib/types'

const FIXAS: [string, string, string][] = [['Aluguel', '🏠', 'casa'], ['Luz', '💡', 'casa'], ['Água', '🚿', 'casa'], ['Internet', '📶', 'casa'], ['Celular', '📱', 'casa'], ['Streaming', '📺', 'assinaturas']]
const dia = (s: string) => { const n = s.replace(/\D/g, '').slice(0, 2); return Number(n) > 31 ? '31' : n }
/** Primeira abertura: nome → começar do zero, com exemplos ou de um backup. */
export function BoasVindas() {
  const { data, setSettings, trocarTudo, toast } = useStore()
  const [passo, setPasso] = useState(0), [nome, setNome] = useState(data.settings.userName), [modo, setModo] = useState<'zero' | 'exemplos'>('zero'), [saldo, setSaldo] = useState(0)
  const [sal, setSal] = useState(0), [diaSal, setDiaSal] = useState('5'), [fixas, setFixas] = useState<Record<string, { v: number; d: string }>>({}), [cartao, setCartao] = useState({ nome: '', fecha: '', vence: '' })
  const arq = useRef<HTMLInputElement>(null)
  const fim = () => {
    const st = { userName: nome.trim(), theme: data.settings.theme, onboarded: true, novidadesVista: NOVIDADES[0].id }
    if (modo === 'exemplos') setSettings(st); else { const v = vazio(saldo), hoje = today(), proximo = (d: string) => { const n = Math.min(31, Math.max(1, Number(d) || 1)), este = diaNoMes(mesDe(hoje), n); return este >= hoje ? este : diaNoMes(somaMes(mesDe(hoje), 1), n) }, conta = v.contas[0].id
      const nova = (nome: string, direcao: 'pagar' | 'receber', valor: number, d: string, categoriaId?: string): Compromisso => ({ id: uid(), nome, direcao, valor, inicio: proximo(d), repete: 'mensal', contaId: conta, categoriaId: v.categorias.some(c => c.id === categoriaId) ? categoriaId : undefined })
      if (sal) v.compromissos.push(nova('Salário', 'receber', sal, diaSal, 'salario'))
      for (const [n, x] of Object.entries(fixas)) if (x.v) v.compromissos.push(nova(n, 'pagar', x.v, x.d, FIXAS.find(f => f[0] === n)?.[2]))
      if (cartao.nome.trim()) v.contas.push({ id: uid(), nome: cartao.nome.trim(), tipo: 'cartao', icone: '💳', cor: '#c9a7ff', saldoInicial: 0, ...(Number(cartao.fecha) && Number(cartao.vence) ? { fecha: Number(cartao.fecha), vence: Number(cartao.vence), desde: hoje, pagaCom: conta } : {}) })
      trocarTudo({ ...v, settings: { ...v.settings, ...st, exemplosVistos: true } }) }
  }
  const abrirArquivo = async (f?: File) => {
    if (!f) return
    try { const d = lerBackup(await f.text()); trocarTudo({ ...d, settings: { ...d.settings, userName: d.settings.userName || nome.trim(), onboarded: true, exemplosVistos: true, pinHash: undefined, novidadesVista: NOVIDADES[0].id } }); toast('Seus dados chegaram ✓') } catch (e) { toast((e as Error).message) }
  }
  const passos = [
    <div key="0" className="ob-step"><motion.div initial={{ scale: .6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={spring}><GibiFace size={104} mood="happy" /></motion.div>
      <h2>Oi! Eu sou o Gibi</h2><p className="muted">Mostro quanto você tem, quanto gastou e o que falta comprar.</p>
      <input className="input" autoFocus aria-label="Seu nome" placeholder="Como posso te chamar?" value={nome} onChange={e => setNome(e.target.value)} onKeyDown={e => e.key === 'Enter' && setPasso(1)} style={{ textAlign: 'center', fontSize: 17, height: 50 }} /></div>,
    <div key="1" className="ob-step"><h2>Como quer começar?</h2>
      <div className="ob-choice"><button aria-pressed={modo === 'zero'} className={modo === 'zero' ? 'on' : ''} onClick={() => setModo('zero')}><b>{comIcones('✨ ')}Do zero</b><span>Só com o que você criar</span></button>
        <button aria-pressed={modo === 'exemplos'} className={modo === 'exemplos' ? 'on' : ''} onClick={() => setModo('exemplos')}><b>{comIcones('👀 ')}Com exemplos</b><span>Números inventados para explorar</span></button></div>
      {modo === 'zero' && <div className="field" style={{ width: '100%' }}><span className="qa-sec">Quanto tem na sua conta hoje? (pode deixar para depois)</span><CampoValor grande rotulo="Saldo de hoje" valor={saldo} onChange={setSaldo} /></div>}
      <button className="btn sm ghost" onClick={() => arq.current?.click()}>{comIcones('📂 ')}Já tenho um arquivo de dados</button>
      <input ref={arq} type="file" accept=".json,application/json" hidden aria-label="Arquivo de dados" onChange={e => void abrirArquivo(e.target.files?.[0])} /></div>,
    <div key="2" className="ob-step"><h2>Quando o dinheiro entra?</h2><p className="muted">Pode pular qualquer parte e preencher depois.</p>
      <div className="duas" style={{ width: '100%' }}><Campo rotulo="Salário">{id => <CampoValor id={id} valor={sal} onChange={setSal} />}</Campo><Campo rotulo="Cai no dia">{id => <input id={id} className="input" inputMode="numeric" value={diaSal} onChange={e => setDiaSal(dia(e.target.value))} />}</Campo></div>
      <h2 style={{ marginTop: 10 }}>E o cartão?</h2><Campo rotulo="Nome do cartão (se tiver)">{id => <input id={id} className="input" value={cartao.nome} onChange={e => setCartao({ ...cartao, nome: e.target.value })} />}</Campo>
      {cartao.nome && <div className="duas" style={{ width: '100%' }}><Campo rotulo="Fecha no dia">{id => <input id={id} className="input" inputMode="numeric" value={cartao.fecha} onChange={e => setCartao({ ...cartao, fecha: dia(e.target.value) })} />}</Campo><Campo rotulo="Vence no dia">{id => <input id={id} className="input" inputMode="numeric" value={cartao.vence} onChange={e => setCartao({ ...cartao, vence: dia(e.target.value) })} />}</Campo></div>}</div>,
    <div key="3" className="ob-step"><h2>Contas de todo mês</h2><p className="muted">Quanto é e em que dia vence.</p>
      {FIXAS.map(([n, ic]) => <div key={n} className="row" style={{ width: '100%' }}><span style={{ flex: 1, textAlign: 'left' }}>{ic} {n}</span><span style={{ width: 130 }}><CampoValor rotulo={`Valor de ${n}`} valor={fixas[n]?.v ?? 0} onChange={v => setFixas(o => ({ ...o, [n]: { d: o[n]?.d ?? '10', v } }))} /></span><input className="input" style={{ width: 64 }} inputMode="numeric" aria-label={`Dia de ${n}`} value={fixas[n]?.d ?? '10'} onChange={e => setFixas(o => ({ ...o, [n]: { v: o[n]?.v ?? 0, d: dia(e.target.value) } }))} /></div>)}</div>,
  ]
  const ultimo = modo === 'zero' ? 3 : 1
  return <motion.div className="overlay ob" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <motion.div className="modal ob-card" role="dialog" aria-modal="true" aria-label="Boas-vindas" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={spring}>
      <div className="ob-dots">{passos.slice(0, ultimo + 1).map((_, i) => <motion.i key={i} animate={{ width: i === passo ? 22 : 7, opacity: i <= passo ? 1 : .35 }} />)}</div>
      <AnimatePresence mode="wait"><motion.div key={passo} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: .22 }}>{passos[passo]}</motion.div></AnimatePresence>
      <div className="modal-f" style={{ justifyContent: 'space-between' }}>
        {passo > 0 ? <Btn variant="ghost" onClick={() => setPasso(passo - 1)}><Icon n="left" s={15} /> Voltar</Btn> : <span />}
        {passo < 1 ? <Btn variant="primary" onClick={() => setPasso(passo + 1)}>Continuar <Icon n="right" s={15} /></Btn> : <span className="row">{passo < ultimo && <Btn variant="ghost" onClick={() => setPasso(passo + 1)}>{passo === 1 ? 'Pôr salário e contas' : 'Continuar'}</Btn>}<Btn variant="primary" onClick={fim}>Começar ✨</Btn></span>}
      </div></motion.div></motion.div>
}
