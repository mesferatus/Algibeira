import { useMemo } from 'react'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Card, Empty, Page, Seg } from '../components/ui'
import { LinhaVenc } from '../components/linhas'
import { ATRAS, agenda, assinaturas, diaNoMes, mais, mesDe, somaMes, temFatura } from '../lib/contas'
import { clicavel } from '../lib/clicavel'
import { useLembrado } from '../lib/lembrar'
import { today } from '../lib/date'

export default function Contas() {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), mes = mesDe(hoje)
  const [aba, setAba] = useLembrado<'pagar' | 'receber' | 'assinaturas'>('contas.aba', 'pagar'), dir = aba === 'receber' ? 'receber' as const : 'pagar' as const
  const grupos = useMemo(() => {
    const fimMes = diaNoMes(mes, 31), prox = diaNoMes(somaMes(mes, 1), 31), xs = agenda(data, mais(hoje, dir === 'pagar' ? -ATRAS : -60), prox, dir), ab = xs.filter(v => !v.pago), em7 = mais(hoje, 7)
    return [
      { t: dir === 'pagar' ? 'Vencidas' : 'Já era para ter entrado', xs: ab.filter(v => v.ref < hoje) }, { t: 'Próximos 7 dias', xs: ab.filter(v => v.ref >= hoje && v.ref <= em7) },
      { t: 'Ainda este mês', xs: ab.filter(v => v.ref > em7 && v.ref <= fimMes) }, { t: 'Mês que vem', xs: ab.filter(v => v.ref > em7 && v.ref > fimMes) },
      { t: dir === 'pagar' ? 'Pagas neste mês' : 'Recebidas neste mês', xs: xs.filter(v => v.pago && mesDe(v.pago.data) === mes) },
    ].filter(g => g.xs.length)
  }, [data, dir, hoje, mes])
  const ass = assinaturas(data)
  const falta = useMemo(() => { const f = (dir: 'pagar' | 'receber') => agenda(data, mais(hoje, dir === 'pagar' ? -ATRAS : -60), diaNoMes(mes, 31), dir).filter(v => !v.pago).reduce((s, v) => s + v.valor, 0); return { p: f('pagar'), r: f('receber') } }, [data, hoje, mes])
  const cartoes = data.contas.filter(c => c.tipo === 'cartao' && !c.arquivada), pausadas = data.compromissos.filter(c => c.pausado && c.direcao === dir)
  return <Page>
    <div className="head"><div><h1>Contas</h1><p>O que vence e o que vai entrar</p></div><Seg value={aba} onChange={setAba} options={[{ v: 'pagar', l: 'A pagar' }, { v: 'receber', l: 'A receber' }, { v: 'assinaturas', l: 'Assinaturas' }]} />
      <Btn variant="primary" onClick={() => abrir({ k: 'compromisso', pre: { direcao: dir, assinatura: aba === 'assinaturas' || undefined } })}>+ {aba === 'receber' ? 'Recebimento' : aba === 'pagar' ? 'Conta' : 'Assinatura'}</Btn></div>
    <div className="estreita">{aba === 'assinaturas' ? <>
      <div className="kpis"><Card className="kpi"><div className="l">Por mês</div><div className="v">{brl(ass.mes)}</div></Card><Card className="kpi"><div className="l">Por ano</div><div className="v">{brl(ass.ano)}</div></Card></div>
      <Card>{ass.itens.length ? ass.itens.map(c => { const v = agenda({ ...data, compromissos: [c] }, mais(hoje, -30), mais(hoje, 366)).find(x => !x.pago); return v ? <LinhaVenc key={c.id} v={v} /> : null }) : <Empty icon="play" text="Nenhuma assinatura cadastrada" />}</Card></>
      : <><div className="kpis"><Card className="kpi"><div className="l">Falta pagar este mês</div><div className="v">{brl(falta.p)}</div></Card><Card className="kpi"><div className="l">Falta receber este mês</div><div className="v" style={{ color: 'var(--ok)' }}>{brl(falta.r)}</div></Card></div>
      {aba === 'pagar' && cartoes.length > 0 && <div className="contas-rap" role="group" aria-label="Cartões">{cartoes.map(c => <button key={c.id} type="button" className="chip" onClick={() => abrir(temFatura(c) ? { k: 'fatura', conta: c } : { k: 'conta', c })}>{c.icone} {c.nome}{temFatura(c) ? '' : ' · ligar fatura automática'}</button>)}</div>}
      {grupos.length ? grupos.map(g => <Card key={g.t} title={<>{g.t}{!g.xs[0].pago && dir === 'pagar' && g.xs.length > 1 && <button className="btn sm ghost" style={{ marginLeft: 8 }} onClick={() => abrir({ k: 'lote', vs: g.xs })}>Marcar várias</button>}</>} sub={brl(g.xs.reduce((s, v) => s + (v.pago?.valor ?? v.valor), 0))}>{g.xs.map(v => <LinhaVenc key={v.c.id + v.ref} v={v} />)}</Card>)
        : <Card><Empty icon="cal" text={aba === 'pagar' ? 'Cadastre aluguel, luz, internet, fatura… e eu aviso antes de vencer' : 'Cadastre salário e outros recebimentos com o dia em que caem'} /></Card>}
      {pausadas.length > 0 && <Card title="Pausadas">{pausadas.map(c => <div key={c.id} className="list-row linha"><div className="linha-c" {...clicavel(() => abrir({ k: 'compromisso', c }))}><span className="linha-t"><b>{c.nome}</b><small>toque para voltar a contar</small></span><b className="num">{brl(c.valor)}</b></div></div>)}</Card>}</>}</div>
  </Page>
}
