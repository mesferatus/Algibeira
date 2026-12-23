/* Todas as janelas de criar e editar. Qualquer tela abre com: const { abrir } = useEditores(); abrir({ k: 'lancar' }) */
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Categoria, Compromisso, Conta, Envelope, Investimento, ItemCompra, Lancamento, Lista, TipoConta, TipoInvest } from '../lib/types'
import { contaPadrao, useStore, useBrl } from '../lib/store'
import { uid } from '../lib/padrao'
import { comAporte, comPonto, falta, noEnvelope, pontoEm, saldoConta, type Vencimento } from '../lib/contas'
import { SECOES, lerItem, norm, secaoDe, totalLista, ultimaCompra } from '../lib/mercado'
import { fmt, today } from '../lib/date'
import { play } from '../lib/sound'
import { Btn, Modal, Seg } from './ui'
import { Campo, CampoValor, EscolheCategoria, EscolheConta, EscolheCor, CORES, emArvore } from './campos'
import { gibiFaz } from './Gibi'
import { confirmar } from './Dialogo'
import { TIPOS_CONTA, TIPOS_INVEST } from '../lib/nomes'

export type Janela =
  | { k: 'lancar'; tipo?: Lancamento['tipo']; lanc?: Lancamento; pre?: Partial<Lancamento>; /** desejo que vira gasto ao salvar */ item?: ItemCompra }
  | { k: 'compromisso'; c?: Compromisso; pre?: Partial<Compromisso> }
  | { k: 'pagar'; v: Vencimento }
  | { k: 'envelope'; e?: Envelope }
  | { k: 'mover'; e: Envelope; tira?: boolean }
  | { k: 'dividir'; v: Vencimento }
  | { k: 'item'; lista: Lista; i?: ItemCompra }
  | { k: 'terminar' }
  | { k: 'invest'; i?: Investimento }
  | { k: 'aporte'; i: Investimento }
  | { k: 'conta'; c?: Conta }
  | { k: 'categoria'; c?: Categoria; tipo?: Categoria['tipo'] }
const Ctx = createContext<{ abrir: (j: Janela) => void }>(null!)
export const useEditores = () => useContext(Ctx)

export function EditoresProvider({ children }: { children: ReactNode }) {
  const [j, setJ] = useState<Janela | null>(null), [n, setN] = useState(0), [aberto, setAberto] = useState(false)
  const abrir = useCallback((x: Janela) => { setJ(x); setN(v => v + 1); setAberto(true) }, [])
  const fechar = useCallback(() => setAberto(false), [])
  const api = useMemo(() => ({ abrir }), [abrir])
  const p = { aberto, fechar }
  return <Ctx.Provider value={api}>{children}
    {j?.k === 'lancar' && <Lancar key={n} {...p} j={j} />}
    {j?.k === 'compromisso' && <EdCompromisso key={n} {...p} j={j} />}
    {j?.k === 'pagar' && <Pagar key={n} {...p} v={j.v} />}
    {j?.k === 'envelope' && <EdEnvelope key={n} {...p} e={j.e} />}
    {j?.k === 'mover' && <Mover key={n} {...p} e={j.e} tira={j.tira} />}
    {j?.k === 'dividir' && <Dividir key={n} {...p} v={j.v} />}
    {j?.k === 'item' && <EdItem key={n} {...p} lista={j.lista} i={j.i} />}
    {j?.k === 'terminar' && <Terminar key={n} {...p} />}
    {j?.k === 'invest' && <EdInvest key={n} {...p} i={j.i} />}
    {j?.k === 'aporte' && <Aporte key={n} {...p} i={j.i} />}
    {j?.k === 'conta' && <EdConta key={n} {...p} c={j.c} />}
    {j?.k === 'categoria' && <EdCategoria key={n} {...p} c={j.c} tipo={j.tipo} />}
  </Ctx.Provider>
}
type P = { aberto: boolean; fechar: () => void }
const Pe = ({ apagar, ok = 'Salvar', pode = true, onOk }: { apagar?: () => void; ok?: string; pode?: boolean; onOk: () => void }) => <>
  {apagar && <Btn variant="ghost" style={{ color: 'var(--bad)', marginRight: 'auto' }} onClick={apagar}>Apagar</Btn>}
  <Btn variant="primary" disabled={!pode} onClick={onOk}>{ok}</Btn></>

/** Lançar em 2 toques: valor → categoria, e já salvou. Os detalhes são opcionais. */
function Lancar({ aberto, fechar, j }: P & { j: Extract<Janela, { k: 'lancar' }> }) {
  const { data, salvar, mudar, apagar, toast } = useStore(), l = j.lanc, base = { ...j.pre, ...l }
  const [tipo, setTipo] = useState<Lancamento['tipo']>(base.tipo ?? j.tipo ?? 'gasto')
  const [valor, setValor] = useState(base.valor ?? 0), [desc, setDesc] = useState(base.descricao ?? ''), [dia, setDia] = useState(base.data ?? today())
  const [conta, setConta] = useState(base.contaId ?? contaPadrao(data)), [para, setPara] = useState(base.paraContaId ?? '')
  const [cat, setCat] = useState<string | undefined>(base.categoriaId)
  const [mais, setMais] = useState(!!l || !!j.item)
  const rapido = !mais && tipo !== 'transferencia'
  // as que você mais usa vêm primeiro
  const cats = useMemo(() => {
    const uso = new Map<string, number>(); data.lancamentos.slice(-200).forEach(x => x.categoriaId && uso.set(x.categoriaId, (uso.get(x.categoriaId) ?? 0) + 1))
    return emArvore(data.categorias, tipo === 'entrada' ? 'entrada' : 'gasto').map((c, i) => ({ c, i })).sort((a, b) => (uso.get(b.c.id) ?? 0) - (uso.get(a.c.id) ?? 0) || a.i - b.i).map(x => x.c)
  }, [data.categorias, data.lancamentos, tipo])
  const pode = valor > 0 && (tipo !== 'transferencia' || (!!para && para !== conta))
  const gravar = (categoriaId = cat) => {
    if (!pode) { toast(valor ? 'Escolha para qual conta vai' : 'Digite o valor primeiro'); return }
    const nome = data.categorias.find(c => c.id === categoriaId)?.nome
    const novo: Lancamento = { id: uid(), criadoEm: new Date().toISOString(), ...l, tipo, valor, data: dia, contaId: conta, descricao: desc.trim() || nome || (tipo === 'entrada' ? 'Entrada' : tipo === 'gasto' ? 'Gasto' : 'Transferência'),
      categoriaId: tipo === 'transferencia' ? undefined : categoriaId, paraContaId: tipo === 'transferencia' ? para : undefined }
    if (l) { salvar('lancamentos', novo); toast('Salvo ✓') }
    else mudar(d => ({ ...d, lancamentos: [...d.lancamentos, novo], ...(j.item ? { itens: d.itens.filter(x => x.id !== j.item!.id), compras: [...d.compras, { id: uid(), nome: j.item.nome, data: dia, preco: valor }] } : {}) }), tipo === 'gasto' ? 'Gasto anotado ✓' : tipo === 'entrada' ? 'Entrada anotada ✓' : 'Transferência anotada ✓')
    if (!l && tipo !== 'transferencia') gibiFaz(tipo === 'gasto' ? 'gastar' : 'guardar')
    fechar()
  }
  // pagamento de conta, compra da carteira: tipo e destino ficam presos, senão a conta perde o par
  const preso = !!(l?.compromissoId || l?.investimentoId)
  return <Modal open={aberto} onClose={fechar} title={l ? 'Editar lançamento' : j.item ? `Comprei: ${j.item.nome}` : 'Novo lançamento'}
    footer={rapido ? undefined : <Pe pode={pode} onOk={() => gravar()} apagar={l && (() => { apagar('lancamentos', l.id, `"${l.descricao}" apagado`); fechar() })} />}>
    {!preso && !j.item && <Seg value={tipo} onChange={v => { setTipo(v); setCat(undefined) }} options={[{ v: 'gasto', l: 'Gasto' }, { v: 'entrada', l: 'Entrada' }, { v: 'transferencia', l: 'Transferência' }]} />}
    {l?.investimentoId ? <p className="muted">Movimento da carteira. Para mudar o valor, apague este e lance de novo: o investimento se ajusta junto.</p>
      : <CampoValor grande autoFocus valor={valor} onChange={setValor} rotulo="Valor" />}
    {tipo !== 'transferencia' && <div><div className="qa-sec">{rapido ? 'Toque na categoria para salvar' : 'Categoria'}</div>
      <div className="cats">{cats.map(c => <button type="button" key={c.id} className={`cat-b ${cat === c.id && !rapido ? 'on' : ''}`} aria-pressed={rapido ? undefined : cat === c.id} style={{ '--c': c.cor } as React.CSSProperties} onClick={() => rapido ? gravar(c.id) : setCat(c.id)}><span aria-hidden>{c.icone}</span>{c.nome}</button>)}</div></div>}
    {rapido ? <button type="button" className="btn ghost sm" onClick={() => setMais(true)}>Hoje · {data.contas.find(c => c.id === conta)?.nome} · mudar detalhes</button> : !l?.investimentoId && <>
      <Campo rotulo="Descrição">{id => <input id={id} className="input" value={desc} onChange={e => setDesc(e.target.value)} placeholder="Opcional" />}</Campo>
      <div className="duas">
        <Campo rotulo="Data">{id => <input id={id} type="date" className="input" value={dia} onChange={e => setDia(e.target.value || today())} />}</Campo>
        <Campo rotulo={tipo === 'entrada' ? 'Entrou em' : tipo === 'gasto' ? 'Saiu de' : 'De'}>{id => <EscolheConta id={id} d={data} valor={conta} onChange={setConta} />}</Campo>
      </div>
      {tipo === 'transferencia' && <Campo rotulo="Para" dica="Pagar a fatura do cartão também é transferência: da conta para o cartão.">{id => <EscolheConta id={id} d={data} valor={para} onChange={setPara} vazio="Escolha…" filtro={c => c.id !== conta} />}</Campo>}
    </>}
  </Modal>
}

function EdCompromisso({ aberto, fechar, j }: P & { j: Extract<Janela, { k: 'compromisso' }> }) {
  const { data, salvar, apagar, toast } = useStore(), c = j.c
  const [f, setF] = useState<Partial<Compromisso>>({ direcao: 'pagar', repete: 'mensal', inicio: today(), valor: 0, nome: '', contaId: contaPadrao(data), ...j.pre, ...c })
  const m = (x: Partial<Compromisso>) => setF(v => ({ ...v, ...x })), pagar = f.direcao === 'pagar'
  const cartoes = data.contas.filter(x => x.tipo === 'cartao' && !x.arquivada)
  const ok = () => { salvar('compromissos', { ...f, nome: f.nome!.trim(), envelopeId: f.envelopeId || undefined, cartaoId: (pagar && f.cartaoId) || undefined, categoriaId: f.categoriaId || undefined, fim: f.fim || undefined }); toast(c ? 'Salvo ✓' : pagar ? 'Conta criada ✓' : 'Recebimento criado ✓'); fechar() }
  return <Modal open={aberto} onClose={fechar} title={c ? 'Editar' : pagar ? 'Nova conta a pagar' : 'Novo recebimento'}
    footer={<Pe pode={!!f.nome?.trim() && !!f.valor} onOk={ok} apagar={c && (() => { apagar('compromissos', c.id, `"${c.nome}" apagado (os pagamentos já feitos continuam)`); fechar() })} />}>
    <Campo rotulo="Nome">{id => <input id={id} className="input" autoFocus={!c} value={f.nome} onChange={e => m({ nome: e.target.value })} placeholder={pagar ? 'ex.: Internet' : 'ex.: Salário'} />}</Campo>
    <div className="duas">
      <Campo rotulo="Valor">{id => <CampoValor id={id} valor={f.valor ?? 0} onChange={valor => m({ valor })} />}</Campo>
      <Campo rotulo={f.repete === 'unica' ? 'Data' : pagar ? 'Primeiro vencimento' : 'Primeira data'}>{id => <input id={id} type="date" className="input" value={f.inicio} onChange={e => m({ inicio: e.target.value || today() })} />}</Campo>
    </div>
    <div className="duas">
      <Campo rotulo="Repete">{id => <select id={id} className="select" value={f.repete} onChange={e => m({ repete: e.target.value as Compromisso['repete'] })}><option value="mensal">Todo mês</option><option value="anual">Todo ano</option><option value="unica">Só uma vez</option></select>}</Campo>
      <Campo rotulo={pagar ? 'Sai de' : 'Entra em'}>{id => <EscolheConta id={id} d={data} valor={f.contaId} onChange={contaId => m({ contaId })} filtro={x => x.id !== f.cartaoId} />}</Campo>
    </div>
    {!(pagar && f.cartaoId) && <Campo rotulo="Categoria">{id => <EscolheCategoria id={id} d={data} tipo={pagar ? 'gasto' : 'entrada'} valor={f.categoriaId} onChange={categoriaId => m({ categoriaId })} />}</Campo>}
    {pagar && cartoes.length > 0 && <Campo rotulo="É a fatura de um cartão?" dica={f.cartaoId ? 'Ao pagar, o dinheiro vai da conta para o cartão e não conta como gasto de novo.' : undefined}>{id => <EscolheConta id={id} d={data} valor={f.cartaoId} onChange={cartaoId => m({ cartaoId })} vazio="Não" filtro={x => x.tipo === 'cartao'} />}</Campo>}
    {pagar && data.envelopes.length > 0 && <Campo rotulo="Já separo dinheiro num envelope" dica={f.envelopeId ? 'A conta mostra quanto falta separar e, ao pagar, usa o envelope.' : undefined}>{id => <select id={id} className="select" value={f.envelopeId ?? ''} onChange={e => m({ envelopeId: e.target.value })}><option value="">Não</option>{data.envelopes.map(e => <option key={e.id} value={e.id}>{e.icone} {e.nome}</option>)}</select>}</Campo>}
    {pagar && f.repete !== 'unica' && <label className="marca"><input type="checkbox" checked={!!f.assinatura} onChange={e => m({ assinatura: e.target.checked })} /> É uma assinatura (entra na soma por mês e por ano)</label>}
    {f.repete !== 'unica' && <Campo rotulo="Termina em (opcional)">{id => <input id={id} type="date" className="input" value={f.fim ?? ''} onChange={e => m({ fim: e.target.value })} />}</Campo>}
  </Modal>
}

function Pagar({ aberto, fechar, v }: P & { v: Vencimento }) {
  const { data, pagar } = useStore(), brl = useBrl(), c = v.c, paga = c.direcao === 'pagar'
  const [valor, setValor] = useState(c.valor), [dia, setDia] = useState(today()), [conta, setConta] = useState(c.contaId ?? contaPadrao(data))
  const guardado = c.envelopeId ? Math.max(0, noEnvelope(data, c.envelopeId)) : 0, env = data.envelopes.find(e => e.id === c.envelopeId)
  const div = paga ? [] : data.divisoes.find(x => x.id === `${c.id}:${v.ref}`)?.itens.filter(i => i.valor) ?? []
  return <Modal open={aberto} onClose={fechar} title={`${paga ? 'Pagar' : 'Receber'} ${c.nome}`} footer={<Pe ok={paga ? 'Marcar como paga' : 'Já recebi'} pode={valor > 0} onOk={() => { pagar(v, valor, conta, dia); play('chime'); gibiFaz(paga ? 'gastar' : 'guardar'); fechar() }} />}>
    <CampoValor grande autoFocus valor={valor} onChange={setValor} rotulo="Valor" />
    <div className="duas">
      <Campo rotulo={paga ? 'Paga em' : 'Recebido em'}>{id => <input id={id} type="date" className="input" value={dia} onChange={e => setDia(e.target.value || today())} />}</Campo>
      <Campo rotulo={paga ? 'Saiu de' : 'Entrou em'}>{id => <EscolheConta id={id} d={data} valor={conta} onChange={setConta} filtro={x => x.id !== c.cartaoId} />}</Campo>
    </div>
    {env && <p className="muted">{env.icone} O envelope {env.nome} tem {brl(guardado)}.{guardado < valor ? ` Os outros ${brl(valor - guardado)} saem do dinheiro livre.` : ' Dá para cobrir tudo.'}</p>}
    {div.length > 0 && <p className="muted">Ao confirmar, já separo: {div.map(i => `${brl(i.valor)} em ${data.envelopes.find(e => e.id === i.envelopeId)?.nome}`).join(', ')}.</p>}
  </Modal>
}

function EdEnvelope({ aberto, fechar, e }: P & { e?: Envelope }) {
  const { data, mudar, apagar, toast } = useStore()
  const [f, setF] = useState<Partial<Envelope>>({ nome: '', icone: '🎯', cor: CORES[data.envelopes.length % CORES.length], ...e }), [ja, setJa] = useState(0)
  const m = (x: Partial<Envelope>) => setF(v => ({ ...v, ...x }))
  const ok = () => {
    const id = e?.id ?? uid(), n = { ...f, id, nome: f.nome!.trim(), meta: f.meta || undefined, prazo: f.prazo || undefined } as Envelope
    mudar(d => ({ ...d, envelopes: e ? d.envelopes.map(x => x.id === id ? n : x) : [...d.envelopes, n], movs: ja ? [...d.movs, { id: uid(), envelopeId: id, valor: ja, data: today() }] : d.movs })); toast('Envelope salvo ✓'); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title={e ? 'Editar envelope' : 'Novo envelope'} footer={<Pe pode={!!f.nome?.trim()} onOk={ok} apagar={e && (async () => { if (await confirmar(`Apagar o envelope "${e.nome}"? O dinheiro continua nas suas contas e volta a ser livre.`, { ok: 'Apagar', perigo: true })) { apagar('envelopes', e.id, 'Envelope apagado'); fechar() } })} />}>
    <div className="nome-ico"><Campo rotulo="Ícone">{id => <input id={id} className="input" value={f.icone} onChange={x => m({ icone: x.target.value })} maxLength={8} />}</Campo>
      <Campo rotulo="Nome">{id => <input id={id} className="input" autoFocus={!e} value={f.nome} onChange={x => m({ nome: x.target.value })} placeholder="ex.: Reserva de emergência" />}</Campo></div>
    <EscolheCor valor={f.cor!} onChange={cor => m({ cor })} />
    <div className="duas"><Campo rotulo="Meta (opcional)">{id => <CampoValor id={id} valor={f.meta ?? 0} onChange={meta => m({ meta })} />}</Campo>
      <Campo rotulo="Até quando (opcional)">{id => <input id={id} type="date" className="input" value={f.prazo ?? ''} onChange={x => m({ prazo: x.target.value })} />}</Campo></div>
    {!e && <Campo rotulo="Já tem quanto guardado?" dica="Esse dinheiro continua na sua conta, só deixa de aparecer como livre.">{id => <CampoValor id={id} valor={ja} onChange={setJa} />}</Campo>}
  </Modal>
}

function Mover({ aberto, fechar, e, tira }: P & { e: Envelope; tira?: boolean }) {
  const { data, mudar } = useStore(), brl = useBrl(), tem = noEnvelope(data, e.id)
  const [v, setV] = useState(0), demais = !!tira && v > tem
  return <Modal open={aberto} onClose={fechar} title={`${tira ? 'Tirar de' : 'Guardar em'} ${e.nome}`} footer={<Pe ok={tira ? 'Tirar' : 'Guardar'} pode={v > 0 && !demais} onOk={() => {
    mudar(d => ({ ...d, movs: [...d.movs, { id: uid(), envelopeId: e.id, valor: tira ? -v : v, data: today() }] }), tira ? `${brl(v)} voltou a ser livre` : `${brl(v)} em ${e.nome} ✓`); if (!tira) gibiFaz(e.meta && tem + v >= e.meta && tem < e.meta ? 'festa' : 'guardar'); fechar() }} />}>
    <CampoValor grande autoFocus valor={v} onChange={setV} rotulo="Valor" />
    <p className={demais ? 'erro' : 'muted'}>Hoje tem {brl(tem)}{e.meta && !tira && tem < e.meta ? `. Faltam ${brl(e.meta - tem)} para a meta` : ''}.</p>
  </Modal>
}

/** Divide um recebimento entre os envelopes; o que sobrar é livre. */
function Dividir({ aberto, fechar, v }: P & { v: Vencimento }) {
  const { data, mudar, toast } = useStore(), brl = useBrl(), id = `${v.c.id}:${v.ref}`
  const [q, setQ] = useState<Record<string, number>>(() => Object.fromEntries((data.divisoes.find(x => x.id === id)?.itens ?? []).map(i => [i.envelopeId, i.valor])))
  const [todos, setTodos] = useState(false)
  const total = Object.values(q).reduce((a, b) => a + b, 0), sobra = v.c.valor - total
  const ok = () => {
    const itens = Object.entries(q).filter(([, x]) => x > 0).map(([envelopeId, valor]) => ({ envelopeId, valor }))
    mudar(d => {
      // "repetir": vale para este recebimento e para os próximos 11 meses do mesmo compromisso
      const refs = todos && v.c.repete === 'mensal' ? proximas(v.ref, Number(v.c.inicio.slice(8))) : [v.ref], ids = refs.map(r => `${v.c.id}:${r}`)
      return { ...d, divisoes: [...d.divisoes.filter(x => !ids.includes(x.id)), ...ids.map(i => ({ id: i, itens }))] }
    }); toast('Divisão salva ✓'); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title={`Dividir ${v.c.nome} · ${fmt(v.ref)}`} footer={<Pe onOk={ok} />}>
    <p className="muted" style={{ margin: 0 }}>Recebe {brl(v.c.valor)}. As contas do período já são descontadas no plano; aqui você escolhe quanto vai para cada envelope.</p>
    {data.envelopes.map(e => { const c = data.compromissos.find(x => x.envelopeId === e.id && x.direcao === 'pagar'), f = c ? falta(data, c) : 0
      return <Campo key={e.id} rotulo={`${e.icone} ${e.nome}${f ? ` · falta ${brl(f)}` : ''}`}>{i => <CampoValor id={i} valor={q[e.id] ?? 0} onChange={x => setQ(o => ({ ...o, [e.id]: x }))} />}</Campo> })}
    {v.c.repete === 'mensal' && <label className="marca"><input type="checkbox" checked={todos} onChange={e => setTodos(e.target.checked)} /> Repetir esta divisão nos próximos 12 meses</label>}
    <p className={sobra < 0 ? 'erro' : ''}><b>{sobra < 0 ? `Passou ${brl(-sobra)} do valor` : `Sobra ${brl(sobra)} antes das contas`}</b></p>
  </Modal>
}
const proximas = (ref: string, dia: number) => Array.from({ length: 12 }, (_, i) => { const [y, m] = ref.split('-').map(Number), u = new Date(y, m + i, 0); return `${u.getFullYear()}-${String(u.getMonth() + 1).padStart(2, '0')}-${String(Math.min(dia, u.getDate())).padStart(2, '0')}` })

const NOMES_LISTA: Record<Lista, string> = { urgentes: 'Urgentes', mercado: 'Mercado', desejos: 'Desejos' }
function EdItem({ aberto, fechar, lista, i }: P & { lista: Lista; i?: ItemCompra }) {
  const { data, salvar, apagar, toast } = useStore(), brl = useBrl()
  const [f, setF] = useState<Partial<ItemCompra>>({ lista, nome: '', ...i }), m = (x: Partial<ItemCompra>) => setF(v => ({ ...v, ...x }))
  const ult = f.nome ? ultimaCompra(data.compras, f.nome) : undefined, l = f.lista!
  const ok = () => {
    const lido = i ? { nome: f.nome!.trim() } : lerItem(f.nome!), link = f.link?.trim()
    salvar('itens', { criadoEm: new Date().toISOString(), ...f, ...lido, secao: f.secao || (l === 'mercado' ? secaoDe(lido.nome) : undefined), prazo: f.prazo || undefined, link: link ? (/^https?:\/\//i.test(link) ? link : `https://${link}`) : undefined, envelopeId: f.envelopeId || undefined, preco: f.preco || undefined })
    toast(i ? 'Salvo ✓' : `${lido.nome} na lista ${NOMES_LISTA[l].toLowerCase()} ✓`); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title={i ? 'Editar item' : 'Novo item'} footer={<Pe pode={!!f.nome?.trim()} onOk={ok} apagar={i && (() => { apagar('itens', i.id, `"${i.nome}" saiu da lista`); fechar() })} />}>
    <Seg value={l} onChange={v => m({ lista: v })} options={(['urgentes', 'mercado', 'desejos'] as const).map(v => ({ v, l: NOMES_LISTA[v] }))} />
    <Campo rotulo="O que é?" dica={l === 'mercado' && !i ? 'Pode escrever a quantidade junto: "2 kg batata".' : undefined}>{id => <input id={id} className="input" autoFocus value={f.nome} onChange={e => m({ nome: e.target.value })} onKeyDown={e => { if (e.key === 'Enter' && f.nome?.trim()) ok() }} />}</Campo>
    {l === 'mercado' && <div className="tres-c">
      <Campo rotulo="Quantidade">{id => <input id={id} className="input" type="number" min={0} step="any" value={f.qtd ?? ''} onChange={e => m({ qtd: Number(e.target.value) || undefined })} />}</Campo>
      <Campo rotulo="Unidade">{id => <select id={id} className="select" value={f.un ?? 'un'} onChange={e => m({ un: e.target.value })}>{['un', 'kg', 'g', 'l', 'ml', 'pct', 'cx', 'dz'].map(u => <option key={u}>{u}</option>)}</select>}</Campo>
      <Campo rotulo="Seção">{id => <select id={id} className="select" value={f.secao ?? ''} onChange={e => m({ secao: e.target.value })}><option value="">Automática</option>{SECOES.map(s => <option key={s.nome} value={s.nome}>{s.icone} {s.nome}</option>)}</select>}</Campo></div>}
    <Campo rotulo={l === 'mercado' ? 'Preço por unidade' : 'Preço'} dica={ult ? `Da última vez: ${brl(ult.preco!)}${ult.loja ? ` em ${ult.loja}` : ''}, ${fmt(ult.data)}` : undefined}>{id => <CampoValor id={id} valor={f.preco ?? 0} onChange={preco => m({ preco })} />}</Campo>
    {l === 'urgentes' && <Campo rotulo="Até quando? (opcional)">{id => <input id={id} type="date" className="input" value={f.prazo ?? ''} onChange={e => m({ prazo: e.target.value })} />}</Campo>}
    {l === 'desejos' && <>
      <Campo rotulo="Link da loja">{id => <input id={id} className="input" inputMode="url" value={f.link ?? ''} onChange={e => m({ link: e.target.value })} placeholder="https://" />}</Campo>
      <div className="duas"><Campo rotulo="Prioridade">{id => <select id={id} className="select" value={f.prioridade ?? 'media'} onChange={e => m({ prioridade: e.target.value as ItemCompra['prioridade'] })}><option value="alta">Alta</option><option value="media">Média</option><option value="baixa">Baixa</option></select>}</Campo>
        <Campo rotulo="Guardando num envelope">{id => <select id={id} className="select" value={f.envelopeId ?? ''} onChange={e => m({ envelopeId: e.target.value })}><option value="">Não</option>{data.envelopes.map(e => <option key={e.id} value={e.id}>{e.icone} {e.nome}</option>)}</select>}</Campo></div></>}
  </Modal>
}

/** Fim da compra do mercado: o total vira um gasto e os preços ficam guardados para a próxima. */
function Terminar({ aberto, fechar }: P) {
  const { data, mudar } = useStore(), feitos = data.itens.filter(i => i.lista === 'mercado' && i.feito)
  const [valor, setValor] = useState(() => totalLista(feitos)), [loja, setLoja] = useState(() => data.compras.filter(c => c.loja).at(-1)?.loja ?? ''), [conta, setConta] = useState(contaPadrao(data))
  const ok = () => {
    const dia = today(), ids = new Set(feitos.map(i => i.id))
    mudar(d => ({ ...d, itens: d.itens.filter(i => !ids.has(i.id)),
      compras: [...d.compras, ...feitos.map(i => ({ id: uid(), nome: i.nome, data: dia, preco: i.preco, loja: loja.trim() || undefined, secao: i.secao, un: i.un }))],
      lancamentos: [...d.lancamentos, { id: uid(), tipo: 'gasto' as const, valor, data: dia, descricao: loja.trim() || 'Mercado', contaId: conta, categoriaId: d.categorias.some(c => c.id === 'mercado') ? 'mercado' : undefined, criadoEm: new Date().toISOString() }] }), 'Compra terminada: virou gasto em Mercado ✓')
    play('coin'); gibiFaz('gastar'); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title="Terminar compra" footer={<Pe ok="Lançar gasto" pode={valor > 0} onOk={ok} />}>
    <CampoValor grande autoFocus valor={valor} onChange={setValor} rotulo="Total da compra" />
    <p className="muted" style={{ margin: 0 }}>{feitos.length} {feitos.length === 1 ? 'item marcado' : 'itens marcados'}. Confira o total com o da nota: a soma usa só os itens com preço.</p>
    <div className="duas"><Campo rotulo="Onde foi?">{id => <input id={id} className="input" value={loja} onChange={e => setLoja(e.target.value)} placeholder="Nome do mercado" />}</Campo>
      <Campo rotulo="Saiu de">{id => <EscolheConta id={id} d={data} valor={conta} onChange={setConta} />}</Campo></div>
  </Modal>
}

function EdInvest({ aberto, fechar, i }: P & { i?: Investimento }) {
  const { salvar, apagar, toast } = useStore(), p = i ? pontoEm(i, '9999-12-31') : undefined
  const [f, setF] = useState<Partial<Investimento>>({ nome: '', tipo: 'cdb', ...i }), m = (x: Partial<Investimento>) => setF(v => ({ ...v, ...x }))
  const [apl, setApl] = useState(p?.aplicado ?? 0), [at, setAt] = useState(p?.atual ?? 0)
  const ok = () => {
    const b = { ...f, nome: f.nome!.trim(), vencimento: f.vencimento || undefined, hist: i?.hist ?? [], id: i?.id ?? uid() } as Investimento
    salvar('investimentos', !p || p.aplicado !== apl || p.atual !== (at || apl) ? comPonto(b, today(), apl, at || apl) : b); toast('Carteira atualizada ✓'); fechar()
  }
  const norma = norm(f.nome ?? '')
  return <Modal open={aberto} onClose={fechar} title={i ? 'Atualizar investimento' : 'Novo investimento'} footer={<Pe pode={!!norma && apl > 0} onOk={ok} apagar={i && (async () => { if (await confirmar(`Tirar "${i.nome}" da carteira? O histórico dele some junto.`, { ok: 'Tirar', perigo: true })) { apagar('investimentos', i.id, 'Investimento apagado'); fechar() } })} />}>
    <Campo rotulo="Nome">{id => <input id={id} className="input" autoFocus={!i} value={f.nome} onChange={e => m({ nome: e.target.value })} placeholder="ex.: CDB do banco" />}</Campo>
    <div className="duas"><Campo rotulo="Tipo">{id => <select id={id} className="select" value={f.tipo} onChange={e => m({ tipo: e.target.value as TipoInvest })}>{Object.entries(TIPOS_INVEST).map(([k, t]) => <option key={k} value={k}>{t.nome}</option>)}</select>}</Campo>
      <Campo rotulo="Vencimento (opcional)">{id => <input id={id} type="date" className="input" value={f.vencimento ?? ''} onChange={e => m({ vencimento: e.target.value })} />}</Campo></div>
    <div className="duas"><Campo rotulo="Total aplicado">{id => <CampoValor id={id} valor={apl} onChange={setApl} />}</Campo>
      <Campo rotulo="Vale hoje">{id => <CampoValor id={id} valor={at} onChange={setAt} />}</Campo></div>
    <p className="muted" style={{ margin: 0 }}>{i ? 'Para dinheiro novo, use Aporte: ele sai da conta e entra aqui.' : 'Isto não mexe no saldo das contas. É para o que você já tinha investido.'}</p>
  </Modal>
}

function Aporte({ aberto, fechar, i }: P & { i: Investimento }) {
  const { data, mudar } = useStore(), brl = useBrl(), tem = pontoEm(i).atual
  const [modo, setModo] = useState<'aporte' | 'resgate'>('aporte'), [valor, setValor] = useState(0), [conta, setConta] = useState(contaPadrao(data)), entra = modo === 'aporte'
  const demais = !entra && valor > tem
  const ok = () => {
    const dia = today()
    mudar(d => ({ ...d, investimentos: d.investimentos.map(x => x.id === i.id ? comAporte(x, dia, entra ? valor : -valor) : x),
      lancamentos: [...d.lancamentos, { id: uid(), tipo: 'transferencia' as const, valor, data: dia, descricao: `${entra ? 'Aporte' : 'Resgate'}: ${i.nome}`, contaId: entra ? conta : '', paraContaId: entra ? undefined : conta, investimentoId: i.id, criadoEm: new Date().toISOString() }] }), entra ? 'Aporte anotado ✓' : 'Resgate anotado ✓')
    gibiFaz('guardar'); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title={i.nome} footer={<Pe ok={entra ? 'Aportar' : 'Resgatar'} pode={valor > 0 && !demais} onOk={ok} />}>
    <Seg value={modo} onChange={setModo} options={[{ v: 'aporte', l: 'Aporte' }, { v: 'resgate', l: 'Resgate' }]} />
    <CampoValor grande autoFocus valor={valor} onChange={setValor} rotulo="Valor" />
    <Campo rotulo={entra ? 'Sai de' : 'Vai para'}>{id => <EscolheConta id={id} d={data} valor={conta} onChange={setConta} filtro={c => c.tipo !== 'cartao'} />}</Campo>
    <p className={demais ? 'erro' : 'muted'} style={{ margin: 0 }}>Vale {brl(tem)} hoje.</p>
  </Modal>
}

function EdConta({ aberto, fechar, c }: P & { c?: Conta }) {
  const { data, mudar, apagar, toast } = useStore(), saldo = c ? saldoConta(data, c.id) : 0
  const [f, setF] = useState<Partial<Conta>>({ nome: '', tipo: 'corrente', icone: TIPOS_CONTA.corrente.icone, cor: CORES[data.contas.length % CORES.length], ...c }), m = (x: Partial<Conta>) => setF(v => ({ ...v, ...x }))
  const cartao = f.tipo === 'cartao', [atual, setAtual] = useState(c?.tipo === 'cartao' ? -saldo : saldo)
  const usos = c ? data.lancamentos.filter(l => l.contaId === c.id || l.paraContaId === c.id).length + data.compromissos.filter(x => x.contaId === c.id || x.cartaoId === c.id).length : 0
  const ok = () => {
    // o saldo digitado é o de agora: ajusta o inicial para a conta bater, sem mexer nos lançamentos
    const quer = cartao ? -atual : atual, id = c?.id ?? uid(), n = { ...f, id, nome: f.nome!.trim(), saldoInicial: (c?.saldoInicial ?? 0) + quer - saldo } as Conta
    mudar(d => ({ ...d, contas: c ? d.contas.map(x => x.id === id ? n : x) : [...d.contas, n] })); toast('Conta salva ✓'); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title={c ? 'Editar conta' : 'Nova conta'} footer={<Pe pode={!!f.nome?.trim()} onOk={ok} apagar={c && !usos && data.contas.length > 1 ? () => { apagar('contas', c.id, 'Conta apagada'); fechar() } : undefined} />}>
    <div className="nome-ico"><Campo rotulo="Ícone">{id => <input id={id} className="input" value={f.icone} onChange={e => m({ icone: e.target.value })} maxLength={8} />}</Campo>
      <Campo rotulo="Nome">{id => <input id={id} className="input" autoFocus={!c} value={f.nome} onChange={e => m({ nome: e.target.value })} placeholder="ex.: Conta corrente" />}</Campo></div>
    <Campo rotulo="Tipo">{id => <select id={id} className="select" value={f.tipo} disabled={!!usos} onChange={e => { const tipo = e.target.value as TipoConta; m({ tipo, icone: TIPOS_CONTA[tipo].icone }) }}>{Object.entries(TIPOS_CONTA).map(([k, t]) => <option key={k} value={k}>{t.nome}</option>)}</select>}</Campo>
    <Campo rotulo={cartao ? 'Quanto deve no cartão hoje' : 'Saldo de hoje'} dica={cartao ? 'Some as faturas em aberto. O cartão não entra no saldo total, só desconta do patrimônio.' : 'Igual ao do app do banco. Conta no vermelho: comece com o sinal de menos.'}>{id => <CampoValor id={id} valor={atual} onChange={setAtual} negativo={!cartao} />}</Campo>
    <EscolheCor valor={f.cor!} onChange={cor => m({ cor })} />
    {c && usos > 0 && <label className="marca"><input type="checkbox" checked={!!f.arquivada} onChange={e => m({ arquivada: e.target.checked })} /> Arquivar (some das escolhas; o histórico e o saldo continuam)</label>}
  </Modal>
}

function EdCategoria({ aberto, fechar, c, tipo }: P & { c?: Categoria; tipo?: Categoria['tipo'] }) {
  const { data, salvar, apagar, toast } = useStore()
  const [f, setF] = useState<Partial<Categoria>>({ nome: '', icone: '🏷️', cor: CORES[data.categorias.length % CORES.length], tipo: tipo ?? 'gasto', ...c }), m = (x: Partial<Categoria>) => setF(v => ({ ...v, ...x }))
  const temFilhas = !!c && data.categorias.some(x => x.pai === c.id), usos = c ? data.lancamentos.filter(l => l.categoriaId === c.id).length : 0
  const tirar = async () => { if (!usos || await confirmar(`${usos} ${usos === 1 ? 'lançamento usa' : 'lançamentos usam'} "${c!.nome}". Eles ficam, só que sem categoria.`, { ok: 'Apagar', perigo: true })) { apagar('categorias', c!.id, 'Categoria apagada'); fechar() } }
  return <Modal open={aberto} onClose={fechar} title={c ? 'Editar categoria' : 'Nova categoria'} footer={<Pe pode={!!f.nome?.trim()} onOk={() => { salvar('categorias', { ...f, nome: f.nome!.trim(), orcamento: f.pai ? undefined : f.orcamento || undefined, pai: f.pai || undefined }); toast('Categoria salva ✓'); fechar() }} apagar={c && (() => void tirar())} />}>
    <div className="nome-ico"><Campo rotulo="Ícone">{id => <input id={id} className="input" value={f.icone} onChange={e => m({ icone: e.target.value })} maxLength={8} />}</Campo>
      <Campo rotulo="Nome">{id => <input id={id} className="input" autoFocus={!c} value={f.nome} onChange={e => m({ nome: e.target.value })} />}</Campo></div>
    <EscolheCor valor={f.cor!} onChange={cor => m({ cor })} />
    {!temFilhas && <Campo rotulo="Fica dentro de">{id => <select id={id} className="select" value={f.pai ?? ''} onChange={e => m({ pai: e.target.value })}><option value="">Nenhuma (é principal)</option>{data.categorias.filter(x => x.tipo === f.tipo && !x.pai && x.id !== c?.id).map(x => <option key={x.id} value={x.id}>{x.icone} {x.nome}</option>)}</select>}</Campo>}
    {f.tipo === 'gasto' && !f.pai && <Campo rotulo="Limite por mês (opcional)" dica="Aviso em 80% e quando passar.">{id => <CampoValor id={id} valor={f.orcamento ?? 0} onChange={orcamento => m({ orcamento })} />}</Campo>}
  </Modal>
}
