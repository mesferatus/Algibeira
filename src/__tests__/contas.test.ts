import { describe, expect, it } from 'vitest'
import type { Compromisso, Data, Lancamento } from '../lib/types'
import { agenda, assinaturas, comAporte, comPonto, comparaMes, diaNoMes, emAberto, falta, livreAgora, noEnvelope, orcamento, patrimonio, plano, pontoEm, porCategoria, porMes, saldoConta, saldoTotal, vencimentos } from '../lib/contas'
import { vazio } from '../lib/padrao'
import { remover } from '../lib/remover'
import { quitar } from '../lib/quitar'

const HOJE = '2027-03-10'
const base = (x: Partial<Data> = {}): Data => ({ ...vazio(100000), ...x })
let n = 0
const l = (data: string, valor: number, x: Partial<Lancamento> = {}): Lancamento => ({ id: `l${n++}`, tipo: 'gasto', valor, data, descricao: 'x', contaId: 'principal', criadoEm: '', ...x })
const c = (id: string, valor: number, inicio: string, x: Partial<Compromisso> = {}): Compromisso => ({ id, nome: id, direcao: 'pagar', valor, inicio, repete: 'mensal', ...x })
const cartao = { id: 'cc', nome: 'Cartão', tipo: 'cartao' as const, icone: '', cor: '', saldoInicial: -30000 }

describe('saldo', () => {
  it('soma entradas, tira gastos e ignora o que ainda vai acontecer', () => {
    const d = base({ lancamentos: [l('2027-03-01', 50000, { tipo: 'entrada' }), l('2027-03-05', 20000), l('2027-03-11', 9999)] })
    expect(saldoConta(d, 'principal', HOJE)).toBe(130000)
  })
  it('cartão não entra no saldo, mas pesa no patrimônio; pagar a fatura não muda o patrimônio', () => {
    const d = base(); d.contas.push(cartao)
    expect(saldoTotal(d, HOJE)).toBe(100000); expect(patrimonio(d, HOJE)).toBe(70000)
    const p = { ...d, lancamentos: [l('2027-03-05', 30000, { tipo: 'transferencia', paraContaId: 'cc' })] }
    expect(saldoTotal(p, HOJE)).toBe(70000); expect(patrimonio(p, HOJE)).toBe(70000)
    expect(porCategoria(p, '2027-03')).toEqual([])
  })
})

describe('vencimentos', () => {
  it('dia 31 cai no último dia dos meses curtos e volta para 31 depois', () => {
    expect(vencimentos(c('a', 1, '2027-01-31'), '2027-01-01', '2027-04-30')).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'])
    expect(diaNoMes('2028-02', 30)).toBe('2028-02-29')
  })
  it('respeita início, fim, anual e única', () => {
    expect(vencimentos(c('a', 1, '2027-02-10', { fim: '2027-03-31' }), '2026-01-01', '2028-01-01')).toEqual(['2027-02-10', '2027-03-10'])
    expect(vencimentos(c('a', 1, '2025-05-02', { repete: 'anual' }), '2027-01-01', '2028-12-31')).toEqual(['2027-05-02', '2028-05-02'])
    expect(vencimentos(c('a', 1, '2027-05-02', { repete: 'unica' }), '2027-05-03', '2027-12-31')).toEqual([])
  })
  it('conta paga sai das abertas; a atrasada continua', () => {
    let d = base({ compromissos: [c('luz', 100, '2027-02-08')] })
    expect(emAberto(d, 7, HOJE).map(v => v.ref)).toEqual(['2027-02-08', '2027-03-08'])
    d = quitar(d, agenda(d, '2027-02-08', '2027-02-08')[0], 120, 'principal', HOJE)
    expect(emAberto(d, 7, HOJE).map(v => v.ref)).toEqual(['2027-03-08'])
    expect(d.lancamentos[0]).toMatchObject({ tipo: 'gasto', valor: 120, ref: '2027-02-08' })
  })
  it('assinatura anual entra por mês dividida por 12', () => {
    expect(assinaturas(base({ compromissos: [c('a', 1000, HOJE, { assinatura: true }), c('b', 12000, HOJE, { assinatura: true, repete: 'anual' }), c('x', 5, HOJE)] }), HOJE)).toMatchObject({ mes: 2000, ano: 24000 })
  })
})

describe('orçamento e mês', () => {
  it('subcategoria soma na principal e avisa em 80%', () => {
    const d = base({ lancamentos: [l('2027-03-02', 5000, { categoriaId: 'delivery' }), l('2027-03-03', 3500, { categoriaId: 'comida' })] })
    d.categorias = d.categorias.map(x => x.id === 'comida' ? { ...x, orcamento: 10000 } : x)
    expect(orcamento(d, '2027-03').itens[0]).toMatchObject({ usado: 8500, resta: 1500, nivel: 'perto' })
    d.lancamentos.push(l('2027-03-04', 2000, { categoriaId: 'comida' }))
    expect(orcamento(d, '2027-03').itens[0]).toMatchObject({ resta: -500, nivel: 'passou' })
  })
  it('compara com o mesmo dia do mês passado', () => {
    expect(comparaMes(base({ lancamentos: [l('2027-02-09', 1000), l('2027-02-20', 9000), l('2027-03-01', 1500)] }), HOJE)).toMatchObject({ agora: 1500, antes: 1000, pct: 50 })
    expect(comparaMes(base(), HOJE).pct).toBeNull()
  })
})

describe('envelopes e plano', () => {
  const env = (id: string) => ({ id, nome: id, icone: '', cor: '' })
  const d = () => base({
    envelopes: [env('reserva'), env('fatura')], movs: [{ id: 'm', envelopeId: 'fatura', valor: 10000, data: '2027-03-01' }],
    compromissos: [c('pag', 200000, '2027-03-15', { direcao: 'receber' }), c('vale', 50000, '2027-03-28', { direcao: 'receber' }), c('luz', 8000, '2027-03-20'), c('net', 7000, '2027-03-30'), c('fat', 25000, '2027-03-18', { envelopeId: 'fatura', repete: 'unica' })],
    divisoes: [{ id: 'pag:2027-03-15', itens: [{ envelopeId: 'reserva', valor: 30000 }, { envelopeId: 'fatura', valor: 15000 }] }],
  })
  it('cada recebimento cobre as contas até o próximo, e conta com envelope não pesa duas vezes', () => {
    const [a, b] = plano(d(), HOJE, 2)
    expect(a.contas.map(x => x.c.id)).toEqual(['luz']); expect(a.livre).toBe(200000 - 8000 - 45000)
    expect(b.contas.map(x => x.c.id)).toEqual(['net']); expect(b.livre).toBe(43000)
  })
  it('receber aplica a divisão; pagar com envelope usa o que foi guardado; apagar o lançamento desfaz os dois', () => {
    let x = d(); expect(falta(x, x.compromissos[4])).toBe(15000)
    x = quitar(x, agenda(x, '2027-03-15', '2027-03-15')[0], 200000, 'principal', '2027-03-15')
    expect(noEnvelope(x, 'fatura')).toBe(25000)
    const y = quitar(x, agenda(x, '2027-03-18', '2027-03-18')[0], 25000, 'principal', '2027-03-18')
    expect(noEnvelope(y, 'fatura')).toBe(0)
    expect(noEnvelope(remover(y, 'lancamentos', y.lancamentos[1].id), 'fatura')).toBe(25000)
    expect(noEnvelope(remover(x, 'lancamentos', x.lancamentos[0].id), 'fatura')).toBe(10000)
  })
  it('pagar duas vezes o mesmo vencimento não lança de novo', () => {
    const x = d(), v = agenda(x, '2027-03-20', '2027-03-20')[0], y = quitar(x, v, 8000, 'principal', HOJE)
    expect(quitar(y, v, 8000, 'principal', HOJE)).toBe(y)
  })
  it('livre agora = saldo − envelopes − contas até o próximo dinheiro', () => {
    expect(livreAgora(d(), HOJE)).toEqual({ livre: 90000, aPagar: 0, ate: '2027-03-15' })
    // depois do dia 15 entram a luz e o que falta da fatura; o que já está no envelope não conta duas vezes
    const x = { ...d(), compromissos: d().compromissos.map(k => k.id === 'pag' ? { ...k, inicio: '2027-04-15' } : k) }
    expect(livreAgora(x, '2027-03-16')).toEqual({ livre: 100000 - 10000 - 8000 - 15000, aPagar: 23000, ate: '2027-03-28' })
  })
  it('quanto guardar por mês até o prazo', () => {
    expect(porMes(10000, 70000, '2027-09-10', HOJE)).toBe(10000)
    expect(porMes(70000, 70000, '2027-09-10', HOJE)).toBeNull()
  })
})

describe('investimentos', () => {
  const i = { id: 'i', nome: 'CDB', tipo: 'cdb' as const, hist: [{ data: '2027-01-01', aplicado: 10000, atual: 10000 }, { data: '2027-03-01', aplicado: 10000, atual: 10500 }] }
  it('aporte no passado corrige os pontos seguintes', () => {
    const x = comAporte(i, '2027-02-01', 5000)
    expect(pontoEm(x, '2027-01-15').atual).toBe(10000); expect(pontoEm(x, '2027-02-01')).toMatchObject({ aplicado: 15000, atual: 15000 }); expect(pontoEm(x, HOJE)).toMatchObject({ aplicado: 15000, atual: 15500 })
  })
  it('valor do mesmo dia substitui', () => { expect(comPonto(i, '2027-03-01', 10000, 11000).hist).toHaveLength(2) })
  it('apagar o aporte devolve o dinheiro e o investimento volta ao que era', () => {
    const d = { ...base({ investimentos: [comAporte(i, '2027-03-05', 5000)] }), lancamentos: [l('2027-03-05', 5000, { id: 'ap', tipo: 'transferencia', investimentoId: 'i' })] }
    expect(patrimonio(d, HOJE)).toBe(95000 + 15500)
    expect(patrimonio(remover(d, 'lancamentos', 'ap'), HOJE)).toBe(100000 + 10500)
  })
})
