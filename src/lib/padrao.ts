/* Ponto de partida: categorias prontas e os dados de exemplo (inventados) da primeira abertura. */
import type { Categoria, Data, ItemCompra, Lancamento } from './types'
import { COLECOES } from './types'
import { iso, addDays, parse, today } from './date'
import { diaNoMes, mesDe, somaMes } from './contas'

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

const cat = (id: string, nome: string, icone: string, cor: string, tipo: Categoria['tipo'] = 'gasto', pai?: string): Categoria => ({ id, nome, icone, cor, tipo, pai })
export const categoriasPadrao = (): Categoria[] => [
  cat('mercado', 'Mercado', '🛒', '#7cc68a'), cat('comida', 'Comer fora', '🍔', '#ff9f6b'), cat('transporte', 'Transporte', '🚌', '#7fb4ff'),
  cat('casa', 'Casa', '🏠', '#c9a7ff'), cat('saude', 'Saúde', '💊', '#ff8fab'), cat('lazer', 'Lazer', '🎉', '#ffd36b'),
  cat('compras', 'Compras', '🛍️', '#f2a7c3'), cat('beleza', 'Beleza', '💅', '#e58ade'), cat('assinaturas', 'Assinaturas', '📺', '#8fd3c8'),
  cat('estudo', 'Estudo', '📚', '#a6c8d8'), cat('pets', 'Pets', '🐾', '#d9b48f'), cat('outros', 'Outros', '💸', '#a8a29e'),
  cat('delivery', 'Delivery', '🛵', '#ff9f6b', 'gasto', 'comida'),
  cat('salario', 'Salário', '💼', '#9fcf9a', 'entrada'), cat('extra', 'Extra', '✨', '#ffd36b', 'entrada'),
  cat('reembolso', 'Reembolso', '↩️', '#7fb4ff', 'entrada'), cat('venda', 'Venda', '🏷️', '#f2a7c3', 'entrada'), cat('outras-entradas', 'Outras entradas', '💰', '#a8a29e', 'entrada'),
]

/** app limpo: só as categorias e uma conta */
export function vazio(saldo = 0): Data {
  return {
    version: 1, updatedAt: new Date().toISOString(),
    contas: [{ id: 'principal', nome: 'Conta principal', tipo: 'corrente', icone: '🏦', cor: '#7fb4ff', saldoInicial: saldo }],
    categorias: categoriasPadrao(), lancamentos: [], compromissos: [], envelopes: [], movs: [], divisoes: [], itens: [], compras: [], investimentos: [], habitos: [], cuidados: [], dividas: [], fichas: [],
    settings: { theme: 'cafe', userName: '', weekStart: 1 }, apagados: [],
  }
}

/** dados inventados para explorar o app; tudo marcado com `exemplo` para sumir com um toque */
export function exemplos(hoje = today()): Data {
  const d = vazio(), mes = mesDe(hoje), dia = (n: number) => iso(addDays(parse(hoje), n)), agora = new Date().toISOString()
  d.contas = [
    { id: 'ex-corrente', nome: 'Conta corrente', tipo: 'corrente', icone: '🏦', cor: '#7fb4ff', saldoInicial: 118000 },
    { id: 'ex-carteira', nome: 'Carteira', tipo: 'dinheiro', icone: '👛', cor: '#9fcf9a', saldoInicial: 8000 },
    { id: 'ex-cartao', nome: 'Cartão', tipo: 'cartao', icone: '💳', cor: '#c9a7ff', saldoInicial: -42000 },
  ]
  const orc: Record<string, number> = { mercado: 60000, comida: 25000, transporte: 20000, lazer: 20000, saude: 15000 }
  d.categorias = d.categorias.map(c => orc[c.id] ? { ...c, orcamento: orc[c.id] } : c)
  const l = (data: string, valor: number, categoriaId: string, descricao: string, contaId = 'ex-corrente', tipo: Lancamento['tipo'] = 'gasto'): Lancamento => ({ id: uid(), tipo, valor, data, descricao, contaId, categoriaId, criadoEm: agora })
  // cinco meses para trás + o mês atual até hoje
  for (let k = 5; k >= 0; k--) {
    const m = somaMes(mes, -k), v = (n: number) => Math.round(n * (1 + ((k * 7) % 5 - 2) / 20))
    const xs = [
      l(diaNoMes(m, 1), 280000, 'salario', 'Salário', 'ex-corrente', 'entrada'), l(diaNoMes(m, 2), 95000, 'casa', 'Aluguel'), l(diaNoMes(m, 3), v(21450), 'mercado', 'Compra do mês'),
      l(diaNoMes(m, 5), v(4200), 'transporte', 'Bilhete'), l(diaNoMes(m, 7), v(3890), 'delivery', 'Pizza'), l(diaNoMes(m, 9), v(6200), 'saude', 'Farmácia'),
      l(diaNoMes(m, 11), v(8940), 'mercado', 'Feira'), l(diaNoMes(m, 14), v(5600), 'lazer', 'Cinema'), l(diaNoMes(m, 16), v(4700), 'comida', 'Almoço'),
      l(diaNoMes(m, 18), v(12300), 'mercado', 'Mercado'), l(diaNoMes(m, 20), v(7900), 'transporte', 'Aplicativo'), l(diaNoMes(m, 21), 35000, 'extra', 'Freela', 'ex-corrente', 'entrada'),
      l(diaNoMes(m, 22), v(8900), 'comida', 'Jantar'), l(diaNoMes(m, 24), v(9900), 'compras', 'Camiseta'), l(diaNoMes(m, 27), v(6100), 'mercado', 'Reposição'),
    ]
    d.lancamentos.push(...xs.filter(x => x.data <= hoje))
  }
  d.compromissos = [
    { id: 'ex-luz', nome: 'Energia', direcao: 'pagar', valor: 13500, inicio: dia(2), repete: 'mensal', contaId: 'ex-corrente', categoriaId: 'casa' },
    { id: 'ex-net', nome: 'Internet', direcao: 'pagar', valor: 9990, inicio: dia(5), repete: 'mensal', contaId: 'ex-corrente', categoriaId: 'casa' },
    { id: 'ex-stream', nome: 'Streaming', direcao: 'pagar', valor: 2990, inicio: dia(4), repete: 'mensal', contaId: 'ex-corrente', categoriaId: 'assinaturas', assinatura: true },
    { id: 'ex-fatura', nome: 'Fatura do cartão', direcao: 'pagar', valor: 42000, inicio: dia(12), repete: 'unica', contaId: 'ex-corrente', cartaoId: 'ex-cartao', envelopeId: 'ex-e-cartao' },
    { id: 'ex-sal', nome: 'Salário', direcao: 'receber', valor: 280000, inicio: diaNoMes(somaMes(mes, 1), 1), repete: 'mensal', contaId: 'ex-corrente', categoriaId: 'salario' },
    { id: 'ex-vale', nome: 'Adiantamento', direcao: 'receber', valor: 60000, inicio: diaNoMes(somaMes(mes, 1), 15), repete: 'mensal', contaId: 'ex-corrente', categoriaId: 'salario' },
  ]
  d.envelopes = [
    { id: 'ex-e-reserva', nome: 'Reserva de emergência', icone: '🛟', cor: '#9fcf9a', meta: 600000 },
    { id: 'ex-e-viagem', nome: 'Viagem', icone: '✈️', cor: '#7fb4ff', meta: 200000, prazo: diaNoMes(somaMes(mes, 7), 1) },
    { id: 'ex-e-cartao', nome: 'Cartão', icone: '💳', cor: '#c9a7ff', meta: 42000 },
  ]
  d.movs = [
    { id: uid(), envelopeId: 'ex-e-reserva', valor: 145000, data: dia(-40) }, { id: uid(), envelopeId: 'ex-e-viagem', valor: 52000, data: dia(-20) }, { id: uid(), envelopeId: 'ex-e-cartao', valor: 25000, data: dia(-5) },
  ]
  d.divisoes = [{ id: `ex-sal:${diaNoMes(somaMes(mes, 1), 1)}`, itens: [{ envelopeId: 'ex-e-reserva', valor: 30000 }, { envelopeId: 'ex-e-cartao', valor: 17000 }, { envelopeId: 'ex-e-viagem', valor: 20000 }] }]
  const it = (lista: ItemCompra['lista'], nome: string, x: Partial<ItemCompra> = {}): ItemCompra => ({ id: uid(), lista, nome, criadoEm: `${dia(-12)}T12:00:00Z`, ...x })
  d.itens = [
    it('urgentes', 'Lâmpada da cozinha', { prazo: dia(1), preco: 1490 }), it('urgentes', 'Ração', { preco: 8900 }),
    it('mercado', 'Banana', { secao: 'Hortifruti', qtd: 1, un: 'kg', preco: 649 }), it('mercado', 'Tomate', { secao: 'Hortifruti', qtd: 1, un: 'kg', preco: 899 }), it('mercado', 'Frango', { secao: 'Açougue', qtd: 2, un: 'kg', preco: 1590 }),
    it('mercado', 'Leite', { secao: 'Frios e laticínios', qtd: 4, un: 'un', preco: 549, feito: true }), it('mercado', 'Detergente', { secao: 'Limpeza', qtd: 3, un: 'un', preco: 279 }),
    it('desejos', 'Fone sem fio', { preco: 29900, prioridade: 'alta' }), it('desejos', 'Luminária de mesa', { preco: 12900, prioridade: 'baixa', criadoEm: `${dia(-45)}T12:00:00Z` }),
  ]
  d.compras = [-31, -16].map(n => ({ id: uid(), nome: 'Café', data: dia(n), preco: 1890, loja: 'Mercado do bairro', secao: 'Mercearia', un: 'un' }))
  d.investimentos = [
    { id: 'ex-i-cdb', nome: 'CDB liquidez diária', tipo: 'cdb', instituicao: 'Banco', hist: [[-150, 200000, 200000], [-90, 260000, 264500], [-35, 300000, 309800], [-3, 320000, 333900]].map(([n, aplicado, atual]) => ({ data: dia(n), aplicado, atual })) },
    { id: 'ex-i-tes', nome: 'Tesouro IPCA+', tipo: 'tesouro', vencimento: diaNoMes(somaMes(mes, 50), 15), hist: [[-120, 100000, 100000], [-30, 120000, 124100]].map(([n, aplicado, atual]) => ({ data: dia(n), aplicado, atual })) },
    { id: 'ex-i-fii', nome: 'Fundo imobiliário', tipo: 'fii', hist: [[-80, 80000, 80000], [-10, 80000, 77400]].map(([n, aplicado, atual]) => ({ data: dia(n), aplicado, atual })) },
  ]
  d.habitos = [{ id: 'ex-h-agua', nome: 'Beber água', icone: '💧', dias: [-5, -4, -3, -2, -1].map(dia) }, { id: 'ex-h-anotar', nome: 'Anotar os gastos', icone: '✍️', dias: [-6, -4, -3, -1, 0].map(dia) }]
  d.cuidados = [{ id: 'ex-c-filtro', nome: 'Trocar o filtro de água', icone: '🚰', cada: 90, inicio: hoje, feitos: [dia(-88)] }, { id: 'ex-c-lencol', nome: 'Trocar a roupa de cama', icone: '🛏️', cada: 14, inicio: hoje, feitos: [dia(-15)] }]
  for (const c of COLECOES) if (c !== 'categorias') (d as unknown as Record<string, object[]>)[c] = d[c].map(x => ({ ...x, exemplo: true }))
  return d
}

/** tira tudo que é de exemplo e garante que sobre uma conta */
export function semExemplos(d: Data): Data {
  const n = { ...d } as Data
  for (const c of COLECOES) (n as unknown as Record<string, object[]>)[c] = (d[c] as { exemplo?: boolean }[]).filter(x => !x.exemplo)
  if (!n.contas.length) n.contas = vazio().contas
  // lançamentos seus feitos numa conta de exemplo vão para a primeira conta que sobrou
  const ids = new Set(n.contas.map(c => c.id)), c0 = n.contas[0].id
  n.lancamentos = n.lancamentos.filter(l => l.tipo !== 'transferencia' || !l.paraContaId || ids.has(l.paraContaId)).map(l => !l.contaId || ids.has(l.contaId) ? l : { ...l, contaId: c0 })
  n.compromissos = n.compromissos.map(c => c.contaId && !ids.has(c.contaId) ? { ...c, contaId: c0 } : c)
  n.movs = n.movs.filter(m => n.envelopes.some(e => e.id === m.envelopeId))
  return { ...n, settings: { ...d.settings, exemplosVistos: true, contaPadrao: undefined } }
}

/** confere um arquivo de backup antes de usar; completa o que faltar */
export function lerBackup(txt: string): Data {
  let x: Partial<Data>
  try { x = JSON.parse(txt) } catch { throw new Error('Este arquivo não é um backup do Algibeira') }
  if (!x || typeof x !== 'object' || !Array.isArray(x.contas) || !Array.isArray(x.lancamentos)) throw new Error('Este arquivo não é um backup do Algibeira')
  const d = { ...vazio(), ...x, settings: { ...vazio().settings, ...x.settings } } as Data
  delete (d as { anexos?: unknown }).anexos // as fotos do backup vão para o lugar delas (anexos.ts)
  for (const c of COLECOES) if (!Array.isArray(d[c]) || d[c].some(i => !i || typeof i.id !== 'string')) throw new Error(`O backup está com a parte "${c}" estragada`)
  if (d.lancamentos.some(l => !Number.isInteger(l.valor) || !/^\d{4}-\d\d-\d\d$/.test(l.data))) throw new Error('O backup tem lançamentos com valor ou data inválidos')
  if (!d.contas.length) d.contas = vazio().contas
  return d
}
