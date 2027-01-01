/*
 * A conversa com o Gibi, guardada só neste aparelho. A janelinha e a tela inteira leem a mesma.
 * Com a cifra ligada ela não é gravada.
 */
import { useSyncExternalStore } from 'react'
import { cofreAberto } from './cofre'
import type { Acao } from './conversa'
import type { Data } from './types'

export interface Msg {
  de: 'eu' | 'gibi'; texto: string; at?: string
  acoes?: Acao[]; fora?: number[]; sugestoes?: string[]; feito?: Data; desfeito?: boolean
  /** o que foi feito, para as mensagens de outra vez */
  resumo?: string[]
  /** o pedido que gerou esta resposta */
  pergunta?: string; voto?: 'bom' | 'ruim'
  /** ele não entendeu: a sugestão que a pessoa tocar ensina o que a pergunta queria dizer */
  aprende?: boolean
  /** veio do cérebro, e com quais dados */
  doCerebro?: boolean; usou?: string
  /** resposta do cérebro ainda chegando */
  escrevendo?: boolean
  anexo?: string
  /** extrato ou fatura esperando a pessoa conferir (não volta depois de fechar o app) */
  importar?: File
}
const CHAVE = 'algibeira:conversa', MAX = 80
const ler = (): Msg[] => { try { const x = JSON.parse(localStorage.getItem(CHAVE) ?? '[]') as Msg[]; return Array.isArray(x) ? x.filter(m => typeof m?.texto === 'string') : [] } catch { return [] } }
let msgs: Msg[] = ler()
const ouvintes = new Set<() => void>()
// proposta que não foi confirmada não volta: os dados podem ter mudado
const gravar = () => { try { if (msgs.length && !cofreAberto()) localStorage.setItem(CHAVE, JSON.stringify(msgs.filter(m => !m.escrevendo).map(({ de, texto, at, resumo, desfeito, pergunta, voto, doCerebro, usou, anexo }) => ({ de, texto, at, resumo, desfeito, pergunta, voto, doCerebro, usou, anexo })))); else localStorage.removeItem(CHAVE) } catch { /* sem espaço */ } }
export const conversaAtual = () => msgs
export const mudarConversa = (f: (m: Msg[]) => Msg[]) => { const escrevia = msgs.some(m => m.escrevendo); msgs = f(msgs).slice(-MAX); if (!escrevia || !msgs.some(m => m.escrevendo)) gravar(); ouvintes.forEach(o => o()) }
export const useMsgs = () => useSyncExternalStore(cb => { ouvintes.add(cb); return () => { ouvintes.delete(cb) } }, conversaAtual)
