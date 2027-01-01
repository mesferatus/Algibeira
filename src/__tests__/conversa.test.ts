import { describe, expect, it } from 'vitest'
import { aplicar, conversar, descrever, type Acao } from '../lib/conversa'
import { acharData, acharValor, lerLancamento } from '../lib/frase'
import { emAberto, noEnvelope, saldoTotal } from '../lib/contas'
import { brl } from '../lib/dinheiro'
import { vazio } from '../lib/padrao'
import type { Data } from '../lib/types'

const HOJE = '2027-03-17' // quarta
const base = (): Data => {
  const d = vazio(100000)
  return {
    ...d, contas: [...d.contas, { id: 'nu', nome: 'Roxinho', tipo: 'cartao', saldo: 0, icone: '💳', cor: '#a0f' }],
    compromissos: [{ id: 'luz', nome: 'Luz', direcao: 'pagar', valor: 12000, inicio: '2027-03-20', repete: 'mensal' }, { id: 'sal', nome: 'Salário', direcao: 'receber', valor: 300000, inicio: '2027-04-05', repete: 'mensal' }],
    envelopes: [{ id: 'res', nome: 'Reserva', icone: '🛟', cor: '#fff', meta: 50000 }], habitos: [{ id: 'h', nome: 'Beber água', icone: '💧', dias: [] }], cuidados: [{ id: 'c', nome: 'Trocar o filtro', icone: '🚰', cada: 90, inicio: HOJE, feitos: [] }],
  } as Data
}
const diz = (t: string, d = base()) => conversar(d, t, brl, HOJE, new Date(2027, 2, 17, 15))
const lanc = (t: string, d = base()) => { const a = diz(t, d).acoes?.[0]; return a?.t === 'lancar' ? a.l : a }

describe('valores e datas', () => {
  it.each([['1.234,56', 123456], ['r$ 32', 3200], ['32,5', 3250], ['2 mil', 200000], ['1,5 mil', 150000], ['12 reais e 50 centavos', 1250], ['1.200', 120000], ['9.90', 990]])('%s', (t, v) => expect(acharValor(t)?.valor).toBe(v))
  it('não lê data como dinheiro', () => { expect(acharValor('pago em 12/03')).toBeNull(); expect(lerLancamento(base(), 'gastei no dia 10', HOJE)).toBeNull() })
  it.each([['ontem', '2027-03-16'], ['anteontem', '2027-03-15'], ['dia 10', '2027-03-10'], ['dia 25', '2027-02-25'], ['na segunda', '2027-03-15'], ['12/03', '2027-03-12'], ['31/12', '2026-12-31']])('passado: %s', (t, d) => expect(acharData(t, HOJE)?.data).toBe(d))
  it.each([['dia 10', '2027-04-10'], ['dia 25', '2027-03-25'], ['amanha', '2027-03-18'], ['depois de amanha', '2027-03-19'], ['sexta', '2027-03-19']])('futuro: %s', (t, d) => expect(acharData(t, HOJE, true)?.data).toBe(d))
})
describe('anotar', () => {
  it('gasto com data e lugar', () => expect(lanc('gastei 32,50 no mercado ontem')).toMatchObject({ tipo: 'gasto', valor: 3250, data: '2027-03-16', categoriaId: 'mercado', descricao: 'Mercado' }))
  it('sem verbo', () => expect(lanc('35 uber')).toMatchObject({ valor: 3500, descricao: 'Uber', categoriaId: 'transporte' }))
  it('no cartão pelo nome e pelo tipo', () => { expect(lanc('paguei 80 de pizza no roxinho')).toMatchObject({ contaId: 'nu', descricao: 'Pizza' }); expect(lanc('gastei 80 com pizza no cartão')).toMatchObject({ contaId: 'nu' }) })
  it('entrada', () => expect(lanc('recebi 200 de freela')).toMatchObject({ tipo: 'entrada', valor: 20000, categoriaId: 'extra' }))
  it('aprende a categoria pelo que já foi anotado', () => { const d = base(); d.lancamentos = [{ id: 'x', criadoEm: '', tipo: 'gasto', valor: 1, data: HOJE, descricao: 'Zé', contaId: 'principal', categoriaId: 'lazer' }]; expect(lanc('gastei 10 no Zé', d)).toMatchObject({ categoriaId: 'lazer' }) })
  it('confirma e muda o saldo', () => { const d = base(), r = diz('gastei 100 no mercado', d); expect(saldoTotal(aplicar(d, r.acoes!, HOJE), HOJE)).toBe(90000); expect(descrever(d, r.acoes![0], brl, HOJE)).toMatch(/Mercado.*100,00/) })
})
describe('contas, envelopes e listas', () => {
  it('"paguei a luz" acha a conta e usa o valor dela', () => { const d = base(), r = diz('paguei a luz', d); expect(r.acoes![0]).toMatchObject({ t: 'pagar', valor: 12000 }); expect(emAberto(aplicar(d, r.acoes!, HOJE), 7, HOJE)).toHaveLength(0) })
  it('valor diferente do cadastrado', () => expect(diz('paguei 98,40 de luz').acoes![0]).toMatchObject({ t: 'pagar', valor: 9840 }))
  it('conta nova que repete', () => expect(diz('conta de água 80 dia 10 todo mês').acoes![0]).toMatchObject({ t: 'conta', c: { nome: 'Água', valor: 8000, inicio: '2027-04-10', repete: 'mensal' } }))
  it('guardar e tirar do envelope', () => { const d = base(), n = aplicar(d, diz('guarda 100 na reserva', d).acoes!, HOJE); expect(noEnvelope(n, 'res')).toBe(10000); expect(noEnvelope(aplicar(n, diz('tira 300 da reserva', n).acoes!, HOJE), 'res')).toBe(0) })
  it('vários itens de uma vez', () => expect((diz('coloca leite, 2 kg de arroz e pão na lista').acoes as Extract<Acao, { t: 'item' }>[]).map(a => [a.nome, a.qtd])).toEqual([['Leite', undefined], ['Arroz', 2], ['Pão', undefined]]))
  it('"quero comprar um fone" vai para desejos', () => expect(diz('quero comprar um fone').acoes![0]).toMatchObject({ t: 'item', lista: 'desejos', nome: 'Fone' }))
  it('hábito e casa', () => { expect(diz('já bebi água').acoes![0]).toMatchObject({ t: 'habito' }); expect(diz('troquei o filtro').acoes![0]).toMatchObject({ t: 'cuidado' }) })
  it('limite', () => expect(diz('limite de mercado 600').acoes![0]).toMatchObject({ t: 'limite', id: 'mercado', valor: 60000 }))
})
describe('perguntas', () => {
  const d = base(); d.lancamentos = [['Feira', 5000, 'mercado', '2027-03-16'], ['Pizza', 4000, 'comida', '2027-03-10'], ['Feira', 7000, 'mercado', '2027-02-12']].map(([descricao, valor, categoriaId, data], i) => ({ id: `${i}`, criadoEm: '', tipo: 'gasto', contaId: 'principal', descricao, valor, categoriaId, data })) as Data['lancamentos']
  it.each([['quanto gastei com mercado?', '50,00'], ['quanto gastei este mês?', '90,00'], ['quanto gastei mês passado?', '70,00'], ['quanto gastei em fevereiro?', '70,00'], ['quanto gastei ontem?', '50,00'], ['maior gasto do mês?', 'Feira'], ['o que vence essa semana?', 'Luz'], ['quando recebo?', 'Salário'], ['quanto eu tenho?', '840,00'], ['posso gastar 150?', 'Cabe'], ['posso gastar 5 mil?', 'esperar'], ['o que falta na casa?', 'filtro']])('%s', (q, r) => { const x = diz(q, d); expect(x.acoes).toBeUndefined(); expect(x.texto).toContain(r) })
  it('não anota gasto quando é pergunta', () => expect(diz('gastei 50?', d).acoes).toBeUndefined())
  it('efeitos do app', () => { expect(diz('tema oceano').efeito).toEqual({ e: 'tema', id: 'oceano' }); expect(diz('esconde os valores').efeito).toEqual({ e: 'discreto', v: true }); expect(diz('Recibo do dia').efeito).toEqual({ e: 'recibo' }) })
  it('diz quando não entendeu', () => expect(diz('abacaxi voador').naoEntendi).toBe(true))
})
describe('frases com mais de um pedido, parcelas e correções', () => {
  const anotados = (t: string) => (diz(t).acoes as Extract<Acao, { t: 'lancar' }>[]).map(a => [a.l.valor, a.l.categoriaId])
  it('dois gastos na mesma frase', () => expect(anotados('gastei 20 no uber e 35 no mercado')).toEqual([[2000, 'transporte'], [3500, 'mercado']]))
  it('"40 com pão e leite" é um gasto só', () => expect(anotados('gastei 40 com pão e leite')).toHaveLength(1))
  it('parcelado', () => { expect(lanc('comprei um tênis de 300 em 3x no cartão')).toMatchObject({ valor: 30000, vezes: 3, contaId: 'nu' }); expect(lanc('comprei celular 12x de 99,90')).toMatchObject({ valor: 119880, vezes: 12 }) })
  it('número por extenso', () => expect(lanc('gastei vinte e cinco reais no uber')).toMatchObject({ valor: 2500 }))
  it('corrige e apaga o último', () => {
    const d = aplicar(base(), diz('gastei 32 no mercado').acoes!, HOJE)
    expect(aplicar(d, diz('muda o último gasto para 40', d).acoes!, HOJE).lancamentos[0].valor).toBe(4000)
    expect(aplicar(d, diz('apaga o último gasto', d).acoes!, HOJE).lancamentos).toEqual([])
  })
  it('lembrete com "não me deixa esquecer"', () => expect(diz('não me deixa esquecer da consulta dia 20').acoes).toHaveLength(1))
})
