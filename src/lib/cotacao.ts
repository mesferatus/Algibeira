/* Cotação automática de ações, FIIs e cripto. Só os códigos dos papéis saem do aparelho: quantidade e valores ficam aqui. */
import type { Data, Investimento, TipoInvest } from './types'
import { mesDe, pontoEm } from './contas'
import { today } from './date'

export const TEM_COTACAO: TipoInvest[] = ['acoes', 'fii', 'cripto']
/** siglas mais comuns e o nome delas no CoinGecko */
const MOEDAS: Record<string, string> = { BTC: 'bitcoin', ETH: 'ethereum', SOL: 'solana', USDT: 'tether', USDC: 'usd-coin', BNB: 'binancecoin', XRP: 'ripple', ADA: 'cardano', DOGE: 'dogecoin', LTC: 'litecoin', DOT: 'polkadot', AVAX: 'avalanche-2', LINK: 'chainlink', TRX: 'tron', BCH: 'bitcoin-cash', POL: 'polygon-ecosystem-token', SHIB: 'shiba-inu', XLM: 'stellar', UNI: 'uniswap', AAVE: 'aave', PAXG: 'pax-gold', XMR: 'monero' }
/** estes o brapi responde sem chave */
const SEM_CHAVE = ['PETR4', 'MGLU3', 'VALE3', 'ITUB4']

export const limparPapel = (s: string) => s.trim().toUpperCase().replace(/\s+/g, '')
/** ação e FII: quatro letras ou números e o final da B3 (PETR4, HGLG11, B3SA3); cripto: sigla conhecida */
export const papelCerto = (tipo: TipoInvest, papel: string) => tipo === 'cripto' ? Object.hasOwn(MOEDAS, papel) : /^[A-Z][A-Z0-9]{3}\d{1,2}$/.test(papel)
/** aceita vírgula e até oito casas, por causa das frações de cripto */
export const lerQtd = (s: string) => { const t = s.trim(), n = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); return t && Number.isFinite(n) && n > 0 && n < 1e12 ? Math.round(n * 1e8) / 1e8 : undefined }
export const mostraQtd = (n?: number) => n === undefined ? '' : n.toLocaleString('pt-BR', { maximumFractionDigits: 8, useGrouping: false })

export const acompanhados = (d: Data) => d.investimentos.filter(i => i.papel && i.qtd && TEM_COTACAO.includes(i.tipo) && papelCerto(i.tipo, i.papel) && !i.exemplo)
/** muda quando entra papel novo ou muda a quantidade */
export const marcaPapeis = (d: Data) => acompanhados(d).map(i => `${i.papel}:${i.qtd}`).join()
export const pedeChave = (i: Investimento) => i.tipo !== 'cripto' && !SEM_CHAVE.includes(i.papel ?? '')

/** põe o preço de hoje (em reais) no investimento; do mês fica um ponto automático só, para o histórico não inchar */
export function comCota(i: Investimento, preco: number, hoje = today()): Investimento {
  const p = pontoEm(i, hoje), atual = Math.round(preco * (i.qtd ?? 0) * 100)
  if (!i.qtd || !(preco > 0) || !Number.isSafeInteger(atual) || p.data === hoje && p.atual === atual && i.hist.some(h => h.data === hoje)) return i
  const meu = i.hist.find(h => h.data === hoje && !h.auto), ponto = meu ? { ...meu, atual } : { data: hoje, aplicado: p.aplicado, atual, auto: true }
  return { ...i, hist: [...i.hist.filter(h => h.data !== hoje && !(h.auto && mesDe(h.data) === mesDe(hoje))), ponto].sort((a, b) => a.data.localeCompare(b.data)) }
}
const nome = (i: Investimento) => `${i.tipo === 'cripto' ? 'c' : 'b'}:${i.papel}`
export type Precos = Record<string, number>
export function porPrecos(d: Data, precos: Precos, hoje = today()): Data {
  const ids = new Set(acompanhados(d).map(i => i.id)), xs = d.investimentos.map(i => ids.has(i.id) && precos[nome(i)] ? comCota(i, precos[nome(i)], hoje) : i)
  return xs.some((x, k) => x !== d.investimentos[k]) ? { ...d, investimentos: xs } : d
}

// ---------------- guardado só neste aparelho: a chave do brapi e a hora da última busca ----------------
const le = (k: string) => { try { return localStorage.getItem(k) ?? '' } catch { return '' } }
const poe = (k: string, v: string) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k) } catch { /* sem acesso */ } }
export const chaveBrapi = () => le('algibeira:brapi')
export const guardarChave = (v: string) => poe('algibeira:brapi', v.trim())
/** papel novo ou quantidade nova: não espera a próxima hora marcada */
export const buscarLogo = () => poe('algibeira:cotacao', '')
export const ultimaBusca = () => Number(le('algibeira:cotacao')) || 0
/** o plano grátis dá mil consultas por mês, uma por papel: quem tem muitos papéis busca menos vezes ao dia */
export const intervalo = (papeis: number) => Math.max(4, Math.ceil(papeis * 24 * 31 / 900)) * 3_600_000
export const naHora = (d: Data, agora = Date.now()) => { const n = acompanhados(d).length; return n > 0 && Math.abs(agora - ultimaBusca()) > intervalo(n) }

const pegar = async (url: string, chave = '') => {
  const r = await fetch(url, { referrerPolicy: 'no-referrer', credentials: 'omit', cache: 'no-store', headers: chave ? { Authorization: `Bearer ${chave}` } : undefined, signal: AbortSignal.timeout(15_000) })
  if (!r.ok) throw new Error(String(r.status)); return await r.json() as unknown
}
const preco = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined
/** resposta do brapi: aceita o formato atual (com "data") e o antigo */
export function precoBrapi(j: unknown, papel: string) {
  const xs = (j as { results?: { symbol?: string; requestedSymbol?: string; regularMarketPrice?: number; data?: { symbol?: string; regularMarketPrice?: number } | null }[] } | null)?.results
  const x = Array.isArray(xs) ? xs.find(r => [r?.symbol, r?.requestedSymbol, r?.data?.symbol].includes(papel)) : undefined; return preco(x?.data?.regularMarketPrice ?? x?.regularMarketPrice)
}
export type Falta = { papel: string; motivo: 'chave' | 'recusada' | 'limite' | 'achou' | 'rede' }
export async function buscarPrecos(d: Data, chave = chaveBrapi()): Promise<{ precos: Precos; faltas: Falta[] }> {
  const xs = [...new Map(acompanhados(d).map(i => [nome(i), i])).values()], precos: Precos = {}, faltas: Falta[] = []
  const porque = (e: unknown): Falta['motivo'] => { const m = e instanceof Error ? e.message : ''; return m === '401' || m === '403' ? 'recusada' : m === '402' || m === '429' ? 'limite' : m === '404' || m === '400' ? 'achou' : 'rede' }
  const cr = xs.filter(i => i.tipo === 'cripto')
  if (cr.length) try {
    const j = await pegar(`https://api.coingecko.com/api/v3/simple/price?ids=${cr.map(i => MOEDAS[i.papel!]).join(',')}&vs_currencies=brl`) as Record<string, { brl?: number }>
    for (const i of cr) { const v = preco(j?.[MOEDAS[i.papel!]]?.brl); if (v) precos[nome(i)] = v; else faltas.push({ papel: i.papel!, motivo: 'achou' }) }
  } catch (e) { faltas.push(...cr.map(i => ({ papel: i.papel!, motivo: porque(e) }))) }
  // um papel por vez, que é o que o plano grátis aceita
  for (const i of xs.filter(x => x.tipo !== 'cripto')) {
    if (!chave && pedeChave(i)) { faltas.push({ papel: i.papel!, motivo: 'chave' }); continue }
    try { const v = precoBrapi(await pegar(`https://brapi.dev/api/v2/stocks/quote?symbols=${i.papel}`, chave), i.papel!); if (v) precos[nome(i)] = v; else faltas.push({ papel: i.papel!, motivo: 'achou' }) } catch (e) { faltas.push({ papel: i.papel!, motivo: porque(e) }) }
  }
  if (Object.keys(precos).length || faltas.some(f => f.motivo !== 'rede' && f.motivo !== 'chave')) poe('algibeira:cotacao', String(Date.now()))
  return { precos, faltas }
}
const PORQUE: Record<Falta['motivo'], string> = { chave: 'precisa da chave grátis do brapi', recusada: 'o brapi não aceitou a chave para este papel', limite: 'acabaram as consultas grátis por agora', achou: 'não achei este código', rede: 'sem resposta da internet' }
export const explicar = (fs: Falta[]) => [...new Set(fs.map(f => f.motivo))].map(m => `${fs.filter(f => f.motivo === m).map(f => f.papel).join(', ')}: ${PORQUE[m]}.`).join(' ')
