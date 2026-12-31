import { km } from './gibiCalma'
import { ehTruque } from '../lib/truques'
import { simboloDoTema } from '../lib/ornatos'

/*
 * O que aparece em volta do Gibi durante um truque (coordenadas 0–64, como o resto dela).
 * Tudo toca uma vez e some: nada aqui repete sem fim, para não pesar no celular.
 */
const estrelinha = (x: number, y: number, k: number, c: string, key?: number | string) =>
  <path key={key} transform={`translate(${x} ${y}) scale(${k})`} d="M0-10C1.5-3 3-1.5 10 0C3 1.5 1.5 3 0 10C-1.5 3-3 1.5-10 0C-3-1.5-1.5-3 0-10Z" fill={c} />
/** Borboletinha de frente, com as asas abertas. */
export const Borboleta = ({ x, y, k = 1, c, c2 = '#fff' }: { x: number; y: number; k?: number; c: string; c2?: string }) => <g transform={`translate(${x} ${y}) scale(${k})`}>
  <path d="M0 0C-3-7-10-8-9-2C-9 1-5 2-1 1C-6 2-7 7-4 7C-2 7 0 4 0 1C0 4 2 7 4 7C7 7 6 2 1 1C5 2 9 1 9-2C10-8 3-7 0 0Z" fill={c} /><circle cx="-5.6" cy="-2.6" r="1.4" fill={c2} opacity=".8" /><circle cx="5.6" cy="-2.6" r="1.4" fill={c2} opacity=".8" />
  <path d="M0-2V4M0-2L-2-5M0-2L2-5" stroke="#3a2a4a" strokeWidth=".9" strokeLinecap="round" /></g>
/** Surge, fica e some junto com o truque. */
const passa = (duration: number, delay = 0) => ({ initial: { opacity: 0 }, animate: { opacity: [0, 1, 1, 0] }, transition: { duration, delay, times: [0, .15, .8, 1] } })
/** Centro fixo para peças que giram: o giro usa o meio do desenho. */
const Eixo = ({ r }: { r: number }) => <circle r={r} fill="none" />
/** O símbolo do tema da vez (desenho nosso, em lib/ornatos.ts). */
const Simb = ({ s, x = 0, y = 0, k = .5 }: { s: string; x?: number; y?: number; k?: number }) => <g transform={`translate(${x} ${y}) scale(${k})`} dangerouslySetInnerHTML={{ __html: s }} />
/** Volta em torno do Gibi: na frente dele na metade de baixo, atrás na de cima. */
const Orbita = ({ s, frente }: { s: string; frente?: boolean }) => <g>{[0, 1, 2].map(i => {
  const t = Array.from({ length: 25 }, (_, n) => n / 12 * 2 * Math.PI + i * 2 * Math.PI / 3)
  return <km.g key={i} initial={{ opacity: 0 }} animate={{ x: t.map(a => Math.cos(a) * 44), y: t.map(a => Math.sin(a) * 13), opacity: t.map((a, n) => n && n < 24 && (Math.sin(a) >= -.01) === !!frente ? 1 : 0) }} transition={{ duration: 3.4, ease: 'linear' }}><Simb s={s} x={32} y={36} k={.62} /></km.g>
})}</g>
const ARCO = ['#ff7a8a', '#ffb25a', '#ffe06a', '#7fdc9a', '#7fc0ff', '#b79bff']
const CORPO = 'M14.5 21 C7.5 30 5 41 9.5 49.5 Q14 57 24 57 H40 Q50 57 54.5 49.5 C59 41 56.5 30 49.5 21 Q32 15 14.5 21Z'
const OURO = '#ffd36b', LILAS = '#b79bff', AGUA = '#7fe0e0', ROSA = '#ff9fd0'

export function MagiaAtras({ act, tema }: { act?: string; tema: string }) {
  if (!ehTruque(act)) return null
  const s = simboloDoTema(tema)
  switch (act) {
    case 'levita': return <km.g {...passa(3.4)}><ellipse cx="32" cy="70" rx="24" ry="5" fill={LILAS} opacity=".3" /><ellipse cx="32" cy="70" rx="15" ry="3" fill="#fff" opacity=".45" />
      <circle cx="32" cy="35" r="30" fill={LILAS} opacity=".16" /><circle cx="32" cy="35" r="30" fill="none" stroke={LILAS} strokeWidth="1.2" strokeDasharray="2 4" /></km.g>
    case 'feitico': return <km.g {...passa(2.8)}><g transform="translate(32 58) scale(1 .34)">
      <circle r="36" fill={LILAS} opacity=".22" /><circle r="36" fill="none" stroke={OURO} strokeWidth="2.6" /><circle r="29" fill="none" stroke={OURO} strokeWidth="1.4" />
      <km.g initial={{ rotate: 0 }} animate={{ rotate: 240 }} transition={{ duration: 2.8, ease: 'easeInOut' }}><Eixo r={29} />
        <path d="M0-29L25 14.5H-25Z M0 29L-25-14.5H25Z" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />{[0, 60, 120, 180, 240, 300].map(a => <circle key={a} cx={Math.sin(a * Math.PI / 180) * 32.5} cy={-Math.cos(a * Math.PI / 180) * 32.5} r="2.6" fill={AGUA} />)}</km.g></g></km.g>
    case 'gemeas': return <g>{[-1, 1].map(l => <km.g key={l} initial={{ x: 0, opacity: 0 }} animate={{ x: [0, 44 * l, 44 * l, 44 * l, 0], y: [0, 0, -7, 0, 0], opacity: [0, .95, .95, .95, 0] }} transition={{ duration: 3, times: [0, .25, .5, .72, 1], ease: 'easeInOut' }}>
      <path d={CORPO} fill="var(--gibi-body)" /><path d="M21 37q4-5 8 0M35 37q4-5 8 0M28.5 44.5q3.5 3.6 7 0" stroke="var(--gibi-ink)" strokeWidth="2.4" fill="none" strokeLinecap="round" /></km.g>)}</g>
    case 'renasce': return <km.g initial={{ opacity: 0, scale: .3 }} animate={{ opacity: [0, 1, 1, 0], scale: [.3, 1, 1.12, 1.25] }} transition={{ duration: 1.5, delay: .7 }}>
      <path d="M32-14C44 2 58 8 58 34C58 54 46 64 32 64S6 54 6 34C6 22 12 16 15 6C20 10 22 14 23 18C28 10 32 0 32-14Z" fill="#ff7a3d" /><path d="M32 4C40 14 50 20 50 38C50 54 42 62 32 62S14 54 14 38C14 30 18 25 20 19C24 22 26 25 27 28C31 21 33 14 32 4Z" fill={OURO} /></km.g>
    case 'orbita': return <g><km.ellipse cx="32" cy="36" rx="44" ry="13" fill="none" stroke={LILAS} strokeWidth="1" strokeDasharray="2 4" {...passa(3.4)} /><Orbita s={s} /></g>
    case 'bolha': return <km.g {...passa(3.4)}><circle cx="32" cy="34" r="35" fill={AGUA} opacity=".2" /></km.g>
    case 'surfe': return <km.g initial={{ opacity: 0, x: -26 }} animate={{ opacity: [0, 1, 1, 0], x: [-26, 0, 6, 26] }} transition={{ duration: 3.3, times: [0, .2, .8, 1] }}>
      <path d="M-22 74Q-20 20 14 4Q34-4 46 8Q30 6 28 20Q30 50 86 74Z" fill="#4fb8dc" /><path d="M-22 74Q-14 34 14 20Q14 54 60 74Z" fill="#8fdcf0" /><path d="M14 4Q34-4 46 8Q38 5 33 10Q26 3 20 10Q16 5 8 9Z" fill="#fff" /></km.g>
    case 'floresce': return <g><km.circle cx="32" cy="35" r="35" fill="none" stroke="#6fae5a" strokeWidth="2.4" strokeLinecap="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: [0, 1, 1, 1], opacity: [0, 1, 1, 0] }} transition={{ duration: 3.4, times: [0, .4, .85, 1] }} />
      {Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2; return <g key={i} transform={`translate(${32 + Math.cos(a) * 35} ${35 + Math.sin(a) * 35}) rotate(${i * 36})`}><km.g initial={{ scale: 0 }} animate={{ scale: [0, 1.25, 1, 1, 0] }} transition={{ duration: 3.2 - i * .1, delay: .1 + i * .1, times: [0, .14, .2, .88, 1] }}><Eixo r={6} />
        {i % 2 ? <path d="M0 5Q-6 0 0-7Q6 0 0 5Z" fill="#8fcf7a" /> : <Simb s={s} k={.66} />}</km.g></g> })}</g>
    case 'fogos': return <g>{[[4, -8, OURO, .1], [62, -12, ROSA, .7], [32, -28, AGUA, 1.3], [-6, 22, LILAS, 1.8], [70, 20, OURO, 2.1]].map(([x, y, c, d], i) => <g key={i} transform={`translate(${x} ${y})`}><km.g initial={{ scale: .1, opacity: 0 }} animate={{ scale: [.1, 1, 1.2], opacity: [0, 1, 0] }} transition={{ duration: 1.2, delay: d as number, ease: 'easeOut' }}><Eixo r={17} />
      {Array.from({ length: 12 }, (_, n) => <g key={n} transform={`rotate(${n * 30})`}><path d={n % 2 ? 'M0-9V-12' : 'M0-9V-15'} stroke={c as string} strokeWidth="1.8" strokeLinecap="round" /><circle cy={n % 2 ? -14.5 : -17.5} r="1" fill={c as string} /></g>)}<Simb s={s} k={.5} /></km.g></g>)}</g>
    case 'arcoiris': return <g>{ARCO.map((c, i) => <km.path key={c} d={`M${-10 + i * 2.6} 54A${42 - i * 2.6} ${58 - i * 2.6} 0 0 1 ${74 - i * 2.6} 54`} stroke={c} strokeWidth="2.8" fill="none" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: [0, 1, 1, 1], opacity: [0, 1, 1, 0] }} transition={{ duration: 3.4, times: [0, .35, .82, 1] }} />)}</g>
    case 'raio': return <km.g initial={{ opacity: 0 }} animate={{ opacity: [0, 0, .9, 0, .6, 0] }} transition={{ duration: 2.2, times: [0, .38, .42, .5, .55, .8] }}>{[42, 37, 32].map(r => <circle key={r} cx="32" cy="35" r={r} fill="#fff3a8" opacity=".3" />)}</km.g>
    default: return null
  }
}

export function MagiaFrente({ act, tema }: { act?: string; tema: string }) {
  if (!ehTruque(act)) return null
  const s = simboloDoTema(tema)
  switch (act) {
    case 'levita': return <km.g initial={{ rotate: 0, opacity: 0 }} animate={{ rotate: 360, opacity: [0, 1, 1, 0] }} transition={{ duration: 3.4, ease: 'linear' }}>
      <g transform="translate(32 35)"><Eixo r={31} />{[OURO, AGUA, ROSA].map((c, i) => <g key={c} transform={`rotate(${i * 120}) translate(0 -31)`}><circle r="4.4" fill={c} opacity=".35" /><circle r="2.6" fill={c} /></g>)}</g></km.g>
    case 'feitico': return <g>{[[8, 50, OURO], [20, 56, AGUA], [44, 56, ROSA], [56, 50, OURO], [32, 58, '#fff']].map(([x, y, c], i) => <km.g key={i} initial={{ y: 0, opacity: 0 }} animate={{ y: -50 - i % 3 * 8, opacity: [0, 1, 0] }} transition={{ duration: 1.5, delay: .3 + i * .22, ease: 'easeOut' }}>{estrelinha(x as number, y as number, .42, c as string)}</km.g>)}</g>
    case 'teleporta': return <km.g initial={{ rotate: 0, opacity: 0 }} animate={{ rotate: 540, opacity: [0, 1, 0, 0, 1, 0] }} transition={{ duration: 2.4 }}><g transform="translate(32 35)" fill="none" strokeLinecap="round"><Eixo r={30} />
      <path d="M0-30A30 30 0 0 1 28-10M0 30A30 30 0 0 1-28 10" stroke={LILAS} strokeWidth="3.4" /><path d="M22-8A23 23 0 0 1 10 21M-22 8A23 23 0 0 1-10-21" stroke={AGUA} strokeWidth="2.4" /></g></km.g>
    case 'bola': return <km.g {...passa(3.4)}><circle cx="32" cy="58" r="17" fill={LILAS} opacity=".22" /><path d="M21 69Q32 63 43 69L46 74H18Z" fill="#c9962e" /><circle cx="32" cy="58" r="12.5" fill="#6a4fc9" /><circle cx="32" cy="58" r="12.5" fill="none" stroke="#e3d8ff" strokeWidth="1.2" />
      <km.g initial={{ rotate: 0 }} animate={{ rotate: 300 }} transition={{ duration: 3.4, ease: 'easeInOut' }}><g transform="translate(32 58)"><Eixo r={11} /><path d="M-8 2Q-3-7 4-4T8 3Q2 8-3 4" stroke={ROSA} strokeWidth="2.6" fill="none" strokeLinecap="round" opacity=".85" /><path d="M-5-6Q2-9 7-2" stroke={AGUA} strokeWidth="1.8" fill="none" strokeLinecap="round" /></g></km.g>
      <km.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 0, 1.3, 1], opacity: [0, 0, 1, 1] }} transition={{ duration: 2.4, times: [0, .5, .8, 1] }}>{estrelinha(32, 58, .75, OURO)}</km.g><path d="M24.5 53q2-4.5 6-5.2" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity=".85" /></km.g>
    case 'cartas': return <g>{[-2, -1, 0, 1, 2].map(i => <km.g key={i} initial={{ x: 0, y: 26, rotate: 0, opacity: 0 }} animate={{ x: [0, i * 13, i * 13, 0], y: [26, Math.abs(i) * 3.5, Math.abs(i) * 3.5, 26], rotate: [0, i * 13, i * 13, 0], opacity: [0, 1, 1, 0] }} transition={{ duration: 3.2, times: [0, .25, .8, 1], ease: 'easeInOut' }}>
      <path d="M27-24h10a1.5 1.5 0 0 1 1.5 1.5v15a1.5 1.5 0 0 1-1.5 1.5h-10a1.5 1.5 0 0 1-1.5-1.5v-15a1.5 1.5 0 0 1 1.5-1.5z" fill={i ? '#5a2a6e' : '#fff6dc'} stroke={OURO} strokeWidth="1" />
      {i ? <path d="M32-21L35.5-15L32-9L28.5-15Z" fill="none" stroke={OURO} strokeWidth=".9" /> : <><circle cx="32" cy="-15" r="2.8" fill="#e8a020" />{[0, 45, 90, 135, 180, 225, 270, 315].map(a => <path key={a} d="M32-19v-1.6" stroke="#e8a020" strokeWidth="1" strokeLinecap="round" transform={`rotate(${a} 32 -15)`} />)}</>}</km.g>)}</g>
    case 'vassoura': return <g><path d="M4 62L52 50" stroke="#8a5a30" strokeWidth="3.2" strokeLinecap="round" /><path d="M8 57.5Q-6 55-14 62Q-10 63-12 66Q-7 66-8 70Q2 70 9.5 64.5Z" fill="#e0b050" stroke="#b07f28" strokeWidth=".9" strokeLinejoin="round" /><path d="M8.5 57.2l1.8 7" stroke="#c0405a" strokeWidth="2.4" strokeLinecap="round" /></g>
    case 'some': return <km.g initial={{ opacity: 0, y: 4 }} animate={{ opacity: [0, 0, 1, 1, 0], y: [4, 4, 0, -2, -4] }} transition={{ duration: 3, times: [0, .25, .4, .75, 1] }}><path d="M50-10h20a5 5 0 0 1 5 5v5a5 5 0 0 1-5 5h-13l-5 5v-5h-2a5 5 0 0 1-5-5v-5a5 5 0 0 1 5-5z" fill="#fff" stroke="#8d86b5" strokeWidth="1" />
      <text x="60" y="1" fontSize="9" fontWeight="700" textAnchor="middle" fill="#4a4470">buu!</text></km.g>
    case 'pocao': return <g><km.g initial={{ opacity: 0, x: 8, rotate: 0 }} animate={{ opacity: [0, 1, 1, 0], x: [8, 0, 0, 6], rotate: [0, -62, -62, 0] }} transition={{ duration: 1.5, times: [0, .35, .8, 1] }}><path d="M46 34h5v5q6 2 6 8a8.5 8.5 0 0 1-17 0q0-6 6-8z" fill="#e4fff2" stroke="#4f9a7a" strokeWidth="1.1" /><path d="M41 45h15q1 9-7.5 9T41 45z" fill="#54d98c" /><path d="M46 31.5h5v3h-5z" fill="#a8703a" /></km.g>
      {[[20, 4], [34, -2], [46, 5], [27, -8]].map(([x, y], i) => <km.circle key={i} cx={x} cy={y} r={2.2 + i % 2} fill="#54d98c" fillOpacity=".4" stroke="#54d98c" strokeWidth="1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: [0, 1, 0], y: [10, -10] }} transition={{ duration: 1.1, delay: 1.5 + i * .25 }} />)}</g>
    case 'borboletas': return <g>{[[-6, 14, ROSA, 1], [68, 8, AGUA, -1], [30, -14, OURO, 1], [68, 50, LILAS, -1], [-4, 52, '#a5ecc8', 1]].map(([x, y, c, l], i) => <km.g key={i} initial={{ opacity: 0, x: -30 * (l as number), y: 24 }} animate={{ opacity: [0, 1, 1, 1, 0], x: [-30 * (l as number), 0, 5 * (l as number), -3, 26 * (l as number)], y: [24, 0, -6, 2, -34] }} transition={{ duration: 3.4, delay: i * .1, ease: 'easeInOut' }}>
      <km.g animate={{ scaleX: [1, .35, 1] }} transition={{ duration: .34, repeat: 9 }}><Borboleta x={x as number} y={y as number} k={1.15} c={c as string} /></km.g></km.g>)}</g>
    case 'desejo': return <g><km.g initial={{ x: -46, y: -20, opacity: 0 }} animate={{ x: [-46, 58], y: [-20, 14], opacity: [0, 1, 1, 0] }} transition={{ duration: 1.3, delay: .3, ease: 'easeIn' }}><path d="M30-14L-4-27L31-10Z" fill={OURO} opacity=".55" /><path d="M30-13L10-20.5L31-11Z" fill="#fff" opacity=".8" />{estrelinha(33, -11, .85, OURO)}</km.g>
      {[[14, -4], [32, -12], [50, -3]].map(([x, y], i) => <km.g key={i} initial={{ opacity: 0, scale: .2 }} animate={{ opacity: [0, 1, 0], scale: [.2, 1.1, .5] }} transition={{ duration: 1.1, delay: 1.6 + i * .18 }}>{estrelinha(x, y, .5, ['#fff', OURO, AGUA][i])}</km.g>)}</g>
    case 'renasce': return <km.g initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1, 0] }} transition={{ duration: 2.4, times: [0, .4, .6, 1] }} fill="#ffb64d">{[[6, 22], [58, 18], [18, -4], [46, -8], [2, 44], [62, 42]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.6 + i % 3 * .5} />)}</km.g>
    case 'orbita': return <Orbita s={s} frente />
    case 'chuvinha': return <g>{[[2, 0], [58, .25], [22, .5], [44, .7], [-8, .95], [70, 1.1], [12, 1.4], [34, 1.6], [54, 1.8]].map(([x, d], i) => <km.g key={i} initial={{ y: -34, x: 0, opacity: 0 }} animate={{ y: [-34, 72], x: [0, i % 2 ? 7 : -7, 0], opacity: [0, 1, 1, 0] }} transition={{ duration: 1.7, delay: d, ease: 'linear' }}><g transform={`rotate(${i * 47 % 60 - 30} ${x} 0)`}><Simb s={s} x={x} k={.58 + i % 3 * .12} /></g></km.g>)}</g>
    case 'malabares': return <g>{[0, 1, 2].map(i => <km.g key={i} initial={{ opacity: 0 }} animate={{ x: [-24, -17, 0, 17, 24, 0, -24], y: [12, -28, -42, -28, 12, 16, 12], rotate: [0, 60, 120, 180, 240, 300, 360], opacity: 1 }} transition={{ duration: 1.05, delay: i * .35, repeat: 2, ease: 'linear', opacity: { duration: .15, delay: i * .35 } }}><Simb s={s} x={32} y={32} k={.72} /></km.g>)}</g>
    case 'bolha': return <g><km.g initial={{ scale: .2, opacity: 0 }} animate={{ scale: [.2, 1.05, 1, 1.03, 1, 1.25], opacity: [0, 1, 1, 1, 1, 0] }} transition={{ duration: 3.3, times: [0, .15, .3, .6, .93, 1] }}><circle cx="32" cy="34" r="35" fill="#fff" fillOpacity=".08" stroke={AGUA} strokeWidth="1.6" /><path d="M6 24Q11 9 25 4" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".9" /><circle cx="4.5" cy="31" r="1.7" fill="#fff" /><path d="M46 62Q56 57 60 47" stroke={ROSA} strokeWidth="2" fill="none" strokeLinecap="round" opacity=".8" /></km.g>
      {[[-8, 60, 0], [72, 54, .5], [-4, 14, 1], [68, 6, 1.4]].map(([x, y, d], i) => <km.g key={i} initial={{ y: 14, opacity: 0 }} animate={{ y: [14, -20], opacity: [0, 1, 1, 0] }} transition={{ duration: 1.9, delay: d }}><circle cx={x} cy={y} r="9" fill="#fff" fillOpacity=".2" stroke={AGUA} strokeWidth="1" /><Simb s={s} x={x} y={y} k={.52} /></km.g>)}</g>
    case 'raio': return <g><km.g initial={{ opacity: 0, y: -8 }} animate={{ opacity: [0, 1, 1, 0], y: [-8, 0, 0, -6] }} transition={{ duration: 2.4, times: [0, .2, .8, 1] }}><path d="M12-20A7 7 0 0 1 14-34A11 11 0 0 1 34-38A10 10 0 0 1 50-32A6.5 6.5 0 0 1 50-20Z" fill="#7d86ad" /><path d="M16-23H48" stroke="#a9b1d6" strokeWidth="2" strokeLinecap="round" /></km.g>
      <km.path d="M36-20L24-3H32L27 13L43-7H35L41-20Z" fill="#ffe14d" stroke="#e0a020" strokeWidth="1" strokeLinejoin="round" initial={{ opacity: 0 }} animate={{ opacity: [0, 0, 1, .2, 1, 0] }} transition={{ duration: 2.2, times: [0, .36, .4, .48, .54, .75] }} />
      {[[2, 16], [62, 14], [-4, 40], [68, 42]].map(([x, y], i) => <km.g key={i} initial={{ opacity: 0, scale: .3 }} animate={{ opacity: [0, 1, 0], scale: [.3, 1, 1.2] }} transition={{ duration: .9, delay: .95 + i * .08 }}><Simb s={s} x={x} y={y} k={.7} /></km.g>)}</g>
    case 'surfe': return <km.g {...passa(3.3)}><path d="M-6 62Q30 52 72 56Q62 68 30 69Q4 70-6 62Z" fill="#ffcf6a" stroke="#d9862b" strokeWidth="1.2" /><path d="M2 63Q32 57 64 58.5" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" /><Simb s={s} x={36} y={62.5} k={.4} />
      <path d="M-20 76Q-12 66-4 72T14 72T32 72T50 72T68 72T84 76Z" fill="#8fdcf0" />{[[-10, 60], [-16, 50], [74, 62]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2 + i % 2} fill="#e4f8ff" />)}</km.g>
    case 'arcoiris': return <km.g {...passa(3.4)} fill="#fff"><path d="M-18 62A6 6 0 0 1-14 51A8 8 0 0 1 1 50A6 6 0 0 1 6 62Z" stroke="#c3d2ee" strokeWidth=".8" /><path d="M58 62A6 6 0 0 1 62 51A8 8 0 0 1 77 50A6 6 0 0 1 82 62Z" stroke="#c3d2ee" strokeWidth=".8" /><Simb s={s} x={-6} y={42} k={.5} /><Simb s={s} x={70} y={42} k={.5} /></km.g>
    case 'aviao': return <km.g {...passa(3.3)}><path d="M-14 52L78 46L34 74L24 61Z" fill="#fff" stroke="#8b96b5" strokeWidth="1.2" strokeLinejoin="round" /><path d="M78 46L24 61L27 74L34 66.500Z" fill="#d5dcec" stroke="#8b96b5" strokeWidth="1.2" strokeLinejoin="round" /><Simb s={s} x={10} y={55} k={.42} /></km.g>
    case 'surpresa': return <g>{[[-22, -40], [-8, -56], [10, -58], [24, -42], [0, -36]].map(([x, y], i) => <km.g key={i} initial={{ x: 0, y: 8, scale: .2, opacity: 0 }} animate={{ x: [0, x * .8, x], y: [8, y, y + 26], scale: [.2, 1, .9], opacity: [0, 1, 0], rotate: [0, x * 4] }} transition={{ duration: 1.7, delay: 1.1 + i * .06, ease: 'easeOut' }}><Simb s={s} x={32} y={46} k={.62} /></km.g>)}
      <km.g initial={{ opacity: 0, y: 12 }} animate={{ opacity: [0, 1, 1, 0], y: [12, 0, 0, 4] }} transition={{ duration: 3.2, times: [0, .12, .88, 1] }}><path d="M14 50H50V72H14Z" fill="#e0608f" /><path d="M28 50H36V72H28Z" fill={OURO} /><path d="M14 50H50V54H14Z" fill="#000" opacity=".14" />
        <km.g initial={{ x: 0, y: 0, rotate: 0 }} animate={{ x: [0, 0, -1, 1, 0, 26, 26], y: [0, 0, -1, -1, 0, -18, 14], rotate: [0, 0, -5, 5, 0, 70, 104] }} transition={{ duration: 2.2, times: [0, .2, .28, .36, .48, .66, 1] }}><path d="M11 44H53V51H11Z" fill="#f07aa6" /><path d="M28 44H36V51H28Z" fill={OURO} /><path d="M32 44Q20 34 23 42Q25 45 32 44Q44 34 41 42Q39 45 32 44Z" fill={OURO} stroke="#d9a020" strokeWidth=".8" /></km.g></km.g></g>
    case 'equilibra': return <g>{[0, 1, 2, 3].map(i => <km.g key={i} initial={{ y: -40, opacity: 0, x: 0 }} animate={{ y: [-40, 0, -2, 0, 0, 62 + i * 8], x: [0, 0, (i + 1) * 1.2, -(i + 1) * 1.2, 0, (i % 2 ? 1 : -1) * (26 + i * 4)], opacity: [0, 1, 1, 1, 1, 0], rotate: [0, 0, 0, 0, 0, i % 2 ? 160 : -160] }} transition={{ duration: 3.3 - i * .22, delay: i * .22, times: [0, .12, .35, .55, .78, 1] }}><Simb s={s} x={32} y={2 - i * 14} k={.7} /></km.g>)}</g>
    default: return null
  }
}
