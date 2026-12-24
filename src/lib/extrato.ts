/* Importar extrato ou fatura (OFX e CSV). Lê tudo no aparelho; nada é enviado. */
import type { Data, Lancamento } from './types'
import { adivinharCategoria, plano } from './frase'
import { daysBetween } from './date'

export interface Linha { data: string; valor: number; descricao: string; /** código do banco, único por lançamento */ fit?: string }
export type Achado = Linha & { categoriaId?: string; /** já existe no app */ ja?: Lancamento; /** pagamento de fatura ou transferência entre contas suas */ interno?: boolean }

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
export function preparar(d: Data, linhas: Linha[], contaId: string): Achado[] {
  const cartao = d.contas.find(c => c.id === contaId)?.tipo === 'cartao', pos = linhas.filter(l => l.valor > 0).length, vira = cartao && pos > linhas.length / 2
  const usados = new Set<string>(), meus = d.lancamentos.filter(l => l.contaId === contaId || l.paraContaId === contaId)
  return linhas.map(x => ({ ...x, valor: vira ? -x.valor : x.valor })).sort((a, b) => b.data.localeCompare(a.data)).map(x => {
    const sai = x.valor < 0, v = Math.abs(x.valor), serve = (l: Lancamento) => !usados.has(l.id) && l.valor === v && (l.contaId === contaId && l.tipo !== 'entrada') === sai
    const ja = meus.find(l => x.fit && l.fit === x.fit && !usados.has(l.id)) ?? meus.filter(l => !l.fit && serve(l) && Math.abs(daysBetween(l.data, x.data)) <= 3).sort((a, b) => Math.abs(daysBetween(a.data, x.data)) - Math.abs(daysBetween(b.data, x.data)))[0]
    if (ja) usados.add(ja.id)
    const interno = /pagamento (de |da )?fatura|pagamento recebido|pagto.*cartao|aplicacao|resgate/.test(plano(x.descricao)) || undefined
    return { ...x, ja, interno, categoriaId: interno ? undefined : adivinharCategoria(d, x.descricao, sai ? 'gasto' : 'entrada', x.descricao) }
  })
}
export const virarLancamento = (x: Achado, contaId: string, id: string): Lancamento => ({ id, tipo: x.valor < 0 ? 'gasto' : 'entrada', valor: Math.abs(x.valor), data: x.data, descricao: x.descricao, contaId, categoriaId: x.categoriaId, fit: x.fit, criadoEm: new Date().toISOString() })
