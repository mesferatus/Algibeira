/* Listas de compras: seção do mercado pelo nome, último preço e sugestões do que costuma acabar. */
import type { Compra, Data, ItemCompra, Lancamento } from './types'
import { daysBetween, today } from './date'

export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
export const SECOES: { nome: string; icone: string; palavras: string[] }[] = [
  { nome: 'Hortifruti', icone: '🥬', palavras: ['banana', 'maca', 'alface', 'tomate', 'cebola', 'alho', 'batata', 'cenoura', 'limao', 'laranja', 'fruta', 'verdura', 'legume', 'mamao', 'uva', 'morango', 'abacate', 'brocolis', 'couve', 'pepino', 'manga', 'ovo'] },
  { nome: 'Açougue', icone: '🥩', palavras: ['carne', 'frango', 'peixe', 'linguica', 'bife', 'patinho', 'costela', 'porco', 'file', 'moida', 'salsicha'] },
  { nome: 'Padaria', icone: '🥖', palavras: ['pao', 'bolo', 'torrada', 'bisnaga', 'croissant'] },
  { nome: 'Frios e laticínios', icone: '🧀', palavras: ['leite', 'queijo', 'presunto', 'iogurte', 'manteiga', 'requeijao', 'margarina', 'mussarela', 'creme de leite'] },
  { nome: 'Mercearia', icone: '🥫', palavras: ['arroz', 'feijao', 'macarrao', 'cafe', 'acucar', 'sal', 'oleo', 'azeite', 'farinha', 'molho', 'biscoito', 'bolacha', 'cereal', 'aveia', 'tempero', 'milho', 'atum', 'chocolate'] },
  { nome: 'Bebidas', icone: '🧃', palavras: ['agua', 'suco', 'refrigerante', 'cerveja', 'vinho', 'cha', 'coca'] },
  { nome: 'Limpeza', icone: '🧽', palavras: ['detergente', 'sabao', 'amaciante', 'desinfetante', 'esponja', 'agua sanitaria', 'alcool', 'saco de lixo', 'multiuso', 'papel toalha'] },
  { nome: 'Higiene', icone: '🧴', palavras: ['shampoo', 'condicionador', 'sabonete', 'pasta de dente', 'papel higienico', 'desodorante', 'absorvente', 'escova', 'fio dental', 'hidratante'] },
  { nome: 'Pets', icone: '🐾', palavras: ['racao', 'areia', 'petisco', 'sache'] },
  { nome: 'Outros', icone: '🧺', palavras: [] },
]
/** "2 kg de batata" → seção Hortifruti; a expressão mais longa ganha ("água sanitária" é Limpeza) */
export function secaoDe(nome: string) {
  const n = ` ${norm(nome)} `
  let melhor = { s: 'Outros', t: 0 }
  for (const s of SECOES) for (const p of s.palavras) if (p.length > melhor.t && new RegExp(`\\b${p}(s|es)?\\b`).test(n)) melhor = { s: s.nome, t: p.length }
  return melhor.s
}
/** os corredores na ordem da pessoa, mais os que faltarem */
export function secoesDe(minhas?: { nome: string; icone: string }[]) { const xs = minhas ?? []; return [...xs, ...SECOES.filter(s => !xs.some(x => x.nome === s.nome))] }
/** a pessoa já pôs este produto numa seção? vale essa; senão, a do nome */
export const secaoPara = (compras: Compra[], nome: string) => compras.filter(c => c.secao && norm(c.nome) === norm(nome)).at(-1)?.secao ?? secaoDe(nome)
/** lista colada do WhatsApp ou do bloco de notas: um item por linha, vírgula ou ponto e vírgula */
export function separarLista(txt: string): string[] {
  const linhas = txt.split(/\r?\n|;/).flatMap(l => /,(?!\d)/.test(l) ? l.split(/,(?!\d)/) : [l])
  return linhas.map(l => l.replace(/^\s*\[?\d{1,2}:\d{2}.*?\]?\s*[^:]{1,30}:\s/, '').replace(/^\s*[-*]?\s*\[[ xX]?\]/, '').replace(/^[^\p{L}\d]+/u, '').replace(/^\d+[.)]\s+/, '').trim()).filter(l => l.length > 1 && !/:$/.test(l)).slice(0, 100)
}
/** preços pagos por um produto, do mais novo ao mais antigo, e onde sai mais barato */
export function precosDe(compras: Compra[], nome: string) {
  const xs = compras.filter(c => c.preco && norm(c.nome) === norm(nome)).sort((a, b) => b.data.localeCompare(a.data)), lojas = new Map<string, Compra>()
  for (const x of xs) if (x.loja && !lojas.has(norm(x.loja))) lojas.set(norm(x.loja), x)
  return { xs, lojas: [...lojas.values()].sort((a, b) => a.preco! - b.preco!) }
}
/** nomes já comprados ou na lista, os mais frequentes primeiro */
export function conhecidos(compras: Compra[]) { const m = new Map<string, { n: number; nome: string }>(); for (const c of compras) { const k = norm(c.nome), x = m.get(k); m.set(k, { n: (x?.n ?? 0) + 1, nome: c.nome }) } return [...m.values()].sort((a, b) => b.n - a.n).map(x => x.nome) }
/** "2 kg batata", "3 un sabonete", "café" → quantidade, unidade e nome */
export function lerItem(txt: string): { nome: string; qtd?: number; un?: string } {
  const m = txt.trim().match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml|un|cx|pct|dz)?\b\.?\s*(?:de\s+)?(.+)$/i)
  if (!m) return { nome: txt.trim() }
  return { qtd: Number(m[1].replace(',', '.')), un: m[2]?.toLowerCase() ?? 'un', nome: m[3].trim() }
}
export const ultimaCompra = (compras: Compra[], nome: string) => compras.filter(c => norm(c.nome) === norm(nome) && c.preco).sort((a, b) => b.data.localeCompare(a.data))[0]
/** itens comprados 2+ vezes cujo intervalo médio já passou (e que não estão na lista) */
export function sugestoes(compras: Compra[], itens: ItemCompra[], hoje = today()) {
  const naLista = new Set(itens.map(i => norm(i.nome))), g = new Map<string, Compra[]>()
  // desejo comprado duas vezes não é coisa que acaba; compras antigas sem seção também vieram das outras listas
  for (const c of compras) if (c.lista ? c.lista !== 'desejos' : c.secao) { const k = norm(c.nome); g.set(k, [...(g.get(k) ?? []), c]) }
  return [...g].flatMap(([k, xs]) => {
    const dias = [...new Set(xs.map(x => x.data))].sort()
    if (dias.length < 2 || naLista.has(k)) return []
    const cada = Math.max(1, Math.round(daysBetween(dias[0], dias.at(-1)!) / (dias.length - 1))), faz = daysBetween(dias.at(-1)!, hoje)
    return faz >= cada * .85 ? [{ nome: xs.at(-1)!.nome, cada, faz }] : []
  }).sort((a, b) => b.faz / b.cada - a.faz / a.cada).slice(0, 6)
}
export const totalLista = (itens: ItemCompra[]) => Math.round(itens.reduce((s, i) => s + (i.preco ?? 0) * (i.un === 'g' || i.un === 'ml' ? 1 : i.qtd ?? 1), 0))
/** o gasto que nasce ao marcar um item urgente ou um desejo como comprado */
export const compraDe = (d: Data, i: ItemCompra): Partial<Lancamento> => ({ tipo: 'gasto', valor: i.preco ? Math.round(i.preco * (i.qtd ?? 1)) : undefined, descricao: i.nome, categoriaId: d.categorias.some(c => c.id === 'compras') ? 'compras' : undefined })
/** regra dos 30 dias: quantos dias faltam para o desejo "esfriar" */
export const esfriando = (i: ItemCompra, hoje = today()) => Math.max(0, 30 - daysBetween(i.criadoEm.slice(0, 10), hoje))
