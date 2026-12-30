/*
 * Lançamentos do banco pelo Open Finance, com o Pluggy Passport (grátis para uso pessoal, só leitura, até 5 bancos).
 *  • O app fala direto com a Pluggy: não há servidor no meio.
 *  • As credenciais são da própria pessoa e ficam só neste aparelho, fora do backup e da sincronização (e cifradas, com a senha dos dados ligada).
 *  • Nada entra sozinho nas contas: o que chega espera a conferência.
 */
import { Capacitor, CapacitorHttp } from '@capacitor/core'
import { guardar, pegar } from './cofre'
import { kvDel } from './idb'
import { mais } from './contas'
import { today } from './date'
import { plano } from './frase'
import { preparar, type Achado, type Linha } from './extrato'
import type { Data } from './types'

export interface ContaBanco { id: string; item: string; nome: string; cartao: boolean; saldo?: number; /** banco e número: a mesma conta em duas conexões entra uma vez só */ chave?: string; repete?: boolean; /** conta do app que recebe os lançamentos; vazio = não usar */ para: string }
export interface Banco { id: string; segredo: string; itens: string[]; contas: ContaBanco[]; desde: string; linhas: (Linha & { origem: string })[]; /** já conferidos: não voltam a ser oferecidos */ vistos: string[]; em?: number; tentou?: number; erro?: string }

const K = 'banco', BASE = 'https://api.pluggy.ai', HORA = 3_600_000
export const MARCA = 'pg:'
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi
/** aceita os códigos colados de qualquer jeito, um ou vários */
export const lerItens = (s: string) => [...new Set((s.match(UUID) ?? []).map(x => x.toLowerCase()))].slice(0, 5)

// ---------------- conversa com a Pluggy ----------------
export class ErroBanco extends Error { constructor(public status: number, public codigo = '') { super(`${status} ${codigo}`.trim()) } }
type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => v && typeof v === 'object' ? v as Obj : {}
const lista = (v: unknown) => (Array.isArray(v) ? v : Array.isArray(obj(v).results) ? obj(v).results as unknown[] : []).map(obj)
const txt = (v: unknown) => typeof v === 'string' ? v : ''
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : undefined
async function pedir(caminho: string, chave: string, corpo?: Obj): Promise<unknown> {
  const url = BASE + caminho, method = corpo ? 'POST' : 'GET', headers: Record<string, string> = { Accept: 'application/json', ...(corpo ? { 'Content-Type': 'application/json' } : {}), ...(chave ? { 'X-API-KEY': chave } : {}) }
  let status: number, data: unknown
  // no APK quem faz a chamada é o Android, que não depende de a Pluggy liberar o endereço do app
  if (Capacitor.isNativePlatform()) { const r = await CapacitorHttp.request({ url, method, headers, data: corpo, connectTimeout: 15_000, readTimeout: 40_000 }); status = r.status; data = r.data }
  else { const r = await fetch(url, { method, headers, body: corpo && JSON.stringify(corpo), referrerPolicy: 'no-referrer', credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(40_000) }); status = r.status; data = await r.text() }
  if (typeof data === 'string') try { data = JSON.parse(data) } catch { data = undefined }
  if (status < 200 || status > 299) throw new ErroBanco(status, txt(obj(data).codeDescription) || txt(obj(data).message))
  return data
}
let passe: { de: string; chave: string; ate: number } | null = null
async function entrar(b: Pick<Banco, 'id' | 'segredo'>) {
  const de = `${b.id}|${b.segredo}`; if (passe?.de === de && passe.ate > Date.now()) return passe.chave
  const chave = txt(obj(await pedir('/auth', '', { clientId: b.id, clientSecret: b.segredo })).apiKey); if (!chave) throw new ErroBanco(0, 'sem chave')
  passe = { de, chave, ate: Date.now() + 100 * 60_000 }; return chave // vale 2 horas
}

/** categoria pelo ramo da loja (MCC) ou pela categoria que a Pluggy dá, em inglês; só vale quando o app não aprendeu outra */
const RAMO: [string, (n: number) => boolean, RegExp][] = [
  ['mercado', n => [5411, 5422, 5441, 5451, 5462, 5499].includes(n), /grocer|supermarket/],
  ['delivery', () => false, /delivery/],
  ['comida', n => n >= 5811 && n <= 5814, /eating out|restaurant|bakery|coffee/],
  ['transporte', n => [4111, 4112, 4121, 4131, 4784, 5541, 5542, 7523].includes(n), /taxi|ride-hailing|transport|gas station|parking|toll|automotive/],
  ['saude', n => n === 5912 || n === 5975 || n === 5976 || n >= 8011 && n <= 8099, /pharmac|health|hospital|dentist|optometr/],
  ['assinaturas', n => [4899, 5815, 5816, 5817, 5818, 5968].includes(n), /streaming|digital services/],
  ['pets', n => n === 742 || n === 5995, /\bpet/], ['beleza', n => n === 7230 || n === 7298 || n === 5977, /beauty|hairdress|\bspa\b|wellness/],
  ['estudo', n => n >= 8211 && n <= 8299 || n === 5942, /education|school|university|bookstore/], ['casa', n => n === 4900 || n === 4814 || n === 6513, /^(housing|rent|electricity|water|internet|utilities|telecommunications)\b/],
  ['lazer', n => [7832, 7922, 7991, 7994, 7996, 7997, 7999].includes(n), /leisure|entertainment|cinema|ticket|travel|gaming/], ['compras', n => n >= 5300 && n <= 5399 || n >= 5611 && n <= 5699 || n === 5732, /shopping|clothing|electronics|online shop/],
  ['salario', () => false, /salary/],
]
export const pistaDe = (mcc?: number, categoria = '') => (mcc ? RAMO.find(r => r[1](mcc)) : undefined)?.[0] ?? (categoria ? RAMO.find(r => r[2].test(categoria.toLowerCase()))?.[0] : undefined)
/** dinheiro que só muda de lugar: não é gasto nem renda */
const ENTRE_SUAS = /credit card payment|same person|investment|fixed income|mutual fund|savings/i

/** a Pluggy manda o horário em UTC; o dia que vale é o de Brasília. Meia-noite cheia é só a data, sem hora. */
export function diaDaqui(s: string) { if (/T00:00:00(\.0+)?Z$/.test(s) || s.length === 10) return s.slice(0, 10); const t = Date.parse(s); return Number.isNaN(t) ? '' : new Date(t - 3 * HORA).toISOString().slice(0, 10) }

/** null = não serve agora (ainda não aconteceu, sem valor); 'moeda' = compra em outra moeda sem o valor em reais */
export function lerTransacao(t: Obj, cartao: boolean, hoje = today()): Linha | null | 'moeda' {
  const id = txt(t.id), data = diaDaqui(txt(t.date)), moeda = txt(t.currencyCode) || 'BRL'
  // no cartão, a compra da fatura aberta vem como pendente e já vale; na conta, só o que saiu mesmo
  if (!id || !data || data > hoje || txt(t.status) === 'PENDING' && !cartao) return null
  const bruto = num(t.amountInAccountCurrency) ?? (moeda === 'BRL' ? num(t.amount) : undefined); if (bruto === undefined) return moeda === 'BRL' ? null : 'moeda'
  const v = Math.round(Math.abs(bruto) * 100); if (!v || !Number.isSafeInteger(v)) return null
  const tipo = txt(t.type), sai = tipo === 'DEBIT' || tipo !== 'CREDIT' && (cartao ? bruto > 0 : bruto < 0), m = obj(t.creditCardMetadata), i = num(m.installmentNumber), n = num(m.totalInstallments), mcc = Number(m.payeeMCC) || undefined, cat = txt(t.category)
  const pg = obj(t.paymentData), quem = txt(obj(sai ? pg.receiver : pg.payer).name).trim(), base = txt(t.description) || txt(t.descriptionRaw), recado = txt(pg.reason).trim().slice(0, 200)
  // Pix que só diz "Pix enviado" ganha o nome de quem recebeu, que é o que o app aprende
  const nome = (quem && !plano(base).includes(plano(quem)) ? `${base} ${quem}` : base).replace(/\s*\|\s*/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || (sai ? 'Gasto' : 'Entrada')
  return { data, valor: sai ? -v : v, descricao: n && n > 1 && i && !/\d+\s*\/\s*\d+/.test(nome) ? `${nome} (${i}/${n})` : nome, fit: MARCA + id, pista: pistaDe(mcc, cat), ...(recado && plano(recado) !== plano(nome) ? { obs: recado } : {}), ...(ENTRE_SUAS.test(cat) ? { entreSuas: true } : {}) }
}

async function transacoes(conta: string, de: string, chave: string): Promise<Obj[]> {
  const out: Obj[] = [], q = `accountId=${encodeURIComponent(conta)}`
  try {
    for (let cam = `?${q}&dateFrom=${de}`, vez = 0; cam && vez < 40; vez++) { const r = await pedir(`/v2/transactions${cam}`, chave); out.push(...lista(r)); const prox = txt(obj(r).next); cam = prox.startsWith('?') && prox !== cam ? prox : '' }
    return out
  } catch (e) { if (!(e instanceof ErroBanco) || e.status !== 404 || out.length) throw e }
  for (let p = 1, n = 1; p <= n && p <= 40; p++) { const r = await pedir(`/transactions?${q}&from=${de}&pageSize=500&page=${p}`, chave); out.push(...lista(r)); n = num(obj(r).totalPages) ?? 1 }
  return out
}

const PRECISA_AUTORIZAR = 'Um dos bancos pediu autorização de novo. Abra o Pluggy Passport e reconecte.'
/** as chaves valem, mas a conexão não trouxe conta nenhuma: o que falta depende do que a Pluggy diz dela */
export const semContas = (estado: string, status = 0) => /UPDATING|MERGING/.test(estado) ? 'As chaves estão certas. A Pluggy ainda está puxando os dados do banco; eu tento de novo sozinho.'
  : estado === 'WAITING_USER_INPUT' || estado === 'WAITING_USER_ACTION' ? 'As chaves estão certas, mas o banco espera uma confirmação sua. Abra o Pluggy Passport e termine a conexão.'
    : `As chaves estão certas, mas esta conexão não está liberada para o app. No Passport, em Acesso via API, Conexões na API, escolha o banco, espere “Disponível na API” e copie o itemId dali. (Resposta da Pluggy: ${estado || status || 'sem detalhes'}, nenhuma conta)`
export function explicarErro(e: unknown) {
  if (!(e instanceof ErroBanco)) return 'Não consegui falar com a Pluggy. Confira a internet; eu tento de novo sozinho.'
  if (/SECRET_EXPIRED/.test(e.codigo)) return 'O Client Secret venceu. Gere outro no Pluggy Passport e cole aqui.'
  if (e.status === 401) return 'A Pluggy não aceitou o Client ID ou o Client Secret. Confira se copiou os dois inteiros.'
  if (e.status === 403) return 'A Pluggy não deixou ver esta conexão. No Passport, em Acesso via API, confira se ela está escolhida.'
  if (e.status === 400 || e.status === 404) return 'A Pluggy não achou esta conexão. Confira o código (itemId).'
  if (e.status === 429) return 'A Pluggy pediu para esperar um pouco. Eu tento de novo mais tarde.'
  return `A Pluggy não respondeu direito (${e.status}). Eu tento de novo mais tarde.`
}

/** palpite de qual conta do app é esta: pelo nome do banco ou, se só houver uma do tipo, ela */
export function palpite(d: Data, nome: string, cartao: boolean, usadas: string[] = [], poupanca = false) {
  // poupança do banco nunca cai na conta do dia a dia: sem uma poupança no app, fica em "Não usar"
  const vivas = d.contas.filter(c => !c.arquivada && !c.exemplo && !usadas.includes(c.id) && c.tipo === (cartao ? 'cartao' : poupanca ? 'poupanca' : 'corrente')), n = plano(nome)
  const pelonome = vivas.filter(c => plano(c.nome).split(/\W+/).some(p => p.length > 2 && !/^(conta|cartao|banco|principal|corrente|poupanca|credito)$/.test(p) && n.includes(p)))
  return pelonome.length === 1 ? pelonome[0].id : vivas.length === 1 ? vivas[0].id : ''
}
/** o que veio antes de usar o app já está no saldo inicial: começa no primeiro lançamento, no máximo 60 dias atrás */
export function desdePadrao(d: Data, hoje = today()) { const min = mais(hoje, -60), xs = d.lancamentos.filter(l => !l.exemplo && l.data >= min && l.data <= hoje).map(l => l.data).sort(); return xs[0] ?? hoje }

/** sem o número da conta, duas são a mesma quando mandam os mesmos lançamentos (três ou mais) */
const jeito = (ls: Linha[]) => ls.length < 3 ? '' : ls.map(l => `${l.data}|${l.valor}|${l.descricao}`).sort().join('\n')
/** uma volta completa: contas, saldos e lançamentos. Banco que falha não apaga o que já tinha chegado dos outros. */
export async function buscar(b: Banco, d: Data, hoje = today()): Promise<Pick<Banco, 'contas' | 'linhas' | 'erro' | 'em'>> {
  const contas: ContaBanco[] = [], linhas: Banco['linhas'] = [], avisos = new Set<string>(); let boas = 0, moeda = 0
  const fica = (item: string) => { const cs = b.contas.filter(c => c.item === item); contas.push(...cs); linhas.push(...b.linhas.filter(l => cs.some(c => c.id === l.origem))) }
  const chave = await entrar(b), min = mais(hoje, -90), de = b.desde > min ? b.desde : min
  for (const item of b.itens) try {
    const cs = lista(await pedir(`/accounts?itemId=${encodeURIComponent(item)}`, chave)), novas: ContaBanco[] = [], ls: Banco['linhas'] = []
    // o nome do banco e o aviso de autorização vencida vêm daqui; se não vier, segue sem
    let semItem = 0; const it = obj(await pedir(`/items/${encodeURIComponent(item)}`, chave).catch(e => { semItem = e instanceof ErroBanco ? e.status : 0 })), banco = txt(obj(it.connector).name).replace(/^(meu ?pluggy|pluggy passport)$/i, ''), estado = txt(it.status)
    const vencida = estado === 'LOGIN_ERROR' || /AUTHORIZATION_EXPIRED/.test(txt(obj(it.error).code)); if (vencida) avisos.add(PRECISA_AUTORIZAR)
    if (!cs.length) { if (b.contas.some(c => c.item === item)) { fica(item); avisos.add(PRECISA_AUTORIZAR) } else if (!vencida) avisos.add(semContas(estado, semItem)); continue }
    for (const c of cs) {
      const id = txt(c.id); if (!id) continue
      const cartao = txt(c.type) === 'CREDIT', poupanca = !cartao && (txt(c.subtype) === 'SAVINGS_ACCOUNT' || /poupan/i.test(`${txt(c.name)} ${txt(c.marketingName)}`)), base = poupanca ? 'Poupança' : txt(c.marketingName) || txt(c.name) || (cartao ? 'Cartão' : 'Conta'), nome = banco && !plano(base).includes(plano(banco)) ? `${banco} · ${base}` : base, antes = b.contas.find(x => x.id === id), saldo = num(c.balance)
      const para = antes && !antes.repete ? antes.para : palpite(d, nome, cartao, [...b.contas, ...contas, ...novas].map(x => x.para), poupanca); novas.push({ id, item, nome, cartao, para, ...(saldo === undefined ? {} : { saldo: Math.round(saldo * 100) }) })
      const nc = novas[novas.length - 1], numero = txt(c.number).replace(/\W/g, ''), marca = numero.length > 3 ? `${cartao ? 'k' : 'c'}|${plano(banco)}|${numero}` : ''; if (marca) nc.chave = marca
      const outras = contas.filter(x => x.item !== item && x.cartao === cartao && !x.repete)
      if (marca && outras.some(x => x.chave === marca)) { nc.repete = true; nc.para = ''; continue }
      const meus: Banco['linhas'] = []; let fora = 0
      for (const t of await transacoes(id, de, chave)) { const l = lerTransacao(t, cartao, hoje); if (l === 'moeda') fora++; else if (l && l.data >= de) meus.push({ ...l, origem: id }) }
      const eu = jeito(meus); if (eu && outras.some(x => !(marca && x.chave) && jeito(linhas.filter(l => l.origem === x.id)) === eu)) { nc.repete = true; nc.para = ''; continue }
      ls.push(...meus); moeda += fora
    }
    contas.push(...novas); linhas.push(...ls); boas++
  } catch (e) { fica(item); avisos.add(explicarErro(e)) }
  if (moeda) avisos.add(`${moeda === 1 ? 'Uma compra em outra moeda veio' : `${moeda} compras em outra moeda vieram`} sem o valor em reais. Anote à mão.`)
  return { contas, linhas, erro: [...avisos].join(' ') || undefined, em: boas ? Date.now() : b.em }
}

// ---------------- o que chegou, já comparado com o que está no app ----------------
export function chegou(d: Data, b: Banco | null): Achado[] {
  if (!b) return []
  const vistos = new Set(b.vistos), usadas = new Set<string>()
  // duas contas do banco podem cair na mesma conta do app: são conferidas juntas
  return [...new Set(b.contas.map(c => c.para))].filter(p => d.contas.some(c => c.id === p)).flatMap(p => { const ids = b.contas.filter(c => c.para === p).map(c => c.id); return preparar(d, b.linhas.filter(l => ids.includes(l.origem)), p, { pronto: true, de: b.desde, usadas }) })
    .map(x => vistos.has(x.fit!) ? { ...x, visto: true } : x).sort((a, z) => z.data.localeCompare(a.data))
}
export const novos = (xs: Achado[]) => xs.filter(x => !x.ja && !x.visto && (!x.interno || x.paga?.certo))

// ---------------- guardado neste aparelho ----------------
export interface EstadoBanco { b: Banco | null; ocupado: boolean }
let est: EstadoBanco = { b: null, ocupado: false }, lido = false
const ouvem = new Set<(e: EstadoBanco) => void>()
export const estadoBanco = () => est
export const ouvirBanco = (f: (e: EstadoBanco) => void) => { ouvem.add(f); f(est); return () => { ouvem.delete(f) } }
const mostra = (p: Partial<EstadoBanco>) => { est = { ...est, ...p }; ouvem.forEach(f => f(est)) }
const gravar = async (b: Banco) => { mostra({ b }); await guardar(K, b) }
export async function carregarBanco() { if (lido || est.b) return est.b; const b = await pegar<Banco>(K).catch(() => undefined); if (b && !est.b) { lido = true; mostra({ b }) } return est.b }
export async function mudarBanco(p: Partial<Banco>) { if (est.b) await gravar({ ...est.b, ...p }) }
export async function desligarBanco() { passe = null; mostra({ b: null }); await kvDel(K) }
/** devolve false quando as chaves valem mas nenhuma conta veio ainda: fica guardado, e o app tenta de novo sozinho */
export async function ligarBanco(id: string, segredo: string, itens: string[], d: Data) {
  const b: Banco = { id: id.trim(), segredo: segredo.trim(), itens, contas: est.b?.contas ?? [], desde: est.b?.desde ?? desdePadrao(d), linhas: est.b?.linhas ?? [], vistos: est.b?.vistos ?? [] }
  mostra({ ocupado: true })
  try { const r = await buscar(b, d); await gravar({ ...b, ...r, tentou: Date.now() }); return r.contas.length > 0 }
  catch (e) { throw new Error(explicarErro(e), { cause: e }) } finally { mostra({ ocupado: false }) }
}
/** ao abrir o app: a Pluggy atualiza uma vez por dia, então de seis em seis horas basta; se falhou, espera uma */
export const horaDeBuscar = (b: Banco | null, agora = Date.now()) => !!b && Math.abs(agora - (b.em ?? 0)) > 6 * HORA && Math.abs(agora - (b.tentou ?? 0)) > HORA
export async function atualizarBanco(d: () => Data) {
  const b = est.b; if (!b || est.ocupado) return
  mostra({ ocupado: true })
  try { const r = await buscar(b, d()); if (est.b) await gravar({ ...est.b, ...r, contas: r.contas.map(c => c.repete ? c : ({ ...c, para: est.b!.contas.find(x => x.id === c.id && !x.repete)?.para ?? c.para })), tentou: Date.now() }) }
  catch (e) { await mudarBanco({ erro: explicarErro(e), tentou: Date.now() }) } finally { mostra({ ocupado: false }) }
}
/** conferidos: os que entraram e os que ficaram de fora não voltam a aparecer como novidade */
export const conferidos = (fits: string[]) => mudarBanco({ vistos: [...new Set([...est.b?.vistos ?? [], ...fits])].slice(-4000) })
