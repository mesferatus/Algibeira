import { describe, expect, it } from 'vitest'
import { entrouNoMes, gastoAte, orcamento, porCategoria, saldoConta, veioDeAntes } from '../lib/contas'
import { chaveLugar } from '../lib/analise'
import { adivinharCategoria } from '../lib/frase'
import { carimbar, restaurar } from '../lib/store'
import { remover } from '../lib/remover'
import { planejarAvisos } from '../lib/avisos'
import { valePorDia } from '../lib/planejar'
import { vazio } from '../lib/padrao'
import type { Data, Lancamento } from '../lib/types'

const l = (id: string, data: string, valor: number, x: Partial<Lancamento> = {}): Lancamento => ({ id, data, valor, tipo: 'gasto', descricao: id, contaId: 'principal', criadoEm: '', ...x })
const com = (ls: Lancamento[], x: Partial<Data> = {}): Data => ({ ...vazio(100000), lancamentos: ls, ...x })

describe('reembolso', () => {
  const d = com([l('g', '2027-03-02', 10000, { categoriaId: 'saude' }), l('r', '2027-03-20', 6000, { tipo: 'entrada', reembolsoDe: 'g' })])
  it('abate da categoria, não vira renda, e o saldo continua certo', () => { expect(porCategoria(d, '2027-03')[0].total).toBe(4000); expect(entrouNoMes(d, '2027-03')).toBe(0); expect(saldoConta(d, 'principal', '2027-03-31')).toBe(96000) })
  it('o que passar do gasto conta como entrada', () => { const x = com([l('g', '2027-03-02', 10000), l('r', '2027-03-20', 12500, { tipo: 'entrada', reembolsoDe: 'g' })]); expect([gastoAte(x, '2027-03'), entrouNoMes(x, '2027-03')]).toEqual([0, 2500]) })
  it('gasto apagado: o reembolso vira entrada comum', () => expect(entrouNoMes(com([l('r', '2027-03-20', 6000, { tipo: 'entrada', reembolsoDe: 'sumiu' })]), '2027-03')).toBe(6000))
})
describe('orçamento', () => {
  const base = (x: object) => { const d = com([l('a', '2027-02-10', 7000, { categoriaId: 'lazer' }), l('b', '2027-03-10', 2000, { categoriaId: 'lazer' })]); d.categorias = d.categorias.map(c => c.id === 'lazer' ? { ...c, orcamento: 10000, ...x } : c); return d }
  it('sobra passa para o mês seguinte só se a pessoa ligar', () => { expect(orcamento(base({}), '2027-03').itens[0].limite).toBe(10000); expect(orcamento(base({ acumula: '2027-02' }), '2027-03').itens[0]).toMatchObject({ limite: 13000, veio: 3000, resta: 11000 }) })
  it('estouro diminui o próximo', () => { const d = base({ acumula: '2027-02', orcamento: 5000 }); expect(veioDeAntes(d, d.categorias.find(c => c.id === 'lazer')!, '2027-03')).toBe(-2000) })
  it('subcategoria com limite próprio não soma duas vezes no total', () => { const d = base({}); d.categorias.push({ id: 'bar', nome: 'Bar', icone: '', cor: '', tipo: 'gasto', pai: 'lazer', orcamento: 1000 }); d.lancamentos = [...d.lancamentos, l('c', '2027-03-11', 1500, { categoriaId: 'bar' })]; const o = orcamento(d, '2027-03'); expect(o.limite).toBe(10000); expect(o.subs[0]).toMatchObject({ usado: 1500, nivel: 'passou' }); expect(o.itens[0].usado).toBe(3500) })
  it('avisa no dia seguinte ao gasto que passou, e não de novo', () => {
    const d = base({ orcamento: 1500 }); d.settings.avisos = { hora: '09:00', antes: 1 }; const v = (dia: number, h = 8) => planejarAvisos(d, new Date(2027, 2, dia, h)).filter(a => a.chave.startsWith('orc:'))
    expect(v(10, 20)[0].quando.getDate()).toBe(11); expect(v(12)).toEqual([])
  })
})
describe('lugares e categorias', () => {
  it('junta nomes parecidos', () => { expect(new Set(['Uber', 'uber viagem', 'UBER *TRIP 1234', 'Uber 02'].map(chaveLugar)).size).toBe(1); expect(chaveLugar('Padaria do Zé')).not.toBe(chaveLugar('Padaria da Ana')); expect(chaveLugar('99')).toBe('99') })
  it('aprende com a sua correção', () => { const d = com([l('a', '2027-03-01', 1, { descricao: 'Padaria do Zé', categoriaId: 'lazer' })]); expect(adivinharCategoria(d, 'PADARIA DO ZE 02', 'gasto', 'PADARIA DO ZE 02')).toBe('lazer') })
})
it('lixeira traz de volta o gasto com o que saiu do envelope', () => {
  const d = com([l('a', '2027-03-01', 500)], { envelopes: [{ id: 'e', nome: 'E', icone: '', cor: '' }], movs: [{ id: 'm', envelopeId: 'e', valor: -500, data: '2027-03-01', lancId: 'a' }] })
  const n = carimbar(d, remover(d, 'lancamentos', 'a'), '2027-03-02T10:00:00.000Z'); expect(n.lixeira).toHaveLength(1); expect(n.apagados.map(x => x.id).sort()).toEqual(['a', 'm'])
  const v = restaurar(n, n.lixeira![0]); expect([v.lancamentos.length, v.movs.length, v.lixeira!.length, v.apagados.length]).toEqual([1, 1, 0, 0])
})
it('vale: quanto por dia até a recarga', () => {
  const d = com([]); d.contas.push({ id: 'vr', nome: 'VR', tipo: 'vale', icone: '', cor: '', saldoInicial: 30000 }); d.compromissos = [{ id: 'x', nome: 'Recarga', direcao: 'receber', valor: 60000, inicio: '2027-03-20', repete: 'mensal', contaId: 'vr' }]
  expect(valePorDia(d, '2027-03-10')[0]).toMatchObject({ certo: true, porDia: 3000, ate: '2027-03-20' })
})
it('dez anos de lançamentos: um mês sai rápido', () => {
  const d = com(Array.from({ length: 20000 }, (_, i) => l(`${i}`, `20${17 + (i % 10)}-${String(i % 12 + 1).padStart(2, '0')}-10`, 100, { categoriaId: 'lazer' }))); porCategoria(d, '2020-01'); const t = performance.now(); for (let i = 0; i < 200; i++) porCategoria(d, '2020-01'); expect(performance.now() - t).toBeLessThan(400)
})
