/* Importar extrato ou fatura (OFX e CSV). Lê tudo no aparelho; nada é enviado. */
import type { Data, Lancamento } from './types'
import { apelidoDe } from './apelidos'
import { aprendida, pelasPalavras, plano } from './frase'
import { daysBetween } from './date'
import { agenda, mais, type Vencimento } from './contas'
import { quitar } from './quitar'
import { uid } from './padrao'

export interface Linha { data: string; valor: number; descricao: string; /** código do banco, único por lançamento */ fit?: string; /** categoria sugerida pelo banco, se o app não souber uma melhor */ pista?: string; /** o banco sabe o ramo da loja; sem isto, a pista é só um chute dele ("Shopping", "Internet") */ firme?: boolean; /** o banco diz que é entre contas suas */ entreSuas?: boolean; /** o banco diz que é o pagamento da fatura do cartão */ fatura?: boolean; /** recado do Pix ou o que a pessoa escreveu na conferência */ obs?: string }
export type Achado = Linha & { categoriaId?: string; /** já existe no app */ ja?: Lancamento; /** pagamento de fatura ou transferência entre contas suas */ interno?: boolean; /** conta do app de onde saiu ou onde entrou */ conta: string; /** é o pagamento desta conta cadastrada; certo = o nome também bate */ paga?: { v: Vencimento; certo: boolean }; /** só mudou de lugar: conta do app que está do outro lado (cofrinho ou cartão) */ /** já está no app como gasto ou entrada, mas só mudou de lugar: era para ser transferência para cá */ iria?: string; destino?: string; /** já foi conferido antes */ visto?: boolean }

const dia = (s: string): string | null => {
  const x = s.trim(); let m = /^(\d{4})-?(\d{2})-?(\d{2})/.exec(x), r = m && [m[1], m[2], m[3]]
  if (!r) { m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})/.exec(x); r = m && [m[3].length === 2 ? `20${m[3]}` : m[3], m[2].padStart(2, '0'), m[1].padStart(2, '0')] }
  return r && +r[1] >= 1 && +r[1] <= 12 && +r[2] >= 1 && +r[2] <= 31 ? r.join('-') : null
}
/** "1.234,56", "1234.56", "-R$ 12,00", "(12,00)", "12,00 D" → centavos com sinal */
export function lerNumero(s: string): number | null {
  let x = s.replace(/r\$|\s|\u00a0|"/gi, '').replace(/−/g, '-'); if (!/\d/.test(x) || /[a-ce-z]/i.test(x.replace(/[cd]$/i, ''))) return null
  const neg = /^\(.*\)$/.test(x) || /-/.test(x) || /d$/i.test(x); x = x.replace(/[^\d.,]/g, '')
  const v = x.lastIndexOf(','), p = x.lastIndexOf('.'), sep = Math.max(v, p), casas = x.length - sep - 1, dec = sep >= 0 && (casas <= 2 || v >= 0 && p >= 0)
  const n = dec ? Number(x.slice(0, sep).replace(/[.,]/g, '') || 0) + Number(`0.${x.slice(sep + 1) || 0}`) : Number(x.replace(/[.,]/g, ''))
  return Number.isFinite(n) ? Math.round(n * 100) * (neg ? -1 : 1) : null
}
const limpo = (s: string) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim().slice(0, 90)

function lerOfx(t: string): Linha[] {
  const campo = (b: string, k: string) => new RegExp(`<${k}>([^<\\r\\n]*)`, 'i').exec(b)?.[1].trim() ?? ''
  return t.split(/<STMTTRN>/i).slice(1).flatMap(b => {
    b = b.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0]
    const data = dia(campo(b, 'DTPOSTED')), valor = lerNumero(campo(b, 'TRNAMT')); if (!data || !valor) return []
    return [{ data, valor, descricao: limpo(campo(b, 'MEMO') || campo(b, 'NAME')) || 'Lançamento', fit: campo(b, 'FITID') || undefined }]
  })
}
function campos(l: string, sep: string) {
  const out: string[] = []; let c = '', q = false
  for (let i = 0; i < l.length; i++) { const x = l[i]; if (x === '"') { if (q && l[i + 1] === '"') { c += '"'; i++ } else q = !q } else if (x === sep && !q) { out.push(c); c = '' } else c += x }
  return [...out, c].map(x => x.trim())
}
function lerCsv(t: string): Linha[] {
  const ls = t.split(/\r?\n/).filter(l => l.trim()), sep = [';', '\t', ','].map(s => ({ s, n: ls.slice(0, 15).reduce((a, l) => a + campos(l, s).length, 0) })).sort((a, b) => b.n - a.n)[0].s, rs = ls.map(l => campos(l, sep))
  const h = rs.findIndex(r => r.some(c => /^(data|date|dt)\b/.test(plano(c))) && r.length > 1), cab = h >= 0 ? rs[h].map(plano) : [], acha = (re: RegExp) => cab.findIndex(c => re.test(c))
  const iD = h >= 0 ? acha(/^(data|date|dt)\b/) : 0, iS = acha(/saida|debito/), iE = acha(/entrada|credito(?!.*cartao)/), iV = acha(/^(valor|amount|montante|quantia)|valor \(r|valor em r/), iT = acha(/descri|historico|titulo|title|estabelecimento|lancamento|detalhe/), iF = acha(/identificador|^id$|documento/)
  return rs.slice(h + 1).flatMap((r): Linha[] => {
    const data = dia(r[iD] ?? ''); if (!data) return []
    let valor: number | null
    if (iV >= 0) valor = lerNumero(r[iV] ?? ''); else if (iS >= 0 || iE >= 0) { const s = lerNumero(r[iS] ?? ''), e = lerNumero(r[iE] ?? ''); valor = s ? -Math.abs(s) : e ? Math.abs(e) : null }
    else { const k = r.findIndex((c, i) => i !== iD && lerNumero(c) !== null && /[.,]\d{2}\b/.test(c)); valor = k >= 0 ? lerNumero(r[k]) : null }
    if (!valor) return []
    const texto = iT >= 0 ? r[iT] : r.filter((c, i) => i !== iD && lerNumero(c) === null).sort((a, b) => b.length - a.length)[0]
    if (/^saldo\b/.test(plano(texto ?? ''))) return []
    return [{ data, valor, descricao: limpo(texto ?? '') || 'Lançamento', fit: iF >= 0 && /[a-z\d-]{8,}/i.test(r[iF]) ? r[iF] : undefined }]
  })
}
/** arquivo do banco em UTF-8 ou Windows-1252 */
export function decodificar(b: ArrayBuffer): string { try { return new TextDecoder('utf-8', { fatal: true }).decode(b) } catch { return new TextDecoder('windows-1252').decode(b) } }
export const lerExtrato = (t: string): Linha[] => /<STMTTRN>/i.test(t) ? lerOfx(t) : lerCsv(t)

/**
 * Prepara para a conferência. Numa fatura de cartão em que as compras vêm positivas, inverte o sinal.
 * Repetido = mesmo código do banco, ou mesmo valor e tipo na mesma conta com até 3 dias de diferença (cada lançamento só casa uma vez).
 */
/** `pronto`: os sinais já vêm certos (direto do banco), e `de` é o começo do período que o banco mandou */
export function preparar(d: Data, linhas: Linha[], contaId: string, { pronto = false, de = '', usadas = new Set<string>(), cartaoLigado = '' } = {}): Achado[] {
  const cartao = d.contas.find(c => c.id === contaId)?.tipo === 'cartao', pos = linhas.filter(l => l.valor > 0).length, vira = !pronto && cartao && pos > linhas.length / 2
  const usados = new Set<string>(), meus = d.lancamentos.filter(l => l.contaId === contaId || l.paraContaId === contaId), fits = new Set(linhas.map(l => l.fit)), primeiro = linhas.reduce((m, l) => l.data < m ? l.data : m, '9999')
  const direto = (f?: string) => !!f?.startsWith('pg:')
  /** sem código, ou com código de outra origem (arquivo × banco direto), ou de uma versão que o banco trocou: pode ser o mesmo */
  const livre = (l: Lancamento, x: Linha) => !l.fit || !fits.has(l.fit) && (direto(l.fit) !== direto(x.fit) || direto(x.fit) && l.data >= (de || primeiro))
  const xs = linhas.map(x => ({ ...x, valor: vira ? -x.valor : x.valor })).sort((a, b) => b.data.localeCompare(a.data))
  // primeiro quem tem o mesmo código; só o que sobrar é comparado por valor e data
  const porFit = new Map<string, Lancamento[]>(); for (const l of meus) if (l.fit) porFit.set(l.fit, [...porFit.get(l.fit) ?? [], l])
  const mesmo = xs.map(x => { const l = x.fit ? porFit.get(x.fit)?.find(l => !usados.has(l.id)) : undefined; if (l) usados.add(l.id); return l })
  const contas = xs.length ? agenda(d, mais(primeiro, -PERTO), mais(xs[0].data, PERTO)).filter(v => !v.pago && !v.c.exemplo && v.valor > 0) : []
  const porValor = new Map<number, Lancamento[]>(); for (const l of meus) { const v = porValor.get(l.valor); if (v) v.push(l); else porValor.set(l.valor, [l]) }
  const ideias = new Map<string, string | undefined>(), ideia = (texto: string, tipo: 'gasto' | 'entrada', certa?: string) => { const k = `${tipo}|${certa ?? ''}|${texto}`; if (!ideias.has(k)) ideias.set(k, aprendida(d, tipo, texto) ?? certa ?? pelasPalavras(d, texto, tipo)); return ideias.get(k) }
  return xs.map((y, i) => {
    const ap = y.valor < 0 ? apelidoDe(d, y.descricao) : undefined, x = ap ? { ...y, descricao: ap.nome } : y
    const sai = x.valor < 0, v = Math.abs(x.valor), serve = (l: Lancamento) => !usados.has(l.id) && l.valor === v && (l.contaId === contaId && l.tipo !== 'entrada') === sai
    const ja = mesmo[i] ?? (porValor.get(v) ?? []).filter(l => livre(l, x) && serve(l) && Math.abs(daysBetween(l.data, x.data)) <= 3).sort((a, b) => Math.abs(daysBetween(a.data, x.data)) - Math.abs(daysBetween(b.data, x.data)))[0]
    if (ja) usados.add(ja.id)
    const n = plano(x.descricao), interno = x.entreSuas || /pagamento (de |da )?fatura|pagamento recebido|pagto.*cartao|aplicacao|resgate|cofrinho/.test(n) || /aplic\w* aut/.test(n) && !/rend/.test(n) || undefined
    const paga = ja || cartao && !sai ? undefined : contaPaga(contas, usadas, x, n, !!interno, contaId)
    if (paga?.certo) usadas.add(chaveVenc(paga.v))
    // fatura só vira transferência quando o banco também manda as compras do cartão; senão elas sumiriam das contas
    const lugar = cartao || !interno ? undefined : /cofrinho/.test(n) ? cofrinho(d, contaId) : sai && cartaoLigado && (x.fatura || /fatura|pagto.*cartao/.test(n)) ? cartaoLigado : undefined
    const pista = x.pista && d.categorias.some(c => c.id === x.pista && c.tipo === (sai ? 'gasto' : 'entrada')) ? x.pista : undefined
    return { ...x, conta: contaId, ja, interno, paga, destino: ja ? undefined : lugar, ...(ja && lugar ? { iria: lugar } : {}), categoriaId: interno || pronto && ja || SEM_NOME.test(n) ? undefined : ap?.cat ?? ideia(x.descricao, sai ? 'gasto' : 'entrada', x.firme ? pista : undefined) ?? pista }
  })
}
/** a conta do app que faz as vezes dos cofrinhos do banco */
export function cofrinho(d: Data, menos = '') { const xs = d.contas.filter(c => c.tipo === 'poupanca' && !c.arquivada && c.id !== menos), y = xs.find(c => /cofr|caixinha/.test(plano(c.nome))); return (y ?? (xs.length === 1 ? xs[0] : undefined))?.id }
const PERTO = 10
/** "Pix enviado", sem dizer para quem: o que valeu para um não ensina nada sobre o outro */
export const SEM_NOME = /^(pix|ted|doc|transferencia|transf|enviad[ao]|recebid[ao]|realizad[ao]|por|via|[\s\-:.]|\d)+$/
/** Pix, transferência e lojas que vendem de tudo: o nome não diz o que foi */
export const naoDiz = (s: string) => /\b(pix|ted|transf\w*|shopee|shpp|mercado ?livre|mercado ?pago|amazon|aliexpress|shein|magalu|temu|pagseguro|picpay)\b/.test(plano(s))
export const chaveVenc = (v: Vencimento) => `${v.c.id}|${v.chave}`
/** A conta cadastrada que este lançamento paga: mesmo valor (ou o nome, se ela varia) e vencimento a até 10 dias. Sem o nome bater, é só uma sugestão. */
function contaPaga(contas: Vencimento[], usadas: Set<string>, x: Linha, n: string, interno: boolean, contaId: string): Achado['paga'] {
  const v = Math.abs(x.valor), dir = x.valor < 0 ? 'pagar' : 'receber', dist = (c: Vencimento) => Math.abs(daysBetween(c.ref, x.data))
  const nome = (c: Vencimento) => c.c.cartaoId ? interno : plano(c.c.nome).split(/\W+/).some(p => p.length > 2 && !/^(conta|pagamento|mensal|dos|das|para|com)$/.test(p) && new RegExp(`\\b${p}`).test(n))
  const xs = contas.filter(c => c.c.direcao === dir && !usadas.has(chaveVenc(c)) && dist(c) <= PERTO && c.c.cartaoId !== contaId && !!c.c.cartaoId === (interno && dir === 'pagar'))
    .map(c => ({ v: c, certo: nome(c), igual: c.valor === v })).filter(c => c.igual || c.certo && c.v.c.varia && !c.v.c.cartaoId && v > c.v.valor / 2 && v < c.v.valor * 2)
    .sort((a, b) => Number(b.certo) - Number(a.certo) || Number(b.igual) - Number(a.igual) || dist(a.v) - dist(b.v))
  return xs[0] && { v: xs[0].v, certo: xs[0].certo }
}
/** Pix recebido conta como entrada. Só ao acertar o passado (`antigos`) um Pix grande, que não é recebimento cadastrado nem se repete, fica de fora: costuma ser dinheiro de passagem. */
export const PIX_GRANDE = 200000
/** Entrada do banco que não é renda: resgate, devolução e, no passado, o Pix grande que só passou pela conta. */
export function naoEntra(d: Data, l: Lancamento, x?: Linha & { interno?: boolean }, pagos = new Set(d.lancamentos.map(y => y.reembolsoDe)), antigos = false): Partial<Lancamento> {
  if (l.tipo !== 'entrada' || l.fora !== undefined || l.reembolsoDe || l.compromissoId || l.dividaId || l.proventoDe) return {}
  const n = plano(l.descricao); if (x?.interno) return { fora: true }
  if (/devol|estorn/.test(n)) {
    // o gasto de mesmo valor; sem ele, um maior da mesma loja (devolveu só uma parte)
    const loja = nomesDaLoja(n), perto = d.lancamentos.filter(y => y.tipo === 'gasto' && y.contaId === l.contaId && y.valor >= l.valor && y.data <= l.data && daysBetween(y.data, l.data) <= 30 && !pagos.has(y.id) && !y.fora).sort((a, b) => b.data.localeCompare(a.data)), mesma = perto.filter(y => { const m = nomesDaLoja(plano(y.descricao)); return loja.some(p => m.includes(p)) })
    const g = mesma.find(y => y.valor === l.valor) ?? mesma[0] ?? perto.find(y => y.valor === l.valor); if (!g) return { fora: true }
    pagos.add(g.id); return { reembolsoDe: g.id }
  }
  if (!/\bpix\b/.test(n) || x?.pista === 'salario' || !antigos || l.valor < PIX_GRANDE) return {}
  const vale = d.compromissos.some(c => c.direcao === 'receber' && c.valor === l.valor) || d.lancamentos.some(y => y !== l && y.tipo === 'entrada' && (y.fora === false && plano(y.descricao) === n || !y.fora && y.contaId === l.contaId && y.valor === l.valor && y.data.slice(0, 7) !== l.data.slice(0, 7)))
  return vale ? {} : { fora: true }
}
/** o que identifica a loja no nome do lançamento, sem as palavras do banco */
const nomesDaLoja = (n: string) => n.split(/[^a-z\d]+/).filter(p => p === '99' || p.length > 3 && !/^\d+$/.test(p) && !/^(devol\w*|estorn\w*|enviad\w|recebid\w|compra|debito|credito|cartao|pagamento|pagto|transf\w*|code|ltda|brasil|instituicao|tecnologia|servicos|online)$/.test(p))
/** decide um por um, para duas devoluções não abaterem do mesmo gasto */
export function separarRenda(d: Data, quais: Map<string, Achado>, antigos = false): Data {
  const pagos = new Set(d.lancamentos.map(y => y.reembolsoDe)); let r = d.lancamentos, mudou = false
  r = r.map(l => { const x = quais.get(l.id), p = x ? naoEntra(d, l, x, pagos, antigos) : {}; if (!Object.keys(p).length) return l; mudou = true; return { ...l, ...p } }); return mudou ? { ...d, lancamentos: r } : d
}
export const virarLancamento = (x: Achado, contaId: string, id: string): Lancamento => ({ id, tipo: x.valor < 0 ? 'gasto' : 'entrada', valor: Math.abs(x.valor), data: x.data, descricao: x.descricao, contaId, categoriaId: x.categoriaId, fit: x.fit, ...(x.obs ? { obs: x.obs } : {}), criadoEm: new Date().toISOString() })
/** entrou pelo aviso do Itaú no celular; quando o banco manda o mesmo lançamento, passa a ser o dele */
export const deAviso = (l: { fit?: string }) => !!l.fit?.startsWith('nt:')
/** Põe no app o que foi escolhido: conta cadastrada é dada como paga (fatura vira transferência); o resto entra como lançamento. O que já existia só ganha o código do banco. */
export function porNoApp(d: Data, xs: (Achado & { pagar?: boolean })[], ja: Achado[] = []): Data {
  const marca = new Map(ja.filter(x => x.ja && x.fit && x.ja.fit !== x.fit && (!x.ja.fit || x.fit.startsWith('pg:'))).map(x => [x.ja!.id, x.fit!]))
  let r: Data = marca.size ? { ...d, lancamentos: d.lancamentos.map(l => marca.has(l.id) ? { ...l, fit: marca.get(l.id), ...(l.fora && (!l.fit || deAviso(l)) ? { fora: undefined } : {}) } : l) } : d
  const chegaram = new Map<string, Achado>()
  for (const x of xs) {
    if (x.pagar && x.paga) { const p = quitar(r, x.paga.v, Math.abs(x.valor), x.conta, x.data); if (p !== r) { const novo = p.lancamentos[p.lancamentos.length - 1]; r = { ...p, lancamentos: p.lancamentos.map(l => l === novo ? { ...l, fit: x.fit, ...(x.obs ? { obs: x.obs } : {}) } : l) }; continue } }
    const l = virarLancamento(x, x.conta, uid()), sai = x.valor < 0
    r = { ...r, lancamentos: [...r.lancamentos, x.destino ? { ...l, tipo: 'transferencia', categoriaId: undefined, contaId: sai ? x.conta : x.destino, paraContaId: sai ? x.destino : x.conta } : l] }; if (!x.destino && /^(pg|nt):/.test(x.fit ?? '')) chegaram.set(l.id, x)
  }
  // só no fim: a devolução pode chegar antes do gasto que ela devolve
  return separarRenda(r, chegaram)
}
