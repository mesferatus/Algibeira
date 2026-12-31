import { useMemo } from 'react'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Card, Empty } from '../components/ui'
import { Area, Donut } from '../components/charts'
import { Bolinha } from '../components/campos'
import { MaisDaCarteira } from '../components/Render'
import { evolucao, pontoEm, rendeuNoMes, totalAplicado, totalInvestido } from '../lib/contas'
import { MONTHS, daysBetween, fmt, today } from '../lib/date'
import { pct } from '../lib/dinheiro'
import { TIPOS_INVEST } from '../lib/nomes'
import { clicavel } from '../lib/clicavel'
import { guardadosDa } from '../lib/investeBanco'
import type { TipoInvest } from '../lib/types'

export default function Carteira() {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today()
  const cofres = guardadosDa(data), noCofre = (k: 'atual' | 'aplicado') => cofres.reduce((s, x) => s + x[k], 0), total = totalInvestido(data) + noCofre('atual'), apl = totalAplicado(data) + noCofre('aplicado'), rend = total - apl, evo = useMemo(() => evolucao(data, 12), [data])
  const soltos = data.investimentos.filter(i => !i.dentro), itens = soltos.map(i => ({ i, p: pontoEm(i) })).sort((a, b) => b.p.atual - a.p.atual)
  const meses = soltos.map(i => rendeuNoMes(i)).filter(x => x !== null), noMes = meses.length ? meses.reduce((a, b) => a + b, 0) : null
  const tipos = (Object.keys(TIPOS_INVEST) as TipoInvest[]).map(t => ({ t, v: itens.filter(x => x.i.tipo === t).reduce((s, x) => s + x.p.atual, 0) })).filter(x => x.v > 0).sort((a, b) => b.v - a.v)
  return <>
    {!itens.length && !cofres.length ? <Card><Empty icon="chart" text="Coloque aqui CDB, Tesouro, ações, FIIs… e veja quanto rendeu" action="Investimento" onAction={() => abrir({ k: 'invest' })} /></Card> : <div className="colunas"><div className="col-a">
      <div className="hero"><div className="k">Investido hoje</div><div className="big">{brl(total)}</div><div className="sub">apliquei {brl(apl)}</div><div className="split"><div><span className="k">Rendeu</span><b className="gold">{rend > 0 ? '+' : ''}{brl(rend)}</b></div>{noMes !== null && <div><span className="k">Neste mês</span><b>{noMes > 0 ? '+' : ''}{brl(noMes)}</b></div>}<div><span className="k">Em porcentagem</span><b>{apl ? pct((rend / apl) * 100, true) : '—'}</b></div></div></div>
      <Card title="Minha carteira" sub="toque para ver e atualizar">{cofres.map(({ conta: c, atual, aplicado, dentro }) => <div key={c.id}><div className="list-row linha"><div className="linha-c" {...clicavel(() => abrir({ k: 'conta', c }))}><Bolinha icone="🐷" cor={c.cor} /><span className="linha-t inteiro"><b>{c.nome}</b><small>dinheiro guardado</small></span><span className="dir"><b className="num">{brl(atual)}</b><small style={{ color: 'var(--ok)' }}>{atual > aplicado ? pct((atual - aplicado) / aplicado * 100, true) : ''}</small></span></div></div>
        {dentro.map(i => <div key={i.id} className="list-row linha dentro"><div className="linha-c" {...clicavel(() => abrir({ k: 'historia', i }))}><span className="linha-t"><b>{i.nome}</b><small>dentro de {c.nome}, não soma de novo</small></span><span className="num muted">{brl(pontoEm(i).atual)}</span></div></div>)}</div>)}{itens.map(({ i, p }) => { const r = p.atual - p.aplicado, velho = daysBetween(p.data, hoje); return <div key={i.id} className="list-row linha"><div className="linha-c" {...clicavel(() => abrir({ k: 'historia', i }))}><Bolinha icone="📈" cor={TIPOS_INVEST[i.tipo].cor} /><span className="linha-t inteiro"><b>{i.nome}</b><small>{TIPOS_INVEST[i.tipo].nome}{i.banco ? ' · valor do banco' : ''}{i.vencimento ? ` · vence ${fmt(i.vencimento)}/${i.vencimento.slice(2, 4)}` : ''}{i.cdi ? ` · ${String(i.cdi).replace('.', ',')}% do CDI` : ''}{velho > 30 ? ` · valor de ${velho} dias atrás` : ''}</small></span>
        <span className="dir"><b className="num">{brl(p.atual)}</b><small style={{ color: r < 0 ? 'var(--bad)' : 'var(--ok)' }}>{p.aplicado ? pct((r / p.aplicado) * 100, true) : ''}</small></span></div><button className="btn sm soft" aria-label={`Aporte ou resgate em ${i.nome}`} onClick={() => abrir({ k: 'aporte', i })}>Aporte</button></div> })}</Card>
    </div><div className="col-b"><Card title="Por tipo"><Donut fmt={brl} label={String(itens.length + cofres.length)} sub={itens.length + cofres.length === 1 ? 'investimento' : 'investimentos'} parts={[...cofres.map(x => ({ v: x.atual, c: x.conta.cor, l: `${x.conta.nome} ${Math.round(x.atual / total * 100)}%` })), ...tipos.map(x => ({ v: x.v, c: TIPOS_INVEST[x.t].cor, l: `${TIPOS_INVEST[x.t].nome} ${Math.round((x.v / total) * 100)}%` }))]} /></Card>
      <Card title="Patrimônio" sub="12 meses"><Area fmt={brl} nomes={['Investido', 'Patrimônio']} data={evo.map((e, k) => ({ label: k % 2 ? '' : MONTHS[Number(e.mes.slice(5)) - 1].slice(0, 3).toLowerCase(), a: e.investido, b: e.total }))} /></Card></div></div>}
    {itens.length > 0 && <div className="mais-inv"><MaisDaCarteira abrir={k => abrir({ k })} /></div>}
  </>
}
