import { comIcones } from '../lib/comIcones'
import { cerebroAtual, perguntarAoCerebro } from '../lib/cerebro'
import { logErro } from '../lib/diag'
import { cofreAberto } from '../lib/cofre'
/* Conversa com o Gibi: a mesma na janelinha flutuante e na tela inteira. As últimas mensagens ficam só neste aparelho. */
import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useBrl, useStore } from '../lib/store'
import { AJUDA, aplicar, chipsDaHora, conversar, descrever, type Acao, type Efeito } from '../lib/conversa'
import { COLECOES, type Data } from '../lib/types'
import { irPara } from '../lib/nav'
import { play } from '../lib/sound'
import { resumoFalado } from '../lib/resumo'
import { calar, falar as emVoz, ouvir, podeOuvir } from '../lib/aparelho'
import { soNumero } from '../lib/dinheiro'
import { useEditores } from './editores'
import { GibiBuddy, GibiFace, gibiDo, gibiLevel, type GibiAct, type Mood } from './Gibi'
import { Btn, Icon, spring } from './ui'

interface Msg { de: 'eu' | 'gibi'; texto: string; acoes?: Acao[]; fora?: number[]; sugestoes?: string[]; feito?: Data; desfeito?: boolean; /** o que foi feito, para as mensagens de outra vez */ resumo?: string[] }
const GUARDA = 'algibeira:conversa'
const lerMsgs = (): Msg[] => { try { const x = JSON.parse(localStorage.getItem(GUARDA) ?? '[]') as Msg[]; return Array.isArray(x) ? x.filter(m => typeof m?.texto === 'string') : [] } catch { return [] } }
// proposta que não foi confirmada não volta: os dados podem ter mudado
const gravarMsgs = () => { try { if (msgs.length && !cofreAberto()) localStorage.setItem(GUARDA, JSON.stringify(msgs.slice(-40).map(({ de, texto, resumo, desfeito }) => ({ de, texto, resumo, desfeito })))); else localStorage.removeItem(GUARDA) } catch { /* sem espaço */ } }
let msgs: Msg[] = lerMsgs(); const ouvintes = new Set<() => void>()
const por = (f: (m: Msg[]) => Msg[]) => { msgs = f(msgs).slice(-80); gravarMsgs(); ouvintes.forEach(o => o()) }
const useMsgs = () => useSyncExternalStore(cb => { ouvintes.add(cb); return () => ouvintes.delete(cb) }, () => msgs)
const BRINCAR: GibiAct[] = ['hop', 'spin', 'wave', 'cheer', 'loop', 'heart']

/** negrito e listas simples */
function Texto({ t }: { t: string }) {
  const rico = (s: string): ReactNode => s.split(/\*\*(.+?)\*\*/g).map((p, i) => i % 2 ? <b key={i}>{p}</b> : <Fragment key={i}>{p}</Fragment>)
  const blocos: ReactNode[] = []; let itens: string[] = []
  const fecha = () => { if (itens.length) blocos.push(<ul key={blocos.length}>{itens.map((x, i) => <li key={i}>{rico(x)}</li>)}</ul>); itens = [] }
  for (const l of t.split('\n')) if (l.startsWith('- ')) itens.push(l.slice(2)); else { fecha(); blocos.push(<p key={blocos.length}>{rico(l)}</p>) }
  fecha(); return <div className="md">{blocos}</div>
}

export function Conversa({ compacto, fechar, expandir }: { compacto?: boolean; fechar?: () => void; expandir?: () => void }) {
  const { data, mudar, setSettings, toast, undo } = useStore(), brl = useBrl(), lista = useMsgs(), [texto, setTexto] = useState(''), [pensando, setPensando] = useState(false), [humor, setHumor] = useState<Mood>('happy')
  const fim = useRef<HTMLDivElement>(null), xp = data.settings.gibiXp ?? 0, lv = gibiLevel(xp), vivo = useRef(data); vivo.current = data
  const espera = useRef<number>(), porVoz = useRef(false), { abrir } = useEditores()
  useEffect(() => () => calar(), [])
  useEffect(() => { fim.current?.scrollIntoView({ block: 'end', behavior: lista.length > 1 ? 'smooth' : 'auto' }) }, [lista, pensando])
  useEffect(() => () => clearTimeout(espera.current), [])
  useEffect(() => { if (!fechar) return; const h = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.overlay')) fechar() }; window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [fechar])
  const ganhar = (n: number) => { const a = vivo.current.settings.gibiXp ?? 0; setSettings({ gibiXp: a + n }); if (gibiLevel(a + n).n > gibiLevel(a).n) { play('fanfare'); gibiDo('loop'); toast(`🎉 O Gibi subiu para o nível ${gibiLevel(a + n).n} e ganhou ${gibiLevel(a + n).item}!`) } }
  const efeito = (e: Efeito) => {
    if (e.e === 'tema') setSettings({ theme: e.id, temaAuto: undefined }); else if (e.e === 'discreto') setSettings({ discreto: e.v })
    else if (e.e === 'recibo') window.dispatchEvent(new Event('algibeira:recibo')); else if (e.e === 'falar') emVoz(resumoFalado(vivo.current, brl)); else if (e.e === 'danca') { gibiDo('special'); play('danca') } else if (e.e === 'ir') irPara(e.tela)
  }
  const falar = (t: string) => {
    const pedido = t.trim(); if (!pedido || pensando) return
    setTexto(''); play('send'); por(m => [...m, { de: 'eu', texto: pedido }]); setPensando(true); setHumor('think')
    espera.current = window.setTimeout(async () => {
      let r = conversar(vivo.current, pedido, brl)
      // as regras não pegaram: o cérebro maior tenta, se estiver ligado. O que ele quiser fazer volta pelas regras e espera o "sim".
      if (r.naoEntendi && cerebroAtual()) try { const c = await perguntarAoCerebro(vivo.current, brl, msgs), f = c.fazer ? conversar(vivo.current, c.fazer, brl) : null; if (f && !f.naoEntendi) r = f; else if (c.texto) r = { texto: c.texto } } catch (e) { logErro('cérebro', e) }
      setPensando(false); setHumor(r.naoEntendi ? 'wow' : r.carinho ? 'love' : 'happy')
      por(m => [...m, { de: 'gibi', texto: r.texto, acoes: r.acoes, sugestoes: r.sugestoes }]); play('pop'); if (porVoz.current) { porVoz.current = false; emVoz(r.texto) } gibiDo(r.carinho ? 'heart' : 'hop'); if (r.efeito) efeito(r.efeito); if (!r.naoEntendi) ganhar(1)
    }, 420)
  }
  const escutar = async () => { try { const t = await ouvir(); if (t) { porVoz.current = true; falar(t) } } catch { toast('Não consegui ouvir neste aparelho') } }
  const muda = (i: number, p: Partial<Msg>) => por(m => m.map((x, k) => k === i ? { ...x, ...p } : x))
  const fazer = (i: number) => {
    const m = lista[i], acoes = (m.acoes ?? []).filter((_, k) => !m.fora?.includes(k)); if (!acoes.length) return
    const n = mudar(d => aplicar(d, acoes)); muda(i, { feito: n, desfeito: false, resumo: acoes.map(a => descrever(n, a, x => x ? soNumero(x) : '0')).slice(0, 8) }); ganhar(3)
    const gastou = acoes.some(a => a.t === 'lancar' && a.l.tipo === 'gasto' || a.t === 'pagar'); gibiDo('cheer'); play(gastou ? 'coin' : 'chime'); navigator.vibrate?.(15)
  }
  const iguais = (a: Data) => COLECOES.every(c => a[c] === data[c])
  const chips = chipsDaHora(data)
  return <div className={`ai-chat card ${compacto ? 'compacto' : ''}`}>
    <div className="ai-topo"><span className="ai-topo-gibi"><GibiBuddy size={50} chegaVoando mood={pensando ? 'think' : humor} level={xp} label="Brincar com o Gibi" onTap={() => gibiDo(BRINCAR[Math.floor(Math.random() * BRINCAR.length)])} /></span><div style={{ flex: 1 }}><b>Gibi</b><small>{pensando ? 'digitando…' : `online · nível ${lv.n}`}</small></div>
      {lista.length > 0 && <button className="btn ghost icon sm" onClick={() => { por(() => []); play('whoosh'); gibiDo('spin') }} aria-label="Nova conversa" title="Nova conversa">{comIcones('🧹')}</button>}
      {expandir && <button className="btn ghost icon sm" onClick={expandir} aria-label="Abrir a tela do Gibi" title="Abrir a tela do Gibi">⤢</button>}
      {fechar && <button className="btn ghost icon sm" onClick={fechar} aria-label="Fechar conversa" title="Fechar (Esc)">✕</button>}</div>
    <div className="ai-msgs scroll" tabIndex={0} role="log" aria-label="Conversa">
      {!lista.length && <div className="ai-hello"><motion.div className="ai-hello-ico" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14, delay: .3 }}>{comIcones('💬')}</motion.div>
        <b>Oi{data.settings.userName ? `, ${data.settings.userName.split(' ')[0]}` : ''}! Eu sou o Gibi.</b><span className="muted">Toque num atalho ou escreva do seu jeito.</span>
        <div className="ai-presets">{chips.slice(0, compacto ? 4 : 7).map((l, i) => <motion.button key={l} className="chip" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .05 + i * .04 }} whileTap={{ scale: .95 }} onClick={() => falar(l)}>{l}</motion.button>)}</div></div>}
      <AnimatePresence initial={false}>{lista.map((m, i) => <motion.div key={i} className={`ai-msg ${m.de === 'eu' ? 'user' : 'assistant'}`} initial={{ opacity: 0, y: 8, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={spring}>
        {m.de === 'gibi' && <span className="ai-av"><GibiFace size={28} level={xp} /></span>}
        <div className="ai-col"><div className="ai-bubble">{m.de === 'gibi' ? <Texto t={m.texto} /> : m.texto}</div>
          {!!m.sugestoes?.length && <div className="ai-teach">{m.sugestoes.map(x => <motion.button key={x} className="chip" whileTap={{ scale: .95 }} onClick={() => falar(x)}>{x}</motion.button>)}</div>}
          {!m.acoes?.length && !!m.resumo?.length && <div className="ai-acts done">{m.resumo.map(x => <span key={x} className="ai-act">{data.settings.discreto ? x.replace(/\d[\d.,]*/g, '••') : x}</span>)}<small className="muted">{comIcones(m.desfeito ? '↩ Desfeito' : '✓ Feito')}</small></div>}
          {!!m.acoes?.length && <div className={`ai-acts ${m.feito ? 'done' : ''}`}>
            {m.acoes.map((a, k) => <label key={k} className="ai-act"><input type="checkbox" disabled={!!m.feito} checked={!m.fora?.includes(k)} onChange={e => muda(i, { fora: e.target.checked ? (m.fora ?? []).filter(x => x !== k) : [...(m.fora ?? []), k] })} /><span>{comIcones(descrever(m.feito ?? data, a, brl))}</span>{!m.feito && a.t === 'lancar' && <button type="button" className="btn ghost icon sm" aria-label="Mudar antes de anotar" title="Mudar antes de anotar" onClick={e => { e.preventDefault(); const { vezes: _v, ...l } = a.l; void _v; abrir({ k: 'lancar', detalhes: true, pre: l, vezes: a.l.vezes }); muda(i, { fora: [...(m.fora ?? []), k] }) }}>{comIcones('✎')}</button>}</label>)}
            {m.feito ? <div className="row muted" style={{ fontSize: 12, gap: 8 }}>{comIcones(m.desfeito ? '↩ Desfeito' : '✓ Feito')}{!m.desfeito && iguais(m.feito) && <button className="btn ghost sm" onClick={() => { if (undo()) { muda(i, { desfeito: true }); toast('↩ Desfeito') } }}>{comIcones('↩ ')}Desfazer</button>}</div>
              : <Btn variant="sm primary" disabled={(m.fora?.length ?? 0) >= m.acoes.length} onClick={() => fazer(i)}><Icon n="check" s={14} /> {m.acoes.length === 1 ? 'Sim, pode fazer' : 'Fazer as marcadas'}</Btn>}</div>}
        </div></motion.div>)}</AnimatePresence>
      {pensando && <div className="ai-msg assistant"><span className="ai-av"><GibiFace size={28} mood="think" level={xp} /></span><div className="ai-bubble ai-typing"><i /><i /><i /></div></div>}
      <div ref={fim} />
    </div>
    {lista.length > 0 && !texto && !pensando && <div className="ai-sug-hora" aria-label="Sugestões">{chips.slice(0, 3).map(l => <button key={l} type="button" className="chip" onClick={() => falar(l)}>{l}</button>)}</div>}
    <form className="ai-input" onSubmit={e => { e.preventDefault(); falar(texto) }}>
      <button type="button" className="btn ghost icon" title="O que eu sei fazer" aria-label="O que o Gibi sabe fazer" onClick={() => por(m => [...m, { de: 'gibi', texto: AJUDA }])}>?</button>
      <input className="input" aria-label="Mensagem para o Gibi" placeholder={compacto || innerWidth < 600 ? 'Fale com o Gibi…' : 'Ex.: gastei 32,50 no mercado ontem'} value={texto} onChange={e => setTexto(e.target.value)} />
      {!texto.trim() && podeOuvir() ? <Btn variant="primary" type="button" aria-label="Falar com o Gibi" onClick={() => void escutar()}><Icon n="mic" s={18} /></Btn> : <Btn variant="primary" type="submit" disabled={!texto.trim()}>Enviar</Btn>}</form>
  </div>
}
