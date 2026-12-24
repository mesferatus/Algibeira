import { describe, expect, it } from 'vitest'
import { vazio } from '../lib/padrao'
import { comprarEnfeite, emHoras, estadoDesafio, juntou52, missoes, moedinhas, premios } from '../lib/jogo'
import { fazerXlsx, folhas, serial } from '../lib/planilha'
import { gerarIcs } from '../lib/agendaIcs'
import { retrospectiva } from '../lib/retro'
import { resumoFalado } from '../lib/resumo'
import { contraste, temaVars } from '../lib/tema'
import { juntarAparelhos } from '../lib/juntarAparelhos'
import { planejarAvisos } from '../lib/avisos'
import { brl } from '../lib/dinheiro'
import type { Data, Lancamento } from '../lib/types'

const l = (data: string, valor: number, x: Partial<Lancamento> = {}): Lancamento => ({ id: `${data}-${valor}-${x.tipo ?? 'g'}-${x.descricao ?? ''}`, tipo: 'gasto', valor, data, descricao: 'Padaria', categoriaId: 'comida', contaId: 'principal', criadoEm: `${data}T10:00:00.000Z`, ...x })
const com = (ls: Lancamento[], x: Partial<Data> = {}): Data => ({ ...vazio(), ...x, lancamentos: ls })

describe('missões, desafios e prêmios', () => {
  it('são três missões, iguais a semana toda, e trocam na segunda', () => {
    const d = vazio(), ids = (h: string) => missoes(d, h).map(m => m.id).join()
    expect(missoes(d, '2026-12-23')).toHaveLength(3); expect(new Set(missoes(d, '2026-12-23').map(m => m.id)).size).toBe(3)
    expect(ids('2026-12-21')).toBe(ids('2026-12-27')); expect(ids('2026-12-27')).not.toBe(ids('2026-12-28'))
  })
  it('anotar em 5 dias paga uma vez só', () => {
    const d = com(['21', '22', '23', '24', '25'].map(x => l(`2026-12-${x}`, 500))), p = premios(d, '2026-12-25').find(x => x.id.endsWith(':anotar'))!
    expect(p.pts).toBe(20); d.settings.premios = [p.id]; expect(premios(d, '2026-12-25').some(x => x.id === p.id)).toBe(false)
  })
  it('app vazio e exemplos não ganham nada', () => {
    expect(premios(vazio(), '2026-12-25')).toEqual([])
    expect(premios(com(['21', '22', '23', '24', '25'].map(x => l(`2026-12-${x}`, 500, { exemplo: true }))), '2026-12-25')).toEqual([])
  })
  it('mês no azul vale pontos; no vermelho, não', () => {
    const azul = com([l('2026-11-05', 100000, { tipo: 'entrada', categoriaId: 'salario' }), l('2026-11-08', 40000)]), verm = com([l('2026-11-05', 1000, { tipo: 'entrada', categoriaId: 'salario' }), l('2026-11-08', 40000)])
    expect(premios(azul, '2026-12-02').map(p => p.id)).toContain('azul:2026-11'); expect(premios(verm, '2026-12-02').map(p => p.id)).not.toContain('azul:2026-11')
  })
  it('delivery quebra o desafio, mercado não, e só acaba depois do último dia', () => {
    const x = { tipo: 'delivery', inicio: '2026-12-01' } as const
    expect(estadoDesafio(com([l('2026-12-03', 5000, { descricao: 'iFood pizza' })]), x, '2026-12-04').quebrou?.descricao).toBe('iFood pizza')
    const ok = com([l('2026-12-03', 5000, { descricao: 'Mercado', categoriaId: 'mercado' }), l('2026-12-08', 5000, { categoriaId: 'delivery' })])
    expect(estadoDesafio(ok, x, '2026-12-07').acabou).toBe(false); expect(estadoDesafio(ok, x, '2026-12-08').acabou).toBe(true)
  })
  it('52 semanas soma 1 + 2 + … + 52 e desconta o que já havia no envelope', () => {
    expect(juntou52(100, 52)).toBe(137800)
    const d = com([], { envelopes: [{ id: 'e', nome: 'Reserva', icone: '🛟', cor: '#fff' }], movs: [{ id: 'm', envelopeId: 'e', valor: 5200, data: '2026-12-01' }] })
    expect(estadoDesafio(d, { tipo: 'semanas52', inicio: '2026-12-01', envelopeId: 'e', passo: 100, base: 5000 }, '2026-12-09')).toMatchObject({ semana: 2, falta: 100, acabou: false })
  })
})
describe('lojinha e horas de trabalho', () => {
  it('compra com moedinhas sem baixar os pontos', () => {
    const d = vazio(); d.settings.gibiXp = 30; const n = comprarEnfeite(d, 'm-planta')
    expect(n.settings.gibiXp).toBe(30); expect(moedinhas(n)).toBe(15); expect(n.settings.quarto?.mesa).toBe('m-planta'); expect(comprarEnfeite(n, 'b-gato')).toBe(n); expect(comprarEnfeite(n, 'm-planta')).toBe(n)
  })
  it('dois aparelhos: enfeites e prêmios somam', () => {
    const a = vazio(), b = vazio(); a.settings.loja = ['m-planta']; b.settings.loja = ['b-gato']; a.settings.premios = ['x']; b.settings.premios = ['y']
    const n = juntarAparelhos(a, b); expect([...n.settings.loja!].sort()).toEqual(['b-gato', 'm-planta']); expect([...n.settings.premios!].sort()).toEqual(['x', 'y'])
  })
  it('calcula horas pelo salário', () => {
    const d = com([], { compromissos: [{ id: 's', nome: 'Salário', direcao: 'receber', valor: 200000, inicio: '2026-01-05', repete: 'mensal' }] }); expect(emHoras(d, 10000)).toBeUndefined()
    d.settings.horasMes = 200; expect(emHoras(d, 10000)).toBe('10 horas de trabalho'); expect(emHoras(d, 1500)).toBe('1,5 horas de trabalho'); expect(emHoras(d, 500)).toBe('30 min de trabalho')
  })
})
describe('o que sai do app', () => {
  const d = com([l('2026-12-10', 1234, { descricao: 'Pão & <café>' }), l('2026-12-05', 300000, { tipo: 'entrada', descricao: 'Salário', categoriaId: 'salario' })], { compromissos: [{ id: 'luz', nome: 'Luz, água; gás', direcao: 'pagar', valor: 9000, inicio: '2026-12-28', repete: 'mensal' }] })
  it('datas do Excel', () => { expect(serial('1900-03-01')).toBe(61); expect(serial('2026-12-24')).toBe(46380) })
  it('planilha é um zip com o texto protegido e valores negativos nos gastos', async () => {
    const t = await fazerXlsx(folhas(d, '2026-12-24')).text()
    expect(t.startsWith('PK')).toBe(true); expect(t).toContain('Pão &amp; &lt;café&gt;'); expect(t).toContain('<v>-12.34</v>'); expect(t).toContain('sheet name="Contas fixas"')
  })
  it('agenda não leva o valor sem pedir, protege vírgulas e quebra linhas longas', () => {
    const s = gerarIcs(d, {}, new Date('2026-12-24T12:00:00Z'), '2026-12-24')
    expect(s).toContain('SUMMARY:💸 Luz\\, água\\; gás'); expect(s).not.toContain('90,00'); expect(s).toContain('DTSTART;VALUE=DATE:20261228\r\nDTEND;VALUE=DATE:20261229')
    expect(gerarIcs(d, { valores: true }, new Date(), '2026-12-24')).toContain('90\\,00'); expect(s.split('\r\n').every(x => new TextEncoder().encode(x).length <= 75)).toBe(true)
  })
  it('retrospectiva soma o ano', () => { const r = retrospectiva(d, 2026, '2026-12-24'); expect(r).toMatchObject({ entrou: 300000, saiu: 1234, azuis: 1, meses: 1 }); expect(r.melhor.mes).toBe('2026-12') })
  it('a voz não diz valores no modo escondido', () => {
    const h = new Date('2026-12-24T10:00:00'); expect(resumoFalado(d, brl, h)).toMatch(/reais/); d.settings.discreto = true; expect(resumoFalado(d, () => 'R$ ••••', h)).not.toMatch(/reais|•/); d.settings.discreto = undefined
  })
  it('pergunta da noite pula o dia que já tem gasto', () => {
    const x = com([l('2026-12-24', 500)]); x.settings.avisos = { hora: '09:00', antes: 1, noite: '20:30' }
    const n = planejarAvisos(x, new Date('2026-12-24T12:00:00')).filter(a => a.extra?.r); expect(n).toHaveLength(6); expect(n[0].quando.getDate()).toBe(25)
  })
})
it('meu tema: o texto do botão sempre contrasta com o destaque', () => { for (const c of ['#ffffff', '#000000', '#ffd36b', '#1f3a8a', '#808080']) { const v = temaVars({ fundo: '#101010', texto: '#ffffff', destaque: c }); expect(contraste(v['--accent'], v['--accent-ink'])).toBeGreaterThan(4) } })
