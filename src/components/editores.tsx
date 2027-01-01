import { comIcones } from '../lib/comIcones'
/* Todas as janelas de criar e editar. Qualquer tela abre com: const { abrir } = useEditores(); abrir({ k: 'lancar' }) */
import { TEM_COTACAO, buscarLogo, lerQtd, limparPapel, mostraQtd, papelCerto } from '../lib/cotacao'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Categoria, Compromisso, Conta, Cuidado, Data, Divida, Envelope, Favorito, Ficha, Habito, Investimento, ItemCompra, Lancamento, Lista, MovEnvelope, Repete, TipoConta, TipoInvest } from '../lib/types'
import { contaPadrao, useStore, useBrl } from '../lib/store'
import { remover } from '../lib/remover'
import { quitar } from '../lib/quitar'
import { irmas, parcelar, seguintes } from '../lib/parcelas'
import { uid } from '../lib/padrao'
import { REPETE, agenda, cicloDe, comAporte, cotasDe, comPonto, comprasDaFatura, divisaoDe, envelopesVivos, falta, mais, mais as somaDias, mesDe, mesmoVenc, noEnvelope, orcamento, pagamentosDe, pontoEm, raiz, rendeuNoMes, contaDoEnvelope, contasDeGuardar, guardadoDaConta, naConta, saldoConta, livreAgora, temFatura, usadoNoCartao, vencimentos, type Vencimento } from '../lib/contas'
import { SECOES, lerItem, norm, precosDe, secaoPara, secoesDe, separarLista, totalLista, ultimaCompra } from '../lib/mercado'
import { chaveLugar } from '../lib/analise'
import { apelidar, quantosDe } from '../lib/apelidos'
import { SEM_NOME } from '../lib/extrato'
import { plano } from '../lib/frase'
import { MONTHS, fmt, today } from '../lib/date'
import { play } from '../lib/sound'
import { Btn, Modal, Seg } from './ui'
import { Campo, CampoValor, EscolheCategoria, EscolheConta, EscolheCor, CORES, emArvore } from './campos'
import { Area } from './charts'
import { Barra, LinhaLanc } from './linhas'
import { DiaPagamento } from './DiaPagamento'
import { EdCuidado, EdHabito } from './EdRotina'
import { Lixeira, OutraMoeda, Rachar, SepararGasto } from './GastoExtras'
import { Importar } from './Importar'
import { EdFicha, Tocar } from './EdFicha'
import { MercadoMais, type Ferramenta } from './Mercado'
import { PlanoInvest, ResumoIR } from './Render'
import { Anexos } from './Anexos'
import { guardar as guardarNaDespensa } from '../lib/despensa'
import { devido } from '../lib/planejar'
import { GibiFace, gibiDo } from './Gibi'
import { Imagem, RelatorioMes, Relatorios, Retro } from './Relatorios'
import { Camera } from './Camera'
import { emHoras } from '../lib/jogo'
import { confirmar } from './Dialogo'
import { TIPOS_CONTA, TIPOS_INVEST } from '../lib/nomes'

export type Janela =
  | { k: 'lancar'; tipo?: Lancamento['tipo']; lanc?: Lancamento; pre?: Partial<Lancamento>; detalhes?: boolean; vezes?: number; /** desejo que vira gasto ao salvar */ item?: ItemCompra }
  | { k: 'compromisso'; c?: Compromisso; /** aberto a partir deste vencimento */ v?: Vencimento; pre?: Partial<Compromisso> }
  | { k: 'pagar'; v: Vencimento }
  | { k: 'lote'; vs: Vencimento[] }
  | { k: 'fatura'; conta: Conta }
  | { k: 'envelope'; e?: Envelope }
  | { k: 'mover'; e: Envelope; tira?: boolean }
  | { k: 'importar'; texto?: string; arquivo?: File; banco?: boolean; acerto?: boolean; cofre?: { de: string; alvo: string; valor: number } }
  | { k: 'separar'; l: Lancamento }
  | { k: 'rachar'; l: Lancamento }
  | { k: 'lixeira' }
  | { k: 'diaPagamento' }
  | { k: 'habito'; h?: Habito; nome?: string }
  | { k: 'cuidado'; c?: Cuidado; nome?: string }
  | { k: 'divida'; x?: Divida; quem?: Divida['quem'] }
  | { k: 'pagarDivida'; x: Divida }
  | { k: 'extrato'; e: Envelope }
  | { k: 'colar'; lista: Lista }
  | { k: 'ficha'; tipo: Ficha['tipo']; x?: Ficha }
  | { k: 'tocar'; f: Ficha }
  | { k: 'mercado'; q: Ferramenta }
  | { k: 'planoInvest' }
  | { k: 'ir' }
  | { k: 'secoes' }
  | { k: 'historia'; i: Investimento }
  | { k: 'dividir'; v: Vencimento }
  | { k: 'item'; lista: Lista; i?: ItemCompra; pre?: Partial<ItemCompra> }
  | { k: 'terminar' }
  | { k: 'camera'; para?: 'produto' | 'conta' }
  | { k: 'relatorios' } | { k: 'relatorio' } | { k: 'retro' } | { k: 'imagem' }
  | { k: 'invest'; i?: Investimento }
  | { k: 'aporte'; i: Investimento }
  | { k: 'conta'; c?: Conta }
  | { k: 'categoria'; c?: Categoria; tipo?: Categoria['tipo']; mes?: string }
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
    {j?.k === 'lote' && <Lote key={n} {...p} vs={j.vs} />}
    {j?.k === 'fatura' && <Fatura key={n} {...p} conta={j.conta} />}
    {j?.k === 'envelope' && <EdEnvelope key={n} {...p} e={j.e} />}
    {j?.k === 'mover' && <Mover key={n} {...p} e={j.e} tira={j.tira} />}
    {j?.k === 'importar' && <Importar key={n} {...p} texto={j.texto} arquivo={j.arquivo} banco={j.banco} acerto={j.acerto} cofre={j.cofre} />}
    {j?.k === 'separar' && <SepararGasto key={n} {...p} l={j.l} />}
    {j?.k === 'rachar' && <Rachar key={n} {...p} l={j.l} />}
    {j?.k === 'lixeira' && <Lixeira key={n} {...p} />}
    {j?.k === 'diaPagamento' && <DiaPagamento key={n} {...p} />}
    {j?.k === 'habito' && <EdHabito key={n} {...p} h={j.h} nome={j.nome} />}
    {j?.k === 'cuidado' && <EdCuidado key={n} {...p} c={j.c} nome={j.nome} />}
    {j?.k === 'divida' && <EdDivida key={n} {...p} x={j.x} quem={j.quem} />}
    {j?.k === 'pagarDivida' && <PagarDivida key={n} {...p} x={j.x} />}
    {j?.k === 'extrato' && <Extrato key={n} {...p} e={j.e} />}
    {j?.k === 'ficha' && <EdFicha key={n} {...p} tipo={j.tipo} x={j.x} />}
    {j?.k === 'tocar' && <Tocar key={n} {...p} f={j.f} />}
    {j?.k === 'mercado' && <MercadoMais key={n} {...p} q={j.q} />}
    {j?.k === 'planoInvest' && <PlanoInvest key={n} {...p} />}
    {j?.k === 'ir' && <ResumoIR key={n} {...p} />}
    {j?.k === 'camera' && <Camera key={n} {...p} para={j.para} />}
    {j?.k === 'relatorios' && <Relatorios key={n} {...p} />}
    {j?.k === 'relatorio' && <RelatorioMes key={n} {...p} />}
    {j?.k === 'retro' && <Retro key={n} {...p} />}
    {j?.k === 'imagem' && <Imagem key={n} {...p} />}
    {j?.k === 'colar' && <ColarLista key={n} {...p} lista={j.lista} />}
    {j?.k === 'secoes' && <Secoes key={n} {...p} />}
    {j?.k === 'historia' && <Historia key={n} {...p} i={j.i} />}
    {j?.k === 'dividir' && <Dividir key={n} {...p} v={j.v} />}
    {j?.k === 'item' && <EdItem key={n} {...p} lista={j.lista} i={j.i} pre={j.pre} />}
    {j?.k === 'terminar' && <Terminar key={n} {...p} />}
    {j?.k === 'invest' && <EdInvest key={n} {...p} i={j.i} />}
    {j?.k === 'aporte' && <Aporte key={n} {...p} i={j.i} />}
    {j?.k === 'conta' && <EdConta key={n} {...p} c={j.c} />}
    {j?.k === 'categoria' && <EdCategoria key={n} {...p} c={j.c} tipo={j.tipo} mes={j.mes} />}
  </Ctx.Provider>
}
/** "viagem, #presente" → etiquetas sem o # e sem repetir */
const lerTags = (s: string) => { const t = [...new Set(s.split(/[,#]/).map(x => x.trim().toLowerCase()).filter(Boolean))]; return t.length ? t : undefined }
type P = { aberto: boolean; fechar: () => void }
const Pe = ({ apagar, ok = 'Salvar', pode = true, onOk }: { apagar?: () => void; ok?: string; pode?: boolean; onOk: () => void }) => <>
  {apagar && <Btn variant="ghost" style={{ color: 'var(--bad)', marginRight: 'auto' }} onClick={apagar}>Apagar</Btn>}
  <Btn variant="primary" disabled={!pode} onClick={onOk}>{ok}</Btn></>

/** Lançar em 2 toques: valor → categoria, e já salvou. Os detalhes são opcionais. */
function Lancar({ aberto, fechar, j }: P & { j: Extract<Janela, { k: 'lancar' }> }) {
  const { data, mudar, toast, setSettings } = useStore(), { abrir } = useEditores(), brl = useBrl(), l = j.lanc, base = { ...j.pre, ...l }
  const [tipo, setTipo] = useState<Lancamento['tipo']>(base.tipo ?? j.tipo ?? 'gasto')
  const [valor, setValor] = useState(base.valor ?? 0), [desc, setDesc] = useState(base.descricao ?? ''), [dia, setDia] = useState(base.data ?? today())
  const [conta, setConta] = useState(base.contaId ?? contaPadrao(data)), [para, setPara] = useState(base.paraContaId ?? '')
  const [cat, setCat] = useState<string | undefined>(base.categoriaId), [obs, setObs] = useState(base.obs ?? ''), [env, setEnv] = useState(() => l ? data.movs.find(m => m.lancId === l.id && m.valor < 0)?.envelopeId ?? '' : ''), [vezes, setVezes] = useState(j.vezes ?? 1), [todas, setTodas] = useState(true)
  const [tags, setTags] = useState((base.tags ?? []).join(', ')), [volta, setVolta] = useState(base.reembolsoDe ?? ''), [fav, setFav] = useState(false), [moeda, setMoeda] = useState(false), [anexos, setAnexos] = useState(base.anexos), [fora, setFora] = useState(base.fora)
  const [mais, setMais] = useState(!!l || !!j.item || !!j.detalhes)
  // compra grande: antes de anotar, o Gibi pergunta se já foi ou se ainda é vontade
  const [freio, setFreio] = useState<{ cat?: string } | null>(null), horas = tipo === 'gasto' && !l?.compromissoId ? emHoras(data, valor) : undefined, passou = !!data.settings.freio && valor >= data.settings.freio && tipo === 'gasto' && !l && !j.item && !j.pre
  const rapido = !mais && tipo !== 'transferencia', vivas = data.contas.filter(c => !c.arquivada), noCartao = vivas.some(c => c.id === conta && c.tipo === 'cartao')
  // as que você mais usa vêm primeiro
  const cats = useMemo(() => {
    const uso = new Map<string, number>(); data.lancamentos.slice(-200).forEach(x => x.categoriaId && uso.set(x.categoriaId, (uso.get(x.categoriaId) ?? 0) + 1))
    return emArvore(data.categorias, tipo === 'entrada' ? 'entrada' : 'gasto').map((c, i) => ({ c, i })).sort((a, b) => (uso.get(b.c.id) ?? 0) - (uso.get(a.c.id) ?? 0) || a.i - b.i).map(x => x.c)
  }, [data.categorias, data.lancamentos, tipo])
  const pode = valor > 0 && (tipo !== 'transferencia' || (!!para && para !== conta))
  const n = tipo === 'gasto' && noCartao && !l ? vezes : 1, junto = l?.parcela && l.parcela.i < l.parcela.n && todas ? seguintes(data, l).map(x => x.id) : []
  // sai do que já estava guardado, sem mexer no dinheiro livre
  const doEnvelope = (d: Data, x: Lancamento): MovEnvelope[] => { const usa = env && x.tipo === 'gasto' ? Math.min(x.valor, Math.max(0, noEnvelope({ ...d, movs: d.movs.filter(m => m.lancId !== x.id) }, env))) : 0; return usa ? [{ id: uid(), envelopeId: env, valor: -usa, data: x.data, lancId: x.id }] : [] }
  // troco: o que falta para o próximo valor redondo vai para um envelope
  const troco = (x: Lancamento): MovEnvelope[] => { const t = data.settings.troco, dif = t && x.tipo === 'gasto' && !preso && !x.parcela && data.envelopes.some(e => e.id === t.envelopeId) ? (t.para - x.valor % t.para) % t.para : 0; return dif ? [{ id: uid(), envelopeId: t!.envelopeId, valor: dif, data: x.data, lancId: x.id, obs: 'Troco arredondado' }] : [] }
  /** a categoria cruzou 80% ou o limite com este gasto? */
  const avisoLimite = (antes: Data, depois: Data, id?: string) => { const v = (d: Data) => { const o = orcamento(d, mesDe(dia)), r = raiz(d.categorias, id)?.id; return [...o.subs, ...o.itens].filter(i => i.cat.id === id || i.cat.id === r) }, a = v(antes), x = v(depois).find(i => i.nivel !== 'ok' && a.find(y => y.cat.id === i.cat.id)?.nivel !== i.nivel); if (x) toast(x.nivel === 'passou' ? `${x.cat.icone} ${x.cat.nome} passou ${brl(-x.resta)} do limite` : `${x.cat.icone} ${x.cat.nome} já usou ${Math.round(x.pct)}% do limite`) }
  const usarFav = (x: Favorito) => { const c = data.contas.some(y => y.id === x.contaId && !y.arquivada) ? x.contaId! : conta, novo: Lancamento = { id: uid(), criadoEm: new Date().toISOString(), tipo: 'gasto', valor: x.valor, data: dia, descricao: x.descricao, categoriaId: x.categoriaId, contaId: c }; const n = mudar(d => ({ ...d, lancamentos: [...d.lancamentos, novo], movs: [...d.movs, ...troco(novo)] }), `${x.descricao}, ${brl(x.valor)} ✓`); avisoLimite(data, n, x.categoriaId); gibiDo('gastar'); play('coin'); fechar() }
  const esperar = () => {
    const nome = desc.trim() || data.categorias.find(c => c.id === freio?.cat)?.nome || 'Compra'
    mudar(d => ({ ...d, itens: [...d.itens, { id: uid(), lista: 'desejos', nome, preco: valor, lembrarEm: somaDias(today(), 1), criadoEm: new Date().toISOString() }] }), `${nome} foi para Desejos. Amanhã a gente vê de novo 🐢`); gibiDo('heart'); fechar()
  }
  const gravar = async (categoriaId = cat, ja = false) => {
    if (!pode) { toast(valor ? 'Escolha para qual conta vai' : 'Digite o valor primeiro'); return }
    if (passou && !ja) { setFreio({ cat: categoriaId }); return }
    const nome = data.categorias.find(c => c.id === categoriaId)?.nome
    const novo: Lancamento = { id: uid(), criadoEm: new Date().toISOString(), ...l, tipo, valor, data: dia, contaId: conta, descricao: desc.trim() || nome || (tipo === 'entrada' ? 'Entrada' : tipo === 'gasto' ? 'Gasto' : 'Transferência'),
      categoriaId: tipo === 'transferencia' ? undefined : categoriaId, paraContaId: tipo === 'transferencia' ? para : undefined, obs: obs.trim() || undefined, tags: lerTags(tags), reembolsoDe: tipo === 'entrada' && volta || undefined, anexos, fora: tipo === 'transferencia' ? undefined : fora }
    if (fav) setSettings({ favoritos: [...(data.settings.favoritos ?? []).filter(x => x.descricao !== novo.descricao), { id: uid(), descricao: novo.descricao, valor, categoriaId, contaId: conta }].slice(-12) })
    // trocou a categoria de um lugar: os outros dali podem ir junto, e o próximo já entra certo
    const kAntes = l?.fit && tipo === 'gasto' && l.tipo === 'gasto' && novo.descricao !== l.descricao && !SEM_NOME.test(plano(l.descricao)) ? chaveLugar(l.descricao) : '', irmaos = kAntes.length > 3 && !junto.length ? quantosDe(data, { de: kAntes }) - 1 : 0
    const renomeia = irmaos > 0 && await confirmar(`${irmaos === 1 ? 'Tem outro gasto' : `Tem mais ${irmaos} gastos`} de "${l!.descricao}". Chamar todos de "${novo.descricao}"?`, { ok: 'Trocar todos' })
    const k = chaveLugar(novo.descricao), outros = l && !renomeia && tipo !== 'transferencia' && categoriaId && categoriaId !== l.categoriaId && k.length > 3 && !SEM_NOME.test(plano(novo.descricao)) ? data.lancamentos.filter(x => x.id !== l.id && x.tipo === tipo && x.categoriaId !== categoriaId && !x.compromissoId && !junto.includes(x.id) && chaveLugar(x.descricao) === k).map(x => x.id) : []
    const todos = new Set(outros.length && await confirmar(outros.length === 1 ? `Tem outro lançamento de "${novo.descricao}". Pôr em ${nome} também?` : `Tem mais ${outros.length} lançamentos de "${novo.descricao}". Pôr todos em ${nome}?`, { ok: 'Pôr todos' }) ? outros : [])
    if (l) mudar(d0 => { const d = renomeia ? apelidar(d0, { de: kAntes, nome: novo.descricao, cat: categoriaId }) : d0; return { ...d, lancamentos: d.lancamentos.map(x => x.id === l.id ? novo : todos.has(x.id) ? { ...x, categoriaId } : junto.includes(x.id) ? { ...x, descricao: novo.descricao, categoriaId: novo.categoriaId, contaId: novo.contaId, obs: novo.obs } : x), movs: preso ? d.movs : [...d.movs.filter(m => m.lancId !== l.id), ...doEnvelope(d, novo), ...(d.movs.some(m => m.lancId === l.id && m.valor > 0) ? troco(novo) : [])] } }, 'Salvo ✓')
    else {
      const igual = data.lancamentos.find(x => x.tipo === tipo && x.valor === valor && x.data === dia && x.categoriaId === novo.categoriaId && x.descricao === novo.descricao && !x.compromissoId)
      if (igual && !await confirmar(`Você já anotou ${brl(valor)} em "${igual.descricao}" neste dia. Anotar de novo?`, { ok: 'Anotar de novo' })) return
      const depois = mudar(d => ({ ...d, lancamentos: [...d.lancamentos, ...parcelar(novo, n)], movs: [...d.movs, ...doEnvelope(d, novo), ...(n > 1 ? [] : troco(novo))], ...(j.item ? { itens: d.itens.filter(x => x.id !== j.item!.id), compras: [...d.compras, { id: uid(), nome: j.item.nome, data: dia, preco: Math.round(valor / (j.item.qtd ?? 1)), lista: j.item.lista, un: j.item.un }] } : {}) }), n > 1 ? `Anotado em ${n} vezes ✓` : tipo === 'gasto' ? 'Gasto anotado ✓' : tipo === 'entrada' ? 'Entrada anotada ✓' : 'Transferência anotada ✓')
      if (tipo === 'gasto') avisoLimite(data, depois, categoriaId)
    }
    if (!l && tipo !== 'transferencia') gibiDo(tipo === 'gasto' ? 'gastar' : 'guardar')
    fechar()
  }
  const tirar = () => { const ids = new Set([l!.id, ...junto]); mudar(d => [...ids].reduce((x, id) => remover(x, 'lancamentos', id), d), ids.size > 1 ? `${ids.size} parcelas de "${l!.descricao}" apagadas` : `"${l!.descricao}" apagado`); fechar() }
  const devolviveis = tipo === 'entrada' ? data.lancamentos.filter(x => x.tipo === 'gasto' && (x.id === volta || x.data >= somaDias(dia, -120))).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 80) : [], conhecidas = [...new Set([...data.lancamentos].reverse().flatMap(x => x.tags ?? []))]
  // pagamento de conta, compra da carteira: tipo e destino ficam presos, senão a conta perde o par
  const preso = !!(l?.compromissoId || l?.investimentoId)
  const Vezes = tipo === 'gasto' && noCartao && !l && <Campo rotulo="Em quantas vezes?" dica={vezes > 1 && valor ? `${vezes} de ${brl(Math.floor(valor / vezes))}, uma por mês. Digite acima o total da compra.` : undefined}>{id => <select id={id} className="select" value={vezes} onChange={e => setVezes(Number(e.target.value))}><option value={1}>À vista</option>{Array.from({ length: 23 }, (_, i) => <option key={i} value={i + 2}>{i + 2}x</option>)}</select>}</Campo>
  if (freio) return <Modal open={aberto} onClose={fechar} title="🐢 Calma, é uma compra grande"><div className="tocar"><GibiFace size={84} mood="think" level={data.settings.gibiXp} /><b className="num">{brl(valor)}</b><p className="muted" style={{ margin: 0 }}>{horas ? `São ${horas}. ` : ''}{(() => { const f = livreAgora(data).livre; return f > 0 ? valor > f ? 'Passa do seu dinheiro livre.' : `É ${Math.max(1, Math.round(valor / f * 100))}% do seu dinheiro livre.` : 'Hoje não tem dinheiro livre sobrando.' })()} Você já comprou ou ainda está com vontade?</p>
    <div className="pilha" style={{ width: '100%' }}><Btn variant="primary" onClick={esperar}>Esperar um dia</Btn><Btn variant="soft" onClick={() => void gravar(freio.cat, true)}>Já comprei, anotar</Btn><Btn variant="ghost" onClick={() => setFreio(null)}>Voltar</Btn></div></div></Modal>
  return <Modal open={aberto} onClose={fechar} title={l ? 'Editar lançamento' : j.item ? `Comprei: ${j.item.nome}` : 'Novo lançamento'}
    footer={rapido ? undefined : <Pe pode={pode} onOk={() => void gravar()} apagar={l && tirar} />}>
    {!preso && !j.item && <Seg value={tipo} onChange={v => { setTipo(v); setCat(undefined) }} options={[{ v: 'gasto', l: 'Gasto' }, { v: 'entrada', l: 'Entrada' }, { v: 'transferencia', l: 'Transferência' }]} />}
    {l?.investimentoId ? <p className="muted">Movimento da carteira. Para mudar o valor, apague este e lance de novo: o investimento se ajusta junto.</p>
      : <CampoValor grande autoFocus valor={valor} onChange={setValor} rotulo="Valor" />}
    {horas && <small className="muted horas">{comIcones('⏳ ')}{horas}</small>}
    {rapido && tipo === 'gasto' && !valor && !!data.settings.favoritos?.length && <div className="contas-rap" role="group" aria-label="Favoritos">{data.settings.favoritos.map(x => <button key={x.id} type="button" className="chip" onClick={() => usarFav(x)}>{data.categorias.find(c => c.id === x.categoriaId)?.icone ?? '⭐'} {x.descricao} {brl(x.valor)}</button>)}</div>}
    {rapido && vivas.length > 1 && <div className="contas-rap" role="group" aria-label={tipo === 'entrada' ? 'Entrou em' : 'Saiu de'}>{vivas.map(c => <button type="button" key={c.id} className={`chip ${c.id === conta ? 'on' : ''}`} aria-pressed={c.id === conta} onClick={() => setConta(c.id)}>{comIcones(c.icone)} {c.nome}</button>)}</div>}
    {rapido && Vezes}
    {tipo !== 'transferencia' && <div><div className="qa-sec">{rapido ? 'Toque na categoria para salvar' : 'Categoria'}</div>
      <div className="cats">{cats.map(c => <button type="button" key={c.id} className={`cat-b ${cat === c.id && !rapido ? 'on' : ''}`} aria-pressed={rapido ? undefined : cat === c.id} style={{ '--c': c.cor } as React.CSSProperties} onClick={() => rapido ? void gravar(c.id) : setCat(c.id)}><span aria-hidden>{comIcones(c.icone)}</span>{c.nome}</button>)}</div></div>}
    {rapido ? <button type="button" className="btn ghost sm" onClick={() => setMais(true)}>{dia === today() ? 'Hoje' : fmt(dia)} · {data.contas.find(c => c.id === conta)?.nome} · mudar detalhes</button> : !l?.investimentoId && <>
      <Campo rotulo="Descrição">{id => <input id={id} className="input" value={desc} onChange={e => setDesc(e.target.value)} placeholder="Opcional" />}</Campo>
      <div className="duas">
        <Campo rotulo="Data">{id => <input id={id} type="date" className="input" value={dia} onChange={e => setDia(e.target.value || today())} />}</Campo>
        <Campo rotulo={tipo === 'entrada' ? 'Entrou em' : tipo === 'gasto' ? 'Saiu de' : 'De'}>{id => <EscolheConta id={id} d={data} valor={conta} onChange={setConta} />}</Campo>
      </div>
      {Vezes}
      {tipo === 'transferencia' && <Campo rotulo="Para" dica="Pagar a fatura do cartão também é transferência: da conta para o cartão.">{id => <EscolheConta id={id} d={data} valor={para} onChange={setPara} vazio="Escolha…" filtro={c => c.id !== conta} />}</Campo>}
      {tipo === 'gasto' && !preso && envelopesVivos(data).length > 0 && <Campo rotulo="Usar dinheiro de um envelope">{id => <select id={id} className="select" value={env} onChange={e => setEnv(e.target.value)}><option value="">Não, sai da conta</option>{data.envelopes.filter(e => !e.arquivado || e.id === env).map(e => <option key={e.id} value={e.id}>{e.nome} · {brl(Math.max(0, noEnvelope(data, e.id)))}</option>)}</select>}</Campo>}
      {tipo === 'entrada' && !preso && <Campo rotulo="É reembolso de um gasto?" dica="Abate da categoria do gasto e não conta como renda.">{id => <select id={id} className="select" value={volta} onChange={e => setVolta(e.target.value)}><option value="">Não</option>{devolviveis.map(x => <option key={x.id} value={x.id}>{x.descricao} · {brl(x.valor)} · {fmt(x.data)}</option>)}</select>}</Campo>}
      {tipo !== 'transferencia' && <Campo rotulo="Etiquetas">{id => <><input id={id} className="input" value={tags} onChange={e => setTags(e.target.value)} placeholder="ex.: viagem, presente" />{conhecidas.length > 0 && <span className="row wrap" style={{ marginTop: 6 }}>{conhecidas.filter(t => !lerTags(tags)?.includes(t)).slice(0, 6).map(t => <button key={t} type="button" className="chip" onClick={() => setTags([...(lerTags(tags) ?? []), t].join(', '))}>#{t}</button>)}</span>}</>}</Campo>}
      {tipo !== 'transferencia' && <label className="marca"><input type="checkbox" checked={!!fora} onChange={e => setFora(e.target.checked)} /> Não contar nas {tipo === 'entrada' ? 'entradas' : 'saídas'} do mês (o saldo não muda)</label>}
      <Campo rotulo="Observação">{id => <input id={id} className="input" value={obs} onChange={e => setObs(e.target.value)} placeholder="Opcional" />}</Campo>
      <Anexos xs={anexos} onChange={setAnexos} rotulo="Recibo ou comprovante" />
      {l?.parcela && <p className="muted" style={{ margin: 0 }}>Parcela {l.parcela.i} de {l.parcela.n}, compra de {brl(irmas(data, l).reduce((s, x) => s + x.valor, 0))}.</p>}
      {l?.parcela && l.parcela.i < l.parcela.n && <label className="marca"><input type="checkbox" checked={todas} onChange={e => setTodas(e.target.checked)} /> Mudar ou apagar também as próximas parcelas</label>}
      {!l && tipo === 'gasto' && (moeda ? <OutraMoeda usar={(v, t) => { setValor(v); setObs(o => [o, t].filter(Boolean).join(' · ')); setMoeda(false) }} /> : <button type="button" className="btn ghost sm" onClick={() => setMoeda(true)}>{comIcones('💱 ')}Foi em outra moeda</button>)}
      {tipo === 'gasto' && !preso && <label className="marca"><input type="checkbox" checked={fav} onChange={e => setFav(e.target.checked)} /> Guardar como favorito, para anotar com um toque</label>}
      {l && tipo === 'gasto' && !preso && <div className="row wrap"><button type="button" className="chip" onClick={() => abrir({ k: 'separar', l })}>{comIcones('✂️ ')}Separar em categorias</button><button type="button" className="chip" onClick={() => abrir({ k: 'rachar', l })}>{comIcones('🤝 ')}Rachar</button><button type="button" className="chip" onClick={() => abrir({ k: 'lancar', pre: { tipo: 'entrada', valor: l.valor, descricao: `Reembolso: ${l.descricao}`, categoriaId: data.categorias.find(c => c.id === 'reembolso')?.id, contaId: conta, reembolsoDe: l.id }, detalhes: true })}>{comIcones('↩️ ')}Recebi reembolso</button></div>}
      {l && !preso && <button type="button" className="btn ghost sm" onClick={() => abrir({ k: 'lancar', pre: { tipo, valor, descricao: desc, contaId: conta, paraContaId: para || undefined, categoriaId: cat, obs }, detalhes: true })}>⧉ Repetir hoje</button>}
    </>}
  </Modal>
}

function EdCompromisso({ aberto, fechar, j }: P & { j: Extract<Janela, { k: 'compromisso' }> }) {
  const { data, mudar, apagar, toast } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), c = j.c, v = j.v
  const [f, setF] = useState<Partial<Compromisso>>({ direcao: 'pagar', repete: 'mensal', inicio: hoje, valor: 0, nome: '', contaId: contaPadrao(data), ...j.pre, ...c })
  const m = (x: Partial<Compromisso>) => setF(o => ({ ...o, ...x })), pagar = f.direcao === 'pagar'
  const cartoes = data.contas.filter(x => x.tipo === 'cartao' && !x.arquivada), [soEste, setSoEste] = useState(v && !v.pago ? v.total : 0), [antigas, setAntigas] = useState(true)
  // conta que já existia antes do app: os vencimentos passados não viram atraso
  const passadas = !c && f.repete !== 'unica' && f.inicio! < mais(hoje, -3) ? vencimentos({ ...f, id: '', nome: '' } as Compromisso, f.inicio!, mais(hoje, -4)) : []
  const ok = () => {
    const id = c?.id ?? uid(), valores = { ...f.valores }
    if (v && !v.pago && soEste > 0 && soEste !== v.total) { for (const k of Object.keys(valores)) if (mesmoVenc(v.c, k, v.chave)) delete valores[k]; valores[v.chave] = soEste }
    const n = { ...f, id, nome: f.nome!.trim(), envelopeId: f.envelopeId || undefined, cartaoId: (pagar && f.cartaoId) || undefined, categoriaId: f.categoriaId || undefined, fim: f.fim || undefined, ajuste: f.ajuste || undefined, diaUtil: f.repete === 'mensal' ? f.diaUtil : undefined,
      valores: Object.keys(valores).length ? valores : undefined, pulados: passadas.length && antigas ? passadas : f.pulados } as Compromisso
    mudar(d => ({ ...d, compromissos: c ? d.compromissos.map(x => x.id === id ? n : x) : [...d.compromissos, n] })); toast(c ? 'Salvo ✓' : pagar ? 'Conta criada ✓' : 'Recebimento criado ✓'); fechar()
  }
  const pular = () => { mudar(d => ({ ...d, compromissos: d.compromissos.map(x => x.id === c!.id ? { ...x, pulados: [...(x.pulados ?? []), v!.chave] } : x) }), `${c!.nome}: ${fmt(v!.ref)} não conta mais`); fechar() }
  return <Modal open={aberto} onClose={fechar} title={c ? 'Editar' : pagar ? 'Nova conta a pagar' : 'Novo recebimento'}
    footer={<Pe pode={!!f.nome?.trim() && !!f.valor} onOk={ok} apagar={c && (() => { apagar('compromissos', c.id, `"${c.nome}" apagado (os pagamentos já feitos continuam)`); fechar() })} />}>
    {v && c && !v.pago && c.repete !== 'unica' && <div className="so-este"><Campo rotulo={`Valor só de ${fmt(v.ref)}`} dica="Os outros vencimentos continuam com o valor de baixo.">{id => <CampoValor id={id} valor={soEste} onChange={setSoEste} />}</Campo>
      <button type="button" className="btn sm ghost" onClick={pular}>Pular este</button></div>}
    <Campo rotulo="Nome">{id => <input id={id} className="input" autoFocus={!c} value={f.nome} onChange={e => m({ nome: e.target.value })} placeholder={pagar ? 'ex.: Internet' : 'ex.: Salário'} />}</Campo>
    <div className="duas">
      <Campo rotulo="Valor">{id => <CampoValor id={id} valor={f.valor ?? 0} onChange={valor => m({ valor })} />}</Campo>
      <Campo rotulo={f.repete === 'unica' ? 'Data' : pagar ? 'Primeiro vencimento' : 'Primeira data'}>{id => <input id={id} type="date" className="input" value={f.inicio} onChange={e => m({ inicio: e.target.value || hoje })} />}</Campo>
    </div>
    <div className="duas">
      <Campo rotulo="Repete">{id => <select id={id} className="select" value={f.repete === 'mensal' && f.diaUtil ? 'util' : f.repete} onChange={e => m(e.target.value === 'util' ? { repete: 'mensal', diaUtil: f.diaUtil ?? 5 } : { repete: e.target.value as Repete, diaUtil: undefined })}>{Object.entries(REPETE).map(([k, r]) => <option key={k} value={k}>{r.nome}</option>)}<option value="util">Num dia útil do mês</option></select>}</Campo>
      <Campo rotulo={pagar ? 'Sai de' : 'Entra em'}>{id => <EscolheConta id={id} d={data} valor={f.contaId} onChange={contaId => m({ contaId })} filtro={x => x.id !== f.cartaoId} />}</Campo>
    </div>
    {!!f.diaUtil && f.repete === 'mensal' && <Campo rotulo="Qual dia útil?">{id => <select id={id} className="select" value={f.diaUtil} onChange={e => m({ diaUtil: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20].map(n => <option key={n} value={n}>{n}º dia útil</option>)}<option value={31}>Último dia útil</option></select>}</Campo>}
    {passadas.length > 0 && <label className="marca"><input type="checkbox" checked={antigas} onChange={e => setAntigas(e.target.checked)} /> {passadas.length === 1 ? 'O vencimento anterior já foi resolvido' : `Os ${passadas.length} vencimentos anteriores já foram resolvidos`}</label>}
    {!(pagar && f.cartaoId) && <Campo rotulo="Categoria">{id => <EscolheCategoria id={id} d={data} tipo={pagar ? 'gasto' : 'entrada'} valor={f.categoriaId} onChange={categoriaId => m({ categoriaId })} />}</Campo>}
    {f.repete !== 'unica' && <label className="marca"><input type="checkbox" checked={!!f.varia} onChange={e => m({ varia: e.target.checked || undefined })} /> O valor muda todo mês (uso a média dos últimos 3)</label>}
    {pagar && f.repete !== 'unica' && <label className="marca"><input type="checkbox" checked={!!f.assinatura} onChange={e => m({ assinatura: e.target.checked })} /> É uma assinatura (entra na soma por mês e por ano)</label>}
    {pagar && f.assinatura && <Campo rotulo="Teste grátis até (opcional)" dica="Aviso você 2 dias antes, para dar tempo de cancelar.">{id => <input id={id} type="date" className="input" value={f.teste ?? ''} onChange={e => m({ teste: e.target.value || undefined })} />}</Campo>}
    {pagar && <Campo rotulo="Pix, código do boleto ou link (opcional)">{id => <input id={id} className="input" value={f.chave ?? ''} onChange={e => m({ chave: e.target.value.trim() || undefined })} placeholder="Fica pronto para copiar na hora de pagar" />}</Campo>}
    <div className="duas"><Campo rotulo="Lembrar">{id => <select id={id} className="select" value={f.lembrar ? f.lembrar.antes : ''} onChange={e => m({ lembrar: e.target.value === '' ? undefined : { ...f.lembrar, antes: Number(e.target.value) } })}><option value="">Como nas outras contas</option><option value={0}>Só no dia</option>{[1, 2, 3, 5, 7, 15].map(n => <option key={n} value={n}>{n === 1 ? '1 dia antes' : `${n} dias antes`}</option>)}</select>}</Campo>
      {f.lembrar ? <Campo rotulo="Às">{id => <input id={id} type="time" className="input" value={f.lembrar!.hora ?? data.settings.avisos?.hora ?? '09:00'} onChange={e => m({ lembrar: { ...f.lembrar!, hora: e.target.value || undefined } })} />}</Campo> : pagar && <Campo rotulo="Quem paga (opcional)">{id => <input id={id} className="input" list="quem-paga" value={f.quem ?? ''} onChange={e => m({ quem: e.target.value || undefined })} placeholder="ex.: eu" />}</Campo>}</div>
    {f.lembrar && pagar && <Campo rotulo="Quem paga (opcional)">{id => <input id={id} className="input" list="quem-paga" value={f.quem ?? ''} onChange={e => m({ quem: e.target.value || undefined })} placeholder="ex.: eu" />}</Campo>}<datalist id="quem-paga">{[...new Set(data.compromissos.map(x => x.quem).filter(Boolean))].map(q => <option key={q} value={q} />)}</datalist>
    {c && f.repete !== 'unica' && <label className="marca"><input type="checkbox" checked={!!f.pausado} onChange={e => m({ pausado: e.target.checked || undefined })} /> Pausada por enquanto (não aparece nem é descontada)</label>}
    <details className="mais-op" open={!!(f.cartaoId || f.envelopeId || f.fim || f.ajuste)}><summary>Mais opções</summary>
      {!f.diaUtil && <Campo rotulo="Se cair em fim de semana ou feriado">{id => <select id={id} className="select" value={f.ajuste ?? ''} onChange={e => m({ ajuste: (e.target.value || undefined) as Compromisso['ajuste'] })}><option value="">Fica no mesmo dia</option><option value="depois">Vai para o próximo dia útil</option><option value="antes">Vem para o dia útil anterior</option></select>}</Campo>}
      {pagar && cartoes.length > 0 && <Campo rotulo="É a fatura de um cartão?" dica={f.cartaoId ? 'Ao pagar, o dinheiro vai da conta para o cartão e não conta como gasto de novo.' : undefined}>{id => <EscolheConta id={id} d={data} valor={f.cartaoId} onChange={cartaoId => m({ cartaoId })} vazio="Não" filtro={x => x.tipo === 'cartao'} />}</Campo>}
      {pagar && data.envelopes.length > 0 && <Campo rotulo="Já separo dinheiro num envelope" dica={f.envelopeId ? 'A conta mostra quanto falta separar e, ao pagar, usa o envelope.' : undefined}>{id => <select id={id} className="select" value={f.envelopeId ?? ''} onChange={e => m({ envelopeId: e.target.value })}><option value="">Não</option>{data.envelopes.map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}</select>}</Campo>}
      {f.repete !== 'unica' && <Campo rotulo="Termina em (opcional)">{id => <input id={id} type="date" className="input" value={f.fim ?? ''} onChange={e => m({ fim: e.target.value })} />}</Campo>}</details>
    {c && <Historico c={c} brl={brl} ver={l => abrir({ k: 'lancar', lanc: l })} />}
  </Modal>
}
/** o que já foi pago desta conta e se ela está subindo */
function Historico({ c, brl, ver }: { c: Compromisso; brl: (v: number) => string; ver: (l: Lancamento) => void }) {
  const { data } = useStore(), xs = pagamentosDe(data, c.id).filter(l => l.ref).sort((a, b) => b.data.localeCompare(a.data)), [tudo, setTudo] = useState(false)
  if (!xs.length) return null
  const cheios = xs.filter(l => !l.parcial), antes = cheios.slice(1, 4), media = antes.length ? antes.reduce((s, l) => s + l.valor, 0) / antes.length : 0, dif = media ? Math.round((cheios[0].valor - media) / media * 100) : 0, topo = Math.max(...xs.map(l => l.valor))
  return <div className="hist"><div className="qa-sec">{c.direcao === 'pagar' ? 'Pagamentos' : 'Recebimentos'}{media > 0 && <> · {Math.abs(dif) < 3 ? 'estável' : <b style={{ color: (dif > 0) === (c.direcao === 'pagar') ? 'var(--bad)' : 'var(--ok)' }}>{dif > 0 ? 'subiu' : 'caiu'} {Math.abs(dif)}%</b>}</>}</div>
    {xs.slice(0, tudo ? 60 : 4).map(l => <button type="button" key={l.id} className="hist-l" onClick={() => ver(l)}><span>{fmt(l.data)}/{l.data.slice(2, 4)}{l.parcial ? ' · parte' : ''}</span><i aria-hidden><b style={{ width: `${l.valor / topo * 100}%` }} /></i><span className="num">{brl(l.valor)}</span></button>)}
    {xs.length > 4 && !tudo && <button type="button" className="btn ghost sm" onClick={() => setTudo(true)}>Ver todos ({xs.length})</button>}</div>
}

function Pagar({ aberto, fechar, v }: P & { v: Vencimento }) {
  const { data, pagar, toast } = useStore(), brl = useBrl(), c = v.c, paga = c.direcao === 'pagar'
  const [valor, setValor] = useState(v.valor), [dia, setDia] = useState(today()), [conta, setConta] = useState(c.contaId ?? contaPadrao(data)), [escolha, setResto] = useState<'parte' | 'fim'>()
  const guardado = c.envelopeId ? Math.max(0, noEnvelope(data, c.envelopeId)) : 0, env = data.envelopes.find(e => e.id === c.envelopeId), dif = valor - v.valor,
    // diferença pequena costuma ser desconto; grande (ou fatura) é pagamento de uma parte
    resto = escolha ?? (!c.varia && (c.auto || valor < v.valor * .8) ? 'parte' : 'fim'), compras = c.auto ? comprasDaFatura(data, c.cartaoId!, v.chave) : []
  const ant = c.auto ? [] : pagamentosDe(data, c.id).filter(l => !l.parcial).slice(-3), media = ant.length > 1 ? ant.reduce((s, l) => s + l.valor, 0) / ant.length : 0, acima = paga && media && valor > media * 1.25 ? Math.round((valor / media - 1) * 100) : 0
  const div = paga ? [] : divisaoDe(data, v)?.itens.filter(i => i.valor) ?? []
  return <Modal open={aberto} onClose={fechar} title={`${paga ? 'Pagar' : 'Receber'} ${c.nome}`} footer={<Pe ok={dif < 0 && resto === 'parte' ? 'Anotar esta parte' : paga ? 'Marcar como paga' : 'Já recebi'} pode={valor > 0} onOk={() => { const parcial = dif < 0 && resto === 'parte'; pagar(v, valor, conta, dia, { parcial, extra: parcial || c.varia || c.auto ? undefined : dif || undefined }); play('chime'); gibiDo(paga ? 'gastar' : 'guardar'); fechar() }} />}>
    <CampoValor grande autoFocus valor={valor} onChange={setValor} rotulo="Valor" />
    {c.chave && <button type="button" className="btn soft" onClick={() => navigator.clipboard.writeText(c.chave!).then(() => toast('Copiado: agora é só colar no app do banco'), () => toast(c.chave!))}>{comIcones('📋 ')}Copiar {/^https?:/i.test(c.chave) ? 'link' : c.chave.replace(/\D/g, '').length >= 44 ? 'código do boleto' : 'chave Pix'}</button>}
    {acima > 0 && <p className="muted" style={{ margin: 0 }}>{comIcones('⚠️ ')}Está {acima}% acima da média dos últimos pagamentos.</p>}
    {v.partes > 0 && <p className="muted" style={{ margin: 0 }}>Já {paga ? 'pagou' : 'recebeu'} {brl(v.partes)} de {brl(v.total)}.</p>}
    {dif > 0 && !c.varia && <p className="muted" style={{ margin: 0 }}>{brl(dif)} a mais que o combinado: anoto como {paga ? 'juros ou multa' : 'extra'}.</p>}
    {dif < 0 && valor > 0 && !c.varia && <Seg value={resto} onChange={setResto} options={[{ v: 'fim', l: paga ? `Desconto de ${brl(-dif)}` : 'Veio menos' }, { v: 'parte', l: `Falta ${brl(-dif)}` }]} />}
    <div className="duas">
      <Campo rotulo={paga ? 'Paga em' : 'Recebido em'}>{id => <input id={id} type="date" className="input" value={dia} onChange={e => setDia(e.target.value || today())} />}</Campo>
      <Campo rotulo={paga ? 'Saiu de' : 'Entrou em'}>{id => <EscolheConta id={id} d={data} valor={conta} onChange={setConta} filtro={x => x.id !== c.cartaoId} />}</Campo>
    </div>
    {env && <p className="muted">{comIcones(env.icone)} O envelope {env.nome} tem {brl(guardado)}.{guardado < valor ? ` Os outros ${brl(valor - guardado)} saem da conta.` : ' Dá para cobrir tudo.'}</p>}
    {div.length > 0 && !v.partes && <p className="muted">Ao confirmar, já separo: {div.map(i => `${brl(i.valor)} em ${data.envelopes.find(e => e.id === i.envelopeId)?.nome}`).join(', ')}.</p>}
    {compras.length > 0 && <Compras xs={compras} />}
  </Modal>
}
const Compras = ({ xs }: { xs: Lancamento[] }) => { const { data } = useStore(); return <div><div className="qa-sec">Compras desta fatura</div>{[...xs].sort((a, b) => b.data.localeCompare(a.data)).map(l => <LinhaLanc key={l.id} l={l} d={data} comData />)}</div> }
/** Fatura de um cartão: a atual, as próximas e o que tem em cada uma. */
function Fatura({ aberto, fechar, conta }: P & { conta: Conta }) {
  const { data } = useStore(), { abrir } = useEditores(), brl = useBrl(), hoje = today(), c = data.contas.find(x => x.id === conta.id) ?? conta, liga = temFatura(c), atual = liga ? cicloDe(c, hoje) : undefined
  const vs = liga ? agenda(data, mais(hoje, -40), mais(hoje, 400), 'pagar').filter(v => v.c.auto && v.c.cartaoId === c.id && (!v.pago || v.ref >= hoje)) : [], [i, setI] = useState(0), v = vs[Math.min(i, vs.length - 1)]
  const usado = usadoNoCartao(data, c.id)
  return <Modal open={aberto} onClose={fechar} title={`${c.icone} ${c.nome}`} footer={<><Btn variant="ghost" style={{ marginRight: 'auto' }} onClick={() => abrir({ k: 'conta', c })}>Editar cartão</Btn>{v && !v.pago && <Btn variant="primary" onClick={() => abrir({ k: 'pagar', v })}>Pagar fatura</Btn>}</>}>
    {!liga ? <p className="muted">Diga em “Editar cartão” o dia em que a fatura fecha e o dia em que ela vence, e eu somo as compras sozinho.</p> : <>
      {vs.length > 1 && <div className="contas-rap" role="group" aria-label="Fatura">{vs.map((x, k) => <button type="button" key={x.chave} className={`chip ${x === v ? 'on' : ''}`} aria-pressed={x === v} onClick={() => setI(k)}>{fmt(x.ref)} · {brl(x.valor)}</button>)}</div>}
      {v ? <><div className="prev-v">{brl(v.pago ? v.pago.valor : v.valor)}</div><p className="muted" style={{ margin: 0 }}>{v.pago ? `paga em ${fmt(v.pago.data)}` : `vence ${fmt(v.ref)}`}{atual && mesmoVenc(v.c, atual.vence, v.chave) ? ` · fecha ${fmt(atual.fecha)}` : ''}</p><Compras xs={comprasDaFatura(data, c.id, v.chave)} /></> : <p className="muted">Nenhuma compra nas próximas faturas.</p>}
      <p className="muted" style={{ margin: 0 }}>Melhor dia para comprar: {c.fecha}. A compra desse dia em diante só vence na fatura seguinte.</p></>}
    {!!c.limite && <div><div className="row"><span className="muted">Limite usado</span><b>{brl(usado)} de {brl(c.limite)}</b></div><Barra pct={usado / c.limite * 100} cor={usado > c.limite * .8 ? 'var(--warn)' : c.cor} /><small className="muted">Sobram {brl(Math.max(0, c.limite - usado))}. As parcelas que ainda vão cair já contam.</small></div>}
  </Modal>
}
/** Várias contas pagas de uma vez, pelo valor combinado. */
function Lote({ aberto, fechar, vs }: P & { vs: Vencimento[] }) {
  const { mudar } = useStore(), brl = useBrl(), [fora, setFora] = useState<string[]>([]), [noDia, setNoDia] = useState(true), k = (v: Vencimento) => `${v.c.id}:${v.chave}`, xs = vs.filter(v => !fora.includes(k(v))), hoje = today()
  return <Modal open={aberto} onClose={fechar} title="Marcar várias como pagas" footer={<Pe ok={`Marcar ${xs.length}`} pode={xs.length > 0} onOk={() => { mudar(d => xs.reduce((a, v) => quitar(a, v, v.valor, v.c.contaId ?? contaPadrao(a), noDia && v.ref <= hoje ? v.ref : hoje), d), `${xs.length} ${xs.length === 1 ? 'conta paga' : 'contas pagas'} ✓`); play('chime'); fechar() }} />}>
    <div>{vs.map(v => <label key={k(v)} className="list-row marca"><input type="checkbox" checked={!fora.includes(k(v))} onChange={e => setFora(e.target.checked ? fora.filter(x => x !== k(v)) : [...fora, k(v)])} /><span style={{ flex: 1 }}>{v.c.nome} <small className="muted">{fmt(v.ref)}</small></span><b className="num">{brl(v.valor)}</b></label>)}</div>
    <label className="marca"><input type="checkbox" checked={noDia} onChange={e => setNoDia(e.target.checked)} /> As vencidas foram pagas no dia do vencimento</label>
    <p style={{ margin: 0 }}><b>Total {brl(xs.reduce((s, v) => s + v.valor, 0))}</b></p>
  </Modal>
}

function EdEnvelope({ aberto, fechar, e }: P & { e?: Envelope }) {
  const { data, mudar, apagar, toast, setSettings } = useStore(), [troco, setTroco] = useState(e && data.settings.troco?.envelopeId === e.id ? data.settings.troco.para : 0)
  const [f, setF] = useState<Partial<Envelope>>({ nome: '', icone: '🎯', cor: CORES[data.envelopes.length % CORES.length], ...e }), [ja, setJa] = useState(0)
  const m = (x: Partial<Envelope>) => setF(v => ({ ...v, ...x }))
  const ok = () => {
    const id = e?.id ?? uid(), n = { ...f, id, nome: f.nome!.trim(), meta: f.meta || undefined, prazo: f.prazo || undefined } as Envelope
    mudar(d => ({ ...d, envelopes: e ? d.envelopes.map(x => x.id === id ? n : x) : [...d.envelopes, n], movs: ja ? [...d.movs, { id: uid(), envelopeId: id, valor: ja, data: today() }] : d.movs })); if (troco || data.settings.troco?.envelopeId === id) setSettings({ troco: troco ? { envelopeId: id, para: troco } : undefined }); toast('Envelope salvo ✓'); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title={e ? 'Editar envelope' : 'Novo envelope'} footer={<Pe pode={!!f.nome?.trim()} onOk={ok} apagar={e && (async () => { if (await confirmar(`Apagar o envelope "${e.nome}"? O dinheiro que está nele volta para a conta.`, { ok: 'Apagar', perigo: true })) { apagar('envelopes', e.id, 'Envelope apagado'); fechar() } })} />}>
    <div className="nome-ico"><Campo rotulo="Ícone">{id => <input id={id} className="input" value={f.icone} onChange={x => m({ icone: x.target.value })} maxLength={8} />}</Campo>
      <Campo rotulo="Nome">{id => <input id={id} className="input" autoFocus={!e} value={f.nome} onChange={x => m({ nome: x.target.value })} placeholder="ex.: Reserva de emergência" />}</Campo></div>
    <EscolheCor valor={f.cor!} onChange={cor => m({ cor })} />
    <div className="duas"><Campo rotulo="Meta (opcional)">{id => <CampoValor id={id} valor={f.meta ?? 0} onChange={meta => m({ meta })} />}</Campo>
      <Campo rotulo="Até quando (opcional)">{id => <input id={id} type="date" className="input" value={f.prazo ?? ''} onChange={x => m({ prazo: x.target.value })} />}</Campo></div>
    {e && <label className="marca"><input type="checkbox" checked={!!f.arquivado} onChange={x => m({ arquivado: x.target.checked || undefined })} /> Arquivar (some da tela; se tiver dinheiro, ele continua guardado)</label>}
    <label className="marca"><input type="checkbox" checked={!!troco} onChange={x => setTroco(x.target.checked ? 100 : 0)} /> Guardar o troco dos gastos aqui</label>
    {troco > 0 && <Campo rotulo="Arredondar cada gasto" dica="Um gasto de R$ 7,40 guarda R$ 0,60 no primeiro caso.">{id => <select id={id} className="select" value={troco} onChange={x => setTroco(Number(x.target.value))}><option value={100}>Para o próximo real</option><option value={500}>Para múltiplos de R$ 5</option><option value={1000}>Para múltiplos de R$ 10</option></select>}</Campo>}
    {contasDeGuardar(data).length > 1 && <Campo rotulo="O dinheiro sai de qual conta?">{id => <EscolheConta id={id} d={data} valor={f.contaId ?? contaDoEnvelope(data, { ...f, id: '' } as Envelope)?.id} onChange={contaId => m({ contaId })} filtro={c => c.tipo !== 'cartao' && c.tipo !== 'vale'} />}</Campo>}
    {!e && <Campo rotulo="Já tem quanto guardado?" dica="Esse valor sai do saldo que a conta mostra, sem contar como gasto.">{id => <CampoValor id={id} valor={ja} onChange={setJa} />}</Campo>}
  </Modal>
}

function Mover({ aberto, fechar, e, tira }: P & { e: Envelope; tira?: boolean }) {
  const { data, mudar } = useStore(), brl = useBrl(), tem = noEnvelope(data, e.id)
  const [v, setV] = useState(0), [par, setPar] = useState(''), outros = envelopesVivos(data).filter(x => x.id !== e.id), p = outros.find(x => x.id === par), limite = tira ? tem : p ? Math.max(0, noEnvelope(data, p.id)) : Infinity, demais = v > limite, conta = contaDoEnvelope(data, e), fica = conta && !p ? naConta(data, conta.id) + (tira ? v : -v) : undefined
  return <Modal open={aberto} onClose={fechar} title={`${tira ? 'Tirar de' : 'Guardar em'} ${e.nome}`} footer={<Pe ok={tira ? 'Tirar' : 'Guardar'} pode={v > 0 && !demais} onOk={() => {
    mudar(d => ({ ...d, envelopes: d.envelopes.map(x => x.id === e.id && !x.contaId && conta ? { ...x, contaId: conta.id } : x), movs: [...d.movs, { id: uid(), envelopeId: e.id, valor: tira ? -v : v, data: today(), obs: p ? `${tira ? 'para' : 'de'} ${p.nome}` : undefined }, ...(p ? [{ id: uid(), envelopeId: p.id, valor: tira ? v : -v, data: today(), obs: `${tira ? 'de' : 'para'} ${e.nome}` }] : [])] }), p && tira ? `${brl(v)} foi para ${p.nome} ✓` : tira ? `${brl(v)} voltou para ${conta?.nome ?? 'a conta'} ✓` : p ? `${brl(v)} em ${e.nome} ✓` : `${brl(v)} saiu de ${conta?.nome ?? 'sua conta'} e foi para ${e.nome} ✓`); if (!tira) gibiDo(e.meta && tem + v >= e.meta && tem < e.meta ? 'cheer' : 'guardar'); fechar() }} />}>
    <CampoValor grande autoFocus valor={v} onChange={setV} rotulo="Valor" />
    {outros.length > 0 && <Campo rotulo={tira ? 'Vai para' : 'Vem de'}>{id => <select id={id} className="select" value={par} onChange={x => setPar(x.target.value)}><option value="">{conta?.nome ?? 'Conta'}</option>{outros.map(x => <option key={x.id} value={x.id}>{x.nome} · {brl(Math.max(0, noEnvelope(data, x.id)))}</option>)}</select>}</Campo>}
    <p className={demais ? 'erro' : 'muted'}>{demais && p && !tira ? `${p.nome} só tem ${brl(limite)}. ` : ''}Hoje tem {brl(tem)}{e.meta && !tira && tem < e.meta ? `. Faltam ${brl(e.meta - tem)} para a meta` : ''}.</p>
    {fica !== undefined && v > 0 && !demais && <p className={fica < 0 ? 'erro' : 'muted'}>{conta!.nome} fica com {brl(fica)}.{fica < 0 ? ' Confira se falta anotar alguma entrada.' : ''}</p>}
  </Modal>
}

/** Divide um recebimento entre os envelopes; o que sobrar é livre. */
function Dividir({ aberto, fechar, v }: P & { v: Vencimento }) {
  const { data, mudar, toast } = useStore(), brl = useBrl()
  const [q, setQ] = useState<Record<string, number>>(() => Object.fromEntries((divisaoDe(data, v)?.itens ?? []).map(i => [i.envelopeId, i.valor])))
  const [todos, setTodos] = useState(false), [emPct, setEmPct] = useState(false)
  const total = Object.values(q).reduce((a, b) => a + b, 0), sobra = v.valor - total
  const ok = () => {
    const itens = Object.entries(q).filter(([, x]) => x > 0).map(([envelopeId, valor]) => ({ envelopeId, valor }))
    mudar(d => {
      // "repetir": vale para este recebimento e para os próximos 11 meses do mesmo compromisso
      const refs = todos && v.c.repete === 'mensal' ? proximas(v.chave, Number(v.c.inicio.slice(8))) : [v.chave], ids = refs.map(r => `${v.c.id}:${r}`)
      return { ...d, divisoes: [...d.divisoes.filter(x => !ids.includes(x.id)), ...ids.map(i => ({ id: i, itens }))] }
    }); toast('Divisão salva ✓'); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title={`Dividir ${v.c.nome} · ${fmt(v.ref)}`} footer={<Pe onOk={ok} />}>
    <p className="muted" style={{ margin: 0 }}>Recebe {brl(v.valor)}. As contas do período já são descontadas no plano; aqui você escolhe quanto vai para cada envelope.</p>
    <Seg value={emPct ? 'p' : 'v'} onChange={x => setEmPct(x === 'p')} options={[{ v: 'v', l: 'Em reais' }, { v: 'p', l: 'Em %' }]} />
    {data.envelopes.filter(e => !e.arquivado || q[e.id]).map(e => { const c = data.compromissos.find(x => x.envelopeId === e.id && x.direcao === 'pagar'), f = c ? falta(data, c) : 0
      return <Campo key={e.id} rotulo={`${e.icone} ${e.nome}${f ? ` · falta ${brl(f)}` : ''}`}>{i => emPct ? <span className="valor-in"><input id={i} type="number" inputMode="decimal" min={0} max={100} step="any" value={v.valor && q[e.id] ? Math.round(q[e.id] / v.valor * 1000) / 10 : ''} onChange={x => setQ(o => ({ ...o, [e.id]: Math.round(v.valor * (Number(x.target.value) || 0) / 100) }))} /><i>% · {brl(q[e.id] ?? 0)}</i></span> : <CampoValor id={i} valor={q[e.id] ?? 0} onChange={x => setQ(o => ({ ...o, [e.id]: x }))} />}</Campo> })}
    {v.c.repete === 'mensal' && <label className="marca"><input type="checkbox" checked={todos} onChange={e => setTodos(e.target.checked)} /> Repetir esta divisão nos próximos 12 meses</label>}
    <p className={sobra < 0 ? 'erro' : ''}><b>{sobra < 0 ? `Passou ${brl(-sobra)} do valor` : `Sobra ${brl(sobra)} antes das contas`}</b></p>
  </Modal>
}
const proximas = (ref: string, dia: number) => Array.from({ length: 12 }, (_, i) => { const [y, m] = ref.split('-').map(Number), u = new Date(y, m + i, 0); return `${u.getFullYear()}-${String(u.getMonth() + 1).padStart(2, '0')}-${String(Math.min(dia, u.getDate())).padStart(2, '0')}` })

const NOMES_LISTA: Record<Lista, string> = { urgentes: 'Urgentes', mercado: 'Mercado', desejos: 'Desejos' }
function EdItem({ aberto, fechar, lista, i, pre }: P & { lista: Lista; i?: ItemCompra; pre?: Partial<ItemCompra> }) {
  const { data, salvar, apagar, toast } = useStore(), brl = useBrl()
  const [f, setF] = useState<Partial<ItemCompra>>({ lista, nome: '', ...pre, ...i }), m = (x: Partial<ItemCompra>) => setF(v => ({ ...v, ...x }))
  const ult = f.nome ? ultimaCompra(data.compras, f.nome) : undefined, l = f.lista!
  const ok = () => {
    const lido = i ? { nome: f.nome!.trim() } : lerItem(f.nome!), link = f.link?.trim()
    salvar('itens', { criadoEm: new Date().toISOString(), ...f, ...lido, secao: f.secao || (l === 'mercado' ? secaoPara(data.compras, lido.nome) : undefined), prazo: f.prazo || undefined, link: link ? (/^https?:\/\//i.test(link) ? link : `https://${link}`) : undefined, envelopeId: f.envelopeId || undefined, preco: f.preco || undefined, ...(l === 'desejos' && f.preco && f.preco !== i?.preco ? { precos: [...(f.precos ?? []).filter(p => p.data !== today()), { data: today(), valor: f.preco }].slice(-60) } : {}) })
    toast(i ? 'Salvo ✓' : `${lido.nome} na lista ${NOMES_LISTA[l].toLowerCase()} ✓`); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title={i ? 'Editar item' : 'Novo item'} footer={<Pe pode={!!f.nome?.trim()} onOk={ok} apagar={i && (() => { apagar('itens', i.id, `"${i.nome}" saiu da lista`); fechar() })} />}>
    <Seg value={l} onChange={v => m({ lista: v })} options={(['urgentes', 'mercado', 'desejos'] as const).map(v => ({ v, l: NOMES_LISTA[v] }))} />
    <Campo rotulo="O que é?" dica={l === 'mercado' && !i ? 'Pode escrever a quantidade junto: "2 kg batata".' : undefined}>{id => <input id={id} className="input" autoFocus value={f.nome} onChange={e => m({ nome: e.target.value })} onKeyDown={e => { if (e.key === 'Enter' && f.nome?.trim()) ok() }} />}</Campo>
    {l === 'mercado' && <div className="tres-c">
      <Campo rotulo="Quantidade">{id => <input id={id} className="input" type="number" min={0} step="any" value={f.qtd ?? ''} onChange={e => m({ qtd: Number(e.target.value) || undefined })} />}</Campo>
      <Campo rotulo="Unidade">{id => <select id={id} className="select" value={f.un ?? 'un'} onChange={e => m({ un: e.target.value })}>{['un', 'kg', 'g', 'l', 'ml', 'pct', 'cx', 'dz'].map(u => <option key={u}>{u}</option>)}</select>}</Campo>
      <Campo rotulo="Seção">{id => <select id={id} className="select" value={f.secao ?? ''} onChange={e => m({ secao: e.target.value })}><option value="">Automática</option>{secoesDe(data.settings.secoes).map(s => <option key={s.nome} value={s.nome}>{s.nome}</option>)}</select>}</Campo></div>}
    <Campo rotulo={l === 'mercado' ? 'Preço por unidade' : 'Preço'} dica={ult ? `Da última vez: ${brl(ult.preco!)}${ult.loja ? ` em ${ult.loja}` : ''}, ${fmt(ult.data)}` : undefined}>{id => <CampoValor id={id} valor={f.preco ?? 0} onChange={preco => m({ preco })} />}</Campo>
    <Precos nome={f.nome ?? ''} />
    {l === 'urgentes' && <Campo rotulo="Até quando? (opcional)">{id => <input id={id} type="date" className="input" value={f.prazo ?? ''} onChange={e => m({ prazo: e.target.value })} />}</Campo>}
    {l === 'desejos' && <>
      {!!f.precos?.length && <Vistos precos={f.precos} agora={f.preco} />}
      <Anexos xs={f.anexos} onChange={anexos => m({ anexos })} rotulo="Foto" />
      <Campo rotulo="Link da loja">{id => <input id={id} className="input" inputMode="url" value={f.link ?? ''} onChange={e => m({ link: e.target.value })} placeholder="https://" />}</Campo>
      <div className="duas"><Campo rotulo="Prioridade">{id => <select id={id} className="select" value={f.prioridade ?? 'media'} onChange={e => m({ prioridade: e.target.value as ItemCompra['prioridade'] })}><option value="alta">Alta</option><option value="media">Média</option><option value="baixa">Baixa</option></select>}</Campo>
        <Campo rotulo="Guardando num envelope">{id => <select id={id} className="select" value={f.envelopeId ?? ''} onChange={e => m({ envelopeId: e.target.value })}><option value="">Não</option>{data.envelopes.map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}</select>}</Campo></div></>}
  </Modal>
}

/** preços vistos de um desejo: a promoção é de verdade? */
function Vistos({ precos, agora }: { precos: NonNullable<ItemCompra['precos']>; agora?: number }) {
  const brl = useBrl(), menor = precos.reduce((a, b) => b.valor < a.valor ? b : a), media = precos.reduce((s, p) => s + p.valor, 0) / precos.length, topo = Math.max(...precos.map(p => p.valor))
  return <div className="bloco"><b>Preços que você viu</b>{precos.slice(-6).reverse().map(p => <div key={p.data} className="hist-l"><span>{fmt(p.data)}/{p.data.slice(2, 4)}</span><i aria-hidden><b style={{ width: `${p.valor / topo * 100}%` }} /></i><span className="num">{brl(p.valor)}</span></div>)}
    {!!agora && precos.length > 1 && <small className="muted">{agora <= menor.valor ? 'É o menor preço que você já viu ✓' : agora < media * .97 ? `Abaixo da média, mas já esteve a ${brl(menor.valor)} em ${fmt(menor.data)}.` : `Não é promoção: já esteve a ${brl(menor.valor)} em ${fmt(menor.data)}.`}</small>}{precos.length < 2 && <small className="muted">Mude o preço quando olhar a loja de novo e eu guardo a história.</small>}</div>
}
/** preços já pagos e onde saiu mais barato */
function Precos({ nome }: { nome: string }) {
  const { data } = useStore(), brl = useBrl(), { xs, lojas } = precosDe(data.compras, nome); if (xs.length < 2) return null
  const topo = Math.max(...xs.slice(0, 8).map(x => x.preco!))
  return <details className="mais-op"><summary>Histórico de preço{lojas.length > 1 ? ` · mais barato em ${lojas[0].loja}` : ''}</summary>{xs.slice(0, 8).map(x => <div key={x.id} className="hist-l"><span>{fmt(x.data)}/{x.data.slice(2, 4)}{x.loja ? ` · ${x.loja}` : ''}</span><i aria-hidden><b style={{ width: `${x.preco! / topo * 100}%` }} /></i><span className="num">{brl(x.preco!)}</span></div>)}</details>
}
function ColarLista({ aberto, fechar, lista }: P & { lista: Lista }) {
  const { data, mudar } = useStore(), [t, setT] = useState(''), ja = new Set(data.itens.filter(i => i.lista === lista).map(i => norm(i.nome)))
  const itens = separarLista(t).map(lerItem).filter((x, k, a) => x.nome && !ja.has(norm(x.nome)) && a.findIndex(y => norm(y.nome) === norm(x.nome)) === k)
  return <Modal open={aberto} onClose={fechar} title="Colar uma lista" footer={<Pe ok={itens.length ? `Pôr ${itens.length} ${itens.length === 1 ? 'item' : 'itens'}` : 'Pôr na lista'} pode={itens.length > 0} onOk={() => { const agora = new Date().toISOString(); mudar(d => ({ ...d, itens: [...d.itens, ...itens.map(x => ({ ...x, id: uid(), lista, criadoEm: agora, ...(lista === 'mercado' ? { secao: secaoPara(d.compras, x.nome), preco: ultimaCompra(d.compras, x.nome)?.preco } : {}) }))] }), `${itens.length} ${itens.length === 1 ? 'item entrou' : 'itens entraram'} na lista ✓`); fechar() }} />}>
    <Campo rotulo="Um item por linha, ou separados por vírgula">{id => <textarea id={id} className="input" rows={7} autoFocus value={t} onChange={e => setT(e.target.value)} placeholder={'2 kg de arroz\nleite\npão, café, banana'} />}</Campo>
    {itens.length > 0 && <div className="contas-rap">{itens.map(x => <span key={x.nome} className="chip">{x.qtd ? `${String(x.qtd).replace('.', ',')} ${x.un} ` : ''}{x.nome}</span>)}</div>}
  </Modal>
}
/** corredores do mercado: ordem e os que a pessoa criou */
function Secoes({ aberto, fechar }: P) {
  const { data, setSettings } = useStore(), xs = secoesDe(data.settings.secoes), [novo, setNovo] = useState('')
  const por = (n: { nome: string; icone: string }[]) => setSettings({ secoes: n.map(({ nome, icone }) => ({ nome, icone })) }), anda = (k: number, p: number) => { const n = [...xs]; [n[k], n[k + p]] = [n[k + p], n[k]]; por(n) }
  return <Modal open={aberto} onClose={fechar} title="Seções do mercado" footer={<Pe ok="Pronto" onOk={fechar} />}>
    <p className="muted" style={{ margin: 0 }}>Deixe na ordem em que você anda pelo mercado.</p>
    <div>{xs.map((s, k) => <div key={s.nome} className="list-row"><span style={{ flex: 1 }}>{comIcones(s.icone)} {s.nome}</span>{!SECOES.some(x => x.nome === s.nome) && <button className="btn sm ghost" onClick={() => por(xs.filter(x => x !== s))}>Tirar</button>}<button className="btn sm ghost icon" aria-label={`Subir ${s.nome}`} disabled={!k} onClick={() => anda(k, -1)}>↑</button><button className="btn sm ghost icon" aria-label={`Descer ${s.nome}`} disabled={k === xs.length - 1} onClick={() => anda(k, 1)}>↓</button></div>)}</div>
    <form className="row" onSubmit={e => { e.preventDefault(); const nome = novo.trim(); if (nome && !xs.some(x => norm(x.nome) === norm(nome))) { por([...xs, { nome, icone: '🛒' }]); setNovo('') } }}><input className="input" style={{ flex: 1 }} aria-label="Nova seção" placeholder="Nova seção, ex.: Congelados" value={novo} onChange={e => setNovo(e.target.value)} /><Btn type="submit" disabled={!novo.trim()}>Criar</Btn></form>
  </Modal>
}
function EdDivida({ aberto, fechar, x, quem = 'eu' }: P & { x?: Divida; quem?: Divida['quem'] }) {
  const { salvar, apagar, toast } = useStore(), [f, setF] = useState<Partial<Divida>>({ nome: '', quem, total: 0, inicio: today(), ...x }), [j, setJ] = useState(x?.juros ? String(x.juros).replace('.', ',') : ''), m = (y: Partial<Divida>) => setF(v => ({ ...v, ...y })), eu = f.quem === 'eu'
  return <Modal open={aberto} onClose={fechar} title={x ? 'Editar' : eu ? 'Nova dívida' : 'Alguém me deve'} footer={<Pe pode={!!f.nome?.trim() && !!f.total} onOk={() => { salvar('dividas', { ...f, nome: f.nome!.trim(), juros: Number(j.replace(',', '.')) || undefined, parcela: f.parcela || undefined }); toast('Salvo ✓'); fechar() }} apagar={x && (() => { apagar('dividas', x.id, `"${x.nome}" apagada (os pagamentos continuam em Gastos)`); fechar() })} />}>
    <Campo rotulo={eu ? 'Para quem, ou do quê?' : 'Quem me deve?'}>{id => <input id={id} className="input" autoFocus={!x} value={f.nome} onChange={e => m({ nome: e.target.value })} placeholder={eu ? 'ex.: Empréstimo do banco' : 'ex.: Um amigo'} />}</Campo>
    <div className="duas"><Campo rotulo={eu ? 'Quanto devo ao todo' : 'Quanto me deve'}>{id => <CampoValor id={id} valor={f.total ?? 0} onChange={total => m({ total })} />}</Campo><Campo rotulo="Parcela por mês (opcional)">{id => <CampoValor id={id} valor={f.parcela ?? 0} onChange={parcela => m({ parcela })} />}</Campo></div>
    {eu && <Campo rotulo="Juros ao mês, em % (opcional)" dica="Serve para montar a ordem de quitação.">{id => <input id={id} className="input" inputMode="decimal" value={j} onChange={e => setJ(e.target.value.replace(/[^\d.,]/g, ''))} placeholder="ex.: 2,5" />}</Campo>}
    <p className="muted" style={{ margin: 0 }}>Isto não mexe no saldo. O que você {eu ? 'pagar' : 'receber'} aqui vira lançamento e abate do total.</p>
  </Modal>
}
function PagarDivida({ aberto, fechar, x }: P & { x: Divida }) {
  const { data, mudar } = useStore(), brl = useBrl(), resta = devido(data, x), eu = x.quem === 'eu', [valor, setValor] = useState(Math.min(resta, x.parcela ?? resta)), [conta, setConta] = useState(contaPadrao(data)), [dia, setDia] = useState(today())
  return <Modal open={aberto} onClose={fechar} title={x.nome} footer={<Pe ok={eu ? 'Paguei' : 'Recebi'} pode={valor > 0} onOk={() => { mudar(d => ({ ...d, lancamentos: [...d.lancamentos, { id: uid(), tipo: eu ? 'gasto' as const : 'entrada' as const, valor, data: dia, descricao: x.nome, contaId: conta, dividaId: x.id, criadoEm: new Date().toISOString() }] }), valor >= resta ? `${x.nome}: quitada! 🎉` : `Faltam ${brl(resta - valor)}`); play('chime'); if (valor >= resta) gibiDo('cheer'); fechar() }} />}>
    <CampoValor grande autoFocus valor={valor} onChange={setValor} rotulo="Valor" /><p className="muted" style={{ margin: 0 }}>Faltam {brl(resta)} de {brl(x.total)}.</p>
    <div className="duas"><Campo rotulo={eu ? 'Saiu de' : 'Entrou em'}>{id => <EscolheConta id={id} d={data} valor={conta} onChange={setConta} />}</Campo><Campo rotulo="Data">{id => <input id={id} type="date" className="input" value={dia} onChange={e => setDia(e.target.value || today())} />}</Campo></div>
  </Modal>
}
/** tudo que entrou e saiu de um envelope */
function Extrato({ aberto, fechar, e }: P & { e: Envelope }) {
  const { data, mudar } = useStore(), { abrir } = useEditores(), brl = useBrl(), [ed, setEd] = useState<MovEnvelope | null>(null), [n, setN] = useState(60)
  const ms = data.movs.filter(m => m.envelopeId === e.id).map((m, k) => ({ m, k })).sort((a, b) => b.m.data.localeCompare(a.m.data) || b.k - a.k).map(x => x.m)
  const porque = (m: MovEnvelope) => m.obs ?? (m.lancId ? data.lancamentos.find(l => l.id === m.lancId)?.descricao : undefined) ?? (m.valor > 0 ? 'Guardei' : 'Tirei')
  return <Modal open={aberto} onClose={fechar} title={`${e.icone} ${e.nome}`} footer={<><Btn variant="ghost" style={{ marginRight: 'auto' }} onClick={() => abrir({ k: 'envelope', e })}>Editar envelope</Btn><Btn variant="soft" onClick={() => abrir({ k: 'mover', e })}>Guardar</Btn></>}>
    <div className="prev-v">{brl(noEnvelope(data, e.id))}</div>
    {!ms.length && <p className="muted">Nada entrou ou saiu ainda.</p>}
    <div>{ms.slice(0, n).map(m => ed?.id === m.id ? <div key={m.id} className="so-este"><div className="duas"><CampoValor rotulo="Valor" valor={Math.abs(ed.valor)} onChange={v => setEd({ ...ed, valor: ed.valor < 0 ? -v : v })} /><input type="date" aria-label="Data" className="input" value={ed.data} onChange={x => setEd({ ...ed, data: x.target.value || ed.data })} /></div>
        <div className="row wrap"><Btn variant="sm ghost" style={{ color: 'var(--bad)' }} onClick={() => { mudar(d => ({ ...d, movs: d.movs.filter(x => x.id !== m.id) }), 'Movimentação apagada'); setEd(null) }}>Apagar</Btn><Btn variant="sm ghost" onClick={() => setEd(null)}>Cancelar</Btn><Btn variant="sm primary" disabled={!ed.valor} onClick={() => { mudar(d => ({ ...d, movs: d.movs.map(x => x.id === m.id ? ed : x) }), 'Movimentação corrigida ✓'); setEd(null) }}>Salvar</Btn></div></div>
      : <button key={m.id} type="button" className="ext-l" onClick={() => { const l = m.lancId && data.lancamentos.find(x => x.id === m.lancId); if (l && l.tipo === 'gasto') abrir({ k: 'lancar', lanc: l }); else setEd(m) }}><span><b>{porque(m)}</b><small className="muted">{fmt(m.data)}/{m.data.slice(2, 4)}</small></span><b className="num" style={{ color: m.valor < 0 ? 'var(--bad)' : 'var(--ok)' }}>{m.valor > 0 ? '+' : ''}{brl(m.valor)}</b></button>)}</div>
    {ms.length > n && <Btn variant="sm ghost" onClick={() => setN(n + 100)}>Ver mais antigas</Btn>}
  </Modal>
}
/** gráfico e valores anotados de um investimento */
function Historia({ aberto, fechar, i }: P & { i: Investimento }) {
  const { data, salvar } = useStore(), { abrir } = useEditores(), brl = useBrl(), x = data.investimentos.find(y => y.id === i.id) ?? i, r = rendeuNoMes(x), p = pontoEm(x)
  return <Modal open={aberto} onClose={fechar} title={x.nome} footer={<><Btn variant="ghost" style={{ marginRight: 'auto' }} onClick={() => abrir({ k: 'aporte', i: x })}>Aporte ou resgate</Btn><Btn variant="primary" onClick={() => abrir({ k: 'invest', i: x })}>Atualizar valor</Btn></>}>
    <div className="prev-v">{brl(p.atual)}</div>
    <p className="muted" style={{ margin: 0 }}>Aplicou {brl(p.aplicado)} · rendeu {brl(p.atual - p.aplicado)} ao todo{r !== null ? ` · ${r >= 0 ? '+' : ''}${brl(r)} neste mês` : ''}</p>
    {x.hist.length > 1 && <div style={{ height: 180 }}><Area fmt={brl} nomes={['Aplicado', 'Vale']} data={x.hist.slice(-24).map((h, k, a) => ({ label: k === 0 || k === a.length - 1 ? fmt(h.data) : '', a: h.aplicado, b: h.atual }))} /></div>}
    <div>{[...x.hist].reverse().slice(0, 24).map(h => <div key={h.data} className="list-row"><span style={{ flex: 1 }}>{fmt(h.data)}/{h.data.slice(2, 4)}{h.auto && <small className="muted"> · {x.cdi ? 'estimado pelo CDI' : 'pela cotação'}</small>}</span><span className="num">{brl(h.atual)}</span>{x.hist.length > 1 && <button className="btn sm ghost icon" aria-label={`Apagar o valor de ${fmt(h.data)}`} onClick={() => salvar('investimentos', { ...x, hist: x.hist.filter(y => y !== h) })}>×</button>}</div>)}</div>
  </Modal>
}

/** Fim da compra do mercado: o total vira um gasto e os preços ficam guardados para a próxima. */
function Terminar({ aberto, fechar }: P) {
  const { data, mudar } = useStore(), brl = useBrl(), feitos = data.itens.filter(i => i.lista === 'mercado' && i.feito)
  const [valor, setValor] = useState(() => totalLista(feitos)), [loja, setLoja] = useState(() => data.compras.filter(c => c.loja).at(-1)?.loja ?? ''), [conta, setConta] = useState(contaPadrao(data)), [dia, setDia] = useState(today()), [partes, setPartes] = useState<{ cat: string; valor: number }[]>([])
  const cat0 = data.categorias.some(c => c.id === 'mercado') ? 'mercado' : undefined, fora = partes.filter(p => p.valor > 0), resto = valor - fora.reduce((s, p) => s + p.valor, 0)
  const ok = () => {
    const ids = new Set(feitos.map(i => i.id))
    mudar(d => ({ ...(d.settings.despensa ? guardarNaDespensa(d, feitos) : d), itens: d.itens.filter(i => !ids.has(i.id)),
      compras: [...d.compras, ...feitos.map(i => ({ id: uid(), nome: i.nome, data: dia, preco: i.preco, loja: loja.trim() || undefined, secao: i.secao, un: i.un }))],
      lancamentos: [...d.lancamentos, ...[{ cat: cat0, valor: resto }, ...fora].filter(p => p.valor > 0).map(p => ({ id: uid(), tipo: 'gasto' as const, valor: p.valor, data: dia, descricao: loja.trim() || 'Mercado', contaId: conta, categoriaId: p.cat || undefined, criadoEm: new Date().toISOString() }))] }), 'Compra terminada: virou gasto em Mercado ✓')
    play('coin'); gibiDo('gastar'); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title="Terminar compra" footer={<Pe ok="Lançar gasto" pode={valor > 0 && resto >= 0} onOk={ok} />}>
    <CampoValor grande autoFocus valor={valor} onChange={setValor} rotulo="Total da compra" />
    <p className="muted" style={{ margin: 0 }}>{feitos.length} {feitos.length === 1 ? 'item marcado' : 'itens marcados'}. Confira o total com o da nota: a soma usa só os itens com preço.</p>
    <div className="duas"><Campo rotulo="Onde foi?">{id => <input id={id} className="input" value={loja} onChange={e => setLoja(e.target.value)} placeholder="Nome do mercado" />}</Campo>
      <Campo rotulo="Saiu de">{id => <EscolheConta id={id} d={data} valor={conta} onChange={setConta} />}</Campo></div>
    <Campo rotulo="Data">{id => <input id={id} type="date" className="input" value={dia} onChange={e => setDia(e.target.value || today())} />}</Campo>
    {partes.map((p, k) => <div key={k} className="duas"><EscolheCategoria rotulo={`Outra categoria ${k + 1}`} d={data} tipo="gasto" valor={p.cat} onChange={cat => setPartes(partes.map((x, i) => i === k ? { ...x, cat } : x))} /><CampoValor rotulo={`Valor da outra categoria ${k + 1}`} valor={p.valor} onChange={valor => setPartes(partes.map((x, i) => i === k ? { ...x, valor } : x))} /></div>)}
    {partes.length > 0 && <p className={resto < 0 ? 'erro' : 'muted'} style={{ margin: 0 }}>{resto < 0 ? `Passou ${brl(-resto)} do total` : `${brl(resto)} ficam em Mercado`}</p>}
    {partes.length < 4 && <button type="button" className="btn ghost sm" onClick={() => setPartes([...partes, { cat: '', valor: 0 }])}>+ Parte da nota é de outra categoria</button>}
  </Modal>
}

function EdInvest({ aberto, fechar, i }: P & { i?: Investimento }) {
  const { salvar, mudar, apagar, toast } = useStore(), p = i ? pontoEm(i, '9999-12-31') : undefined
  const [f, setF] = useState<Partial<Investimento>>({ nome: '', tipo: 'cdb', ...i }), m = (x: Partial<Investimento>) => setF(v => ({ ...v, ...x }))
  const [papel, setPapel] = useState(i?.papel ?? ''), [qtd, setQtd] = useState(mostraQtd(i?.qtd)), [cdiP, setCdiP] = useState(i?.cdi ? String(i.cdi).replace('.', ',') : ''), { data } = useStore(), rende = Number(cdiP.replace(',', '.')) || undefined
  const [apl, setApl] = useState(p?.aplicado ?? 0), [at, setAt] = useState(p?.atual ?? 0), [dia, setDia] = useState(today()), [sai, setSai] = useState<'ja' | 'conta'>('ja'), [conta, setConta] = useState(() => contasDeGuardar(data).find(c => c.id === contaPadrao(data))?.id ?? contasDeGuardar(data)[0]?.id ?? '')
  const cota = TEM_COTACAO.includes(f.tipo!), cripto = f.tipo === 'cripto', pp = limparPapel(papel), q = lerQtd(qtd), papelOk = !cota || (!pp && !qtd.trim()) || (papelCerto(f.tipo!, pp) && !!q)
  const ok = () => {
    const b = { ...f, papel: cota && pp ? pp : undefined, qtd: cota && pp ? q : undefined, nome: f.nome!.trim(), vencimento: f.vencimento || undefined, cdi: rende && rende <= 300 ? rende : undefined, envelopeId: f.envelopeId || undefined, hist: i?.hist ?? [], id: i?.id ?? uid() } as Investimento
    if (!i && sai === 'conta' && conta) {
      const id = uid(), usa = b.envelopeId ? Math.min(apl, Math.max(0, noEnvelope(data, b.envelopeId))) : 0
      mudar(d => ({ ...d, investimentos: [...d.investimentos, comPonto(b, dia, apl, at || apl)], movs: usa ? [...d.movs, { id: uid(), envelopeId: b.envelopeId!, valor: -usa, data: dia, lancId: id, obs: `Foi para ${b.nome}` }] : d.movs,
        lancamentos: [...d.lancamentos, { id, tipo: 'transferencia' as const, valor: apl, data: dia, descricao: `Aporte: ${b.nome}`, contaId: conta, investimentoId: b.id, cotas: b.qtd, criadoEm: new Date().toISOString() }] }))
    } else salvar('investimentos', !p || p.aplicado !== apl || p.atual !== (at || apl) || dia !== today() ? comPonto(b, dia, apl, at || apl) : b); if (b.papel && (b.papel !== i?.papel || b.qtd !== i?.qtd)) buscarLogo(); toast('Carteira atualizada ✓'); fechar()
  }
  const norma = norm(f.nome ?? '')
  return <Modal open={aberto} onClose={fechar} title={i ? 'Atualizar investimento' : 'Novo investimento'} footer={<Pe pode={!!norma && apl > 0 && papelOk} onOk={ok} apagar={i && (async () => { if (await confirmar(`Tirar "${i.nome}" da carteira? O histórico dele some junto.`, { ok: 'Tirar', perigo: true })) { apagar('investimentos', i.id, 'Investimento apagado'); fechar() } })} />}>
    <Campo rotulo="Nome">{id => <input id={id} className="input" autoFocus={!i} value={f.nome} onChange={e => m({ nome: e.target.value })} placeholder="ex.: CDB do banco" />}</Campo>
    <div className="duas"><Campo rotulo="Tipo">{id => <select id={id} className="select" value={f.tipo} onChange={e => m({ tipo: e.target.value as TipoInvest })}>{Object.entries(TIPOS_INVEST).map(([k, t]) => <option key={k} value={k}>{t.nome}</option>)}</select>}</Campo>
      <Campo rotulo="Vencimento (opcional)">{id => <input id={id} type="date" className="input" value={f.vencimento ?? ''} onChange={e => m({ vencimento: e.target.value })} />}</Campo></div>
    <div className="duas"><Campo rotulo="Total aplicado">{id => <CampoValor id={id} valor={apl} onChange={setApl} />}</Campo>
      <Campo rotulo={dia === today() ? 'Vale hoje' : 'Valia'}>{id => <CampoValor id={id} valor={at} onChange={setAt} />}</Campo></div>
    {!i && conta && <><div className="field"><span className="rot">De onde veio esse dinheiro?</span><Seg value={sai} onChange={setSai} options={[{ v: 'ja', l: 'Já estava investido' }, { v: 'conta', l: 'Tirar da conta' }]} /></div>
      {sai === 'conta' && <Campo rotulo="Sai de">{id => <EscolheConta id={id} d={data} valor={conta} onChange={setConta} filtro={c => c.tipo !== 'cartao' && c.tipo !== 'vale'} />}</Campo>}</>}
    {cota && <><div className="duas"><Campo rotulo={cripto ? 'Sigla (opcional)' : 'Código na bolsa (opcional)'}>{id => <input id={id} className="input" autoCapitalize="characters" autoComplete="off" value={papel} onChange={e => setPapel(e.target.value)} placeholder={cripto ? 'ex.: BTC' : f.tipo === 'fii' ? 'ex.: HGLG11' : 'ex.: PETR4'} />}</Campo>
      <Campo rotulo="Quantidade">{id => <input id={id} className="input" inputMode="decimal" value={qtd} onChange={e => setQtd(e.target.value)} placeholder={cripto ? 'ex.: 0,015' : 'ex.: 10'} />}</Campo></div>
      <small className={papelOk ? 'muted' : 'erro'}>{papelOk ? `Com os dois, o valor de hoje chega sozinho pela internet. Só ${cripto ? 'a sigla' : 'o código'} é enviado, nunca a quantidade.` : cripto && pp && !papelCerto('cripto', pp) ? 'Ainda não conheço essa sigla. Deixe em branco e digite o valor.' : pp && !papelCerto(f.tipo!, pp) ? 'O código tem quatro letras e um número, como PETR4 ou HGLG11.' : 'Preencha o código e a quantidade, ou deixe os dois em branco.'}</small></>}
    {['cdb', 'lci', 'tesouro', 'fundo', 'outro'].includes(f.tipo!) && <Campo rotulo="Rende quantos % do CDI? (opcional)" dica={rende ? data.settings.taxas?.cdi ? 'O valor passa a subir sozinho nos dias úteis, antes do imposto. Ao digitar o valor do banco, eu recomeço dele.' : 'Falta o CDI de hoje: ponha em “Contra o CDI”, em Dinheiro, Investir.' : 'ex.: 100 para um CDB de 100% do CDI'}>{id => <input id={id} className="input" inputMode="decimal" value={cdiP} onChange={e => setCdiP(e.target.value)} />}</Campo>}
    {envelopesVivos(data).length > 0 && <Campo rotulo="Guarda o dinheiro de um envelope?" dica={f.envelopeId ? 'O que está aqui conta para a meta do envelope.' : undefined}>{id => <select id={id} className="select" value={f.envelopeId ?? ''} onChange={e => m({ envelopeId: e.target.value })}><option value="">Não</option>{envelopesVivos(data).map(e => <option key={e.id} value={e.id}>{e.nome}</option>)}</select>}</Campo>}
    {i?.dentro !== undefined && <label className="marca"><input type="checkbox" checked={!!f.dentro} onChange={e => m({ dentro: e.target.checked })} /> Já está dentro dos cofrinhos, não somar de novo</label>}
    <Campo rotulo="Valores deste dia" dica={i ? 'Mude a data para completar o histórico com um valor antigo.' : undefined}>{id => <input id={id} type="date" className="input" max={today()} value={dia} onChange={e => { const v = e.target.value || today(); setDia(v); if (i) { const q = pontoEm(i, v); if (q.atual) { setApl(q.aplicado); setAt(q.atual) } } }} />}</Campo>
    <p className="muted" style={{ margin: 0 }}>{i ? 'Para dinheiro novo, use Aporte: ele sai da conta e entra aqui.' : sai === 'conta' ? 'O valor sai da conta e não conta como gasto.' : 'Assim o saldo da conta não muda.'}</p>
  </Modal>
}

function Aporte({ aberto, fechar, i }: P & { i: Investimento }) {
  const { data, mudar, salvar, toast } = useStore(), brl = useBrl(), tem = pontoEm(i).atual
  const [modo, setModo] = useState<'aporte' | 'resgate' | 'provento'>('aporte'), [valor, setValor] = useState(0), [conta, setConta] = useState(contaPadrao(data)), [dia, setDia] = useState(today()), entra = modo === 'aporte', prov = modo === 'provento', env = data.envelopes.find(e => e.id === i.envelopeId), noEnv = env ? Math.max(0, noEnvelope(data, env.id)) : 0, [usaEnv, setUsaEnv] = useState(true), [cotasT, setCotasT] = useState('')
  const cotas = i.papel && i.qtd !== undefined ? lerQtd(cotasT) ?? cotasDe(i, valor) : undefined
  const demais = modo === 'resgate' && valor > tem
  const ok = () => {
    if (prov) { salvar('lancamentos', { tipo: 'entrada', valor, data: dia, descricao: `Provento: ${i.nome}`, contaId: conta, categoriaId: data.categorias.find(c => c.tipo === 'entrada' && /rend|invest/i.test(c.nome))?.id, proventoDe: i.id, criadoEm: new Date().toISOString() }); toast('Provento anotado ✓'); gibiDo('guardar'); fechar(); return }
    const id = uid(), doEnv = env && usaEnv ? entra ? -Math.min(valor, noEnv) : valor : 0
    mudar(d => ({ ...d, investimentos: d.investimentos.map(x => x.id === i.id ? comAporte(x, dia, entra ? valor : -valor, cotas) : x),
      movs: doEnv ? [...d.movs, { id: uid(), envelopeId: env!.id, valor: doEnv, data: dia, lancId: id, obs: `${entra ? 'Foi para' : 'Voltou de'} ${i.nome}` }] : d.movs,
      lancamentos: [...d.lancamentos, { id, tipo: 'transferencia' as const, valor, data: dia, descricao: `${entra ? 'Aporte' : 'Resgate'}: ${i.nome}`, contaId: entra ? conta : '', paraContaId: entra ? undefined : conta, investimentoId: i.id, cotas, criadoEm: new Date().toISOString() }] }), entra ? 'Aporte anotado ✓' : 'Resgate anotado ✓')
    gibiDo('guardar'); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title={i.nome} footer={<Pe ok={prov ? 'Anotar' : entra ? 'Aportar' : 'Resgatar'} pode={valor > 0 && !demais} onOk={ok} />}>
    <Seg value={modo} onChange={setModo} options={[{ v: 'aporte', l: 'Aporte' }, { v: 'resgate', l: 'Resgate' }, { v: 'provento', l: 'Provento' }]} />
    <CampoValor grande autoFocus valor={valor} onChange={setValor} rotulo="Valor" />
    <Campo rotulo={entra ? 'Sai de' : 'Vai para'}>{id => <EscolheConta id={id} d={data} valor={conta} onChange={setConta} filtro={c => c.tipo !== 'cartao'} />}</Campo>
    <Campo rotulo="Data">{id => <input id={id} type="date" className="input" max={today()} value={dia} onChange={e => setDia(e.target.value || today())} />}</Campo>
    {i.papel && !prov && <Campo rotulo={entra ? 'Quantas comprou?' : 'Quantas vendeu?'} dica={cotas && !cotasT.trim() ? `Em branco, conto ${mostraQtd(cotas)} pelo último preço.` : undefined}>{id => <input id={id} className="input" inputMode="decimal" value={cotasT} onChange={e => setCotasT(e.target.value)} />}</Campo>}
    {env && !prov && <label className="marca"><input type="checkbox" checked={usaEnv} onChange={e => setUsaEnv(e.target.checked)} /> {entra ? `Usar o dinheiro de ${env.icone} ${env.nome} (${brl(noEnv)})` : `Devolver para ${env.icone} ${env.nome}`}</label>}
    <p className={demais ? 'erro' : 'muted'} style={{ margin: 0 }}>{prov ? 'Dividendo, juros ou aluguel que caiu na conta.' : `Vale ${brl(tem)} hoje.`}</p>
  </Modal>
}

function EdConta({ aberto, fechar, c }: P & { c?: Conta }) {
  const brl = useBrl(), { data, mudar, apagar, toast } = useStore(), saldo = c ? saldoConta(data, c.id) : 0, guardado = c ? guardadoDaConta(data, c.id) : 0
  const [f, setF] = useState<Partial<Conta>>({ nome: '', tipo: 'corrente', icone: TIPOS_CONTA.corrente.icone, cor: CORES[data.contas.length % CORES.length], ...c }), m = (x: Partial<Conta>) => setF(v => ({ ...v, ...x }))
  const cartao = f.tipo === 'cartao', [atual, setAtual] = useState(c?.tipo === 'cartao' ? -saldo : saldo - guardado)
  const usos = c ? data.lancamentos.filter(l => l.contaId === c.id || l.paraContaId === c.id).length + data.compromissos.filter(x => x.contaId === c.id || x.cartaoId === c.id).length : 0
  const ok = () => {
    // o saldo digitado é o de agora: ajusta o inicial para a conta bater, sem mexer nos lançamentos
    const quer = cartao ? -atual : atual + guardado, id = c?.id ?? uid(), n = { ...f, id, nome: f.nome!.trim(), saldoInicial: (c?.saldoInicial ?? 0) + quer - saldo, ...(cartao && f.fecha && f.vence ? { desde: f.desde ?? today() } : { desde: undefined }) } as Conta
    mudar(d => ({ ...d, contas: c ? d.contas.map(x => x.id === id ? n : x) : [...d.contas, n] })); toast('Conta salva ✓'); fechar()
  }
  return <Modal open={aberto} onClose={fechar} title={c ? 'Editar conta' : 'Nova conta'} footer={<Pe pode={!!f.nome?.trim()} onOk={ok} apagar={c && !usos && data.contas.length > 1 ? () => { apagar('contas', c.id, 'Conta apagada'); fechar() } : undefined} />}>
    <div className="nome-ico"><Campo rotulo="Ícone">{id => <input id={id} className="input" value={f.icone} onChange={e => m({ icone: e.target.value })} maxLength={8} />}</Campo>
      <Campo rotulo="Nome">{id => <input id={id} className="input" autoFocus={!c} value={f.nome} onChange={e => m({ nome: e.target.value })} placeholder="ex.: Conta corrente" />}</Campo></div>
    <Campo rotulo="Tipo">{id => <select id={id} className="select" value={f.tipo} disabled={!!usos} onChange={e => { const tipo = e.target.value as TipoConta; m({ tipo, icone: TIPOS_CONTA[tipo].icone }) }}>{Object.entries(TIPOS_CONTA).map(([k, t]) => <option key={k} value={k}>{t.nome}</option>)}</select>}</Campo>
    <Campo rotulo={cartao ? 'Quanto deve no cartão hoje' : 'Saldo de hoje'} dica={cartao ? 'Some as faturas em aberto. O cartão não entra no saldo total, só desconta do patrimônio.' : guardado ? `Sem os ${brl(guardado)} que estão guardados em envelopes.` : 'Igual ao do app do banco. Conta no vermelho: comece com o sinal de menos.'}>{id => <CampoValor id={id} valor={atual} onChange={setAtual} negativo={!cartao} />}</Campo>
    {cartao && <><div className="duas"><Campo rotulo="Fecha no dia">{id => <input id={id} className="input" type="number" min={1} max={28} inputMode="numeric" placeholder="ex.: 3" value={f.fecha ?? ''} onChange={e => m({ fecha: Math.min(28, Number(e.target.value)) || undefined })} />}</Campo>
      <Campo rotulo="Vence no dia">{id => <input id={id} className="input" type="number" min={1} max={31} inputMode="numeric" placeholder="ex.: 10" value={f.vence ?? ''} onChange={e => m({ vence: Math.min(31, Number(e.target.value)) || undefined })} />}</Campo></div>
      <p className="muted" style={{ margin: 0 }}>Com os dois dias, a fatura se soma sozinha com as compras que você anotar.</p>
      <div className="duas"><Campo rotulo="Limite (opcional)">{id => <CampoValor id={id} valor={f.limite ?? 0} onChange={limite => m({ limite: limite || undefined })} />}</Campo>
        <Campo rotulo="Pago pela conta">{id => <EscolheConta id={id} d={data} valor={f.pagaCom ?? contaPadrao(data)} onChange={pagaCom => m({ pagaCom })} filtro={x => x.tipo !== 'cartao'} />}</Campo></div></>}
    <EscolheCor valor={f.cor!} onChange={cor => m({ cor })} />
    {c && usos > 0 && <label className="marca"><input type="checkbox" checked={!!f.arquivada} onChange={e => m({ arquivada: e.target.checked })} /> Arquivar (some das escolhas; o histórico e o saldo continuam)</label>}
  </Modal>
}

function EdCategoria({ aberto, fechar, c, tipo, mes = today().slice(0, 7) }: P & { c?: Categoria; tipo?: Categoria['tipo']; mes?: string }) {
  const { data, salvar, apagar, toast } = useStore()
  const [f, setF] = useState<Partial<Categoria>>({ nome: '', icone: '🏷️', cor: CORES[data.categorias.length % CORES.length], tipo: tipo ?? 'gasto', ...c }), m = (x: Partial<Categoria>) => setF(v => ({ ...v, ...x }))
  const temFilhas = !!c && data.categorias.some(x => x.pai === c.id), usos = c ? data.lancamentos.filter(l => l.categoriaId === c.id).length : 0
  const tirar = async () => { if (!usos || await confirmar(`${usos} ${usos === 1 ? 'lançamento usa' : 'lançamentos usam'} "${c!.nome}". Eles ficam, só que sem categoria.`, { ok: 'Apagar', perigo: true })) { apagar('categorias', c!.id, 'Categoria apagada'); fechar() } }
  return <Modal open={aberto} onClose={fechar} title={c ? 'Editar categoria' : 'Nova categoria'} footer={<Pe pode={!!f.nome?.trim()} onOk={() => { salvar('categorias', { ...f, nome: f.nome!.trim(), orcamento: f.orcamento || undefined, pai: f.pai || undefined }); toast('Categoria salva ✓'); fechar() }} apagar={c && (() => void tirar())} />}>
    <div className="nome-ico"><Campo rotulo="Ícone">{id => <input id={id} className="input" value={f.icone} onChange={e => m({ icone: e.target.value })} maxLength={8} />}</Campo>
      <Campo rotulo="Nome">{id => <input id={id} className="input" autoFocus={!c} value={f.nome} onChange={e => m({ nome: e.target.value })} />}</Campo></div>
    <EscolheCor valor={f.cor!} onChange={cor => m({ cor })} />
    {!temFilhas && <Campo rotulo="Fica dentro de">{id => <select id={id} className="select" value={f.pai ?? ''} onChange={e => m({ pai: e.target.value })}><option value="">Nenhuma (é principal)</option>{data.categorias.filter(x => x.tipo === f.tipo && !x.pai && x.id !== c?.id).map(x => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>}</Campo>}
    {f.tipo === 'gasto' && <Campo rotulo="Limite por mês (opcional)" dica="Aviso em 80% e quando passar.">{id => <CampoValor id={id} valor={f.orcamento ?? 0} onChange={orcamento => m({ orcamento })} />}</Campo>}
    {f.tipo === 'gasto' && !!f.orcamento && <label className="marca"><input type="checkbox" checked={!!f.acumula} onChange={e => m({ acumula: e.target.checked ? mesDe(today()) : undefined })} /> Passar para o mês seguinte o que sobrar ou estourar</label>}
    {f.tipo === 'gasto' && c && <Campo rotulo={`Limite só de ${MONTHS[Number(mes.slice(5)) - 1].toLowerCase()} (opcional)`} dica="Para um mês fora do comum, como dezembro.">{id => <CampoValor id={id} valor={f.limites?.[mes] ?? 0} onChange={v => { const l = Object.fromEntries([...Object.entries(f.limites ?? {}).filter(([k]) => k !== mes), ...(v ? [[mes, v] as const] : [])]); m({ limites: Object.keys(l).length ? l : undefined }) }} />}</Campo>}
  </Modal>
}
