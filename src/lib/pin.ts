/** PIN do cadeado (hash simples, só para não guardar o número puro). */
export async function hashPin(pin: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('algibeira:' + pin))
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
}

/* Tentativas erradas: a partir da quinta, espera cada vez mais (30 s, 1 min, 2 min… até 1 h). Fica guardado, então fechar o app não zera. */
const K = 'algibeira:pin-erros'
const ler = (): { n: number; ate: number } => { try { return JSON.parse(localStorage.getItem(K) ?? '') } catch { return { n: 0, ate: 0 } } }
export const esperaPin = () => Math.max(0, Math.ceil((ler().ate - Date.now()) / 1000))
export function errouPin() { const n = ler().n + 1; try { localStorage.setItem(K, JSON.stringify({ n, ate: n < 5 ? 0 : Date.now() + Math.min(3600, 30 * 2 ** (n - 5)) * 1000 })) } catch { /* sem acesso */ } }
export const limpaErros = () => { try { localStorage.removeItem(K) } catch { /* sem acesso */ } }
