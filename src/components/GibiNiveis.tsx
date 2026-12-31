import { lugaresLivres } from '../lib/niveis'
import { Borboleta } from './GibiMagia'

/*
 * Acessórios que o Gibi ganha a cada nível. São desenhos parados de propósito: ele aparece em várias
 * telas ao mesmo tempo, e animação sem fim aqui pesaria no celular.
 */
const estrela = (x: number, y: number, k: number, c = 'var(--gibi-star)', key?: number) =>
  <path key={key} transform={`translate(${x} ${y}) scale(${k})`} d="M0 -5 l1.5 3.3 3.6.4-2.7 2.4.8 3.6-3.2-1.8-3.2 1.8.8-3.6-2.7-2.4 3.6-.4z" fill={c} />

/** O que fica atrás do corpo: aura, cometa, asinhas e a metade de trás do anel. */
export function NivelAtras({ itens, roupa }: { itens: Set<string>; roupa?: string }) {
  if (!itens.size) return null
  const tem = (id: string) => itens.has(id), livre = lugaresLivres(roupa)
  return <g>
    {tem('circulo') && <g transform="translate(32 58) scale(1 .3)" fill="none"><circle r="34" fill="#b79bff" fillOpacity=".25" stroke="#ffd36b" strokeWidth="2.6" /><circle r="27" stroke="#ffd36b" strokeWidth="1.4" /><path d="M0 -27 L23.4 13.5 H-23.4Z M0 27 L-23.4 -13.5 H23.4Z" stroke="#e3d8ff" strokeWidth="1.8" /></g>}
    {tem('luas') && <g>{[-64, -32, 0, 32, 64].map((a, i) => <g key={a} transform={`rotate(${a} 32 35) translate(32 -4)`}>{i === 2 ? <circle r="4" fill="#fff3c4" stroke="#d8ae4a" strokeWidth=".7" />
      : <path d={i % 2 ? 'M0 -3.6 A3.6 3.6 0 0 1 0 3.6Z' : 'M0 -3.6 A3.6 3.6 0 0 1 0 3.6 A5.5 5.5 0 0 0 0 -3.6Z'} transform={i > 2 ? 'scale(-1 1)' : undefined} fill="#fff3c4" stroke="#d8ae4a" strokeWidth=".7" strokeLinejoin="round" />}</g>)}</g>}
    {tem('aura') && <g><circle cx="32" cy="35" r="31" fill="#ffd36b" opacity=".16" /><circle cx="32" cy="35" r="27" fill="#ffd36b" opacity=".22" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map(a => <path key={a} d="M32 1 v-4" stroke="#ffd36b" strokeWidth="2" strokeLinecap="round" transform={`rotate(${a} 32 35)`} />)}</g>}
    {tem('cometa') && <g><path d="M7 11 Q-4 8 -9 0 Q1 2 9 7Z" fill="#8fd1ff" opacity=".7" /><path d="M8 11 Q0 9 -4 4 Q3 5 10 8Z" fill="#fff" opacity=".7" />{estrela(9, 10, .85, '#ffe9a8')}</g>}
    {tem('asas') && livre.costas && <g fill="#fff6cf" stroke="#ffd36b" strokeWidth="1" strokeLinejoin="round" opacity=".92"><path d="M13 36 Q-1 18 -4 31 Q-4 36 0 37 Q-3 43 3 44 Q8 46 13 43Z" /><path d="M51 36 Q65 18 68 31 Q68 36 64 37 Q67 43 61 44 Q56 46 51 43Z" /></g>}
    {tem('anel') && <path d="M1 50 A31 8 -10 0 1 63 42" stroke="#c79bff" strokeWidth="2.6" fill="none" strokeLinecap="round" />}
  </g>
}

/** O que fica na frente: lacinho, cachecol, óculos, coroa, broche, medalha, varinha… */
export function NivelFrente({ itens, roupa }: { itens: Set<string>; roupa?: string }) {
  if (!itens.size) return null
  const tem = (id: string) => itens.has(id), livre = lugaresLivres(roupa)
  return <g>
    {tem('capa') && livre.costas && <path d="M12 30 Q4 46 10 58 L20 50 Z M52 30 Q60 46 54 58 L44 50 Z" fill="var(--gibi-star)" opacity=".55" />}
    {tem('lacinho') && livre.cabeca && <g transform="translate(46 17) rotate(20)"><path d="M0 0 l-6 -4 v8z M0 0 l6 -4 v8z" fill="var(--gibi-cheek)" /><circle r="1.8" fill="#fff" opacity=".8" /></g>}
    {tem('cachecol') && livre.pescoco && <path d="M15 49 Q32 58 49 49 L49 53 Q32 62 15 53 Z" fill="var(--gibi-cheek)" opacity=".9" />}
    {tem('oculos') && livre.rosto && <g stroke="var(--gibi-ink)" strokeWidth="1.6" fill="none" opacity=".85"><circle cx="25" cy="36" r="6" /><circle cx="39" cy="36" r="6" /><path d="M31 36h2" /></g>}
    {tem('coroa') && livre.cabeca && <g>{[[20, 13], [26, 9], [32, 8], [38, 9], [44, 13]].map(([x, y], i) => tem('diadema') && i === 2 ? null : estrela(x, y, .55, undefined, i))}</g>}
    {tem('diadema') && livre.cabeca && <path d="M29.5 0 A6 6 0 1 0 37.5 7.5 A5 5 0 0 1 29.5 0Z" fill="#ffe9a8" stroke="#e0a43a" strokeWidth=".7" />}
    {tem('bochechas') && livre.rosto && <g>{estrela(17, 42, .42, '#fff')}{estrela(47, 42, .42, '#fff')}</g>}
    {tem('broche') && livre.pescoco && <g><circle cx="32" cy="55.5" r="3.6" fill="#fff" stroke="#e0a43a" strokeWidth=".9" />{estrela(32, 55.2, .5, '#f0b429')}</g>}
    {tem('medalha') && livre.pescoco && <g><path d="M27 52 L31 59 M37 52 L33 59" stroke="#5b8def" strokeWidth="2.6" strokeLinecap="round" /><circle cx="32" cy="60" r="4.6" fill="#ffd36b" stroke="#d99a2b" strokeWidth="1.1" />{estrela(32, 59.8, .5, '#fff')}</g>}
    {tem('varinha') && <g><path d="M4 50 L-2 32" stroke="#8a5fd1" strokeWidth="2.2" strokeLinecap="round" />{estrela(-2.6, 29, 1.05, '#ffd36b')}</g>}
    {tem('gema') && livre.cabeca && <g><path d="M32 18.5 l3.4 3.6 -3.4 4.8 -3.4 -4.8z" fill="#ff6fb0" stroke="#fff" strokeWidth=".8" strokeLinejoin="round" /><path d="M32 18.5 v8.4 M28.6 22.1 h6.8" stroke="#fff" strokeOpacity=".5" strokeWidth=".6" /></g>}
    {tem('borboletas') && <g><g transform="rotate(-18 3 22)"><Borboleta x={3} y={22} k={.75} c="#ff9fd0" /></g><g transform="rotate(20 60 28)"><Borboleta x={60} y={28} k={.6} c="#7fe0e0" /></g></g>}
    {tem('anel') && <path d="M1 50 A31 8 -10 0 0 63 42" stroke="#c79bff" strokeWidth="2.6" fill="none" strokeLinecap="round" />}
    {tem('planetas') && <g><circle cx="61" cy="46" r="3.4" fill="#7fe0e0" stroke="#fff" strokeOpacity=".5" /><circle cx="14" cy="55" r="2.4" fill="#ff9fd0" /><circle cx="45" cy="53.5" r="1.7" fill="#ffd36b" /></g>}
  </g>
}
