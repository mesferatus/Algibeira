/*
 * Lançamentos do banco pelo Open Finance, com o Pluggy Passport (grátis para uso pessoal, só leitura, até 5 bancos).
 *  • O app fala direto com a Pluggy: não há servidor no meio.
 *  • As credenciais são da própria pessoa e ficam só neste aparelho, fora do backup e da sincronização (e cifradas, com a senha dos dados ligada).
 *  • Na primeira vez a pessoa confere tudo; depois disso o que chega entra direto, a não ser que ela prefira conferir.
 */
import { Capacitor, CapacitorHttp } from '@capacitor/core'
import { guardar, pegar } from './cofre'
import { kvDel } from './idb'
import { contaDoEnvelope, contarFatura, doDiaADia, guardadoDaConta, mais, naConta, saldoConta, temFatura } from './contas'
import { daysBetween, today } from './date'
import { plano } from './frase'
import { pelasPalavras, plano as semAcento } from './frase'
import { PIX_GRANDE, SEM_NOME, cofrinho, deAviso, porNoApp, preparar, separarRenda, type Achado, type Linha } from './extrato'
import { removerVarios } from './remover'
import type { Conta, Data, Lancamento } from './types'

export interface ContaBanco { id: string; item: string; nome: string; cartao: boolean; saldo?: number; /** quando o banco mandou este saldo */ ate?: number; /** investimentos: de que ele é feito */ partes?: { id: string; v: number; acao?: boolean; /** quanto foi aplicado, quando dá para saber */ posto?: number }[]; /** banco e número: a mesma conta em duas conexões entra uma vez só */ chave?: string; repete?: boolean; /** conta do app que recebe os lançamentos; vazio = não usar */ para: string }
export interface Banco { id: string; segredo: string; itens: string[]; contas: ContaBanco[]; desde: string; linhas: (Linha & { origem: string })[]; /** já conferidos: não voltam a ser oferecidos */ vistos: string[]; em?: number; tentou?: number; erro?: string; /** a pessoa já acertou o app pelo banco: daí em diante o saldo segue o de lá */ acertado?: boolean; /** já corrigiu sozinho a conta errada uma vez: se a pessoa desfez, não insiste */ arrumou?: boolean; /** a pessoa já disse quanto tem guardado no banco */ guardado?: boolean; /** aplicações que não são cofrinho */ foraCofre?: string[]; /** formato em que as contas foram lidas */ v?: number; /** com quais regras já acertou o que conta como entrada e saída */ limpo?: boolean | number; /** a carteira já segue o banco */ investe?: boolean; /** quer conferir antes de cada lançamento entrar */ confere?: boolean; /** contas do app que a pessoa disse que são outras, e não a do banco */ separadas?: string[] }

/** muda quando a leitura do banco muda: quem já ligou busca de novo ao abrir */
const FORMATO = 4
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
async function pedir(caminho: string, chave: string, corpo?: Obj, method = corpo ? 'POST' : 'GET'): Promise<unknown> {
  const url = BASE + caminho, headers: Record<string, string> = { Accept: 'application/json', ...(corpo ? { 'Content-Type': 'application/json' } : {}), ...(chave ? { 'X-API-KEY': chave } : {}) }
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
/** "Shopping" e "Internet" a Pluggy usa também quando não sabe */
const VAGA = /shopping|^internet$|telecommunications/i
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
  return { data, valor: sai ? -v : v, descricao: n && n > 1 && i && !/\d+\s*\/\s*\d+/.test(nome) ? `${nome} (${i}/${n})` : nome, fit: MARCA + id, pista: pistaDe(mcc, cat), ...(pistaDe(mcc) || pistaDe(undefined, cat) && !VAGA.test(cat) ? { firme: true } : {}), ...(recado && plano(recado) !== plano(nome) ? { obs: recado } : {}), ...(ENTRE_SUAS.test(cat) ? { entreSuas: true } : {}), ...(/credit card payment/i.test(cat) ? { fatura: true } : {}) }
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

/** dinheiro guardado, mesmo quando foi cadastrado como conta corrente */
export const eCofre = (c: Conta) => c.tipo === 'poupanca' || c.tipo !== 'cartao' && /cofr|caixinha|poupan/.test(plano(c.nome))
/** palpite de qual conta do app é esta: pelo nome do banco ou, se só houver uma do tipo, ela */
export function palpite(d: Data, nome: string, cartao: boolean, usadas: string[] = [], poupanca = false) {
  // poupança só quem liga é a pessoa: no app ela pode ser o cofrinho, que o banco mostra em outro lugar
  if (poupanca) return ''
  const vivas = d.contas.filter(c => !c.arquivada && !c.exemplo && (cartao || !eCofre(c)) && !usadas.includes(c.id) && c.tipo === (cartao ? 'cartao' : 'corrente')), n = plano(nome)
  const pelonome = vivas.filter(c => plano(c.nome).split(/\W+/).some(p => p.length > 2 && !/^(conta|cartao|banco|principal|corrente|poupanca|credito)$/.test(p) && n.includes(p)))
  if (pelonome.length === 1) return pelonome[0].id
  // com mais de uma conta corrente, a do banco é a que a pessoa usa; as outras aparecem no Acertar, para juntar
  return vivas.length === 1 ? vivas[0].id : cartao || d.contas.some(c => usadas.includes(c.id) && c.tipo === 'corrente') ? '' : (vivas.find(c => c.id === d.settings.contaPadrao) ?? vivas[0])?.id ?? ''
}
/** a Pluggy guarda até 12 meses */
export const desdeOComeco = (hoje = today()) => mais(hoje, -365)
/** sem o número da conta, duas são a mesma quando mandam os mesmos lançamentos (três ou mais) */
const jeito = (ls: Linha[]) => ls.length < 3 ? '' : ls.map(l => `${l.data}|${l.valor}|${l.descricao}`).sort().join('\n')
const ePoupanca = (c: Obj) => txt(c.type) !== 'CREDIT' && (txt(c.subtype) === 'SAVINGS_ACCOUNT' || /poupan/i.test(`${txt(c.name)} ${txt(c.marketingName)}`))
/**
 * Quanto foi aplicado num CDB. O Itaú não manda o lucro: a quantidade de títulos é o valor aplicado, em reais ou em centavos.
 * Só vale quando fica logo abaixo do valor bruto; fora disso, não se sabe.
 */
export function aplicadoEm(x: Obj): number | undefined {
  const bruto = num(x.amount) ?? num(x.balance) ?? 0, q = num(x.quantity) ?? 0, v = Math.round(num(x.balance)! * 100)
  const c = [q * 100, q].map(Math.round).find(p => p > 0 && p <= bruto * 100 + 1 && bruto * 100 <= p * 1.5); return c === undefined || c > v * 1.05 ? undefined : c
}
/** cofrinhos e caixinhas chegam como investimento; o resto dos investimentos só aparece para quem quiser ligar. Sem essa permissão no banco, segue sem. */
async function guardados(item: string, chave: string, b: Banco, d: Data): Promise<ContaBanco[]> {
  const xs = await pedir(`/investments?itemId=${encodeURIComponent(item)}`, chave).then(lista, () => null)
  if (!xs) return b.contas.filter(c => c.item === item && c.id.startsWith('inv:'))
  // a Pluggy deixa aplicações antigas como ativas depois do resgate: só vale a que o banco ainda atualiza
  const dia = (x: Obj) => diaDaqui(txt(x.date)), novo = xs.map(dia).sort().at(-1) ?? '', vivos = xs.filter(x => txt(x.status) !== 'TOTAL_WITHDRAWAL' && (txt(x.currencyCode) || 'BRL') === 'BRL' && (num(x.balance) ?? 0) > 0 && (!dia(x) || dia(x) >= mais(novo, -7)))
  const acao = (x: Obj) => txt(x.type) === 'EQUITY', cofre = (x: Obj) => /cofrinho|caixinha/i.test(txt(x.name)) || !!b.foraCofre && !acao(x) && !b.foraCofre.includes(txt(x.id))
  return ([['cofre', 'Cofrinhos no banco', vivos.filter(cofre)], ['resto', 'Investimentos no banco', vivos.filter(x => !cofre(x))]] as const).flatMap(([k, nome, ys]) => {
    const id = `inv:${k}:${item}`, antes = b.contas.find(c => c.id === id); if (!ys.length) return []
    const partes = ys.map(y => ({ id: txt(y.id), v: Math.round(num(y.balance)! * 100), ...(acao(y) ? { acao: true } : { posto: aplicadoEm(y) }) }))
    return [{ id, item, nome, cartao: false, partes, saldo: partes.reduce((s, y) => s + y.v, 0), para: antes ? antes.para : k === 'cofre' ? cofrinho(d) ?? '' : '' }]
  })
}
/** O banco manda cofrinho e CDB com o mesmo nome. Pelo total que a pessoa disse, descobre quais não são cofrinho; sem uma soma que feche, undefined. */
export function foraDosCofres(b: Banco, valor: number): string[] | undefined {
  const ps = b.contas.flatMap(c => c.partes ?? []).filter(p => !p.acao && p.id); if (!ps.length || ps.length > 16) return undefined
  let melhor = -1, dif = Math.max(300, Math.round(valor * .003)) + 1
  for (let m = 1; m < 1 << ps.length; m++) { let s = 0; for (let k = 0; k < ps.length; k++) if (m >> k & 1) s += ps[k].v; if (Math.abs(s - valor) < dif) { dif = Math.abs(s - valor); melhor = m } }
  return melhor < 0 ? undefined : ps.filter((_, k) => !(melhor >> k & 1)).map(p => p.id)
}
/** uma volta completa: contas, saldos e lançamentos. Banco que falha não apaga o que já tinha chegado dos outros. */
export async function buscar(b: Banco, d: Data, hoje = today()): Promise<Pick<Banco, 'contas' | 'linhas' | 'erro' | 'em'>> {
  // conexão trocada: a conta nova herda o lugar da antiga, senão ela pareceria ocupado
  const daqui = b.contas.filter(c => b.itens.includes(c.item)), antigas = b.contas.filter(c => !b.itens.includes(c.item) && !c.repete && c.para)
  const contas: ContaBanco[] = [], linhas: Banco['linhas'] = [], avisos = new Set<string>(); let boas = 0, moeda = 0
  const fica = (item: string) => { const cs = b.contas.filter(c => c.item === item); contas.push(...cs); linhas.push(...b.linhas.filter(l => cs.some(c => c.id === l.origem))) }
  const chave = await entrar(b), min = desdeOComeco(hoje), de = b.desde > min ? b.desde : min
  for (const item of b.itens) try {
    const cs = lista(await pedir(`/accounts?itemId=${encodeURIComponent(item)}`, chave)), novas: ContaBanco[] = [], ls: Banco['linhas'] = []
    // o nome do banco e o aviso de autorização vencida vêm daqui; se não vier, segue sem
    let semItem = 0; const it = obj(await pedir(`/items/${encodeURIComponent(item)}`, chave).catch(e => { semItem = e instanceof ErroBanco ? e.status : 0 })), banco = txt(obj(it.connector).name).replace(/^(meu ?pluggy|pluggy passport)$/i, ''), estado = txt(it.status), ate = Date.parse(txt(it.lastUpdatedAt)) || undefined
    const vencida = estado === 'LOGIN_ERROR' || /AUTHORIZATION_EXPIRED/.test(txt(obj(it.error).code)); if (vencida) avisos.add(PRECISA_AUTORIZAR)
    if (!cs.length) { if (b.contas.some(c => c.item === item)) { fica(item); avisos.add(PRECISA_AUTORIZAR) } else if (!vencida) avisos.add(semContas(estado, semItem)); continue }
    // a versão 36 podia pôr a poupança no lugar da conta corrente, e a 38, uma poupança vazia no lugar do cofrinho: nesses casos, sugere de novo
    const trocada = !b.acertado && cs.some(c => ePoupanca(c) && d.contas.some(x => x.id === b.contas.find(y => y.id === txt(c.id))?.para && x.tipo !== 'poupanca')), vazia = new Set(b.acertado ? [] : cs.filter(c => ePoupanca(c) && !num(c.balance)).map(c => txt(c.id)))
    const heranca = (numero: string, cartao: boolean, nome: string) => { if (trocada) return undefined; const n = numero.replace(/\W/g, ''), xs = antigas.filter(x => x.cartao === cartao && ![...contas, ...novas].some(y => y.para === x.para)), y = xs.find(x => n.length > 3 && x.chave?.endsWith(`|${n}`)) ?? xs.find(x => x.nome === nome); return y?.para }
    for (const c of cs) {
      const id = txt(c.id); if (!id) continue
      const cartao = txt(c.type) === 'CREDIT', poupanca = ePoupanca(c), base = poupanca ? 'Poupança' : txt(c.marketingName) || txt(c.name) || (cartao ? 'Cartão' : 'Conta'), nome = banco && !plano(base).includes(plano(banco)) ? `${banco} · ${base}` : base, antes = b.contas.find(x => x.id === id), saldo = num(c.balance)
      const para = antes && !antes.repete && !trocada && !vazia.has(id) ? antes.para : heranca(txt(c.number), cartao, nome) ?? palpite(d, nome, cartao, [...(trocada ? [] : daqui), ...contas, ...novas].map(x => x.para), poupanca); novas.push({ id, item, nome, cartao, para, ...(saldo === undefined ? {} : { saldo: Math.round(saldo * 100), ...(ate ? { ate } : {}) }) })
      const nc = novas[novas.length - 1], numero = txt(c.number).replace(/\W/g, ''), marca = numero.length > 3 ? `${cartao ? 'k' : 'c'}|${plano(banco)}|${numero}` : ''; if (marca) nc.chave = marca
      const outras = contas.filter(x => x.item !== item && x.cartao === cartao && !x.repete)
      if (marca && outras.some(x => x.chave === marca)) { nc.repete = true; nc.para = ''; continue }
      const meus: Banco['linhas'] = []; let fora = 0
      for (const t of await transacoes(id, de, chave)) { const l = lerTransacao(t, cartao, hoje); if (l === 'moeda') fora++; else if (l && l.data >= de) meus.push({ ...l, origem: id }) }
      const eu = jeito(meus); if (eu && outras.some(x => !(marca && x.chave) && jeito(linhas.filter(l => l.origem === x.id)) === eu)) { nc.repete = true; nc.para = ''; continue }
      ls.push(...meus); moeda += fora
    }
    contas.push(...novas, ...await guardados(item, chave, b, d)); linhas.push(...ls); boas++
  } catch (e) { fica(item); avisos.add(explicarErro(e)) }
  if (moeda) avisos.add(`${moeda === 1 ? 'Uma compra em outra moeda veio' : `${moeda} compras em outra moeda vieram`} sem o valor em reais. Anote à mão.`)
  return { contas, linhas, erro: [...avisos].join(' ') || undefined, em: boas ? Date.now() : b.em }
}

// ---------------- o que chegou, já comparado com o que está no app ----------------
let ultimo: { d: Data; b: Banco; r: Achado[] } | undefined
/** compara tudo que o banco mandou com o que está no app; só refaz a conta quando algo que entra nela muda */
export function chegou(d: Data, b: Banco | null): Achado[] {
  if (!b) return []
  const u = ultimo; if (u && u.b.linhas === b.linhas && u.b.contas === b.contas && u.b.vistos === b.vistos && u.b.desde === b.desde && (['lancamentos', 'compromissos', 'categorias', 'contas'] as const).every(k => u.d[k] === d[k])) return u.r
  const r = comparar(d, b); ultimo = { d, b, r }; return r
}
function comparar(d: Data, b: Banco): Achado[] {
  const vistos = new Set(b.vistos), usadas = new Set<string>(), ligados = [...new Set(b.contas.filter(c => c.cartao && c.para).map(c => c.para))]
  // duas contas do banco podem cair na mesma conta do app: são conferidas juntas
  return [...new Set(b.contas.map(c => c.para))].filter(p => d.contas.some(c => c.id === p)).flatMap(p => { const ids = b.contas.filter(c => c.para === p).map(c => c.id); return preparar(d, b.linhas.filter(l => ids.includes(l.origem)), p, { pronto: true, de: b.desde, usadas, cartaoLigado: ligados.length === 1 ? ligados[0] : '' }) })
    .map(x => vistos.has(x.fit!) ? { ...x, visto: true } : x).sort((a, z) => z.data.localeCompare(a.data))
}
export const novos = (xs: Achado[]) => xs.filter(x => !x.ja && !x.visto && (!x.interno || x.paga?.certo || x.destino))

// ---------------- deixar o app igual ao banco ----------------
/** o que o banco mandou de cada conta do app: do primeiro ao último dia */
export const periodo = (b: Banco, para: string) => { const ids = b.contas.filter(c => c.para === para).map(c => c.id), ds = b.linhas.filter(l => ids.includes(l.origem)).map(l => l.data).sort(); return ds.length ? { de: ds[0], ate: ds[ds.length - 1] } : undefined }
export interface Sobra { l: Lancamento; /** repetido: há outro igual que já é o do banco */ repetido: boolean; /** o dinheiro só mudou de lugar, não foi gasto */ mudou?: boolean; /** ligado a uma conta, dívida, investimento ou transferência: só sai se a pessoa marcar */ preso: boolean }
/** o que está no app, no período que o banco cobre, e o banco não tem. Os últimos dias ficam de fora: o banco demora a mostrar. */
export function sobras(d: Data, b: Banco, xs: Achado[], hoje = today()): Sobra[] {
  // entrou como gasto, mas o banco diz que só mudou de lugar
  const mudou = xs.filter(x => x.ja && x.interno && !x.iria && !x.paga && soMudou(x.ja) && x.ja.tipo !== 'transferencia')
  const casados = new Map(xs.filter(x => x.ja).map(x => [x.ja!.id, x])), limite = mais(hoje, -3), out: Sobra[] = mudou.map(x => ({ l: x.ja!, repetido: false, mudou: true, preso: false }))
  for (const para of new Set(b.contas.map(c => c.para))) {
    const p = para && periodo(b, para); if (!p) continue
    const meus = d.lancamentos.filter(l => l.contaId === para || l.paraContaId === para)
    for (const l of meus) {
      if (casados.has(l.id) || out.some(s => s.l.id === l.id) || l.data < p.de || l.data > hoje) continue
      const v = l.contaId === para && l.tipo !== 'entrada' ? -l.valor : l.valor, repetido = xs.some(x => x.conta === para && x.ja && x.valor === v && Math.abs(daysBetween(x.data, l.data)) <= 3)
      if (l.data > limite && !repetido) continue
      // partes de um gasto separado em categorias nasceram juntas
      const parte = meus.some(o => o !== l && o.criadoEm && o.criadoEm === l.criadoEm && o.data === l.data && o.descricao === l.descricao && o.categoriaId !== l.categoriaId)
      out.push({ l, repetido, preso: parte || l.tipo === 'transferencia' && !(repetido && l.fit?.startsWith(MARCA)) || !!(l.compromissoId || l.dividaId || l.investimentoId || l.proventoDe || l.reembolsoDe) })
    }
  }
  return out.sort((a, z) => z.l.data.localeCompare(a.l.data))
}
/** contas correntes do app que ninguém ligou, ao lado da que é do banco: quase sempre são a mesma, e o dinheiro aparece duas vezes */
export function soltas(d: Data, b: Banco | null): { alvo: string; de: string[] } | undefined {
  const ligadas = new Set((b?.contas ?? []).filter(c => !c.cartao && !c.id.startsWith('inv:') && c.para).map(c => c.para)), alvos = d.contas.filter(c => ligadas.has(c.id) && doDiaADia(c) && !eCofre(c)); if (alvos.length !== 1) return undefined
  const de = d.contas.filter(c => c.tipo === 'corrente' && !eCofre(c) && !c.arquivada && !c.exemplo && c.id !== alvos[0].id && !b!.contas.some(x => x.para === c.id) && !b!.separadas?.includes(c.id)).map(c => c.id)
  return de.length ? { alvo: alvos[0].id, de } : undefined
}
/** Junta contas que são a mesma: tudo passa para `alvo`, o que estava nas duas vira um só e a que ficou vazia é arquivada. */
export function juntarContas(d: Data, de: string[], alvo: string): { d: Data; repetidos: Lancamento[] } {
  const some = new Set(de.filter(id => id !== alvo && d.contas.some(c => c.id === id && !c.arquivada))); if (!some.size || !d.contas.some(c => c.id === alvo)) return { d, repetidos: [] }
  const vai = <T extends string | undefined>(id: T) => (id && some.has(id) ? alvo : id) as T, entre = (l: Lancamento) => l.tipo === 'transferencia' && vai(l.contaId) === alvo && vai(l.paraContaId) === alvo
  const sinal = (l: Lancamento) => l.tipo === 'entrada' || vai(l.contaId) !== alvo ? l.valor : -l.valor, ligado = (l: Lancamento) => !!(l.compromissoId || l.dividaId || l.investimentoId || l.proventoDe || l.reembolsoDe || l.parcela)
  // as cópias que o banco pôs na conta ligada, por valor
  const copias = new Map<number, Lancamento[]>(); for (const l of d.lancamentos) if (l.fit?.startsWith(MARCA) && (l.contaId === alvo || l.paraContaId === alvo) && !entre(l) && !ligado(l)) copias.set(sinal(l), [...copias.get(sinal(l)) ?? [], l])
  const fica = new Map<string, Lancamento>(), troca = new Map<string, string>(), repetidos: Lancamento[] = []
  for (const l of d.lancamentos) {
    if (!some.has(l.contaId) && !some.has(l.paraContaId ?? '') || entre(l)) continue
    const longe = (x: Lancamento) => Math.abs(daysBetween(x.data, l.data)), c = (copias.get(sinal(l)) ?? []).filter(x => !troca.has(x.id) && longe(x) <= 3).sort((a, z) => longe(a) - longe(z))[0]
    if (c) { troca.set(c.id, l.id); repetidos.push(c); fica.set(l.id, { ...c, ...l, fit: c.fit, data: c.data, categoriaId: l.categoriaId ?? c.categoriaId, obs: l.obs ?? c.obs }) }
  }
  const padrao = d.settings.contaPadrao ?? d.contas.find(c => !c.arquivada && c.tipo === 'corrente')?.id, saldo = [...some].reduce((s, id) => s + (d.contas.find(c => c.id === id)?.saldoInicial ?? 0), 0)
  return { repetidos, d: { ...d,
    lancamentos: d.lancamentos.filter(l => !troca.has(l.id) && !entre(l)).map(l => { const x = fica.get(l.id) ?? l, r = x.reembolsoDe && troca.get(x.reembolsoDe); return some.has(x.contaId) || some.has(x.paraContaId ?? '') || r ? { ...x, contaId: vai(x.contaId), ...(x.paraContaId ? { paraContaId: vai(x.paraContaId) } : {}), ...(r ? { reembolsoDe: r } : {}) } : x }),
    movs: d.movs.map(m => m.lancId && troca.has(m.lancId) ? { ...m, lancId: troca.get(m.lancId) } : m),
    contas: d.contas.map(c => c.id === alvo ? { ...c, saldoInicial: c.saldoInicial + saldo } : some.has(c.id) ? { ...c, saldoInicial: 0, arquivada: true } : c.pagaCom && some.has(c.pagaCom) ? { ...c, pagaCom: alvo } : c),
    compromissos: d.compromissos.map(c => c.contaId && some.has(c.contaId) ? { ...c, contaId: alvo } : c), envelopes: d.envelopes.map(e => e.contaId && some.has(e.contaId) ? { ...e, contaId: alvo } : e),
    settings: { ...d.settings, ...(padrao && some.has(padrao) ? { contaPadrao: alvo } : {}), ...(d.settings.favoritos ? { favoritos: d.settings.favoritos.map(f => ({ ...f, contaId: vai(f.contaId) })) } : {}) } } }
}
const corrente = (b: Banco) => b.contas.find(c => !c.cartao && !c.repete && !c.id.startsWith('inv:') && !/poupan/i.test(c.nome))
/** a conta corrente do banco caiu numa conta de dinheiro guardado do app: de onde sai e para onde volta */
export function desviado(d: Data, b: Banco | null): { de: string; alvo: string } | undefined {
  const cc = b && corrente(b); if (!cc) return undefined
  const fits = new Set(b.linhas.filter(l => l.origem === cc.id).map(l => l.fit)), x = d.contas.find(c => eCofre(c) && !c.arquivada && (cc.para === c.id || d.lancamentos.some(l => fits.has(l.fit) && l.contaId === c.id && l.tipo !== 'transferencia')))
  const vivas = d.contas.filter(c => c.tipo === 'corrente' && !eCofre(c) && !c.arquivada && !c.exemplo), m = vivas.find(c => c.id === cc.para) ?? vivas.find(c => c.id === d.settings.contaPadrao) ?? vivas[0]
  return x && m ? { de: x.id, alvo: m.id } : undefined
}
/** Os lançamentos do banco saem do dinheiro guardado e voltam para a conta corrente (o que já estava lá não repete). O guardado vira poupança e fica com `valor`. */
export function devolver(d: Data, { de, alvo }: { de: string; alvo: string }, valor: number, hoje = today()): { d: Data; repetidos: Lancamento[]; quantos: number } {
  const eles = d.lancamentos.filter(l => l.fit?.startsWith(MARCA) && (l.contaId === de && l.paraContaId !== alvo || l.paraContaId === de && l.contaId !== alvo)), ids = new Set(eles.map(l => l.id))
  const sinal = (l: Lancamento, c: string) => l.contaId === c && l.tipo !== 'entrada' ? -l.valor : l.valor, la = new Map<number, Lancamento[]>()
  for (const l of d.lancamentos) if (!ids.has(l.id) && (l.contaId === alvo || l.paraContaId === alvo) && l.contaId !== de && l.paraContaId !== de) la.set(sinal(l, alvo), [...la.get(sinal(l, alvo)) ?? [], l])
  const fica = new Map<string, Lancamento>(), troca = new Map<string, string>(), repetidos: Lancamento[] = []
  for (const l of eles) {
    const longe = (x: Lancamento) => Math.abs(daysBetween(x.data, l.data)), m = (la.get(sinal(l, de)) ?? []).filter(x => !fica.has(x.id) && longe(x) <= 3 && !(x.compromissoId && l.compromissoId && (x.compromissoId !== l.compromissoId || x.ref !== l.ref))).sort((a, z) => longe(a) - longe(z))[0]
    if (m) { troca.set(l.id, m.id); repetidos.push(l); fica.set(m.id, { ...l, ...m, fit: l.fit, data: l.data, categoriaId: m.categoriaId ?? l.categoriaId, obs: m.obs ?? l.obs }) }
  }
  const r: Data = { ...d, lancamentos: d.lancamentos.filter(l => !troca.has(l.id)).map(l => { const x = fica.get(l.id) ?? (ids.has(l.id) ? { ...l, contaId: l.contaId === de ? alvo : l.contaId, ...(l.paraContaId ? { paraContaId: l.paraContaId === de ? alvo : l.paraContaId } : {}) } : l), q = x.reembolsoDe && troca.get(x.reembolsoDe); return q ? { ...x, reembolsoDe: q } : x }),
    movs: d.movs.map(m => m.lancId && troca.has(m.lancId) ? { ...m, lancId: troca.get(m.lancId) } : m), contas: d.contas.map(c => c.id === de ? { ...c, tipo: 'poupanca' } : c), settings: d.settings.contaPadrao === de ? { ...d.settings, contaPadrao: alvo } : d.settings }
  const falta = valor - naConta(r, de, hoje)
  return { d: falta ? { ...r, contas: r.contas.map(c => c.id === de ? { ...c, saldoInicial: c.saldoInicial + falta } : c) } : r, repetidos, quantos: eles.length }
}
/** quanto o guardado tinha antes de o banco cair nele: na cópia mais nova em que ele ainda não tinha lançamento do banco */
export function guardadoAntes(d: Data, copias: { at: string; data: Data }[], de: string): number {
  const c = copias.find(x => x.data.contas.some(c => c.id === de) && !x.data.lancamentos.some(l => l.fit?.startsWith(MARCA) && (l.contaId === de || l.paraContaId === de))); return c ? naConta(c.data, de, diaDaqui(c.at)) : naConta(d, de)
}
/** o banco caiu na conta errada: põe tudo no lugar e o saldo certo, sem perguntar (quem chama guarda uma cópia antes) */
export function arrumar(d: Data, b: Banco, fora: { de: string; alvo: string }, valor: number, hoje = today()): Data {
  const v = devolver(d, fora, valor, hoje).d, xs = chegou(v, b)
  // só sai o que veio do próprio banco e tem outro igual que fica, ou que não foi gasto; o resto a pessoa decide no Acertar
  const tira = sobras(v, b, xs, hoje).filter(s => !s.preso && (s.mudou || s.repetido && s.l.fit?.startsWith(MARCA))).map(s => s.l.id)
  return alinhar(manterCofrinho(v, removerVarios(comDestino(v, xs), tira), b, hoje), b, hoje)
}
/** onde fica o guardado que o banco não informa direito, se a pessoa ainda não disse quanto é */
export const faltaGuardado = (d: Data, b: Banco | null) => { const id = b?.acertado && !b.guardado ? cofrinho(d) : undefined; return id && !b!.contas.some(c => c.para === id) ? d.contas.find(c => c.id === id) : undefined }
/** Os cofrinhos têm `valor` no total. Os envelopes não podem estar na conta corrente, que já é igual à do banco: eles são parte desse total, e não outro dinheiro. */
export function guardadoCerto(d: Data, b: Banco, conta: string, valor: number, hoje = today()): Data {
  const cc = corrente(b)?.para, meus = cc ? d.envelopes.filter(e => contaDoEnvelope(d, e)?.id === cc).map(e => e.id) : [], cabe = cc && guardadoDaConta(d, cc, hoje) + guardadoDaConta(d, conta, hoje) <= valor
  const r = cabe && meus.length ? { ...d, envelopes: d.envelopes.map(e => meus.includes(e.id) ? { ...e, contaId: conta } : e) } : d, falta = valor - saldoConta(r, conta, hoje)
  return alinhar(falta ? { ...r, contas: r.contas.map(c => c.id === conta ? { ...c, saldoInicial: c.saldoInicial + falta } : c) } : r, b, hoje)
}
/** O saldo do app passa a ser o do banco, mexendo só no saldo inicial. Só soma por cima o que foi anotado à mão depois que o banco mandou o saldo. */
export function alinhar(d: Data, b: Banco, hoje = today()): Data {
  const novo = new Map<string, number>(); let noBanco: Set<string> | undefined
  for (const para of new Set(b.contas.map(c => c.para))) {
    const cs = b.contas.filter(c => c.para === para && !c.repete), conta = d.contas.find(c => c.id === para); if (!conta || cs.some(c => c.cartao !== (conta.tipo === 'cartao') || c.saldo === undefined) || temFatura(conta)) continue
    // conta corrente do banco ligada por engano no dinheiro guardado não troca o valor dele
    if (eCofre(conta) && cs.some(c => c === corrente(b))) continue
    // conta zerada e sem movimento no banco não apaga o dinheiro que o app tem nela
    if (cs.every(c => !c.saldo) && !periodo(b, para)) continue
    // o que o banco já mostrou, ou que foi anotado antes de ele mandar o saldo, já está dentro dele
    const ate = Math.max(...cs.map(c => c.ate ?? b.em ?? 0)), desde = ate ? new Date(ate).toISOString() : ''; noBanco ??= new Set(chegou(d, b).flatMap(x => x.ja ? [x.ja.id] : []))
    const recente = d.lancamentos.filter(l => (!l.fit || deAviso(l)) && l.criadoEm > desde && !noBanco!.has(l.id) && l.data <= hoje && l.data >= mais(hoje, -2) && (l.contaId === para || l.paraContaId === para)).reduce((s, l) => s + (l.contaId === para && l.tipo !== 'entrada' ? -l.valor : l.valor), 0)
    const banco = cs.reduce((s, c) => s + c.saldo!, 0) * (conta.tipo === 'cartao' ? -1 : 1), falta = banco + recente - (eCofre(conta) ? saldoConta(d, para, hoje) : naConta(d, para, hoje)); if (falta) novo.set(para, conta.saldoInicial + falta)
  }
  return novo.size ? { ...d, contas: d.contas.map(c => novo.has(c.id) ? { ...c, saldoInicial: novo.get(c.id)! } : c) } : d
}
/** Puxar um ano de idas ao cofrinho não muda quanto ele tem hoje: sem o saldo do banco para conferir, vale o que o app já mostrava. */
export const manterCofrinho = (antes: Data, d: Data, b: Banco, hoje = today()): Data => { const id = cofrinho(d); if (!id || b.contas.some(c => c.para === id && c.saldo)) return d; const falta = saldoConta(antes, id, hoje) - saldoConta(d, id, hoje); return falta ? { ...d, contas: d.contas.map(c => c.id === id ? { ...c, saldoInicial: c.saldoInicial + falta } : c) } : d }
/** veio do banco e a pessoa não disse o que foi */
const solto = (l: Lancamento) => !!l.fit?.startsWith(MARCA) && !l.compromissoId && !l.dividaId && !l.investimentoId && !l.reembolsoDe
const soMudou = (l: Lancamento) => solto(l) && !l.categoriaId && !l.obs
/** ida ao cofrinho e fatura paga que entraram como gasto viram transferência */
export const comDestino = (d: Data, xs: Achado[]): Data => { const vai = new Map(xs.filter(x => x.ja && x.iria && x.ja.tipo !== 'transferencia' && solto(x.ja)).map(x => [x.ja!.id, x])); return vai.size ? { ...d, lancamentos: d.lancamentos.map(l => { const x = vai.get(l.id); return x ? { ...l, tipo: 'transferencia' as const, categoriaId: undefined, contaId: x.valor < 0 ? x.conta : x.iria!, paraContaId: x.valor < 0 ? x.iria! : x.conta } : l }) } : d }
/** muda quando as regras do que conta mudam: quem já acertou acerta de novo, uma vez */
export const REGRAS = 3
/**
 * Regra 3: Pix recebido conta como entrada (menos o grande, que só passou pela conta), e a categoria que o app chutou errado é trocada.
 * A que a pessoa escolheu fica: só muda o que ainda está igual ao chute antigo.
 */
export function regra3(d: Data, b: Banco): Data {
  const xs = new Map(chegou(d, b).filter(x => x.ja).map(x => [x.ja!.id, x])); let mudou = false
  const r = d.lancamentos.map(l => {
    const x = xs.get(l.id), n = semAcento(l.descricao); if (!x || x.interno || !solto(l)) return l
    if (l.tipo === 'entrada') { if (!l.fora || l.valor >= PIX_GRANDE || !/\bpix\b/.test(n) || /devol|estorn/.test(n)) return l; mudou = true; return { ...l, fora: undefined } }
    const c = l.categoriaId; if (l.tipo !== 'gasto' || SEM_NOME.test(n)) return l
    const chute = !c || c === x.pista || c === 'casa' && /\bcasas? d[aeo]/.test(n) || c === 'transporte' && /\b99 ?food/.test(n) || c === 'mercado' && /\bmercado ?(livre|pago)/.test(n)
    const pista = d.categorias.some(y => y.id === x.pista) ? x.pista : undefined, novo = chute ? (x.firme ? pista : undefined) ?? pelasPalavras(d, x.descricao, 'gasto') ?? pista : c
    if (!novo || novo === c) return l
    mudou = true; return { ...l, categoriaId: novo }
  })
  return mudou ? { ...d, lancamentos: r } : d
}
/**
 * Deixa entradas e saídas iguais às do banco: resgate, devolução e Pix que só passou pela conta não são renda;
 * o que o app tem a mais não conta, e o que falta entra. Nada é apagado e o saldo não muda. Com o cartão ligado, a fatura conta quando é paga.
 */
export function soRenda(d: Data, b: Banco, hoje = today()): Data {
  const grupo = (l: Lancamento) => `${l.contaId}|${l.criadoEm}|${l.data}|${l.descricao}`, partes = new Map<string, { n: number; v: number; l: Lancamento }>()
  for (const l of d.lancamentos) if (l.tipo === 'gasto' && l.criadoEm) { const g = partes.get(grupo(l)); if (g) { g.n++; g.v += l.valor } else partes.set(grupo(l), { n: 1, v: l.valor, l }) }
  // um gasto separado em categorias já é o do banco, mesmo que nenhuma parte tenha o valor dele
  const separados = [...partes.values()].filter(g => g.n > 1), xs = chegou(d, b), emPartes = (x: Achado) => separados.some(g => g.l.contaId === x.conta && g.v === -x.valor && Math.abs(daysBetween(g.l.data, x.data)) <= 3)
  const falta = xs.filter(x => !x.ja && (x.destino || x.paga?.certo || !x.interno) && !emPartes(x))
  const v = manterCofrinho(d, porNoApp(comDestino(d, xs), falta.map(x => ({ ...x, pagar: x.paga?.certo })), xs.filter(x => x.ja)), b, hoje), casados = new Map(chegou(v, b).filter(x => x.ja).map(x => [x.ja!.id, x]))
  const de = new Map([...new Set(b.contas.filter(c => !c.cartao && !c.repete && c.para).map(c => c.para))].map(p => [p, periodo(b, p)?.de])), limite = mais(hoje, -3)
  const r = separarRenda(v, new Map([...casados].filter(([, x]) => de.has(x.conta))), true), certo: Data = { ...r, lancamentos: r.lancamentos.map(l => {
    const ini = de.get(l.contaId); if (l.tipo === 'transferencia' || !ini || casados.has(l.id) || l.fora !== undefined || l.reembolsoDe || l.data < ini) return l
    return l.data <= (l.tipo === 'entrada' ? hoje : limite) && !((partes.get(grupo(l))?.n ?? 0) > 1) ? { ...l, fora: true } : l
  }) }
  return alinhar(b.contas.some(c => c.cartao && c.para) ? contarFatura(certo, true) : certo, b, hoje)
}
/** já anotado à mão: fica com o dia do banco */
export const comDiaDoBanco = (d: Data, xs: Achado[]): Data => { const dia = new Map(xs.filter(x => x.ja && !x.ja.fit && x.ja.data !== x.data).map(x => [x.ja!.id, x.data])); return dia.size ? { ...d, lancamentos: d.lancamentos.map(l => dia.has(l.id) ? { ...l, data: dia.get(l.id)! } : l) } : d }

// ---------------- guardado neste aparelho ----------------
export interface EstadoBanco { b: Banco | null; ocupado: boolean; /** a Pluggy está buscando no banco agora */ pedindo?: boolean }
let est: EstadoBanco = { b: null, ocupado: false }, lido = false
const ouvem = new Set<(e: EstadoBanco) => void>()
export const estadoBanco = () => est
export const ouvirBanco = (f: (e: EstadoBanco) => void) => { ouvem.add(f); f(est); return () => { ouvem.delete(f) } }
const mostra = (p: Partial<EstadoBanco>) => { est = { ...est, ...p }; ouvem.forEach(f => f(est)) }
const gravar = async (b: Banco) => { mostra({ b }); await guardar(K, b) }
export async function carregarBanco() { if (lido || est.b) return est.b; const b = await pegar<Banco>(K).catch(() => undefined); if (b && !est.b) { lido = true; mostra({ b }) } return est.b }
export async function mudarBanco(p: Partial<Banco>) { if (est.b) await gravar({ ...est.b, ...p }) }
/** a conta corrente do banco sem conta no app deixaria o saldo sem seguir ninguém: liga na principal */
export async function ligarCorrente(d: Data) {
  const b = est.b, x = b && corrente(b); if (!b || !x || b.contas.some(c => !c.cartao && d.contas.some(y => y.id === c.para && doDiaADia(y) && !eCofre(y)))) return
  const para = palpite(d, x.nome, false, b.contas.filter(c => c !== x).map(c => c.para)); if (para) await mudarBanco({ contas: b.contas.map(c => c === x ? { ...c, para } : c) })
}
/** a pessoa disse quanto tem nos cofrinhos: daí em diante o banco informa, se a soma fechar */
export async function disseGuardado(valor: number, d: () => Data) { if (!est.b) return; if (!est.b.contas.some(c => c.partes)) await atualizarBanco(d); const foraCofre = est.b && foraDosCofres(est.b, valor); await mudarBanco({ guardado: true, ...(foraCofre ? { foraCofre } : {}) }); if (foraCofre) await atualizarBanco(d) }
export async function desligarBanco() { passe = null; mostra({ b: null }); await kvDel(K) }
/** devolve false quando as chaves valem mas nenhuma conta veio ainda: fica guardado, e o app tenta de novo sozinho */
export async function ligarBanco(id: string, segredo: string, itens: string[], d: Data) {
  const b: Banco = { id: id.trim(), segredo: segredo.trim(), itens, contas: est.b?.contas ?? [], desde: desdeOComeco(), linhas: est.b?.linhas ?? [], vistos: est.b?.vistos ?? [] }
  mostra({ ocupado: true })
  try { const r = await buscar(b, d), jeitoDe = (l: Linha) => `${l.data}|${l.valor}|${l.descricao}`, eram = new Set(b.vistos), antes = new Map<string, number>()
    // o que já tinha sido conferido na conexão antiga não volta como novidade só porque o código mudou
    for (const l of b.linhas) if (eram.has(l.fit!) && !r.linhas.some(x => x.fit === l.fit)) antes.set(jeitoDe(l), (antes.get(jeitoDe(l)) ?? 0) + 1)
    for (const l of antes.size ? r.linhas : []) { const k = jeitoDe(l), n = antes.get(k) ?? 0; if (n && !eram.has(l.fit!)) { eram.add(l.fit!); antes.set(k, n - 1) } }
    await gravar({ ...b, ...r, vistos: [...eram].slice(-8000), tentou: Date.now(), v: FORMATO }); return r.contas.length > 0 }
  catch (e) { throw new Error(explicarErro(e), { cause: e }) } finally { mostra({ ocupado: false }) }
}
/** os dados guardados já vieram no formato desta versão */
export const emDia = (b: Banco | null) => b?.v === FORMATO
/** mesmo sem novidade na Pluggy, baixa tudo de novo de seis em seis horas; se falhou, espera uma */
export const horaDeBuscar = (b: Banco | null, agora = Date.now()) => !!b && b.v !== FORMATO && Math.abs(agora - (b.tentou ?? 0)) > HORA / 30 || !!b && Math.abs(agora - (b.em ?? 0)) > 6 * HORA && Math.abs(agora - (b.tentou ?? 0)) > HORA
let rodando: Promise<void> | null = null
export function atualizarBanco(d: () => Data): Promise<void> { return rodando ??= volta(d).finally(() => { rodando = null }) }
/** puxa tudo que o banco liberar, desde o começo; devolve o erro, se não conseguiu */
export async function puxarTudo(d: () => Data): Promise<string | undefined> {
  await rodando; const antes = Date.now(); await mudarBanco({ desde: desdeOComeco() }); await atualizarBanco(d)
  return (est.b?.em ?? 0) >= antes ? undefined : est.b?.erro ?? 'Não consegui buscar agora. Tente de novo em alguns minutos.'
}
async function volta(d: () => Data) {
  const b = est.b; if (!b || est.ocupado) return
  mostra({ ocupado: true })
  try { const r = await buscar(b, d()); if (est.b) await gravar({ ...est.b, ...r, contas: r.contas.map(c => { const eu = (y: Banco) => y.contas.find(x => x.id === c.id)?.para, agora = eu(est.b!); return agora !== undefined && agora !== eu(b) ? { ...c, para: agora } : c }), tentou: Date.now(), v: r.em === b.em ? b.v : FORMATO }) }
  catch (e) { await mudarBanco({ erro: explicarErro(e), tentou: Date.now() }) } finally { mostra({ ocupado: false }) }
}
// ---------------- pedir dados novos ao banco ----------------
let vigiando: Promise<void> | null = null, olhou = 0, seguindo = 0
/** Abre a Pluggy para a pessoa pedir a atualização. Por 15 minutos o app olha a cada 20 segundos se o banco já mandou. */
export function abrirPluggy() { seguindo = Date.now() + 15 * 60_000; window.open('https://meu.pluggy.ai', '_blank', 'noopener') }
export const seguindoPluggy = () => Date.now() < seguindo
const dormir = (ms: number) => new Promise(r => setTimeout(r, ms))
/*
 * Olha se a Pluggy tem coisa nova e só baixa os lançamentos quando há. Não dá para pedir que ela busque no banco: a conexão grátis (Meu Pluggy)
 * recusa PATCH /items/{id} com MEU_PLUGGY_ITEM_UPDATE_NOT_ALLOWED, e quem busca é o próprio Meu Pluggy, cerca de uma vez por dia.
 * https://docs.pluggy.ai/pt/reference/error-codes
 */
export function vigiarBanco(d: () => Data, forca = false): Promise<void> {
  if (vigiando || !forca && Date.now() - olhou < (seguindoPluggy() ? 15_000 : 2 * 60_000)) return vigiando ?? Promise.resolve()
  return vigiando = vigiar(d, forca).finally(() => { vigiando = null; if (est.pedindo) mostra({ pedindo: false }) })
}
async function vigiar(d: () => Data, forca: boolean) {
  const b = est.b; if (!b || est.ocupado || !b.itens.length) return
  olhou = Date.now(); let baixar = forca || horaDeBuscar(b); const espera: string[] = []
  try {
    const chave = await entrar(b)
    for (const item of b.itens) {
      const it = obj(await pedir(`/items/${encodeURIComponent(item)}`, chave)), veio = Date.parse(txt(it.lastUpdatedAt)) || 0, tinha = Math.max(0, ...b.contas.filter(c => c.item === item).map(c => c.ate ?? 0))
      if (veio > tinha) { baixar = true; seguindo = 0 }
      if (txt(it.status) === 'UPDATING') espera.push(item)
    }
    if (baixar) await atualizarBanco(d)
    if (!espera.length) return
    mostra({ pedindo: true })
    for (let vez = 0; vez < 30 && espera.length; vez++) { await dormir(6000); const it = obj(await pedir(`/items/${encodeURIComponent(espera[0])}`, chave)); if (txt(it.status) !== 'UPDATING') espera.shift() }
    await atualizarBanco(d)
  // sem internet ou com a Pluggy fora do ar: a busca comum explica o erro, na hora dela
  } catch { if (baixar) await atualizarBanco(d) }
}
/** conferidos: os que entraram e os que ficaram de fora não voltam a aparecer como novidade */
export const conferidos = (fits: string[], mais: Partial<Banco> = {}) => mudarBanco({ ...mais, vistos: [...new Set([...est.b?.vistos ?? [], ...fits])].slice(-8000) })
