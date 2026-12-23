import { useMemo, useState } from 'react'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Card, Empty, Page, Seg } from '../components/ui'
import { LinhaVenc } from '../components/linhas'
import { agenda, assinaturas, diaNoMes, mais, mesDe, somaMes } from '../lib/contas'
import { today } from '../lib/date'

export default function Contas() {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), mes = mesDe(hoje)
  const [aba, setAba] = useState<'pagar' | 'receber' | 'assinaturas'>('pagar'), dir = aba === 'receber' ? 'receber' as const : 'pagar' as const
  const grupos = useMemo(() => {
    const fimMes = diaNoMes(mes, 31), prox = diaNoMes(somaMes(mes, 1), 31), xs = agenda(data, mais(hoje, -60), prox, dir), ab = xs.filter(v => !v.pago), em7 = mais(hoje, 7)
    return [
      { t: dir === 'pagar' ? 'Vencidas' : 'Já era para ter entrado', xs: ab.filter(v => v.ref < hoje) }, { t: 'Próximos 7 dias', xs: ab.filter(v => v.ref >= hoje && v.ref <= em7) },
      { t: 'Ainda este mês', xs: ab.filter(v => v.ref > em7 && v.ref <= fimMes) }, { t: 'Mês que vem', xs: ab.filter(v => v.ref > em7 && v.ref > fimMes) },
      { t: dir === 'pagar' ? 'Pagas neste mês' : 'Recebidas neste mês', xs: xs.filter(v => v.pago && mesDe(v.pago.data) === mes) },
    ].filter(g => g.xs.length)
  }, [data, dir, hoje, mes])
  const ass = assinaturas(data)
  return <Page>
    <div className="head"><div><h1>Contas</h1><p>O que vence e o que vai entrar</p></div><Seg value={aba} onChange={setAba} options={[{ v: 'pagar', l: 'A pagar' }, { v: 'receber', l: 'A receber' }, { v: 'assinaturas', l: 'Assinaturas' }]} />
      <Btn variant="primary" onClick={() => abrir({ k: 'compromisso', pre: { direcao: dir, assinatura: aba === 'assinaturas' || undefined } })}>+ {aba === 'receber' ? 'Recebimento' : aba === 'pagar' ? 'Conta' : 'Assinatura'}</Btn></div>
    <div className="estreita">{aba === 'assinaturas' ? <>
      <div className="kpis"><Card className="kpi"><div className="l">Por mês</div><div className="v">{brl(ass.mes)}</div></Card><Card className="kpi"><div className="l">Por ano</div><div className="v">{brl(ass.ano)}</div></Card></div>
      <Card>{ass.itens.length ? ass.itens.map(c => { const v = agenda({ ...data, compromissos: [c] }, mais(hoje, -30), mais(hoje, 366)).find(x => !x.pago); return v ? <LinhaVenc key={c.id} v={v} /> : null }) : <Empty icon="play" text="Nenhuma assinatura cadastrada" />}</Card></>
      : grupos.length ? grupos.map(g => <Card key={g.t} title={g.t} sub={brl(g.xs.reduce((s, v) => s + (v.pago?.valor ?? v.c.valor), 0))}>{g.xs.map(v => <LinhaVenc key={v.c.id + v.ref} v={v} />)}</Card>)
        : <Card><Empty icon="cal" text={aba === 'pagar' ? 'Cadastre aluguel, luz, internet, fatura… e eu aviso antes de vencer' : 'Cadastre salário e outros recebimentos com o dia em que caem'} /></Card>}</div>
  </Page>
}
