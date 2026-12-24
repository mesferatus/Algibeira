/** Níveis do Gibi: ele evolui com o uso, e cada nível dá um acessório (desenhado em components/GibiNiveis.tsx). */
export const GIBI_LEVELS = [
  { xp: 0, name: 'Gibi bebê', item: 'nada', icone: '🐣' },
  { xp: 15, name: 'Gibi poupadinho', item: 'lacinho', icone: '🎀' },
  { xp: 45, name: 'Gibi ajudante', item: 'cachecol', icone: '🧣' },
  { xp: 100, name: 'Gibi sabichão', item: 'óculos', icone: '👓' },
  { xp: 200, name: 'Gibi estrela', item: 'coroa de estrelas', icone: '🌟' },
  { xp: 400, name: 'Gibi cofrinho', item: 'capa de lua', icone: '🌙' },
  { xp: 650, name: 'Gibi cintilante', item: 'broche de estrela', icone: '⭐' },
  { xp: 950, name: 'Gibi sonhador', item: 'bochechas de estrelinha', icone: '😊' },
  { xp: 1300, name: 'Gibi alado', item: 'asinhas de luz', icone: '🪽' },
  { xp: 1700, name: 'Gibi campeão', item: 'medalha de ouro', icone: '🏅' },
  { xp: 2200, name: 'Gibi encantado', item: 'varinha mágica', icone: '🪄' },
  { xp: 2800, name: 'Gibi lunar', item: 'diadema de lua', icone: '🌛' },
  { xp: 3500, name: 'Gibi cometa', item: 'cometa de estimação', icone: '☄️' },
  { xp: 4300, name: 'Gibi planetário', item: 'anel de planeta', icone: '🪐' },
  { xp: 5200, name: 'Gibi galáctico', item: 'planetinhas em órbita', icone: '🌌' },
  { xp: 6200, name: 'Gibi infinito', item: 'aura dourada', icone: '♾️' },
]
export const gibiLevel = (xp = 0) => {
  let i = 0; while (i + 1 < GIBI_LEVELS.length && xp >= GIBI_LEVELS[i + 1].xp) i++
  const next = GIBI_LEVELS[i + 1]
  return { n: i + 1, ...GIBI_LEVELS[i], next, pct: next ? Math.round(((xp - GIBI_LEVELS[i].xp) / (next.xp - GIBI_LEVELS[i].xp)) * 100) : 100 }
}

/*
 * Partes do corpo que cada roupinha ocupa: o acessório de nível do mesmo lugar sai enquanto ela
 * está vestida (senão os óculos do nível 4 apareciam por cima do tapa-olho, a coroa por cima do chapéu…).
 */
const CABECA = new Set(['festa', 'coroa', 'natal', 'anonovo', 'halloween', 'junina', 'pascoa', 'chef', 'mago', 'boina', 'astronauta', 'flor',
  'pirata', 'cowboy', 'detetive', 'sereia', 'fada', 'ninja', 'viking', 'abelha', 'dino', 'sapo', 'formatura', 'medica', 'anjo', 'unicornio', 'torcida', 'chuva', 'gatinho', 'panda'])
const ROSTO = new Set(['oculos', 'carnaval', 'pirata', 'ninja', 'gamer', 'heroina', 'panda', 'dino', 'sapo', 'chuva'])
const PESCOCO = new Set(['gravata', 'natal', 'cowboy', 'abelha', 'gatinho', 'medica', 'heroina', 'torcida', 'ninja', 'dino', 'sapo', 'chuva', 'panda'])
const COSTAS = new Set(['sereia', 'fada', 'abelha', 'anjo', 'heroina'])
/** Quais lugares estão livres para os acessórios de nível com esta roupinha. */
export const lugaresLivres = (roupa?: string) => ({ cabeca: !CABECA.has(roupa ?? ''), rosto: !ROSTO.has(roupa ?? ''), pescoco: !PESCOCO.has(roupa ?? ''), costas: !COSTAS.has(roupa ?? '') })
