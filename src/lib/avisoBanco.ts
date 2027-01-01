/*
 * O gasto na hora, pelo aviso que o app do Itaú mostra no celular (AvisoBanco.java guarda, só com a permissão da pessoa).
 * O banco muda o texto quando quer: aqui se lê pelo sentido, e o que não dá para entender não entra; fica à vista nos Ajustes.
 */
import type { Aviso } from './aparelho'
import type { Banco } from './banco'
import { novos } from './banco'
import { deAviso, lerNumero, porNoApp, preparar, type Linha } from './extrato'
import { mais } from './contas'
import { iso } from './date'
import { plano } from './frase'
import type { Data } from './types'

export type Lido = { valor: number; descricao: string; cartao: boolean }
const FIM = String.raw`(?=\s*(?:[,;\n!(]|\.(?:\s|$)|\s-\s|\bno (?:valor|cart|seu|dia)|\bcom (?:o |seu )?cart|\bvia\b|\bpel[oa]\b|\bem \d|\bdia \d|\b(?:às|as) \d|\d{2}\/\d{2}|\bfoi\b|\bR\$|$))`
const nome = (t: string, antes: string) => new RegExp(String.raw`(?:^|\s)(?:${antes})\s+(?!r\$|\d+x|\d{1,2}[/:h]|(?:o |a |seu |sua |um |uma )?(?:cart|valor|conta|pix|fatura|compra|cr[ée]dito|d[ée]bito))(\S.*?)${FIM}`, 'i').exec(t)?.[1].replace(/\s+/g, ' ').trim().slice(0, 60)

/** 'ignora' = não é movimento de dinheiro; undefined = não entendi */
export function lerAviso(a: Pick<Aviso, 'titulo' | 'texto'>): Lido | 'ignora' | undefined {
  const t = `${a.titulo}\n${a.texto}`.replace(/\u00a0/g, ' '), n = plano(t).replace(/\s+/g, ' '), vs = [...t.matchAll(/R\$\s*(\d[\d.]*(?:,\d{1,2})?)/g)].map(m => lerNumero(m[1])).filter((v): v is number => !!v)
  if (!vs.length) return 'ignora'
  if (/negad|recusad|nao (foi )?(aprovad|autorizad|concluid|realizad)|cancelad|agendad|limite|emprestimo|oferta|simul|promo|desconto|aproveite|ganhe|contrat|fatura (fech|dispon|venc|aberta|do cartao fech)|sua fatura|venc(e|imento)|guard|cofrinho|aplicac|aplicou|resgat|rendeu|saldo|codigo|token|cobranca|pedido de pix|solicit/.test(n)) return 'ignora'
  const volta = /estorn|devol|reembols/.test(n), entra = volta || /recebeu|recebid|caiu na|deposit|entrou/.test(n) && !/\bcompra|enviou|enviad|voce pagou/.test(n), sai = !entra && /compra|enviou|enviad|pix (realizad|feit|efetuad|conclu)|fez um pix|pagou|pagamento|pago\b|debit|saque|sacou|transferi|transacao/.test(n)
  if (!entra && !sai || new Set(vs).size > 1) return undefined
  const pix = /\bpix\b/.test(n), vezes = Number(/\b(\d{1,2}) ?x\b/.exec(n)?.[1] ?? 1), parcelas = vezes > 1 && vezes <= 48 && sai ? vezes : 1
  const quem = entra ? nome(t, 'de|do|da') : pix || /enviou|transferi/.test(n) ? nome(t, 'para') : nome(t, 'em|na|no|para|estabelecimento|loja'), cartao = /cart|compra/.test(n) && !pix && !/debito/.test(n)
  const base = volta ? 'Devolução' : pix ? entra ? 'Pix recebido' : 'Pix enviado' : ''
  return { valor: (entra ? 1 : -1) * Math.round(vs[0] / parcelas), cartao, descricao: ([base, quem].filter(Boolean).join(' ') || (entra ? 'Dinheiro recebido' : cartao ? 'Compra no cartão' : /saque|sacou/.test(n) ? 'Saque' : 'Pagamento')) + (parcelas > 1 ? ` (1/${parcelas})` : '') }
}

/** Põe os avisos no app. `feitos` são os que já podem sair da fila; os que não deu para entender ficam nela. */
export function entrarAvisos(d: Data, b: Banco | null, avisos: Aviso[]): { d: Data; feitos: string[]; entrou: Linha[] } {
  const vivas = d.contas.filter(c => !c.arquivada), so = (tipo: string) => { const xs = vivas.filter(c => c.tipo === tipo); return xs.length === 1 ? xs[0].id : undefined }, ligada = (cartao: boolean) => { const xs = [...new Set(b?.contas.filter(c => c.cartao === cartao && c.para && !c.id.startsWith('inv:') && vivas.some(v => v.id === c.para && (cartao || v.tipo !== 'poupanca'))).map(c => c.para) ?? [])]; return xs.length === 1 || !cartao && xs.length ? xs[0] : undefined }
  const corrente = ligada(false) ?? (vivas.some(c => c.id === d.settings.contaPadrao && c.tipo !== 'cartao') ? d.settings.contaPadrao : undefined) ?? so('corrente') ?? vivas.find(c => c.tipo === 'corrente')?.id, cartao = ligada(true) ?? so('cartao')
  const feitos: string[] = [], entrou: Linha[] = [], vi: { valor: number; em: number; app: string }[] = []; let r = d
  for (const a of [...avisos].sort((x, y) => x.em - y.em)) {
    const x = lerAviso(a); if (!x) continue
    if (x === 'ignora') { feitos.push(a.id); continue }
    const conta = x.cartao ? cartao : corrente; if (!conta) continue
    feitos.push(a.id)
    // o app do banco e o do cartão avisam da mesma compra
    if (vi.some(y => y.valor === x.valor && y.app !== a.app && Math.abs(y.em - a.em) < 3 * 60_000)) continue
    vi.push({ valor: x.valor, em: a.em, app: a.app })
    const linha: Linha = { data: iso(new Date(a.em)), valor: x.valor, descricao: x.descricao, fit: `nt:${a.id}` }
    const xs = novos(preparar(r, [linha], conta, { pronto: true, cartaoLigado: cartao ?? '' })); if (!xs.length) continue
    r = porNoApp(r, xs.map(y => ({ ...y, pagar: y.paga?.certo }))); entrou.push(linha)
    // a hora é a do aviso: é ela que diz se o saldo do banco já contava com este gasto
    r = { ...r, lancamentos: r.lancamentos.map(l => l.fit === linha.fit ? { ...l, criadoEm: new Date(a.em).toISOString() } : l) }
  }
  return { d: r, feitos, entrou }
}

/** Quando o banco manda o mesmo lançamento, o do aviso passa a ser o dele. O que o banco não confirmou em 5 dias deixa de contar. */
export function casarAvisos(d: Data, b: Banco, chegaram: ReturnType<typeof preparar>): Data {
  if (!d.lancamentos.some(deAviso)) return d
  const r = porNoApp(d, [], chegaram.filter(x => x.ja && deAviso(x.ja)))
  const ate = (conta: string) => Math.max(0, ...b.contas.filter(c => c.para === conta).map(c => c.ate ?? 0)), velho = (l: Data['lancamentos'][number]) => { const t = ate(l.contaId); return !!t && l.data < mais(iso(new Date(t)), -5) }
  return r.lancamentos.some(l => deAviso(l) && !l.fora && !l.compromissoId && velho(l)) ? { ...r, lancamentos: r.lancamentos.map(l => deAviso(l) && !l.fora && !l.compromissoId && velho(l) ? { ...l, fora: true } : l) } : r
}
