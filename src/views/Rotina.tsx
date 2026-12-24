import { comIcones } from '../lib/comIcones'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { useBrl, useStore } from '../lib/store'
import { Btn, Card, Icon, Page } from '../components/ui'
import { useEditores } from '../components/editores'
import { FREQ, cadaTexto, daCasa, gastoCom, marcarDia, quandoTexto, sequenciaDe, tocar, ultimaVez, valeEm } from '../lib/rotina'
import { mais } from '../lib/contas'
import { vezDe } from '../lib/fichas'
import { fmt, today } from '../lib/date'
import type { TipoFicha } from '../lib/types'
import { ASSUNTO, useLembrado } from '../lib/lembrar'
import { Assunto, Hoje, Lembrar } from '../components/Vida'
import { play } from '../lib/sound'

const HABITOS = [['✍️', 'Anotar os gastos'], ['💧', 'Beber água'], ['🍱', 'Levar marmita'], ['🚫', 'Dia sem gastar'], ['📚', 'Ler um pouco'], ['🏃', 'Me exercitar']]
const CASA: [string, string, number][] = [['🛏️', 'Trocar a roupa de cama', 14], ['🚰', 'Trocar o filtro de água', 180], ['🧊', 'Limpar a geladeira', 30], ['🚽', 'Limpar o banheiro', 7], ['🌬️', 'Limpar o ar-condicionado', 90], ['🪴', 'Regar as plantas', 3]]

/** Hábitos com sequência e cuidados da casa que voltam sozinhos. */
export default function Rotina() {
  const [t, setT] = useLembrado<TipoFicha | ''>(ASSUNTO, '')
  return t ? <Assunto t={t} voltar={() => setT('')} /> : <Dia abre={setT} />
}
function Dia({ abre }: { abre: (t: TipoFicha) => void }) {
  const { data, salvar, mudar, toast } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), [novo, setNovo] = useState(''), [cuid, setCuid] = useState(''), [cada, setCada] = useState(30)
  const hs = data.habitos.filter(h => !h.arquivado), cs = daCasa(data, hoje), semana = Array.from({ length: 7 }, (_, i) => mais(hoje, i - 6))
  const marcar = (id: string, dia: string) => {
    const h = data.habitos.find(x => x.id === id)!, n = tocar(h, dia); mudar(d => ({ ...d, habitos: d.habitos.map(x => x.id === id ? tocar(x, dia) : x) }))
    if (n.dias.length > h.dias.length) { const s = sequenciaDe(n, hoje); play(s.n && s.n % 7 === 0 ? 'fanfare' : 'pop'); navigator.vibrate?.(12); if (s.n > 1) toast(`${h.icone} ${s.n} ${s.semanas ? 'semanas seguidas' : 'seguidos'}!`) } else if (h.meta) navigator.vibrate?.(8)
  }
  const criarH = (nome: string, icone = '⭐') => { if (nome.trim()) { salvar('habitos', { nome: nome.trim(), icone, dias: [] }); setNovo(''); play('send') } }
  const criarC = (nome: string, icone = '🏠', n = cada) => { if (nome.trim()) { salvar('cuidados', { nome: nome.trim(), icone, cada: n, inicio: hoje, feitos: [] }); setCuid(''); play('send') } }
  const deHoje = hs.filter(h => valeEm(h, hoje)), feitos = deHoje.filter(h => h.dias.includes(hoje)).length, atras = cs.filter(c => c.faltam <= 0).length
  return <Page>
    <div className="head"><div><h1>Rotina</h1><p>Hábitos, casa e o que tem data. O Gibi lembra na hora certa.</p></div></div>
    <div className="wb">
      <Hoje />
      <Card title="Hábitos" sub={hs.length ? deHoje.length ? `${feitos}/${deHoje.length} hoje` : 'folga hoje 😌' : ''}>
        {!hs.length && <div className="wb-empty"><span className="muted">Escolha um hábito para começar. O Gibi comemora cada sequência 🔥</span></div>}
        <div className="wb-habits">{hs.map(h => { const s = sequenciaDe(h, hoje), ok = h.dias.includes(hoje), q = h.qtd?.[hoje] ?? 0, folga = !ok && !valeEm(h, hoje)
          return <motion.div key={h.id} layout className={`wb-h ${ok ? 'done' : ''}`} style={folga ? { opacity: .72 } : undefined}><motion.button className="wb-check" whileTap={{ scale: .8 }} aria-pressed={ok} aria-label={`${h.nome} feito hoje`} onClick={() => marcar(h.id, hoje)}>{ok ? comIcones('✓') : h.meta && q ? <small>{q}/{h.meta}</small> : comIcones(h.icone)}</motion.button>
            <button className="wb-hn link" onClick={() => abrir({ k: 'habito', h })} title="Ver o mês e editar"><b>{h.nome}</b><small className="muted">{h.semana?.length || h.vezes ? `${quandoTexto(h)} · ` : ''}{h.meta ? `${q} de ${h.meta} ${h.unidade ?? ''} · ` : ''}{s.n ? `${s.n} ${s.semanas ? s.n === 1 ? 'semana' : 'semanas' : s.n === 1 ? 'dia' : 'seguidos'}` : folga ? 'folga hoje' : 'comece hoje!'}{h.hora ? ` · ⏰ ${h.hora}` : ''}</small></button>
            <div className="wb-dots">{semana.map(d => <button key={d} className={h.dias.includes(d) ? 'on' : ''} aria-pressed={h.dias.includes(d)} aria-label={`${h.nome} em ${fmt(d)}`} title={fmt(d)} onClick={() => marcar(h.id, d)} />)}</div></motion.div> })}</div>
        <form className="row wrap novo-r" style={{ gap: 6, marginTop: 10 }} onSubmit={e => { e.preventDefault(); criarH(novo) }}><input className="input" aria-label="Novo hábito" placeholder="Novo hábito…" value={novo} onChange={e => setNovo(e.target.value)} style={{ flex: 1 }} /><Btn type="submit" variant="sm" aria-label="Adicionar hábito" disabled={!novo.trim()}><Icon n="plus" s={14} /></Btn><Btn variant="sm ghost" onClick={() => { abrir({ k: 'habito', nome: novo.trim() }); setNovo('') }}>Opções</Btn></form>
        {hs.length < 4 && <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>{HABITOS.filter(([, n]) => !hs.some(h => h.nome === n)).slice(0, 4).map(([i, n]) => <button key={n} className="chip" onClick={() => criarH(n, i)}>{comIcones(`${i} ${n}`)}</button>)}</div>}</Card>
      <Card title="Casa" sub={atras ? `${atras} para hoje` : cs.length ? 'em dia ✨' : ''}>
        {!cs.length && <div className="wb-empty"><span className="muted">Coisas que se repetem e a gente esquece: filtro, roupa de cama, geladeira. Marque feito e ele volta sozinho no dia certo.</span></div>}
        <div className="wb-habits">{cs.map(({ c, faltam }) => { const ok = c.feitos.includes(hoje), u = ultimaVez(c), pct = u ? Math.max(0, Math.min(100, (1 - faltam / c.cada) * 100)) : 100
          return <motion.div key={c.id} layout className={`wb-h casa-l ${ok ? 'done' : ''}`}><motion.button className="wb-check" whileTap={{ scale: .8 }} aria-pressed={ok} aria-label={`${c.nome} feito`} onClick={() => { if (!ok) { play('chime'); navigator.vibrate?.(12) } mudar(d => ({ ...d, cuidados: d.cuidados.map(x => x.id === c.id ? { ...x, feitos: marcarDia(x.feitos, hoje) } : x) }), ok ? undefined : `${c.icone} Feito! Volta ${cadaTexto(c.cada).replace(/^a cada/, 'daqui a').replace(/^tod[oa] dia$/, 'amanhã').replace(/^toda semana$/, 'em 7 dias').replace(/^todo mês$/, 'em 30 dias').replace(/^todo ano$/, 'em um ano')}`) }}>{comIcones(ok ? '✓' : c.icone)}</motion.button>
            <div className="wb-hn"><button className="link" onClick={() => abrir({ k: 'cuidado', c })} title="Ver o histórico e editar"><b>{c.nome}</b></button><small style={{ color: !ok && faltam < 0 ? 'var(--warn)' : 'var(--muted)' }}>{faltam < 0 ? `atrasado há ${-faltam} ${faltam === -1 ? 'dia' : 'dias'}` : faltam === 0 ? 'é hoje' : `em ${faltam} ${faltam === 1 ? 'dia' : 'dias'}`}{vezDe(c) ? ` · vez de ${vezDe(c)}` : ''}{u ? ` · última ${fmt(u)}` : ''}{gastoCom(c) ? ` · ${brl(gastoCom(c))}` : ''}</small><span className="bar fina" aria-hidden><i style={{ width: `${pct}%`, background: faltam <= 0 ? 'var(--warn)' : 'var(--accent)' }} /></span></div>
            <select className="input sm cada" aria-label={`Repetir ${c.nome}`} value={c.cada} onChange={e => salvar('cuidados', { id: c.id, cada: Number(e.target.value) })}>{[...new Set([...FREQ, c.cada])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{cadaTexto(n)}</option>)}</select></motion.div> })}</div>
        <form className="row wrap novo-r" style={{ gap: 6, marginTop: 10 }} onSubmit={e => { e.preventDefault(); criarC(cuid) }}><input className="input" aria-label="Novo cuidado da casa" placeholder="Novo cuidado…" value={cuid} onChange={e => setCuid(e.target.value)} style={{ flex: 1 }} /><select className="input sm cada" aria-label="De quanto em quanto tempo" value={cada} onChange={e => setCada(Number(e.target.value))}>{FREQ.map(n => <option key={n} value={n}>{cadaTexto(n)}</option>)}</select><Btn type="submit" variant="sm" aria-label="Adicionar cuidado" disabled={!cuid.trim()}><Icon n="plus" s={14} /></Btn><Btn variant="sm ghost" onClick={() => { abrir({ k: 'cuidado', nome: cuid.trim() }); setCuid('') }}>Opções</Btn></form>
        {cs.length < 5 && <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>{CASA.filter(([, n]) => !cs.some(x => x.c.nome === n)).slice(0, 4).map(([i, n, k]) => <button key={n} className="chip" onClick={() => criarC(n, i, k)}>{comIcones(`${i} ${n}`)}</button>)}</div>}</Card>
      <Lembrar abre={abre} />
    </div></Page>
}
