/* Lembretes no aparelho: contas, casa e compras com prazo. O plano é puro; quem agenda é o Android (com o app fechado) ou a aba aberta. */
import { cofreAberto } from './cofre'
import type { Data } from './types'
import { agenda, doMes, mais, mesDe, orcamento, pontoEm, raiz, somaMes, ultimoDia } from './contas'
import { brl } from './dinheiro'
import { daCasa, valeEm } from './rotina'
import { fmt, iso, parse, today } from './date'
import { proximos } from './fichas'
import { aportouNoMes } from './render'
import { nativo } from './nativo'

export interface Aviso { id: number; chave: string; quando: Date; titulo: string; texto: string; extra?: Extra }
/** de qual conta e vencimento é, ou que tela abrir ao tocar */
export interface Extra { c?: string; ref?: string; ir?: string; /** aceita resposta escrita ou falada */ r?: 1 }
/** número estável a partir do texto: o Android identifica o aviso por número */
const numero = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 2_000_000_000 + 1 }

/** atualizar o banco: a conexão grátis da Pluggy só busca na hora quando a própria pessoa pede lá */
export function avisosDoBanco(d: Data, agora = new Date(), dias = 14): Aviso[] {
  const hoje = iso(agora); return Array.from({ length: dias }, (_, k) => mais(hoje, k)).flatMap(dia => [...new Set(d.settings.lembrarBanco)].map(h => { const quando = parse(dia), [hh, mm] = h.split(':').map(Number); quando.setHours(hh, mm, 0, 0); return { id: numero(`banco:${dia}:${h}`), chave: `banco:${dia}:${h}`, quando, titulo: 'Atualizar os gastos do banco', texto: 'Toque, atualize na Pluggy e volte para o Algibeira', extra: { ir: 'pluggy' } } })).filter(x => x.quando > agora)
}
export function planejarAvisos(d: Data, agora = new Date(), dias = 45): Aviso[] {
  const a = d.settings.avisos; if (!a) return []
  // a tela de bloqueio não mostra valores se a pessoa usa PIN ou esconde os números
  const quieto = !!(d.settings.pinHash || d.settings.discreto || cofreAberto()), v = (c: number) => quieto ? '' : ` · ${brl(c)}`, hoje = iso(agora), [h, m] = a.hora.split(':').map(Number), out: Aviso[] = []
  const por = (dia: string, chave: string, titulo: string, texto: string, hora?: string, extra?: Extra) => { const q = parse(dia), [hh, mm] = hora ? hora.split(':').map(Number) : [h, m]; q.setHours(hh, mm, 0, 0); if (q > agora) out.push({ id: numero(chave), chave, quando: q, titulo, texto, extra }) }
  for (const x of agenda(d, hoje, mais(hoje, dias)).filter(x => !x.pago)) {
    const paga = x.c.direcao === 'pagar', k = `${x.c.id}:${x.chave}`
    const antes = x.c.lembrar?.antes ?? a.antes, hora = x.c.lembrar?.hora, extra = { c: x.c.id, ref: x.chave }
    if ((paga || x.c.lembrar) && antes > 0) por(mais(x.ref, -antes), `${k}:antes`, `${x.c.nome} ${paga ? 'vence' : 'entra'} ${antes === 1 ? 'amanhã' : `em ${antes} dias`}`, `Dia ${fmt(x.ref)}${v(x.valor)}`, hora, extra)
    por(x.ref, k, paga ? `${x.c.nome} vence hoje` : `Hoje entra ${x.c.nome}`, paga ? `Pague e marque no app${v(x.valor)}` : `Confira se caiu${v(x.valor)}`, hora, extra)
  }
  for (const { c, quando } of daCasa(d, hoje)) por(quando < hoje ? hoje : quando, `casa:${c.id}:${quando}`, `${c.icone} ${c.nome}`, 'Está na hora de cuidar disso')
  for (const x of d.habitos) if (x.hora && !x.arquivado) for (let k = 0; k < 7; k++) { const dia = mais(hoje, k); if (valeEm(x, dia) && !x.dias.includes(dia)) por(dia, `habito:${x.id}:${dia}`, `${x.icone} ${x.nome}`, x.meta ? `Meta de hoje: ${x.meta} ${x.unidade ?? ''}`.trim() : 'Bora marcar o de hoje?', x.hora) }
  for (const c of d.compromissos) if (c.assinatura && c.repete === 'anual' && !c.pausado) { const v = agenda({ ...d, compromissos: [c] }, hoje, mais(hoje, dias)).find(x => !x.pago); if (v) por(mais(v.ref, -7), `renova:${c.id}:${v.ref}`, `${c.nome} renova em 7 dias`, `É a anual${quieto ? '' : ` de ${brl(v.valor)}`}. Ainda usa?`) }
  for (const i of d.itens) if (i.prazo && !i.feito && i.lista !== 'desejos') por(i.prazo, `item:${i.id}`, `Comprar ${i.nome}`, 'O prazo é hoje')
  for (const c of d.compromissos) if (c.teste && !c.pausado) por(mais(c.teste, -2), `teste:${c.id}`, `O teste grátis de ${c.nome} acaba em 2 dias`, 'Cancele se não quiser continuar')
  for (const i of d.itens) if (i.lista === 'desejos' && i.lembrarEm) por(i.lembrarEm, `esperou:${i.id}:${i.lembrarEm}`, `Ainda quer ${i.nome}?`, 'Você esperou um dia. Se passou a vontade, é só apagar', undefined, { ir: 'compras' })
  for (const i of d.itens) if (i.lista === 'desejos') por(mais(i.criadoEm.slice(0, 10), 30), `desejo:${i.id}`, `Ainda quer ${i.nome}?`, 'Já se passaram 30 dias desde que você anotou')
  for (const i of d.investimentos) if (i.vencimento && pontoEm(i).atual > 0) { por(mais(i.vencimento, -7), `venc7:${i.id}`, `${i.nome} vence em 7 dias`, 'Pense no que fazer com esse dinheiro'); por(i.vencimento, `venc:${i.id}`, `${i.nome} vence hoje`, 'Confira se o dinheiro caiu na conta') }
  if (d.investimentos.length) por(`${somaMes(mesDe(hoje), 1)}-01`, 'carteira', 'Hora de atualizar a carteira', 'Abra Dinheiro, Investir e ponha quanto cada um vale hoje')
  // à noite: dá para responder na própria notificação, inclusive no relógio
  if (a.noite) for (let k = 0; k < 7; k++) { const dia = mais(hoje, k); if (k || !d.lancamentos.some(l => l.tipo === 'gasto' && l.data === hoje && !l.compromissoId)) por(dia, `noite:${dia}`, 'Gastou algo hoje?', 'Responda aqui: “café 6”', a.noite, { r: 1 }) }
  // o dia seguinte ao gasto que cruzou 80% ou o limite do mês
  const mes = mesDe(hoje), orc = orcamento(d, mes)
  for (const i of [...orc.itens, ...orc.subs]) if (i.nivel !== 'ok') {
    let s = 0; const xs = doMes(d, mes, 'gasto').filter(l => l.data <= hoje && (i.cat.pai ? l.categoriaId === i.cat.id : raiz(d.categorias, l.categoriaId)?.id === i.cat.id)).sort((p, q) => p.data.localeCompare(q.data)), alvo = i.nivel === 'passou' ? i.limite + 1 : i.limite * .8, cruzou = xs.find(l => (s += l.valor) >= alvo)
    if (cruzou) por(mais(cruzou.data, 1), `orc:${i.cat.id}:${mes}:${i.nivel}`, i.nivel === 'passou' ? `${i.cat.icone} ${i.cat.nome} passou do limite` : `${i.cat.icone} ${i.cat.nome} já usou 80% do limite`, i.nivel === 'passou' ? 'Veja o que dá para segurar até o fim do mês' : `Faltam ${ultimoDia(mes) - Number(hoje.slice(8))} dias para o mês acabar`, undefined, { ir: 'orcamento' })
  }
  if (d.settings.resumos !== false) {
    const seg = mais(hoje, (8 - parse(hoje).getDay()) % 7 || 7); if (d.lancamentos.length) { por(seg, `resumo:${seg}`, 'Como foi a sua semana?', 'O Gibi separou para onde foi o dinheiro', undefined, { ir: 'insights' }); por(`${somaMes(mes, 1)}-01`, `fecha:${mes}`, 'O mês fechou!', 'Veja o que deu certo e o que ajustar', undefined, { ir: 'planejar' }) }
  }
  for (const p of proximos(d, hoje)) {
    const extra = { ir: 'vida' }, venc = p.data < hoje
    for (const n of p.antes) por(mais(p.data, -n), `vida:${p.chave}:${n}`, `${p.icone} ${p.nome} ${n === 1 ? 'amanhã' : `em ${n} dias`}`, p.f.tipo === 'aniversario' && p.f.presente && !quieto ? `Ideia de presente: ${p.f.presente}` : `Dia ${fmt(p.data)}${p.hora ? `, às ${p.hora}` : ''}`, undefined, extra)
    if (!venc) por(p.data, `vida:${p.chave}`, `${p.icone} ${p.nome} hoje`, p.hora ? `Às ${p.hora}` : 'Toque para ver', undefined, extra)
  }
  // remédio: uma por horário, nos próximos 7 dias; o que já foi tomado hoje não toca. Com PIN, o nome não aparece
  for (const f of d.fichas) if (f.tipo === 'remedio' && !f.arquivado) for (let k = 0; k < 7; k++) (f.horas ?? []).forEach((h, i) => { const dia = mais(hoje, k); if (k || i >= (f.tomou?.[hoje] ?? 0)) por(dia, `dose:${f.id}:${dia}:${h}`, quieto ? '💊 Hora do remédio' : `💊 ${f.nome}`, `Das ${h}. Toque para marcar`, h, { ir: 'vida' }) })
  for (const f of d.fichas) if (f.tipo === 'despensa' && f.ate && (f.qtd ?? 0) > 0) por(mais(f.ate, -3), `valid:${f.id}:${f.ate}`, `🥫 ${f.nome} vence em 3 dias`, 'Está na sua despensa', undefined, { ir: 'compras' })
  if (d.settings.metaAporte && aportouNoMes(d, mes) < d.settings.metaAporte) por(`${mes}-25`, `aporte:${mes}`, '📈 Aporte do mês', 'Ainda falta para a sua meta de investir', undefined, { ir: 'carteira' })
  // cópia de segurança parada há 30 dias (quem sincroniza ou usa a pasta não precisa)
  if (!d.settings.nuvemLigada && d.lancamentos.length > 20) { const u = d.settings.ultimoBackup ?? d.lancamentos.reduce((m, l) => l.criadoEm && l.criadoEm < m ? l.criadoEm : m, agora.toISOString()).slice(0, 10), dia = mais(u, 30); por(dia < hoje ? mais(hoje, 7) : dia, 'backup', 'Faz um mês sem backup', 'Baixe uma cópia ou ligue a cópia automática em Ajustes', undefined, { ir: 'ajustes' }) }
  return juntarDoDia(out).sort((x, y) => x.quando.getTime() - y.quando.getTime()).slice(0, 60)
}

/** no mesmo horário chega um aviso só, com a lista dentro */
function juntarDoDia(xs: Aviso[]): Aviso[] {
  const g = new Map<number, Aviso[]>(); for (const x of xs) g.set(x.quando.getTime(), [...(g.get(x.quando.getTime()) ?? []), x])
  return [...g.values()].map(v => v.length < 3 ? v : [{ id: numero(v.map(x => x.chave).join()), chave: v.map(x => x.chave).join('|'), quando: v[0].quando, titulo: `${v.length} lembretes para hoje`, texto: v.map(x => x.titulo).join(' · ') }]).flat()
}
/** pede a permissão do sistema; devolve se foi concedida */
export async function permitirAvisos(): Promise<boolean> {
  if (nativo) { const { LocalNotifications: L } = await import('@capacitor/local-notifications'); return (await L.requestPermissions()).display === 'granted' }
  if (typeof Notification === 'undefined') return false
  return (Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission) === 'granted'
}
/** Android: troca tudo que estava agendado pelo plano de agora. */
export async function agendarNoAparelho(d: Data) {
  if (!nativo) return
  const { LocalNotifications: L } = await import('@capacitor/local-notifications'), { notifications: velhos } = await L.getPending()
  await registrarBotoes()
  if (velhos.length) await L.cancel({ notifications: velhos.map(n => ({ id: n.id })) })
  const xs = [...planejarAvisos(d), ...avisosDoBanco(d), ...adiados()]; if (!xs.length || (await L.checkPermissions()).display !== 'granted') return
  await L.createChannel({ id: 'contas', name: 'Contas e rotina', description: 'O que vence e os cuidados da casa', importance: 4, visibility: 0 })
  await L.schedule({ notifications: xs.map(x => ({ id: x.id, title: x.titulo, body: x.texto, channelId: 'contas', extra: x.extra, ...(x.extra?.c ? { actionTypeId: 'conta' } : x.extra?.r ? { actionTypeId: 'gasto' } : x.extra?.ir === 'pluggy' ? { actionTypeId: 'banco' } : {}), schedule: { at: x.quando, allowWhileIdle: true } })) })
}
const ADIA = 'algibeira:adiados'
/** "Lembrar amanhã": fica guardado fora do plano, que é refeito a cada mudança */
export function adiar(titulo: string, texto: string, extra: Extra) { const q = new Date(Date.now() + 864e5), chave = `adiado:${extra.c ?? titulo}`; try { localStorage.setItem(ADIA, JSON.stringify([...adiados().filter(x => x.chave !== chave), { id: numero(chave), chave, quando: q, titulo, texto, extra }])) } catch { /* sem espaço: perde só este lembrete */ } }
function adiados(): Aviso[] { try { return (JSON.parse(localStorage.getItem(ADIA) ?? '[]') as (Omit<Aviso, 'quando'> & { quando: string })[]).map(x => ({ ...x, quando: new Date(x.quando) })).filter(x => x.quando > new Date()) } catch { return [] } }
let botoes = false
async function registrarBotoes() {
  if (botoes) return
  botoes = true; const { LocalNotifications: L } = await import('@capacitor/local-notifications')
  await L.registerActionTypes({ types: [{ id: 'conta', actions: [{ id: 'pago', title: 'Já resolvi' }, { id: 'amanha', title: 'Lembrar amanhã' }] }, { id: 'banco', actions: [{ id: 'abrir', title: 'Abrir a Pluggy', foreground: true }] }, { id: 'gasto', actions: [{ id: 'anotar', title: 'Anotar', input: true, inputButtonTitle: 'Anotar', inputPlaceholder: 'café 6' }] }] })
}
export interface Toque { acao: string; resposta?: string; titulo: string; texto: string; extra: Extra }
export function ouvirToques(f: (t: Toque) => void) {
  if (!nativo) return () => { /* só no Android */ }
  const h = import('@capacitor/local-notifications').then(({ LocalNotifications: L }) => L.addListener('localNotificationActionPerformed', a => f({ acao: a.actionId, resposta: a.inputValue, titulo: a.notification.title, texto: a.notification.body, extra: (a.notification.extra as Extra | null) ?? {} })))
  return () => void h.then(x => x.remove())
}
/** Navegador: com o app aberto, mostra o que passou do horário hoje e ainda não foi mostrado. */
export function avisarNaAba(d: Data, mostrar: (a: Aviso) => void) {
  if (nativo || !d.settings.avisos) return
  const K = 'algibeira:avisados', hoje = today(), ini = parse(hoje); let vistos: string[] = []
  try { vistos = (JSON.parse(localStorage.getItem(K) ?? '[]') as string[]).filter(x => x.startsWith(hoje)) } catch { /* começa vazio */ }
  const xs = planejarAvisos(d, ini, 7).filter(x => x.quando <= new Date() && !vistos.includes(`${hoje} ${x.chave}`)); if (!xs.length) return
  try { localStorage.setItem(K, JSON.stringify([...vistos, ...xs.map(x => `${hoje} ${x.chave}`)])) } catch { return }
  for (const x of xs.slice(0, 3)) { mostrar(x); if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) try { new Notification(x.titulo, { body: x.texto, tag: x.chave, icon: '/icon-192.png' }) } catch { /* o Chrome do Android só aceita pelo service worker */ } }
}
