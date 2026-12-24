/*
 * Fantasias do Gibi (coordenadas 0–64). Cada uma pode ter três camadas:
 *  tras   = atrás do corpo (asas, capa, orelhas)
 *  pele   = em cima do corpo, mas embaixo dos olhos e da boca (máscara, manchas, listras)
 *  frente = por cima de tudo (chapéus, capuz, óculos)
 * São desenhos parados de propósito, para não pesar no celular.
 */
export type Camada = 'tras' | 'pele' | 'frente'

/** Capuz: contorno do corpo com a abertura do rosto. */
const CAPUZ = 'M32 10 C47 10 56.5 21 56.5 35 S47 59.5 32 59.5 7.5 49 7.5 35 17 10 32 10Z M32 25 C21 25 14.5 30.5 14.5 38.5 S21 51 32 51 49.5 46.5 49.5 38.5 43 25 32 25Z'
const estrela = (x: number, y: number, k: number, c: string) =>
  <path transform={`translate(${x} ${y}) scale(${k})`} d="M0 -5 l1.5 3.3 3.6.4-2.7 2.4.8 3.6-3.2-1.8-3.2 1.8.8-3.6-2.7-2.4 3.6-.4z" fill={c} />
const espelho = (d: string) => <><path d={d} /><path d={d} transform="matrix(-1 0 0 1 64 0)" /></>

export function Fantasia({ o, camada }: { o: string; camada: Camada }) {
  if (camada === 'tras') switch (o) {
    case 'sereia': return <g fill="#5fd0c5" stroke="#2f9e98" strokeWidth="1" strokeLinejoin="round">{espelho('M13 34 Q0 22 -2 32 Q2 34 -1 39 Q4 39 3 45 Q8 43 13 45Z')}</g>
    case 'fada': return <g fill="#d6f5ff" fillOpacity=".85" stroke="#9ad7ee" strokeWidth="1">{espelho('M14 34 Q-2 8 -6 22 Q-7 33 14 38Z')}{espelho('M14 40 Q-6 40 -1 51 Q5 57 16 46Z')}</g>
    case 'abelha': return <g fill="#eaf6ff" fillOpacity=".9" stroke="#a9cbe0" strokeWidth="1">{espelho('M14 36 Q0 14 -5 25 Q-6 37 14 41Z')}</g>
    case 'gatinho': return <g><g fill="var(--gibi-body)" stroke="var(--gibi-ink)" strokeOpacity=".25" strokeWidth="1" strokeLinejoin="round">{espelho('M12 28 L12 5 Q21 8 29 16Z')}</g><g fill="#ff9fbd">{espelho('M15 21 L15 10 Q20 12 24 16Z')}</g></g>
    case 'dino': return <g fill="#ffb347" stroke="#e08a1e" strokeWidth=".8" strokeLinejoin="round"><path d="M27 13 L32 0 L37 13Z" /><path d="M15 18 L15 5 L26 13Z" /><path d="M49 18 L49 5 L38 13Z" /><path d="M9 29 L2 20 L14 20Z" /><path d="M55 29 L62 20 L50 20Z" /></g>
    case 'anjo': return <g fill="#fff" stroke="#c9d6ea" strokeWidth="1" strokeLinejoin="round">{espelho('M14 38 Q4 12 -7 20 Q-9 26 -4 28 Q-9 33 -2 36 Q-5 42 3 42 Q6 47 14 44Z')}</g>
    case 'unicornio': return <g fill="var(--gibi-body)" stroke="var(--gibi-ink)" strokeOpacity=".2" strokeWidth="1">{espelho('M15 24 Q11 10 17 7 Q24 10 25 17Z')}</g>
    case 'heroina': return <path d="M13 42 Q0 52 2 64 Q17 58 32 62 Q47 58 62 64 Q64 52 51 42Z" fill="#e23b4e" stroke="#b32437" strokeWidth="1" strokeLinejoin="round" />
    case 'panda': return <g fill="#2b2b33"><circle cx="14.5" cy="16" r="7.5" /><circle cx="49.5" cy="16" r="7.5" /></g>
    default: return null
  }
  if (camada === 'pele') switch (o) {
    case 'abelha': return <g fill="#3a2a10"><path d="M12.6 25 Q32 14 51.4 25 L50 21.6 Q32 11 14 21.6Z" /><path d="M13.5 48 Q32 55 50.5 48 L47.6 51.8 Q32 58.4 16.4 51.8Z" /></g>
    case 'heroina': return <path d="M13 32 Q21 26 32 31.5 Q43 26 51 32 Q52 42 42 43 Q35 43 32 39 Q29 43 22 43 Q12 42 13 32Z" fill="#ffcf3f" stroke="#e0a020" strokeWidth=".8" />
    case 'panda': return <g fill="#2b2b33" opacity=".32"><ellipse cx="24" cy="36.5" rx="6.6" ry="8" transform="rotate(24 24 36.5)" /><ellipse cx="40" cy="36.5" rx="6.6" ry="8" transform="rotate(-24 40 36.5)" /></g>
    default: return null
  }
  switch (o) {
    case 'pirata': return <g><path d="M15 24 L53 41" stroke="#23202b" strokeWidth="1.6" /><path d="M33.5 32 Q40 29 45 34 Q45 42 39.5 42 Q34 41 33.5 32Z" fill="#23202b" />
      <path d="M8 22 Q12 3 32 2 Q52 3 56 22 Q44 14 32 15 Q20 14 8 22Z" fill="#2c2836" stroke="#f0c04a" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M26.5 12.5 L37.5 7.5 M26.5 7.5 L37.5 12.5" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" /><circle cx="32" cy="8.6" r="3.3" fill="#fff" /><circle cx="30.8" cy="8.6" r=".8" fill="#2c2836" /><circle cx="33.2" cy="8.6" r=".8" fill="#2c2836" /></g>
    case 'cowboy': return <g><path d="M19 18 Q18 1 26 2 Q32 7 38 2 Q46 1 45 18Z" fill="#a8683a" /><path d="M19 13.5 Q32 18 45 13.5 L45 18 Q32 22 19 18Z" fill="#6b3b1f" />
      <path d="M4 14 Q9 22 20 18.5 Q32 21.5 44 18.5 Q55 22 60 14 Q58 27 32 25 Q6 27 4 14Z" fill="#b97843" stroke="#8a5229" strokeWidth=".8" />{estrela(32, 15, .62, '#ffd36b')}
      <path d="M14 48.5 Q32 56 50 48.5 L33.5 63 Q32 64 30.5 63Z" fill="#d6453d" />{[[24, 54], [32, 55], [40, 54], [32, 60]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1" fill="#fff" />)}</g>
    case 'detetive': return <g><path d="M14 23 Q15 4 32 4 Q49 4 50 23Z" fill="#a98a5c" /><path d="M24 5.6 Q21 13 21.5 23 M40 5.6 Q43 13 42.5 23 M15.6 14 H48.4" stroke="#6f5532" strokeWidth="1.1" fill="none" opacity=".7" />
      <path d="M10 25 Q32 13 54 25 Q32 27.5 10 25Z" fill="#8a6c40" /><path d="M32 4 l-5.5 -3.4 v5.6z M32 4 l5.5 -3.4 v5.6z" fill="#6f5532" /><circle cx="32" cy="3.6" r="1.5" fill="#54401f" />
      <path d="M53 52 L49 60" stroke="#6f5532" strokeWidth="3.2" strokeLinecap="round" /><circle cx="55.5" cy="46.5" r="6" fill="#dff3ff" fillOpacity=".6" stroke="#d8a93f" strokeWidth="2" /><path d="M52.5 45 q1 -2.6 3.4 -2.8" stroke="#fff" strokeWidth="1.3" fill="none" strokeLinecap="round" /></g>
    case 'sereia': return <g>{[[15, 22], [19.5, 18.6], [24, 16.4], [40, 16.4], [44.5, 18.6], [49, 22]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2" fill="#fff" stroke="#d9c7e8" strokeWidth=".6" />)}
      <path d="M32 19 L21.5 10 Q20.5 3.5 26 4 Q28 -1.5 32 .5 Q36 -1.5 38 4 Q43.5 3.5 42.5 10Z" fill="#ff9ec4" stroke="#e06a9a" strokeWidth="1" strokeLinejoin="round" /><path d="M32 18 V3 M32 18 L26 5.5 M32 18 L38 5.5" stroke="#e06a9a" strokeWidth=".9" /><circle cx="32" cy="17.4" r="2.2" fill="#fff" /></g>
    case 'fada': return <g><path d="M26 15 Q24 5 18 4 M38 15 Q40 5 46 4" stroke="#7fbf6a" strokeWidth="1.5" fill="none" strokeLinecap="round" />{estrela(17, 3.6, .7, '#ffd36b')}{estrela(47, 3.6, .7, '#ffd36b')}
      <path d="M14 21 Q32 9 50 21" stroke="#7fbf6a" strokeWidth="2" fill="none" />{[[18, 18.4, '#ff9ec4'], [25, 15.6, '#fff'], [32, 14.8, '#c9a7ff'], [39, 15.6, '#fff'], [46, 18.4, '#ff9ec4']].map(([x, y, c]) => <g key={x}><circle cx={x} cy={y} r="2.8" fill={c as string} /><circle cx={x} cy={y} r="1.1" fill="#ffd36b" /></g>)}</g>
    case 'ninja': return <g><path d="M52 25 Q62 18 66 23 Q61 25 56 28 Q63 28 64 34 Q57 33 52 29Z" fill="#c9302f" /><path fillRule="evenodd" d="M32 10.5 C47 10.5 56 21 56 35 S47 59.5 32 59.5 8 49 8 35 17 10.5 32 10.5Z M16 30.5 Q32 26.5 48 30.5 Q51 36 48 42 Q32 44.5 16 42 Q13 36 16 30.5Z" fill="#2b2d3a" />
      <path d="M10.4 25 Q32 15.5 53.6 25 L55 29.6 Q32 20.5 9 29.6Z" fill="#e23b3b" /><path d="M20 50 Q32 55 44 50" stroke="#454859" strokeWidth="1.4" fill="none" strokeLinecap="round" /></g>
    case 'viking': return <g><g fill="#fbf1dc" stroke="#cbb48a" strokeWidth="1" strokeLinejoin="round">{espelho('M16 20 Q3 20 1 2 Q9 12 21 11Z')}</g><path d="M12.5 27 Q13 6 32 6 Q51 6 51.5 27 Q32 18.5 12.5 27Z" fill="#9aa9b8" /><path d="M29.6 6.2 H34.4 V28 L32 31 L29.6 28Z" fill="#d8a93f" />
      <path d="M12.4 27 Q32 18 51.6 27 L51.2 22.6 Q32 13.6 12.8 22.6Z" fill="#d8a93f" />{[17, 24, 40, 47].map(x => <circle key={x} cx={x} cy={22.6 - Math.abs(Math.abs(x - 32) - 15) * .22} r="1.1" fill="#8a6418" />)}</g>
    case 'abelha': return <g><path d="M27 14 Q25 5 19 3.6 M37 14 Q39 5 45 3.6" stroke="#3a2a10" strokeWidth="1.8" fill="none" strokeLinecap="round" /><circle cx="18.4" cy="3.6" r="2.8" fill="#3a2a10" /><circle cx="45.6" cy="3.6" r="2.8" fill="#3a2a10" /></g>
    case 'gatinho': return <g><path d="M10 40 L1 38 M10 44 L1 45.5 M54 40 L63 38 M54 44 L63 45.5" stroke="var(--gibi-ink)" strokeOpacity=".55" strokeWidth="1.2" strokeLinecap="round" /><path d="M30.2 40.4 h3.6 l-1.8 2.2z" fill="#ff7fa6" stroke="#ff7fa6" strokeLinejoin="round" />
      <path d="M15 50.5 Q32 59 49 50.5" stroke="#7a5fd1" strokeWidth="3.4" fill="none" strokeLinecap="round" /><circle cx="32" cy="57.6" r="3.6" fill="#ffd36b" stroke="#d99a2b" strokeWidth=".9" /><path d="M32 57.6 v2.6" stroke="#8a5a10" strokeWidth="1.1" /></g>
    case 'dino': return <g><path fillRule="evenodd" d={CAPUZ} fill="#6cc070" /><g fill="#fff">{[20.5, 26, 32, 38, 43.5].map(x => <path key={x} d={`M${x - 2.2} ${25 + Math.abs(x - 32) * .13} h4.4 l-2.2 4z`} />)}</g>
      <circle cx="23.5" cy="17.5" r="2.4" fill="#23402a" /><circle cx="40.5" cy="17.5" r="2.4" fill="#23402a" /><circle cx="24.2" cy="16.8" r=".8" fill="#fff" /><circle cx="41.2" cy="16.8" r=".8" fill="#fff" /></g>
    case 'sapo': return <g><path fillRule="evenodd" d={CAPUZ} fill="#8ecf4f" /><circle cx="19" cy="12" r="7.4" fill="#8ecf4f" /><circle cx="45" cy="12" r="7.4" fill="#8ecf4f" /><circle cx="19" cy="11.4" r="4.8" fill="#fff" /><circle cx="45" cy="11.4" r="4.8" fill="#fff" /><circle cx="19.8" cy="11.8" r="2.6" fill="#22331a" /><circle cx="44.2" cy="11.8" r="2.6" fill="#22331a" />
      <path d="M26 19.6 Q32 22.6 38 19.6" stroke="#4d8a24" strokeWidth="1.5" fill="none" strokeLinecap="round" /></g>
    case 'formatura': return <g><path d="M18 13 V22.5 Q32 28 46 22.5 V13Z" fill="#2c3350" /><path d="M32 0 L59 10.5 L32 21 L5 10.5Z" fill="#3b4468" stroke="#232942" strokeWidth=".8" strokeLinejoin="round" /><path d="M32 10.5 Q46 11 53 14 V25" stroke="#ffcf5a" strokeWidth="1.6" fill="none" /><path d="M50.8 24 h4.4 l.8 7 h-6z" fill="#ffcf5a" /><circle cx="32" cy="10.5" r="1.6" fill="#ffcf5a" /></g>
    case 'medica': return <g><path d="M17 21 Q12 7 21 6.5 Q32 2 43 6.5 Q52 7 47 21 Q32 13 17 21Z" fill="#fff" stroke="#b9d3d6" strokeWidth="1.1" strokeLinejoin="round" /><path transform="translate(32 11.4) scale(.62)" d="M0 5C-9-2-6-9 0-5 6-9 9-2 0 5z" fill="#ff6b81" />
      <path d="M15 47 Q17 57 30 56 Q38 55 41 58" stroke="#3f7d8a" strokeWidth="2.2" fill="none" strokeLinecap="round" /><path d="M49 47 Q48 53 40 55.6" stroke="#3f7d8a" strokeWidth="2.2" fill="none" strokeLinecap="round" /><circle cx="42.5" cy="59.4" r="3.6" fill="#d7e4e8" stroke="#3f7d8a" strokeWidth="1.3" /></g>
    case 'gamer': return <g><path d="M12 31 H52 V34 H48 V37 H46 V40 H36 V37 H34 V34 H30 V37 H28 V40 H18 V37 H16 V34 H12Z" fill="#15151f" /><path d="M19 34 h3 v3 h3 v-3 h-3z M37 34 h3 v3 h3 v-3 h-3z" fill="#fff" />
      <path transform="translate(44 2)" d="M2 0 H6 V2 H8 V0 H12 V2 H14 V6 H12 V8 H10 V10 H8 V12 H6 V10 H4 V8 H2 V6 H0 V2 H2Z" fill="#ff4f7d" /><path d="M46 4 h2 v2 h-2z" fill="#fff" /></g>
    case 'anjo': return <g><ellipse cx="32" cy="5" rx="13" ry="3.8" fill="none" stroke="#ffd34f" strokeWidth="3" /><path d="M21 4 Q25 1.8 32 1.8" stroke="#fff6cf" strokeWidth="1.2" fill="none" strokeLinecap="round" /></g>
    case 'unicornio': return <g><path d="M27 16 L33 -8 L38 16 Q32.5 18.5 27 16Z" fill="#ffd36b" stroke="#e0a43a" strokeWidth=".8" strokeLinejoin="round" /><path d="M28.6 9.8 L37 12.4 M30.2 3.6 L35.6 5.6 M31.8 -2.6 L34.2 -1.6" stroke="#e0a43a" strokeWidth="1.2" />
      {[[41, 14, 4.4, '#ff9ed0'], [47, 18, 4.6, '#c9a7ff'], [51.6, 24, 4.4, '#8fd1ff'], [54, 30.4, 3.8, '#a5ecc8']].map(([x, y, r, c]) => <circle key={x} cx={x} cy={y} r={r} fill={c as string} />)}{[[23, 14.6, 3.4, '#ff9ed0'], [18, 17.6, 3, '#c9a7ff']].map(([x, y, r, c]) => <circle key={x} cx={x} cy={y} r={r} fill={c as string} />)}</g>
    case 'heroina': return <g><path d="M25 50.5 H39 L36.5 56 L32 60 L27.5 56Z" fill="#ffcf3f" stroke="#e0a020" strokeWidth=".8" strokeLinejoin="round" />{estrela(32, 54.4, .62, '#e23b4e')}</g>
    case 'torcida': return <g><path d="M13 24 Q14 5 32 5 Q50 5 51 24 Q32 16 13 24Z" fill="#ffd829" /><path d="M32 5 Q26 11 26 18.6 M32 5 Q38 11 38 18.6" stroke="#d9ad00" strokeWidth="1" fill="none" /><circle cx="32" cy="5" r="2" fill="#1f9d55" /><path d="M13 24 Q32 13.5 51 24 Q59 26 60 30 Q45 24 32 23.6 Q19 24 13 24Z" fill="#1f9d55" />
      <path d="M14 48.6 Q32 57 50 48.6 L49 53.4 Q32 62 15 53.4Z" fill="#1f9d55" /><path d="M22 52 l-1 4.6 M28 53.6 l-.4 5 M36 53.6 l.4 5 M42 52 l1 4.6" stroke="#ffd829" strokeWidth="2.6" /><path d="M16 42 l6 -1.4 M16.4 44.6 l6 -1.4 M48 42 l-6 -1.4 M47.6 44.6 l-6 -1.4" stroke="#1f9d55" strokeWidth="1.4" strokeLinecap="round" /></g>
    case 'chuva': return <g><path d="M20 14 Q32 -4 44 14Z" fill="#ffc928" /><path fillRule="evenodd" d={CAPUZ} fill="#ffd23f" /><path d="M14 33 Q18 23.6 32 23.6 Q46 23.6 50 33" stroke="#e0a400" strokeWidth="2" fill="none" strokeLinecap="round" /><path d="M32 51 V59.4" stroke="#e0a400" strokeWidth="1.2" /><circle cx="35" cy="55.4" r="1.3" fill="#fff" />
      <g fill="#7fc4ff">{[[6, 12], [58, 9], [61, 24]].map(([x, y]) => <path key={x} transform={`translate(${x} ${y}) scale(.36)`} d="M0-10C5-3 7 1 7 4A7 7 0 0 1-7 4C-7 1-5-3 0-10Z" />)}</g></g>
    case 'panda': return <g><path d="M52 62 L60 34" stroke="#6fae4a" strokeWidth="3.6" strokeLinecap="round" /><path d="M53.8 55.4 l3 .9 M56 47.6 l3 .9" stroke="#3f7a2a" strokeWidth="1.2" /><path d="M59.4 36 Q66 33 68 26 Q61 27 59.4 36Z M58.6 38 Q52 34 51.6 27.6 Q58 30 58.6 38Z" fill="#8fcf63" /></g>
    default: return null
  }
}
