import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Card, CountUp, DoneToggle, Empty, Icon, Page, useIsMobile } from '../components/ui'
import { Area, Donut } from '../components/charts'
import { Barra, LinhaVenc, quando } from '../components/linhas'
import { agenda, comparaMes, diaNoMes, dividaCartoes, emAberto, evolucao, livreAgora, mesDe, noEnvelope, orcamento, patrimonio, porCategoria, saldoTotal, somaMes } from '../lib/contas'
import { WD, addDays, daysBetween, fmt, iso, parse, today, MONTHS } from '../lib/date'
import { CORES_NIVEL } from '../lib/nomes'
import { pct } from '../lib/dinheiro'
import { clicavel } from '../lib/clicavel'
import { irPara } from '../lib/nav'

export default function Inicio() {
  const { data, mudar, setSettings, apagarExemplos } = useStore(), { abrir } = useEditores(), brl = useBrl(), mob = useIsMobile()
  const hoje = today(), mes = mesDe(hoje), [sel, setSel] = useState<string | null>(null)
  const n = useMemo(() => {
    const fimAnt = diaNoMes(somaMes(mes, -1), 31), pat = patrimonio(data)
    return { saldo: saldoTotal(data), pat, patDif: pat - patrimonio(data, fimAnt), cmp: comparaMes(data), orc: orcamento(data, mes), livre: livreAgora(data), cats: porCategoria(data, mes), evo: evolucao(data), divida: dividaCartoes(data), abertas: emAberto(data, 7) }
  }, [data, mes])
  const semana = useMemo(() => { const d = new Date(), volta = (d.getDay() - data.settings.weekStart + 7) % 7; return Array.from({ length: 7 }, (_, i) => iso(addDays(d, i - volta))) }, [data.settings.weekStart, hoje]) // eslint-disable-line react-hooks/exhaustive-deps
  const naSemana = useMemo(() => agenda(data, semana[0], semana[6]), [data, semana])
  const lista = sel ? agenda(data, sel, sel) : n.abertas, urgentes = data.itens.filter(i => i.lista === 'urgentes' && !i.feito).sort((a, b) => (a.prazo ?? '9').localeCompare(b.prazo ?? '9'))
  const topo = n.cats.slice(0, 5), resto = n.cats.slice(5).reduce((s, x) => s + x.total, 0), totalMes = n.cats.reduce((s, x) => s + x.total, 0)
  const mercado = data.itens.filter(i => i.lista === 'mercado' && !i.feito).length
  const h = new Date().getHours(), ola = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'

  const hero = <motion.div className="hero" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}>
    <div className="k">Quanto eu tenho</div>
    <div className="big"><CountUp value={n.saldo} fmt={brl} /></div>
    <div className="sub">Patrimônio {brl(n.pat)}{n.patDif !== 0 && <> · {n.patDif > 0 ? '+' : ''}{brl(n.patDif)} no mês</>}{n.divida > 0 && <> · {brl(n.divida)} no cartão</>}</div>
    <div className="split">
      <div><span className="k">Gastei em {MONTHS[Number(mes.slice(5)) - 1].toLowerCase()}</span><b className="gold">{brl(n.cmp.agora)}</b>{n.cmp.pct !== null && <small>{pct(n.cmp.pct, true)} que até dia {Number(hoje.slice(8))} do mês passado</small>}</div>
      <div>{n.orc.limite > 0 ? <><span className="k">Ainda posso gastar</span><b style={{ color: n.orc.resta < 0 ? 'var(--gasto-ruim)' : undefined }}>{brl(Math.max(0, n.orc.resta))}</b><small>{n.orc.resta < 0 ? `passou ${brl(-n.orc.resta)} do orçamento` : `de ${brl(n.orc.limite)} do orçamento`}</small></>
        : <><span className="k">Livre até {fmt(n.livre.ate)}</span><b style={{ color: n.livre.livre < 0 ? 'var(--gasto-ruim)' : undefined }}>{brl(n.livre.livre)}</b><small>já tirando contas e envelopes</small></>}</div>
    </div></motion.div>
  const atalhos = <div className="actions">{[{ l: 'Gasto', i: 'descer', c: 'var(--c4)', f: () => abrir({ k: 'lancar', tipo: 'gasto' }) }, { l: 'Entrada', i: 'subir', c: 'var(--ok)', f: () => abrir({ k: 'lancar', tipo: 'entrada' }) }, { l: 'Item de compra', i: 'sacola', c: 'var(--c1)', f: () => abrir({ k: 'item', lista: 'mercado' }) }].map((a, i) =>
    <motion.button key={a.l} className="action" onClick={a.f} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .15 + i * .05 }} whileTap={{ scale: .95 }}><span className="circ" style={{ background: `color-mix(in srgb, ${a.c} 18%, transparent)`, color: a.c }}><Icon n={a.i} s={18} /></span>{a.l}</motion.button>)}</div>
  const vence = <motion.div className="card planner" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}>
    <div className="wk-strip">{semana.map(ds => { const vs = naSemana.filter(v => v.ref === ds), on = sel ? ds === sel : ds === hoje
      return <button key={ds} className={`wk-day ${on ? 'on' : ''} ${ds === hoje ? 'today' : ''}`} aria-pressed={sel === ds} aria-label={`${WD[parse(ds).getDay()]} ${fmt(ds)}, ${vs.length} ${vs.length === 1 ? 'vencimento' : 'vencimentos'}`} onClick={() => setSel(s => s === ds ? null : ds)}>
        {on && <motion.span layoutId="wkpill" className="wk-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
        <small>{WD[parse(ds).getDay()]}</small><b>{parse(ds).getDate()}</b><i>{vs.slice(0, 3).map(v => <span key={v.c.id} style={v.c.direcao === 'receber' && !on ? { background: 'var(--ok)' } : undefined} />)}</i></button> })}</div>
    <div className="pl-h"><b>{sel ? `${WD[parse(sel).getDay()]}, ${fmt(sel)}` : 'Contas a vencer'}</b><span className="muted">{sel ? <button className="link" onClick={() => setSel(null)}>ver 7 dias</button> : n.abertas.length ? `${brl(n.abertas.reduce((s, v) => s + v.c.valor, 0))} em 7 dias` : '7 dias'}</span></div>
    <div className="scroll pl-body" tabIndex={0} role="region" aria-label="Contas a vencer">{lista.length ? lista.map(v => <LinhaVenc key={v.c.id + v.ref} v={v} />)
      : <Empty icon="check" text={sel ? 'Nada vence neste dia' : data.compromissos.length ? 'Nada vence nos próximos 7 dias' : 'Cadastre suas contas fixas e eu aviso antes de vencer'} action="Conta" onAction={() => abrir({ k: 'compromisso', pre: { inicio: sel ?? hoje } })} />}</div>
  </motion.div>

  const cartoes: [string, React.ReactNode][] = [
    ['categorias', <Card title="Para onde foi" sub={MONTHS[Number(mes.slice(5)) - 1]}>{totalMes ? <Donut fmt={brl} label={data.settings.discreto ? '••••' : brl(totalMes).replace(/,\d\d$/, '')} sub="gastos" parts={[...topo.map(x => ({ v: x.total, c: x.cat?.cor ?? '#a8a29e', l: x.cat?.nome ?? 'Sem categoria' })), ...(resto ? [{ v: resto, c: 'var(--faint)', l: 'O resto' }] : [])]} /> : <Empty icon="recibo" text="Nenhum gasto neste mês ainda" action="Gasto" onAction={() => abrir({ k: 'lancar' })} />}</Card>],
    ['orcamento', <Card title="Orçamento" sub={n.orc.limite ? `${Math.round(n.orc.usado / n.orc.limite * 100)}% usado` : undefined}>{n.orc.itens.length ? <div className="scroll pilha" tabIndex={0} role="region" aria-label="Orçamento">{n.orc.itens.map(i => <div key={i.cat.id} {...clicavel(() => irPara('orcamento'))} className="orc-l"><div className="row"><span>{i.cat.icone} {i.cat.nome}</span><b style={{ color: i.nivel === 'ok' ? undefined : CORES_NIVEL[i.nivel] }}>{i.resta >= 0 ? `resta ${brl(i.resta)}` : `passou ${brl(-i.resta)}`}</b></div><Barra pct={i.pct} cor={CORES_NIVEL[i.nivel]} /></div>)}</div>
      : <Empty icon="alvo" text="Dê um limite para cada categoria" action="Orçamento" onAction={() => irPara('orcamento')} />}</Card>],
    ['envelopes', <Card title="Envelopes" sub="dinheiro separado">{data.envelopes.length ? <div className="scroll pilha" tabIndex={0} role="region" aria-label="Envelopes">{data.envelopes.map(e => { const v = noEnvelope(data, e.id); return <div key={e.id} className="orc-l" {...clicavel(() => irPara('envelopes'))}><div className="row"><span>{e.icone} {e.nome}</span><b>{brl(v)}{e.meta ? <small className="muted"> de {brl(e.meta)}</small> : null}</b></div>{e.meta ? <Barra pct={(v / e.meta) * 100} cor={e.cor} /> : null}</div> })}</div>
      : <Empty icon="envelope" text="Separe dinheiro para a reserva, uma viagem ou uma fatura" action="Envelope" onAction={() => abrir({ k: 'envelope' })} />}</Card>],
    ['evolucao', <Card title="Patrimônio" sub="6 meses"><Area fmt={brl} nomes={['Investido', 'Patrimônio']} data={n.evo.map(e => ({ label: MONTHS[Number(e.mes.slice(5)) - 1].slice(0, 3).toLowerCase(), a: e.investido, b: e.total }))} /></Card>],
  ]
  const fechados = data.settings.inicioFechados ?? []
  return <Page>
    <div className="head home"><div><h1>{ola}{data.settings.userName ? `, ${data.settings.userName}` : ''}</h1><p>{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</p></div></div>
    {!data.settings.exemplosVistos && data.contas.some(c => c.exemplo) && <div className="exemplo-faixa" role="status"><span>👀 Estes números são <b>inventados</b>, só para explorar. O que você criar fica.</span><button className="btn sm primary" onClick={apagarExemplos}>Apagar exemplos</button><button className="btn sm ghost" onClick={() => setSettings({ exemplosVistos: true })}>Manter</button></div>}
    {(urgentes.length > 0 || mercado > 0) && <section className="urgentes" aria-label="Preciso comprar"><b>🛍️ Preciso comprar</b><div className="noswipe">{urgentes.map(i => { const atras = i.prazo && daysBetween(hoje, i.prazo) <= 1
      return <span key={i.id} className={`urg ${atras ? 'ja' : ''}`}><DoneToggle done={false} nome={i.nome} onToggle={() => mudar(d => ({ ...d, itens: d.itens.filter(x => x.id !== i.id) }), `${i.nome}: comprado ✓`)} /><button className="link" onClick={() => abrir({ k: 'item', lista: 'urgentes', i })}>{i.nome}{i.prazo && <small> · {quando(i.prazo).replace('venceu', 'era')}</small>}</button></span> })}
      {mercado > 0 && <button className="urg" onClick={() => irPara('compras')}>🛒 {mercado} {mercado === 1 ? 'item' : 'itens'} no mercado</button>}</div></section>}
    <div className="dash-top">{mob ? <><div className="dash-side">{hero}{atalhos}</div>{vence}</> : <>{vence}<div className="dash-side">{hero}{atalhos}</div></>}</div>
    <div className={`dash n${cartoes.length}`}>{cartoes.map(([k, el]) => { const fec = fechados.includes(k); return mob ? <div key={k} className={`dob ${fec ? 'fechado' : ''}`}>{el}<button className="dob-b" aria-expanded={!fec} aria-label={fec ? 'Abrir cartão' : 'Recolher cartão'} onClick={() => setSettings({ inicioFechados: fec ? fechados.filter(x => x !== k) : [...fechados, k] })}>›</button></div> : <div key={k} className="cel">{el}</div> })}</div>
  </Page>
}
