import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Colecao, Data, Lancamento, Settings } from './types'
import { COLECOES } from './types'
import { DOODLES } from './art'
import { logoSvg } from '../components/Logo'
import { readLocal, readIdb, saveData, newest, storageInfo, nearlyFull } from './persist'
import { exemplos, lerBackup, semExemplos, uid } from './padrao'
import { makeBackup } from './backup'
import { brl } from './dinheiro'
import { comAporte, noEnvelope, type Vencimento } from './contas'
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
  mudar: (fn: (d: Data) => Data, msg?: string) => void
  pagar: (v: Vencimento, valor: number, contaId: string, data: string) => void
  setSettings: (s: Partial<Settings>) => void
  trocarTudo: (d: Data) => void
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
export function carimbar(antes: Data, depois: Data, agora = new Date().toISOString()): Data {
  const out = { ...depois, updatedAt: agora } as Data, sumiu: string[] = []
  for (const c of COLECOES) {
    const a = antes[c] as { id: string }[], b = depois[c] as { id: string }[]
    if (a === b) continue
    const velho = new Map(a.map(x => [x.id, x])), novo = new Set(b.map(x => x.id))
    ;(out as unknown as Record<string, object[]>)[c] = b.map(x => velho.get(x.id) === x ? x : { ...x, editadoEm: agora })
    a.forEach(x => { if (!novo.has(x.id)) sumiu.push(x.id) })
  }
  if (sumiu.length) out.apagados = [...sumiu.map(id => ({ id, at: agora })), ...depois.apagados].slice(0, 2000)
  return out
}

/** Tira um item e tudo que dependia dele. */
export function remover(d: Data, c: Colecao, id: string): Data {
  let n = { ...d, [c]: (d[c] as { id: string }[]).filter(x => x.id !== id) } as Data
  if (c === 'lancamentos') {
    const l = d.lancamentos.find(x => x.id === id)
    n.movs = n.movs.filter(m => m.lancId !== id)
    if (l?.investimentoId) n = mexerInvest(n, l, l.contaId ? -1 : 1)
  }
  if (c === 'envelopes') n = { ...n, movs: n.movs.filter(m => m.envelopeId !== id), divisoes: n.divisoes.map(x => ({ ...x, itens: x.itens.filter(i => i.envelopeId !== id) })), compromissos: n.compromissos.map(x => x.envelopeId === id ? { ...x, envelopeId: undefined } : x), itens: n.itens.map(x => x.envelopeId === id ? { ...x, envelopeId: undefined } : x) }
  if (c === 'compromissos') n = { ...n, divisoes: n.divisoes.filter(x => !x.id.startsWith(id + ':')) }
  if (c === 'categorias') n = { ...n, categorias: n.categorias.map(x => x.pai === id ? { ...x, pai: undefined } : x) }
  return n
}
const mexerInvest = (d: Data, l: Lancamento, sinal: number): Data => ({ ...d, investimentos: d.investimentos.map(i => i.id === l.investimentoId ? comAporte(i, l.data, sinal * l.valor) : i) })

/** Paga ou recebe um vencimento: lança o valor, usa o envelope da conta e aplica a divisão combinada. */
export function quitar(d: Data, v: Vencimento, valor: number, contaId: string, data: string): Data {
  if (d.lancamentos.some(l => l.compromissoId === v.c.id && l.ref === v.ref)) return d
  const id = uid(), c = v.c
  const lanc: Lancamento = { id, valor, data, descricao: c.nome, contaId, compromissoId: c.id, ref: v.ref, criadoEm: new Date().toISOString(),
    ...(c.direcao === 'receber' ? { tipo: 'entrada', categoriaId: c.categoriaId } : c.cartaoId ? { tipo: 'transferencia', paraContaId: c.cartaoId } : { tipo: 'gasto', categoriaId: c.categoriaId }) }
  const movs = [...d.movs]
  if (c.direcao === 'pagar' && c.envelopeId) {
    const usa = Math.min(valor, Math.max(0, noEnvelope(d, c.envelopeId)))
    if (usa) movs.push({ id: uid(), envelopeId: c.envelopeId, valor: -usa, data, lancId: id })
  }
  if (c.direcao === 'receber') d.divisoes.find(x => x.id === `${c.id}:${v.ref}`)?.itens.forEach(i => { if (i.valor) movs.push({ id: uid(), envelopeId: i.envelopeId, valor: i.valor, data, lancId: id }) })
  return { ...d, lancamentos: [...d.lancamentos, lanc], movs }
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
      const antes = ref.current, feito = fn(antes); if (feito === antes) return
      past.current = [...past.current.slice(-79), antes]; future.current = []
      const n = carimbar(antes, feito); por(n)
      // o "Desfazer" do aviso só vale enquanto nada mais mudou; depois disso, Ctrl+Z passo a passo
      if (msg) toast(msg, { label: 'Desfazer', run: () => { if (ref.current === n) pular(past, future); else toast('Outras coisas já mudaram depois disso. Use Ctrl+Z ou edite o item.'); setToasts(t => t.filter(x => x.msg !== msg)) } })
    }
    const pular = (de: typeof past, para: typeof past) => {
      const alvo = de.current.at(-1); if (!alvo) return false
      de.current = de.current.slice(0, -1); para.current = [...para.current, ref.current]
      // o que volta deixa de contar como apagado
      const n = carimbar(ref.current, { ...alvo, settings: ref.current.settings }), vivos = new Set(COLECOES.flatMap(c => n[c].map(x => x.id)))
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
      apagar: (c, id, msg) => mudar(d => remover(d, c, id), msg),
      pagar: (v, valor, contaId, data) => mudar(d => quitar(d, v, valor, contaId, data), `${v.c.nome}: ${v.c.direcao === 'pagar' ? 'pago' : 'recebido'} ✓`),
      setSettings: s => por({ ...ref.current, settings: { ...ref.current.settings, ...s }, updatedAt: new Date().toISOString() }),
      trocarTudo: d => { past.current = [...past.current, ref.current]; future.current = []; por({ ...d, updatedAt: new Date().toISOString() }) },
      apagarExemplos: () => { mudar(semExemplos, 'Exemplos apagados. O que você criou ficou.') },
      undo: () => pular(past, future), redo: () => pular(future, past),
    }
  }, [])

  // sem cópia confiável no localStorage: espera o IndexedDB antes de mostrar o app
  useEffect(() => {
    const esperou = !pronto
    readIdb().then(raw => {
      let d: Data | null = null
      try { if (raw) d = lerBackup(raw) } catch (e) { logErro('cópia do IndexedDB', e) }
      const fica = esperou ? d : newest(ref.current, d)
      if (fica && fica !== ref.current) { ref.current = fica; setData(fica) }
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

  const theme = data.settings.theme
  useEffect(() => {
    const el = document.documentElement
    el.dataset.theme = theme; el.style.setProperty('--doodle', DOODLES[theme] ?? 'none')
    const r = requestAnimationFrame(() => {
      const cs = getComputedStyle(el), v = (k: string) => cs.getPropertyValue(k).trim()
      const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
      if (link) link.href = 'data:image/svg+xml,' + encodeURIComponent(logoSvg({ bg1: v('--logo-bg1'), bg2: v('--logo-bg2'), top: v('--logo-top'), low1: v('--logo-low1'), low2: v('--logo-low2') }))
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', v('--bg'))
    })
    return () => cancelAnimationFrame(r)
  }, [theme])

  if (!pronto) return null
  return <AcoesCtx.Provider value={api}><ToastsCtx.Provider value={toasts}><DadosCtx.Provider value={data}>{children}</DadosCtx.Provider></ToastsCtx.Provider></AcoesCtx.Provider>
}
/** conta usada quando nada foi escolhido */
export const contaPadrao = (d: Data) => { const vivas = d.contas.filter(c => !c.arquivada); return (vivas.find(c => c.id === d.settings.contaPadrao) ?? vivas.find(c => c.tipo === 'corrente') ?? vivas[0] ?? d.contas[0]).id }
