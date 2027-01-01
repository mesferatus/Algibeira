import { motion } from 'framer-motion'
import { km } from './gibiCalma'
import { coresDoTema, simboloDoTema } from '../lib/ornatos'
import { fogueteDoTema, segredoDoTema, type Casco, type Jato, type Jeito } from '../lib/segredos'

/*
 * Truque secreto (o Gibi vira o símbolo do tema por uns segundos) e o foguete de cada tema.
 * Coordenadas 0–64, como o resto dela. Tudo toca uma vez e some.
 */
export const DURA = 4.6
const T = [0, .16, .8, .92, 1]
const Simb = ({ s, x = 0, y = 0, k = .5 }: { s: string; x?: number; y?: number; k?: number }) => <g transform={`translate(${x} ${y}) scale(${k})`} dangerouslySetInnerHTML={{ __html: s }} />
const Eixo = ({ r }: { r: number }) => <circle r={r} fill="none" />
const passa = { initial: { opacity: 0 }, animate: { opacity: [0, 1, 1, 0, 0] }, transition: { duration: DURA, times: T } }
const volta = (n: number) => Array.from({ length: n }, (_, i) => i)
const em = (i: number, n: number, r: number) => ({ x: Math.cos(i / n * 2 * Math.PI - Math.PI / 2) * r, y: Math.sin(i / n * 2 * Math.PI - Math.PI / 2) * r })

export function SegredoAtras({ tema }: { tema: string }) {
  const s = simboloDoTema(tema), { cena } = segredoDoTema(tema), [c, d] = coresDoTema(tema)
  switch (cena) {
    case 'raios': return <km.g {...passa}><km.g initial={{ rotate: 0 }} animate={{ rotate: 120 }} transition={{ duration: DURA, ease: 'linear' }}><g transform="translate(32 35)"><Eixo r={52} />{volta(12).map(i => <path key={i} d="M-3-22L-7.5-52H7.5L3-22Z" fill={i % 2 ? c : d} opacity=".5" transform={`rotate(${i * 30})`} />)}</g></km.g></km.g>
    case 'espiral': return <g>{volta(12).map(i => { const a = em(i, 6, 16 + i * 3.4); return <km.g key={i} initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }} animate={{ x: [0, a.x, a.x, 0], y: [0, a.y, a.y, 0], rotate: [0, 180, 200, 0], opacity: [0, 1, 1, 0] }} transition={{ duration: DURA * .86, delay: i * .05, times: [0, .3, .82, 1], ease: 'easeInOut' }}><Simb s={s} x={32} y={35} k={.34 + i * .02} /></km.g> })}</g>
    case 'constela': { const p = volta(7).map(i => { const a = em(i, 7, i % 2 ? 46 : 38); return [32 + a.x, 35 + a.y] }); return <km.g {...passa}><km.path d={`M${p.map(q => q.map(n => n.toFixed(1)).join(' ')).join('L')}Z`} fill="none" stroke={d} strokeWidth="1.2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: .3 }} />
      {p.map(([x, y], i) => <km.g key={i} initial={{ scale: 0 }} animate={{ scale: [0, 1.4, 1] }} transition={{ duration: .4, delay: .3 + i * .2 }}><Simb s={s} x={x} y={y} k={.44} /></km.g>)}</km.g> }
    case 'portal': return <km.g {...passa}><g transform="translate(32 62) scale(1 .32)"><circle r="38" fill="#1a1330" /><circle r="38" fill="none" stroke={c} strokeWidth="5" /><circle r="29" fill="none" stroke={d} strokeWidth="3" strokeDasharray="10 8" /></g>
      {volta(7).map(i => <km.path key={i} d={`M${5 + i * 9} 60V48`} stroke={i % 2 ? c : d} strokeWidth="2.2" strokeLinecap="round" initial={{ y: 0, opacity: 0 }} animate={{ y: -46, opacity: [0, 1, 0] }} transition={{ duration: 1.2, delay: .3 + i * 7 % 5 * .22, repeat: 1 }} />)}</km.g>
    case 'holofote': return <km.g {...passa}><path d="M20-44H44L72 66H-8Z" fill={c} opacity=".28" /><ellipse cx="32" cy="66" rx="40" ry="8" fill={c} opacity=".5" /><path d="M20-50H44L41-42H23Z" fill="#4a4a5e" /></km.g>
    case 'cortina': return <km.g {...passa}><path d="M-22-18H86V68H-22Z" fill={d} opacity=".35" /><path d="M-22 68H86" stroke={c} strokeWidth="3" strokeLinecap="round" /></km.g>
    case 'eco': return <g>{volta(4).map(i => <km.g key={i} initial={{ scale: .3, opacity: 0 }} animate={{ scale: [.3, 1.55], opacity: [0, .9, 0] }} transition={{ duration: 1.9, delay: .4 + i * .6, ease: 'easeOut' }}><circle cx="32" cy="35" r="32" fill="none" stroke={i % 2 ? d : c} strokeWidth="2.4" /></km.g>)}</g>
    default: return null
  }
}

/** Símbolos só de contorno: o Gibi fica por trás, senão o rosto flutua no vazio. */
const VAZADOS = new Set(['taro', 'eclipse', 'oraculo', 'kitsune', 'alquimia', 'zodiaco', 'meianoite'])
/** Como o símbolo se mexe enquanto o Gibi é ele. */
const JEITO: Record<Jeito, Record<string, number[]>> = {
  pula: { y: [0, -15, 0, -15, 0, -9, 0], scaleY: [1, 1.06, .86, 1.06, .86, 1.03, 1] }, gira: { rotate: [0, 360, 340, 360, 380, 360, 360] }, flutua: { y: [0, -9, -4, -10, -4, -8, 0], rotate: [0, -8, 8, -8, 8, -4, 0] },
  treme: { x: [0, -3, 3, -3, 3, -3, 0], rotate: [0, -7, 7, -7, 7, -4, 0] }, balanca: { rotate: [0, -20, 18, -16, 14, -8, 0] }, cresce: { scale: [1, 1.35, 1.1, 1.4, 1.15, 1.3, 1] },
  quica: { y: [0, -18, 0, -11, 0, -6, 0], rotate: [0, 12, 0, -12, 0, 6, 0] }, rola: { x: [0, 20, 20, -20, -20, 0, 0], rotate: [0, 200, 200, -200, -200, 0, 0] },
}
export function SegredoFrente({ tema }: { tema: string }) {
  const s = simboloDoTema(tema), { cena, jeito } = segredoDoTema(tema), [c, d] = coresDoTema(tema)
  return <g>
    {/* o Gibi virou o símbolo: ele ganha os olhinhos dele */}
    <km.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 0, 1.18, 1, 1, 0, 0], opacity: [0, 0, 1, 1, 1, 0, 0] }} transition={{ duration: DURA, times: [0, .15, .21, .25, .8, .87, 1] }}>
      <km.g animate={JEITO[jeito]} transition={{ duration: 2.4, delay: 1.2, ease: 'easeInOut' }}><g transform="translate(32 35)"><Eixo r={30} /></g>{VAZADOS.has(tema) && <circle cx="32" cy="35" r="20" fill="var(--gibi-body)" />}<Simb s={s} x={32} y={34} k={2.45} />
        {[24.5, 39.5].map(x => <g key={x}><ellipse cx={x} cy="35" rx="5.2" ry="6" fill="#fff" stroke="#2a2238" strokeWidth="1" /><circle cx={x + (x < 32 ? .8 : -.8)} cy="36" r="3" fill="#2a2238" /><circle cx={x - .3} cy="34.5" r="1.1" fill="#fff" /></g>)}
        <path d="M28 44q4 4.5 8 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M28 44q4 4.5 8 0" stroke="#2a2238" strokeWidth="2.2" fill="none" strokeLinecap="round" /><g fill="#ff8fb0" opacity=".85"><ellipse cx="18.5" cy="42.5" rx="3" ry="1.9" /><ellipse cx="45.5" cy="42.5" rx="3" ry="1.9" /></g></km.g></km.g>
    {/* puf na ida e na volta */}
    {[.5, 3.55].map(q => <g key={q}>{volta(8).map(i => { const a = em(i, 8, 30); return <km.circle key={i} cx={32} cy={35} r={7 - i % 3} fill={i % 2 ? '#fff' : c} initial={{ x: 0, y: 0, opacity: 0, scale: .5 }} animate={{ x: a.x, y: a.y, opacity: [0, .95, 0], scale: [.5, 1.2, .7] }} transition={{ duration: .75, delay: q, ease: 'easeOut' }} /> })}</g>)}
    {cena === 'chafariz' && volta(12).map(i => { const l = (i % 2 ? 1 : -1) * (12 + i * 3.2); return <km.g key={i} initial={{ x: 0, y: 0, opacity: 0 }} animate={{ x: [0, l * .6, l], y: [0, -44 + i % 3 * 6, 34], opacity: [0, 1, 0], rotate: [0, l * 5] }} transition={{ duration: 1.5, delay: .9 + i * .17, ease: 'easeOut' }}><Simb s={s} x={32} y={8} k={.46} /></km.g> })}
    {cena === 'desfile' && volta(6).map(i => <km.g key={i} initial={{ x: -64, y: 0, opacity: 0 }} animate={{ x: [-64, -30, 0, 30, 64], y: [0, -5, 0, -5, 0], opacity: [0, 1, 1, 1, 0] }} transition={{ duration: 2.1, delay: .8 + i * .3, ease: 'linear' }}><Simb s={s} x={32} y={66} k={.56} /></km.g>)}
    {cena === 'coroa' && <km.g initial={{ y: -40, opacity: 0 }} animate={{ y: [-40, 0, 0, 0, -20], opacity: [0, 1, 1, 0, 0] }} transition={{ duration: DURA, times: T }}>{volta(9).map(i => { const a = i / 8 * Math.PI; return <Simb key={i} s={s} x={32 - Math.cos(a) * 40} y={26 - Math.sin(a) * 40} k={i === 4 ? .7 : .46} /> })}</km.g>}
    {cena === 'cortina' && [-1, 1].map(l => <km.g key={l} initial={{ x: 0, opacity: 0 }} animate={{ x: [0, 0, 38 * l, 38 * l, 0, 0], opacity: [0, 1, 1, 1, 1, 0] }} transition={{ duration: DURA, times: [0, .1, .26, .76, .88, 1], ease: 'easeInOut' }}><path d={l < 0 ? 'M-22-20H32V68H-22Z' : 'M32-20H86V68H32Z'} fill={c} /><path d={volta(5).map(i => `M${(l < 0 ? -14 : 40) + i * 10}-18V66`).join('')} stroke="#000" strokeOpacity=".2" strokeWidth="3" /><path d={l < 0 ? 'M-22-20H32V-13H-22Z' : 'M32-20H86V-13H32Z'} fill={d} /></km.g>)}
  </g>
}

/* ---------- foguete do tema ---------- */
/** Nas costas do Gibi, com o nariz para cima: ele cobre o começo (até y 12, mais ou menos). */
function CascoDesenho({ k, c, d }: { k: Casco; c: string; d: string }) {
  const f = { stroke: '#2a2238', strokeOpacity: .35, strokeWidth: 1, strokeLinejoin: 'round' as const }
  switch (k) {
    case 'foguete': return <g {...f}><path d="M11 18L2 32L12 30ZM29 18L38 32L28 30Z" fill={d} /><path d="M11 0H29V24Q29 32 20 32T11 24Z" fill={c} /></g>
    case 'barril': return <g {...f}><path d="M10 0H30Q35 16 29 32H11Q5 16 10 0Z" fill={c} /><path d="M7.5 9H32.5V12H7.5ZM9 27H31L30.5 30H9.5Z" fill={d} /></g>
    case 'nuvem': return <g {...f}><path d="M8 30A8 8 0 0 1 4 16A9 9 0 0 1 12 4H28A9 9 0 0 1 36 16A8 8 0 0 1 32 30Q26 35 20 31Q14 35 8 30Z" fill={c} /><path d="M9 26Q14 30 19 26" stroke={d} strokeOpacity="1" strokeWidth="1.8" fill="none" /></g>
    case 'disco': return <g {...f}><path d="M12 14Q12 0 20 0T28 14Z" fill={d} /><ellipse cx="20" cy="20" rx="20" ry="9.5" fill={c} />{[4, 36].map(x => <circle key={x} cx={x} cy="20" r="1.8" fill="#fff" />)}<path d="M12 29H28L25 33H15Z" fill={d} /></g>
    case 'flor': return <g {...f}>{[-60, -30, 0, 30, 60].map(a => <ellipse key={a} cx="20" cy="23" rx="6" ry="12" fill={a % 60 ? d : c} transform={`rotate(${a} 20 12)`} />)}<circle cx="20" cy="18" r="10" fill={c} /></g>
    case 'asas': return <g {...f}><path d="M12 14Q0 2-8 8Q-7 14-4 15Q-7 19-2 21Q-3 26 12 25ZM28 14Q40 2 48 8Q47 14 44 15Q47 19 42 21Q43 26 28 25Z" fill={d} /><path d="M11 0H29V22Q29 32 20 32T11 22Z" fill={c} /></g>
    case 'cristal': return <g {...f}><path d="M10 6L3 18L9 30L14 24ZM30 6L37 18L31 30L26 24Z" fill={d} /><path d="M11 0H29L31 18L20 34L9 18Z" fill={c} /><path d="M9 18H31M11 0L16 18L20 34L24 18L29 0" fill="none" stroke="#fff" strokeOpacity=".5" /></g>
    case 'caldeirao': return <g {...f}><path d="M6 6H34Q39 32 20 32T6 6Z" fill={c} /><rect x="3" y="3" width="34" height="6" rx="3" fill={d} /><path d="M5 14Q-2 16 5 21M35 14Q42 16 35 21" fill="none" stroke={d} strokeOpacity="1" strokeWidth="2.4" /></g>
    case 'duplo': return <g {...f}>{[0, 29].map(x => <g key={x}><rect x={x} y="6" width="11" height="24" rx="5" fill={d} /><path d={`M${x + 2} 30H${x + 9}L${x + 10} 34H${x + 1}Z`} fill="#6a7086" /></g>)}<rect x="9" y="0" width="22" height="30" rx="8" fill={c} /></g>
  }
}
const ARCO = ['#ff7a8a', '#ffb25a', '#ffe06a', '#7fdc9a', '#7fc0ff', '#b79bff']
function JatoDesenho({ k, s }: { k: Jato; s: string }) {
  switch (k) {
    case 'fogo': return <g><path d="M20 30C28 40 30 48 20 64C10 48 12 40 20 30Z" fill="#ff8a3d" /><path d="M20 32C25 40 26 46 20 56C14 46 15 40 20 32Z" fill="#ffd36b" /><path d="M20 33C22 38 23 42 20 47C17 42 18 38 20 33Z" fill="#fff8d6" /></g>
    case 'agua': return <g><path d="M13 31H27Q26 46 32 58Q26 55 24 62Q20 56 16 62Q14 55 8 58Q14 46 13 31Z" fill="#6fcbe8" /><path d="M17 32H23Q22 44 24 52Q20 48 16 52Q18 44 17 32Z" fill="#e4f8ff" />{[[5, 50, 2.6], [35, 48, 3], [31, 64, 2]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#bfeefb" stroke="#6fcbe8" />)}</g>
    case 'raios': return <g strokeLinejoin="round"><path d="M21 30L11 45H18L13 62L29 42H21L26 30Z" fill="#ffe14d" stroke="#e0a020" /><path d="M8 32L3 42H8L5 52L14 39H9L12 32ZM34 32L29 42H33L30 50L38 39H34L37 32Z" fill="#9fe8ff" /></g>
    case 'arcoiris': return <g>{ARCO.map((c, i) => <path key={c} d={`M${9 + i * 4.4} 31Q${5 + i * 4.4} 42 ${9 + i * 4.4} 50T${8 + i * 4.4} 64`} stroke={c} strokeWidth="4.5" fill="none" strokeLinecap="round" />)}</g>
    case 'estrelas': case 'magia': { const m = k === 'magia'; return <g><path d="M20 30C30 42 28 52 20 66C12 52 10 42 20 30Z" fill={m ? '#9b6ee6' : '#ffe39a'} opacity=".75" /><path d="M20 32C25 42 24 48 20 56C16 48 15 42 20 32Z" fill={m ? '#f0c8ff' : '#fff'} />
      {[[8, 42, .5], [32, 46, .6], [13, 58, .38], [28, 62, .45], [20, 44, .42]].map(([x, y, e], i) => <path key={i} transform={`translate(${x} ${y}) scale(${e})`} d="M0-10C1.5-3 3-1.5 10 0C3 1.5 1.5 3 0 10C-1.5 3-3 1.5-10 0C-3-1.5-1.5-3 0-10Z" fill={m ? ['#b8f28a', '#ff9fd0', '#7fe0e0'][i % 3] : '#ffc93d'} />)}</g> }
    case 'folhas': return <g>{[[20, 40, 0, '#7fc46a'], [11, 46, 28, '#a9dc7a'], [29, 47, -28, '#5fa850'], [17, 58, 12, '#8fd07a'], [25, 62, -14, '#c0e68a']].map(([x, y, r, c], i) => <path key={i} transform={`translate(${x} ${y}) rotate(${r})`} d="M0-9Q8 0 0 10Q-8 0 0-9Z" fill={c as string} stroke="#3f7a36" strokeWidth=".7" />)}</g>
    case 'vento': return <g fill="none" stroke="#b9c6de" strokeWidth="3" strokeLinecap="round"><path d="M20 33V60M12 34Q9 44 13 50T10 60M28 34Q31 44 27 50T30 60" /><path d="M20 36V50" stroke="#fff" strokeWidth="1.6" /></g>
    case 'simbolos': return <g><path d="M20 30C28 42 26 50 20 60C14 50 12 42 20 30Z" fill="#fff" opacity=".6" />{[[20, 39, .56], [10, 47, .5], [30, 48, .5], [18, 57, .44], [27, 63, .36]].map(([x, y, e], i) => <Simb key={i} s={s} x={x} y={y} k={e} />)}</g>
  }
}
/** O foguete nas costas do Gibi: casco, cor, símbolo e jato mudam com o tema. */
export function Foguete({ tema, size }: { tema: string; size: number }) {
  const { casco, jato } = fogueteDoTema(tema), [c, d] = coresDoTema(tema), s = simboloDoTema(tema)
  return <svg width={size * .74} height={size * 1.24} viewBox="0 0 40 67" style={{ overflow: 'visible' }} data-foguete={`${casco}-${jato}`}>
    <motion.g style={{ transformOrigin: '20px 30px' }} animate={{ scaleY: [1, 1.22, .92, 1.14, 1], scaleX: [1, .92, 1.06, .96, 1] }} transition={{ repeat: Infinity, duration: .24 }}><JatoDesenho k={jato} s={s} /></motion.g>
    <CascoDesenho k={casco} c={c} d={d} /><circle cx="20" cy="20" r="8" fill="#fff" stroke="#2a2238" strokeOpacity=".4" /><Simb s={s} x={20} y={20} k={.5} />
  </svg>
}
