import { comIcones } from '../lib/comIcones'
import { useMemo, useState } from 'react'
import { Reorder, motion } from 'framer-motion'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Card, CountUp, DoneToggle, Empty, Icon, Modal, Page, plural, useIsMobile } from '../components/ui'
import { FaixaAvisos } from '../components/AvisoBanco'
import { FaixaBanco, SeloBanco } from '../components/Banco'
import { Area, Donut } from '../components/charts'
import { Barra, LinhaLanc, LinhaVenc, quando } from '../components/linhas'
import { agenda, comparaMes, diaNoMes, dividaCartoes, doDiaADia, emAberto, evolucao, livreAgora, mais, mesDe, noEnvelope, orcamento, patrimonio, porCategoria, guardadoDaConta, guardadoTotal, naConta, nasContas, somaMes, totalInvestido } from '../lib/contas'
import { rendimento } from '../lib/investeBanco'
import { WD, addDays, daysBetween, fmt, iso, parse, today, MONTHS } from '../lib/date'
import { CORES_NIVEL } from '../lib/nomes'
import { pct } from '../lib/dinheiro'
import { clicavel } from '../lib/clicavel'
import { irPara } from '../lib/nav'
import { daCasa, habitosDeHoje, marcarDia, sequenciaDe, tocar } from '../lib/rotina'
import { previsao } from '../lib/analise'
import { fraseDoDia } from '../lib/fraseDoDia'
import { compraDe } from '../lib/mercado'
import { imprimirPainel } from '../lib/aparelho'
import { nativo } from '../lib/nativo'
import { play } from '../lib/sound'

export default function Inicio() {
  const { data, mudar, setSettings, apagarExemplos } = useStore(), { abrir } = useEditores(), brl = useBrl(), mob = useIsMobile()
  const hoje = today(), mes = mesDe(hoje), [sel, setSel] = useState(hoje), [organizar, setOrganizar] = useState(false)
  const n = useMemo(() => {
    const fimAnt = diaNoMes(somaMes(mes, -1), 31), pat = patrimonio(data)
    return { saldo: nasContas(data), partes: data.contas.filter(doDiaADia).map(c => ({ nome: c.nome, v: naConta(data, c.id) })).filter(x => x.v), guardado: guardadoTotal(data), investido: totalInvestido(data), rende: rendimento(data, mes), semSaldo: data.contas.find(c => guardadoDaConta(data, c.id) > 0 && naConta(data, c.id) < 0), pat, patDif: pat - patrimonio(data, fimAnt), cmp: comparaMes(data), orc: orcamento(data, mes), livre: livreAgora(data), cats: porCategoria(data, mes), evo: evolucao(data), divida: dividaCartoes(data), abertas: emAberto(data, 7) }
  }, [data, mes])
  const semana = useMemo(() => { const d = new Date(), volta = (d.getDay() - data.settings.weekStart + 7) % 7; return Array.from({ length: 7 }, (_, i) => iso(addDays(d, i - volta))) }, [data.settings.weekStart, hoje]) // eslint-disable-line react-hooks/exhaustive-deps
  const naSemana = useMemo(() => agenda(data, semana[0], semana[6]), [data, semana])
  const doDia = agenda(data, sel, sel), atrasadas = n.abertas.filter(v => v.ref < hoje), depois = n.abertas.filter(v => v.ref > hoje).slice(0, mob ? 3 : 99), gastosDia = data.lancamentos.filter(l => l.data === sel && l.tipo !== 'transferencia' && !l.compromissoId), hjSel = sel === hoje
  const urgentes = data.itens.filter(i => i.lista === 'urgentes' && !i.feito).sort((a, b) => (a.prazo ?? '9').localeCompare(b.prazo ?? '9'))
  const habitos = habitosDeHoje(data, hoje), casa = daCasa(data, hoje), marcarHabito = (id: string) => { play('pop'); mudar(d => ({ ...d, habitos: d.habitos.map(h => h.id === id ? tocar(h, hoje) : h) })) }
  const topo = n.cats.slice(0, 5), resto = n.cats.slice(5).reduce((s, x) => s + x.total, 0), totalMes = n.cats.reduce((s, x) => s + x.total, 0)
  const mercado = data.itens.filter(i => i.lista === 'mercado' && !i.feito).length
  const h = new Date().getHours(), ola = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'

  const hero = <motion.div className="hero" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}>
    <div className="k hero-k">{data.contas.filter(c => doDiaADia(c) && !c.arquivada).length > 1 ? 'Nas contas' : 'Na conta'}<button className="hero-olho" aria-label={data.settings.discreto ? 'Mostrar valores' : 'Esconder valores'} aria-pressed={!!data.settings.discreto} title="Esconder ou mostrar valores (H)" onClick={() => { play('tap'); setSettings({ discreto: !data.settings.discreto }) }}><Icon n={data.settings.discreto ? 'olhoFechado' : 'olho'} s={18} /></button></div>
    <div className="big"><CountUp value={n.saldo} fmt={brl} /></div>
    {n.partes.length > 1 && <div className="sub">{n.partes.map(x => `${x.nome} ${brl(x.v)}`).join(' · ')}</div>}
    {n.guardado + n.investido > 0 && <div className="sub" {...clicavel(() => irPara(n.investido > 0 ? 'carteira' : 'envelopes'))}>+ {[n.guardado > 0 && `${brl(n.guardado)} guardados`, n.investido > 0 && `${brl(n.investido)} investidos`].filter(Boolean).join(' · ')} · {brl(n.saldo + n.guardado + n.investido)} ao todo</div>}
    <SeloBanco />
    {n.semSaldo && <div className="sub" {...clicavel(() => abrir({ k: 'conta', c: n.semSaldo }))}>{comIcones('⚠️ ')}Você guardou mais do que o app sabia que tinha em {n.semSaldo.nome}. Toque para acertar o saldo.</div>}
    {n.divida > 0 && <div className="sub">{brl(n.divida)} no cartão</div>}
    <div className="split">
      <div {...clicavel(() => irPara('gastos'))}><span className="k">Gastei em {MONTHS[Number(mes.slice(5)) - 1].toLowerCase()}</span><b className="gold">{brl(n.cmp.agora)}</b>{!mob && n.cmp.pct !== null && <small>{pct(n.cmp.pct, true)} que até dia {Number(hoje.slice(8))} do mês passado</small>}</div>
      <div {...clicavel(() => irPara(n.orc.limite > 0 ? 'orcamento' : 'envelopes'))}>{n.orc.limite > 0 ? <><span className="k">{n.orc.resta < 0 ? 'Passei do limite em' : 'Ainda posso gastar'}</span><b style={{ color: n.orc.resta < 0 ? 'var(--gasto-ruim)' : undefined }}>{brl(Math.abs(n.orc.resta))}</b><small>gastei {brl(n.orc.usado)} de {brl(n.orc.limite)} em {n.orc.itens.length <= 2 ? n.orc.itens.map(i => i.cat.nome).join(' e ') : `${n.orc.itens.length} categorias com limite`}</small></>
        : <><span className="k">Livre até {fmt(n.livre.ate)}</span><b style={{ color: n.livre.livre < 0 ? 'var(--gasto-ruim)' : undefined }}>{brl(n.livre.livre)}</b><small>já tirando contas{mob ? '' : ' e envelopes'}</small></>}</div>
    </div>{n.rende.sabe && <button type="button" className="hero-bt hero-inv" onClick={() => irPara('carteira')}><span className="k">Rendeu nos investimentos ›</span><b>{n.rende.agora > 0 ? '+' : ''}{brl(n.rende.agora)}</b><small>no que está aplicado hoje{n.rende.voltou > 0 ? ` · mais ${brl(n.rende.voltou)} que já voltou para a conta em ${MONTHS[Number(mes.slice(5)) - 1].toLowerCase()}` : ''}</small></button>}</motion.div>
  const atalhos = <div className="actions">{[{ l: 'Gasto', i: 'descer', c: 'var(--c4)', f: () => abrir({ k: 'lancar', tipo: 'gasto' }) }, { l: 'Entrada', i: 'subir', c: 'var(--ok)', f: () => abrir({ k: 'lancar', tipo: 'entrada' }) }, { l: 'Item de compra', i: 'sacola', c: 'var(--c1)', f: () => abrir({ k: 'item', lista: 'mercado' }) }].map((a, i) =>
    <motion.button key={a.l} className="action" onClick={a.f} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .3 + i * .05, type: 'spring', stiffness: 300, damping: 24 }} whileHover={{ y: -3 }} whileTap={{ scale: .95 }}><span className="circ" style={{ background: `color-mix(in srgb, ${a.c} 18%, transparent)`, color: a.c }}><Icon n={a.i} s={18} /></span>{a.l}</motion.button>)}</div>
  const recibo = <motion.button className="rc-open" whileTap={{ scale: .9 }} whileHover={{ y: -2 }} title="A impressorinha imprime o resumo do dia (R)" aria-label="Recibo do dia" onClick={() => window.dispatchEvent(new Event('algibeira:recibo'))}><span className="mini-pr"><i className="mp-paper" /><i className="mp-body" /><i className="mp-led" /></span><span className="rc-l">Recibo</span></motion.button>
  const vence = <motion.div className="card planner" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}>
    <div className="wk-strip noswipe">{semana.map((ds, i) => { const vs = naSemana.filter(v => v.ref === ds), on = ds === sel
      return <motion.button key={ds} className={`wk-day ${on ? 'on' : ''} ${ds === hoje ? 'today' : ''}`} whileTap={{ scale: .92 }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .03 }} aria-pressed={on} aria-label={`${WD[parse(ds).getDay()]} ${fmt(ds)}, ${plural(vs.length, 'vencimento', 'vencimentos')}`} onClick={() => setSel(ds)}>
        {on && <motion.span layoutId="wkpill" className="wk-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
        <small>{WD[parse(ds).getDay()]}</small><b>{parse(ds).getDate()}</b><i>{vs.slice(0, 3).map(v => <span key={v.c.id} style={v.c.direcao === 'receber' && !on ? { background: 'var(--ok)' } : undefined} />)}</i></motion.button> })}</div>
    <div className="pl-h"><b>{hjSel ? 'Hoje' : `${WD[parse(sel).getDay()]}, ${fmt(sel)}`}</b><span className="muted">{hjSel && n.abertas.length ? `${brl(n.abertas.reduce((s, v) => s + v.valor, 0))} em 7 dias` : `${plural(doDia.length, 'conta', 'contas')} · ${plural(gastosDia.length, 'lançamento', 'lançamentos')}`}</span>
      {recibo}</div>
    <div className="scroll pl-body" tabIndex={0} role="region" aria-label="Contas a vencer">
      {hjSel && atrasadas.length > 0 && <><small className="pl-sec ruim">Vencidas</small>{atrasadas.map(v => <LinhaVenc key={v.c.id + v.ref} v={v} />)}</>}
      {doDia.length > 0 && hjSel && <small className="pl-sec">Vence hoje</small>}{doDia.map(v => <LinhaVenc key={v.c.id + v.ref} v={v} />)}
      {hjSel && depois.length > 0 && <><small className="pl-sec">Próximos 7 dias</small>{depois.map(v => <LinhaVenc key={v.c.id + v.ref} v={v} />)}</>}
      {gastosDia.length > 0 && <><small className="pl-sec">{hjSel ? 'Anotado hoje' : 'Anotado neste dia'}</small>{gastosDia.map(l => <LinhaLanc key={l.id} l={l} d={data} />)}</>}
      {!doDia.length && !gastosDia.length && !(hjSel && (atrasadas.length || depois.length)) && <Empty icon="check" text={!hjSel ? 'Nada neste dia' : data.compromissos.length ? 'Nada vence nos próximos 7 dias' : 'Cadastre suas contas fixas e eu aviso antes de vencer'} action={sel < hoje ? 'Lançamento' : 'Conta'} onAction={() => sel < hoje ? abrir({ k: 'lancar', pre: { data: sel } }) : abrir({ k: 'compromisso', pre: { inicio: sel } })} />}</div>
  </motion.div>

  const comprar = <section className="urgentes" aria-label="Preciso comprar"><b>{comIcones('🛍️ ')}Preciso comprar</b><div className="noswipe">{urgentes.slice(0, mob ? 4 : 99).map(i => { const atras = i.prazo && daysBetween(hoje, i.prazo) <= 1
      return <span key={i.id} className={`urg ${atras ? 'ja' : ''}`}><DoneToggle done={false} nome={i.nome} onToggle={() => abrir({ k: 'lancar', item: i, pre: compraDe(data, i) })} /><button className="link" onClick={() => abrir({ k: 'item', lista: 'urgentes', i })}>{i.nome}{i.prazo && <small> · {quando(i.prazo).replace('venceu', 'era')}</small>}</button></span> })}
      {mercado > 0 && <button className="urg" onClick={() => irPara('compras')}>{comIcones('🛒 ')}{mercado} {mercado === 1 ? 'item' : 'itens'} no mercado</button>}
      {mob && urgentes.length > 4 && <button className="urg" onClick={() => irPara('compras')}>+{urgentes.length - 4} urgentes</button>}
      {!urgentes.length && !mercado && <><span className="muted">Nada na lista</span><button className="btn sm soft" onClick={() => abrir({ k: 'item', lista: 'mercado' })}>+ Item</button></>}</div></section>

  const contagens = [...data.envelopes.filter(e => e.prazo && e.prazo >= hoje && !(e.meta && noEnvelope(data, e.id) >= e.meta)).map(e => ({ id: e.id, d: e.prazo!, t: e.nome, f: () => abrir({ k: 'envelope', e }) })), ...agenda(data, hoje, mais(hoje, 45), 'receber').filter(v => !v.pago).slice(0, 2).map(v => ({ id: v.c.id + v.ref, d: v.ref, t: v.c.nome, f: () => abrir({ k: 'pagar', v }) }))].sort((a, b) => a.d.localeCompare(b.d)).slice(0, 4)
  const recentes = [...data.lancamentos].filter(l => l.data <= hoje).sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm)).slice(0, 8), prev = previsao(data)
  const atencao = [...[...n.orc.itens, ...n.orc.subs].filter(i => i.nivel !== 'ok').map(i => ({ k: i.cat.id, c: i.nivel === 'passou' ? 'var(--bad)' : 'var(--warn)', e: i.nivel === 'passou' ? 'passou' : `${Math.floor(i.pct)}%`, t: `${i.cat.icone} ${i.cat.nome}`, f: () => irPara('orcamento') })), ...casa.filter(c => c.faltam < 0).map(c => ({ k: c.c.id, c: 'var(--warn)', e: `${-c.faltam}d`, t: `${c.c.icone} ${c.c.nome}`, f: () => irPara('rotina') })), ...(n.livre.livre < 0 ? [{ k: 'livre', c: 'var(--bad)', e: brl(-n.livre.livre), t: `faltam até ${fmt(n.livre.ate)}`, f: () => irPara('contas') }] : [])]
  const cartoes: [string, React.ReactNode, boolean?][] = [
    ['categorias', <Card title="Para onde foi" sub={MONTHS[Number(mes.slice(5)) - 1]}>{totalMes ? <Donut fmt={brl} label={data.settings.discreto ? '••••' : brl(totalMes).replace(/,\d\d$/, '')} sub="gastos" parts={[...topo.map(x => ({ v: x.total, c: x.cat?.cor ?? '#a8a29e', l: x.cat?.nome ?? 'Sem categoria' })), ...(resto ? [{ v: resto, c: 'var(--faint)', l: 'O resto' }] : [])]} /> : <Empty icon="recibo" text="Nenhum gasto neste mês ainda" action="Gasto" onAction={() => abrir({ k: 'lancar' })} />}</Card>],
    ['orcamento', <Card title="Orçamento" sub={n.orc.limite ? `${Math.round(n.orc.usado / n.orc.limite * 100)}% usado` : undefined}>{n.orc.itens.length ? <div className="scroll pilha" tabIndex={0} role="region" aria-label="Orçamento">{n.orc.itens.map(i => <div key={i.cat.id} {...clicavel(() => irPara('orcamento'))} className="orc-l"><div className="row"><span>{comIcones(i.cat.icone)} {i.cat.nome}</span><b style={{ color: i.nivel === 'ok' ? undefined : CORES_NIVEL[i.nivel] }}>{i.resta >= 0 ? `resta ${brl(i.resta)}` : `passou ${brl(-i.resta)}`}</b></div><Barra pct={i.pct} cor={CORES_NIVEL[i.nivel]} /></div>)}</div>
      : <Empty icon="alvo" text="Dê um limite para cada categoria" action="Orçamento" onAction={() => irPara('orcamento')} />}</Card>],
    ['envelopes', <Card title="Envelopes" sub="dinheiro separado">{data.envelopes.length ? <div className="scroll pilha" tabIndex={0} role="region" aria-label="Envelopes">{data.envelopes.map(e => { const v = noEnvelope(data, e.id); return <div key={e.id} className="orc-l" {...clicavel(() => irPara('envelopes'))}><div className="row"><span>{comIcones(e.icone)} {e.nome}</span><b>{brl(v)}{e.meta ? <small className="muted"> de {brl(e.meta)}</small> : null}</b></div>{e.meta ? <Barra pct={(v / e.meta) * 100} cor={e.cor} /> : null}</div> })}</div>
      : <Empty icon="envelope" text="Separe dinheiro para a reserva, uma viagem ou uma fatura" action="Envelope" onAction={() => abrir({ k: 'envelope' })} />}</Card>],
    ['evolucao', <Card title={<button className="link" onClick={() => irPara('carteira')}>Patrimônio ›</button>} sub="6 meses"><Area fmt={brl} nomes={['Investido', 'Patrimônio']} data={n.evo.map(e => ({ label: MONTHS[Number(e.mes.slice(5)) - 1].slice(0, 3).toLowerCase(), a: e.investido, b: e.total }))} /></Card>],
    ['recentes', <Card title="Últimos lançamentos" sub="gastos e entradas">{recentes.length ? <div className="scroll" tabIndex={0} role="region" aria-label="Últimos lançamentos">{recentes.map(l => <LinhaLanc key={l.id} l={l} d={data} />)}</div> : <Empty icon="recibo" text="O que você anotar aparece aqui" action="Gasto" onAction={() => abrir({ k: 'lancar' })} />}</Card>],
    ['habitos', <Card title="Hábitos de hoje" sub={habitos.length ? `${habitos.filter(h => h.dias.includes(hoje)).length}/${habitos.length} feitos` : 'rotina'}>{habitos.length ? <div className="hab-hoje">{habitos.map(h => { const ok = h.dias.includes(hoje), q = sequenciaDe(h, hoje).n, f = h.qtd?.[hoje] ?? 0; return <motion.button key={h.id} className={`hab-b ${ok ? 'on' : ''}`} aria-pressed={ok} whileTap={{ scale: .94 }} onClick={() => marcarHabito(h.id)}><span className="hab-i">{comIcones(h.icone)}</span><span className="hab-n">{h.nome}</span><span className="hab-c">{ok ? comIcones('✓') : h.meta ? `${f}/${h.meta}` : q > 1 ? `${q} seguidos` : ''}</span></motion.button> })}</div> : <Empty icon="heart" text="Crie hábitos em Rotina e marque aqui todo dia" action="Rotina" onAction={() => irPara('rotina')} />}</Card>],
    ['contagem', <Card title="⏳ Contagem regressiva" sub="metas e recebimentos"><div className="contagem">{contagens.map(c => { const x = daysBetween(hoje, c.d); return <div key={c.id} className="cont-i" {...clicavel(c.f)}><b className="cont-n">{x === 0 ? 'Hoje!' : x}</b><span>{x === 0 ? '' : x === 1 ? 'dia para' : 'dias para'} <b>{c.t}</b><small className="muted">{fmt(c.d)}</small></span></div> })}</div></Card>, contagens.length > 0],
    ['atencao', <Card title="Atenção" sub="limites e pendências">{atencao.length ? <div className="scroll" tabIndex={0} role="region" aria-label="Atenção">{atencao.map(a => <div key={a.k} className="list-row" style={{ cursor: 'pointer' }} {...clicavel(a.f)}><span className="chip" style={{ color: a.c }}>{a.e}</span><span style={{ flex: 1 }}>{comIcones(a.t)}</span></div>)}</div> : <Empty icon="check" text="Tudo dentro do planejado" />}</Card>, atencao.length > 0],
    ['casa', <Card title="Casa" sub="cuidados que voltam sozinhos"><div className="scroll" tabIndex={0} role="region" aria-label="Casa">{casa.slice(0, 6).map(({ c, faltam }) => <div key={c.id} className="list-row"><DoneToggle done={c.feitos.includes(hoje)} nome={c.nome} onToggle={() => mudar(d => ({ ...d, cuidados: d.cuidados.map(x => x.id === c.id ? { ...x, feitos: marcarDia(x.feitos, hoje) } : x) }))} /><span style={{ flex: 1 }}>{comIcones(c.icone)} {c.nome}</span><small style={{ color: faltam < 0 ? 'var(--warn)' : 'var(--muted)' }}>{faltam < 0 ? `há ${-faltam}d` : faltam === 0 ? 'hoje' : `em ${faltam}d`}</small></div>)}</div></Card>, casa.length > 0],
    ['previsao', <Card title="Como o mês fecha" sub="no ritmo de agora"><div className="prev-v">{brl(prev.total)}</div><div className="bar pilha-b" aria-hidden>{([[prev.saiu, 'var(--accent)'], [prev.contas, 'var(--warn)'], [prev.ritmo, 'var(--c4)']] as const).map(([v, c]) => <i key={c} style={{ width: `${prev.total ? v / prev.total * 100 : 0}%`, background: c }} />)}</div>
      {([['já saiu', prev.saiu, 'var(--accent)'], ['contas em aberto', prev.contas, 'var(--warn)'], ['dia a dia até o fim', prev.ritmo, 'var(--c4)']] as const).map(([l, v, c]) => <div key={l} className="pl-l"><span className="row" style={{ gap: 8 }}><span className="dot" style={{ background: c }} />{l}</span><b className="num">{brl(v)}</b></div>)}</Card>, prev.total > 0],
  ]
  const st = data.settings, fechados = st.inicioFechados ?? [], fora = st.inicioOcultos ?? PADRAO.filter(k => mob || !NO_PC.includes(k)), tam = st.inicioTamanho ?? {}, ordem = st.inicioOrdem ? [...st.inicioOrdem.filter(k => k in NOMES), ...PADRAO.filter(k => !st.inicioOrdem!.includes(k))] : PADRAO
  const visiveis = cartoes.filter(c => c[2] !== false && !fora.includes(c[0])).sort((a, b) => ordem.indexOf(a[0]) - ordem.indexOf(b[0])).slice(0, mob ? 99 : 6)
  const troca = (i: number, j: number) => { const o = [...ordem]; [o[i], o[j]] = [o[j], o[i]]; setSettings({ inicioOrdem: o }) }
  return <Page>
    <div className="head home"><div><h1>{ola}{data.settings.userName ? `, ${data.settings.userName}` : ''}</h1><p>{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</p><p className="frase-dia">“{fraseDoDia()}”</p></div><div className="sp" />{!nativo && !mob && <button className="btn sm ghost no-print" title="Salvar o painel inteiro em PDF" onClick={() => imprimirPainel()}>{comIcones('⬇ ')}PDF do painel</button>}</div>
    <FaixaBanco /><FaixaAvisos />
    {mob ? <div className="ini-cel">{vence}{hero}{atalhos}{(urgentes.length > 0 || mercado > 0) && comprar}</div> : <div className="dash-top">{vence}<div className="dash-side">{hero}{atalhos}</div></div>}
    {!data.settings.exemplosVistos && data.contas.some(c => c.exemplo) && <div className="exemplo-faixa" role="status"><span>{comIcones('👀 ')}Estes números são <b>inventados</b>, só para explorar. O que você criar fica.</span><button className="btn sm primary" onClick={apagarExemplos}>Apagar exemplos</button><button className="btn sm ghost" onClick={() => setSettings({ exemplosVistos: true })}>Manter</button></div>}
    {!mob && comprar}
    {visiveis.length > 0 && <div className={`dash n${visiveis.length}`}>{visiveis.map(([k, el]) => { const fec = fechados.includes(k), t = `dsz-${tam[k] ?? 'm'}`; return mob ? <div key={k} className={`dob ${t} ${fec ? 'fechado' : ''}`}>{el}<button className="dob-b" aria-expanded={!fec} aria-label={`${fec ? 'Abrir' : 'Recolher'} ${NOMES[k]}`} onClick={() => setSettings({ inicioFechados: fec ? fechados.filter(x => x !== k) : [...fechados, k] })}>›</button></div> : <div key={k} className={`dsz ${t}`}>{el}</div> })}</div>}
    <div className="dash-org"><button className="btn ghost sm" onClick={() => setOrganizar(true)}>{comIcones('⇅ ')}Escolher cartões</button></div>
    <Modal open={organizar} onClose={() => setOrganizar(false)} title="⇅ Cartões do Início">
      <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>O Início mostra só o essencial. Marque aqui o que mais você quer ver, a ordem e o tamanho.{mob ? '' : ' No PC cabem os 6 primeiros que tiverem conteúdo; um cartão grande ocupa duas colunas.'}</p>
      <Reorder.Group as="div" axis="y" className="org-l" values={ordem} onReorder={o => setSettings({ inicioOrdem: o })}>{ordem.map((k, i) => <Reorder.Item as="div" key={k} value={k} className="org-i"><span className="org-pega" aria-hidden>⠿</span><input type="checkbox" checked={!fora.includes(k)} aria-label={`Mostrar ${NOMES[k]}`} onChange={e => setSettings({ inicioOcultos: e.target.checked ? fora.filter(x => x !== k) : [...fora, k] })} /><span style={{ flex: 1 }}>{NOMES[k]}</span>
        <select className="input sm" aria-label={`Tamanho de ${NOMES[k]}`} value={tam[k] ?? 'm'} style={{ width: 'auto' }} onChange={e => setSettings({ inicioTamanho: { ...tam, [k]: e.target.value as 'p' | 'm' | 'g' } })}><option value="p">Pequeno</option><option value="m">Médio</option><option value="g">Grande</option></select>
        <button className="btn ghost sm icon" disabled={!i} aria-label={`Subir ${NOMES[k]}`} onClick={() => troca(i, i - 1)}>↑</button><button className="btn ghost sm icon" disabled={i === ordem.length - 1} aria-label={`Descer ${NOMES[k]}`} onClick={() => troca(i, i + 1)}>↓</button></Reorder.Item>)}</Reorder.Group>
      <button className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => setSettings({ inicioOrdem: undefined, inicioOcultos: undefined, inicioTamanho: undefined })}>Voltar ao padrão</button></Modal>
  </Page>
}
const NOMES: Record<string, string> = { categorias: 'Para onde foi', orcamento: 'Orçamento', recentes: 'Últimos lançamentos', envelopes: 'Envelopes', evolucao: 'Patrimônio', habitos: 'Hábitos de hoje', atencao: 'Atenção', contagem: 'Contagem regressiva', previsao: 'Como o mês fecha', casa: 'Casa' }
const PADRAO = ['categorias', 'orcamento', 'recentes', 'envelopes', 'evolucao', 'habitos', 'previsao', 'atencao', 'contagem', 'casa']
/** no computador há espaço: três cartões já vêm ligados; no celular, nenhum */
const NO_PC = ['categorias', 'orcamento', 'recentes']
