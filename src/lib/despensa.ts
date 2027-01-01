/* Mercado além da lista: despensa, modelos, cardápio, onde sai mais barato, qual embalagem compensa e a inflação de casa. */
import type { Compra, Data, Ficha, ItemCompra } from './types'
import { fichasDe } from './fichas'
import { mais } from './contas'
import { lerItem, norm, secaoPara, totalLista, ultimaCompra } from './mercado'
import { daysBetween, today } from './date'
import { uid } from './padrao'

/** despensa: 'fim' = acabou ou chegou no mínimo; 'vence' = validade em até 7 dias (ou passada) */
export function estadoDe(f: Ficha, hoje = today()): 'fim' | 'vence' | 'ok' { return (f.qtd ?? 0) <= (f.min ?? 0) ? 'fim' : f.ate && daysBetween(hoje, f.ate) <= 7 ? 'vence' : 'ok' }
const ORD = { fim: 0, vence: 1, ok: 2 }
export const despensa = (d: Data, hoje = today()) => fichasDe(d, 'despensa').sort((a, b) => ORD[estadoDe(a, hoje)] - ORD[estadoDe(b, hoje)] || (a.ate ?? '9').localeCompare(b.ate ?? '9') || a.nome.localeCompare(b.nome))
/** o que foi comprado entra na despensa, somando ao que já tem do mesmo produto e unidade */
export function guardar(d: Data, itens: ItemCompra[]): Data {
  const fs = [...d.fichas]
  for (const i of itens) { const q = i.qtd ?? 1, un = i.un ?? 'un', k = fs.findIndex(f => f.tipo === 'despensa' && norm(f.nome) === norm(i.nome) && (f.un ?? 'un') === un); if (k >= 0) fs[k] = { ...fs[k], qtd: Math.round(((fs[k].qtd ?? 0) + q) * 1000) / 1000 }; else fs.push({ id: uid(), tipo: 'despensa', nome: i.nome, qtd: q, un, secao: i.secao }) }
  return { ...d, fichas: fs }
}
/** põe na lista do mercado o que ainda não está nela; "arroz" e "2 kg arroz" são o mesmo item */
export function porNaLista(d: Data, linhas: string[]): { d: Data; n: number } {
  const tem = new Set(d.itens.filter(i => i.lista === 'mercado').map(i => norm(i.nome))), novos: ItemCompra[] = [], agora = new Date().toISOString()
  for (const x of linhas.map(lerItem)) if (x.nome && !tem.has(norm(x.nome))) { tem.add(norm(x.nome)); novos.push({ ...x, id: uid(), lista: 'mercado', criadoEm: agora, secao: secaoPara(d.compras, x.nome), preco: ultimaCompra(d.compras, x.nome)?.preco }) }
  return { d: { ...d, itens: [...d.itens, ...novos] }, n: novos.length }
}
/** o remédio que está acabando vai para Urgentes com o prazo do último dia */
export const porNaListaUrgente = (d: Data, nome: string, prazo?: string): Data => ({ ...d, itens: [...d.itens, { id: uid(), lista: 'urgentes', nome, prazo, criadoEm: new Date().toISOString() }] })
export const MODELOS: { nome: string; icone: string; itens: string[] }[] = [
  { nome: 'Compra do mês', icone: '🛒', itens: ['5 kg arroz', '2 kg feijão', 'óleo', 'açúcar', 'café', 'macarrão', 'farinha', 'sal', 'molho de tomate', 'leite', 'ovos', 'papel higiênico', 'detergente', 'sabão em pó'] },
  { nome: 'Churrasco', icone: '🔥', itens: ['carne', 'linguiça', 'frango', 'pão de alho', 'carvão', 'sal grosso', 'tomate', 'cebola', 'refrigerante', 'gelo', 'guardanapo'] },
  { nome: 'Limpeza', icone: '🧽', itens: ['detergente', 'desinfetante', 'água sanitária', 'sabão em pó', 'amaciante', 'esponja', 'saco de lixo', 'multiuso', 'papel toalha'] },
  { nome: 'Café da manhã', icone: '☕', itens: ['pão', 'manteiga', 'queijo', 'leite', 'café', 'banana', 'iogurte'] },
]
/** quanto a lista de agora custaria em cada mercado, com o último preço pago em cada um (só do último ano) */
export function compararMercados(d: Data, hoje = today()) {
  const itens = d.itens.filter(i => i.lista === 'mercado' && !i.feito), lojas = new Map<string, { nome: string; precos: Map<string, Compra> }>()
  for (const c of [...d.compras].sort((a, b) => a.data.localeCompare(b.data))) if (c.loja && c.preco && c.data > mais(hoje, -365)) { const k = norm(c.loja), l = lojas.get(k) ?? { nome: c.loja, precos: new Map<string, Compra>() }; l.precos.set(norm(c.nome), c); lojas.set(k, l) }
  // só compara o que tem preço em todos os mercados comparados: soma de itens diferentes enganaria
  const xs = [...lojas.values()].map(l => ({ l, tem: new Set(itens.map(i => norm(i.nome)).filter(n => l.precos.has(n))) })).filter(x => x.tem.size).sort((a, b) => b.tem.size - a.tem.size).slice(0, 4)
  let comuns: ItemCompra[] = [], usados = xs
  while (usados.length > 1) { const u = usados; comuns = itens.filter(i => u.every(x => x.tem.has(norm(i.nome)))); if (comuns.length) break; usados = usados.slice(0, -1) }
  if (usados.length < 2) return { n: itens.length, comuns: [], lojas: [] }
  return { n: itens.length, comuns, lojas: usados.map(x => ({ nome: x.l.nome, total: totalLista(comuns.map(i => ({ ...i, preco: x.l.precos.get(norm(i.nome))!.preco }))) })).sort((a, b) => a.total - b.total) }
}
/** preço por kg, litro ou unidade de uma embalagem */
export function precoPor(valor: number, qtd: number, un: string) { if (!valor || !qtd) return undefined; const g = un === 'g' || un === 'ml'; return { valor: valor / (g ? qtd / 1000 : qtd), por: un === 'g' || un === 'kg' ? 'kg' : un === 'ml' || un === 'l' ? 'litro' : 'unidade' } }
/** quanto subiu cada produto comprado em datas com 30 dias ou mais entre elas, no último ano */
export function inflacao(d: Data, hoje = today()) {
  const g = new Map<string, Compra[]>(); for (const c of d.compras) if (c.preco && c.lista !== 'desejos' && c.data > mais(hoje, -365) && c.data <= hoje) { const k = `${norm(c.nome)}|${c.un ?? 'un'}`; g.set(k, [...(g.get(k) ?? []), c]) }
  const xs = [...g.values()].flatMap(v => { const s = v.sort((a, b) => a.data.localeCompare(b.data)), a = s[0], b = s.at(-1)!; return daysBetween(a.data, b.data) >= 30 ? [{ nome: b.nome, de: a.preco!, para: b.preco!, dias: daysBetween(a.data, b.data), pct: (b.preco! / a.preco! - 1) * 100, vezes: s.length }] : [] }).sort((a, b) => b.pct - a.pct)
  // cesta: quanto custaria hoje comprar uma vez cada produto, contra a primeira vez
  const de = xs.reduce((s, x) => s + x.de, 0), para = xs.reduce((s, x) => s + x.para, 0)
  return { xs, pct: de ? (para / de - 1) * 100 : undefined }
}
