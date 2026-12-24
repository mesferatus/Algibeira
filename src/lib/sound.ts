/*
 * Sons fofinhos do Algibeira, sintetizados na hora (Web Audio) — nenhum arquivo, nada pesado.
 * Liga/desliga em Ajustes → Você. Volume baixinho de propósito.
 */
export type Name = 'pop' | 'tap' | 'chime' | 'fanfare' | 'boing' | 'whoosh' | 'tick' | 'ding' | 'send' | 'coin' | 'danca'
let on = true
/** som de concluir tarefa (marcar item, pagar conta) */
let somConcluir: Name = 'pop'
export const setSomConcluir = (n?: string) => { somConcluir = (n as Name) || 'pop' }
export const playConcluir = () => play(somConcluir)
let ctx: AudioContext | null = null
export const setSoundOn = (v: boolean) => { on = v }

function ac() {
  if (!ctx) { const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!C) return null; ctx = new C() }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}
/* cada família de tema tem seu "timbre": o mesmo som num tom diferente */
let tom = 1, onda: OscillatorType | undefined
const TOM: Record<string, [number, OscillatorType?]> = { praia: [1.12], festa: [1.19, 'triangle'], show: [1.26, 'triangle'], espaco: [.84, 'sine'], galaxia: [.84, 'sine'], meianoite: [.89], noite: [.89], magia: [1.33, 'sine'], bruxinha: [1.33, 'sine'], realeza: [.94, 'triangle'], cozinha: [1.06], primavera: [1.12, 'sine'], jardim: [1.12, 'sine'], gotico: [.79, 'triangle'], neon: [1.19, 'square'],
  arcade: [1.26, 'square'], sereia: [1.12, 'sine'], fada: [1.33, 'sine'], anjo: [1.26, 'sine'], unicornio: [1.26, 'sine'], pirata: [.89, 'triangle'], misterio: [.84, 'triangle'], viking: [.79, 'triangle'], ninja: [.89, 'triangle'], gatinho: [1.19], colmeia: [1.12, 'triangle'] }
export const setTemaSom = (tema?: string) => { const t = TOM[tema ?? ''] ?? [1]; tom = t[0]; onda = t[1] }
function tone(freq: number, at: number, dur: number, type: OscillatorType = 'sine', vol = .08, slide?: number) {
  const c = ac(); if (!c) return
  freq *= tom; if (slide) slide *= tom; if (onda && type !== 'square') type = onda
  const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain()
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur)
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .05)
}
function noise(at: number, dur: number, vol = .03) {
  const c = ac(); if (!c) return
  const t = c.currentTime + at, len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800
  s.buffer = buf; g.gain.value = vol; s.connect(f).connect(g).connect(c.destination); s.start(t)
}

export function play(n: Name) {
  if (!on || typeof window === 'undefined') return
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches && n !== 'tap') { /* respeita quem prefere menos estímulo */ }
    switch (n) {
      case 'pop': tone(660, 0, .09, 'sine', .09, 990); tone(1320, .06, .12, 'triangle', .05); break
      case 'coin': tone(988, 0, .08, 'square', .03); tone(1319, .07, .25, 'square', .03); break
      case 'tap': tone(880, 0, .05, 'sine', .035); break
      case 'send': tone(520, 0, .08, 'sine', .06, 780); break
      case 'chime': [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .09, .35, 'triangle', .06)); break
      case 'fanfare': [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .1, .28, 'triangle', .07)); break
      case 'boing': tone(300, 0, .25, 'sine', .08, 620); tone(620, .12, .18, 'sine', .04, 420); break
      case 'whoosh': noise(0, .35, .05); tone(400, 0, .35, 'sine', .03, 900); break
      case 'tick': noise(0, .025, .05); break
      case 'danca': { // musiquinha de 8 tempos com batida
        const mel = [523, 659, 784, 659, 587, 698, 880, 698, 523, 659, 784, 1047, 988, 784, 659, 523]
        mel.forEach((f, i) => tone(f, i * .3, .22, 'triangle', .05))
        for (let i = 0; i < 16; i++) { tone(110, i * .3, .12, 'sine', .07, 70); if (i % 2) noise(i * .3, .04, .03) }
        break
      }
      case 'ding': tone(1568, 0, .5, 'sine', .07); tone(2093, .02, .6, 'sine', .03); break
    }
  } catch { /* sem áudio */ }
}
