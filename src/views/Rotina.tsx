import { useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../lib/store'
import { Btn, Card, Icon, Page } from '../components/ui'
import { confirmar, perguntar } from '../components/Dialogo'
import { cadaTexto, daCasa, marcarDia, recorde, sequencia, ultimaVez } from '../lib/rotina'
import { mais } from '../lib/contas'
import { fmt, today } from '../lib/date'
import { play } from '../lib/sound'

const HABITOS = [['✍️', 'Anotar os gastos'], ['💧', 'Beber água'], ['🍱', 'Levar marmita'], ['🚫', 'Dia sem gastar'], ['📚', 'Ler um pouco'], ['🏃', 'Me exercitar']]
const CASA: [string, string, number][] = [['🛏️', 'Trocar a roupa de cama', 14], ['🚰', 'Trocar o filtro de água', 180], ['🧊', 'Limpar a geladeira', 30], ['🚽', 'Limpar o banheiro', 7], ['🌬️', 'Limpar o ar-condicionado', 90], ['🪴', 'Regar as plantas', 3]]
const FREQ = [1, 2, 3, 7, 14, 30, 60, 90, 180, 365]

/** Hábitos com sequência e cuidados da casa que voltam sozinhos. */
export default function Rotina() {
  const { data, salvar, mudar, apagar, toast } = useStore(), hoje = today(), [novo, setNovo] = useState(''), [cuid, setCuid] = useState(''), [cada, setCada] = useState(30)
  const hs = data.habitos.filter(h => !h.arquivado), cs = daCasa(data, hoje), semana = Array.from({ length: 7 }, (_, i) => mais(hoje, i - 6))
  const marcar = (id: string, dia: string) => {
    const h = data.habitos.find(x => x.id === id)!, dias = marcarDia(h.dias, dia); mudar(d => ({ ...d, habitos: d.habitos.map(x => x.id === id ? { ...x, dias } : x) }))
    if (dias.length > h.dias.length) { const s = sequencia(dias, hoje); play(s && s % 7 === 0 ? 'fanfare' : 'pop'); navigator.vibrate?.(12); if (s > 1) toast(`${h.icone} ${s} dias seguidos! 🔥`) }
  }
  const criarH = (nome: string, icone = '⭐') => { if (nome.trim()) { salvar('habitos', { nome: nome.trim(), icone, dias: [] }); setNovo(''); play('send') } }
  const criarC = (nome: string, icone = '🏠', n = cada) => { if (nome.trim()) { salvar('cuidados', { nome: nome.trim(), icone, cada: n, inicio: hoje, feitos: [] }); setCuid(''); play('send') } }
  const renomear = async (c: 'habitos' | 'cuidados', id: string, nome: string) => { const n = await perguntar('Nome', { valor: nome, ok: 'Salvar' }); if (n?.trim()) salvar(c, { id, nome: n.trim() }) }
  const feitos = hs.filter(h => h.dias.includes(hoje)).length, atras = cs.filter(c => c.faltam <= 0).length
  return <Page>
    <div className="head"><div><h1>Rotina</h1><p>Hábitos do dia e os cuidados da casa. O Gibi lembra quando for a hora.</p></div></div>
    <div className="wb">
      <Card title="Hábitos" sub={hs.length ? `${feitos}/${hs.length} hoje` : ''}>
        {!hs.length && <div className="wb-empty"><span className="muted">Escolha um hábito para começar. O Gibi comemora cada sequência 🔥</span></div>}
        <div className="wb-habits">{hs.map(h => { const s = sequencia(h.dias, hoje), ok = h.dias.includes(hoje)
          return <motion.div key={h.id} layout className={`wb-h ${ok ? 'done' : ''}`}><motion.button className="wb-check" whileTap={{ scale: .8 }} aria-pressed={ok} aria-label={`${h.nome} feito hoje`} onClick={() => marcar(h.id, hoje)}>{ok ? '✓' : h.icone}</motion.button>
            <button className="wb-hn link" onClick={() => void renomear('habitos', h.id, h.nome)} title="Mudar o nome"><b>{h.nome}</b><small className="muted">{s ? `🔥 ${s} ${s === 1 ? 'dia' : 'dias seguidos'}` : 'comece hoje!'} · recorde {recorde(h.dias)}</small></button>
            <div className="wb-dots">{semana.map(d => <button key={d} className={h.dias.includes(d) ? 'on' : ''} aria-pressed={h.dias.includes(d)} aria-label={`${h.nome} em ${fmt(d)}`} title={fmt(d)} onClick={() => marcar(h.id, d)} />)}</div>
            <button className="btn ghost icon sm" aria-label={`Apagar ${h.nome}`} onClick={() => apagar('habitos', h.id, `${h.nome} apagado`)}><Icon n="x" s={13} /></button></motion.div> })}</div>
        <form className="row" style={{ gap: 6, marginTop: 10 }} onSubmit={e => { e.preventDefault(); criarH(novo) }}><input className="input" aria-label="Novo hábito" placeholder="Novo hábito…" value={novo} onChange={e => setNovo(e.target.value)} style={{ flex: 1 }} /><Btn type="submit" variant="sm" aria-label="Adicionar hábito" disabled={!novo.trim()}><Icon n="plus" s={14} /></Btn></form>
        {hs.length < 4 && <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>{HABITOS.filter(([, n]) => !hs.some(h => h.nome === n)).slice(0, 4).map(([i, n]) => <button key={n} className="chip" onClick={() => criarH(n, i)}>{i} {n}</button>)}</div>}</Card>
      <Card title="Casa" sub={atras ? `${atras} para hoje` : cs.length ? 'em dia ✨' : ''}>
        {!cs.length && <div className="wb-empty"><span className="muted">Coisas que se repetem e a gente esquece: filtro, roupa de cama, geladeira. Marque feito e ele volta sozinho no dia certo.</span></div>}
        <div className="wb-habits">{cs.map(({ c, faltam }) => { const ok = c.feitos.includes(hoje), u = ultimaVez(c), pct = u ? Math.max(0, Math.min(100, (1 - faltam / c.cada) * 100)) : 100
          return <motion.div key={c.id} layout className={`wb-h casa-l ${ok ? 'done' : ''}`}><motion.button className="wb-check" whileTap={{ scale: .8 }} aria-pressed={ok} aria-label={`${c.nome} feito`} onClick={() => { if (!ok) { play('chime'); navigator.vibrate?.(12) } mudar(d => ({ ...d, cuidados: d.cuidados.map(x => x.id === c.id ? { ...x, feitos: marcarDia(x.feitos, hoje) } : x) }), ok ? undefined : `${c.icone} Feito! Volta ${cadaTexto(c.cada).replace(/^a cada/, 'daqui a').replace(/^tod[oa] dia$/, 'amanhã').replace(/^toda semana$/, 'em 7 dias').replace(/^todo mês$/, 'em 30 dias').replace(/^todo ano$/, 'em um ano')}`) }}>{ok ? '✓' : c.icone}</motion.button>
            <div className="wb-hn"><button className="link" onClick={() => void renomear('cuidados', c.id, c.nome)} title="Mudar o nome"><b>{c.nome}</b></button><small style={{ color: !ok && faltam < 0 ? 'var(--warn)' : 'var(--muted)' }}>{faltam < 0 ? `atrasado há ${-faltam} ${faltam === -1 ? 'dia' : 'dias'}` : faltam === 0 ? 'é hoje' : `em ${faltam} ${faltam === 1 ? 'dia' : 'dias'}`}{u ? ` · última ${fmt(u)}` : ''}</small><span className="bar fina" aria-hidden><i style={{ width: `${pct}%`, background: faltam <= 0 ? 'var(--warn)' : 'var(--accent)' }} /></span></div>
            <select className="input sm cada" aria-label={`Repetir ${c.nome}`} value={c.cada} onChange={e => salvar('cuidados', { id: c.id, cada: Number(e.target.value) })}>{[...new Set([...FREQ, c.cada])].sort((a, b) => a - b).map(n => <option key={n} value={n}>{cadaTexto(n)}</option>)}</select>
            <button className="btn ghost icon sm" aria-label={`Apagar ${c.nome}`} onClick={async () => { if (await confirmar(`Apagar “${c.nome}”?`, { ok: 'Apagar', perigo: true })) apagar('cuidados', c.id, `${c.nome} apagado`) }}><Icon n="x" s={13} /></button></motion.div> })}</div>
        <form className="row" style={{ gap: 6, marginTop: 10 }} onSubmit={e => { e.preventDefault(); criarC(cuid) }}><input className="input" aria-label="Novo cuidado da casa" placeholder="Novo cuidado…" value={cuid} onChange={e => setCuid(e.target.value)} style={{ flex: 1 }} /><select className="input sm cada" aria-label="De quanto em quanto tempo" value={cada} onChange={e => setCada(Number(e.target.value))}>{FREQ.map(n => <option key={n} value={n}>{cadaTexto(n)}</option>)}</select><Btn type="submit" variant="sm" aria-label="Adicionar cuidado" disabled={!cuid.trim()}><Icon n="plus" s={14} /></Btn></form>
        {cs.length < 5 && <div className="row wrap" style={{ gap: 6, marginTop: 8 }}>{CASA.filter(([, n]) => !cs.some(x => x.c.nome === n)).slice(0, 4).map(([i, n, k]) => <button key={n} className="chip" onClick={() => criarC(n, i, k)}>{i} {n}</button>)}</div>}</Card>
    </div></Page>
}
