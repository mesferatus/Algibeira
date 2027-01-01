/** Enfeite da época do ano (a faixinha no topo da tela). */
export function season(now = new Date()): string | undefined {
  const m = now.getMonth() + 1, day = now.getDate()
  if (m === 12) return 'natal'
  if (m === 1 && day <= 6) return 'anonovo'
  if (m === 6) return 'junina'
  if (m === 10 && day >= 20) return 'halloween'
  return undefined
}
