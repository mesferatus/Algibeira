import { useMemo, useState, type ReactNode } from 'react'
import { useBrl, useStore } from '../lib/store'
import { useEditores } from '../components/editores'
import { Btn, Card, Empty, Page, Seg, plural } from '../components/ui'
import { Campo, CampoValor } from '../components/campos'
import { Barra } from '../components/linhas'
import { LinhaSaldo } from '../components/charts'
import { envelopesVivos, mais, mesDe, somaMes } from '../lib/contas'
import { aportePara, devido, doAno, ehPreciso, empata, fechamento, futuro, gastoDoDia, impostoRF, linhaDoSaldo, liquido, mediaMensal, pagoDa, parcelaPrice, pior, quitarDividas, regra, reserva, saude, taxaMes, valePorDia } from '../lib/planejar'
import { useLembrado } from '../lib/lembrar'
import { MONTHS, fmt, today } from '../lib/date'
import type { Divida } from '../lib/types'

const nomeMes = (m: string) => MONTHS[Number(m.slice(5)) - 1], num = (s: string) => Number(s.replace(',', '.')) || 0, pc = (v: number) => `${v.toFixed(2).replace('.', ',').replace(/,?0+$/, '')}%`
function Numero({ rotulo, valor, onChange, dica }: { rotulo: string; valor: string; onChange: (v: string) => void; dica?: string }) { return <Campo rotulo={rotulo} dica={dica}>{id => <input id={id} className="input" inputMode="decimal" value={valor} onChange={e => onChange(e.target.value.replace(/[^\d.,]/g, ''))} />}</Campo> }
const Conta = ({ l, v, forte }: { l: ReactNode; v: ReactNode; forte?: boolean }) => <div className={`pl-l ${forte ? 'livre' : ''}`}><span>{l}</span><span className="num">{forte ? <b>{v}</b> : v}</span></div>

export default function Planejar() {
  const [aba, setAba] = useLembrado<'futuro' | 'mes' | 'dividas' | 'simular'>('plan.aba', 'futuro')
  return <Page><div className="head"><div><h1>Planejar</h1><p>O que vem pela frente e como o dinheiro está</p></div><Seg value={aba} onChange={setAba} options={[{ v: 'futuro', l: 'Futuro' }, { v: 'mes', l: 'Mês' }, { v: 'dividas', l: 'Dívidas' }, { v: 'simular', l: 'Simular' }]} /></div>
    <div className="estreita">{aba === 'futuro' ? <Futuro /> : aba === 'mes' ? <Mes /> : aba === 'dividas' ? <Dividas /> : <Simular />}</div></Page>
}

function Futuro() {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), [diaADia, setDia] = useLembrado<'s' | 'n'>('plan.dia', 's'), [ver, setVer] = useState(false)
  const [mes, setMes] = useState(0), [sinal, setSinal] = useState<'+' | '-'>('-'), [uma, setUma] = useState(0), [quando, setQuando] = useState(mais(hoje, 7)), [sem, setSem] = useState('')
  const base = useMemo(() => linhaDoSaldo(data, 90, { diaADia: diaADia === 's' }), [data, diaADia]), mudou = !!(mes || uma || sem)
  const se = useMemo(() => linhaDoSaldo(data, 90, { diaADia: diaADia === 's', mes: sinal === '+' ? mes : -mes, uma: uma ? { valor: -uma, data: quando } : undefined, sem: sem || undefined }), [data, diaADia, mes, sinal, uma, quando, sem])
  const p = pior(se), fim = se.at(-1)!, ano = useMemo(() => doAno(data), [data]), porDia = gastoDoDia(data)
  return <>
    <Card title="Saldo nos próximos 90 dias" sub={mudou ? 'com a sua mudança' : 'com o que está cadastrado'}>
      <LinhaSaldo fmt={brl} xs={se.map((x, i) => ({ data: x.data, v: x.saldo, antes: mudou ? base[i].saldo : undefined }))} />
      <Conta l={`Dia mais apertado: ${fmt(p.data)}`} v={<span style={{ color: p.saldo < 0 ? 'var(--bad)' : undefined }}>{brl(p.saldo)}</span>} /><Conta l={`Em ${fmt(fim.data)}`} v={brl(fim.saldo)} forte />
      {mudou && <p className="muted" style={{ margin: '6px 0 0' }}>{(x => x >= 0 ? `Sobram ${brl(x)} a mais` : `Ficam ${brl(-x)} a menos`)(fim.saldo - base.at(-1)!.saldo)} no fim dos 90 dias.</p>}
      <label className="marca"><input type="checkbox" checked={diaADia === 's'} onChange={e => setDia(e.target.checked ? 's' : 'n')} /> Descontar o gasto do dia a dia{porDia ? ` (${brl(porDia)} por dia, sua média)` : ''}</label>
      <button className="btn ghost sm" aria-expanded={ver} onClick={() => setVer(!ver)}>{ver ? 'Esconder os dias' : 'Ver dia por dia'}</button>
      {ver && <div>{se.filter(x => x.o.length).map(x => <div key={x.data} className="pl-l"><span>{fmt(x.data)} <small className="muted">{x.o.map(o => o.nome).join(', ')}</small></span><span className="num" style={{ color: x.saldo < 0 ? 'var(--bad)' : undefined }}>{brl(x.saldo)}</span></div>)}</div>}
    </Card>
    <Card title="E se…" sub="nada disso é anotado">
      <Campo rotulo="Todo mês">{id => <div className="row"><Seg value={sinal} onChange={setSinal} options={[{ v: '-', l: 'Gastar mais' }, { v: '+', l: 'Ganhar mais' }]} /><CampoValor id={id} valor={mes} onChange={setMes} /></div>}</Campo>
      <div className="duas"><Campo rotulo="Comprar algo de">{id => <CampoValor id={id} valor={uma} onChange={setUma} />}</Campo><Campo rotulo="No dia">{id => <input id={id} type="date" className="input" min={hoje} value={quando} onChange={e => setQuando(e.target.value || hoje)} />}</Campo></div>
      <Campo rotulo="Cortar uma conta">{id => <select id={id} className="select" value={sem} onChange={e => setSem(e.target.value)}><option value="">Nenhuma</option>{data.compromissos.filter(c => c.direcao === 'pagar' && !c.pausado).map(c => <option key={c.id} value={c.id}>{c.nome} · {brl(c.valor)}</option>)}</select>}</Campo>
      {mudou && <Btn variant="sm ghost" onClick={() => { setMes(0); setUma(0); setSem('') }}>Limpar</Btn>}
    </Card>
    <Card title="O que vem no ano" sub="contas que não são de todo mês">
      {ano.xs.length ? <>{ano.xs.map(v => <Conta key={v.c.id + v.chave} l={<>{v.c.nome} <small className="muted">{fmt(v.ref)}/{v.ref.slice(2, 4)}{v.c.envelopeId ? ' · com envelope' : ''}</small></>} v={brl(v.valor)} />)}<Conta l="Guardando por mês, nenhuma pega de surpresa" v={brl(ano.porMes)} forte /></> : <p className="muted" style={{ margin: 0 }}>Cadastre o que vem uma vez por ano e eu digo quanto guardar por mês.</p>}
      <div className="row wrap" style={{ marginTop: 10 }}>{[['IPVA', 'pagar'], ['IPTU', 'pagar'], ['Seguro', 'pagar'], ['Matrícula', 'pagar'], ['Presentes de Natal', 'pagar'], ['13º salário', 'receber']].filter(([n]) => !data.compromissos.some(c => c.nome.toLowerCase().startsWith(n.toLowerCase().split(' ')[0]))).map(([n, dir]) => <button key={n} className="chip" onClick={() => abrir({ k: 'compromisso', pre: { nome: n, direcao: dir as 'pagar' | 'receber', repete: 'anual' } })}>+ {n}</button>)}</div>
    </Card></>
}

function Mes() {
  const { data, setSettings } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), atual = mesDe(hoje), [mes, setMes] = useState(() => Number(hoje.slice(8)) <= 10 ? somaMes(atual, -1) : atual), [edita, setEdita] = useState(false)
  const f = useMemo(() => fechamento(data, mes), [data, mes]), r = useMemo(() => regra(data, mes), [data, mes]), res = useMemo(() => reserva(data), [data]), nota = useMemo(() => saude(data), [data])
  const vales = useMemo(() => valePorDia(data), [data])
  const raizes = data.categorias.filter(c => c.tipo === 'gasto' && !c.pai), dif = f.saiuAntes ? Math.round((f.saiu - f.saiuAntes) / f.saiuAntes * 100) : null
  return <>
    <Card title={`${mes === atual ? 'Como vai' : 'Fechamento de'} ${nomeMes(mes).toLowerCase()}`} sub={<span className="row"><button className="btn sm ghost icon" aria-label="Mês anterior" onClick={() => setMes(somaMes(mes, -1))}>‹</button><button className="btn sm ghost icon" aria-label="Próximo mês" disabled={mes >= atual} onClick={() => setMes(somaMes(mes, 1))}>›</button></span>}>
      {!f.n && !f.entrou ? <Empty icon="recibo" text="Nada anotado neste mês" /> : <>
        <div className="prev-v" style={{ color: f.sobrou < 0 ? 'var(--bad)' : 'var(--ok)' }}>{mes === atual ? f.sobrou < 0 ? 'Faltam ' : 'Sobram ' : f.sobrou < 0 ? 'Faltaram ' : 'Sobraram '}{brl(Math.abs(f.sobrou))}{mes === atual && <small className="muted"> até agora</small>}</div>
        <Conta l="Entrou" v={brl(f.entrou)} /><Conta l={<>Saiu {dif !== null && <small className="muted">{dif === 0 ? 'igual ao mês anterior' : `${Math.abs(dif)}% ${dif > 0 ? 'a mais' : 'a menos'} que no mês anterior`}</small>}</>} v={brl(f.saiu)} />{f.guardou !== 0 && <Conta l="Foi para envelopes" v={brl(f.guardou)} />}
        <ul className="fech">{f.caiu && <li>👏 {f.caiu.nome} caiu {brl(-f.caiu.dif)}</li>}{f.subiu && <li>👀 {f.subiu.nome} subiu {brl(f.subiu.dif)}</li>}{f.maior && <li>🧾 Maior gasto: {f.maior.descricao}, {brl(f.maior.valor)}</li>}{f.abertas.length > 0 && mes !== atual && <li>⚠️ {plural(f.abertas.length, 'conta ficou', 'contas ficaram')} sem marcar como paga: {f.abertas.slice(0, 3).map(v => v.c.nome).join(', ')}</li>}</ul>
        {f.estourou.map(x => <div key={x.id} className="so-este" style={{ alignItems: 'center' }}><span style={{ flex: 1 }}>{x.icone} {x.nome} passou {brl(x.passou)} do limite de {brl(x.limite)}</span><Btn variant="sm soft" onClick={() => abrir({ k: 'categoria', c: data.categorias.find(c => c.id === x.id), mes: somaMes(mes, 1) })}>Ajustar limite</Btn></div>)}
        {!f.estourou.length && data.categorias.some(c => c.orcamento) && <p className="muted" style={{ margin: 0 }}>Nenhum limite estourado 🎉</p>}</>}
    </Card>
    <button type="button" className="chip" style={{ justifySelf: 'start' }} onClick={() => abrir({ k: 'diaPagamento' })}>💰 Caiu o dinheiro? Organizar com o Gibi</button>
    <Card title="Saúde do dinheiro" sub={<b>{nota.nota} de 100</b>}>{nota.itens.map(i => <div key={i.nome} className="orc-l"><div className="row" style={{ justifyContent: 'space-between' }}><span>{i.nome}</span><span className="num muted">{Math.round(i.tem * i.vale)}/{i.vale}</span></div><Barra pct={i.tem * 100} cor="var(--accent)" /><small className="muted">{i.dica}</small></div>)}</Card>
    {vales.length > 0 && <Card title="Vale" sub="até a próxima recarga">{vales.map(v => <Conta key={v.c.id} l={<>{v.c.icone} {v.c.nome} <small className="muted">{brl(v.saldo)} até {fmt(v.ate)}{v.certo ? '' : ' (cadastre a recarga em Contas, A receber)'}</small></>} v={`${brl(v.porDia)} por dia`} />)}</Card>}
    <Card title="Reserva de emergência">
      {res.meses !== null ? <><div className="prev-v">{res.meses.toFixed(1).replace('.', ',')} {res.meses >= 2 ? 'meses' : 'mês'}</div><Barra pct={res.meses / 6 * 100} cor="var(--ok)" /><p className="muted" style={{ margin: '8px 0 0' }}>É quanto “{res.e!.nome}” cobre, gastando {brl(res.gasto)} por mês como você tem gastado. Seis meses dariam {brl(res.gasto * 6)}.</p></> : <p className="muted" style={{ margin: 0 }}>{res.e ? 'Com um mês inteiro de gastos anotado eu calculo quantos meses ela cobre.' : 'Escolha ou crie o envelope da sua reserva.'}</p>}
      {envelopesVivos(data).length > 0 ? <Campo rotulo="Envelope da reserva">{id => <select id={id} className="select" value={res.e?.id ?? ''} onChange={e => setSettings({ reservaId: e.target.value || undefined })}><option value="">Escolha…</option>{envelopesVivos(data).map(e => <option key={e.id} value={e.id}>{e.icone} {e.nome}</option>)}</select>}</Campo> : <Btn variant="sm soft" onClick={() => abrir({ k: 'envelope' })}>+ Envelope</Btn>}
    </Card>
    <Card title="Regra 50/30/20" sub={nomeMes(mes)}>
      {!r.base ? <p className="muted" style={{ margin: 0 }}>Preciso de alguma entrada neste mês para comparar.</p> : r.linhas.map(l => <div key={l.nome} className="orc-l"><div className="row" style={{ justifyContent: 'space-between' }}><span>{l.nome}</span><span className="num">{brl(l.v)} · {l.pct}% <small className="muted">ideal {l.alvo}%</small></span></div><Barra pct={l.pct} cor={(l.nome.startsWith('Sobrou') ? l.pct >= l.alvo : l.pct <= l.alvo) ? 'var(--ok)' : 'var(--warn)'} /></div>)}
      <button className="btn ghost sm" aria-expanded={edita} onClick={() => setEdita(!edita)}>O que é “preciso” para mim</button>
      {edita && <div className="row wrap">{raizes.map(c => { const on = ehPreciso(data, c); return <button key={c.id} className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => { const ja = raizes.filter(x => ehPreciso(data, x)).map(x => x.id); setSettings({ precisos: on ? ja.filter(x => x !== c.id) : [...ja, c.id] }) }}>{c.icone} {c.nome}</button> })}</div>}
    </Card></>
}

function Dividas() {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), [extra, setExtra] = useState(0)
  const eu = data.dividas.filter(x => x.quem === 'eu'), outro = data.dividas.filter(x => x.quem === 'outro'), alvos = eu.map(x => ({ id: x.id, nome: x.nome, saldo: devido(data, x), juros: x.juros ?? 0, parcela: x.parcela ?? 0 })).filter(x => x.saldo > 0), semParcela = alvos.some(a => !a.parcela)
  const j = quitarDividas(alvos, extra, 'juros'), m = quitarDividas(alvos, extra, 'menor'), quando = (n: number) => { const x = somaMes(mesDe(today()), n); return `${nomeMes(x).slice(0, 3).toLowerCase()}/${x.slice(2, 4)}` }
  const Linha = ({ x }: { x: Divida }) => { const pago = pagoDa(data, x), resta = devido(data, x); return <div className="orc-l"><div className="row"><button className="link" style={{ flex: 1, textAlign: 'left' }} onClick={() => abrir({ k: 'divida', x })}><b>{x.nome}</b></button><b className="num">{resta ? brl(resta) : 'quitada ✓'}</b>{resta > 0 && <Btn variant="sm soft" onClick={() => abrir({ k: 'pagarDivida', x })}>{x.quem === 'eu' ? 'Pagar' : 'Recebi'}</Btn>}</div><Barra pct={x.total ? pago / x.total * 100 : 0} cor="var(--ok)" /><small className="muted">{brl(pago)} de {brl(x.total)}{x.parcela && resta ? ` · faltam ${plural(Math.ceil(resta / x.parcela), 'parcela', 'parcelas')} de ${brl(x.parcela)}` : ''}{x.juros ? ` · ${pc(x.juros)} ao mês` : ''}</small></div> }
  return <>
    <Card title="O que eu devo" sub={eu.length ? brl(alvos.reduce((s, x) => s + x.saldo, 0)) : ''}>{eu.length ? eu.map(x => <Linha key={x.id} x={x} />) : <p className="muted" style={{ margin: 0 }}>Empréstimo, financiamento, dinheiro de um amigo… A fatura do cartão já é cuidada em Contas.</p>}<Btn variant="sm soft" onClick={() => abrir({ k: 'divida', quem: 'eu' })}>+ Dívida</Btn></Card>
    <Card title="O que me devem" sub={outro.length ? brl(outro.reduce((s, x) => s + devido(data, x), 0)) : ''}>{outro.map(x => <Linha key={x.id} x={x} />)}<Btn variant="sm soft" onClick={() => abrir({ k: 'divida', quem: 'outro' })}>+ Alguém me deve</Btn></Card>
    {alvos.length > 0 && <Card title="Plano para quitar"><Campo rotulo="Quanto a mais dá para pôr por mês?">{id => <CampoValor id={id} valor={extra} onChange={setExtra} />}</Campo>
      {semParcela && <p className="muted" style={{ margin: 0 }}>Ponha a parcela de cada dívida para o plano ficar certo.</p>}
      {j.meses === null ? <p className="erro">Do jeito que está, os juros crescem mais rápido que os pagamentos. Aumente o valor por mês ou negocie a taxa.</p> : <>{j.fim.map((f, k) => <Conta key={f.id} l={`${k + 1}. ${f.nome}`} v={`acaba em ${quando(f.mes)}`} />)}<Conta l="Juros até o fim" v={brl(j.juros)} forte />
        <p className="muted" style={{ margin: 0 }}>Nessa ordem, o dinheiro a mais vai primeiro para a dívida de juros mais altos{m.meses !== null && m.juros > j.juros ? `. Começar pela menor custaria ${brl(m.juros - j.juros)} a mais` : ''}.</p></>}</Card>}</>
}

function Simular() {
  const { data } = useStore(), brl = useBrl()
  const [tem, setTem] = useState(0), [pm, setPm] = useState(20000), [taxa, setTaxa] = useLembrado<string>('sim.taxa', ''), [anos, setAnos] = useState('5'), [meta, setMeta] = useState(0), n = Math.min(720, Math.round(num(anos) * 12)), f = futuro(tem, pm, num(taxa), n)
  const [preco, setPreco] = useState(0), [ent, setEnt] = useState(0), [jm, setJm] = useState(''), [np, setNp] = useState('48'), k = Math.min(600, Math.round(num(np))), parc = parcelaPrice(Math.max(0, preco - ent), num(jm), k), renda = data.compromissos.filter(c => c.direcao === 'receber' && c.repete === 'mensal' && !c.pausado).reduce((s, c) => s + c.valor, 0)
  const [cdi, setCdi] = useLembrado<string>('sim.cdi', ''), [dias, setDias] = useState('365'), [cdb, setCdb] = useState('100'), [lci, setLci] = useState('85'), dd = Math.max(1, num(dias)), a = liquido(num(cdb), num(cdi), dd, false), b = liquido(num(lci), num(cdi), dd, true)
  return <>
    <Card title="Guardando por mês, chego a quanto?"><div className="duas"><Campo rotulo="Já tenho">{id => <CampoValor id={id} valor={tem} onChange={setTem} />}</Campo><Campo rotulo="Por mês">{id => <CampoValor id={id} valor={pm} onChange={setPm} />}</Campo></div>
      <div className="duas"><Numero rotulo="Rende % ao ano" valor={taxa} onChange={setTaxa} dica="Taxa que você espera, já sem imposto." /><Numero rotulo="Por quantos anos" valor={anos} onChange={setAnos} /></div>
      <div className="prev-v">{brl(f)}</div><Conta l="Saiu do seu bolso" v={brl(tem + pm * n)} /><Conta l="Rendimento" v={brl(f - tem - pm * n)} />
      <Campo rotulo="Ou: quero chegar a">{id => <CampoValor id={id} valor={meta} onChange={setMeta} />}</Campo>{meta > 0 && n > 0 && <Conta l="Precisa guardar por mês" v={brl(aportePara(meta, tem, num(taxa), n))} forte />}</Card>
    <Card title="Financiamento" sub="parcela fixa (Price)"><div className="duas"><Campo rotulo="Preço">{id => <CampoValor id={id} valor={preco} onChange={setPreco} />}</Campo><Campo rotulo="Entrada">{id => <CampoValor id={id} valor={ent} onChange={setEnt} />}</Campo></div>
      <div className="duas"><Numero rotulo="Juros % ao mês" valor={jm} onChange={setJm} dica="Use o CET do contrato, que inclui taxas e seguro." /><Numero rotulo="Parcelas" valor={np} onChange={setNp} /></div>
      {preco > ent && k > 0 && <><div className="prev-v">{k}x de {brl(parc)}</div><Conta l="Total pago" v={brl(ent + parc * k)} /><Conta l="Só de juros" v={brl(Math.max(0, ent + parc * k - preco))} />{renda > 0 && <Conta l="Aperto no mês" v={`${Math.round(parc / renda * 100)}% do que entra`} forte />}{mediaMensal(data) > 0 && renda > 0 && parc > renda - mediaMensal(data) && <p className="erro">Com os seus gastos de hoje, essa parcela não cabe no mês.</p>}</>}</Card>
    <Card title="CDB ou LCI?" sub="já com o imposto"><div className="duas"><Numero rotulo="CDI % ao ano hoje" valor={cdi} onChange={setCdi} dica="Aparece no app do banco ou da corretora." /><Numero rotulo="Por quantos dias" valor={dias} onChange={setDias} /></div>
      <div className="duas"><Numero rotulo="CDB ou Tesouro Selic, % do CDI" valor={cdb} onChange={setCdb} /><Numero rotulo="LCI ou LCA, % do CDI" valor={lci} onChange={setLci} /></div>
      {num(cdi) > 0 && <><Conta l={`CDB, menos ${pc(impostoRF(dd))} de imposto`} v={pc(a)} forte={a >= b} /><Conta l="LCI ou LCA, sem imposto" v={pc(b)} forte={b > a} /></>}<p className="muted" style={{ margin: 0 }}>Nesse prazo, uma LCI de {pc(num(lci))} do CDI empata com um CDB de {pc(empata(num(lci), dd))}. Em menos de 30 dias ainda tem IOF no CDB, que não está nesta conta.</p></Card>
    <p className="muted">São contas de comparação, com as taxas que você digitou. {num(taxa) > 0 && `${pc(num(taxa))} ao ano dá ${pc(taxaMes(num(taxa)))} ao mês.`}</p></>
}
