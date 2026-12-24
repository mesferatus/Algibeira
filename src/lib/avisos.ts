/* Lembretes no aparelho: contas, casa e compras com prazo. O plano é puro; quem agenda é o Android (com o app fechado) ou a aba aberta. */
import type { Data } from './types'
import { agenda, mais, mesDe, pontoEm, somaMes } from './contas'
import { brl } from './dinheiro'
import { daCasa, valeEm } from './rotina'
import { fmt, iso, parse, today } from './date'
import { nativo } from './nativo'

export interface Aviso { id: number; chave: string; quando: Date; titulo: string; texto: string }
/** número estável a partir do texto: o Android identifica o aviso por número */
const numero = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 2_000_000_000 + 1 }

export function planejarAvisos(d: Data, agora = new Date(), dias = 45): Aviso[] {
  const a = d.settings.avisos; if (!a) return []
  // a tela de bloqueio não mostra valores se a pessoa usa PIN ou esconde os números
  const quieto = !!(d.settings.pinHash || d.settings.discreto), v = (c: number) => quieto ? '' : ` · ${brl(c)}`, hoje = iso(agora), [h, m] = a.hora.split(':').map(Number), out: Aviso[] = []
  const por = (dia: string, chave: string, titulo: string, texto: string, hora?: string) => { const q = parse(dia), [hh, mm] = hora ? hora.split(':').map(Number) : [h, m]; q.setHours(hh, mm, 0, 0); if (q > agora) out.push({ id: numero(chave), chave, quando: q, titulo, texto }) }
  for (const x of agenda(d, hoje, mais(hoje, dias)).filter(x => !x.pago)) {
    const paga = x.c.direcao === 'pagar', k = `${x.c.id}:${x.chave}`
    if (paga && a.antes > 0) por(mais(x.ref, -a.antes), `${k}:antes`, `${x.c.nome} vence ${a.antes === 1 ? 'amanhã' : `em ${a.antes} dias`}`, `Dia ${fmt(x.ref)}${v(x.valor)}`)
    por(x.ref, k, paga ? `${x.c.nome} vence hoje` : `Hoje entra ${x.c.nome}`, paga ? `Pague e marque no app${v(x.valor)}` : `Confira se caiu${v(x.valor)}`)
  }
  for (const { c, quando } of daCasa(d, hoje)) por(quando < hoje ? hoje : quando, `casa:${c.id}:${quando}`, `${c.icone} ${c.nome}`, 'Está na hora de cuidar disso')
  for (const x of d.habitos) if (x.hora && !x.arquivado) for (let k = 0; k < 7; k++) { const dia = mais(hoje, k); if (valeEm(x, dia) && !x.dias.includes(dia)) por(dia, `habito:${x.id}:${dia}`, `${x.icone} ${x.nome}`, x.meta ? `Meta de hoje: ${x.meta} ${x.unidade ?? ''}`.trim() : 'Bora marcar o de hoje?', x.hora) }
  for (const c of d.compromissos) if (c.assinatura && c.repete === 'anual' && !c.pausado) { const v = agenda({ ...d, compromissos: [c] }, hoje, mais(hoje, dias)).find(x => !x.pago); if (v) por(mais(v.ref, -7), `renova:${c.id}:${v.ref}`, `${c.nome} renova em 7 dias`, `É a anual${quieto ? '' : ` de ${brl(v.valor)}`}. Ainda usa?`) }
  for (const i of d.itens) if (i.prazo && !i.feito && i.lista !== 'desejos') por(i.prazo, `item:${i.id}`, `Comprar ${i.nome}`, 'O prazo é hoje')
  for (const c of d.compromissos) if (c.teste && !c.pausado) por(mais(c.teste, -2), `teste:${c.id}`, `O teste grátis de ${c.nome} acaba em 2 dias`, 'Cancele se não quiser continuar')
  for (const i of d.itens) if (i.lista === 'desejos') por(mais(i.criadoEm.slice(0, 10), 30), `desejo:${i.id}`, `Ainda quer ${i.nome}?`, 'Já se passaram 30 dias desde que você anotou')
  for (const i of d.investimentos) if (i.vencimento && pontoEm(i).atual > 0) { por(mais(i.vencimento, -7), `venc7:${i.id}`, `${i.nome} vence em 7 dias`, 'Pense no que fazer com esse dinheiro'); por(i.vencimento, `venc:${i.id}`, `${i.nome} vence hoje`, 'Confira se o dinheiro caiu na conta') }
  if (d.investimentos.length) por(`${somaMes(mesDe(hoje), 1)}-01`, 'carteira', 'Hora de atualizar a carteira', 'Abra Investimentos e ponha quanto cada um vale hoje')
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
  if (velhos.length) await L.cancel({ notifications: velhos.map(n => ({ id: n.id })) })
  const xs = planejarAvisos(d); if (!xs.length || (await L.checkPermissions()).display !== 'granted') return
  await L.createChannel({ id: 'contas', name: 'Contas e rotina', description: 'O que vence e os cuidados da casa', importance: 4, visibility: 0 })
  await L.schedule({ notifications: xs.map(x => ({ id: x.id, title: x.titulo, body: x.texto, channelId: 'contas', schedule: { at: x.quando, allowWhileIdle: true } })) })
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
