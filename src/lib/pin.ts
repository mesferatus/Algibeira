/** PIN do bloqueio do app. */


/** PIN do cadeado (hash simples, só para não guardar o número puro). */
export async function hashPin(pin: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('algibeira:' + pin))
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')
}
