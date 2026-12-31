import { describe, expect, it } from 'vitest'
import { daCasa, recorde, sequencia, sequenciaDe, tocar, valeEm } from '../lib/rotina'
import { avisosDoBanco, planejarAvisos } from '../lib/avisos'
import { mesAMes, periodo, previsao } from '../lib/analise'
import { linhasDoRecibo } from '../lib/recibo'
import { conquistas } from '../lib/conquistas'
import { exemplos, lerBackup, vazio } from '../lib/padrao'
import type { Data, Habito } from '../lib/types'

const HOJE = '2027-03-17'
const d = (): Data => ({ ...vazio(100000), compromissos: [{ id: 'luz', nome: 'Luz', direcao: 'pagar', valor: 12000, inicio: '2027-03-20', repete: 'mensal' }], cuidados: [{ id: 'c', nome: 'Filtro', icone: '🚰', cada: 30, inicio: HOJE, feitos: ['2027-02-10'] }] }) as Data

describe('rotina', () => {
  it('sequência não quebra antes de o dia acabar', () => { expect(sequencia(['2027-03-15', '2027-03-16'], HOJE)).toBe(2); expect(sequencia(['2027-03-15'], HOJE)).toBe(0); expect(recorde(['2027-01-01', '2027-01-02', '2027-01-03', '2027-03-16'])).toBe(3) })
  it('casa volta depois de tantos dias', () => expect(daCasa(d(), HOJE)[0]).toMatchObject({ quando: '2027-03-12', faltam: -5 }))
})
describe('lembretes', () => {
  const agora = new Date(2027, 2, 17, 8, 0), com = (x: Partial<Data['settings']> = {}) => { const y = d(); return { ...y, settings: { ...y.settings, avisos: { hora: '09:00', antes: 1 }, ...x } } }
  it('lembrete do banco nos horários escolhidos, mesmo com os outros desligados', () => { const x = d(); expect(avisosDoBanco(x, agora)).toEqual([]); x.settings.lembrarBanco = ['12:00', '20:00']; const a = avisosDoBanco(x, new Date(2026, 4, 10, 13), 2); expect(a.map(y => [y.quando.getDate(), y.quando.getHours()])).toEqual([[10, 20], [11, 12], [11, 20]]); expect(new Set(a.map(y => y.id)).size).toBe(3); expect(a[0].extra).toEqual({ ir: 'pluggy' }) })
  it('desligado não agenda nada', () => expect(planejarAvisos(d(), agora)).toEqual([]))
  it('véspera, dia e casa atrasada, em ordem', () => { const a = planejarAvisos(com(), agora, 10); expect(a.map(x => [x.titulo, x.quando.getDate(), x.quando.getHours()])).toEqual([['🚰 Filtro', 17, 9], ['Luz vence amanhã', 19, 9], ['Luz vence hoje', 20, 9]]); expect(new Set(a.map(x => x.id)).size).toBe(3) })
  it('não avisa no passado nem conta paga', () => { const x = com({ resumos: false }); x.lancamentos = [{ id: 'p', criadoEm: '', tipo: 'gasto', valor: 1, data: HOJE, descricao: 'Luz', contaId: 'principal', compromissoId: 'luz', ref: '2027-03-20' }]; expect(planejarAvisos(x, new Date(2027, 2, 17, 10), 10)).toEqual([]) })
  it('com PIN não mostra valores na tela de bloqueio', () => { expect(planejarAvisos(com(), agora, 10).some(a => a.texto.includes('120,00'))).toBe(true); expect(planejarAvisos(com({ pinHash: 'x' }), agora, 10).some(a => /R\$/.test(a.texto))).toBe(false) })
})
describe('insights', () => {
  const x = d(); x.lancamentos = [['2027-03-01', 30000, 'entrada'], ['2027-03-10', 3000, 'gasto'], ['2027-03-16', 6000, 'gasto'], ['2027-02-10', 9000, 'gasto']].map(([data, valor, tipo], i) => ({ id: `${i}`, criadoEm: '', descricao: 'Feira', contaId: 'principal', categoriaId: 'mercado', data, valor, tipo })) as Data['lancamentos']
  it('período', () => expect(periodo(x, 30, HOJE)).toMatchObject({ saiu: 9000, entrou: 30000, sobrou: 21000, guardou: 70, porDia: 300, n: 2, semGasto: 28 }))
  it('mês a mês', () => expect(mesAMes(x, 2, HOJE)).toEqual([{ mes: '2027-02', entrou: 0, saiu: 9000 }, { mes: '2027-03', entrou: 30000, saiu: 9000 }]))
  it('previsão soma o que saiu, as contas e o ritmo', () => expect(previsao(x, HOJE)).toEqual({ saiu: 9000, contas: 12000, ritmo: 4200, total: 25200 }))
})
describe('recibo, conquistas e dados antigos', () => {
  it('recibo respeita valores escondidos', () => { const t = linhasDoRecibo(d(), () => 'R$ ••••', new Date(2027, 2, 17, 9)).map(l => l.t).join('\n'); expect(t).toContain('Luz'); expect(t).not.toMatch(/\d,\d\d/) })
  it('exemplos não dão conquista', () => expect(conquistas(exemplos(HOJE), HOJE).filter(c => c.ganhou)).toEqual([]))
  it('arquivo da versão anterior abre sem perder nada', () => { const velho = exemplos(HOJE), n = lerBackup(JSON.stringify({ ...velho, habitos: undefined, cuidados: undefined })); expect(n.habitos).toEqual([]); expect(n.cuidados).toEqual([]); expect(n.lancamentos).toEqual(velho.lancamentos) })
})
describe('hábitos com dias, vezes e quantidade', () => {
  const h = (x: Partial<Habito>): Habito => ({ id: 'h', nome: 'x', icone: '', dias: [], ...x }) // 17/03/2027 é quarta
  it('folga não quebra a sequência', () => { expect(sequenciaDe(h({ semana: [1, 3, 5], dias: ['2027-03-12', '2027-03-15'] }), HOJE)).toEqual({ n: 2, semanas: false }); expect(sequenciaDe(h({ semana: [1, 3, 5], dias: ['2027-03-12'] }), HOJE).n).toBe(0); expect(valeEm(h({ semana: [1] }), HOJE)).toBe(false) })
  it('tantas vezes por semana conta semanas', () => { const x = h({ vezes: 2, dias: ['2027-03-02', '2027-03-04', '2027-03-08', '2027-03-14', '2027-03-15'] }); expect(sequenciaDe(x, HOJE)).toEqual({ n: 2, semanas: true }); expect(valeEm(x, HOJE)).toBe(true); expect(valeEm({ ...x, dias: [...x.dias, '2027-03-16'] }, HOJE)).toBe(false) })
  it('quantidade soma até a meta e recomeça', () => { let x = h({ meta: 2 }); x = tocar(x, HOJE); expect([x.qtd?.[HOJE], x.dias.length]).toEqual([1, 0]); x = tocar(x, HOJE); expect(x.dias).toEqual([HOJE]); x = tocar(x, HOJE); expect([x.qtd?.[HOJE], x.dias.length]).toEqual([undefined, 0]) })
  it('lembrete no horário do hábito, só nos dias dele', () => { const x = d(); x.settings.avisos = { hora: '09:00', antes: 1 }; x.habitos = [h({ semana: [4], hora: '07:30' })]; const a = planejarAvisos(x, new Date(2027, 2, 17, 8, 0)).filter(y => y.chave.startsWith('habito')); expect(a.map(y => [y.quando.getDate(), y.quando.getHours(), y.quando.getMinutes()])).toEqual([[18, 7, 30]]) })
})
