import { describe, expect, it } from 'vitest'
import { brl, lerDigitos, soNumero } from '../lib/dinheiro'
import { exemplos, lerBackup, semExemplos, vazio } from '../lib/padrao'
import { carimbar } from '../lib/store'
import { remover } from '../lib/remover'
import { COLECOES, type Data } from '../lib/types'

const limpa = (s: string) => s.replace(/\s/g, ' ')
describe('dinheiro', () => {
  it('mostra e lê em centavos', () => {
    expect(limpa(brl(123456))).toBe('R$ 1.234,56'); expect(soNumero(5)).toBe('0,05'); expect(lerDigitos('1.234,56')).toBe(123456); expect(lerDigitos('')).toBe(0)
  })
})
describe('exemplos', () => {
  it('nascem coerentes em qualquer dia do ano', () => {
    for (const h of ['2027-01-01', '2027-02-28', '2028-02-29', '2027-12-31']) {
      const d = exemplos(h); expect(() => lerBackup(JSON.stringify(d))).not.toThrow()
      expect(d.lancamentos.every(l => l.data <= h && Number.isInteger(l.valor))).toBe(true)
    }
  })
  it('somem inteiros, e o que foi criado por cima fica numa conta que existe', () => {
    const d = exemplos('2027-03-10'); d.lancamentos.push({ id: 'meu', tipo: 'gasto', valor: 100, data: '2027-03-10', descricao: 'meu', contaId: 'ex-corrente', criadoEm: '' })
    const x = semExemplos(d)
    expect(x.lancamentos.map(l => l.id)).toEqual(['meu']); expect(x.contas.some(c => c.id === x.lancamentos[0].contaId)).toBe(true)
    expect(x.envelopes.length + x.compromissos.length + x.itens.length + x.investimentos.length + x.movs.length + x.divisoes.length).toBe(0)
  })
})
describe('backup', () => {
  it('ida e volta sem perder nada', () => { const d = exemplos(); expect(lerBackup(JSON.stringify(d))).toEqual(JSON.parse(JSON.stringify(d))) })
  it('recusa arquivo de outra coisa, lista estragada e valor quebrado', () => {
    for (const t of ['oi', 'null', '{}', '[]', JSON.stringify({ ...vazio(), envelopes: {} }), JSON.stringify({ ...vazio(), itens: [null] }), JSON.stringify({ ...vazio(), lancamentos: [{ id: 'a', valor: 1.5, data: '2027-01-01' }] })]) expect(() => lerBackup(t)).toThrow()
  })
  it('completa partes que faltam num arquivo antigo', () => { const d: Partial<Data> = vazio(); delete d.envelopes; expect(lerBackup(JSON.stringify(d)).envelopes).toEqual([]) })
})
describe('mudanças', () => {
  it('carimba só o que mudou e anota o que sumiu', () => {
    const a = exemplos('2027-03-10'), b = { ...a, envelopes: a.envelopes.slice(1).map((e, i) => i ? e : { ...e, nome: 'Novo' }) }, x = carimbar(a, b, 'T')
    expect(x.envelopes.map(e => e.editadoEm)).toEqual(['T', undefined]); expect(x.apagados[0]).toEqual({ id: a.envelopes[0].id, at: 'T' }); expect(x.itens).toBe(a.itens)
  })
  it('apagar um envelope não deixa sobra em lugar nenhum', () => {
    const x = remover(exemplos('2027-03-10'), 'envelopes', 'ex-e-cartao'), txt = JSON.stringify(COLECOES.map(c => x[c]))
    expect(txt).not.toContain('ex-e-cartao')
  })
})
