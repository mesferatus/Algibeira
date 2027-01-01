import { iso } from './date'
import { LUGAR_PADRAO, solDoDia } from './sol'
import { temaDoDia } from './surpresa'
import type { Settings } from './types'

/** O tema que deveria estar em uso agora, quando a pessoa deixou trocar sozinho. Nada = fica como está. */
export function temaDeAgora(s: Pick<Settings, 'theme' | 'temaAuto' | 'temaSurpresa' | 'temasFav'>, agora: Date, escuro: boolean): Partial<Settings> | undefined {
  const a = s.temaAuto
  if (a) {
    const sol = a.sol ? solDoDia(agora, LUGAR_PADRAO.lat, LUGAR_PADRAO.lon) : undefined
    const h = agora.getHours() + agora.getMinutes() / 60, de = sol?.nasce ?? a.de, ate = sol?.poe ?? a.ate
    const dia = a.sistema ? !escuro : de <= ate ? h >= de && h < ate : h >= de || h < ate, t = dia ? a.dia : a.noite
    return s.theme === t ? undefined : { theme: t }
  }
  // surpresa: uma vez por dia; se a pessoa escolher outro, ele fica até amanhã
  const hoje = iso(agora)
  return s.temaSurpresa && s.temaSurpresa < hoje ? { theme: temaDoDia(agora, s.temasFav), temaSurpresa: hoje } : undefined
}
