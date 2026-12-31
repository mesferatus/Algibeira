/* Recursos do Android que o navegador não tem (AparelhoPlugin.java). Num APK antigo ou no navegador, cada um falha quieto. */
import { cofreAberto } from './cofre'
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import type { Data } from './types'
import { nativo } from './nativo'
import { brl } from './dinheiro'
import { emAberto, livreAgora, nasContas } from './contas'
import { fmt, today } from './date'

export interface Pedido { atalho?: string; texto?: string; titulo?: string; nome?: string; tipo?: string; base64?: string; erro?: string }
/** aviso do Itaú guardado pelo Android (AvisoBanco.java) */
export interface Aviso { id: string; app: string; titulo: string; texto: string; em: number }
interface Plugin {
  pegarPedido(): Promise<Pedido>; addListener(e: 'pedido', f: () => void): Promise<PluginListenerHandle>
  telaAcesa(o: { ligado: boolean }): Promise<void>; esconder(o: { ligado: boolean }): Promise<void>; imprimir(o: { nome: string }): Promise<void>
  temDigital(): Promise<{ pode: boolean }>; digital(): Promise<{ ok: boolean }>
  ouvir(): Promise<{ texto: string }>; falar(o: { texto: string }): Promise<void>; calar(): Promise<void>; lerFoto(o: { base64: string }): Promise<{ texto: string }>
  escolherPasta(): Promise<{ uri?: string; nome?: string }>; gravarNaPasta(o: { uri: string; nome: string; texto: string }): Promise<void>; lerDaPasta(o: { uri: string; nome: string }): Promise<{ texto?: string }>
  avisos(): Promise<{ ligado: boolean; itens: Aviso[] }>; tirarAvisos(o: { ids: string[] }): Promise<void>; liberarAvisos(o: { app: boolean }): Promise<void>; addListener(e: 'aviso', f: () => void): Promise<PluginListenerHandle>
  widget(o: { titulo: string; valor: string; linha: string }): Promise<void>
}
export const Aparelho = registerPlugin<Plugin>('Aparelho')
const quieto = (p: Promise<unknown>) => void p.catch(() => { /* APK antigo ou navegador */ })

/** o que chegou de fora: atalho do ícone, widget, bloco rápido ou "Compartilhar" de outro app */
export function ouvirPedidos(f: (p: Pedido) => void) {
  if (!nativo) return () => { /* só no Android */ }
  const ver = () => quieto(Aparelho.pegarPedido().then(p => { if (Object.keys(p).length) f(p) })), h = Aparelho.addListener('pedido', ver)
  ver(); return () => quieto(h.then(x => x.remove()))
}
export const telaAcesa = (ligado: boolean) => { if (nativo) quieto(Aparelho.telaAcesa({ ligado })) }
export const esconderNosRecentes = (ligado: boolean) => { if (nativo) quieto(Aparelho.esconder({ ligado })) }
export const temDigital = async () => { try { return nativo && (await Aparelho.temDigital()).pode } catch { return false } }
export const pedirDigital = async () => { try { return nativo && (await Aparelho.digital()).ok } catch { return false } }

/** Imprime ou salva em PDF o que está na tela: no Android abre a janela de impressão do sistema. */
export function imprimirPainel(nome = 'Algibeira') {
  const c = document.documentElement.classList; c.add('print-panel')
  setTimeout(() => {
    if (!nativo) { window.print(); c.remove('print-panel'); return }
    // o Android desenha as páginas depois que a janela abre; a classe só some quando a pessoa volta ao app
    Aparelho.imprimir({ nome }).then(() => { const volta = () => { if (!document.hidden) { c.remove('print-panel'); window.removeEventListener('focus', volta) } }; setTimeout(() => window.addEventListener('focus', volta), 1500); setTimeout(() => c.remove('print-panel'), 120_000) }, () => c.remove('print-panel'))
  }, 80)
}

type Reconhece = { lang: string; onresult: (e: { results: { transcript: string }[][] }) => void; onend: () => void; onerror: () => void; start: () => void }
const doNavegador = () => { const w = window as unknown as Record<string, (new () => Reconhece) | undefined>; return w.SpeechRecognition ?? w.webkitSpeechRecognition }
export const podeOuvir = () => nativo || !!doNavegador()
/** escuta uma frase e devolve o texto (vazio se a pessoa desistiu) */
export async function ouvir(): Promise<string> {
  if (nativo) return (await Aparelho.ouvir()).texto
  const R = doNavegador(); if (!R) throw new Error('sem voz')
  return new Promise(res => { const r = new R(); let t = ''; r.lang = 'pt-BR'; r.onresult = e => { t = e.results[0][0].transcript }; r.onerror = () => { /* onend resolve */ }; r.onend = () => res(t); r.start() })
}
/** lê em voz alta (sem os sinais de negrito e lista) e avisa quando termina */
export async function falar(t: string): Promise<void> {
  const texto = t.replace(/\*\*/g, '').replace(/\n- /g, ', ').replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '')
  // o Android não conta quando acabou: espera o tempo médio de leitura
  if (nativo) { quieto(Aparelho.falar({ texto })); return new Promise(ok => setTimeout(ok, 700 + texto.length * 72)) }
  if (!('speechSynthesis' in window)) return
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(texto); u.lang = 'pt-BR'; u.pitch = 1.25
  return new Promise(ok => { u.onend = u.onerror = () => ok(); speechSynthesis.speak(u) })
}
export function calar() { if (nativo) quieto(Aparelho.calar()); else if ('speechSynthesis' in window) speechSynthesis.cancel() }

/** o que o widget mostra; com PIN ou valores escondidos, nenhum número vai para a tela inicial */
export function textoDoWidget(d: Data, hoje = today()) {
  const segredo = !!(d.settings.pinHash || d.settings.discreto || cofreAberto()), v = (c: number) => segredo ? 'R$ ••••' : brl(c), prox = emAberto(d, 31, hoje)[0], l = livreAgora(d, hoje)
  const falta = d.itens.filter(i => i.lista === 'urgentes' && !i.feito).length
  return { titulo: `Na conta: ${v(nasContas(d, hoje))}`, valor: `${v(l.livre)} livres`, linha: prox ? `${prox.c.nome} ${prox.ref < hoje ? 'venceu' : 'vence'} ${prox.ref === hoje ? 'hoje' : fmt(prox.ref)}` : falta ? `${falta} ${falta === 1 ? 'item urgente' : 'itens urgentes'} para comprar` : 'Nenhuma conta por perto' }
}
export const atualizarWidget = (d: Data) => { if (nativo) quieto(Aparelho.widget(textoDoWidget(d))) }

/** texto de uma foto, lido pelo próprio Android; null quando este APK ainda não tem o leitor */
export async function lerTextoDaFoto(b: Blob): Promise<string | null> {
  if (!nativo) return null
  const base64 = await new Promise<string>((ok, nao) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => nao(r.error ?? new Error('foto')); r.readAsDataURL(b) })
  try { return (await Aparelho.lerFoto({ base64 })).texto } catch (e) { if (/not implemented|unimplemented/i.test(`${(e as { code?: string }).code} ${(e as Error).message}`)) return null; throw e }
}
