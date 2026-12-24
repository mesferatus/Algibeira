/* Entende frases do dia a dia: "gastei 32,50 no mercado ontem no cartão" → valor, data, conta, categoria. */
import type { Data, Lancamento } from './types'
import { addDays, iso, pad, parse } from './date'
import { diaNoMes, mesDe, somaMes } from './contas'

/** sem acento e em minúsculas, com o mesmo tamanho do texto original (dá para cortar um pelo outro) */
export const plano = (s: string) => s.normalize('NFC').split('').map(c => { const x = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return x.length === 1 ? x : c }).join('')

const NUM = '(?:\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)'
const VALOR = new RegExp(`(?:r\\$\\s*)?(?<![\\d/])(${NUM})(?![\\d/%])\\s*(mil\\b)?\\s*(?:(?:reais|real|contos?|pilas?)\\b)?(?:\\s*e\\s+(\\d{1,2})\\s+centavos\\b)?`)
/** "1.234,50" → 123450 centavos; "2 mil" → 200000 */
export function acharValor(n: string) {
  const m = VALOR.exec(n); if (!m) return null
  let t = m[1]; t = /^\d{1,3}(\.\d{3})+/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(',', '.')
  const v = Math.round(Number(t) * (m[2] ? 1000 : 1) * 100) + (m[3] ? Number(m[3]) : 0)
  return v > 0 && v < 1e11 ? { valor: v, de: m.index, ate: m.index + m[0].length } : null
}

const DIAS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado']
/** acha uma data na frase. `futuro`: "dia 10" é o próximo dia 10; sem isso, é o último que passou */
export function acharData(n: string, hoje: string, futuro = false) {
  const corta = (m: RegExpExecArray, data: string) => ({ data, de: m.index, ate: m.index + m[0].length }), h = parse(hoje)
  let m = /\b(anteontem|ontem|hoje|amanha|depois de amanha)\b/.exec(n)
  if (m) { if (/depois de amanha/.test(n)) m = /\bdepois de amanha\b/.exec(n)!; return corta(m, iso(addDays(h, { anteontem: -2, ontem: -1, hoje: 0, amanha: 1, 'depois de amanha': 2 }[m[1] ?? 'depois de amanha'] ?? 2))) }
  m = /\b(?:(?:n?o )?dia )?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(n)
  if (m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) {
    let ano = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : h.getFullYear()
    if (!m[3]) { const x = `${ano}-${pad(+m[2])}-${pad(+m[1])}`; if (futuro && x < hoje) ano++; else if (!futuro && x > iso(addDays(h, 60))) ano-- }
    return corta(m, diaNoMes(`${ano}-${pad(+m[2])}`, +m[1]))
  }
  m = /\b(?:todo |n?o |pro )?dia (\d{1,2})\b/.exec(n)
  if (m && +m[1] >= 1 && +m[1] <= 31) {
    const mes = mesDe(hoje), x = diaNoMes(mes, +m[1])
    return corta(m, futuro ? (x >= hoje ? x : diaNoMes(somaMes(mes, 1), +m[1])) : x <= hoje ? x : diaNoMes(somaMes(mes, -1), +m[1]))
  }
  m = /\b(?:n[ao] |ness[ae] |ultim[ao] )?(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:-feira| feira)?(?: passad[ao])?\b/.exec(n)
  if (m) { const alvo = DIAS.indexOf(m[1]), d = (h.getDay() - alvo + 7) % 7; return corta(m, iso(addDays(h, futuro ? (7 - d) % 7 || 7 : -d))) }
  return null
}

/** palavras que entregam a categoria (as chaves são as categorias que já vêm no app) */
const PISTAS: Record<string, string> = {
  mercado: 'mercado|supermercado|feira|hortifruti|acougue|padaria|sacolao|atacad\\w*|mercadinho',
  delivery: 'ifood|delivery|rappi', comida: 'lanche|almoco|jantar|janta|restaurante|pizza|hamburguer|cafe|cafezinho|acai|sorvete|bar|pastel|salgado|marmita|comida|sushi',
  transporte: 'uber|99|onibus|metro|trem|taxi|gasolina|combustivel|estacionamento|pedagio|passagem|bilhete|corrida',
  casa: 'aluguel|luz|energia|agua|gas|internet|condominio|iptu|faxina|movel|moveis|lampada',
  saude: 'farmacia|remedio\\w*|medic[oa]|dentista|consulta|exame|academia|terapia|psicolog[oa]|hospital',
  lazer: 'cinema|show|festa|jogo|balada|passeio|viagem|teatro|cerveja|ingresso',
  compras: 'roupa|camiseta|tenis|sapato|presente|shopee|amazon|shein|loja|calca|vestido',
  beleza: 'cabelo|salao|unha|manicure|perfume|maquiagem|barbeiro|barbearia|skincare|depilacao',
  assinaturas: 'netflix|spotify|assinatura|streaming|youtube|prime|disney|hbo|icloud',
  estudo: 'curso|livro|escola|faculdade|mensalidade|apostila|aula', pets: 'racao|petshop|pet|veterinari[oa]|vacina',
  salario: 'salario|pagamento|holerite|adiantamento|vale', extra: 'freela|freelance|bico|comissao|bonus|extra', reembolso: 'reembolso|devolucao|devolveu|cashback', venda: 'vendi|venda',
}
export function adivinharCategoria(d: Data, texto: string, tipo: 'gasto' | 'entrada', descricao = ''): string | undefined {
  const n = plano(texto), cats = d.categorias.filter(c => c.tipo === tipo), desc = plano(descricao).trim()
  // o que você já anotou com esse nome ensina mais que qualquer lista de palavras
  if (desc) { const igual = [...d.lancamentos].reverse().find(l => l.tipo === tipo && l.categoriaId && plano(l.descricao).trim() === desc && cats.some(c => c.id === l.categoriaId)); if (igual) return igual.categoriaId }
  const pelonome = cats.filter(c => plano(c.nome).length > 2 && new RegExp(`\\b${plano(c.nome).replace(/[^\w ]/g, '.')}\\b`).test(n)).sort((a, b) => b.nome.length - a.nome.length)[0]
  if (pelonome) return pelonome.id
  for (const [id, p] of Object.entries(PISTAS)) { const c = cats.find(x => x.id === id || plano(x.nome) === id); if (c && new RegExp(`\\b(${p})\\b`).test(n)) return c.id }
  return undefined
}
export function acharConta(d: Data, n: string) {
  const vivas = d.contas.filter(c => !c.arquivada), corta = (m: RegExpExecArray, id: string) => ({ id, de: m.index, ate: m.index + m[0].length })
  for (const c of [...vivas].sort((a, b) => b.nome.length - a.nome.length)) {
    const m = new RegExp(`\\b(?:n[ao]|pel[ao]|com o?|d[ao]|em|para [ao]?|pr[ao]) ?${plano(c.nome).replace(/[^\w ]/g, '.')}\\b`).exec(n); if (m) return corta(m, c.id)
  }
  const tipos: [RegExp, string][] = [[/\b(?:no |com o? ?)?(?:cartao(?: de credito)?|credito)\b/, 'cartao'], [/\b(?:em |com |no )(?:dinheiro|especie)\b/, 'dinheiro'], [/\b(?:no |com o? ?)(?:vale|vr|va)\b/, 'vale'], [/\b(?:no |com o? ?|pelo |por )?(?:pix|debito)\b/, 'corrente']]
  for (const [re, t] of tipos) { const m = re.exec(n), c = vivas.find(x => x.tipo === t); if (m && c) return corta(m, c.id) }
  return null
}

const SAIU = /\b(gastei|gasto de|gasto|paguei|comprei|saiu|sairam|custou|torrei|gastamos)\b/
const ENTROU = /\b(recebi|ganhei|entrou|entraram|caiu|cairam|vendi|me pagaram|devolveram)\b/
const tira = (s: string, n: string, cortes: { de: number; ate: number }[]): [string, string] => { let a = s, b = n; for (const c of [...cortes].sort((x, y) => y.de - x.de)) { a = a.slice(0, c.de) + ' ' + a.slice(c.ate); b = b.slice(0, c.de) + ' ' + b.slice(c.ate) } return [a, b] }
export const limpar = (s: string) => {
  let x = s.replace(/[,.;:!?]+(\s|$)/g, ' ').replace(/\s+/g, ' ').trim(), antes = ''
  while (x !== antes) { antes = x; x = x.replace(/^(?:n[oa]s?|em|de|d[oa]s?|com|pr[oa]s?|para|pel[oa]|um|uma|uns|umas|o|a|os|as|e|foi|foram|eu|hj|mais|r\$)\s+/i, '').replace(/\s+(?:n[oa]s?|em|de|d[oa]|com|pr[oa]|para|o|a|e|foi)$/i, '').trim() }
  return x && x[0].toUpperCase() + x.slice(1)
}
export type Lido = Pick<Lancamento, 'tipo' | 'valor' | 'data' | 'descricao'> & { contaId?: string; categoriaId?: string }
/** Lê um gasto ou uma entrada. `solto`: aceita também só "35 mercado", sem verbo. */
export function lerLancamento(d: Data, texto: string, hoje: string, solto = true): Lido | null {
  const s = texto.normalize('NFC'), n = plano(s), entrou = ENTROU.test(n), saiu = SAIU.test(n)
  if (!entrou && !saiu && (!solto || /\?\s*$/.test(n))) return null
  const dia = acharData(n, hoje), [s1, n1] = tira(s, n, dia ? [dia] : []), v = acharValor(n1); if (!v) return null
  const [s2, n2] = tira(s1, n1, [v]), conta = acharConta(d, n2), [s3, n3] = tira(s2, n2, conta ? [conta] : [])
  const verbo = (entrou ? ENTROU : SAIU).exec(n3), [s4] = verbo ? tira(s3, n3, [{ de: verbo.index, ate: verbo.index + verbo[0].length }]) : [s3]
  const descricao = limpar(s4).slice(0, 80), tipo = entrou && !saiu ? 'entrada' : 'gasto'
  if (!entrou && !saiu && !/[a-zà-ú]{2}/i.test(descricao)) return null
  const categoriaId = adivinharCategoria(d, s4, tipo, descricao) ?? d.categorias.find(c => c.id === (tipo === 'gasto' ? 'outros' : 'outras-entradas'))?.id
  return { tipo, valor: v.valor, data: dia && dia.data <= hoje ? dia.data : hoje, descricao: descricao || d.categorias.find(c => c.id === categoriaId)?.nome || (tipo === 'gasto' ? 'Gasto' : 'Entrada'), contaId: conta?.id, categoriaId }
}
