import { comIcones } from '../lib/comIcones'
import { useMemo } from 'react'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Card, Empty, Seg } from '../components/ui'
import { LinhaVenc } from '../components/linhas'
import { Dobra } from '../components/Dobra'
import { Recebimentos } from '../components/Recebimentos'
import { Dividas } from '../components/Planos'
import { PARTE, type AbaContas } from '../lib/nav'
import { ATRAS, agenda, assinaturas, diaNoMes, mais, mesDe, porMesDe, somaMes, temFatura } from '../lib/contas'
import { esquecidas } from '../lib/planejar'
import { clicavel } from '../lib/clicavel'
import { useLembrado } from '../lib/lembrar'
import { daysBetween, today } from '../lib/date'

const maisUmMes = (d: string) => { const m = somaMes(mesDe(d), 1); return diaNoMes(m, Number(d.slice(8))) }
export default function Contas() {
  const { data, salvar, setSettings, toast } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), mes = mesDe(hoje)
  const [aba, setAba] = useLembrado<AbaContas>(PARTE.contas, 'pagar'), dir = aba === 'receber' ? 'receber' as const : 'pagar' as const
  const grupos = useMemo(() => {
    const fimMes = diaNoMes(mes, 31), prox = diaNoMes(somaMes(mes, 1), 31), xs = agenda(data, mais(hoje, dir === 'pagar' ? -ATRAS : -60), prox, dir), ab = xs.filter(v => !v.pago), em7 = mais(hoje, 7)
    return [
      { t: dir === 'pagar' ? 'Vencidas' : 'Já era para ter entrado', xs: ab.filter(v => v.ref < hoje) }, { t: 'Próximos 7 dias', xs: ab.filter(v => v.ref >= hoje && v.ref <= em7) },
      { t: 'Ainda este mês', xs: ab.filter(v => v.ref > em7 && v.ref <= fimMes) }, { t: 'Mês que vem', xs: ab.filter(v => v.ref > em7 && v.ref > fimMes) },
      { t: dir === 'pagar' ? 'Pagas neste mês' : 'Recebidas neste mês', xs: xs.filter(v => v.pago && mesDe(v.pago.data) === mes) },
    ].filter(g => g.xs.length)
  }, [data, dir, hoje, mes])
  const ass = assinaturas(data), perdidas = useMemo(() => aba === 'assinaturas' ? esquecidas(data) : [], [data, aba]), duvida = ass.itens.filter(c => daysBetween(c.usoEm ?? c.inicio, hoje) > 90).sort((a, b) => porMesDe(b) - porMesDe(a))[0]
  const pessoas = useMemo(() => { const m = new Map<string, number>(), cs = data.compromissos.filter(c => c.direcao === 'pagar' && !c.pausado); if (!cs.some(c => c.quem)) return []; for (const c of cs) { const q = c.quem ?? 'Sem nome'; m.set(q, (m.get(q) ?? 0) + porMesDe(c)) } return [...m].sort((a, b) => b[1] - a[1]) }, [data.compromissos])
  const falta = useMemo(() => { const f = (dir: 'pagar' | 'receber') => agenda(data, mais(hoje, dir === 'pagar' ? -ATRAS : -60), diaNoMes(mes, 31), dir).filter(v => !v.pago).reduce((s, v) => s + v.valor, 0); return { p: f('pagar'), r: f('receber') } }, [data, hoje, mes])
  const cartoes = data.contas.filter(c => c.tipo === 'cartao' && !c.arquivada), pausadas = data.compromissos.filter(c => c.pausado && c.direcao === dir)
  return <>
    <div className="sub-head"><Seg value={aba} onChange={setAba} options={[{ v: 'pagar', l: 'A pagar' }, { v: 'receber', l: 'A receber' }, { v: 'assinaturas', l: 'Assinaturas' }, { v: 'dividas', l: 'Dívidas' }]} />
      {aba === 'pagar' && <Btn variant="soft icon" aria-label="Ler boleto com a câmera" onClick={() => abrir({ k: 'camera', para: 'conta' })}>{comIcones('📷')}</Btn>}</div>
    <div className="estreita">{aba === 'dividas' ? <Dividas /> : aba === 'assinaturas' ? <>
      <div className="kpis"><Card className="kpi"><div className="l">Por mês</div><div className="v">{brl(ass.mes)}</div></Card><Card className="kpi"><div className="l">Por ano</div><div className="v">{brl(ass.ano)}</div></Card></div>
      <Card>{ass.itens.length ? ass.itens.map(c => { const v = agenda({ ...data, compromissos: [c] }, mais(hoje, -30), mais(hoje, 366)).find(x => !x.pago); return v ? <LinhaVenc key={c.id} v={v} /> : null }) : <Empty icon="play" text="Nenhuma assinatura cadastrada" />}</Card>
      {duvida && <Card title="Ainda usa isto?"><p style={{ margin: '0 0 10px' }}><b>{duvida.nome}</b> custa {brl(porMesDe(duvida) * 12)} por ano.</p><div className="row"><Btn variant="sm soft" onClick={() => salvar('compromissos', { id: duvida.id, usoEm: hoje })}>Uso sim</Btn><Btn variant="sm ghost" onClick={() => { salvar('compromissos', { id: duvida.id, pausado: true, usoEm: hoje }); toast(`${duvida.nome} saiu das contas. Lembre de cancelar no site dela`) }}>Vou cancelar</Btn></div></Card>}
      {perdidas.length > 0 && <Card title="Volta todo mês" sub="e ainda não está nas contas">{perdidas.slice(0, 5).map(x => <div key={x.k} className="list-row"><span style={{ flex: 1 }}><b>{x.nome}</b><br /><small className="muted">{brl(x.valor)} em {x.meses} meses</small></span><Btn variant="sm soft" onClick={() => abrir({ k: 'compromisso', pre: { nome: x.nome, valor: x.valor, direcao: 'pagar', assinatura: x.ultimo.categoriaId === 'assinaturas' || undefined, repete: 'mensal', inicio: maisUmMes(x.ultimo.data), categoriaId: x.ultimo.categoriaId, contaId: x.ultimo.contaId } })}>Cadastrar</Btn><button className="btn ghost sm icon" aria-label={`${x.nome} não é conta fixa`} onClick={() => setSettings({ naoAssina: [...(data.settings.naoAssina ?? []), x.k] })}>×</button></div>)}</Card>}</>
      : <><div className="kpis"><Card className="kpi"><div className="l">Falta pagar este mês</div><div className="v">{brl(falta.p)}</div></Card><Card className="kpi"><div className="l">Falta receber este mês</div><div className="v" style={{ color: 'var(--ok)' }}>{brl(falta.r)}</div></Card></div>
      {aba === 'pagar' && cartoes.length > 0 && <div className="contas-rap" role="group" aria-label="Cartões">{cartoes.map(c => <button key={c.id} type="button" className="chip" onClick={() => abrir(temFatura(c) ? { k: 'fatura', conta: c } : { k: 'conta', c })}>{comIcones(c.icone)} {c.nome}{temFatura(c) ? '' : ' · ligar fatura automática'}</button>)}</div>}
      {aba === 'receber' && <button type="button" className="chip" style={{ justifySelf: 'start' }} onClick={() => abrir({ k: 'diaPagamento' })}>{comIcones('💰 ')}Caiu o dinheiro? Organizar com o Gibi</button>}
      {aba === 'pagar' && pessoas.length > 0 && <Card title="Quem paga" sub="por mês, na média"><div className="row wrap">{pessoas.map(([q, v]) => <span key={q} className="chip">{q}: <b>{brl(Math.round(v))}</b></span>)}</div></Card>}
      {grupos.length ? grupos.map(g => <Card key={g.t} title={<>{g.t}{!g.xs[0].pago && dir === 'pagar' && g.xs.length > 1 && <button className="btn sm ghost" style={{ marginLeft: 8 }} onClick={() => abrir({ k: 'lote', vs: g.xs })}>Marcar várias</button>}</>} sub={brl(g.xs.reduce((s, v) => s + (v.pago?.valor ?? v.valor), 0))}>{g.xs.map(v => <LinhaVenc key={v.c.id + v.ref} v={v} />)}</Card>)
        : <Card><Empty icon="cal" text={aba === 'pagar' ? 'Cadastre aluguel, luz, internet, fatura… e eu aviso antes de vencer' : 'Cadastre salário e outros recebimentos com o dia em que caem'} /></Card>}
      {aba === 'receber' && <Dobra id="recebimentos" titulo="Quanto sobra de cada recebimento" sub="contas e envelopes já descontados"><Recebimentos /></Dobra>}
      {pausadas.length > 0 && <Card title="Pausadas">{pausadas.map(c => <div key={c.id} className="list-row linha"><div className="linha-c" {...clicavel(() => abrir({ k: 'compromisso', c }))}><span className="linha-t"><b>{c.nome}</b><small>toque para voltar a contar</small></span><b className="num">{brl(c.valor)}</b></div></div>)}</Card>}</>}</div>
  </>
}
