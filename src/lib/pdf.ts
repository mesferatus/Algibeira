/* Fatura ou extrato em PDF: tira o texto e acha as linhas "dia, descrição, valor". Tudo no aparelho. */
import type { Linha } from './extrato'
import { lerNumero } from './extrato'
import { plano } from './frase'
import { mais } from './contas'
import { today } from './date'

export class PdfComSenha extends Error { errada: boolean; constructor(errada: boolean) { super('PDF com senha'); this.errada = errada } }
/** o texto do PDF em linhas, na ordem em que se lê */
export async function linhasDoPdf(dados: ArrayBuffer, senha?: string): Promise<string[]> {
  const [pdfjs, { default: Trabalhador }] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker')]), w = new Trabalhador(); pdfjs.GlobalWorkerOptions.workerPort = w
  try {
    const doc = await pdfjs.getDocument({ data: new Uint8Array(dados), password: senha, disableFontFace: true, useWasm: false }).promise.catch(e => { if ((e as Error).name === 'PasswordException') throw new PdfComSenha((e as { code?: number }).code === 2); throw e }), out: string[] = []
    for (let p = 1; p <= Math.min(doc.numPages, 60); p++) {
      const pg = await doc.getPage(p), meio = pg.view[2] / 2, xs = (await pg.getTextContent()).items.flatMap(i => 'str' in i && i.str.trim() ? [{ t: i.str, x: i.transform[4] as number, y: i.transform[5] as number, w: i.width, h: Math.abs(i.transform[3] as number) || 8 }] : [])
      const linhas = (ys: typeof xs) => { const ls: (typeof xs)[] = []; for (const i of [...ys].sort((a, b) => b.y - a.y || a.x - b.x)) { const u = ls.at(-1); if (u && Math.abs(u[0].y - i.y) < i.h * .45) u.push(i); else ls.push([i]) } return ls.map(l => l.sort((a, b) => a.x - b.x).reduce((s, i, k) => s + (k && i.x - (l[k - 1].x + l[k - 1].w) > i.h * .15 ? ' ' : '') + i.t, '').replace(/\s+/g, ' ').trim()) }
      // muitas faturas têm duas colunas: se cada lado tem as suas datas, lê um lado e depois o outro
      const data = (i: (typeof xs)[number]) => /^\d{2}[/ ](\d{2}|[a-z]{3})\b/i.test(i.t.trim()), esq = xs.filter(i => i.x < meio), dir = xs.filter(i => i.x >= meio)
      out.push(...(dir.filter(data).length > 2 && esq.filter(data).length > 2 ? [...linhas(esq), ...linhas(dir)] : linhas(xs)))
    }
    return out
  } finally { w.terminate(); pdfjs.GlobalWorkerOptions.workerPort = null }
}
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
/** linhas de texto → lançamentos. Sem o ano na linha, usa o ano que deixa a data mais perto de hoje sem ficar no futuro. */
export function lerFatura(ls: string[], hoje = today()): Linha[] {
  const out: Linha[] = [], ano = Number(hoje.slice(0, 4))
  for (const l of ls) {
    const m = /^(\d{1,2})(?:\s?[/.-]\s?|\s+(?:de\s+)?)(\d{1,2}|[a-zç]{3,9})\.?(?:(?:\s?[/.-]\s?|\s+(?:de\s+)?)(20\d{2}|\d{2})(?=\s))?\s+(.+)$/i.exec(l); if (!m) continue
    const mm = /^\d/.test(m[2]) ? Number(m[2]) : MES.findIndex(x => plano(m[2]).startsWith(x)) + 1, dd = Number(m[1]); if (mm < 1 || mm > 12 || dd < 1 || dd > 31) continue
    const v = /((?:[-−+]\s?)?(?:R\$\s?)?(?:[-−]\s?)?\d{1,3}(?:\.\d{3})*,\d{2})\s?(-|[CD]\b)?\s*$/i.exec(m[4]); if (!v) continue
    let desc = m[4].slice(0, v.index).trim().replace(/^\d{2}:\d{2}\s+/, '').replace(/^[-•·|]\s*/, ''); const n = lerNumero(v[1]); if (!n || !desc || /^(saldo|total|subtotal|limite|vencimento|valor total|pagamento minimo|encargos? total|juros maximo)\b/.test(plano(desc)) || !/[a-zà-ú]{2}/i.test(desc)) continue
    desc = desc.replace(/\s+(?:US\$|USD)\s?[\d.,]+.*$/, '').slice(0, 90)
    const md = `${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`, data = m[3] ? `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${md}` : `${ano}-${md}` <= mais(hoje, 5) ? `${ano}-${md}` : `${ano - 1}-${md}`
    out.push({ data, valor: v[2] === '-' || /^d$/i.test(v[2] ?? '') ? -Math.abs(n) : n, descricao: desc })
  }
  return out
}
