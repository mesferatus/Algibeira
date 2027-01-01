import { describe, expect, it } from 'vitest'
import { guardadoDaConta, guardadoTotal, livreAgora, naConta, nasContas, patrimonio, saldoTotal, agenda } from '../lib/contas'
import { linhaDoSaldo } from '../lib/planejar'
import { quitar } from '../lib/quitar'
import { remover } from '../lib/remover'
import { exemplos, vazio } from '../lib/padrao'
import type { Data } from '../lib/types'

const HOJE = '2027-03-10'
const base = (x: Partial<Data> = {}): Data => ({ ...vazio(100000), envelopes: [{ id: 'cofre', nome: 'Cofre', icone: '', cor: '' }], movs: [{ id: 'm', envelopeId: 'cofre', valor: 30000, data: '2027-03-01' }], ...x })
const poupa = { id: 'p', nome: 'Poupança', tipo: 'poupanca' as const, icone: '', cor: '', saldoInicial: 50000 }
describe('dinheiro guardado sai da conta', () => {
  it('vale também para o que foi guardado antes desta versão, sem mudar o total nem o patrimônio', () => {
    const d = base(); expect(naConta(d, 'principal', HOJE)).toBe(70000); expect(nasContas(d, HOJE)).toBe(70000); expect(guardadoTotal(d, HOJE)).toBe(30000)
    expect(saldoTotal(d, HOJE)).toBe(100000); expect(patrimonio(d, HOJE)).toBe(100000); expect(livreAgora(d, HOJE).livre).toBe(70000)
  })
  it('sai da conta escolhida no envelope', () => {
    const d = base(); d.contas.push(poupa); d.envelopes[0].contaId = 'p'
    expect(naConta(d, 'principal', HOJE)).toBe(100000); expect(naConta(d, 'p', HOJE)).toBe(20000)
    d.envelopes[0].contaId = 'sumiu'; expect(guardadoDaConta(d, 'principal', HOJE)).toBe(30000)
  })
  it('poupança é dinheiro guardado: fica fora do saldo do dia a dia e do que está livre', () => {
    const d = base(); d.contas.push(poupa); expect(nasContas(d, HOJE)).toBe(70000); expect(guardadoTotal(d, HOJE)).toBe(80000); expect(livreAgora(d, HOJE).livre).toBe(70000); expect(patrimonio(d, HOJE)).toBe(150000)
  })
  it('cartão e vale nunca guardam; o que se guarda depois de hoje ainda não saiu', () => {
    const d = base(); d.contas.unshift({ ...poupa, id: 'cc', tipo: 'cartao' }, { ...poupa, id: 'vr', tipo: 'vale' }); d.settings.contaPadrao = 'cc'
    expect(guardadoDaConta(d, 'cc', HOJE)).toBe(0); expect(guardadoDaConta(d, 'vr', HOJE)).toBe(0); expect(guardadoDaConta(d, 'principal', HOJE)).toBe(30000); expect(guardadoDaConta(d, 'principal', '2027-02-28')).toBe(0)
  })
  it('pagar com o que está guardado tira da conta só a diferença', () => {
    const d = base({ compromissos: [{ id: 'c', nome: 'Curso', direcao: 'pagar', valor: 40000, inicio: '2027-03-15', repete: 'unica', envelopeId: 'cofre' }] })
    const p = quitar(d, agenda(d, HOJE, '2027-03-31')[0], 40000, 'principal', HOJE); expect(nasContas(p, HOJE)).toBe(60000); expect(guardadoTotal(p, HOJE)).toBe(0)
    expect(linhaDoSaldo(d, 10, {}, HOJE).at(-1)!.saldo).toBe(60000)
    const v = remover(p, 'lancamentos', p.lancamentos[0].id); expect(nasContas(v, HOJE)).toBe(70000)
  })
  it('receber com divisão guarda a parte combinada, e a previsão conta igual', () => {
    const d = base({ compromissos: [{ id: 's', nome: 'Salário', direcao: 'receber', valor: 200000, inicio: '2027-03-15', repete: 'unica' }], divisoes: [{ id: 's:2027-03-15', itens: [{ envelopeId: 'cofre', valor: 50000 }] }] })
    expect(linhaDoSaldo(d, 10, {}, HOJE).at(-1)!.saldo).toBe(220000)
    const r = quitar(d, agenda(d, HOJE, '2027-03-31')[0], 200000, 'principal', HOJE); expect(nasContas(r, HOJE)).toBe(220000); expect(guardadoTotal(r, HOJE)).toBe(80000)
  })
  it('os exemplos não começam no vermelho', () => expect(nasContas(exemplos())).toBeGreaterThan(0))
})
