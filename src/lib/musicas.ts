/*
 * A música da dancinha do Gibi: uma para cada tema, composta aqui mesmo (nenhum arquivo de áudio).
 * Este arquivo só calcula as notas; quem toca é lib/sound.ts.
 *
 * Tema novo? Acrescente uma linha em MUSICAS (o teste musicas.test.ts avisa se faltar).
 * Melodia: 4 compassos separados por espaço, todos com a mesma quantidade de passos.
 *   0–9 = grau da escala (0 é a nota principal) · a, b, c = 1, 2, 3 graus abaixo dela · "-" segura a nota · "." silêncio
 * Acordes: um grau por compasso.
 */
const ESCALAS = {
  maior: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10], harmonica: [0, 2, 3, 5, 7, 8, 11], dorico: [0, 2, 3, 5, 7, 9, 10],
  mixo: [0, 2, 4, 5, 7, 9, 10], lidio: [0, 2, 4, 6, 7, 9, 11], oriental: [0, 1, 4, 5, 7, 8, 10],
  penta: [0, 2, 4, 7, 9], pentaMenor: [0, 3, 5, 7, 10], japonesa: [0, 1, 5, 7, 8], blues: [0, 3, 5, 6, 7, 10],
}
type Escala = keyof typeof ESCALAS

/** Batidas de um compasso ("x" toca, "." não): bumbo, caixa, chimbal, tambor, baixo e acompanhamento. */
interface Estilo { onda: OscillatorType; vol: number; /** duração da nota em relação ao passo */ solta: number; bumbo?: string; caixa?: string; chimbal?: string; tambor?: string; baixo: string; acorde?: string; /** acorde tocado nota por nota */ arpejo?: boolean }
const ESTILOS = {
  pop: { onda: 'triangle', vol: .06, solta: .9, bumbo: 'x.x.', caixa: '.x.x', chimbal: 'xxxxxxxx', baixo: 'x.xx', acorde: '.x.x' },
  valsa: { onda: 'triangle', vol: .06, solta: 1.1, bumbo: 'x..', chimbal: '.xx', baixo: 'x..', acorde: '.xx' },
  ninar: { onda: 'sine', vol: .055, solta: 1.7, baixo: 'x.', acorde: 'xxxx', arpejo: true },
  samba: { onda: 'triangle', vol: .06, solta: .75, bumbo: 'x..xx..x', caixa: 'x.xx.x.x', chimbal: 'xxxxxxxx', baixo: 'x..xx..x', acorde: '.x.xx.x.' },
  bossa: { onda: 'sine', vol: .06, solta: 1.1, bumbo: 'x..xx..x', chimbal: 'x.xx.xx.', baixo: 'x..xx...', acorde: 'x..x..x.' },
  rock: { onda: 'sawtooth', vol: .03, solta: .85, bumbo: 'x.xx..x.', caixa: '..x...x.', chimbal: 'x.x.x.x.', baixo: 'xxxxxxxx', acorde: 'x...x...' },
  eletro: { onda: 'sawtooth', vol: .028, solta: .6, bumbo: 'xxxx', caixa: '.x.x', chimbal: '.x.x.x.x', baixo: '.x.x.x.x', acorde: '.x.x.x.x' },
  chip: { onda: 'square', vol: .024, solta: .7, bumbo: 'x.x.', caixa: '.x.x', baixo: 'x.x.x.x.', acorde: 'xxxxxxxx', arpejo: true },
  jazz: { onda: 'triangle', vol: .058, solta: .95, bumbo: 'x.....', chimbal: 'x.xx.x', baixo: 'x.x', acorde: '..x..x' },
  marcha: { onda: 'triangle', vol: .062, solta: .7, bumbo: 'x.x.', caixa: 'x.xxx.x.', baixo: 'x.x.', acorde: '.x.x' },
  faroeste: { onda: 'triangle', vol: .06, solta: .7, bumbo: 'x..x..', chimbal: 'x.xx.x', baixo: 'x..x..', acorde: '..x..x' },
  tribal: { onda: 'triangle', vol: .06, solta: .8, tambor: 'x..x.xx.', chimbal: '..x...x.', baixo: 'x...x...', acorde: 'x...' },
  reggae: { onda: 'triangle', vol: .058, solta: .8, bumbo: '..x.', caixa: '..x.', chimbal: 'x.x.x.x.', baixo: 'x.xx..x.', acorde: '.x.x' },
  sinos: { onda: 'sine', vol: .05, solta: 2, chimbal: 'x...', baixo: 'x...', acorde: 'xxxxxx', arpejo: true },
  suspense: { onda: 'triangle', vol: .055, solta: .55, bumbo: 'x...', chimbal: 'x.x.x.x.', baixo: 'x.x.x.x.', acorde: '...x' },
} satisfies Record<string, Estilo>

type Musica = [nome: string, estilo: keyof typeof ESTILOS, /** nota principal (número MIDI) */ tom: number, escala: Escala, melodia: string, acordes: string]
export const MUSICAS: Record<string, Musica> = {
  meu: ['Passinho do Gibi', 'pop', 72, 'maior', '0242 1353 0247 6420', '0140'],
  // clássicos
  lua: ['Luar do Gibi', 'bossa', 69, 'maior', '4-2-1-2. 5-4-2--. 3-2-1-3. 2-1-0---', '0514'],
  contraste: ['Preto no branco', 'eletro', 69, 'pentaMenor', '0.0.3.0. 5.5.3.2. 0.0.3.5. 7.5.3.0.', '0020'],
  cafe: ['Cafezinho passado', 'bossa', 65, 'maior', '2..4..6- 5..4..2- 1..3..5- 4..2..0-', '0514'],
  vinho: ['Tango da adega', 'suspense', 69, 'harmonica', '4--.4543 2--.2321 3.2.1.a. 0--.4.0.', '0340'],
  oliva: ['Colheita', 'faroeste', 67, 'dorico', '0.2324 4.3210 a.0121 2.10.0', '0360'],
  noite: ['Canção do travesseiro', 'ninar', 67, 'maior', '4-2- 3-1- 2-0- 1-0-', '0340'],
  creme: ['Chantilly', 'valsa', 67, 'maior', '2.4.5. 4.2.0. 1.3.4. 2.1.0.', '0540'],
  papel: ['Aviãozinho', 'jazz', 72, 'maior', '0.12.4 5.42.1 3.21.a 0..0..', '0514'],
  grafite: ['Lapiseira', 'eletro', 64, 'dorico', '0..2..4. 3..2..1. 0..2..6. 4..2..0.', '0360'],
  areia: ['Castelo de areia', 'reggae', 67, 'maior', '0.2.4.4. 5.4.2... 3.2.1.1. 2.1.0...', '0340'],
  // claros
  morango: ['Moranguinho', 'pop', 74, 'maior', '4.42.024 5.53.135 4.42.024 3.1.0...', '0304'],
  nuvem: ['Colchão de nuvem', 'ninar', 72, 'lidio', '0-4- 6-4- 5-3- 4-0-', '0150'],
  jardim: ['Valsa das pétalas', 'valsa', 72, 'maior', '0.2.4. 7--6-5 4.3.2. 1.a.0.', '0340'],
  lavanda: ['Coelhinha saltitante', 'jazz', 70, 'maior', '4.24.2 5.35.3 4.24.7 6.42.0', '0305'],
  menta: ['Brisa fresca', 'bossa', 70, 'lidio', '0.2.4..3 2.4.6--. 5.4.2..1 0.a.0--.', '0150'],
  sakura: ['Chuva de pétalas', 'sinos', 69, 'japonesa', '5-4-3- 2-3-4- 3-2-1- 2-1-0-', '0320'],
  pessego: ['Suco de pêssego', 'reggae', 70, 'maior', '2.2.4.2. 1.1.3.1. 0.0.2.4. 3.1.0...', '0404'],
  limao: ['Azedinho', 'samba', 72, 'mixo', '0.24.2.4 6.54.2.. 5.42.1.2 4.21.0..', '0636'],
  ceu: ['Pipa no céu', 'pop', 67, 'penta', '0.2.3.5. 7.5.3.2. 3.5.7.8. 7.5.5...', '0023'],
  algodao: ['Parque de diversões', 'valsa', 76, 'maior', '0a0123 4345.. 5432.1 2.a.0.', '0340'],
  coral: ['Baile do recife', 'reggae', 65, 'mixo', '4..4.543 2..2.321 0..2.4.6 5.4.0...', '0630'],
  matcha: ['Hora do chá', 'sinos', 67, 'penta', '3-2-0- 2-3-5- 6-5-3- 2-3-0-', '0230'],
  // escuros
  bruxinha: ['Caldeirão borbulhante', 'suspense', 72, 'harmonica', '0.2.4.2. 5.4.2.1. 0.2.4.6. 7.6.7...', '0340'],
  gotico: ['Órgão da catedral', 'valsa', 62, 'harmonica', '4--345 7--6-- 5--432 1-a0--', '0350'],
  abobora: ['Dança das abóboras', 'jazz', 67, 'menor', '0.04.4 3.32.2 1.13.1 0.a0..', '0364'],
  oceano: ['Conchinha', 'ninar', 65, 'penta', '0235 3568 7532 3-0-', '0230'],
  meianoite: ['Doze badaladas', 'sinos', 65, 'menor', '7---4- 5---2- 3---1- 4---0-', '0534'],
  aurora: ['Luzes do norte', 'sinos', 70, 'lidio', '0-2-4- 3-4-6- 7-6-4- 3-1-0-', '0104'],
  floresta: ['Trilha na mata', 'tribal', 67, 'dorico', '0.0234.. 4.4320.. 0.0246.. 5.4210..', '0030'],
  cereja: ['Cerejinha rock', 'rock', 69, 'mixo', '0.0.2.4. 5.5.4.2. 3.3.5.3. 4.2.0...', '0340'],
  ambar: ['Mel do tempo', 'bossa', 62, 'dorico', '4-..3-2. 0-..2-4. 6-..5-4. 3-1-0---', '0360'],
  galaxia: ['Anéis de Saturno', 'eletro', 65, 'lidio', '0.4.2.4. 1.5.3.5. 2.6.4.6. 7.4.0...', '0150'],
  neon: ['Néon na avenida', 'eletro', 69, 'menor', '0.0.7.6. 4.4.6.4. 5.5.4.2. 3.1.0.0.', '0526'],
  chocolate: ['Brigadeiro de colher', 'jazz', 62, 'blues', '0.12.3 4.32.1 0.14.5 4.21.0', '0020'],
  petroleo: ['Engrenagens', 'chip', 62, 'dorico', '0...3... 2...4... 3...6... 4.2.0...', '0360'],
  vulcao: ['Lava quente', 'tribal', 62, 'oriental', '0.1.2.1. 3.2.1.0. 4.5.4.2. 1.1.0...', '0010'],
  uva: ['Pisando nas uvas', 'faroeste', 70, 'maior', '0.0121 2.2343 4.4545 4.210.', '0140'],
  // roupas
  show: ['Bis!', 'rock', 64, 'pentaMenor', '0.35.3.0 0.35.6.5 5.35.7.5 3.2.0...', '0023'],
  praia: ['Onda boa', 'reggae', 72, 'maior', '4.2.4.5. 4...2... 3.1.3.4. 2...0...', '0404'],
  festa: ['Assopra a velinha', 'samba', 74, 'maior', '0.0.2.4. 7.6.5.4. 5.5.3.1. 2.4.0...', '0514'],
  escritorio: ['Hora do ponto', 'jazz', 65, 'maior', '0.2.4. 6.5.4. 3.5.4. 2.1.0.', '0514'],
  realeza: ['Baile no palácio', 'valsa', 69, 'lidio', '4.4.4. 7.6.4. 3.3.3. 6.4.0.', '0140'],
  espaco: ['Contagem regressiva', 'chip', 65, 'maior', '7.6.5.4. 3.2.1.0. 2.4.6.8. 9.8.7...', '0340'],
  primavera: ['Bem-me-quer', 'valsa', 74, 'penta', '0.2.3. 5--3.2 0.2.5. 3.2.0.', '0320'],
  cozinha: ['Panela no fogo', 'samba', 69, 'maior', '0.2.0.4. 2.4.2.5. 4.5.4.3. 2.1.0...', '0514'],
  magia: ['Abracadabra', 'sinos', 72, 'harmonica', '0-24-7 6-42-1 3-13-5 4-61-0', '0430'],
  atelie: ['Pinceladas', 'valsa', 65, 'dorico', '4-3210 2-101a 0-2456 4-210-', '0360'],
  // fantasias
  pirata: ['Navio à vista', 'faroeste', 62, 'menor', '0.0012 3.3212 0.0034 5.421.', '0060'],
  faroeste: ['Duelo ao meio-dia', 'faroeste', 69, 'pentaMenor', '5.3.23 0..... 5.3.57 5.....', '0033'],
  misterio: ['Pegadas no corredor', 'suspense', 60, 'blues', '0...1... 2.3.2... 0...4... 3.1.0...', '0020'],
  sereia: ['Canto da maré', 'ninar', 69, 'lidio', '0246 7-54 3-24 1-0-', '0140'],
  fada: ['Pó de pirlimpimpim', 'sinos', 76, 'penta', '0235-- 5320-- 2357-- 8-7-5-', '0230'],
  ninja: ['Passo silencioso', 'suspense', 67, 'japonesa', '0..0.1.. 2..2.4.. 5..4.2.. 1..1.0..', '0010'],
  viking: ['Remos ao mar', 'tribal', 57, 'menor', '0.0.4... 4.3.2... 3.3.6... 4.2.0...', '0360'],
  colmeia: ['Zum-zum-zum', 'samba', 72, 'maior', '01210121 23432343 45654565 43212010', '0144'],
  gatinho: ['Miado no telhado', 'jazz', 69, 'dorico', '4..3.2 0..... 2.3.4. 6.4.0.', '0360'],
  jurassico: ['Pisada de dino', 'tribal', 55, 'pentaMenor', '0...0... 2.3.2... 0...4... 3.2.0...', '0000'],
  lagoa: ['Coaxo na lagoa', 'reggae', 65, 'penta', '0.0...3. 2.2...5. 3.3...6. 5.3.0...', '0230'],
  formatura: ['Capelo pro alto', 'marcha', 67, 'maior', '0..02.4. 5..54.2. 3..34.5. 7.6.7...', '0340'],
  clinica: ['Coração em dia', 'chip', 72, 'maior', '0..4.... 0..5.... 0..6.... 7..4..0.', '0304'],
  arcade: ['Fase bônus', 'chip', 72, 'menor', '0.2.4.7. 5.3.1.3. 6.4.2.4. 7.7.7...', '0526'],
  anjo: ['Harpa de algodão', 'ninar', 74, 'maior', '0247 5420 3146 4-0-', '0540'],
  unicornio: ['Galope no arco-íris', 'faroeste', 74, 'lidio', '0.0246 7.6.4. 3.3.46 8.7...', '0140'],
  heroina: ['Capa ao vento', 'marcha', 62, 'mixo', '0...4.4. 6.5.4... 3...5.5. 7...7...', '0360'],
  brasil: ['Gol de placa', 'samba', 67, 'maior', '4.45.4.2 0.24.5.. 6.65.4.2 3.21.0..', '0514'],
  chuva: ['Pulando poças', 'jazz', 72, 'penta', '0..2.3 5..3.2 3..5.7 5.32.0', '0230'],
  bambu: ['Soneca do panda', 'sinos', 62, 'penta', '0---2- 3---5- 3-2-3- 2---0-', '0230'],
  // místicos
  taro: ['A carta da vez', 'valsa', 67, 'harmonica', '4.5.4. 2.1.0. 3.4.6. 7.4.0.', '0340'],
  cristais: ['Canto das ametistas', 'sinos', 74, 'lidio', '0-4-7- 6-4-2- 1-5-8- 7-4-0-', '0140'],
  eclipse: ['Sombra no sol', 'suspense', 58, 'oriental', '0...1... 4...3... 5.4.1... 1...0...', '0010'],
  oraculo: ['Olho que tudo vê', 'ninar', 64, 'japonesa', '0-1- 3-4- 5-3- 1-0-', '0010'],
  fenix: ['Das cinzas ao céu', 'marcha', 64, 'harmonica', '0.0.2.4. 4.5.6.7. 5.4.6.8. 9.8.7...', '0347'],
  dragao: ['Voo do dragão', 'tribal', 60, 'japonesa', '0.0.4... 5.4.2... 5.7.5... 4.1.0...', '0000'],
  bosque: ['Roda dos cogumelos', 'faroeste', 72, 'dorico', '0.2421 0.2453 4.6542 3.210.', '0360'],
  zodiaco: ['Mapa das estrelas', 'sinos', 67, 'dorico', '0-3-5- 6-5-3- 2-4-7- 5-2-0-', '0360'],
  kitsune: ['Festa das raposas', 'marcha', 69, 'japonesa', '0.1.3.4. 5.4.3... 4.5.7.5. 3.1.0...', '0030'],
  fantasma: ['Buu na varanda', 'jazz', 74, 'harmonica', '0..4.. 0..6.5 4.3.2. 1.6.0.', '0304'],
  alquimia: ['Chumbo em ouro', 'chip', 60, 'harmonica', '0.4.3.2. 1.4.3.1. 2.5.4.2. 6.7.0...', '0310'],
  mariposa: ['Asas ao luar', 'ninar', 71, 'dorico', '4567 6-42 3546 2-0-', '0360'],
}
/** A música deste tema (tema sem música própria toca a original). */
const musicaDe = (tema?: string) => (tema && Object.keys(MUSICAS).includes(tema) ? MUSICAS[tema] : MUSICAS.meu)
export const nomeDaMusica = (tema?: string) => musicaDe(tema)[0]

/** Uma nota pronta para tocar. Sem `hz` é batida de ruído (caixa e chimbal). */
export interface Nota { t: number; dur: number; vol: number; hz?: number; ate?: number; onda?: OscillatorType }
/** Quanto dura a parte tocada: acompanha a coreografia do Gibi (~5,4 s), com folga para a última nota soar. */
export const DURACAO = 4.9
const GRAVES: Record<string, number> = { a: -1, b: -2, c: -3 }
const grau = (c: string) => GRAVES[c] ?? Number(c)
const hz = (tom: number, escala: Escala, g: number) => {
  const e = ESCALAS[escala], n = e.length, i = ((g % n) + n) % n
  return 440 * 2 ** ((tom + e[i] + 12 * Math.floor(g / n) - 69) / 12)
}

export function partitura(tema?: string): Nota[] {
  const [, est, tom, escala, melodia, acordes] = musicaDe(tema), e: Estilo = ESTILOS[est]
  const notas: Nota[] = [], compassos = melodia.split(' '), comp = DURACAO / compassos.length
  const passos = compassos.join(''), passo = DURACAO / passos.length
  for (let i = 0; i < passos.length; i++) {
    if (passos[i] === '.' || passos[i] === '-') continue
    let n = 1; while (passos[i + n] === '-') n++
    notas.push({ t: i * passo, dur: Math.max(.1, n * passo * e.solta), vol: e.vol, hz: hz(tom, escala, grau(passos[i])), onda: e.onda })
  }
  const sete = ESCALAS[escala].length === 7
  compassos.forEach((_, c) => {
    const g = grau(acordes[c]), t0 = c * comp
    const bate = (p: string | undefined, f: (t: number, k: number, s: number) => void) => { if (p) [...p].forEach((x, k) => { if (x === 'x') f(t0 + k * comp / p.length, k, comp / p.length) }) }
    const base = hz(tom, escala, g)
    // nas escalas de 5 e 6 notas o acorde é nota + quinta, que combina com qualquer melodia
    const acorde = sete ? [base, hz(tom, escala, g + 2), hz(tom, escala, g + 4)] : [base, base * 1.5, base * 2]
    let grave = base; while (grave > 131) grave /= 2
    bate(e.baixo, (t, _k, s) => notas.push({ t, dur: Math.min(.4, s * .9), vol: .06, hz: grave, onda: 'triangle' }))
    if (e.arpejo) bate(e.acorde, (t, k, s) => notas.push({ t, dur: s * 1.2, vol: e.onda === 'square' ? .01 : .02, hz: acorde[k % 3] / 2, onda: e.onda }))
    else bate(e.acorde, t => acorde.forEach(f => notas.push({ t, dur: .14, vol: .013, hz: f / 2, onda: 'triangle' })))
    bate(e.bumbo, t => notas.push({ t, dur: .12, vol: .08, hz: 120, ate: 55, onda: 'sine' }))
    bate(e.tambor, (t, k) => notas.push({ t, dur: .2, vol: .08, hz: k ? 165 : 110, ate: k ? 95 : 60, onda: 'sine' }))
    bate(e.caixa, t => notas.push({ t, dur: .07, vol: .03 }))
    bate(e.chimbal, t => notas.push({ t, dur: .03, vol: .014 }))
  })
  return notas
}
