/*
 * Enfeites de cada tema: o símbolo (mandala do cartão do dia, linha do título, partículas e truques do Gibi),
 * a moldura da mandala e o truque que o Gibi faz nele. Tema novo: uma linha em ENFEITES (os místicos ficam em CENTRO).
 */
import { uri, star, dot, carta, cristal, olho, cogumelo, fantasminha, mariposa, flame } from './art'
import { LIGHT, THEMES } from './temas'
import { temaMistico } from './temasRoupa'
import type { Truque } from './truques'

const volta = (n: number, f: (i: number) => string, desvio = 0) => Array.from({ length: n }, (_, i) => `<g transform='rotate(${i * 360 / n + desvio})'>${f(i)}</g>`).join('')
const tr = (c: string, w = 2, extra = '') => `fill='none' stroke='${c}' stroke-width='${w}' stroke-linecap='round' stroke-linejoin='round' ${extra}`
const p = (d: string, c: string) => `<path d='${d}' fill='${c}'/>`
const l = (d: string, c: string, w = 2) => `<path d='${d}' ${tr(c, w)}/>`

/** Símbolos num quadrado de -12 a 12: `c` é a cor principal e `d` a dos detalhes. */
const S = {
  lua: (c, d) => p('M4-11.5A11.7 11.7 0 1 0 11.5 5A9.4 9.4 0 0 1 4-11.5Z', c) + star(6, -3, .45, d),
  estrela: (c, d) => star(0, 0, 1.15, c) + star(0, 0, .45, d),
  xicara: (c, d) => p('M-9-3H7V3Q7 10-1 10T-9 3Z', c) + l('M7-1Q12-1 11 2.5T6 5', c) + l('M-4-6Q-6-8.5-4-11M1-6Q-1-8.5 1-11', d, 1.8),
  taca: (c, d) => p('M-7-11H7Q8 2 0 3Q-8 2-7-11Z', c) + l('M0 3V10M-5 11H5', c, 2.2) + p('M-6-6Q-3-8 0-6T6-6Q5 1 0 1T-6-6Z', d),
  ramo: (c, d) => l('M-8 10Q0 2 8-10', c, 1.6) + [[-5, 1, -70], [2, -5, -60], [3, 6, 70], [8, -1, 60]].map(([x, y, r]) => `<ellipse cx='${x}' cy='${y}' rx='2.6' ry='5.2' transform='rotate(${r} ${x} ${y})' fill='${c}'/>`).join('') + dot(-3, 8, 2.4, d),
  coruja: (c, d) => p('M-9-11L-4-8H4L9-11Q11 3 7 8Q0 14-7 8Q-11 3-9-11Z', c) + dot(-4, -2, 3, d) + dot(4, -2, 3, d) + p('M-1.5 2H1.5L0 5Z', d),
  diamante: (c, d) => p('M-7-9H7L12-2L0 11L-12-2Z', c) + l('M-12-2H12M-4-2L0 11L4-2L0-9L-4-2', d, 1.1),
  biscoito: (c, d) => `<circle r='11' fill='${c}'/>` + [[-4, -5, 2], [4, -3, 1.7], [-5, 3, 1.6], [2, 4, 2.2], [7, 3, 1.2], [1, -8, 1.2]].map(([x, y, r]) => dot(x, y, r, d)).join(''),
  morango: (c, d) => p('M-10-4C-10 6-3 11 0 12C3 12 10 6 10-4C7-8-7-8-10-4Z', c) + p('M-8-5L-4-11L0-7L4-11L8-5Q0-2-8-5Z', d) + [[-4, 1], [4, 1], [0, 5]].map(([x, y]) => dot(x, y, 1, d)).join(''),
  nuvem: (c, d) => p('M-7 7A5 5 0 0 1-8-2.5A7 7 0 0 1 4-6A6.5 6.5 0 0 1 8 7Z', c) + l('M-5 3Q-2.5 5 0 3', d, 1.4),
  tulipa: (c, d) => l('M0 2V12M0 10Q6 10 7 4M0 10Q-6 10-7 4', d) + p('M-7-10L-3-6L0-12L3-6L7-10Q9 4 0 4T-7-10Z', c),
  lavanda: (c, d) => l('M0 12V-4M0 9Q5 8 6 4', d, 1.6) + [[0, -10], [-3, -7], [3, -7], [-3.5, -3], [3.5, -3], [-3, 1], [3, 1], [0, -4]].map(([x, y]) => `<ellipse cx='${x}' cy='${y}' rx='2.3' ry='3' fill='${c}'/>`).join(''),
  chapeu: (c, d) => p('M-2-12Q6-8 7 4H-7Q-5-6-2-12Z', c) + `<ellipse cy='6' rx='12' ry='3.5' fill='${c}'/>` + p('M-7 1H7V4H-7Z', d),
  rosa: (c, d) => l('M0 3V12M0 10Q5 10 6 6', d) + `<circle cy='-4' r='7.5' fill='${c}'/>` + l('M-4-4Q-3-9 1-8T4-3Q2 1-1-1T1-5', d, 1.3),
  abobora: (c, d) => `<ellipse cx='-5' cy='2' rx='6.5' ry='8' fill='${c}'/><ellipse cx='5' cy='2' rx='6.5' ry='8' fill='${c}'/><ellipse cy='2' rx='6' ry='8.5' fill='${c}'/>` + l('M0-7Q0-11 3-11', d, 2.4) + p('M-6 0L-4-3L-2 0ZM2 0L4-3L6 0ZM-6 4Q0 9 6 4Q0 6-6 4Z', d),
  folha: (c, d) => p('M0 12C-12 4-9-8 0-12C9-8 12 4 0 12Z', c) + l('M0 11V-7M0 4L-4 0M0 4L4 0M0-1L-3-4M0-1L3-4', d, 1.2),
  concha: (c, d) => p('M0 11L-4 8Q-13 2-11-4Q-7-12 0-11Q7-12 11-4Q13 2 4 8Z', c) + l('M0 8V-7M-2 7L-6-5M2 7L6-5', d, 1.3),
  sakura: (c, d) => volta(5, () => p('M0-1Q-6-6-3-11L0-9L3-11Q6-6 0-1Z', c)) + dot(0, 0, 2.2, d) + volta(5, () => dot(0, -4, .8, d)),
  constelacao: (c, d) => l('M-10 6L-5-5L3-1L9-9M3-1L6 9', d, 1.1) + [[-10, 6, .35], [-5, -5, .5], [3, -1, .4], [9, -9, .45], [6, 9, .35]].map(([x, y, s]) => star(x, y, s, c)).join(''),
  aurora: (c, d) => p('M-12 7Q-10-11-5-8Q0-3 4-8Q9-13 12-5V5Q9-4 5 1Q0 7-5 2Q-9-1-12 7Z', c) + l('M-8-5V-1M-3-4V2M2-4V3M7-7V-3', d, 1.4) + star(-9, -10, .25, d) + star(7, 8, .3, d),
  lapis: (c, d) => `<g transform='rotate(45)'><path d='M-3.5-12H3.5V5L0 12L-3.5 5Z' fill='${c}'/><path d='M-3.5-8.5H3.5M-3.5 5H3.5' stroke='${d}' stroke-width='1.5'/></g>`,
  pinheiro: (c, d) => p('M0-12L7-4H4L9 2H5L11 8H-11L-5 2H-9L-4-4H-7Z', c) + p('M-2 8H2V12H-2Z', d),
  cereja: (c, d) => l('M3-11Q-4-4-6 3M3-11Q7-3 6 4', d, 1.7) + p('M3-11Q9-14 12-9Q7-6 3-11Z', d) + dot(-6, 6, 5, c) + dot(6, 7, 5, c),
  ambar: (c, d) => p('M0-12Q10-1 9 4A9 8.5 0 0 1-9 4Q-10-1 0-12Z', c) + `<ellipse cy='4' rx='1.6' ry='3.5' fill='${d}'/>` + l('M-4 1L4 7M4 1L-4 7', d, 1.1),
  planeta: (c, d) => `<circle r='7.5' fill='${c}'/><ellipse rx='13' ry='4' ${tr(d, 2, "transform='rotate(-20)'")}/>`,
  raio: (c, d) => p('M3-12L-8 2H-1L-4 12L8-3H1Z', c) + l('M1-7L-3 0', d, 1.2),
  bombom: (c, d) => p('M-10 1H10L7 11H-7Z', d) + p('M-10 1Q-9-9 0-9T10 1Z', c) + l('M-6-1Q-3-5 0-2T6-3', d, 1.5) + dot(0, -10, 2, d),
  peixe: (c, d) => p('M-11 0Q-4-8 5 0L12-6V6L5 0Q-4 8-11 0Z', c) + dot(-6, -1, 1.2, d) + l('M-2-3Q0 0-2 3', d, 1.2),
  vulcao: (c, d) => p('M-4-3H4L11 11H-11Z', c) + p('M-4-3H4L6 1Q4 5 2 1Q0 7-2 2Q-4 4-6 1Z', d) + l('M0-6V-11M-4-6L-7-9M4-6L7-9', d),
  uva: (c, d) => l('M0-8V-12', d) + p('M0-9Q7-14 10-8Q4-5 0-9Z', d) + [[-6, -4], [0, -5], [6, -4], [-3, 1], [3, 1], [0, 6.5]].map(([x, y]) => dot(x, y, 3.4, c)).join(''),
  pessego: (c, d) => p('M0-6Q-12-10-11 2Q-9 11 0 12Q9 11 11 2Q12-10 0-6Z', c) + p('M0-6Q3-13 10-11Q8-5 0-6Z', d) + l('M0-5Q-4 2-1 8', d, 1.3),
  limao: (c, d) => `<circle r='11' fill='${c}'/><circle r='8.5' ${tr(d, 1.3)}/>` + volta(6, () => l('M0-2V-7', d, 1.3)),
  sol: (c, d) => `<circle r='6' fill='${c}'/>` + volta(8, () => l('M0-9V-12', c, 2.2)) + l('M-2.5 1Q0 3.5 2.5 1', d, 1.3),
  estrelamar: (c, d) => `<path d='M0-11L3-3.5L11-3.5L5 2L7 10L0 5.5L-7 10L-5 2L-11-3.5L-3-3.5Z' fill='${c}' stroke='${c}' stroke-width='2' stroke-linejoin='round'/>` + volta(5, () => dot(0, -5, .9, d)) + dot(0, 0, 1.1, d),
  algodao: (c, d) => p('M-3 3H3L0 12Z', d) + p('M-6 4A5 5 0 0 1-8-4A6 6 0 0 1 0-11A6 6 0 0 1 8-4A5 5 0 0 1 6 4Z', c) + l('M-3-3Q0-7 4-3', d, 1.3),
  coral: (c, d) => l('M0 11V-9M0 5Q-8 4-8-4M-8 0L-11-3M0 1Q7 0 8-8M7-3L11-5M0-3L-3-7', c, 2.8) + dot(-4, 9, 1.4, d) + dot(5, 7, 1.4, d),
  aviao: (c, d) => p('M-12 1L12-10L4 10L-1 4Z', c) + l('M12-10L-1 4V11L4 7', d, 1.3),
  cha: (c, d) => p('M-10-3H10Q10 9 0 9T-10-3Z', c) + p('M-4 9H4V11H-4Z', c) + p('M-8-3Q0 1 8-3Z', d) + l('M0-6Q-3-9 0-12', d, 1.6),
  fone: (c, d) => l('M-9 3V-1A9 9 0 0 1 9-1V3', c, 2.6) + p('M-12 1H-7V10H-9Q-12 10-12 7ZM12 1H7V10H9Q12 10 12 7Z', c) + p('M-1.5 7V-2L4-4V-1L.5 .5V7A2.2 1.8 0 1 1-1.5 6Z', d),
  balao: (c, d) => p('M0-12Q8-12 8-4T0 5T-8-4T0-12ZM-2 7L0 4L2 7Z', c) + l('M0 7Q-3 9 0 12', d, 1.4) + l('M-4-5Q-4-8-1-9', d, 1.4),
  gravata: (c, d) => p('M-4-12H4L2-7L6 6L0 12L-6 6L-2-7Z', c) + l('M-3.5-2L2-6M-5 4L4-2.5M-2 9L5 3.5', d, 1.3),
  coroa: (c, d) => p('M-11-7L-5-1L0-10L5-1L11-7L9 9H-9Z', c) + p('M-9 5H9V7H-9Z', d) + dot(0, 1, 1.7, d) + dot(0, -11, 1.5, c),
  foguete: (c, d) => p('M0-12Q7-6 5 5H-5Q-7-6 0-12ZM-5 0L-10 7L-5 5ZM5 0L10 7L5 5Z', c) + dot(0, -3, 2.2, d) + p('M-3 6H3L0 12Z', d),
  margarida: (c, d) => volta(8, () => `<ellipse cy='-7.5' rx='2.8' ry='4.5' fill='${c}'/>`) + dot(0, 0, 4, d),
  chef: (c, d) => p('M-7 10V2Q-12 1-11-4T-4-7Q0-14 4-7Q10-9 11-4T7 2V10Z', c) + l('M-7 6H7M-3 2V-1M3 2V-1', d, 1.5),
  varinha: (c, d) => l('M-9 10L3-2', d, 2.8) + star(5, -5, .75, c) + star(-5, -6, .3, c) + star(8, 6, .3, c),
  paleta: (c, d) => `<path d='M0-10Q12-10 11 0Q10 5 5 3Q1 2 2 6Q3 10-2 10Q-11 9-11 0T0-10Z' fill='${c}'/>` + [[-6, -2], [-2, -6], [4, -6], [-6, 4]].map(([x, y]) => dot(x, y, 1.7, d)).join(''),
  ancora: (c, d) => l('M0-6V10M-5-3H5M-10 3Q-9 10 0 11Q9 10 10 3', c, 2.4) + `<circle cy='-9' r='2.5' ${tr(d, 2)}/>` + p('M-12 5L-10 0L-7 4ZM12 5L10 0L7 4Z', c),
  ferradura: (c, d) => l('M-6 10Q-13-9 0-9T6 10', c, 4.5) + [[-8, 3], [-7.5, -3], [0, -9], [7.5, -3], [8, 3]].map(([x, y]) => dot(x, y, 1, d)).join(''),
  lupa: (c, d) => `<circle cx='-2' cy='-2' r='7.5' ${tr(c, 2.6)}/>` + l('M4 4L11 11', c, 3.6) + l('M-6-3Q-5-6-2-6', d, 1.5),
  cauda: (c, d) => p('M0-1Q-5 0-12-9Q-5-13 0-7Q5-13 12-9Q5 0 0-1ZM-2-3H2Q9 5 4 12H-5Q-8 4-2-3Z', c) + l('M-8-9Q-3-7 0-3Q3-7 8-9M-4 3Q-2 5 0 3Q2 5 4 3M-5 8Q-3 10-1 8Q1 10 4 8', d, 1.1),
  asafada: (c, d) => p('M0 1Q-4-13-11-10Q-13-1-1 2Q-9 3-8 10Q-1 12 0 3Q1 12 8 10Q9 3 1 2Q13-1 11-10Q4-13 0 1Z', c) + l('M0-3V8M-4-4L-8-7M4-4L8-7', d, 1.4),
  shuriken: (c, d) => volta(4, () => p('M0-12L3.5-3L0 0L-3.5-3Z', c)) + dot(0, 0, 2, d),
  escudo: (c, d) => `<circle r='11' fill='${c}'/><circle r='8.5' ${tr(d, 1.3)}/>` + volta(4, () => l('M0-4V-8', d, 1.5)) + dot(0, 0, 3, d),
  abelha: (c, d) => `<ellipse cx='-3' cy='-6' rx='3.5' ry='5.5' fill='${c}' opacity='.6' transform='rotate(-20 -3 -6)'/><ellipse cx='4' cy='-6' rx='3.5' ry='5.5' fill='${c}' opacity='.6' transform='rotate(20 4 -6)'/><ellipse cy='3' rx='10' ry='6.5' fill='${c}'/>` + l('M-3-2.5V8.5M2-3V9', d, 2.2) + dot(-7, 1, 1.1, d),
  pata: (c, d) => p('M0 0Q8 1 8 7Q7 12 0 10Q-7 12-8 7Q-8 1 0 0Z', c) + [[-9, -2, -25], [-3.5, -7, -8], [3.5, -7, 8], [9, -2, 25]].map(([x, y, r]) => `<ellipse cx='${x}' cy='${y}' rx='2.6' ry='3.8' transform='rotate(${r} ${x} ${y})' fill='${c}'/>`).join('') + dot(0, 6, 1.8, d),
  ovo: (c, d) => p('M0-12Q9-6 9 3Q8 12 0 12T-9 3Q-9-6 0-12Z', c) + l('M-8.5 2L-5-1L-2 3L2-1L5 3L8.5 0', d, 1.6) + dot(-3, -6, 1.3, d) + dot(3, 7, 1.5, d),
  lotus: (c, d) => p('M0-9Q5-2 0 6Q-5-2 0-9ZM-7-6Q0-2-1 6Q-8 4-7-6ZM7-6Q0-2 1 6Q8 4 7-6ZM-12 0Q-5-1-2 6Q-10 7-12 0ZM12 0Q5-1 2 6Q10 7 12 0Z', c) + l('M-9 10H9', d, 2),
  capelo: (c, d) => p('M-7 0V6Q0 10 7 6V0Z', c) + `<path d='M0-9L12-3L0 3L-12-3Z' fill='${c}' stroke='${d}' stroke-width='.8'/>` + l('M0-3L10 0V7', d, 1.5) + dot(10, 8, 1.7, d),
  saude: (c, d) => p('M0 11C-6 7-12 2-12-4A6 6 0 0 1 0-7A6 6 0 0 1 12-4C12 2 6 7 0 11Z', c) + l('M0-4V5M-4.5 .5H4.5', d, 2.8),
  invasor: (c, d) => p('M-6-9H-3V-6H3V-9H6V-6H8V-3H11V6H8V2H6V6H8V9H3V5H-3V9H-8V6H-6V2H-8V6H-11V-3H-8V-6H-6Z', c) + p('M-5-2H-2V1H-5ZM2-2H5V1H2Z', d),
  asas: (c, d) => p('M-1 5Q-1-4-12-9Q-13-4-11-2Q-13-1-11 2Q-12 4-9 5Q-9 8-1 9ZM1 5Q1-4 12-9Q13-4 11-2Q13-1 11 2Q12 4 9 5Q9 8 1 9Z', c) + `<ellipse cy='-9.5' rx='5' ry='1.8' ${tr(d, 1.7)}/>` + l('M-11-2Q-6-1-4 3M-9 5Q-6 5-4 6M11-2Q6-1 4 3M9 5Q6 5 4 6', d, 1),
  arcoiris: (c, d) => l('M-10 6A10 10 0 0 1 10 6', c, 2.6) + l('M-6 6A6 6 0 0 1 6 6', d, 2.6) + dot(-9, 8, 3, c) + dot(-5, 8.5, 2.5, c) + dot(9, 8, 3, c) + dot(5, 8.5, 2.5, c),
  heroi: (c, d) => p('M-10-10H10L12-4L0 11L-12-4Z', c) + p('M2-8L-5 1H-1L-2 7L5-2H1Z', d),
  bola: (c, d) => `<circle r='11' fill='${c}'/>` + p('M0-4.5L4.3-1.4L2.7 3.6H-2.7L-4.3-1.4Z', d) + volta(5, () => l('M0-4.5V-9', d, 1.3) + p('M-3-10.5Q0-11.5 3-10.5L0-8Z', d)),
  sombrinha: (c, d) => l('M0-10V8Q0 11-3 11T-6 8', d) + p('M-12 1Q-10-10 0-10T12 1Q8-2 6 1Q3-2 0 1Q-3-2-6 1Q-8-2-12 1Z', c),
  bambu: (c, d) => p('M-6-12H-2V12H-6ZM2-7H6V12H2Z', c) + l('M-7-4H-1M-7 5H-1M1 0H7M1 7H7', d, 1.4) + p('M6-5Q9-12 12-10Q12-5 6-5Z', c),
} satisfies Record<string, (c: string, d: string) => string>
export type Simbolo = keyof typeof S

type Moldura = 'luas' | 'petalas' | 'folhas' | 'ondas' | 'estrelas' | 'raios' | 'renda' | 'geometrica' | 'corda'
/** símbolo, moldura da mandala, truque do Gibi e as duas cores do símbolo quando ele aparece solto. */
const ENFEITES: Record<string, [Simbolo, Moldura, Truque, string, string]> = {
  // clássicos
  lua: ['lua', 'luas', 'desejo', '#ffd98a', '#b9c3ff'], cafe: ['xicara', 'renda', 'equilibra', '#e0b48a', '#fff3e0'], vinho: ['taca', 'petalas', 'pocao', '#e0607e', '#e2b46a'], oliva: ['ramo', 'folhas', 'floresce', '#a9bf6c', '#6f7f3a'],
  noite: ['coruja', 'estrelas', 'orbita', '#b8c2ff', '#2a3370'], grafite: ['diamante', 'geometrica', 'teleporta', '#c9c9d2', '#55555f'], creme: ['biscoito', 'renda', 'malabares', '#d9a066', '#6a3f22'], papel: ['lapis', 'geometrica', 'aviao', '#e0a83c', '#4a4a4a'],
  // escuros
  meianoite: ['constelacao', 'estrelas', 'desejo', '#ffe9a8', '#7aa2ff'], aurora: ['aurora', 'ondas', 'arcoiris', '#7cf0c5', '#c08bff'], galaxia: ['planeta', 'estrelas', 'orbita', '#c79bff', '#ffd36b'], neon: ['raio', 'geometrica', 'raio', '#00e5ff', '#ff4fd8'],
  oceano: ['concha', 'ondas', 'bolha', '#ff9fb5', '#fff0f4'], floresta: ['pinheiro', 'folhas', 'floresce', '#8fd694', '#a8703a'], petroleo: ['peixe', 'ondas', 'surfe', '#5fd8c6', '#0f4a48'], cereja: ['cereja', 'petalas', 'malabares', '#ff5f7e', '#8fd1a3'],
  ambar: ['ambar', 'raios', 'feitico', '#ffb547', '#7a4a10'], vulcao: ['vulcao', 'raios', 'renasce', '#a8553a', '#ffb347'], uva: ['uva', 'folhas', 'chuvinha', '#c86ac0', '#9fe0b0'], chocolate: ['bombom', 'renda', 'equilibra', '#a8623c', '#f3d0b4'],
  // claros
  morango: ['morango', 'petalas', 'chuvinha', '#f0506e', '#5fae66'], nuvem: ['nuvem', 'ondas', 'arcoiris', '#8fb8ff', '#ffffff'], jardim: ['tulipa', 'petalas', 'floresce', '#f0809a', '#4f9f62'], lavanda: ['lavanda', 'petalas', 'borboletas', '#9b6ee6', '#6fae7a'],
  menta: ['folha', 'folhas', 'chuvinha', '#4fbf9f', '#e4fff6'], sakura: ['sakura', 'petalas', 'chuvinha', '#f08fbd', '#fff0b8'], pessego: ['pessego', 'folhas', 'malabares', '#f7996c', '#6fae5a'], limao: ['limao', 'raios', 'malabares', '#b8cf3a', '#fffbd0'],
  ceu: ['sol', 'raios', 'aviao', '#ffc23d', '#a8620a'], areia: ['estrelamar', 'ondas', 'surfe', '#e0905a', '#fff0d8'], algodao: ['algodao', 'renda', 'levita', '#f29ad0', '#a86fe0'], coral: ['coral', 'ondas', 'bolha', '#ef6a5a', '#4fa8b8'], matcha: ['cha', 'folhas', 'equilibra', '#7fae5a', '#3f6a22'],
  // roupas do Gibi
  show: ['fone', 'raios', 'fogos', '#ff6ad5', '#7fe0ff'], praia: ['sol', 'ondas', 'surfe', '#f5a63d', '#8a4a0a'], festa: ['balao', 'renda', 'surpresa', '#ff6a9a', '#ffcf3f'], escritorio: ['gravata', 'geometrica', 'aviao', '#3f66b8', '#ffffff'],
  realeza: ['coroa', 'renda', 'fogos', '#f5c542', '#b0306a'], espaco: ['foguete', 'estrelas', 'orbita', '#ff8a3d', '#d8ecff'], primavera: ['margarida', 'petalas', 'floresce', '#f58fb0', '#f0b93a'], cozinha: ['chef', 'renda', 'equilibra', '#e8685a', '#ffffff'],
  magia: ['varinha', 'estrelas', 'feitico', '#ffd36b', '#9d8bff'], atelie: ['paleta', 'petalas', 'arcoiris', '#d99a5f', '#b5401f'],
  // fantasias do Gibi
  pirata: ['ancora', 'corda', 'surfe', '#f0b84a', '#6fd0d8'], faroeste: ['ferradura', 'corda', 'malabares', '#a8703a', '#ffe3b0'], misterio: ['lupa', 'geometrica', 'some', '#d9b26a', '#c8f0e0'], sereia: ['cauda', 'ondas', 'bolha', '#6fe3d6', '#ff9ec4'],
  fada: ['asafada', 'petalas', 'borboletas', '#e88fc0', '#6a9a4a'], ninja: ['shuriken', 'geometrica', 'teleporta', '#c8d4ee', '#ff6b66'], viking: ['escudo', 'corda', 'raio', '#8cc4ee', '#e0b45a'], colmeia: ['abelha', 'geometrica', 'chuvinha', '#f0b429', '#4a3208'],
  gatinho: ['pata', 'renda', 'surpresa', '#9a78dc', '#ffc0d8'], jurassico: ['ovo', 'folhas', 'surpresa', '#9be070', '#ffb347'], lagoa: ['lotus', 'ondas', 'bolha', '#e88fb0', '#3f9f5a'], formatura: ['capelo', 'estrelas', 'aviao', '#7f92e8', '#ffd27a'],
  clinica: ['saude', 'ondas', 'levita', '#ef7a90', '#ffffff'], arcade: ['invasor', 'geometrica', 'gemeas', '#5cf08a', '#ff5fa8'], anjo: ['asas', 'raios', 'levita', '#a8b8f0', '#e8b83a'], unicornio: ['arcoiris', 'estrelas', 'arcoiris', '#f08fc8', '#8f9cf5'],
  heroina: ['heroi', 'raios', 'raio', '#ff7078', '#ffe066'], brasil: ['bola', 'folhas', 'fogos', '#ffffff', '#1f7a45'], chuva: ['sombrinha', 'ondas', 'chuvinha', '#ffd23f', '#7fc4ff'], bambu: ['bambu', 'folhas', 'equilibra', '#7fae4a', '#3f5f1f'],
  // bruxinhas da pasta Místicos
  bruxinha: ['chapeu', 'luas', 'vassoura', '#a87ff0', '#b8f28a'], gotico: ['rosa', 'renda', 'some', '#d4374f', '#8fb07a'], abobora: ['abobora', 'folhas', 'surpresa', '#ff9b42', '#5a2a08'],
}
const TRUQUE_MISTICO: Record<string, Truque> = {
  taro: 'cartas', cristais: 'levita', eclipse: 'feitico', oraculo: 'bola', fenix: 'renasce', dragao: 'raio', bosque: 'borboletas', zodiaco: 'desejo', kitsune: 'gemeas', fantasma: 'some', alquimia: 'pocao', mariposa: 'borboletas',
}
/** O truque que combina com o tema: é o gesto especial do Gibi nele. */
export const truqueDoTema = (tema: string): Truque | undefined => TRUQUE_MISTICO[tema] ?? ENFEITES[tema]?.[2]
/** O símbolo do tema solto (partículas e truques), já com as cores dele, num quadrado de -12 a 12. */
export const simboloDoTema = (tema: string): string => {
  const e = ENFEITES[tema], mistico = CENTRO[tema]?.(THEMES.find(t => t.id === tema)?.c[2] ?? '#ffd36b')
  return e ? S[e[0]](e[3], e[4]) : mistico ? `<g transform='scale(.36)'>${mistico}</g>` : S.estrela('#ffd36b', '#ffffff')
}
/** As duas cores do símbolo. */
export const coresDoTema = (tema: string): [string, string] => { const e = ENFEITES[tema], c = temaMistico(tema) ? THEMES.find(t => t.id === tema)?.c : undefined; return e ? [e[3], e[4]] : c ? [c[2], c[1]] : ['#ffd36b', '#8fa3ff'] }
/** O mesmo símbolo como imagem de fundo (cantos do calendário, janelas e menu). */
export const simboloUri = (tema: string) => uri(`<svg xmlns='http://www.w3.org/2000/svg' width='26' height='26' viewBox='-13 -13 26 26'>${simboloDoTema(tema)}</svg>`)
/** O símbolo como endereço de imagem (para <img> e canvas; o simboloUri já vem dentro de url()). */
export const simboloSrc = (tema: string) => simboloUri(tema).replace(/^url\(["']?|["']?\)$/g, '')
/** Todo tema tem enfeites, menos o de alto contraste (acessibilidade) e o que você monta. */
export const temEnfeite = (tema: string) => temaMistico(tema) || !!ENFEITES[tema]

/* ---------- mandala do cartão do dia ---------- */
const OURO: Record<string, string> = { taro: '#f0c465', eclipse: '#ffc06a', oraculo: '#9fd2ff', fenix: '#ffc46a', dragao: '#f0c65a', zodiaco: '#f2d283', alquimia: '#e8d05a', mariposa: '#ffe39a' }
const CENTRO: Record<string, (c: string) => string> = {
  taro: c => carta(0, 0, 1.7, c, 0), cristais: c => cristal(0, 4, 2, c, 0), eclipse: c => `<circle r='22' fill='none' stroke='${c}' stroke-width='5'/><circle cx='5' cy='-4' r='17' fill='none' stroke='${c}' stroke-width='1'/>`,
  oraculo: c => olho(0, 0, 1.9, c), fenix: c => flame(0, 0, 2.4, c), dragao: c => flame(0, 0, 2.2, c) + `<path d='M-26 8Q0 34 26 8' stroke='${c}' stroke-width='3' fill='none' stroke-linecap='round'/>`,
  bosque: c => cogumelo(0, 0, 2.2, c, c), zodiaco: c => `<path d='M-22 12L-10-12L4 2L20-16L24 14' stroke='${c}' stroke-width='1.6' fill='none'/>` + [[-22, 12], [-10, -12], [4, 2], [20, -16], [24, 14]].map(([x, y]) => star(x, y, .6, c)).join(''),
  kitsune: c => `<path d='M-20-16L-24-36L-8-24Q0-27 8-24L24-36L20-16Q20 6 0 22Q-20 6-20-16Z' fill='none' stroke='${c}' stroke-width='3' stroke-linejoin='round'/><path d='M-12-8q5-5 9 1M3-7q4-6 9-1' stroke='${c}' stroke-width='2.4' fill='none' stroke-linecap='round'/>`,
  fantasma: c => fantasminha(0, 0, 2.1, c), alquimia: c => `<circle r='26' fill='none' stroke='${c}' stroke-width='2'/><path d='M0-26L22.5 13H-22.5Z' fill='none' stroke='${c}' stroke-width='2'/><circle cy='0' r='11' fill='none' stroke='${c}' stroke-width='2'/>` + dot(0, 0, 3, c), mariposa: c => mariposa(0, 0, 2.2, c),
}
// luas: cheia, minguante gibosa, meia, fina, nova, e de volta pelo outro lado
const FASES = ['', 'M0-7A7 7 0 0 1 0 7A3.5 7 0 0 1 0-7Z', 'M0-7A7 7 0 0 1 0 7Z', 'M0-7A7 7 0 0 1 0 7A4 7 0 0 0 0-7Z']
const anel = (c: string, r: number, w = 1, traco = '') => `<circle r='${r}' ${tr(c, w, traco && `stroke-dasharray='${traco}'`)}/>`
/** O desenho em volta do símbolo (raio 38 a 101). */
const MOLDURA: Record<Moldura, (c: string) => string> = {
  luas: c => anel(c, 100, 1.5) + anel(c, 68) + anel(c, 62, 1, '1.5 5') + volta(8, () => l('M0-60Q12-48 0-38Q-12-48 0-60Z', c, 1.2))
    + volta(8, i => i === 0 ? `<circle cy='-84' r='7' fill='${c}'/>` : i === 4 ? `<circle cy='-84' r='6.5' fill='none' stroke='${c}' stroke-width='1.5'/>` : `<path transform='translate(0 -84) scale(${i < 4 ? 1 : -1} 1)' d='${FASES[i < 4 ? i : 8 - i]}' fill='${c}'/>`)
    + volta(8, i => star(0, -84, i % 2 ? .3 : .4, c), 22.5),
  petalas: c => anel(c, 40) + anel(c, 70, 1, '1.5 5') + volta(8, () => l('M0-42Q20-60 0-98Q-20-60 0-42Z', c, 1.5) + l('M0-52V-78', c, 1)) + volta(8, () => l('M0-66Q9-78 0-90Q-9-78 0-66Z', c, 1.1) + dot(0, -96, 2.2, c), 22.5),
  folhas: c => anel(c, 44, 1, '1.5 5') + anel(c, 72, 1.4) + volta(14, i => `<g transform='translate(0 -72) rotate(${i % 2 ? 62 : 118})'>${p('M0 0Q-8-9 0-22Q8-9 0 0Z', c)}</g>`) + volta(7, () => dot(0, -96, 2.6, c) + l('M0-74V-92', c, 1)) + volta(14, () => dot(0, -52, 1.3, c)),
  ondas: c => anel(c, 42, 1.2) + anel(c, 100, 1, '1.5 6') + volta(12, () => l('M-14.5-56Q-8-66 0-58Q6-52 14.5-56', c, 1.6)) + volta(12, () => l('M-20-76Q-13-94 0-86Q8-80 1-76M1-76Q12-70 20-76', c, 1.8)) + volta(12, () => dot(0, -95, 1.7, c), 15),
  estrelas: c => anel(c, 46) + `<ellipse rx='100' ry='62' ${tr(c, 1.2, "transform='rotate(-24)'")}/><ellipse rx='100' ry='62' ${tr(c, 1.2, "transform='rotate(66)'")}/>` + anel(c, 82, 1, '1.5 6') + volta(4, () => star(0, -92, .9, c), 21) + volta(8, i => star(0, -60, i % 2 ? .3 : .45, c)) + volta(4, () => dot(0, -74, 4, c), 45),
  raios: c => anel(c, 44, 1.5) + anel(c, 50, 1, '1.5 5') + volta(12, i => i % 2 ? l('M0-56Q6-66 0-74T0-90', c, 1.8) : p('M-6-56H6L0-100Z', c)) + volta(12, () => dot(0, -80, 2, c), 15),
  renda: c => anel(c, 44, 1, '1.5 5') + anel(c, 64, 1.2) + volta(12, () => l('M-16.5-63Q-20-88 0-90Q20-88 16.5-63', c, 1.5) + `<circle cy='-76' r='5' ${tr(c, 1.2)}/>` + dot(0, -97, 2.3, c)) + volta(12, () => l('M-11.5-44Q0-60 11.5-44', c, 1.2)),
  geometrica: c => volta(3, () => `<rect x='-60' y='-60' width='120' height='120' ${tr(c, 1.2)}/>`).replace(/rotate\((\d+)\)/g, (_, a) => `rotate(${+a / 4})`) + anel(c, 98, 1.4) + volta(6, () => l('M-22.5-39H22.5', c, 1.5)) + volta(12, i => i % 2 ? dot(0, -91, 2, c) : p('M0-97L5-91L0-85L-5-91Z', c)),
  corda: c => anel(c, 78, 1.4) + anel(c, 92, 1.4) + volta(30, () => l('M-5-79Q4-80 5-91', c, 1.6)) + volta(8, i => i % 2 ? l('M0-46V-58', c, 1.6) : p('M0-74L6-50L0-44L-6-50Z', c)) + anel(c, 42, 1, '1.5 5'),
}
/** Nestes o detalhe também é contorno (cabinho, varinha): claro, para não sumir na mandala dos temas escuros. */
const DETALHE_CLARO = new Set<Simbolo>(['cereja', 'varinha', 'rosa', 'uva', 'bombom', 'ancora', 'sombrinha', 'constelacao', 'aurora', 'vulcao', 'planeta', 'pinheiro', 'foguete', 'capelo', 'balao'])
/** Mandala do cartão do dia: a moldura do tema em volta do símbolo dele. */
export function ornato(tema: string) {
  const e = ENFEITES[tema], c = OURO[tema] ?? (LIGHT.includes(tema) ? '#ffffff' : THEMES.find(t => t.id === tema)?.c[2] ?? '#ffffff')
  const centro = CENTRO[tema]?.(c) ?? (e ? `<g transform='scale(2.35)'>${S[e[0]](c, c !== '#ffffff' && DETALHE_CLARO.has(e[0]) ? '#ffffff' : 'rgba(0,0,0,.5)')}</g>` : star(0, 0, 2, c))
  return uri(`<svg xmlns='http://www.w3.org/2000/svg' width='210' height='210' viewBox='-105 -105 210 210'>${MOLDURA[e?.[1] ?? 'luas'](c)}${centro}</svg>`)
}
/** Linha com o símbolo do tema no meio, no lugar do traço embaixo do título (usada como máscara). */
export function filete(tema: string) {
  const e = ENFEITES[tema], meio = e ? `<g transform='translate(42 5.5) scale(.44)'>${S[e[0]]('#000', 'rgba(0,0,0,.35)')}</g>` : `<path d='M44.5 1A4.8 4.8 0 1 0 44.5 10A5.6 5.6 0 0 1 44.5 1Z'/>`
  return uri(`<svg xmlns='http://www.w3.org/2000/svg' width='84' height='11' viewBox='0 0 84 11'><path d='M0 5.5H30M54 5.5H84' stroke='#000' stroke-width='1.6' stroke-linecap='round'/><circle cx='33' cy='5.5' r='1.4'/><circle cx='51' cy='5.5' r='1.4'/>${meio}</svg>`)
}
