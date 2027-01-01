/*
 * "Loja XYZ Pagamentos é a Shopee": o nome que o banco manda vira o nome que a pessoa usa, com a categoria certa.
 * Vale para o que já está no app e para o que chegar depois.
 */
import { chaveLugar } from './analise'
import { pelasPalavras, plano } from './frase'
import type { Data, Lancamento } from './types'

export interface Apelido { /** pedaço do nome que o banco manda, sem acento nem número */ de: string; nome?: string; cat?: string }
/** empresas de pagamento que só aparecem no lugar de quem vendeu */
const DE_FABRICA: Apelido[] = [{ de: 'maree', nome: 'Shopee', cat: 'compras' }, { de: 'pjbank', nome: 'Condomínio', cat: 'casa' }]

const limpo = (s: string) => plano(s).replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim()
const serve = (a: Apelido, descricao: string) => !!a.de && (` ${limpo(descricao)} `.includes(` ${a.de} `) || chaveLugar(descricao) === a.de)
const todos = (d: Data) => [...d.settings.apelidos ?? [], ...DE_FABRICA]
const catDe = (d: Data, a: Apelido) => d.categorias.find(c => c.id === a.cat && c.tipo === 'gasto')?.id

/** o nome e a categoria de um gasto que o banco mandou */
export function apelidoDe(d: Data, descricao: string): { nome: string; cat?: string } | undefined {
  const a = todos(d).find(x => serve(x, descricao)); return a && { nome: a.nome ?? descricao, cat: catDe(d, a) }
}
const troca = (d: Data, l: Lancamento, a: Apelido): Lancamento => ({ ...l, descricao: a.nome ?? l.descricao, categoriaId: catDe(d, a) ?? l.categoriaId })
const muda = (l: Lancamento, a: Apelido) => l.tipo === 'gasto' && !l.compromissoId && serve(a, l.descricao)
export const quantosDe = (d: Data, a: Apelido) => d.lancamentos.filter(l => muda(l, a)).length
/** ensina um apelido e troca o que já está no app */
export function apelidar(d: Data, a: Apelido): Data {
  return { ...d, lancamentos: d.lancamentos.map(l => muda(l, a) ? troca(d, l, a) : l), settings: { ...d.settings, apelidos: [...(d.settings.apelidos ?? []).filter(x => x.de !== a.de), { de: a.de, nome: a.nome, cat: a.cat }].slice(-200) } }
}
/** os nomes de fábrica no que já tinha entrado pelo banco (uma vez só; quem chama guarda uma cópia antes) */
export function nomesDeFabrica(d: Data): { d: Data; n: number } {
  let n = 0; const lancamentos = d.lancamentos.map(l => { const a = l.fit && DE_FABRICA.find(x => muda(l, x)); if (!a) return l; n++; return troca(d, l, a) })
  return { d: n ? { ...d, lancamentos } : d, n }
}
/** "Fulano Pagamentos é a Loja Azul, Sol 2 é uma padaria": só entende quando o nome já apareceu nos gastos */
export function lerApelidos(d: Data, texto: string): Apelido[] {
  const out: Apelido[] = []
  for (const p of texto.normalize('NFC').split(/[,;\n]+|\s+e\s+/).map(x => x.trim()).filter(Boolean)) {
    const m = /^(?:(?:o|a|os|as|esse|essa|este|esta|aquele|aquela)\s+)?(.{3,60}?)\s+(?:é|eh|significa|quer dizer)\s+(.{2,40}?)[.!]*$/i.exec(p); if (!m) return []
    const de = limpo(m[1]), art = /^(uma?|[ao]|d[aeo]|n[ao])\s+/i.exec(m[2]), y = m[2].slice(art?.[0].length ?? 0).trim()
    if (de.length < 3 || !y || !quantosDe(d, { de })) return []
    // "é uma padaria" diz o tipo; "é a Loja Azul" diz o nome
    const nome = /^uma?$/i.test(art?.[1] ?? '') ? undefined : y[0].toUpperCase() + y.slice(1), cat = pelasPalavras(d, y, 'gasto')
    if (!nome && !cat) return []
    out.push({ de, nome, cat })
  }
  return out
}
