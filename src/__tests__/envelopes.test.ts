import { describe, expect, it } from 'vitest'
import type { Compra, Data, Envelope } from '../lib/types'
import { envelopesVivos, quandoBate, rendeuNoMes } from '../lib/contas'
import { conhecidos, precosDe, secoesDe, separarLista } from '../lib/mercado'
import { planejarAvisos } from '../lib/avisos'
import { vazio } from '../lib/padrao'

const e: Envelope = { id: 'e', nome: 'Reserva', icone: '', cor: '', meta: 100000 }
const com = (movs: [string, number][], x: Partial<Envelope> = {}): Data => ({ ...vazio(0), envelopes: [{ ...e, ...x }], movs: movs.map(([data, valor], i) => ({ id: `${i}`, envelopeId: 'e', data, valor })) })
describe('envelopes', () => {
  it('prevê o mês da meta pelo ritmo', () => {
    expect(quandoBate(com([['2027-01-10', 10000], ['2027-02-10', 10000], ['2027-03-10', 10000]]), e, '2027-03-11')).toBe('2027-07')
    expect(quandoBate(com([['2027-03-01', 5000], ['2027-03-05', -5000]]), e, '2027-03-11')).toBeNull(); expect(quandoBate(com([]), e, '2027-03-11')).toBeNull()
  })
  it('ordem escolhida e arquivados fora', () => { const d = com([]); d.envelopes = [{ ...e, id: 'a', ordem: 1 }, { ...e, id: 'b', ordem: 0 }, { ...e, id: 'c', arquivado: true }]; expect(envelopesVivos(d).map(x => x.id)).toEqual(['b', 'a']) })
})
it('rendimento do mês não conta o aporte como ganho', () => {
  const i = { id: 'i', nome: 'CDB', tipo: 'cdb' as const, hist: [{ data: '2027-02-20', aplicado: 100000, atual: 101000 }, { data: '2027-03-15', aplicado: 150000, atual: 152000 }] }
  expect(rendeuNoMes(i, '2027-03')).toBe(1000); expect(rendeuNoMes(i, '2027-04')).toBeNull(); expect(rendeuNoMes(i, '2027-02')).toBeNull()
})
describe('mercado', () => {
  it('lista colada vira itens', () => expect(separarLista('Mercado:\n- 2 kg de arroz\n• leite\n✅ pão, café\n[x] ovo\n3. batata 1,5 kg\n\n')).toEqual(['2 kg de arroz', 'leite', 'pão', 'café', 'ovo', 'batata 1,5 kg']))
  const c = (nome: string, preco: number, loja: string, data: string): Compra => ({ id: nome + data, nome, preco, loja, data })
  it('histórico de preço e loja mais barata', () => { const xs = [c('Leite', 500, 'A', '2027-01-01'), c('leite', 450, 'B', '2027-02-01'), c('Leite', 600, 'A', '2027-03-01'), c('Pão', 1, 'A', '2027-03-01')]; const p = precosDe(xs, 'LEITE'); expect(p.xs.map(x => x.preco)).toEqual([600, 450, 500]); expect(p.lojas.map(x => x.loja)).toEqual(['B', 'A']); expect(conhecidos(xs)[0]).toBe('Leite') })
  it('seções na ordem da pessoa, sem perder nenhuma', () => { const xs = secoesDe([{ nome: 'Congelados', icone: '🧊' }, { nome: 'Pets', icone: '🐾' }]).map(s => s.nome); expect(xs.slice(0, 2)).toEqual(['Congelados', 'Pets']); expect(new Set(xs).size).toBe(11) })
})
it('três avisos no mesmo horário viram um', () => {
  const d = vazio(0); d.settings.avisos = { hora: '09:00', antes: 0 }; d.itens = ['a', 'b', 'c'].map(id => ({ id, nome: id, lista: 'urgentes' as const, criadoEm: '2027-03-01', prazo: '2027-03-12' }))
  const xs = planejarAvisos(d, new Date(2027, 2, 11, 12)); expect(xs).toHaveLength(1); expect(xs[0].titulo).toBe('3 lembretes para hoje')
})
