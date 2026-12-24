/* Texto que chega de outro app: comprovante de Pix, compra no cartão ou link de loja. */
import type { Lancamento } from './types'
import { limpar, plano } from './frase'
import { today } from './date'

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
/** valor, data e nome de um comprovante; null quando não há valor em reais */
export function lerComprovante(txt: string, hoje = today()): Pick<Lancamento, 'tipo' | 'valor' | 'data' | 'descricao'> | null {
  const s = txt.normalize('NFC').replace(/\u00a0/g, ' '), n = plano(s)
  const vs = [...s.matchAll(/R\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{2}))?/g)], perto = vs.find(m => /valor|total|pago|transferi/.test(n.slice(Math.max(0, m.index - 40), m.index))) ?? vs[0]
  if (!perto) return null
  const valor = Number(perto[1].replace(/\./g, '')) * 100 + Number(perto[2] ?? 0); if (!valor) return null
  const a = /\b(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})\b/.exec(n), b = /\b(\d{1,2})\s*(?:de\s+)?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*\.?\s*(?:de\s+)?(\d{4})\b/.exec(n)
  const p = (x: string | number) => String(x).padStart(2, '0'), data = a ? `${a[3].length === 2 ? `20${a[3]}` : a[3]}-${p(a[2])}-${p(a[1])}` : b ? `${b[3]}-${p(MESES.indexOf(b[2]) + 1)}-${p(b[1])}` : hoje
  const entrou = /\b(voce recebeu|recebeu um pix|pix recebido|transferencia recebida|recebida de|deposito)\b/.test(n)
  const linhas = s.split(/\r?\n/).map(x => x.trim()).filter(Boolean), chave = entrou ? /^(de|pagador|origem|quem pagou|remetente|nome)\b\s*:?\s*/ : /^(para|destino|recebedor|favorecido|quem recebeu|estabelecimento|beneficiario|nome)\b\s*:?\s*/
  let nome = ''
  for (let i = 0; i < linhas.length && !nome; i++) { const m = chave.exec(plano(linhas[i])); if (!m) continue; nome = linhas[i].slice(m[0].length) || (linhas[i + 1] ?? '').replace(/^nome\s*:?\s*/i, '') }
  if (!nome) nome = (entrou ? /\bde ([A-ZÀ-Ú][\wÀ-ú]+(?: [A-ZÀ-Úa-z][\wÀ-ú]+){0,3})/ : /\b(?:para|em|no|na) ([A-ZÀ-Ú][\wÀ-ú]+(?: [A-ZÀ-Úa-z][\wÀ-ú]+){0,3})/).exec(s)?.[1] ?? ''
  const ok = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(data) && data <= hoje
  return { tipo: entrou ? 'entrada' : 'gasto', valor, data: ok ? data : hoje, descricao: limpar(nome.replace(/[\d.\-/*]{6,}/g, '')).slice(0, 60) }
}
/** link de loja compartilhado → nome e endereço para a lista de desejos */
export function lerLink(txt: string, titulo = ''): { nome: string; link: string; preco?: number } | null {
  const link = /https?:\/\/[^\s<>"']+/i.exec(txt)?.[0]; if (!link) return null
  const resto = limpar((titulo || txt.replace(link, ' ')).replace(/\s*[|–-]\s*(amazon|shopee|mercado livre|magalu|shein|americanas|casas bahia)[\s\S]*$/i, '').split('\n')[0]), v = /R\$\s*([\d.]+)(?:,(\d{2}))?/.exec(txt)
  let nome = resto.slice(0, 80)
  if (nome.length < 3) try { nome = limpar(decodeURIComponent(new URL(link).pathname.split('/').filter(p => /[a-z]{4}/i.test(p) && p.includes('-'))[0] ?? new URL(link).hostname.replace(/^www\./, '')).replace(/[-_]+/g, ' ')).slice(0, 80) } catch { nome = 'Desejo' }
  return { nome, link, preco: v ? Number(v[1].replace(/\./g, '')) * 100 + Number(v[2] ?? 0) : undefined }
}
