/* O que está escrito dentro de um boleto, de uma nota fiscal e de um código de produto. Tudo por conta, sem consultar ninguém. */
import { mais } from './contas'
import { daysBetween, today } from './date'

const dv10 = (s: string) => { let t = 0; [...s].reverse().forEach((c, i) => { const n = Number(c) * (i % 2 ? 1 : 2); t += n > 9 ? n - 9 : n }); return (10 - t % 10) % 10 }
const soma11 = (s: string) => [...s].reverse().reduce((t, c, i) => t + Number(c) * (2 + i % 8), 0) % 11
const dv11Banco = (s: string) => { const r = 11 - soma11(s); return r === 0 || r > 9 ? 1 : r }, dv11Conta = (s: string) => { const r = soma11(s); return r < 2 ? 0 : 11 - r }
export interface Boleto { tipo: 'banco' | 'consumo'; barras: string; linha: string; valor?: number; vence?: string }
/** 44 números do código de barras ou 47/48 da linha digitável; null quando algum dígito verificador não bate */
export function lerBoleto(txt: string, hoje = today()): Boleto | null {
  let b = txt.replace(/\D/g, '')
  if (b.length === 47) { if (dv10(b.slice(0, 9)) !== +b[9] || dv10(b.slice(10, 20)) !== +b[20] || dv10(b.slice(21, 31)) !== +b[31]) return null; b = b.slice(0, 4) + b.slice(32) + b.slice(4, 9) + b.slice(10, 20) + b.slice(21, 31) }
  else if (b.length === 48 && b[0] === '8') b = [0, 12, 24, 36].map(i => b.slice(i, i + 11)).join('')
  if (b.length !== 44) return null
  if (b[0] === '8') {
    const dv = b[2] === '6' || b[2] === '7' ? dv10 : b[2] === '8' || b[2] === '9' ? dv11Conta : null; if (!dv || dv(b.slice(0, 3) + b.slice(4)) !== +b[3]) return null
    return { tipo: 'consumo', barras: b, linha: [0, 11, 22, 33].map(i => { const p = b.slice(i, i + 11); return p + dv(p) }).join(''), valor: b[2] === '6' || b[2] === '8' ? Number(b.slice(4, 15)) || undefined : undefined }
  }
  if (b[3] !== '9' || dv11Banco(b.slice(0, 4) + b.slice(5)) !== +b[4]) return null
  const livre = b.slice(19), c1 = b.slice(0, 4) + livre.slice(0, 5), c2 = livre.slice(5, 15), c3 = livre.slice(15), fator = Number(b.slice(5, 9))
  // a contagem de dias acabou em 9999 (21/02/2025) e recomeçou em 1000: vale a data mais perto de hoje
  const datas = fator >= 1000 ? [mais('1997-10-07', fator), mais('1997-10-07', fator + 9000)] : [], vence = datas.sort((x, y) => Math.abs(daysBetween(hoje, x)) - Math.abs(daysBetween(hoje, y)))[0]
  return { tipo: 'banco', barras: b, linha: c1 + dv10(c1) + c2 + dv10(c2) + c3 + dv10(c3) + b[4] + b.slice(5, 19), valor: Number(b.slice(9, 19)) || undefined, vence }
}

export interface Nota { chave: string; link: string; /** AAAA-MM */ mes: string; data?: string; valor?: number; cnpj: string }
/** QR da nota de consumidor: a chave sempre vem; valor e dia só em alguns estados ou quando a loja estava sem internet */
export function lerNota(txt: string): Nota | null {
  const link = /https?:\/\/\S+/i.exec(txt)?.[0] ?? '', chave = /(?:chNFe=|[?&]p=|^)(\d{44})(?!\d)/i.exec(txt.trim())?.[1]; if (!chave || dv11Conta(chave.slice(0, 43)) !== +chave[43] || !/^(55|65)$/.test(chave.slice(20, 22))) return null
  const mes = `20${chave.slice(2, 4)}-${chave.slice(4, 6)}`; if (!/-(0[1-9]|1[0-2])$/.test(mes)) return null
  const p = /[?&]p=([^&\s]+)/i.exec(txt)?.[1].replace(/%7C/gi, '|').split('|') ?? [], v = /vNF=([\d.]+)/i.exec(txt)?.[1] ?? (p[1] === '2' && /^\d{1,2}$/.test(p[3] ?? '') && /^\d+\.\d{2}$/.test(p[4] ?? '') ? p[4] : undefined)
  let data: string | undefined; const hex = /dhEmi=([0-9a-f]{20,})/i.exec(txt)?.[1]
  if (hex) data = /^\d{4}-\d{2}-\d{2}/.exec(hex.match(/../g)!.map(x => String.fromCharCode(parseInt(x, 16))).join(''))?.[0]; else if (v && p[1] === '2') data = `${mes}-${p[3].padStart(2, '0')}`
  return { chave, link, mes, data, valor: v ? Math.round(Number(v) * 100) || undefined : undefined, cnpj: chave.slice(6, 20) }
}
/** EAN-8, UPC-A ou EAN-13 com o último número certo */
export const ehProduto = (t: string) => /^(\d{8}|\d{12,13})$/.test(t) && (10 - [...t.slice(0, -1)].reverse().reduce((s, c, i) => s + Number(c) * (i % 2 ? 1 : 3), 0) % 10) % 10 === Number(t.at(-1))
/** nome do produto no Open Food Facts (base aberta). Só sai daqui o número do código, e só quando a pessoa toca em procurar. */
export async function nomeDoProduto(ean: string): Promise<string | null> {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${ean}.json?fields=product_name,product_name_pt,brands`, { referrerPolicy: 'no-referrer', credentials: 'omit', signal: AbortSignal.timeout(12_000) }); if (r.status === 404) return null; if (!r.ok) throw new Error(`HTTP ${r.status}`)
  const p = ((await r.json()) as { product?: Record<string, string | undefined> }).product, nome = (p?.product_name_pt || p?.product_name || '').trim(); return nome ? [nome, p?.brands?.split(',')[0]?.trim()].filter(Boolean).join(' ').slice(0, 60) : null
}
/** total, dia e loja no texto de um cupom fotografado */
export function lerCupom(txt: string, hoje = today()): { valor: number; data: string; descricao: string } | null {
  const ls = txt.split(/\r?\n/).map(l => l.trim()).filter(Boolean), nums = (l: string) => [...l.matchAll(/(\d{1,3}(?:[. ]\d{3})*|\d+)\s?[,.]\s?(\d{2})(?!\d)/g)].map(m => Number(m[1].replace(/\D/g, '')) * 100 + Number(m[2]))
  let valor = 0; const pesa = [/total a pagar|valor a pagar|valor pago/i, /\btotal\b(?!.*(iten|tribut|imposto|desconto))/i, /valor|dinheiro|debito|cr[eé]dito|pix/i]
  for (const re of pesa) { for (let i = 0; i < ls.length && !valor; i++) if (re.test(ls[i]) && !/sub\s?total|qtd|troco/i.test(ls[i])) valor = nums(ls[i]).at(-1) ?? nums(ls[i + 1] ?? '')[0] ?? 0; if (valor) break }
  if (!valor) valor = Math.max(0, ...ls.flatMap(nums)); if (!valor || valor > 10_000_000) return null
  const d = /\b(\d{2})[/.-](\d{2})[/.-](\d{4}|\d{2})\b/.exec(txt), data = d ? `${d[3].length === 2 ? `20${d[3]}` : d[3]}-${d[2]}-${d[1]}` : '', loja = ls.slice(0, 6).find(l => /[A-Za-zÀ-ú]{4}/.test(l) && !/cnpj|cupom|documento|fiscal|endere|rua |av\.? |^r\. |extrato|danfe|nfc/i.test(l)) ?? ''
  return { valor, data: /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(data) && data <= hoje && data > mais(hoje, -400) ? data : hoje, descricao: loja.toLowerCase().replace(/(^|\s)\p{L}/gu, x => x.toUpperCase()).replace(/\s+(Ltda|S\/?a|Me|Epp|Eireli)\.?$/i, '').slice(0, 40) }
}
