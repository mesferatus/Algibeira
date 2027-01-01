import { describe, expect, it } from 'vitest'
import { ehProduto, lerBoleto, lerCupom, lerNota } from '../lib/codigos'
import { lerFatura } from '../lib/pdf'

describe('boleto', () => {
  const linha = '23793.38128 60007.827136 95000.063305 9 75520000370000'
  it('linha digitável vira código de barras e volta igual', () => { const b = lerBoleto(linha, '2018-06-01')!; expect(b).toMatchObject({ tipo: 'banco', valor: 370000, vence: '2018-06-11' }); expect(b.linha).toBe(linha.replace(/\D/g, '')); expect(lerBoleto(b.barras, '2018-06-01')).toEqual(b) })
  it('um número trocado não passa', () => { expect(lerBoleto(linha.replace('23793', '23794'))).toBeNull(); expect(lerBoleto('123')).toBeNull(); expect(lerBoleto('0'.repeat(44))).toBeNull() })
  it('a contagem que recomeçou em 2025', () => {
    const monta = (f: string) => { const r = `2379${f}0000010000${'3'.repeat(25)}`; for (let d = 1; d < 10; d++) { const b = lerBoleto(r.slice(0, 4) + d + r.slice(4), '2026-12-24'); if (b) return b } }
    expect(monta('1000')?.vence).toBe('2025-02-22'); expect(monta('1670')?.vence).toBe('2026-12-24')
  })
  it('conta de consumo traz o valor, mas não o vencimento', () => {
    let b = null; for (let d = 0; d < 10 && !b; d++) b = lerBoleto(`846${d}00000012345${'1'.repeat(29)}`); expect(b).toMatchObject({ tipo: 'consumo', valor: 12345 }); expect(b!.vence).toBeUndefined(); expect(b!.linha).toHaveLength(48); expect(lerBoleto(b!.linha)).toEqual(b)
  })
})
describe('nota fiscal', () => {
  const chave = (() => { for (let d = 0; d < 10; d++) { const c = `35261211222333000181650010000001231${'00000012'}${d}`; if (lerNota(c)) return c } return '' })()
  it('acha a chave em qualquer formato de link', () => {
    expect(chave).toHaveLength(44); const n = lerNota(`https://www.nfce.fazenda.sp.gov.br/qrcode?p=${chave}|2|1|1|ABCDEF`)!; expect(n).toMatchObject({ mes: '2026-12', cnpj: '11222333000181' }); expect(n.valor).toBeUndefined()
    expect(lerNota(`https://x.gov.br/?p=${chave}|2|1|24|65.90|AAAA|1|BBBB`)).toMatchObject({ valor: 6590, data: '2026-12-24' })
    expect(lerNota(`http://x.gov.br/?chNFe=${chave}&vNF=12.34&dhEmi=${[...'2026-12-20T10:00'].map(c => c.charCodeAt(0).toString(16)).join('')}`)).toMatchObject({ valor: 1234, data: '2026-12-20' }); expect(lerNota('https://site.com/?p=1')).toBeNull()
  })
})
it('código de produto', () => { expect(ehProduto('7891000100103')).toBe(true); expect(ehProduto('7891000100104')).toBe(false); expect(ehProduto('40170725')).toBe(true) })
it('cupom fotografado: loja, dia e total', () => {
  const t = 'PADARIA EXEMPLO LTDA\nCNPJ: 11.222.333/0001-81\n20/12/2026 08:15\n1 PAO FRANCES 5,00\n2 LEITE 1L 6,49\nSUBTOTAL R$ 11,49\nDESCONTO 1,00\nTOTAL R$ 10,49\nDinheiro 20,00\nTroco 9,51'
  expect(lerCupom(t, '2026-12-24')).toEqual({ valor: 1049, data: '2026-12-20', descricao: 'Padaria Exemplo' }); expect(lerCupom('QTD. TOTAL DE ITENS 3\nVALOR A PAGAR R$ 1.234,50', '2026-12-24')?.valor).toBe(123450); expect(lerCupom('sem nada')).toBeNull()
})
it('fatura em PDF: formatos comuns de linha', () => {
  const xs = lerFatura(['Olá, sua fatura', '05/12 PADARIA EXEMPLO 12,50', '28 NOV Loja de Roupas 02/03 R$ 1.234,56', '10/12/2026 Pagamento recebido -500,00', '03 de janeiro Cinema 40,00', 'Total a pagar 9.999,99', '12/12 Total da fatura 700,00', '15/12 STORE USD 9.99 55,10', '01/12 ESTORNO 10,00 D'], '2026-12-24')
  expect(xs).toEqual([
    { data: '2026-12-05', valor: 1250, descricao: 'PADARIA EXEMPLO' }, { data: '2026-11-28', valor: 123456, descricao: 'Loja de Roupas 02/03' }, { data: '2026-12-10', valor: -50000, descricao: 'Pagamento recebido' }, { data: '2026-01-03', valor: 4000, descricao: 'Cinema' }, { data: '2026-12-15', valor: 5510, descricao: 'STORE' }, { data: '2026-12-01', valor: -1000, descricao: 'ESTORNO' }])
})
