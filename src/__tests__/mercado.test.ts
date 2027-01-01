import { describe, expect, it } from 'vitest'
import { esfriando, lerItem, secaoDe, sugestoes, totalLista } from '../lib/mercado'

const it0 = { id: 'x', lista: 'mercado' as const, criadoEm: '2027-03-01T12:00:00Z' }
describe('lista de mercado', () => {
  it('entende quantidade e unidade no texto', () => {
    expect(lerItem('2 kg de batata')).toEqual({ qtd: 2, un: 'kg', nome: 'batata' })
    expect(lerItem('1,5 l leite')).toEqual({ qtd: 1.5, un: 'l', nome: 'leite' })
    expect(lerItem('3 sabonete')).toEqual({ qtd: 3, un: 'un', nome: 'sabonete' })
    expect(lerItem(' café ')).toEqual({ nome: 'café' })
    expect(lerItem('2 limões')).toEqual({ qtd: 2, un: 'un', nome: 'limões' })
  })
  it('separa por seção, sem acento e com a expressão mais longa', () => {
    expect([secaoDe('Maçãs'), secaoDe('Água'), secaoDe('Água sanitária'), secaoDe('Pão de forma'), secaoDe('Parafuso')]).toEqual(['Hortifruti', 'Bebidas', 'Limpeza', 'Padaria', 'Outros'])
  })
  it('soma preço × quantidade, com gramas valendo pela embalagem', () => {
    expect(totalLista([{ ...it0, nome: 'a', preco: 500, qtd: 1.5, un: 'kg' }, { ...it0, nome: 'b', preco: 300, qtd: 500, un: 'g' }, { ...it0, nome: 'c' }])).toBe(1050)
  })
  it('sugere o que costuma acabar, menos o que já está na lista', () => {
    const cs = ['2027-01-01', '2027-01-16', '2027-01-31'].map((data, i) => ({ id: String(i), nome: 'Café', data, preco: 1, secao: 'Mercearia' }))
    expect(sugestoes(cs, [], '2027-02-14')).toEqual([{ nome: 'Café', cada: 15, faz: 14 }])
    expect(sugestoes(cs, [], '2027-02-05')).toEqual([])
    expect(sugestoes(cs, [{ ...it0, nome: 'cafe' }], '2027-02-20')).toEqual([])
  })
  it('desejo esfria em 30 dias', () => { expect(esfriando({ ...it0, nome: 'x' }, '2027-03-11')).toBe(20); expect(esfriando({ ...it0, nome: 'x' }, '2027-05-11')).toBe(0) })
})
