/*
 * O que o Gibi entende e responde. Tudo roda no aparelho, com regras: nada é enviado para fora.
 * Ele só propõe; quem confirma é a pessoa, na própria conversa.
 */
import type { Categoria, Compromisso, Data, ItemCompra, Lancamento, Lista } from './types'
import { uid } from './padrao'
import { liquidos, agenda, assinaturas, comparaMes, diaNoMes, dividaCartoes, emAberto, gastoAte, guardadoDaConta, guardadoTotal, livreAgora, mais, mesDe, naConta, nasContas, noEnvelope, orcamento, patrimonio, porCategoria, porMesDe, raiz, somaMes, totalAplicado, totalInvestido, vencimentos, type Vencimento } from './contas'
import { MONTHS, WD, daysBetween, fmt, parse, today } from './date'
import { acharConta, acharData, acharValor, acharVezes, adivinharCategoria, lerLancamento, limpar, numeros, plano, separar, type Lido } from './frase'
import { lerItem, norm, secaoDe, ultimaCompra } from './mercado'
import { previsao } from './analise'
import { cumprir, daCasa, habitosDeHoje } from './rotina'
import { quitar } from './quitar'
import { parcelar } from './parcelas'
import { remover } from './remover'
import { resumoFalado } from './resumo'
import { THEMES } from './temas'
import { truquePedido, type Truque } from './truques'
import { apelidar, lerApelidos, quantosDe, type Apelido } from './apelidos'
import { pedeSegredo } from './segredos'
import { sorteiaTema } from './surpresa'

export type Acao =
  | { t: 'lancar'; l: Lido }
  | { t: 'transferir'; valor: number; de: string; para: string }
  | { t: 'item'; lista: Lista; nome: string; qtd?: number; un?: string; prazo?: string }
  | { t: 'editar'; id: string; valor?: number; categoriaId?: string }
  | { t: 'apagar'; id: string }
  | { t: 'novoEnvelope'; nome: string; meta?: number }
  | { t: 'pagar'; v: Vencimento; valor: number }
  | { t: 'conta'; c: Omit<Compromisso, 'id'> }
  | { t: 'envelope'; id: string; valor: number }
  | { t: 'limite'; id: string; valor: number }
  | { t: 'habito' | 'cuidado'; id: string }
  | { t: 'apelido'; a: Apelido }
export type Efeito = { e: 'tema'; id: string } | { e: 'discreto'; v: boolean } | { e: 'recibo' } | { e: 'falar' } | { e: 'danca' } | { e: 'truque'; id: Truque | 'segredo' } | { e: 'ir'; tela: string }
export interface Resposta { texto: string; acoes?: Acao[]; efeito?: Efeito; sugestoes?: string[]; naoEntendi?: boolean; carinho?: boolean }

const nomeMes = (mes: string) => MONTHS[Number(mes.slice(5)) - 1].toLowerCase()
const diaTexto = (ref: string, hoje: string) => { const n = daysBetween(hoje, ref); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n === -1 ? 'ontem' : n < 0 ? `há ${-n} dias` : n < 7 ? `${WD[parse(ref).getDay()].toLowerCase()}, ${fmt(ref)}` : fmt(ref) }
const conta = (d: Data) => { const v = d.contas.filter(c => !c.arquivada); return (v.find(c => c.id === d.settings.contaPadrao) ?? v.find(c => c.tipo === 'corrente') ?? v[0] ?? d.contas[0]).id }
const melhor = <T extends { nome: string }>(xs: T[], n: string) => xs.filter(x => { const k = plano(x.nome).trim(); return k.length > 1 && new RegExp(`\\b${k.replace(/[^\w ]/g, '.')}\\b`).test(n) }).sort((a, b) => b.nome.length - a.nome.length)[0]
  ?? xs.filter(x => plano(x.nome).split(/\s+/).some(p => p.length > 3 && new RegExp(`\\b${p.replace(/[^\w]/g, '.')}\\b`).test(n)))[0]

/** Frase curta que descreve a ação, para a caixinha de confirmar. */
export function descrever(d: Data, a: Acao, brl: (v: number) => string, hoje = today()): string {
  const nomeConta = (id?: string) => d.contas.find(c => c.id === (id ?? conta(d)))?.nome ?? ''
  switch (a.t) {
    case 'lancar': { const c = d.categorias.find(x => x.id === a.l.categoriaId); return `${c?.icone ?? (a.l.tipo === 'gasto' ? '💸' : '💰')} ${a.l.descricao} · ${brl(a.l.valor)} · ${c?.nome ?? 'Sem categoria'} · ${a.l.data === hoje ? 'hoje' : fmt(a.l.data)} · ${nomeConta(a.l.contaId)}${a.l.vezes ? ` · em ${a.l.vezes}x de ${brl(Math.floor(a.l.valor / a.l.vezes))}` : ''}` }
    case 'editar': { const l = d.lancamentos.find(x => x.id === a.id); return `✏️ ${l?.descricao ?? 'Lançamento'} (${l ? fmt(l.data) : ''}): ${[a.valor && `${brl(l?.valor ?? 0)} vira ${brl(a.valor)}`, a.categoriaId && `categoria ${d.categorias.find(c => c.id === a.categoriaId)?.nome}`].filter(Boolean).join(', ')}` }
    case 'apagar': { const l = d.lancamentos.find(x => x.id === a.id); return l ? `🗑️ Apagar ${l.descricao} · ${brl(l.valor)} · ${fmt(l.data)}` : '🗑️ Lançamento apagado' }
    case 'novoEnvelope': return `✉️ Envelope ${a.nome}${a.meta ? ` · meta de ${brl(a.meta)}` : ''}`
    case 'transferir': return `🔁 ${brl(a.valor)} de ${nomeConta(a.de)} para ${nomeConta(a.para)}`
    case 'item': return `${a.lista === 'mercado' ? '🛒' : a.lista === 'desejos' ? '💫' : '⏰'} ${a.qtd ? `${String(a.qtd).replace('.', ',')} ${a.un} · ` : ''}${a.nome} · lista ${a.lista === 'desejos' ? 'de desejos' : a.lista === 'mercado' ? 'do mercado' : 'de urgentes'}${a.prazo ? ` · até ${fmt(a.prazo)}` : ''}`
    case 'pagar': return `${a.v.c.direcao === 'pagar' ? '✅ Pagar' : '💰 Receber'} ${a.v.c.nome} · ${brl(a.valor)} · ${a.v.ref < hoje ? 'venceu' : 'vence'} ${fmt(a.v.ref)}`
    case 'conta': return `📅 ${a.c.nome} · ${brl(a.c.valor)} · ${a.c.repete === 'mensal' ? `todo dia ${Number(a.c.inicio.slice(8))}` : fmt(a.c.inicio)}`
    case 'envelope': { const e = d.envelopes.find(x => x.id === a.id); return `${e?.icone ?? '✉️'} ${a.valor > 0 ? 'Guardar' : 'Tirar'} ${brl(Math.abs(a.valor))} ${a.valor > 0 ? 'em' : 'de'} ${e?.nome ?? ''}` }
    case 'limite': return `🎯 Limite de ${d.categorias.find(c => c.id === a.id)?.nome}: ${brl(a.valor)} por mês`
    case 'apelido': { const c = d.categorias.find(x => x.id === a.a.cat), n = quantosDe(d, a.a); return `🏷️ ${a.a.de[0].toUpperCase()}${a.a.de.slice(1)}${a.a.nome ? ` vira ${a.a.nome}` : ''}${c ? ` · ${c.nome}` : ''} · ${n} ${n === 1 ? 'gasto' : 'gastos'}` }
    case 'habito': { const h = d.habitos.find(x => x.id === a.id); return `${h?.icone} ${h?.nome} feito hoje` }
    case 'cuidado': { const c = d.cuidados.find(x => x.id === a.id); return `${c?.icone} ${c?.nome} feito hoje` }
  }
}
/** Aplica as ações confirmadas, de uma vez (um passo só no desfazer). */
export function aplicar(d: Data, acoes: Acao[], hoje = today()): Data {
  const agora = new Date().toISOString()
  return acoes.reduce((x, a): Data => {
    switch (a.t) {
      case 'lancar': { const { vezes, ...l } = a.l; return { ...x, lancamentos: [...x.lancamentos, ...parcelar({ ...l, id: uid(), criadoEm: agora, contaId: l.contaId ?? conta(x) } as Lancamento, vezes ?? 1)] } }
      case 'editar': return { ...x, lancamentos: x.lancamentos.map(l => l.id === a.id ? { ...l, valor: a.valor ?? l.valor, categoriaId: a.categoriaId ?? l.categoriaId } : l) }
      case 'apagar': return remover(x, 'lancamentos', a.id)
      case 'novoEnvelope': return { ...x, envelopes: [...x.envelopes, { id: uid(), nome: a.nome, icone: '🎯', cor: '#7fb4ff', meta: a.meta }] }
      case 'transferir': return { ...x, lancamentos: [...x.lancamentos, { id: uid(), criadoEm: agora, tipo: 'transferencia', valor: a.valor, data: hoje, descricao: 'Transferência', contaId: a.de, paraContaId: a.para }] }
      case 'item': return { ...x, itens: [...x.itens, { id: uid(), lista: a.lista, nome: a.nome, qtd: a.qtd, un: a.un, prazo: a.prazo, criadoEm: agora, ...(a.lista === 'mercado' ? { secao: secaoDe(a.nome), preco: ultimaCompra(x.compras, a.nome)?.preco } : {}) } as ItemCompra] }
      case 'pagar': return quitar(x, a.v, a.valor, a.v.c.contaId ?? conta(x), hoje)
      case 'conta': return { ...x, compromissos: [...x.compromissos, { ...a.c, id: uid() }] }
      case 'envelope': return { ...x, movs: [...x.movs, { id: uid(), envelopeId: a.id, valor: a.valor < 0 ? -Math.min(-a.valor, Math.max(0, noEnvelope(x, a.id))) : a.valor, data: hoje }] }
      case 'limite': return { ...x, categorias: x.categorias.map(c => c.id === a.id ? { ...c, orcamento: a.valor } : c) }
      case 'apelido': return apelidar(x, a.a)
      case 'habito': return { ...x, habitos: x.habitos.map(h => h.id === a.id ? cumprir(h, hoje) : h) }
      case 'cuidado': return { ...x, cuidados: x.cuidados.map(c => c.id === a.id && !c.feitos.includes(hoje) ? { ...c, feitos: [...c.feitos, hoje] } : c) }
    }
  }, d)
}

export const AJUDA = `Escreva do seu jeito. Alguns exemplos:
- **Anotar:** “gastei 32,50 no mercado ontem”, “recebi 200 de freela”
- **Corrigir:** “muda o último gasto para 40”, “apaga o último gasto”
- **Nome do banco:** “Sol Pagamentos é a Loja Azul”
- **Parcelado:** “comprei um tênis de 300 em 3x no cartão”
- **Lembrar:** “me lembra de levar o lixo sexta”
- **Contas:** “paguei a luz”, “conta de internet 99,90 todo dia 10”
- **Listas:** “coloca leite e ovos na lista”, “quero comprar um fone”
- **Envelopes:** “cria um envelope viagem de 2000”, “guarda 100 na reserva”
- **Perguntas:** “quanto gastei com mercado?”, “posso gastar 150?”, “o que vence essa semana?”, “como fecha o mês?”
- **Casa:** “troquei o filtro”, “o que falta na casa?”
- **App:** “tema oceano”, “esconde os valores”, “recibo do dia”, “lê meu resumo”, “dança!”, “faz um truque”, “truque secreto”`

/** período citado numa pergunta de gasto */
function quandoFoi(n: string, hoje: string): { de: string; ate: string; nome: string } {
  const mes = mesDe(hoje)
  if (/\bhoje\b/.test(n)) return { de: hoje, ate: hoje, nome: 'hoje' }
  if (/\bontem\b/.test(n)) { const o = mais(hoje, -1); return { de: o, ate: o, nome: 'ontem' } }
  if (/\bsemana passada\b/.test(n)) { const w = (parse(hoje).getDay() + 6) % 7; return { de: mais(hoje, -w - 7), ate: mais(hoje, -w - 1), nome: 'na semana passada' } }
  if (/\bsemana\b/.test(n)) return { de: mais(hoje, -((parse(hoje).getDay() + 6) % 7)), ate: hoje, nome: 'nesta semana' }
  if (/\b(mes passado|ultimo mes)\b/.test(n)) { const m = somaMes(mes, -1); return { de: `${m}-01`, ate: diaNoMes(m, 31), nome: `em ${nomeMes(m)}` } }
  if (/\b(ano|2\d{3})\b/.test(n)) return { de: `${hoje.slice(0, 4)}-01-01`, ate: hoje, nome: `em ${hoje.slice(0, 4)}` }
  const i = MONTHS.findIndex(m => new RegExp(`\\b${plano(m)}\\b`).test(n))
  if (i >= 0) { const a = Number(hoje.slice(0, 4)), x = `${a}-${String(i + 1).padStart(2, '0')}`, m = x > mes ? `${a - 1}-${x.slice(5)}` : x; return { de: `${m}-01`, ate: m === mes ? hoje : diaNoMes(m, 31), nome: `em ${MONTHS[i].toLowerCase()}` } }
  return { de: `${mes}-01`, ate: hoje, nome: 'neste mês' }
}
const verbosItem = /\b(?:coloca|coloque|poe|ponha|adiciona|adicione|bota|bote|anota|anote|inclui|inclua|preciso comprar|precisa comprar|tem que comprar|falta comprar|comprar|quero comprar|quero|desejo|acabou|acabaram|acabando)\b/

/** Entende um pedido e monta a resposta. `brl` já respeita o modo de esconder valores. */
export function conversar(d: Data, pedido: string, brl: (v: number) => string, hoje = today(), agora = new Date()): Resposta {
  const s = numeros(pedido.normalize('NFC').trim()), n = plano(s), tem = (re: RegExp) => re.test(n), nome = d.settings.userName.split(' ')[0]
  const pergunta = /\?\s*$/.test(n) || tem(/^(quanto|qual|quais|como|o que|que|onde|quando|posso|da pra|sera|tem|tenho|falta|faltam|cade|mostra|me mostra|me fala|me diz)\b/)

  // ---- conversa ----
  if (tem(/\b(danca|dancar|dance|rebola)\b/)) return { texto: 'Solta o som! 💃🎶', efeito: { e: 'danca' } }
  if (pedeSegredo(s)) return { texto: 'Olha bem, que é só deste tema… 🤫', efeito: { e: 'truque', id: 'segredo' } }
  const truque = truquePedido(s); if (truque) return { texto: `${truque.nome}! ${truque.icone}`, efeito: { e: 'truque', id: truque.id } }
  if (tem(/^(oi+|ola|e ai|opa|bom dia|boa tarde|boa noite|hey|eai)\b/) && n.length < 24) {
    const v = emAberto(d, 3, hoje).length; return { texto: `Oi${nome ? `, ${nome}` : ''}! 👛 ${v ? `Tem ${v} ${v === 1 ? 'conta' : 'contas'} para olhar nos próximos dias.` : 'Está tudo em dia por aqui.'} O que vamos anotar?`, sugestoes: chipsDaHora(d, agora).slice(0, 3) } }
  if (tem(/\b(obrigad[oa]|valeu|vlw|brigad[oa]|te amo|fofo|lindo|amei)\b/) && !acharValor(n)) return { texto: ['Imagina! 💛', 'Tamo junto! 🪙', 'Eu que agradeço 💛'][s.length % 3], carinho: true }
  if (tem(/^(ajuda|help|socorro|o que voce (faz|sabe)|como (te uso|funciona))/)) return { texto: AJUDA }

  // ---- nomes do banco ----
  const nomes = pergunta ? [] : lerApelidos(d, s)
  if (nomes.length) return { texto: 'Entendi. Troco nesses e nos próximos que chegarem:', acoes: nomes.map(a => ({ t: 'apelido' as const, a })) }

  // ---- app ----
  if (tem(/\btema\b|\bmuda.*(cor|visual)\b/)) {
    if (tem(/\btema (surpresa|novo|aleatorio)\b/)) { const id = sorteiaTema(d.settings.theme, d.settings.temasFav); return { texto: `Sorteei o tema **${THEMES.find(t => t.id === id)!.name}** 🎁`, efeito: { e: 'tema', id }, sugestoes: ['tema surpresa'] } }
    const limpo = (x: string) => plano(x).replace(/[^a-z\- ]/g, '').trim(), t = [...THEMES].sort((a, b) => b.name.length - a.name.length).find(x => limpo(x.name) && n.includes(limpo(x.name)) || new RegExp(`\\b${x.id}\\b`).test(n))
    return t ? { texto: `Prontinho, tema **${t.name}** 🎨`, efeito: { e: 'tema', id: t.id } } : { texto: `Tenho ${THEMES.length} temas. Diga o nome, como “tema oceano”, ou escolha em Ajustes.`, sugestoes: ['tema oceano', 'tema sakura', 'tema café'] }
  }
  if (tem(/\b(esconde|esconder|oculta|modo discreto)\b/)) return { texto: 'Valores escondidos 🤫', efeito: { e: 'discreto', v: true } }
  if (tem(/\b(mostra|mostrar|exibe)\b.*\bvalor/)) return { texto: 'Valores à mostra 👀', efeito: { e: 'discreto', v: false } }
  if (tem(/\b(le|leia|ler|fala|conta|ouvir)\b.*\bresumo\b/)) return { texto: resumoFalado(d, brl, agora), efeito: { e: 'falar' } }
  if (tem(/\brecibo\b/)) return { texto: 'Imprimindo o recibo do dia 🧾', efeito: { e: 'recibo' } }

  // ---- perguntas ----
  if (pergunta || tem(/^(saldo|patrimonio|resumo|previsao|orcamento|contas|assinaturas|investimentos|envelopes)\b/)) {
    const r = responder(d, n, brl, hoje); if (r) return r
  }

  // ---- lembrete ----
  if (tem(/\b(me )?(lembra|lembre|avisa|avise)\b/) || tem(/^nao (me )?deixa? (eu )?esquecer\b/)) {
    const dt = acharData(n, hoje, true), semData = dt ? s.slice(0, dt.de) + ' ' + s.slice(dt.ate) : s, m = /\b(?:lembrar?|lembre|avisar?|avise|esquecer)\b(?:-me)?(?: eu)?(?: de| que| para| pra)?\b/i.exec(semData), t = limpar(m ? semData.slice(m.index + m[0].length) : semData), c = melhor(d.compromissos.filter(x => x.direcao === 'pagar'), n)
    const extra = c ? ` ${c.nome} já está nas suas contas${d.settings.avisos ? ', e eu aviso antes de vencer' : '. Ligue os lembretes em Ajustes e eu aviso antes de vencer'}.` : ''
    if (t) return { texto: `Deixo em Urgentes${dt ? ` com o prazo de ${diaTexto(dt.data, hoje)}` : ''}.${extra}`, acoes: [{ t: 'item', lista: 'urgentes', nome: t, prazo: dt?.data ?? hoje }] }
  }
  // ---- corrigir ou apagar o que já foi anotado ----
  const troca = tem(/\b(muda|mude|altera|altere|corrige|corrija|troca|troque|era)\b/), some = tem(/\b(apaga|apague|apagar|remove|remova|exclui|exclua|deleta|cancela)\b/)
  if ((troca || some) && !tem(/\b(lista|envelope|limite|conta)\b/)) {
    const ls = [...d.lancamentos].filter(l => !l.investimentoId).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm) || b.data.localeCompare(a.data)), dt = acharData(n, hoje), l = tem(/\bultim[oa]\b/) ? ls.find(x => tem(/\b(entrada|recebimento)\b/) ? x.tipo === 'entrada' : tem(/\bgasto\b/) ? x.tipo === 'gasto' : true) : ls.find(x => plano(x.descricao).split(/\s+/).some(p => p.length > 2 && new RegExp(`\\b${p.replace(/[^\w]/g, '.')}\\b`).test(n)) && (!dt || x.data === dt.data))
    if (l && some) return { texto: 'Apago este?', acoes: [{ t: 'apagar', id: l.id }] }
    const alvo = n.split(/\b(?:para|pra|por|era)\b/).at(-1)!, v = acharValor(alvo), cat = v ? undefined : melhor(d.categorias.filter(c => c.tipo === l?.tipo), alvo)
    if (l && (v || cat)) return { texto: 'Corrijo assim?', acoes: [{ t: 'editar', id: l.id, ...(v ? { valor: v.valor } : { categoriaId: cat!.id }) }] }
    if (l && troca) return { texto: `Mudo **${l.descricao}** para quanto? Escreva “muda o último gasto para 40”.` }
    if (some || tem(/\bultim[oa]\b/)) return { texto: 'Não achei esse lançamento. Abri os gastos para você corrigir.', efeito: { e: 'ir', tela: 'gastos' } }
  }
  // ---- envelope novo ----
  if (tem(/\b(cria|crie|criar|novo|nova|abre|faz)\b.*\b(envelope|meta|cofrinho|caixinha)\b/)) {
    const v = acharValor(n), t = limpar((v ? s.slice(0, v.de) + ' ' + s.slice(v.ate) : s).replace(/\b(cria|crie|criar|novo|nova|abre|faz|envelope|meta|cofrinho|caixinha|chamad[oa]|com|de|para|pra)\b/gi, ' '))
    if (t) return d.envelopes.some(e => plano(e.nome) === plano(t)) ? { texto: `Já existe o envelope ${t}.`, efeito: { e: 'ir', tela: 'envelopes' } } : { texto: 'Crio este envelope?', acoes: [{ t: 'novoEnvelope', nome: t, meta: v?.valor }] }
  }

  // ---- limite de categoria ----
  if (tem(/\b(limite|orcamento)\b/)) {
    const v = acharValor(n), c = melhor(d.categorias.filter(x => x.tipo === 'gasto' && !x.pai), n)
    if (v && c) return { texto: 'Assim eu aviso quando estiver chegando perto:', acoes: [{ t: 'limite', id: c.id, valor: v.valor }] }
  }
  // ---- envelopes ----
  // "tira 50 da reserva": aqui "reserva" é o nome do envelope, não o verbo
  const tiraDe = tem(/\b(tira|tirar|tirei|retira|resgata|usa|usei)\b/), guarda = !tiraDe && tem(/\b(guarda|guardar|guardei|separa|separar|separei|reserva|reservei|poupar|poupei)\b/)
  if ((guarda || tiraDe) && !tem(/\blista\b/)) {
    const v = acharValor(n), e = melhor(d.envelopes, n) ?? (d.envelopes.length === 1 ? d.envelopes[0] : undefined)
    if (v && e) return { texto: guarda ? 'Tiro da conta e guardo. Não conta como gasto:' : 'Tiro do envelope e volta para a conta:', acoes: [{ t: 'envelope', id: e.id, valor: guarda ? v.valor : -v.valor }] }
    if (v && guarda) return d.envelopes.length ? { texto: 'Em qual envelope?', sugestoes: d.envelopes.slice(0, 4).map(x => `guarda ${String(v.valor / 100).replace('.', ',')} em ${x.nome}`) } : { texto: 'Você ainda não tem envelopes. Abri Dinheiro, Orçamento para você criar o primeiro.', efeito: { e: 'ir', tela: 'envelopes' } }
  }
  // ---- transferência ----
  if (tem(/\b(transferi|transferir|transfere|passei|passa)\b/)) {
    const v = acharValor(n), ordem = d.contas.filter(c => !c.arquivada).map(c => ({ c, i: n.indexOf(plano(c.nome)) })).filter(x => x.i >= 0).sort((a, b) => a.i - b.i)
    if (v && ordem.length) { const de = ordem.length > 1 ? ordem[0].c.id : conta(d), para = ordem[ordem.length - 1].c.id; if (de !== para) return { texto: 'Transferência entre suas contas:', acoes: [{ t: 'transferir', valor: v.valor, de, para }] } }
  }
  // ---- pagar ou receber algo que já está cadastrado ----
  if (tem(/\b(paguei|pagar|paga|quitei|recebi|caiu|entrou)\b/)) {
    const entra = tem(/\b(recebi|caiu|entrou)\b/), xs = emAberto(d, 40, hoje, entra ? 'receber' : 'pagar'), c = melhor(xs.map(x => x.c), n), v = c && xs.find(x => x.c.id === c.id), val = acharValor(n.replace(/\bdia \d{1,2}\b/, ''))
    if (v) return { texto: entra ? 'Que bom! Confirma que caiu?' : 'Boa! Marco como paga?', acoes: [{ t: 'pagar', v, valor: val?.valor ?? v.valor }] }
  }
  // ---- conta nova ----
  const fixa = tem(/\b(todo mes|todo dia \d|mensal|por mes|vence|vencimento|conta d[aeo]|boleto|assinatura)\b/)
  if (fixa && !tem(/\b(paguei|gastei|comprei)\b/)) {
    const dt = acharData(n, hoje, true), corta = (x: string, a?: { de: number; ate: number } | null) => a ? x.slice(0, a.de) + ' '.repeat(a.ate - a.de) + x.slice(a.ate) : x, n1 = corta(n, dt), v = acharValor(n1)
    if (v) {
      const resto = corta(corta(s, dt), v), t = limpar(limpar(resto.replace(/\b(nova|cadastra|cadastre|cria|crie|adiciona|conta|boleto|assinatura|todo m[eê]s|todo|mensal|por m[eê]s|que|vence|vencimento|vencendo|dia)\b/gi, ' '))) || 'Conta', repete = tem(/\b(todo mes|todo dia|mensal|por mes|assinatura)\b/) ? 'mensal' : 'unica'
      return { texto: 'Cadastro essa conta e aviso antes de vencer:', acoes: [{ t: 'conta', c: { nome: t, direcao: 'pagar', valor: v.valor, inicio: dt?.data ?? hoje, repete, contaId: conta(d), categoriaId: adivinharCategoria(d, s, 'gasto', t), assinatura: tem(/\bassinatura\b/) || undefined } }] }
    }
  }
  // ---- casa e hábitos ----
  if (!acharValor(n)) {
    const feito = tem(/\b(fiz|ja|limpei|troquei|lavei|arrumei|tomei|bebi|terminei|feito|feita|fui|li|estudei|treinei|anotei)\b/)
    const c = feito && melhor(d.cuidados, n), h = feito && melhor(d.habitos.filter(x => !x.arquivado), n)
    if (h) return h.dias.includes(hoje) ? { texto: `${h.icone} ${h.nome} já está marcado hoje ✨` } : { texto: 'Muito bem! Marco?', acoes: [{ t: 'habito', id: h.id }] }
    if (c) return { texto: 'Casa em dia! Marco?', acoes: [{ t: 'cuidado', id: c.id }] }
  }
  // ---- anotar gasto ou entrada ----
  const naLista = tem(/\blista\b/) || (tem(verbosItem) && !tem(/\b(gastei|paguei|comprei|recebi)\b/))
  if (!naLista) {
    const ps = separar(s), dt = acharData(n, hoje), sai = !tem(/\b(recebi|ganhei|entrou|caiu|vendi)\b/)
    if (ps.length > 1) { const ls = ps.map(p => lerLancamento(d, sai && !/\b(gastei|paguei|comprei)\b/i.test(p) ? `gastei ${p}` : p, hoje)); if (ls.every(l => l)) return { texto: `São ${ls.length}. Anoto assim?`, acoes: ls.map(l => ({ t: 'lancar', l: dt && dt.data <= hoje ? { ...l!, data: dt.data } : l! })) } }
    const l = lerLancamento(d, s, hoje); if (l) return { texto: l.tipo === 'gasto' ? 'Anoto assim?' : 'Oba! Anoto assim?', acoes: [{ t: 'lancar', l }] } }
  // ---- listas ----
  if (naLista) {
    const lista: Lista = tem(/\b(desejo|desejos|quero|sonho)\b/) ? 'desejos' : tem(/\burgente|urgentes\b/) ? 'urgentes' : 'mercado'
    let t = s.replace(/[?!.]+$/, '').replace(/\b(?:n[ao]|para a|pra|à|a) (?:minha )?lista(?: d[eo] \S+)?\b/i, ' ').replace(/\blista(?: d[eo] \S+)?\b/i, ' ').replace(/\burgentes?\b/i, ' ')
    const m = verbosItem.exec(plano(t)); if (m) t = t.slice(m.index + m[0].length)
    const nomes = t.split(/,|;|\n| e (?!meio\b)/i).map(x => x.trim()).filter(Boolean).slice(0, 20)
    const acoes = nomes.map((x): Acao => { const i = lerItem(x.replace(/^(?:um|uma|uns|umas|o|a|os|as)\s+/i, '')); const nm = limpar(i.nome) || i.nome; return { t: 'item', lista, nome: nm, ...(i.qtd ? { qtd: i.qtd, un: i.un } : {}) } }).filter(a => a.t === 'item' && a.nome.length > 1 && !d.itens.some(i => i.lista === lista && !i.feito && norm(i.nome) === norm(a.nome)))
    if (acoes.length) return { texto: lista === 'desejos' ? 'Vai para os desejos. Dou 30 dias para a vontade esfriar 😉' : 'Coloco na lista:', acoes }
    if (nomes.length) return { texto: 'Já está na lista ✓' }
  }
  const r = responder(d, n, brl, hoje); if (r) return r
  return { texto: 'Essa eu não peguei 🤔 É alguma destas? Toque e eu aprendo, ou escreva de outro jeito.', naoEntendi: true, sugestoes: pedidosPerto(n) }
}

/** quanto sobra num mês comum: o que entra todo mês, menos as contas e o dia a dia dos últimos 30 dias */
export function sobraDoMes(d: Data, hoje = today()) {
  const fixo = (dir: Compromisso['direcao']) => d.compromissos.filter(c => c.direcao === dir && !c.pausado && !c.cartaoId && (!c.fim || c.fim > hoje)).reduce((s, c) => s + porMesDe(c), 0)
  const solto = liquidos(d).filter(l => l.tipo === 'gasto' && !l.compromissoId && l.data > mais(hoje, -30) && l.data <= hoje).reduce((s, l) => s + l.valor, 0)
  return Math.round(fixo('receber') - fixo('pagar') - solto)
}
function responder(d: Data, n: string, brl: (v: number) => string, hoje: string): Resposta | null {
  const tem = (re: RegExp) => re.test(n), mes = mesDe(hoje), linhas = (xs: string[]) => xs.map(x => `- ${x}`).join('\n')
  const venc = (v: Vencimento) => `**${v.c.nome}** ${brl(v.valor)}, ${v.ref < hoje ? `venceu ${diaTexto(v.ref, hoje)}` : diaTexto(v.ref, hoje)}`
  // posso gastar X?
  if (tem(/\b(posso|da pra|da para|cabe|consigo)\b/) && tem(/\b(gastar|comprar|pagar|sair|cabe)\b/)) {
    const px = acharVezes(n), vp = px && acharValor(n.slice(0, px.de) + ' '.repeat(px.ate - px.de) + n.slice(px.ate))
    if (px && vp) {
      const cada = px.cada ? vp.valor : Math.round(vp.valor / px.n), sobra = sobraDoMes(d, hoje), fica = sobra - cada
      return { texto: `São ${px.n} parcelas de **${brl(cada)}**. ${sobra > 0 ? `Num mês comum sobram uns ${brl(sobra)}, então ${fica >= 0 ? `ficariam **${brl(fica)}** ✅` : `faltariam **${brl(-fica)}** 🫣`}` : 'Num mês comum não está sobrando dinheiro, melhor esperar 🫣'}` }
    }
    if (px) return { texto: `Me diga o valor junto: “posso comprar um celular de 1200 em ${px.n}x?”` }
    const v = acharValor(n), { livre, ate } = livreAgora(d, hoje), id = adivinharCategoria(d, n, 'gasto'), orc = orcamento(d, mes).itens.find(i => i.cat.id === raiz(d.categorias, id)?.id)
    if (!v) return { texto: livre > 0 ? `Você tem **${brl(livre)}** livres até ${fmt(ate)}, já tirando contas e envelopes.` : `Agora não sobra: faltam ${brl(-livre)} até ${fmt(ate)}.` }
    const resta = livre - v.valor, cat = orc && orc.resta < v.valor ? ` Mas **${orc.cat.nome}** tem só ${brl(Math.max(0, orc.resta))} no orçamento.` : ''
    return { texto: resta >= 0 ? `Cabe ✅ Depois disso ainda ficam **${brl(resta)}** livres até ${fmt(ate)}.${cat}` : `Melhor esperar 🫣 Você tem ${brl(Math.max(0, livre))} livres até ${fmt(ate)}, faltariam **${brl(-resta)}**.` }
  }
  if (tem(/\b(fecha|fechar|termina|terminar|previsao|projecao)\b/)) { const p = previsao(d, hoje); return { texto: `No ritmo de agora, ${nomeMes(mes)} deve fechar em **${brl(p.total)}** de gastos:\n${linhas([`${brl(p.saiu)} já saíram`, `${brl(p.contas)} de contas em aberto`, `${brl(p.ritmo)} do dia a dia, se continuar igual`])}` } }
  if (tem(/\b(quando)\b.*\b(recebo|cai|entra|salario)\b|\bproximo (salario|pagamento)\b|\bquanto (vou receber|recebo)\b/)) {
    const xs = agenda(d, hoje, mais(hoje, 60), 'receber').filter(v => !v.pago).slice(0, 3); return { texto: xs.length ? `Próximos recebimentos:\n${linhas(xs.map(venc))}` : 'Não tem nenhum recebimento cadastrado. Crie em Dinheiro, Contas e eu aviso.' } }
  if (tem(/\b(venc\w*|contas?|boletos?|pagar|devo)\b/) && !tem(/\b(na conta|minha conta|gastei|saldo)\b/)) {
    const atras = emAberto(d, 0, hoje).filter(v => v.ref < hoje), dias = tem(/\bmes\b/) ? daysBetween(hoje, diaNoMes(mes, 31)) : tem(/\bhoje\b/) ? 0 : tem(/\bamanha\b/) ? 1 : 7, xs = emAberto(d, dias, hoje).filter(v => v.ref >= hoje)
    if (!xs.length && !atras.length) { const p = emAberto(d, 60, hoje)[0]; return { texto: `Nada vence ${dias === 0 ? 'hoje' : dias === 1 ? 'até amanhã' : tem(/\bmes\b/) ? 'até o fim do mês' : 'nos próximos 7 dias'} 🎉${p ? ` A próxima é ${venc(p)}.` : ''}` } }
    const tot = [...atras, ...xs].reduce((s, v) => s + v.valor, 0); return { texto: `${atras.length ? `⚠️ ${atras.length === 1 ? 'Uma está vencida' : `${atras.length} estão vencidas`}. ` : ''}Ao todo **${brl(tot)}**:\n${linhas([...atras, ...xs].slice(0, 10).map(venc))}` } }
  if (tem(/\bassinaturas?\b/)) { const a = assinaturas(d, hoje); return { texto: a.itens.length ? `São **${brl(a.mes)}** por mês (${brl(a.ano)} por ano):\n${linhas(a.itens.map(c => `${c.nome} ${brl(c.valor)}`))}` : 'Nenhuma assinatura cadastrada.' } }
  if (tem(/\b(orcamento|limites?)\b/)) { const o = orcamento(d, mes); return { texto: o.itens.length ? `Usou ${brl(o.usado)} de ${brl(o.limite)}:\n${linhas(o.itens.slice(0, 8).map(i => `${i.cat.icone} ${i.cat.nome}: ${i.resta >= 0 ? `resta ${brl(i.resta)}` : `**passou ${brl(-i.resta)}**`}`))}` : 'Você ainda não definiu limites. Escreva “limite de mercado 600”.' } }
  if (tem(/\b(envelopes?|guardado|guardei|separado|reserva|metas?)\b/) && tem(/\b(quanto|quais|como|envelopes?|metas?|falta)\b/)) return { texto: d.envelopes.length ? `Nos envelopes:\n${linhas(d.envelopes.map(e => { const v = noEnvelope(d, e.id); return `${e.icone} ${e.nome}: ${brl(v)}${e.meta ? ` de ${brl(e.meta)}` : ''}` }))}` : 'Você ainda não tem envelopes.' }
  if (tem(/\b(investi\w*|rendeu|rendimento|carteira de investimento)\b/)) { const v = totalInvestido(d, hoje), a = totalAplicado(d, hoje); return { texto: d.investimentos.length ? `Você tem **${brl(v)}** investidos, ${v >= a ? 'rendimento' : 'queda'} de ${brl(Math.abs(v - a))} sobre o que aplicou.` : 'Nenhum investimento cadastrado ainda.' } }
  if (tem(/\bpatrimonio\b/)) return { texto: `Seu patrimônio é **${brl(patrimonio(d, hoje))}**: ${brl(nasContas(d, hoje))} nas contas, ${brl(guardadoTotal(d, hoje))} guardados, ${brl(totalInvestido(d, hoje))} investidos${dividaCartoes(d, hoje) > 0 ? ` e ${brl(dividaCartoes(d, hoje))} a pagar no cartão` : ''}.` }
  if (tem(/\bmaior(es)? (gasto|gastos|despesa)\b/)) { const p = quandoFoi(n, hoje), xs = liquidos(d).filter(l => l.tipo === 'gasto' && l.data >= p.de && l.data <= p.ate).sort((a, b) => b.valor - a.valor).slice(0, 3); return { texto: xs.length ? `Os maiores ${p.nome}:\n${linhas(xs.map(l => `${l.descricao} **${brl(l.valor)}** em ${fmt(l.data)}`))}` : `Nenhum gasto ${p.nome}.` } }
  if (tem(/\b(economizar|cortar|dica)\b/)) { const c = porCategoria(d, mes).filter(x => x.cat && !/^(casa|saude)$/.test(x.id)).slice(0, 2), a = assinaturas(d, hoje); return { texto: c.length ? `Olhando ${nomeMes(mes)}:\n${linhas([...c.map(x => `${x.cat!.nome} levou ${brl(x.total)}. Cortar 10% devolve ${brl(Math.round(x.total * .1))}.`), ...(a.itens.length ? [`Assinaturas somam ${brl(a.ano)} por ano. Vale rever as que você não usa.`] : [])])}` : 'Anote alguns gastos e eu te digo onde dá para cortar.' } }
  if (tem(/\bmedia\b/) || tem(/\bpor (dia|mes|semana)\b/) && tem(/\bgast/)) {
    const ms = [1, 2, 3].map(k => somaMes(mes, -k)).filter(m => gastoAte(d, m) > 0), id = adivinharCategoria(d, n.replace(/\b(media|mes|dia|semana)\b/g, ''), 'gasto'), de = (m: string) => id ? porCategoria(d, m).find(x => x.id === raiz(d.categorias, id)?.id)?.total ?? 0 : gastoAte(d, m)
    if (!ms.length) return { texto: 'Ainda não tenho um mês fechado para fazer a média.' }
    const m = Math.round(ms.reduce((s, x) => s + de(x), 0) / ms.length); return { texto: `${id ? `Com ${raiz(d.categorias, id)!.nome.toLowerCase()}, sua` : 'Sua'} média é **${brl(m)}** por mês, uns ${brl(Math.round(m / 30.4))} por dia. Contei ${ms.length === 1 ? 'o último mês' : `os últimos ${ms.length} meses`}.` }
  }
  if (tem(/\b(compar\w+|mais que|menos que|em relacao)\b/)) {
    const c = comparaMes(d, hoje), a = new Map(porCategoria(d, mes, hoje).map(x => [x.id, x.total])), ant = somaMes(mes, -1), b = new Map(porCategoria(d, ant, diaNoMes(ant, Number(hoje.slice(8)))).map(x => [x.id, x.total]))
    const difs = [...new Set([...a.keys(), ...b.keys()])].map(k => ({ c: d.categorias.find(x => x.id === k), v: (a.get(k) ?? 0) - (b.get(k) ?? 0) })).filter(x => x.v).sort((x, y) => Math.abs(y.v) - Math.abs(x.v)).slice(0, 4)
    return { texto: c.antes ? `Até hoje foram **${brl(c.agora)}**, ${c.dif >= 0 ? `${brl(c.dif)} a mais` : `${brl(-c.dif)} a menos`} que no mesmo ponto de ${nomeMes(ant)}:\n${linhas(difs.map(x => `${x.c?.icone ?? '💸'} ${x.c?.nome ?? 'Sem categoria'}: ${x.v > 0 ? '+' : '−'}${brl(Math.abs(x.v))}`))}` : 'Ainda não tenho o mês passado para comparar.' }
  }
  if (tem(/\b(economizei|economia|poupei|sobrou|guardei)\b/) && tem(/\b(mes|ano|quanto)\b/)) {
    const p = quandoFoi(n, hoje), tot = (t: string) => d.lancamentos.filter(l => l.tipo === t && l.data >= p.de && l.data <= p.ate).reduce((s, l) => s + l.valor, 0), e = tot('entrada'), g = tot('gasto')
    return { texto: `${p.nome[0].toUpperCase() + p.nome.slice(1)} entraram ${brl(e)} e saíram ${brl(g)}: ${e >= g ? `sobraram **${brl(e - g)}**` : `faltaram **${brl(g - e)}**`}${e > g ? `, ${Math.round((e - g) / e * 100)}% do que entrou` : ''}.` }
  }
  if (tem(/\b(gastei|gasto|gastos|gastamos|saiu|gastando)\b/)) {
    // lugar exato: "quanto gastei com uber?" soma só o Uber, e não todo o transporte
    const lugar = /\b(?:com|n[ao]s?|em)\s+(?:[oa]s?\s+)?([a-z0-9][\w ]*?)\s*(?:(?:n?[eo]ss?e|neste|no|em|esta|essa|hoje|ontem|este|mes|semana|ano)\b.*)?\??$/.exec(n)?.[1]?.trim()
    if (lugar && lugar.length > 2 && !d.categorias.some(c => plano(c.nome) === lugar) && !MONTHS.some(m => plano(m) === lugar)) {
      const p = quandoFoi(n, hoje), re = new RegExp(`\\b${lugar.replace(/[^\w ]/g, '.')}`), ls = liquidos(d).filter(l => l.tipo === 'gasto' && l.data >= p.de && l.data <= p.ate && re.test(plano(l.descricao)))
      if (ls.length) return { texto: `Com **${ls[0].descricao}** você gastou **${brl(ls.reduce((s, l) => s + l.valor, 0))}** ${p.nome}, em ${ls.length} ${ls.length === 1 ? 'vez' : 'vezes'}.` }
    }
    const p = quandoFoi(n, hoje), semPeriodo = n.replace(/\b(neste|nesse|este|esse|no|do) mes\b/g, ''), id = adivinharCategoria(d, semPeriodo, 'gasto'), cat: Categoria | undefined = id ? d.categorias.find(c => c.id === id) : undefined
    const ls = liquidos(d).filter(l => l.tipo === 'gasto' && l.data >= p.de && l.data <= p.ate && (!cat || l.categoriaId === cat.id || d.categorias.find(c => c.id === l.categoriaId)?.pai === cat.id)), tot = ls.reduce((s, l) => s + l.valor, 0)
    const cmp = !cat && p.nome === 'neste mês' ? comparaMes(d, hoje) : null
    return { texto: `${cat ? `${cat.icone} Com ${cat.nome.toLowerCase()}, você` : 'Você'} gastou **${brl(tot)}** ${p.nome}${ls.length ? `, em ${ls.length} ${ls.length === 1 ? 'lançamento' : 'lançamentos'}` : ''}.${cmp && cmp.antes ? ` ${cmp.dif > 0 ? 'São' : 'São'} ${brl(Math.abs(cmp.dif))} ${cmp.dif > 0 ? 'a mais' : 'a menos'} que no mesmo dia do mês passado.` : ''}${!cat && ls.length && p.de.slice(0, 7) === mes ? `\n${linhas(porCategoria(d, mes, p.ate).slice(0, 3).map(x => `${x.cat?.icone ?? '💸'} ${x.cat?.nome ?? 'Sem categoria'}: ${brl(x.total)}`))}` : ''}` }
  }
  if (tem(/\b(entrou|recebi|ganhei|renda)\b/)) { const p = quandoFoi(n, hoje), t = liquidos(d).filter(l => l.tipo === 'entrada' && l.data >= p.de && l.data <= p.ate).reduce((s, l) => s + l.valor, 0); return { texto: `Entrou **${brl(t)}** ${p.nome}.` } }
  if (tem(/\b(mercado|lista|comprar|compras|desejos?)\b/)) {
    const l: Lista = tem(/\bdesejos?\b/) ? 'desejos' : 'mercado', xs = d.itens.filter(i => (l === 'desejos' ? i.lista === l : i.lista !== 'desejos') && !i.feito); return { texto: xs.length ? `Falta comprar:\n${linhas(xs.slice(0, 15).map(i => `${i.nome}${i.lista === 'urgentes' ? ' ⏰' : ''}`))}` : 'A lista está vazia ✨' } }
  if (tem(/\b(casa|limpeza|rotina|habitos?|cuidados?)\b/)) { const c = daCasa(d, hoje).filter(x => x.faltam <= 7), h = habitosDeHoje(d, hoje).filter(x => !x.dias.includes(hoje)); return { texto: c.length || h.length ? linhas([...c.map(x => `${x.c.icone} ${x.c.nome}: ${x.faltam < 0 ? `atrasado há ${-x.faltam} ${x.faltam === -1 ? 'dia' : 'dias'}` : x.faltam === 0 ? 'é hoje' : `em ${x.faltam} ${x.faltam === 1 ? 'dia' : 'dias'}`}`), ...h.map(x => `${x.icone} ${x.nome}: falta hoje`)]) : 'Casa e hábitos em dia ✨' } }
  if (tem(/\b(saldo|quanto (eu )?tenho|quanto tem|dinheiro|livre|sobra|sobrou|resumo|como (eu )?(estou|to|ta|esta))\b/)) {
    const c = acharConta(d, n); if (c) { const x = d.contas.find(y => y.id === c.id)!, v = naConta(d, c.id, hoje), g = guardadoDaConta(d, c.id, hoje); return { texto: x.tipo === 'cartao' ? `${x.icone} ${x.nome}: ${v < 0 ? `${brl(-v)} a pagar` : 'nada a pagar'}.` : `${x.icone} ${x.nome}: **${brl(v)}**${g ? `, mais ${brl(g)} guardados` : ''}.` } }
    const l = livreAgora(d, hoje); return { texto: `Você tem **${brl(nasContas(d, hoje))}** na conta${guardadoTotal(d, hoje) ? ` e **${brl(guardadoTotal(d, hoje))}** guardados` : ''}. Tirando o que falta pagar, ficam ${l.livre >= 0 ? `**${brl(l.livre)}** livres` : `**${brl(-l.livre)}** faltando`} até ${fmt(l.ate)}. Gastou ${brl(gastoAte(d, mes, hoje))} em ${nomeMes(mes)}.` }
  }
  // "quando vence a luz?"
  const c = melhor(d.compromissos, n); if (c && tem(/\bquando\b/)) { const r = vencimentos(c, hoje, mais(hoje, 400))[0]; if (r) return { texto: `**${c.nome}** ${brl(c.valor)}: ${diaTexto(r, hoje)}.` } }
  return null
}

/** perguntas que ele sempre entende, com palavras que costumam aparecer em volta delas */
const PEDIDOS: [string, string][] = [['Quanto gastei este mês?', 'gasto gastei despesa saiu torrei fui foi'], ['O que vence essa semana?', 'conta boleto pagar vencer atrasado'], ['Quanto eu tenho?', 'saldo dinheiro grana bufunfa banco conta sobrou'], ['Posso gastar 100?', 'posso comprar da caro vale'], ['Como fecha o mês?', 'futuro previsao fim acabar vai dar'],
  ['O que falta comprar?', 'lista mercado feira compras acabou'], ['Como estão os limites?', 'orcamento limite categoria passei'], ['Quanto tenho nos envelopes?', 'envelope guardado meta juntei reserva'], ['Quais são minhas assinaturas?', 'streaming mensal assino plano'], ['Quanto tenho investido?', 'investimento acao rendeu carteira cdb'], ['O que falta na casa?', 'limpar arrumar casa habito rotina'], ['Dica para economizar', 'economia cortar poupar gastar menos']]
/** os pedidos mais parecidos com o que a pessoa escreveu */
export function pedidosPerto(pedido: string, fora?: string, quantos = 4): string[] {
  const ps = plano(pedido).split(/\W+/).filter(p => p.length > 2 && !/^(como|que|qual|quais|quanto|quando|para|esta|este|esse|essa|meu|minha|com|uma|tem|vai)$/.test(p)).map(p => p.slice(0, 5))
  return PEDIDOS.map(([t, dica], i) => { const k = plano(`${t} ${dica}`); return { t, v: ps.filter(p => new RegExp(`\\b${p}`).test(k)).length - i / 100 } }).filter(x => x.t !== fora).sort((a, b) => b.v - a.v).slice(0, quantos).map(x => x.t)
}
/** Sugestões embaixo da caixa: mudam com a hora e com o que está pendente. */
export function chipsDaHora(d: Data, agora = new Date()): string[] {
  const h = agora.getHours(), v = emAberto(d, 7)[0]
  return [...(v ? ['O que vence essa semana?'] : []), ...(h < 12 ? ['Quanto eu tenho?', 'Posso gastar 50?', 'O que falta comprar?', 'Como fecha o mês?'] : h < 18 ? ['Gastei 25 no almoço', 'Quanto gastei este mês?', 'Posso gastar 100?', 'Coloca pão na lista'] : ['Quanto gastei hoje?', 'Como fecha o mês?', 'O que falta na casa?', 'Dica para economizar']), 'Recibo do dia', 'Ajuda']
}
