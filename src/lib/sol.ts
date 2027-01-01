/** Nascer e pôr do sol (hora local, em horas decimais) para um dia e lugar. Fórmula simplificada da NOAA, erro de ~1–2 min. */
export function solDoDia(d: Date, lat: number, lon: number): { nasce: number; poe: number } | undefined {
  const rad = Math.PI / 180
  const inicio = Date.UTC(d.getFullYear(), 0, 0), n = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - inicio) / 864e5)
  const g = 2 * Math.PI / 365 * (n - 1 + .5)
  const eqt = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g))
  const dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g)
  const cosH = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)
  if (cosH > 1 || cosH < -1) return undefined // sol da meia-noite ou noite polar
  const H = Math.acos(cosH) / rad
  const fuso = -d.getTimezoneOffset() // minutos
  const nasceMin = 720 - 4 * (lon + H) - eqt + fuso, poeMin = 720 - 4 * (lon - H) - eqt + fuso
  return { nasce: nasceMin / 60, poe: poeMin / 60 }
}

/** Lugar usado para o sol: o primeiro lugar salvo, senão São Paulo. */
export const LUGAR_PADRAO = { lat: -23.55, lon: -46.63 }
