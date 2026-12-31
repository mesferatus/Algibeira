import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Apagado, Colecao, Data, Lancamento, Settings } from './types'
import { COLECOES } from './types'
import { LIGHT } from './temas'
import { filete, ornato, temEnfeite } from './ornatos'
import { DOODLES } from './art'
import { logoSvg } from '../components/Logo'
import { readLocal, readIdb, saveData, newest, storageInfo, nearlyFull } from './persist'
import { exemplos, lerBackup, semExemplos, uid } from './padrao'
import { makeBackup } from './backup'
import { brl } from './dinheiro'
import { comAporte, type Vencimento } from './contas'
import { remover } from './remover'
import { quitar, type ComoPagou } from './quitar'
import { juntar, marcarValores, situacao, valoresDoApk } from './semente'
import { nativo } from './nativo'
import { aplicarTema } from './tema'
import { pc } from './pc'
import { logErro } from './diag'

const JANELA = uid()
export type ToastAction = { label: string; run: () => void }
type Toast = { id: string; msg: string; action?: ToastAction }
type Item<C extends Colecao> = Data[C][number]

interface Acoes {
  toast: (msg: string, action?: ToastAction) => void
  /** cria (sem id) ou muda (com id) um item de qualquer lista */
  salvar: <C extends Colecao>(c: C, item: Partial<Item<C>>) => Item<C>
  /** apaga com "Desfazer" */
  apagar: (c: Colecao, id: string, msg: string) => void
  /** várias mudanças de uma vez, num passo só do desfazer; com msg, mostra o aviso com "Desfazer" */
  mudar: (fn: (d: Data) => Data, msg?: string) => Data
  pagar: (v: Vencimento, valor: number, contaId: string, data: string, como?: ComoPagou) => void
  setSettings: (s: Partial<Settings>) => void
  trocarTudo: (d: Data) => void
  /** mudança que veio de outro aparelho: não entra no desfazer, senão o desfazer apagaria o que o outro anotou */
  deOutro: (fn: (d: Data) => Data) => void
  agora: () => Data
  apagarExemplos: () => void
  undo: () => boolean; redo: () => boolean
}
const DadosCtx = createContext<Data>(null!), AcoesCtx = createContext<Acoes>(null!), ToastsCtx = createContext<Toast[]>([])
export const useAcoes = () => useContext(AcoesCtx)
export const useToasts = () => useContext(ToastsCtx)
export const useStore = () => { const data = useContext(DadosCtx), a = useContext(AcoesCtx); return useMemo(() => ({ data, ...a }), [data, a]) }
/** formata dinheiro respeitando o modo discreto */
export function useBrl() {
  const esconde = !!useContext(DadosCtx).settings.discreto
  return useCallback((c: number) => esconde ? 'R$ ••••' : brl(c), [esconde])
}

/** Carimba os itens que mudaram e anota os que sumiram (base para juntar aparelhos depois). */
export function carimbar(antes: Data, depois: Data, agora = new Date().toISOString(), lixo = true): Data {
  const out = { ...depois, updatedAt: agora } as Data, sumiu: string[] = [], foi: Apagado['itens'] = []
  for (const c of COLECOES) {
    const a = antes[c] as { id: string }[], b = depois[c] as { id: string }[]
    if (a === b) continue
    const velho = new Map(a.map(x => [x.id, x])), novo = new Set(b.map(x => x.id))
    ;(out as unknown as Record<string, object[]>)[c] = b.map(x => velho.get(x.id) === x ? x : { ...x, editadoEm: agora })
    a.forEach(x => { if (!novo.has(x.id)) { sumiu.push(x.id); if (lixo && !(x as { exemplo?: boolean }).exemplo) foi.push({ c, x }) } })
  }
  if (sumiu.length) out.apagados = [...sumiu.map(id => ({ id, at: agora })), ...depois.apagados].slice(0, 2000)
  if (foi.length && foi.length < 400) out.lixeira = [{ at: agora, itens: foi }, ...(depois.lixeira ?? [])].filter(x => x.at > new Date(Date.parse(agora) - 30 * 864e5).toISOString()).slice(0, 150)
  return out
}
/** traz de volta o que foi apagado junto; o que já existe de novo fica como está */
export function restaurar(d: Data, a: Apagado): Data {
  const n = { ...d, lixeira: d.lixeira?.filter(x => x !== a) } as Data, ids = new Set(a.itens.map(i => i.x.id))
  for (const { c, x } of a.itens) if (!(n[c] as { id: string }[]).some(y => y.id === x.id)) { (n as unknown as Record<string, object[]>)[c] = [...n[c], x]
    // compra ou venda da carteira: o investimento volta a contar esse valor
    const l = x as Lancamento; if (c === 'lancamentos' && l.investimentoId) n.investimentos = n.investimentos.map(i => i.id === l.investimentoId && !ids.has(i.id) ? comAporte(i, l.data, (l.contaId ? 1 : -1) * l.valor, l.cotas) : i) }
  return { ...n, apagados: d.apagados.filter(x => !ids.has(x.id)) }
}

function carregar(): Data {
  try { const raw = readLocal(); if (raw) return lerBackup(raw) } catch (e) { logErro('abrir dados', e) }
  return exemplos()
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(carregar)
  const ref = useRef(data)
  const [pronto, setPronto] = useState(() => readLocal() !== null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const past = useRef<Data[]>([]), future = useRef<Data[]>([])
  const canal = useRef<BroadcastChannel | null>(null), deFora = useRef<Data | null>(null)

  const api = useMemo<Acoes>(() => {
    const por = (n: Data) => { ref.current = n; setData(n) }
    const toast: Acoes['toast'] = (msg, action) => {
      const id = uid(); setToasts(t => [...t.slice(-2), { id, msg, action }])
      setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), action ? 7000 : Math.min(7000, Math.max(3200, msg.length * 70)))
    }
    const mudar: Acoes['mudar'] = (fn, msg) => {
      const antes = ref.current, feito = fn(antes); if (feito === antes) return antes
      past.current = [...past.current.slice(-79), antes]; future.current = []
      const n = carimbar(antes, feito); por(n)
      // o "Desfazer" do aviso só vale enquanto nada mais mudou; depois disso, Ctrl+Z passo a passo
      if (msg) toast(msg, { label: 'Desfazer', run: () => { if (ref.current === n) pular(past, future); else toast('Outras coisas já mudaram depois disso. Use Ctrl+Z ou edite o item.'); setToasts(t => t.filter(x => x.msg !== msg)) } })
      return n
    }
    const pular = (de: typeof past, para: typeof past) => {
      const alvo = de.current.at(-1); if (!alvo) return false
      de.current = de.current.slice(0, -1); para.current = [...para.current, ref.current]
      // o que volta deixa de contar como apagado
      const n = carimbar(ref.current, { ...alvo, settings: ref.current.settings, lixeira: alvo.lixeira }, undefined, false), vivos = new Set(COLECOES.flatMap(c => n[c].map(x => x.id)))
      por({ ...n, apagados: n.apagados.filter(x => !vivos.has(x.id)) }); return true
    }
    return {
      toast, mudar,
      salvar: (c, item) => {
        const lista = ref.current[c] as { id: string }[], velho = lista.find(x => x.id === item.id)
        const res = { ...velho, ...item, id: item.id ?? uid() } as unknown as Item<typeof c>
        mudar(d => ({ ...d, [c]: velho ? lista.map(x => x === velho ? res : x) : [...lista, res] }))
        return res
      },
      apagar: (c, id, msg) => { mudar(d => remover(d, c, id), msg) },
      pagar: (v, valor, contaId, data, como) => { mudar(d => quitar(d, v, valor, contaId, data, como), como?.parcial ? `${v.c.nome}: parte ${v.c.direcao === 'pagar' ? 'paga' : 'recebida'} ✓` : `${v.c.nome}: ${v.c.direcao === 'pagar' ? 'pago' : 'recebido'} ✓`) },
      setSettings: s => por({ ...ref.current, settings: { ...ref.current.settings, ...s }, updatedAt: new Date().toISOString() }),
      trocarTudo: d => { past.current = [...past.current, ref.current]; future.current = []; por({ ...d, updatedAt: new Date().toISOString() }) },
      deOutro: fn => { past.current = []; future.current = []; por(fn(ref.current)) },
      agora: () => ref.current,
      apagarExemplos: () => { mudar(semExemplos, 'Exemplos apagados. O que você criou ficou.') },
      undo: () => pular(past, future), redo: () => pular(future, past),
    }
  }, [])

  // sem cópia confiável no localStorage: espera o IndexedDB antes de mostrar o app
  useEffect(() => {
    const esperou = !pronto
    readIdb().then(async raw => {
      let d: Data | null = null
      try { if (raw) d = lerBackup(raw) } catch (e) { logErro('cópia do IndexedDB', e) }
      const fica = esperou ? d : newest(ref.current, d)
      if (fica && fica !== ref.current) { ref.current = fica; setData(fica) }
      if (!nativo) return
      // valores que vieram dentro do APK: aparelho novo já abre com eles
      const v = await valoresDoApk(), tem = ref.current.settings.onboarded ? ref.current : null; if (!v) return
      const s = situacao(tem, v)
      if (s === 'entrar') { ref.current = juntar(tem, v); setData(ref.current) }
      if (s === 'perguntar') setTimeout(() => window.dispatchEvent(new CustomEvent('algibeira:valores', { detail: v })), 2500); else marcarValores()
    }).finally(() => { setPronto(true); setTimeout(() => { if (ref.current.settings.onboarded) makeBackup(ref.current).catch(e => logErro('backup diário', e)) }, 4000) })
    storageInfo().then(i => { if (nearlyFull(i)) api.toast('⚠️ O espaço do app no aparelho está quase cheio. Baixe um backup em Ajustes.') })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // outra aba aberta: fica com a versão mais nova, sem gravar de novo
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const c = new BroadcastChannel('algibeira-dados'); canal.current = c
    c.onmessage = (e: MessageEvent<{ de: string; dados: Data }>) => { const r = e.data; if (r?.dados && r.de !== JANELA && r.dados.updatedAt > ref.current.updatedAt) { deFora.current = r.dados; ref.current = r.dados; setData(r.dados) } }
    return () => { c.close(); canal.current = null }
  }, [])

  // grava no aparelho (no máximo a cada 300 ms; na hora ao sair)
  const pend = useRef<Data | null>(null), t = useRef<number>(), avisou = useRef(false)
  const gravar = useCallback(() => {
    clearTimeout(t.current); t.current = undefined
    const d = pend.current; if (!d) return
    pend.current = null
    if (d === deFora.current) return
    try { canal.current?.postMessage({ de: JANELA, dados: d }) } catch { /* a outra aba pega ao recarregar */ }
    saveData(d).then(r => { if (r.error && !avisou.current) { avisou.current = true; api.toast(`⚠️ ${r.error}. Baixe um backup em Ajustes para não perder nada.`) } })
  }, [api])
  useEffect(() => { if (!pronto) return; pend.current = data; t.current ??= window.setTimeout(gravar, 300) }, [data, pronto, gravar])
  useEffect(() => {
    const esc = () => { if (document.visibilityState === 'hidden') gravar() }
    window.addEventListener('pagehide', gravar); document.addEventListener('visibilitychange', esc)
    return () => { window.removeEventListener('pagehide', gravar); document.removeEventListener('visibilitychange', esc) }
  }, [gravar])

  const theme = data.settings.theme, meu = data.settings.temaMeu
  useEffect(() => {
    const el = document.documentElement
    aplicarTema(el, theme, meu); el.dataset.theme = theme; el.style.setProperty('--doodle', DOODLES[theme] ?? 'none')
    // enfeites do tema (enfeites.css, [data-enfeite])
    const enfeite: Record<string, string> = temEnfeite(theme) ? { '--ornato': ornato(theme), '--filete': filete(theme), '--fio': LIGHT.includes(theme) ? '#fff' : 'var(--gibi-star)' } : {}
    if (enfeite['--ornato']) el.dataset.enfeite = '1'; else delete el.dataset.enfeite
    for (const k of ['--ornato', '--filete', '--fio']) if (enfeite[k]) el.style.setProperty(k, enfeite[k]); else el.style.removeProperty(k)
    const r = requestAnimationFrame(() => {
      const cs = getComputedStyle(el), v = (k: string) => cs.getPropertyValue(k).trim()
      const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
      if (link) link.href = 'data:image/svg+xml,' + encodeURIComponent(logoSvg({ bg1: v('--logo-bg1'), bg2: v('--logo-bg2'), top: v('--logo-top'), low1: v('--logo-low1'), low2: v('--logo-low2') }))
      pc?.cor(v('--bg'))
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', v('--bg'))
    })
    return () => cancelAnimationFrame(r)
  }, [theme, meu])

  if (!pronto) return null
  return <AcoesCtx.Provider value={api}><ToastsCtx.Provider value={toasts}><DadosCtx.Provider value={data}>{children}</DadosCtx.Provider></ToastsCtx.Provider></AcoesCtx.Provider>
}
/** conta usada quando nada foi escolhido */
export const contaPadrao = (d: Data) => { const vivas = d.contas.filter(c => !c.arquivada); return (vivas.find(c => c.id === d.settings.contaPadrao) ?? vivas.find(c => c.tipo === 'corrente') ?? vivas[0] ?? d.contas[0]).id }
