/*
 * Registro de erros (fica só neste aparelho, nos últimos 50). Aparece em Ajustes → Diagnóstico,
 * com botão para copiar e mandar: ajuda a achar bugs que só acontecem num PC (ex.: o da empresa).
 */
const K = 'algibeira:erros', MAX = 50
export interface Erro { t: string; m: string; onde?: string }

export function lerErros(): Erro[] { try { const xs = JSON.parse(localStorage.getItem(K) || '[]'); return Array.isArray(xs) ? xs : [] } catch { return [] } }
export function limparErros() { try { localStorage.removeItem(K) } catch { /* sem acesso */ } }

let ultimo = ''
/** Guarda um erro. Repetições seguidas do mesmo erro viram uma linha só. */
export function logErro(onde: string, e: unknown) {
  const m = (e instanceof Error ? (e.stack || e.message) : typeof e === 'string' ? e : (() => { try { return JSON.stringify(e) } catch { return String(e) } })()).slice(0, 800)
  const chave = `${onde}|${m.split('\n')[0]}`
  if (chave === ultimo) return
  ultimo = chave
  try { localStorage.setItem(K, JSON.stringify([...lerErros(), { t: new Date().toISOString(), m, onde }].slice(-MAX))) } catch { /* sem espaço */ }
}

/** Texto para copiar: onde roda, aparelho e os erros. */
export function relatorio(): string {
  const xs = lerErros()
  return [`Algibeira · ${location.origin} · ${navigator.userAgent}`, `${xs.length} erro(s)`, ...xs.map(x => `[${x.t}] ${x.onde ?? '?'}: ${x.m}`)].join('\n')
}

/** Liga a captura de erros não tratados (chamar uma vez ao abrir). */
export function capturarErros() {
  window.addEventListener('error', e => logErro('janela', e.error ?? e.message))
  window.addEventListener('unhandledrejection', e => logErro('promessa', e.reason))
}
