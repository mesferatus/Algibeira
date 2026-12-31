/*
 * Desenhos fofos em SVG, gerados em código (sem imagens externas).
 * Usados como "doodles" de fundo dos temas.
 */
export const uri = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
const tile = (w: number, h: number, body: string) => `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`

const heart = (x: number, y: number, s: number, c: string, r = 0) =>
  `<path transform='translate(${x} ${y}) rotate(${r}) scale(${s})' d='M0 4C0-2 8-3 8 3C8-3 16-2 16 4C16 10 8 14 8 16C8 14 0 10 0 4Z' fill='${c}'/>`
export const star = (x: number, y: number, s: number, c: string) =>
  `<path transform='translate(${x} ${y}) scale(${s})' d='M0-10C1.5-3 3-1.5 10 0C3 1.5 1.5 3 0 10C-1.5 3-3 1.5-10 0C-3-1.5-1.5-3 0-10Z' fill='${c}'/>`
const cloud = (x: number, y: number, s: number, c: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})' fill='${c}'><circle cx='10' cy='12' r='8'/><circle cx='22' cy='8' r='10'/><circle cx='34' cy='12' r='8'/><rect x='10' y='10' width='24' height='10' rx='5'/></g>`
const flower = (x: number, y: number, s: number, c: string, m: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})'>${[0, 72, 144, 216, 288].map(a => `<ellipse cx='0' cy='-7' rx='5' ry='7' fill='${c}' transform='rotate(${a})'/>`).join('')}<circle r='4' fill='${m}'/></g>`
const bean = (x: number, y: number, s: number, c: string, r: number) =>
  `<g transform='translate(${x} ${y}) rotate(${r}) scale(${s})'><ellipse rx='7' ry='10' fill='${c}'/><path d='M0-9C-3-3 3 3 0 9' stroke='rgba(0,0,0,.25)' stroke-width='1.6' fill='none'/></g>`
const strawberry = (x: number, y: number, s: number, r = 0) =>
  `<g transform='translate(${x} ${y}) rotate(${r}) scale(${s})'><path d='M-9-4C-9 6-3 12 0 13C3 12 9 6 9-4C6-7-6-7-9-4Z' fill='#f07a8a'/><path d='M-7-5L-3-9L0-6L3-9L7-5Z' fill='#6fbf73'/><circle cx='-4' cy='0' r='.9' fill='#ffe3a3'/><circle cx='3' cy='2' r='.9' fill='#ffe3a3'/><circle cx='0' cy='6' r='.9' fill='#ffe3a3'/></g>`
export const dot = (x: number, y: number, r: number, c: string) => `<circle cx='${x}' cy='${y}' r='${r}' fill='${c}'/>`

const moon = (x: number, y: number, s: number, c: string, bg: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})'><circle r='10' fill='${c}'/><circle cx='5' cy='-4' r='9' fill='${bg}'/></g>`
const bat = (x: number, y: number, s: number, c: string) =>
  `<path transform='translate(${x} ${y}) scale(${s})' d='M0-3C2-6 4-6 5-4C7-8 12-8 16-4C12-4 11-1 12 2C9 0 7 1 6 3C4 1 2 1 0 3C-2 1-4 1-6 3C-7 1-9 0-12 2C-11-1-12-4-16-4C-12-8-7-8-5-4C-4-6-2-6 0-3Z' fill='${c}'/>`
const hat = (x: number, y: number, s: number, c: string, b: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})'><path d='M-2-16C4-12 6-4 8 4L-8 4C-6-4-6-10-2-16Z' fill='${c}'/><ellipse cy='5' rx='14' ry='3.5' fill='${c}'/><rect x='-8' y='0' width='16' height='3' fill='${b}'/></g>`
const cat = (x: number, y: number, s: number, c: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})' fill='${c}'><path d='M-8-6L-7-14L-2-9L2-9L7-14L8-6C10-2 9 6 0 7C-9 6-10-2-8-6Z'/><path d='M6 6C12 6 14 12 10 15' stroke='${c}' stroke-width='2.5' fill='none' stroke-linecap='round'/></g>`
const potion = (x: number, y: number, s: number, c: string, g: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})'><rect x='-3' y='-14' width='6' height='5' rx='1' fill='${c}'/><path d='M-3-9L-3-5C-9-3-11 2-10 6C-9 11-4 13 0 13C4 13 9 11 10 6C11 2 9-3 3-5L3-9Z' fill='${c}'/><path d='M-9 3C-6 1-3 4 0 2C3 0 6 3 9 2C9 8 5 12 0 12C-5 12-9 8-9 3Z' fill='${g}'/><circle cx='-3' cy='6' r='1.5' fill='rgba(255,255,255,.6)'/></g>`
const rose = (x: number, y: number, s: number, c: string, l: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})'><path d='M0 6L0 18' stroke='${l}' stroke-width='2'/><ellipse cx='5' cy='13' rx='4' ry='2' fill='${l}' transform='rotate(-30 5 13)'/><circle r='7' fill='${c}'/><path d='M-4-1C-2-5 3-5 4-1C2-3-1-3-1 1C1 3 4 2 4 0' stroke='rgba(0,0,0,.3)' stroke-width='1.2' fill='none'/></g>`
const pumpkin = (x: number, y: number, s: number, c: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})'><ellipse cx='-5' rx='6' ry='8' fill='${c}'/><ellipse cx='5' rx='6' ry='8' fill='${c}'/><ellipse rx='6' ry='8.5' fill='${c}' stroke='rgba(0,0,0,.15)'/><rect x='-1.2' y='-12' width='2.4' height='5' rx='1' fill='#5c7a3a'/></g>`
const sparkle = (x: number, y: number, s: number, c: string) => star(x, y, s, c)
const leaf = (x: number, y: number, s: number, c: string, r = 0) =>
  `<path transform='translate(${x} ${y}) rotate(${r}) scale(${s})' d='M0 12C-9 4-8-8 0-12C8-8 9 4 0 12Z' fill='${c}'/>`
const wave = (x: number, y: number, s: number, c: string) =>
  `<path transform='translate(${x} ${y}) scale(${s})' d='M-20 0Q-15-6-10 0T0 0T10 0T20 0' stroke='${c}' stroke-width='2.4' fill='none' stroke-linecap='round'/>`
const fish = (x: number, y: number, s: number, c: string) =>
  `<path transform='translate(${x} ${y}) scale(${s})' d='M-10 0C-5-7 6-7 10 0C6 7-5 7-10 0ZM10 0L17-6L17 6Z' fill='${c}'/>`
const cherry = (x: number, y: number, s: number, c: string, st: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})'><path d='M0-12Q-2-2-6 4M0-12Q3-2 6 6' stroke='${st}' stroke-width='1.6' fill='none'/><circle cx='-6' cy='6' r='5' fill='${c}'/><circle cx='6' cy='8' r='5' fill='${c}'/></g>`
const grape = (x: number, y: number, s: number, c: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})' fill='${c}'>${[[-5, -4], [0, -4], [5, -4], [-2.5, 1], [2.5, 1], [0, 6]].map(([a, b]) => `<circle cx='${a}' cy='${b}' r='3.2'/>`).join('')}</g>`
const planet = (x: number, y: number, s: number, c: string, ring: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})'><circle r='8' fill='${c}'/><ellipse rx='15' ry='4' fill='none' stroke='${ring}' stroke-width='2' transform='rotate(-20)'/></g>`
const bolt = (x: number, y: number, s: number, c: string) =>
  `<path transform='translate(${x} ${y}) scale(${s})' d='M3-12L-6 2H0L-3 12L6-2H0Z' fill='${c}'/>`
const drop = (x: number, y: number, s: number, c: string) =>
  `<path transform='translate(${x} ${y}) scale(${s})' d='M0-10C5-3 7 1 7 4A7 7 0 0 1-7 4C-7 1-5-3 0-10Z' fill='${c}'/>`
export const flame = (x: number, y: number, s: number, c: string) =>
  `<path transform='translate(${x} ${y}) scale(${s})' d='M0-12C6-5 8 0 6 5C5 9 2 11 0 11C-4 11-7 8-7 4C-7 0-4-2-3-6C-1-3 0-1 1-1C2-4 1-8 0-12Z' fill='${c}'/>`
const lemon = (x: number, y: number, s: number, c: string, l: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})'><circle r='9' fill='${c}'/><circle r='6.5' fill='${l}'/>${[0, 60, 120].map(a => `<path d='M0-6.5V6.5' stroke='${c}' stroke-width='1' transform='rotate(${a})'/>`).join('')}</g>`
const sun = (x: number, y: number, s: number, c: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})'><circle r='6' fill='${c}'/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d='M0-9V-12' stroke='${c}' stroke-width='2' stroke-linecap='round' transform='rotate(${a})'/>`).join('')}</g>`
const starfish = (x: number, y: number, s: number, c: string) =>
  `<path transform='translate(${x} ${y}) scale(${s})' d='M0-11L3-3L11-3L5 2L7 10L0 5L-7 10L-5 2L-11-3L-3-3Z' fill='${c}'/>`
const tree = (x: number, y: number, s: number, c: string) =>
  `<path transform='translate(${x} ${y}) scale(${s})' d='M0-14L8-3H4L10 6H-10L-4-3H-8Z' fill='${c}'/>`
const cup = (x: number, y: number, s: number, c: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})' fill='${c}'><path d='M-8-4H8L6 7H-6Z'/><path d='M8-1C12-1 12 4 7 4' stroke='${c}' stroke-width='1.8' fill='none'/></g>`
const plane = (x: number, y: number, s: number, c: string) =>
  `<path transform='translate(${x} ${y}) scale(${s})' d='M-10 2L12-8L2 10L0 3Z' fill='none' stroke='${c}' stroke-width='1.4' stroke-linejoin='round'/>`
const candy = (x: number, y: number, s: number, c: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})' fill='${c}'><circle r='5'/><path d='M-5 0L-10-4V4Z M5 0L10-4V4Z'/></g>`

export const carta = (x: number, y: number, s: number, c: string, r: number) =>
  `<g transform='translate(${x} ${y}) rotate(${r}) scale(${s})' fill='none' stroke='${c}' stroke-width='1.4'><rect x='-10' y='-15' width='20' height='30' rx='2.5'/><rect x='-7.5' y='-12.5' width='15' height='25' rx='1'/><circle r='3.5' fill='${c}' stroke='none'/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d='M0-5V-7' transform='rotate(${a})'/>`).join('')}</g>`
export const cristal = (x: number, y: number, s: number, c: string, r: number) =>
  `<g transform='translate(${x} ${y}) rotate(${r}) scale(${s})'><path d='M-6 10V-6L0-17L6-6V10L0 15Z' fill='${c}'/><path d='M0-17V15M-6-6L0-2L6-6' stroke='${c}' stroke-width='1.2' fill='none'/><path d='M8 13V3L12-4L16 3V13Z M-16 13V6L-12 0L-8 6V13Z' fill='${c}'/></g>`
export const olho = (x: number, y: number, s: number, c: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})' fill='none' stroke='${c}' stroke-width='1.6' stroke-linecap='round'><path d='M-15 0Q0-13 15 0Q0 13-15 0Z'/><circle r='4.5'/><circle r='1.8' fill='${c}'/><path d='M0-10V-14M-8-8L-10-11.5M8-8L10-11.5'/></g>`
export const cogumelo = (x: number, y: number, s: number, c: string, t: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})'><path d='M-4 0Q-3 8-5 12H5Q3 8 4 0Z' fill='${t}'/><path d='M-13 1Q-12-12 0-12Q12-12 13 1Q0-3-13 1Z' fill='${c}'/></g>`
export const fantasminha = (x: number, y: number, s: number, c: string) =>
  `<path transform='translate(${x} ${y}) scale(${s})' fill-rule='evenodd' d='M0-13C7-13 10-8 10-2V12L6.5 9L3.5 12L0 9L-3.5 12L-6.5 9L-10 12V-2C-10-8-7-13 0-13ZM-3.5-5a1.5 2 0 1 0 .01 0ZM3.5-5a1.5 2 0 1 0 .01 0Z' fill='${c}'/>`
export const mariposa = (x: number, y: number, s: number, c: string) =>
  `<g transform='translate(${x} ${y}) scale(${s})' fill='${c}'><path d='M0-2C-4-11-14-13-17-9C-16-2-11 3-3 2C-9 5-8 10-10 17C-4 13-1 8 0 3C1 8 4 13 10 17C8 10 9 5 3 2C11 3 16-2 17-9C14-13 4-11 0-2Z'/><path d='M0-3Q-2-8-5-10M0-3Q2-8 5-10' stroke='${c}' stroke-width='1' fill='none'/></g>`


/** Doodles de fundo dos temas (bem sutis). */
export const DOODLES: Record<string, string> = {
  // temas novos
  meianoite: uri(tile(240, 220, moon(50, 50, 1.1, 'rgba(255,233,168,.22)', '#070a14') + star(170, 60, .7, 'rgba(207,224,255,.31)') + star(120, 170, .5, 'rgba(207,224,255,.22)') + dot(200, 180, 2, 'rgba(255,255,255,.26)'))),
  aurora: uri(tile(260, 200, wave(60, 50, 1.6, 'rgba(124,240,197,.22)') + wave(170, 140, 1.4, 'rgba(192,139,255,.22)') + star(200, 40, .5, 'rgba(255,255,255,.26)') + dot(40, 160, 2, 'rgba(124,240,197,.31)'))),
  grafite: uri(tile(200, 200, dot(40, 40, 2, 'rgba(255,255,255,.11)') + dot(140, 120, 2, 'rgba(255,255,255,.11)') + plane(150, 40, 1, 'rgba(255,255,255,.13)'))),
  floresta: uri(tile(240, 220, tree(50, 60, 1.6, 'rgba(143,214,148,.18)') + tree(180, 160, 1.2, 'rgba(143,214,148,.15)') + leaf(170, 50, .9, 'rgba(230,194,106,.18)', 30) + dot(60, 180, 2, 'rgba(143,214,148,.26)'))),
  cereja: uri(tile(240, 220, cherry(50, 50, 1.3, 'rgba(255,122,150,.26)', 'rgba(143,209,163,.26)') + heart(170, 140, .8, 'rgba(255,122,150,.20)', 12) + dot(190, 50, 2.4, 'rgba(255,208,138,.26)'))),
  ambar: uri(tile(240, 220, drop(50, 50, 1.4, 'rgba(255,181,71,.22)') + sun(180, 150, 1.1, 'rgba(255,181,71,.18)') + dot(180, 50, 2.4, 'rgba(255,138,106,.22)'))),
  galaxia: uri(tile(260, 240, planet(60, 60, 1.2, 'rgba(199,155,255,.22)', 'rgba(255,211,107,.26)') + star(190, 70, .8, 'rgba(255,214,245,.31)') + star(80, 190, .5, 'rgba(255,255,255,.26)') + dot(210, 190, 2, 'rgba(127,224,224,.31)'))),
  neon: uri(tile(220, 220, bolt(50, 50, 1.6, 'rgba(0,229,255,.20)') + bolt(170, 160, 1.1, 'rgba(255,79,216,.20)') + dot(170, 50, 2.4, 'rgba(182,255,92,.26)'))),
  chocolate: uri(tile(220, 220, bean(40, 40, 1.1, 'rgba(224,173,136,.13)', -20) + heart(150, 140, .8, 'rgba(224,48,79,.15)', 10) + dot(170, 40, 2, 'rgba(240,194,122,.22)'))),
  petroleo: uri(tile(260, 220, fish(60, 60, 1.4, 'rgba(95,216,198,.20)') + wave(180, 160, 1.3, 'rgba(95,216,198,.18)') + drop(200, 50, .8, 'rgba(166,200,255,.20)') + dot(60, 170, 2, 'rgba(255,179,122,.22)'))),
  vulcao: uri(tile(240, 220, flame(50, 60, 1.5, 'rgba(255,138,85,.20)') + flame(180, 160, 1, 'rgba(255,211,107,.18)') + dot(180, 50, 2.4, 'rgba(255,138,85,.26)'))),
  uva: uri(tile(240, 220, grape(50, 50, 1.4, 'rgba(229,138,222,.22)') + leaf(180, 150, 1, 'rgba(159,224,176,.18)', -30) + dot(180, 50, 2.4, 'rgba(143,209,255,.26)'))),
  pessego: uri(tile(240, 220, heart(40, 40, 1, 'rgba(194,85,42,.15)', -10) + leaf(170, 150, 1, 'rgba(111,191,90,.26)', 20) + dot(180, 50, 3, 'rgba(240,138,93,.31)'))),
  limao: uri(tile(240, 220, lemon(50, 50, 1.4, 'rgba(168,196,58,.35)', 'rgba(255,246,168,.40)') + leaf(180, 150, 1, 'rgba(92,122,12,.22)', -20) + dot(180, 40, 3, 'rgba(230,160,74,.31)'))),
  ceu: uri(tile(260, 200, cloud(20, 30, 1.2, 'rgba(255,255,255,.40)') + cloud(150, 120, .9, 'rgba(255,255,255,.40)') + sun(210, 40, .9, 'rgba(255,211,107,.40)'))),
  areia: uri(tile(240, 220, starfish(50, 50, 1.2, 'rgba(201,154,95,.35)') + wave(170, 150, 1.3, 'rgba(95,168,200,.35)') + sun(190, 40, .8, 'rgba(255,211,107,.40)'))),
  algodao: uri(tile(240, 220, cloud(30, 40, 1, 'rgba(255,179,217,.40)') + candy(170, 150, 1.2, 'rgba(201,167,255,.40)') + star(190, 50, .6, 'rgba(255,143,181,.40)') + dot(60, 180, 3, 'rgba(127,200,230,.40)'))),
  coral: uri(tile(240, 220, starfish(50, 50, 1.2, 'rgba(194,60,50,.22)') + fish(170, 150, 1.2, 'rgba(79,168,184,.31)') + dot(190, 50, 3, 'rgba(230,176,74,.40)'))),
  papel: uri(tile(240, 220, plane(60, 60, 1.6, 'rgba(43,43,43,.20)') + plane(180, 160, 1, 'rgba(43,43,43,.15)') + dot(190, 50, 2, 'rgba(43,43,43,.18)'))),
  matcha: uri(tile(240, 220, leaf(50, 50, 1.3, 'rgba(74,122,42,.22)', -20) + cup(170, 150, 1.4, 'rgba(74,122,42,.20)') + dot(190, 50, 3, 'rgba(143,191,106,.35)'))),
  // temas das roupinhas
  show: uri(tile(240, 220, star(50, 50, .8, 'rgba(255,106,213,.22)') + sparkle(170, 150, .9, 'rgba(127,224,255,.2)') + dot(180, 50, 2.4, 'rgba(255,211,107,.26)') + dot(60, 170, 1.8, 'rgba(255,106,213,.26)'))),
  praia: uri(tile(240, 220, sun(50, 50, 1, 'rgba(240,161,74,.35)') + wave(170, 150, 1.3, 'rgba(10,127,144,.28)') + starfish(190, 50, .8, 'rgba(230,106,106,.3)'))),
  festa: uri(tile(240, 220, star(50, 50, .7, 'rgba(255,207,63,.26)') + heart(170, 150, .7, 'rgba(255,106,154,.22)', 15) + dot(180, 50, 3, 'rgba(95,216,255,.3)') + dot(70, 170, 2.4, 'rgba(143,224,176,.3)') + dot(120, 110, 2, 'rgba(255,207,63,.3)'))),
  escritorio: uri(tile(240, 220, plane(60, 60, 1.4, 'rgba(42,79,154,.14)') + cup(170, 150, 1.2, 'rgba(42,79,154,.13)') + dot(190, 50, 2, 'rgba(217,130,43,.25)'))),
  realeza: uri(tile(240, 220, star(50, 50, .8, 'rgba(245,197,66,.24)') + sparkle(170, 150, .8, 'rgba(255,143,171,.2)') + dot(180, 50, 2.4, 'rgba(245,197,66,.3)'))),
  espaco: uri(tile(260, 240, planet(60, 60, 1.1, 'rgba(255,138,61,.22)', 'rgba(127,184,255,.26)') + star(190, 70, .7, 'rgba(255,255,255,.3)') + star(80, 190, .45, 'rgba(255,211,107,.3)') + dot(210, 190, 2, 'rgba(199,155,255,.3)'))),
  primavera: uri(tile(240, 220, flower(50, 50, 1, 'rgba(201,162,39,.35)', 'rgba(224,112,143,.35)') + leaf(170, 150, 1, 'rgba(95,159,98,.28)', -20) + dot(190, 50, 3, 'rgba(224,112,143,.3)'))),
  cozinha: uri(tile(240, 220, cup(50, 50, 1.2, 'rgba(184,50,42,.16)') + strawberry(170, 150, 1.1, 15).replace(/#f07a8a/g, 'rgba(240,122,138,.3)').replace(/#6fbf73/g, 'rgba(111,191,115,.3)').replace(/#ffe3a3/g, 'rgba(255,255,255,.5)') + dot(190, 50, 3, 'rgba(230,160,74,.3)'))),
  magia: uri(tile(260, 240, hat(50, 50, 1.2, 'rgba(157,139,255,.2)', 'rgba(255,211,107,.26)') + moon(190, 60, .9, 'rgba(255,211,107,.22)', '#0d0a24') + star(80, 190, .6, 'rgba(127,224,224,.28)') + sparkle(190, 180, .7, 'rgba(255,159,208,.22)'))),
  atelie: uri(tile(240, 220, dot(50, 50, 9, 'rgba(181,64,31,.12)') + dot(70, 64, 6, 'rgba(63,127,191,.14)') + dot(40, 70, 5, 'rgba(224,176,63,.18)') + leaf(170, 150, 1, 'rgba(95,159,98,.22)', 30) + dot(190, 50, 3, 'rgba(181,64,31,.22)'))),
  // fantasias do Gibi
  pirata: uri(tile(260, 220, wave(60, 60, 1.5, 'rgba(111,208,216,.2)') + star(190, 50, .7, 'rgba(240,184,74,.28)') + fish(180, 160, 1.1, 'rgba(240,184,74,.18)') + dot(60, 170, 2, 'rgba(251,246,234,.24)'))),
  faroeste: uri(tile(240, 220, sun(50, 50, 1.2, 'rgba(201,154,46,.36)') + starfish(180, 150, 1, 'rgba(154,74,26,.18)') + dot(190, 50, 3, 'rgba(63,127,138,.26)'))),
  misterio: uri(tile(240, 220, moon(50, 50, 1, 'rgba(217,178,106,.2)', '#0c100f') + cup(180, 150, 1.2, 'rgba(143,199,176,.16)') + dot(180, 50, 2, 'rgba(217,178,106,.28)'))),
  sereia: uri(tile(260, 220, fish(60, 60, 1.3, 'rgba(255,158,196,.2)') + wave(180, 160, 1.4, 'rgba(111,227,214,.2)') + starfish(200, 50, .8, 'rgba(255,217,138,.22)') + dot(60, 170, 2.4, 'rgba(111,227,214,.28)'))),
  fada: uri(tile(240, 220, flower(50, 50, .9, 'rgba(214,95,151,.24)', 'rgba(185,138,31,.36)') + sparkle(180, 60, .7, 'rgba(122,111,208,.26)') + leaf(170, 160, 1, 'rgba(79,122,46,.24)', -20))),
  ninja: uri(tile(240, 220, star(50, 50, .9, 'rgba(159,176,208,.18)') + star(180, 160, .6, 'rgba(255,107,102,.22)') + dot(180, 50, 2, 'rgba(255,107,102,.26)'))),
  viking: uri(tile(260, 220, wave(60, 60, 1.5, 'rgba(140,196,238,.2)') + bolt(190, 150, 1.1, 'rgba(224,180,90,.2)') + dot(190, 50, 2, 'rgba(243,248,252,.26)'))),
  colmeia: uri(tile(240, 220, flower(50, 50, .9, 'rgba(217,112,47,.24)', 'rgba(138,90,0,.3)') + drop(180, 150, 1.2, 'rgba(230,170,20,.36)') + dot(190, 50, 3, 'rgba(95,143,79,.3)'))),
  gatinho: uri(tile(240, 220, cat(50, 50, 1.2, 'rgba(117,80,181,.16)') + heart(170, 140, .8, 'rgba(224,112,154,.24)', 12) + fish(190, 50, .8, 'rgba(90,159,154,.28)'))),
  jurassico: uri(tile(240, 220, leaf(50, 50, 1.4, 'rgba(155,224,112,.18)', -30) + tree(180, 150, 1.3, 'rgba(155,224,112,.16)') + dot(180, 50, 2.4, 'rgba(255,179,71,.28)'))),
  lagoa: uri(tile(260, 220, leaf(60, 50, 1.2, 'rgba(47,122,58,.22)', 60) + wave(180, 160, 1.4, 'rgba(47,143,176,.28)') + flower(200, 50, .6, 'rgba(217,138,168,.36)', 'rgba(185,154,42,.4)'))),
  formatura: uri(tile(240, 220, star(50, 50, .8, 'rgba(255,210,122,.24)') + plane(170, 150, 1.4, 'rgba(159,180,255,.26)') + dot(180, 50, 2.4, 'rgba(255,210,122,.28)'))),
  clinica: uri(tile(240, 220, heart(40, 40, 1, 'rgba(224,96,122,.18)', -10) + drop(180, 150, 1, 'rgba(15,111,128,.18)') + dot(190, 50, 3, 'rgba(95,159,106,.28)'))),
  arcade: uri(tile(240, 220, bolt(50, 50, 1.4, 'rgba(92,240,138,.18)') + heart(170, 140, .8, 'rgba(255,95,168,.22)') + dot(180, 50, 3, 'rgba(95,208,255,.28)') + dot(60, 170, 3, 'rgba(255,224,90,.24)'))),
  anjo: uri(tile(260, 200, cloud(20, 30, 1.2, 'rgba(160,178,230,.24)') + cloud(150, 120, .9, 'rgba(160,178,230,.2)') + sparkle(210, 40, .7, 'rgba(185,138,31,.34)'))),
  unicornio: uri(tile(240, 220, star(50, 50, .8, 'rgba(201,138,42,.3)') + heart(170, 140, .9, 'rgba(168,58,144,.16)', 12) + cloud(150, 30, .7, 'rgba(106,120,216,.18)') + dot(60, 170, 3, 'rgba(63,159,152,.3)'))),
  heroina: uri(tile(240, 220, bolt(50, 50, 1.4, 'rgba(255,207,63,.2)') + star(180, 150, .8, 'rgba(255,112,120,.22)') + dot(180, 50, 2.4, 'rgba(127,184,255,.28)'))),
  brasil: uri(tile(240, 220, leaf(50, 50, 1.3, 'rgba(15,122,61,.2)', -20) + sun(180, 150, 1, 'rgba(199,154,0,.32)') + star(190, 50, .6, 'rgba(42,95,192,.26)'))),
  chuva: uri(tile(260, 220, cloud(30, 40, 1.1, 'rgba(127,196,255,.16)') + drop(60, 100, .7, 'rgba(127,196,255,.26)') + drop(190, 160, .9, 'rgba(127,196,255,.22)') + dot(200, 50, 2.4, 'rgba(255,210,63,.28)'))),
  bambu: uri(tile(240, 220, leaf(50, 50, 1.3, 'rgba(76,111,42,.22)', 40) + leaf(66, 62, 1, 'rgba(76,111,42,.16)', 80) + leaf(180, 150, 1.1, 'rgba(76,111,42,.18)', -40) + dot(190, 50, 3, 'rgba(217,120,138,.28)'))),
  // temas antigos que ainda não tinham
  oceano: uri(tile(260, 220, fish(60, 60, 1.4, 'rgba(79,209,224,.20)') + wave(180, 160, 1.3, 'rgba(79,209,224,.18)') + starfish(200, 50, .8, 'rgba(255,159,181,.18)') + dot(60, 180, 2, 'rgba(255,207,107,.22)'))),
  sakura: uri(tile(240, 220, flower(50, 50, 1, 'rgba(245,179,211,.40)', 'rgba(217,98,158,.40)') + flower(180, 160, .7, 'rgba(245,179,211,.40)', 'rgba(217,98,158,.40)') + dot(190, 50, 3, 'rgba(217,98,158,.31)'))),
  menta: uri(tile(240, 220, leaf(50, 50, 1.2, 'rgba(47,158,131,.22)', -20) + star(170, 150, .7, 'rgba(47,158,131,.26)') + dot(190, 50, 3, 'rgba(255,179,161,.40)'))),
  vinho: uri(tile(240, 220, grape(50, 50, 1.3, 'rgba(224,96,126,.18)') + star(180, 150, .6, 'rgba(226,180,106,.22)') + dot(180, 50, 2, 'rgba(226,180,106,.26)'))),
  oliva: uri(tile(240, 220, leaf(50, 50, 1.2, 'rgba(216,227,165,.15)', 30) + leaf(170, 150, 1, 'rgba(216,227,165,.13)', -30) + dot(180, 50, 2.4, 'rgba(216,227,165,.22)'))),
  bruxinha: uri(tile(260, 240, hat(50, 50, 1.3, 'rgba(201,167,255,.18)', 'rgba(184,242,138,.26)') + moon(190, 60, 1, 'rgba(255,243,176,.22)', '#1b1428') + potion(190, 180, 1, 'rgba(201,167,255,.18)', 'rgba(184,242,138,.26)') + star(80, 190, .6, 'rgba(255,243,176,.26)'))),
  gotico: uri(tile(260, 240, bat(60, 50, 1.4, 'rgba(192,48,74,.26)') + rose(190, 170, 1.1, 'rgba(192,48,74,.26)', 'rgba(120,160,110,.18)') + moon(200, 50, .8, 'rgba(255,231,194,.15)', '#0c0a0d') + bat(80, 180, .8, 'rgba(192,48,74,.18)'))),
  lavanda: uri(tile(220, 200, sparkle(40, 40, .9, 'rgba(155,110,230,.15)') + heart(150, 120, .7, 'rgba(240,140,200,.14)', 12) + dot(170, 40, 3, 'rgba(155,110,230,.12)') + sparkle(60, 160, .5, 'rgba(240,140,200,.15)'))),
  abobora: uri(tile(250, 220, pumpkin(50, 50, 1.4, 'rgba(242,140,56,.12)') + bat(180, 60, 1, 'rgba(201,167,255,.1)') + cat(170, 170, 1.1, 'rgba(201,167,255,.08)') + star(70, 180, .6, 'rgba(255,243,176,.12)'))),
  lua: uri(tile(240, 220, moon(50, 50, 1, 'rgba(255,217,138,.12)', '#0d0f22') + star(170, 60, .7, 'rgba(185,195,255,.16)') + star(60, 170, .45, 'rgba(255,217,138,.14)') + dot(190, 170, 2.2, 'rgba(185,195,255,.2)') + dot(120, 110, 1.4, 'rgba(255,255,255,.14)'))),
  cafe: uri(tile(220, 220, bean(40, 40, 1.1, 'rgba(241,218,191,.05)', -20) + bean(160, 150, .9, 'rgba(241,218,191,.05)', 35) + star(170, 40, .6, 'rgba(241,218,191,.05)'))),
  noite: uri(tile(200, 200, star(30, 30, .9, 'rgba(255,255,255,.07)') + star(150, 120, .5, 'rgba(255,255,255,.06)') + dot(100, 60, 1.4, 'rgba(255,255,255,.12)') + dot(60, 160, 1, 'rgba(255,255,255,.12)'))),
  morango: uri(tile(240, 220, strawberry(40, 40, 1.4, -15).replace(/#f07a8a/g, 'rgba(240,122,138,.14)').replace(/#6fbf73/g, 'rgba(111,191,115,.16)').replace(/#ffe3a3/g, 'rgba(255,255,255,.4)') + heart(170, 140, .8, 'rgba(255,143,171,.12)', 12) + heart(180, 30, .5, 'rgba(255,143,171,.1)'))),
  nuvem: uri(tile(260, 200, cloud(20, 30, 1.2, 'rgba(255,255,255,.7)') + cloud(150, 130, .9, 'rgba(255,255,255,.6)') + star(210, 40, .5, 'rgba(255,214,102,.35)'))),
  jardim: uri(tile(230, 210, flower(40, 40, 1.1, 'rgba(255,182,193,.22)', 'rgba(255,204,102,.3)') + flower(170, 150, .8, 'rgba(255,255,255,.5)', 'rgba(255,204,102,.3)') + dot(150, 40, 3, 'rgba(120,180,130,.15)'))),
  creme: uri(tile(240, 220, bean(50, 50, 1.1, 'rgba(150,100,60,.16)', -25) + cup(175, 150, 1.4, 'rgba(150,100,60,.15)') + heart(172, 40, .7, 'rgba(200,120,100,.16)', 12) + dot(60, 165, 3, 'rgba(192,112,63,.2)'))),
  // místicos
  taro: uri(tile(260, 240, carta(56, 56, 1.1, 'rgba(240,196,101,.26)', -14) + sun(190, 60, .9, 'rgba(240,196,101,.24)') + moon(180, 180, .9, 'rgba(240,168,216,.24)', '#140a18') + star(70, 180, .6, 'rgba(169,139,255,.3)'))),
  cristais: uri(tile(240, 220, cristal(50, 56, 1.3, 'rgba(98,70,212,.2)', -14) + cristal(180, 160, 1, 'rgba(184,74,148,.2)', 18) + star(180, 50, .6, 'rgba(31,135,145,.26)') + star(60, 170, .4, 'rgba(98,70,212,.26)'))),
  eclipse: uri(tile(260, 240, `<circle cx='60' cy='60' r='15' fill='none' stroke='rgba(255,157,82,.3)' stroke-width='3'/><circle cx='60' cy='60' r='22' fill='none' stroke='rgba(255,157,82,.14)' stroke-width='2'/>` + moon(190, 170, .8, 'rgba(255,217,138,.2)', '#08070c') + star(190, 50, .5, 'rgba(255,217,138,.28)') + dot(70, 180, 2, 'rgba(169,156,255,.3)'))),
  oraculo: uri(tile(260, 240, olho(60, 60, 1.2, 'rgba(116,188,255,.28)') + olho(190, 180, .8, 'rgba(242,207,122,.24)') + star(190, 56, .6, 'rgba(255,255,255,.22)') + dot(70, 180, 2.4, 'rgba(95,224,224,.3)'))),
  fenix: uri(tile(260, 240, flame(60, 60, 1.5, 'rgba(255,122,90,.24)') + flame(190, 170, 1, 'rgba(255,181,74,.24)') + star(190, 50, .5, 'rgba(255,224,138,.28)') + dot(70, 180, 2.4, 'rgba(255,181,74,.32)'))),
  dragao: uri(tile(240, 220, `<g fill='none' stroke='rgba(79,214,164,.2)' stroke-width='2'><path d='M30 40a16 16 0 0 0 32 0M62 40a16 16 0 0 0 32 0M46 56a16 16 0 0 0 32 0'/></g>` + flame(180, 150, 1.1, 'rgba(240,198,90,.22)') + star(180, 45, .6, 'rgba(255,138,122,.26)') + dot(60, 170, 2.4, 'rgba(79,214,164,.3)'))),
  bosque: uri(tile(240, 220, cogumelo(50, 56, 1.4, 'rgba(169,58,44,.24)', 'rgba(76,118,56,.2)') + cogumelo(185, 165, .9, 'rgba(138,95,184,.26)', 'rgba(76,118,56,.2)') + leaf(180, 50, .9, 'rgba(76,118,56,.24)', 30) + dot(60, 170, 3, 'rgba(168,116,26,.24)'))),
  zodiaco: uri(tile(280, 240, `<g stroke='rgba(147,164,255,.32)' stroke-width='1.4' fill='none'><path d='M30 60L70 34L104 62L140 44'/><path d='M170 180L200 150L236 172L226 210'/></g>` + star(30, 60, .4, 'rgba(242,210,131,.5)') + star(70, 34, .6, 'rgba(242,210,131,.5)') + star(104, 62, .4, 'rgba(242,210,131,.5)') + star(140, 44, .5, 'rgba(242,210,131,.5)') + star(170, 180, .4, 'rgba(242,210,131,.5)') + star(200, 150, .6, 'rgba(242,210,131,.5)') + star(236, 172, .4, 'rgba(242,210,131,.5)') + star(226, 210, .5, 'rgba(242,210,131,.5)'))),
  kitsune: uri(tile(260, 220, `<g fill='none' stroke='rgba(191,67,24,.24)' stroke-width='5' stroke-linecap='round'><path d='M36 40Q64 48 92 40M42 54H86M48 46V84M80 46V84'/></g>` + leaf(190, 150, 1, 'rgba(191,67,24,.24)', 40) + flower(200, 50, .6, 'rgba(168,69,110,.26)', 'rgba(168,116,26,.34)') + dot(70, 170, 3, 'rgba(47,122,134,.24)'))),
  fantasma: uri(tile(240, 220, fantasminha(54, 56, 1.4, 'rgba(102,96,160,.18)') + fantasminha(185, 160, .9, 'rgba(176,87,140,.18)') + star(180, 48, .6, 'rgba(143,116,36,.26)') + dot(60, 170, 3, 'rgba(58,127,168,.24)'))),
  alquimia: uri(tile(240, 220, potion(52, 56, 1.3, 'rgba(207,224,90,.2)', 'rgba(216,154,255,.3)') + `<g fill='none' stroke='rgba(240,184,74,.28)' stroke-width='2'><circle cx='180' cy='150' r='18'/><path d='M180 132L195.6 159H164.4Z'/></g>` + star(180, 48, .5, 'rgba(111,224,176,.3)') + dot(60, 170, 2.4, 'rgba(207,224,90,.3)'))),
  mariposa: uri(tile(260, 240, mariposa(60, 60, 1.4, 'rgba(189,238,180,.24)') + mariposa(195, 175, .9, 'rgba(217,184,255,.24)') + moon(195, 55, .8, 'rgba(255,227,154,.22)', '#07141b') + star(70, 180, .4, 'rgba(143,216,240,.3)'))),
}
