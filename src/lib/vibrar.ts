// Liga/desliga todas as vibrações do app de uma vez (Ajustes → Vibrar).
let ligado = true
let original: ((p: VibratePattern) => boolean) | undefined
export function setVibrar(on: boolean) {
  ligado = on
  if (typeof navigator === 'undefined' || !navigator.vibrate || original) return
  original = navigator.vibrate.bind(navigator)
  try { navigator.vibrate = ((p: VibratePattern) => ligado ? original!(p) : false) as Navigator['vibrate'] } catch { /* navegador não deixa trocar */ }
}
