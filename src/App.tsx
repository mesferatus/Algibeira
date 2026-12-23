import { Fragment, lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { StoreProvider, useBrl, useStore, useToasts } from './lib/store'
import { EditoresProvider, useEditores } from './components/editores'
import { Icon, spring, useIsMobile } from './components/ui'
import { Logo } from './components/Logo'
import { GibiBuddy, gibiFaz, type Humor } from './components/Gibi'
import { Lock } from './components/Lock'
import { BoasVindas } from './components/BoasVindas'
import { Busca } from './components/Busca'
import { emAberto, livreAgora, mesDe, orcamento } from './lib/contas'
import { today } from './lib/date'
import { ouvirVoltar } from './lib/nativo'
import { season } from './lib/epoca'
import { play, setSoundOn, setTemaSom } from './lib/sound'
import Inicio from './views/Inicio'

const carregar = { Gastos: () => import('./views/Gastos'), Compras: () => import('./views/Compras'), Contas: () => import('./views/Contas'), Orcamento: () => import('./views/Orcamento'), Envelopes: () => import('./views/Envelopes'), Carteira: () => import('./views/Carteira'), Ajustes: () => import('./views/Ajustes') }
const NAV = [
  { id: 'inicio', l: 'Início', i: 'home', C: Inicio },
  { id: 'gastos', l: 'Gastos', i: 'recibo', C: lazy(carregar.Gastos) },
  { id: 'compras', l: 'Compras', i: 'sacola', C: lazy(carregar.Compras) },
  { id: 'contas', l: 'Contas', i: 'cal', C: lazy(carregar.Contas) },
  { id: 'orcamento', l: 'Orçamento', i: 'alvo', C: lazy(carregar.Orcamento) },
  { id: 'envelopes', l: 'Envelopes', i: 'envelope', C: lazy(carregar.Envelopes) },
  { id: 'carteira', l: 'Investimentos', i: 'chart', C: lazy(carregar.Carteira) },
  { id: 'ajustes', l: 'Ajustes', i: 'gear', C: lazy(carregar.Ajustes) },
]
const MAIS = [
  { id: 'contas', d: 'O que vence e o que entra', bg: 'linear-gradient(135deg, #ffc27a, #f0884a)' },
  { id: 'orcamento', d: 'Limite por categoria', bg: 'linear-gradient(135deg, #ffb3c7, #f06a8a)' },
  { id: 'envelopes', d: 'Metas e divisão do salário', bg: 'linear-gradient(135deg, #ffe08a, #f5a623)' },
  { id: 'carteira', d: 'Quanto rendeu', bg: 'linear-gradient(135deg, #8fb8ff, #4f7fe8)' },
  { id: 'ajustes', d: 'Tema, contas e backup', bg: 'linear-gradient(135deg, #b9b2ad, #7d726c)' },
]
const SLIDE = { in: (d: number) => ({ opacity: 0, x: d * 28 }), on: { opacity: 1, x: 0 }, out: (d: number) => ({ opacity: 0, x: d * -20, transition: { duration: .12 } }) }
const ola = () => { const h = new Date().getHours(); return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite' }
const guarda = (k: string, v?: string) => { try { if (v !== undefined) localStorage.setItem(k, v); return localStorage.getItem(k) } catch { return null } }

function Casca() {
  const { data, setSettings, toast, undo, redo } = useStore(), { abrir } = useEditores(), brl = useBrl(), s = data.settings
  const [view, setView] = useState(() => { const v = guarda('algibeira:view'); return NAV.some(n => n.id === v) ? v! : 'inicio' })
  const [mais, setMais] = useState(false), [busca, setBusca] = useState(false), [travado, setTravado] = useState(() => !!s.pinHash)
  const [compacto, setCompacto] = useState(() => guarda('algibeira:compact') === '1')
  const [splash, setSplash] = useState(() => { try { return !sessionStorage.getItem('algibeira:splash') && !matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false } })
  const vivo = useRef(data); vivo.current = data
  const nome = s.userName.split(' ')[0]

  useEffect(() => { if (!splash) return; try { sessionStorage.setItem('algibeira:splash', '1') } catch { /* sem acesso */ } const t = setTimeout(() => setSplash(false), 1250); return () => clearTimeout(t) }, [splash])
  useEffect(() => { guarda('algibeira:view', view); document.title = `${NAV.find(n => n.id === view)!.l} · Algibeira`; window.scrollTo(0, 0) }, [view])
  useEffect(() => { guarda('algibeira:compact', compacto ? '1' : '0') }, [compacto])
  useEffect(() => { setSoundOn(s.sounds !== false) }, [s.sounds])
  useEffect(() => { setTemaSom(s.theme) }, [s.theme])
  useEffect(() => { document.documentElement.classList.toggle('menos-anim', !!s.menosAnimacao) }, [s.menosAnimacao])
  useEffect(() => { document.documentElement.dataset.season = season() ?? '' }, [])
  useEffect(() => { const t = setTimeout(() => Object.values(carregar).forEach(f => f().catch(() => { /* carrega quando abrir */ })), 1200); return () => clearTimeout(t) }, [])
  // trava de novo depois de 2 min em segundo plano
  useEffect(() => { let saiu = 0; const v = () => { if (document.hidden) saiu = Date.now(); else if (vivo.current.settings.pinHash && saiu && Date.now() - saiu > 120_000) setTravado(true) }; document.addEventListener('visibilitychange', v); return () => document.removeEventListener('visibilitychange', v) }, [])
  useEffect(() => {
    const ir = (e: Event) => { const v = (e as CustomEvent<string>).detail; if (NAV.some(n => n.id === v)) setView(v) }
    const nova = () => toast('Nova versão do Algibeira ✨', { label: 'Atualizar', run: () => location.reload() })
    window.addEventListener('algibeira:ir', ir); window.addEventListener('algibeira:update', nova)
    return () => { window.removeEventListener('algibeira:ir', ir); window.removeEventListener('algibeira:update', nova) }
  }, [toast])
  // atalhos do ícone do app: ?atalho=gasto | entrada | item
  const pronto = !!s.onboarded && !travado
  useEffect(() => {
    if (!pronto) return
    const a = new URLSearchParams(location.search).get('atalho'); if (!a) return
    history.replaceState(null, '', location.pathname)
    if (a === 'gasto' || a === 'entrada') abrir({ k: 'lancar', tipo: a }); else if (a === 'item') { setView('compras'); abrir({ k: 'item', lista: 'mercado' }) }
  }, [pronto, abrir])
  // botão voltar do Android: fecha o menu, depois volta ao Início, depois sai
  const voltar = useRef<() => boolean>(() => false); voltar.current = () => { if (travado) return false; if (mais) { setMais(false); return true } if (view !== 'inicio') { setView('inicio'); return true } return false }
  useEffect(() => ouvirVoltar(() => voltar.current()), [])
  // luz que segue o cursor nos cartões
  useEffect(() => {
    const h = (e: PointerEvent) => { const el = (e.target as HTMLElement).closest?.('.card, .action, .tcard, .hero') as HTMLElement | null; if (!el) return; const r = el.getBoundingClientRect(); el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`) }
    window.addEventListener('pointermove', h, { passive: true }); return () => window.removeEventListener('pointermove', h)
  }, [])

  // um só botão de criar, que entende a tela
  const criar = () => { if (view === 'compras') window.dispatchEvent(new Event('algibeira:novo-item')); else if (view === 'contas') abrir({ k: 'compromisso' }); else if (view === 'envelopes') abrir({ k: 'envelope' }); else if (view === 'carteira') abrir({ k: 'invest' }); else abrir({ k: 'lancar' }) }
  const criarRef = useRef(criar); criarRef.current = criar
  const ROTULO: Record<string, string> = { compras: 'Novo item', contas: 'Nova conta', envelopes: 'Novo envelope', carteira: 'Novo investimento' }, rotuloCriar = ROTULO[view] ?? 'Novo lançamento'
  useEffect(() => {
    if (!pronto) return
    const h = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement, digitando = /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName), janela = !!document.querySelector('.overlay'), ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase()
      if (ctrl && k === 'k') { e.preventDefault(); if (!janela) setBusca(true); return }
      if (janela || digitando) return
      if (ctrl && (k === 'z' || k === 'y')) { e.preventDefault(); const r = k === 'y' || e.shiftKey; toast((r ? redo() : undo()) ? (r ? 'Refeito ↷' : 'Desfeito ↶') : r ? 'Nada para refazer' : 'Nada para desfazer') }
      else if (e.altKey && /^[1-8]$/.test(e.key)) { e.preventDefault(); setView(NAV[Number(e.key) - 1].id) }
      else if (!ctrl && !e.altKey && k === 'n') { e.preventDefault(); criarRef.current() }
      else if (!ctrl && !e.altKey && k === 'h') setSettings({ discreto: !vivo.current.settings.discreto })
    }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [pronto, toast, undo, redo, setSettings])

  // celular: deslizar para os lados troca entre as 3 abas principais
  const dedo = useRef<{ x: number; y: number; t: number } | null>(null)
  const inicioToque = (e: React.TouchEvent) => { const p = e.touches[0]; dedo.current = e.touches.length === 1 && !(e.target as HTMLElement).closest('input, select, .noswipe') && p.clientX > 24 && p.clientX < innerWidth - 24 ? { x: p.clientX, y: p.clientY, t: Date.now() } : null }
  const fimToque = (e: React.TouchEvent) => {
    const a = dedo.current; dedo.current = null; if (!a) return
    const p = e.changedTouches[0], dx = p.clientX - a.x, dy = p.clientY - a.y, i = NAV.findIndex(n => n.id === view), j = i + (dx < 0 ? 1 : -1)
    if (i > 2 || Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * .6 || Date.now() - a.t > 600 || j < 0 || j > 2) return
    setView(NAV[j].id); navigator.vibrate?.(8)
  }
  const ordem = NAV.findIndex(n => n.id === view), antes = useRef(ordem), dir = ordem >= antes.current ? 1 : -1
  useEffect(() => { antes.current = ordem }, [ordem])

  // o que o Gibi está sentindo sai dos números de verdade
  const { humor, dica, atrasadas } = useMemo((): { humor: Humor; dica: string; atrasadas: number } => {
    const hoje = today(), ab = emAberto(data, 1, hoje), atrasadas = ab.filter(v => v.ref < hoje).length, orc = orcamento(data, mesDe(hoje)), h = new Date().getHours(), livre = livreAgora(data, hoje).livre
    const passou = orc.itens.filter(i => i.nivel === 'passou'), perto = orc.itens.filter(i => i.nivel === 'perto')
    const r = (humor: Humor, dica: string) => ({ humor, dica, atrasadas })
    if (atrasadas) return r('preocupado', atrasadas === 1 ? 'tem 1 conta vencida' : `tem ${atrasadas} contas vencidas`)
    if (ab.length) return r('uau', `${ab[0].c.nome} vence ${ab[0].ref === hoje ? 'hoje' : 'amanhã'}`)
    if (livre < 0) return r('preocupado', `faltam ${brl(-livre)} até o próximo dinheiro`)
    if (passou.length) return r('preocupado', `${passou[0].cat.nome} passou do limite`)
    if (perto.length) return r('uau', `${perto[0].cat.nome} já usou ${Math.floor(perto[0].pct)}% do limite`)
    if (h >= 23 || h < 6) return r('dormindo', 'zzz… moedinhas dormindo')
    if (livre > 0) return r('feliz', `${brl(livre)} livres`)
    return r('normal', 'anote um gasto que eu guardo')
  }, [data, brl])

  const Tela = NAV[ordem].C, olho = <button className="tb-me" aria-label={s.discreto ? 'Mostrar valores' : 'Esconder valores'} aria-pressed={!!s.discreto} title="Esconder ou mostrar valores (H)" onClick={() => { play('tap'); setSettings({ discreto: !s.discreto }) }}><Icon n={s.discreto ? 'olhoFechado' : 'olho'} s={19} /></button>
  const conversa = () => { gibiFaz('pulo'); toast(`Gibi: ${dica}`) }
  return <MotionConfig reducedMotion={s.menosAnimacao ? 'always' : 'user'}><div className={`app ${compacto ? 'compact' : ''}`}>
    <AnimatePresence>{travado && s.pinHash && <Lock hash={s.pinHash} onOpen={() => setTravado(false)} />}</AnimatePresence>
    <AnimatePresence>{splash && <motion.div className="splash" exit={{ opacity: 0, transition: { duration: .35 } }} onClick={() => setSplash(false)}>
      <motion.div initial={{ scale: .6, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}><Logo size={96} /></motion.div>
      <motion.b initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .25, duration: .6, ease: [.2, .8, .2, 1] }}>algibeira<span>.</span></motion.b>
      <motion.small initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .55 }}>{ola()}{nome && `, ${nome}`} ✨</motion.small></motion.div>}</AnimatePresence>
    {!travado && <>
    <header className="topbar"><Logo size={40} />
      <div className="t"><b>algibeira<span style={{ color: 'var(--accent)' }}>.</span></b><span>{ola()}{nome && `, ${nome}`}</span></div>
      <GibiBuddy size={46} humor={humor} label={`Gibi: ${dica}`} onTap={conversa} />{olho}</header>
    <div className="gibi-float"><GibiBuddy size={50} humor={humor} label={`Gibi: ${dica}`} onTap={conversa} /><span className="gibi-tip"><span><b>Gibi</b> · {dica}</span><small><i className="dot" style={{ background: 'var(--ok)' }} />Salvo só neste aparelho</small></span></div>
    <AnimatePresence>{mais && <motion.div className="sheet-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMais(false)}>
      <motion.div className="sheet" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 380, damping: 34 }} drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: .5 }} onDragEnd={(_, i) => i.offset.y > 80 && setMais(false)} onClick={e => e.stopPropagation()}>
        <div className="sheet-grab" /><div className="sheet-grid">{MAIS.map((m, i) => { const n = NAV.find(x => x.id === m.id)!; return <motion.button key={m.id} className="sheet-it" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: .05 + i * .05 }} onClick={() => { setView(m.id); setMais(false) }}><span className="sheet-ic" style={{ background: m.bg }}><Icon n={n.i} /></span><b>{n.l}</b><small>{m.d}</small></motion.button> })}</div>
      </motion.div></motion.div>}</AnimatePresence>
    <nav className="side" aria-label="Telas">
      <div className="side-top"><button className="nav search" onClick={() => setBusca(true)}><span className="ico"><Icon n="search" /></span><span className="lbl">Buscar</span></button>
        <motion.button whileTap={{ scale: .88, rotate: 90 }} className="brand-new" onClick={criar} title={`${rotuloCriar} (N)`} aria-label={rotuloCriar}><Icon n="plus" s={18} /></motion.button></div>
      {NAV.map((n, i) => <Fragment key={n.id}>
        {i === 2 && <motion.button className="nav-plus" whileTap={{ scale: .88, rotate: 90 }} aria-label={rotuloCriar} onClick={criar}><Icon n="plus" s={24} /></motion.button>}
        {i === 4 && <div className="side-sec">Planejar</div>}
        <motion.button whileTap={{ scale: .94 }} className={`nav ${view === n.id ? 'on' : ''} ${i < 3 ? '' : 'more'}`} aria-current={view === n.id ? 'page' : undefined} onClick={() => setView(n.id)} aria-label={n.l}>
          {view === n.id && <motion.div layoutId="navpill" className="nav-pill" transition={spring} />}
          <span className="ico"><Icon n={n.i} s={18} /></span><span className="lbl">{n.l}</span>
          {n.id === 'contas' && atrasadas > 0 ? <span className="chip" style={{ color: 'var(--bad)' }}>{atrasadas}</span> : <kbd>Alt {i + 1}</kbd>}
        </motion.button></Fragment>)}
      <button className={`nav so-cel ${ordem > 2 ? 'on' : ''}`} aria-label="Mais telas" aria-expanded={mais} onClick={() => setMais(true)}>{ordem > 2 && <motion.div layoutId="navpill" className="nav-pill" transition={spring} />}<span className="ico"><Icon n="grid" s={18} />{atrasadas > 0 && <i className="ponto" />}</span><span className="lbl">Mais</span></button>
      <button className="nav side-recolher" onClick={() => setSettings({ discreto: !s.discreto })} aria-label={s.discreto ? 'Mostrar valores' : 'Esconder valores'}><span className="ico"><Icon n={s.discreto ? 'olhoFechado' : 'olho'} s={18} /></span><span className="lbl">{s.discreto ? 'Mostrar valores' : 'Esconder valores'}</span></button>
      <button className="nav side-recolher" onClick={() => setCompacto(c => !c)} aria-label={compacto ? 'Abrir o menu' : 'Recolher menu'}><span className="ico">{compacto ? '»' : '«'}</span><span className="lbl">Recolher menu</span></button>
    </nav>
    <main className="main" onTouchStart={inicioToque} onTouchEnd={fimToque}><AnimatePresence mode="wait" custom={dir}><motion.div key={view} custom={dir} variants={SLIDE} initial="in" animate="on" exit="out" transition={{ type: 'spring', stiffness: 420, damping: 36 }}><Suspense fallback={<div className="tela-carregando" aria-busy="true" />}><Tela /></Suspense></motion.div></AnimatePresence></main>
    <Busca aberta={busca} fechar={() => setBusca(false)} ir={setView} nav={NAV} />
    <AnimatePresence>{!s.onboarded && !splash && <BoasVindas key="bv" />}</AnimatePresence></>}
    <Avisos />
  </div></MotionConfig>
}

function Avisos() {
  const xs = useToasts(), mob = useIsMobile()
  return <div className="toasts" role="status"><AnimatePresence>{xs.slice(mob ? -1 : -3).map(t => <motion.div key={t.id} className="toast" layout initial={{ opacity: 0, y: 20, scale: .9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: .95 }} transition={spring}>{t.msg}{t.action && <button className="toast-act" onClick={t.action.run}>{t.action.label}</button>}</motion.div>)}</AnimatePresence></div>
}
export default function App() { return <StoreProvider><EditoresProvider><Casca /></EditoresProvider></StoreProvider> }
