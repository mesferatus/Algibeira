import { describe, expect, it } from 'vitest'
import { vazio } from '../lib/padrao'
import { emAberto, noEnvelope } from '../lib/contas'
import { acompanhar, dizerFatura, fecharPagas, ligarCofres, proximaFatura, seguirCofres, umaReserva } from '../lib/reservas'
import { apelidar, apelidoDe, lerApelidos, nomesDeFabrica } from '../lib/apelidos'
import { aplicar, conversar } from '../lib/conversa'
import { preparar } from '../lib/extrato'
import type { Banco } from '../lib/banco'
import type { Data, Lancamento } from '../lib/types'

const HOJE = '2027-03-05', l = (id: string, x: Partial<Lancamento>): Lancamento => ({ id, tipo: 'gasto', valor: 1000, data: '2027-03-01', descricao: id, contaId: 'cc', criadoEm: '2027-03-01', fit: `pg:${id}`, ...x })
function base(): Data {
  const d = vazio(0)
  d.contas = [{ id: 'cc', nome: 'Conta', tipo: 'corrente', icone: '🏦', cor: '#fff', saldoInicial: 100000 }, { id: 'k', nome: 'Cartão', tipo: 'cartao', icone: '💳', cor: '#fff', saldoInicial: 0 }, { id: 'cof', nome: 'Cofrinhos', tipo: 'poupanca', icone: '🐷', cor: '#fff', saldoInicial: 90000 }]
  d.envelopes = [{ id: 'e1', nome: 'Cartão março', icone: '💳', cor: '#fff', meta: 50000 }, { id: 'e2', nome: 'Cartão abril', icone: '💳', cor: '#fff', meta: 60000 }, { id: 'e3', nome: 'Viagem', icone: '✈️', cor: '#fff' }]
  d.movs = [{ id: 'm1', envelopeId: 'e1', valor: 20000, data: '2027-02-01' }, { id: 'm2', envelopeId: 'e2', valor: 5000, data: '2027-02-01' }]
  const f = (id: string, valor: number, inicio: string, envelopeId: string) => ({ id, nome: id, direcao: 'pagar' as const, valor, inicio, repete: 'unica' as const, cartaoId: 'k', envelopeId })
  d.compromissos = [f('f3', 50000, '2027-03-10', 'e1'), f('f4', 60000, '2027-04-10', 'e2')]
  d.lancamentos = [l('p2', { tipo: 'transferencia', paraContaId: 'k', valor: 70000, data: '2027-02-05' }), l('p3', { tipo: 'transferencia', paraContaId: 'k', valor: 50300, data: '2027-03-01' }), l('c1', { contaId: 'k', valor: 3000, data: '2027-02-10' }), l('c2', { contaId: 'k', valor: 900, data: '2027-02-20' }), l('c0', { contaId: 'k', valor: 8000, data: '2027-02-02' })]
  return d
}
describe('reserva do cartão', () => {
  it('as duas viram uma só, com o nome do cartão e o dinheiro das duas', () => {
    const d = umaReserva(base()); expect(d.envelopes.map(e => e.nome)).toEqual(['Cartão', 'Viagem']); expect(noEnvelope(d, 'e1')).toBe(25000); expect(d.compromissos.every(c => c.envelopeId === 'e1')).toBe(true); expect(umaReserva(d)).toBe(d)
  })
  it('pagamento de valor parecido fecha a fatura, e a próxima pergunta quanto já tem', () => {
    const d = fecharPagas(umaReserva(base()), HOJE); expect(d.lancamentos.find(x => x.id === 'p3')).toMatchObject({ compromissoId: 'f3', ref: '2027-03-10' }); expect(d.lancamentos.find(x => x.id === 'p2')!.compromissoId).toBeUndefined(); expect(emAberto(d, 60, HOJE).map(v => v.c.id)).toEqual(['f4'])
    const p = proximaFatura(d, HOJE)!; expect([p.v.c.id, p.palpite]).toEqual(['f4', 3900]); expect(noEnvelope(d, 'e1')).toBe(25000)
    const e = dizerFatura(d, p.v.c, 3900, HOJE); expect(e.compromissos.find(c => c.id === 'f4')!.valor).toBe(3900); expect(proximaFatura(e, HOJE)).toBeUndefined(); expect(e.envelopes[0].meta).toBe(3900)
    const mais1 = acompanhar({ ...e, lancamentos: [...e.lancamentos, l('novo', { contaId: 'k', valor: 11000, data: '2027-03-06' })] }, '2027-03-06'); expect(mais1.compromissos.find(c => c.id === 'f4')!.valor).toBe(14900); expect(acompanhar(mais1, '2027-03-06')).toBe(mais1)
  })
  it('pagamento de outro valor não fecha nada', () => { const d = base(); d.lancamentos[1].valor = 40000; expect(fecharPagas(d, HOJE)).toBe(d) })
})
it('reserva segue o cofrinho ligado, sem desfazer o que foi guardado no app', () => {
  const b = (v: number): Banco => ({ id: '', segredo: '', itens: [], desde: '', linhas: [], vistos: [], contas: [{ id: 'inv:cofre:x', item: 'x', nome: 'Cofrinhos', cartao: false, para: 'cof', partes: [{ id: 'a', v }, { id: 'b', v: 1000 }] }] })
  let d = ligarCofres(umaReserva(base()), b(40000), { a: 'e1', b: 'e3' }, HOJE); expect([noEnvelope(d, 'e1'), noEnvelope(d, 'e3')]).toEqual([40000, 1000]); expect(seguirCofres(d, b(40000), HOJE)).toBe(d)
  d = { ...d, movs: [...d.movs, { id: 'app', envelopeId: 'e1', valor: 500, data: HOJE }] }; expect(seguirCofres(d, b(40000), HOJE)).toBe(d)
  d = seguirCofres(d, b(40510), HOJE); expect(noEnvelope(d, 'e1')).toBe(40510); expect(d.movs.filter(m => m.id === 'cofre:e1')).toHaveLength(1)
  expect(seguirCofres(d, { ...b(1), contas: [] }, HOJE)).toBe(d)
})
describe('nomes do banco', () => {
  const com = () => { const d = base(); d.lancamentos = [l('1', { descricao: 'Pix QR Code MAREE INSTITUICAO' }), l('2', { descricao: 'Compra débito Sol 2', categoriaId: 'outros' }), l('3', { descricao: 'Compra débito Sol 2' }), l('4', { descricao: 'Boleto PJBANK', compromissoId: 'x' })]; return d }
  it('de fábrica: no que já existe e no que chega', () => {
    const r = nomesDeFabrica(com()); expect(r.n).toBe(1); expect(r.d.lancamentos[0]).toMatchObject({ descricao: 'Shopee', categoriaId: 'compras' }); expect(nomesDeFabrica(r.d).n).toBe(0)
    expect(preparar(base(), [{ data: HOJE, valor: -3000, descricao: 'Pagamento de boleto PJBANK PAGAMENTOS', fit: 'pg:z' }], 'cc', { pronto: true })[0]).toMatchObject({ descricao: 'Condomínio', categoriaId: 'casa' })
  })
  it('conta para o Gibi: troca os de antes e os próximos', () => {
    const d = com(), r = conversar(d, 'Sol 2 é uma padaria', String, HOJE); expect(r.acoes).toEqual([{ t: 'apelido', a: { de: 'sol', nome: undefined, cat: 'mercado' } }])
    const e = aplicar(d, r.acoes!, HOJE); expect(e.lancamentos.slice(1, 3).map(x => [x.descricao, x.categoriaId])).toEqual([['Compra débito Sol 2', 'mercado'], ['Compra débito Sol 2', 'mercado']]); expect(apelidoDe(e, 'Compra débito SOL 3')).toEqual({ nome: 'Compra débito SOL 3', cat: 'mercado' })
    expect(lerApelidos(d, 'Sol é a Loja Azul')).toEqual([{ de: 'sol', nome: 'Loja Azul', cat: 'compras' }]); expect(lerApelidos(d, 'hoje é sexta')).toEqual([]); expect(lerApelidos(d, 'gastei 20 no sol')).toEqual([])
    expect(apelidar(d, { de: 'sol', nome: 'X' }).lancamentos[1].categoriaId).toBe('outros')
  })
})
