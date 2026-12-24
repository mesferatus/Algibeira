/* Planilha do Excel (.xlsx) feita aqui mesmo, com datas e valores de verdade, prontos para somar e filtrar. */
import type { Data } from './types'
import { evolucao, mesDe, noEnvelope, pontoEm, raiz, saldoConta } from './contas'
import { mesAMes } from './analise'
import { TIPOS_CONTA, TIPOS_INVEST } from './nomes'
import { zipar } from './zip'
import { today } from './date'

/** texto, número, dinheiro em centavos ou data */
export type Celula = string | number | { r: number } | { d: string } | undefined
export interface Folha { nome: string; cab: string[]; linhas: Celula[][]; larg?: number[] }
// eslint-disable-next-line no-control-regex -- caracteres de controle deixariam o arquivo inválido para o Excel
const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
/** dia → número do Excel (1 = 01/01/1900, com o 29/02/1900 que não existiu) */
export const serial = (d: string) => Math.round(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8))) / 864e5) + 25569
const col = (n: number): string => n < 26 ? String.fromCharCode(65 + n) : col(Math.floor(n / 26) - 1) + String.fromCharCode(65 + n % 26)
const cel = (c: Celula, x: number, y: number, st = 0) => { const r = `${col(x)}${y}`; if (c === undefined || c === '') return ''; if (typeof c === 'number') return `<c r="${r}"><v>${c}</v></c>`; if (typeof c === 'string') return `<c r="${r}" t="inlineStr"${st ? ` s="${st}"` : ''}><is><t xml:space="preserve">${esc(c)}</t></is></c>`; return 'r' in c ? `<c r="${r}" s="1"><v>${c.r / 100}</v></c>` : `<c r="${r}" s="2"><v>${serial(c.d)}</v></c>` }
const folhaXml = (f: Folha) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${f.cab.map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="${f.larg?.[i] ?? 16}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${f.cab.map((c, i) => cel(c, i, 1, 3)).join('')}</row>${f.linhas.map((l, y) => `<row r="${y + 2}">${l.map((c, x) => cel(c, x, y + 2)).join('')}</row>`).join('')}</sheetData>${f.linhas.length ? `<autoFilter ref="A1:${col(f.cab.length - 1)}${f.linhas.length + 1}"/>` : ''}</worksheet>`
export function fazerXlsx(fs: Folha[]): Blob {
  const T = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', M = 'application/vnd.openxmlformats-officedocument.spreadsheetml'
  return zipar([
    { nome: '[Content_Types].xml', texto: `${T}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${M}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${M}.styles+xml"/>${fs.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${M}.worksheet+xml"/>`).join('')}</Types>` },
    { nome: '_rels/.rels', texto: `${T}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { nome: 'xl/workbook.xml', texto: `${T}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${fs.map((f, i) => `<sheet name="${esc(f.nome.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
    { nome: 'xl/_rels/workbook.xml.rels', texto: `${T}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${fs.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${fs.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>` },
    { nome: 'xl/styles.xml', texto: `${T}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00;[Red]\\-&quot;R$&quot;\\ #,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf xfId="0"/><xf numFmtId="164" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" xfId="0" applyNumberFormat="1"/><xf fontId="1" xfId="0" applyFont="1"/></cellXfs></styleSheet>` },
    ...fs.map((f, i) => ({ nome: `xl/worksheets/sheet${i + 1}.xml`, texto: folhaXml(f) })),
  ], `${M}.sheet`)
}
/** o que vai na planilha */
export function folhas(d: Data, hoje = today()): Folha[] {
  const conta = (id?: string) => d.contas.find(c => c.id === id)?.nome ?? '', cat = (id?: string) => d.categorias.find(c => c.id === id), meses = Math.min(60, Math.max(12, new Set(d.lancamentos.map(l => mesDe(l.data))).size + 1)), ev = new Map(evolucao(d, meses, hoje).map(e => [e.mes, e]))
  const fs: Folha[] = [
    { nome: 'Lançamentos', larg: [12, 13, 32, 14, 18, 18, 18, 18, 24], cab: ['Data', 'Tipo', 'Descrição', 'Valor', 'Categoria', 'Subcategoria', 'Conta', 'Etiquetas', 'Observação'], linhas: [...d.lancamentos].sort((a, b) => b.data.localeCompare(a.data)).map(l => { const c = cat(l.categoriaId), r = raiz(d.categorias, l.categoriaId); return [{ d: l.data }, { gasto: 'Gasto', entrada: 'Entrada', transferencia: 'Transferência' }[l.tipo], l.descricao, { r: l.tipo === 'gasto' ? -l.valor : l.valor }, r?.nome, c?.pai ? c.nome : '', l.tipo === 'transferencia' ? [conta(l.contaId), conta(l.paraContaId)].filter(Boolean).join(' para ') : conta(l.contaId), l.tags?.join(', '), l.obs] }) },
    { nome: 'Mês a mês', cab: ['Mês', 'Entrou', 'Saiu', 'Sobrou', 'Patrimônio', 'Investido'], linhas: mesAMes(d, meses, hoje).filter(m => m.entrou || m.saiu || ev.get(m.mes)?.total).map(m => [`${m.mes.slice(5)}/${m.mes.slice(0, 4)}`, { r: m.entrou }, { r: m.saiu }, { r: m.entrou - m.saiu }, { r: ev.get(m.mes)?.total ?? 0 }, { r: ev.get(m.mes)?.investido ?? 0 }]) },
    { nome: 'Contas', cab: ['Conta', 'Tipo', 'Saldo hoje'], linhas: d.contas.map(c => [c.nome, TIPOS_CONTA[c.tipo].nome, { r: saldoConta(d, c.id, hoje) }]) },
  ]
  if (d.compromissos.length) fs.push({ nome: 'Contas fixas', larg: [28], cab: ['Nome', 'Pagar ou receber', 'Valor', 'Primeiro vencimento', 'Repete', 'Categoria'], linhas: d.compromissos.map(c => [c.nome, c.direcao === 'pagar' ? 'Pagar' : 'Receber', { r: c.valor }, { d: c.inicio }, c.repete === 'unica' ? 'uma vez' : c.repete, cat(c.categoriaId)?.nome]) })
  if (d.envelopes.length) fs.push({ nome: 'Envelopes', cab: ['Envelope', 'Guardado', 'Meta', 'Prazo'], linhas: d.envelopes.map(e => [e.nome, { r: noEnvelope(d, e.id) }, e.meta ? { r: e.meta } : undefined, e.prazo ? { d: e.prazo } : undefined]) })
  if (d.investimentos.length) fs.push({ nome: 'Investimentos', larg: [28], cab: ['Investimento', 'Tipo', 'Aplicado', 'Vale hoje', 'Rendeu', 'Vencimento'], linhas: d.investimentos.map(i => { const p = pontoEm(i, hoje); return [i.nome, TIPOS_INVEST[i.tipo].nome, { r: p.aplicado }, { r: p.atual }, { r: p.atual - p.aplicado }, i.vencimento ? { d: i.vencimento } : undefined] }) })
  return fs
}
