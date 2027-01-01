import { describe, expect, it } from 'vitest'
import { vazio, lerBackup } from '../lib/padrao'
import type { Data, Ficha, Investimento } from '../lib/types'
import { acabaEm, consumo, custoMensal, gastoNa, humorEDinheiro, idadeEm, proximoAniversario, proximos, revisao, tomar, vezDe } from '../lib/fichas'
import { compararMercados, despensa, estadoDe, guardar, inflacao, porNaLista, precoPor } from '../lib/despensa'
import { aportouNoMes, contraCDI, divisao, estimar, proventos, renderSozinho, resumoIR, uteis } from '../lib/render'
import { comAporte, pontoEm, totalEnvelope } from '../lib/contas'
import { planejarAvisos } from '../lib/avisos'
import { deTexto } from '../lib/anexos'

const H = '2026-12-24', f = (x: Partial<Ficha>): Ficha => ({ id: x.nome ?? 'f', tipo: 'bem', nome: 'x', ...x }), com = (x: Partial<Data>): Data => ({ ...vazio(), ...x })
const g = (data: string, valor: number, x = {}) => ({ id: `${data}${valor}${Math.random()}`, tipo: 'gasto' as const, valor, data, descricao: 'g', contaId: 'carteira', criadoEm: '', ...x })

describe('vida pessoal', () => {
  it('aniversário vira o ano e 29/02 cai em 28/02', () => {
    expect(proximoAniversario('1990-12-24', H)).toBe('2026-12-24'); expect(proximoAniversario('1990-12-23', H)).toBe('2027-12-23')
    expect(proximoAniversario('2000-02-29', H)).toBe('2027-02-28'); expect(proximoAniversario('2000-02-29', '2027-03-01')).toBe('2028-02-29')
    expect(idadeEm('1990-12-24', '2026-12-24')).toBe(36); expect(idadeEm('1904-05-01', '2027-05-01')).toBeUndefined()
  })
  it('remédio: dose desconta da caixa, desfazer devolve e o fim é previsto', () => {
    const r = f({ tipo: 'remedio', horas: ['08:00', '20:00'], resta: 10 })
    expect(acabaEm(r, H)).toBe('2026-12-29'); const a = tomar(r, 1, H); expect([a.resta, a.tomou]).toEqual([9, { [H]: 1 }]); expect(acabaEm(a, H)).toBe('2026-12-29')
    expect(tomar(a, -1, H)).toMatchObject({ resta: 10, tomou: {} }); expect(tomar(r, -1, H)).toBe(r); expect(acabaEm({ ...r, resta: 1 }, H)).toBe(H)
  })
  it('veículo: consumo, custo por mês e a revisão que chegar primeiro', () => {
    const v = f({ tipo: 'veiculo', cadaKm: 3000, cadaMeses: 6, eventos: [{ id: '1', data: '2026-10-25', nome: 'Revisão', km: 1000, valor: 20000 }, { id: '2', data: '2026-11-24', nome: 'Abastecer', km: 2000, litros: 10, valor: 6000 }, { id: '3', data: '2026-12-24', nome: 'Abastecer', km: 2400, litros: 10, valor: 6000 }] })
    expect(consumo(v)).toBe(40); expect(custoMensal(v, H)).toBeGreaterThan(15900); expect(custoMensal(v, H)).toBeLessThan(16300)
    const r = revisao(v, H); expect([r.km, r.faltaKm]).toEqual([4000, 1600]); expect(r.data! < '2027-04-25').toBe(true)
    expect(revisao({ ...v, cadaKm: undefined }, H).data).toBe('2027-04-25'); expect(revisao(f({ tipo: 'veiculo', cadaKm: 100, eventos: [] }), H)).toEqual({})
  })
  it('viagem soma os gastos com a etiqueta, sem diferença de maiúscula ou acento', () => { const d = com({ lancamentos: [g(H, 5000, { tags: ['são luís'] }), g(H, 700)] }); expect(gastoNa(d, f({ tipo: 'viagem', tag: 'Sao Luis' }))).toBe(5000) })
  it('o que vem por aí fica em ordem; garantia vencida some e documento vencido fica', () => {
    const xs = proximos(com({ fichas: [f({ nome: 'TV', ate: '2027-01-10' }), f({ nome: 'Velha', ate: '2026-01-10' }), f({ tipo: 'documento', nome: 'CNH', ate: '2026-12-01' }), f({ tipo: 'pet', nome: 'Rex', eventos: [{ id: 'a', data: '2026-01-05', nome: 'Vacina', volta: '2027-01-05' }] })] }), H)
    expect(xs.map(x => x.nome)).toEqual(['CNH vence', 'Rex: Vacina', 'Garantia de TV acaba'])
  })
  it('lembra do remédio por horário, sem o nome quando há PIN', () => {
    const d = com({ fichas: [f({ tipo: 'remedio', nome: 'Vitamina', horas: ['08:00', '20:00'], tomou: { [H]: 1 } })] }); d.settings.avisos = { hora: '09:00', antes: 1 }; d.settings.resumos = false
    const xs = planejarAvisos(d, new Date(2026, 11, 24, 7)); expect(xs.filter(x => x.titulo === '💊 Vitamina')).toHaveLength(13); d.settings.pinHash = 'x'; expect(JSON.stringify(planejarAvisos(d, new Date(2026, 11, 24, 7)))).not.toContain('💊 Vitamina"')
  })
  it('humor e dinheiro ignoram contas fixas', () => {
    const dias = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'], d = com({ fichas: dias.map(x => f({ id: x, tipo: 'diario', data: x, humor: 1 })), lancamentos: [g('2026-12-01', 4000), g('2026-12-02', 90000, { compromissoId: 'c' })] })
    expect(humorEDinheiro(d, H).ruins).toBe(1000); expect(humorEDinheiro(d, H).bons).toBeUndefined()
  })
  it('rodízio das tarefas', () => { expect(vezDe({ pessoas: ['Ana', 'Leo'], feitos: [H] })).toBe('Leo'); expect(vezDe({ feitos: [] })).toBeUndefined() })
})
describe('mercado e despensa', () => {
  const c = (nome: string, data: string, preco: number, loja?: string) => ({ id: nome + data + loja, nome, data, preco, loja }), item = (nome: string, x = {}) => ({ id: nome, lista: 'mercado' as const, nome, criadoEm: '', ...x })
  it('a compra soma na despensa e o que acabou volta para a lista uma vez só', () => {
    const d = guardar(com({ fichas: [f({ id: 'a', tipo: 'despensa', nome: 'Arroz', qtd: 1, un: 'kg' })] }), [item('arroz', { qtd: 2, un: 'kg' }), item('Leite')]); expect(d.fichas.map(x => [x.nome, x.qtd])).toEqual([['Arroz', 3], ['Leite', 1]])
    expect(estadoDe(f({ qtd: 0 }), H)).toBe('fim'); expect(estadoDe(f({ qtd: 2, ate: '2026-12-26' }), H)).toBe('vence'); expect(despensa(d, H)).toHaveLength(2)
    const r = porNaLista(com({ itens: [item('Café')] }), ['cafe', '2 kg arroz', 'arroz']); expect(r.n).toBe(1); expect(r.d.itens[1]).toMatchObject({ nome: 'arroz', qtd: 2 })
  })
  it('compara mercados só com itens que têm preço nos dois', () => {
    const d = com({ itens: [item('arroz'), item('leite'), item('pão')], compras: [c('arroz', '2026-12-01', 1000, 'A'), c('arroz', '2026-12-02', 800, 'B'), c('leite', '2026-12-01', 500, 'A'), c('leite', '2026-12-02', 600, 'B'), c('pão', '2026-12-02', 100, 'B')] }), r = compararMercados(d, H)
    expect(r.comuns).toHaveLength(2); expect(r.lojas).toEqual([{ nome: 'B', total: 1400 }, { nome: 'A', total: 1500 }]); expect(compararMercados(com({ itens: [item('x')] }), H).lojas).toEqual([])
  })
  it('embalagem e inflação de casa', () => {
    expect(precoPor(1000, 500, 'g')).toEqual({ valor: 2000, por: 'kg' }); expect(precoPor(900, 1, 'l')!.valor).toBe(900); expect(precoPor(0, 1, 'l')).toBeUndefined()
    const r = inflacao(com({ compras: [c('café', '2026-06-01', 1000), c('café', '2026-12-01', 1500), c('sal', '2026-12-01', 200)] }), H); expect(r.xs).toHaveLength(1); expect(r.pct).toBeCloseTo(50)
  })
})
describe('investimentos', () => {
  const inv = (x: Partial<Investimento> = {}): Investimento => ({ id: 'i', nome: 'CDB', tipo: 'cdb', cdi: 100, hist: [{ data: '2026-10-01', aplicado: 100000, atual: 100000 }], ...x })
  it('CDB sobe sozinho nos dias úteis e refazer a conta não acumula', () => {
    const a = estimar(inv(), 12, H), n = uteis('2026-10-01', H); expect(pontoEm(a, H).atual).toBe(Math.round(100000 * 1.12 ** (n / 252))); expect(a.hist.map(h => h.data)).toEqual(['2026-10-01', '2026-10-31', '2026-11-30', H])
    expect(estimar(a, 12, H)).toBe(a); expect(estimar(inv({ cdi: undefined }), 12, H).hist).toHaveLength(1); expect(uteis('2026-12-24', '2026-12-28')).toBe(1)
  })
  it('aporte no dia estimado vira ponto de verdade', () => { const a = comAporte(estimar(inv(), 12, H), H, 50000), b = estimar(a, 12, '2027-01-05'); expect(a.hist.at(-1)!.auto).toBeUndefined(); expect(pontoEm(b, '2027-01-05').aplicado).toBe(150000); expect(pontoEm(b, '2027-01-05').atual).toBeGreaterThan(150000) })
  it('sem o CDI nada muda; com ele, só os marcados', () => { const d = com({ investimentos: [inv(), inv({ id: 'j', cdi: undefined })] }); expect(renderSozinho(d, H)).toBe(d); const e = renderSozinho({ ...d, settings: { ...d.settings, taxas: { cdi: 12 } } }, H); expect(e.investimentos[1]).toBe(d.investimentos[1]) })
  it('rendimento ao ano desconta o aporte', () => { const d = com({ investimentos: [inv({ hist: [{ data: '2025-12-24', aplicado: 100000, atual: 100000 }, { data: '2026-06-24', aplicado: 200000, atual: 210000 }, { data: H, aplicado: 200000, atual: 220500 }] })] }); expect(contraCDI(d, H).ano).toBeCloseTo(10.25, 1) })
  it('divisão, meta de aporte, proventos e envelope investido', () => {
    const d = com({ investimentos: [inv({ envelopeId: 'e' })], movs: [{ id: 'm', envelopeId: 'e', valor: 3000, data: H }], lancamentos: [{ ...g(H, 5000), tipo: 'transferencia', investimentoId: 'i' }, { ...g(H, 700), tipo: 'entrada', proventoDe: 'i' }] }); d.settings.alvos = { cdb: 60, acoes: 40 }
    expect(totalEnvelope(d, 'e')).toBe(103000); expect(aportouNoMes(d, '2026-12')).toBe(5000); expect(proventos(d, 12, H).at(-1)).toEqual({ mes: '2026-12', v: 700 }); expect(divisao(d).map(x => [x.t, x.falta, x.fora])).toEqual([['cdb', -40000, true], ['acoes', 40000, true]])
    const r = resumoIR(d, 2026); expect(r.bens[0]).toMatchObject({ antes: 0, fim: 100000 }); expect(r.proventos).toEqual([{ nome: 'CDB', valor: 700 }]); expect(r.recebidos).toEqual([])
  })
})
it('backup com fotos: elas não entram nos dados e só foto ou PDF é aceito', () => {
  expect('anexos' in lerBackup(JSON.stringify({ ...vazio(), anexos: { a: 'x' } }))).toBe(false); expect(lerBackup(JSON.stringify({ ...vazio(), fichas: undefined })).fichas).toEqual([])
  expect(deTexto('data:image/jpeg;base64,AAAA')?.type).toBe('image/jpeg'); expect(deTexto('data:text/html;base64,AAAA')).toBeNull(); expect(deTexto('data:image/svg+xml;base64,AAAA')).toBeNull()
})
