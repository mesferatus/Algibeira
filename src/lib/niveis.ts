/** Níveis do Gibi: ele evolui com o uso, e cada nível dá um acessório (desenhado em components/GibiNiveis.tsx). */
export const GIBI_LEVELS = [
  { id: '', xp: 0, name: 'Gibi bebê', item: 'nada', icone: '🐣' },
  { id: 'lacinho', xp: 15, name: 'Gibi poupadinho', item: 'lacinho', icone: '🎀' },
  { id: 'cachecol', xp: 45, name: 'Gibi ajudante', item: 'cachecol', icone: '🧣' },
  { id: 'oculos', xp: 100, name: 'Gibi sabichão', item: 'óculos', icone: '👓' },
  { id: 'coroa', xp: 200, name: 'Gibi estrela', item: 'coroa de estrelas', icone: '🌟' },
  { id: 'capa', xp: 400, name: 'Gibi cofrinho', item: 'capa de lua', icone: '🌙' },
  { id: 'broche', xp: 650, name: 'Gibi cintilante', item: 'broche de estrela', icone: '⭐' },
  { id: 'bochechas', xp: 950, name: 'Gibi sonhador', item: 'bochechas de estrelinha', icone: '😊' },
  { id: 'asas', xp: 1300, name: 'Gibi alado', item: 'asinhas de luz', icone: '🪽' },
  { id: 'medalha', xp: 1700, name: 'Gibi campeão', item: 'medalha de ouro', icone: '🏅' },
  { id: 'varinha', xp: 2200, name: 'Gibi encantado', item: 'varinha mágica', icone: '🪄' },
  { id: 'diadema', xp: 2800, name: 'Gibi lunar', item: 'diadema de lua', icone: '🌛' },
  { id: 'cometa', xp: 3500, name: 'Gibi cometa', item: 'cometa de estimação', icone: '☄️' },
  { id: 'anel', xp: 4300, name: 'Gibi planetário', item: 'anel de planeta', icone: '🪐' },
  { id: 'planetas', xp: 5200, name: 'Gibi galáctico', item: 'planetinhas em órbita', icone: '🌌' },
  { id: 'aura', xp: 6200, name: 'Gibi infinito', item: 'aura dourada', icone: '♾️' },
  { id: 'gema', xp: 7300, name: 'Gibi vidente', item: 'gema na testa', icone: '💎' },
  { id: 'borboletas', xp: 8500, name: 'Gibi feiticeiro', item: 'borboletas de luz', icone: '🦋' },
  { id: 'luas', xp: 9800, name: 'Gibi místico', item: 'arco das luas', icone: '🌗' },
  { id: 'circulo', xp: 11200, name: 'Gibi eterno', item: 'círculo mágico', icone: '🔯' },
]
export const gibiLevel = (xp = 0) => {
  let i = 0; while (i + 1 < GIBI_LEVELS.length && xp >= GIBI_LEVELS[i + 1].xp) i++
  const next = GIBI_LEVELS[i + 1]
  return { n: i + 1, ...GIBI_LEVELS[i], next, pct: next ? Math.round(((xp - GIBI_LEVELS[i].xp) / (next.xp - GIBI_LEVELS[i].xp)) * 100) : 100 }
}

/** Acessório que dá lugar a outro mais novo no mesmo ponto; volta se o mais novo for desligado. */
export const TROCADO_POR: Record<string, string> = { lacinho: 'coroa', capa: 'asas', broche: 'medalha' }
/** Acessórios ligados: os do nível (entram sozinhos) menos os desligados, mais os que a pessoa pôs antes da hora. */
export const itensLigados = (lv: number, desligados: string[] = [], postos: string[] = []) =>
  new Set(GIBI_LEVELS.slice(1).filter((l, i) => postos.includes(l.id) || i + 1 < lv && !desligados.includes(l.id)).map(l => l.id))
/** Acessórios à mostra: os ligados, menos os trocados por um mais novo. */
export function itensVisiveis(lv: number, desligados: string[] = [], postos: string[] = []) {
  const ligados = itensLigados(lv, desligados, postos)
  return new Set([...ligados].filter(id => !ligados.has(TROCADO_POR[id])))
}

/*
 * Partes do corpo que cada roupinha ocupa: o acessório de nível do mesmo lugar sai enquanto ela
 * está vestida (senão os óculos do nível 4 apareciam por cima do tapa-olho, a coroa por cima do chapéu…).
 */
const CABECA = new Set(['festa', 'coroa', 'natal', 'anonovo', 'halloween', 'junina', 'pascoa', 'chef', 'mago', 'boina', 'astronauta', 'flor',
  'pirata', 'cowboy', 'detetive', 'sereia', 'fada', 'ninja', 'viking', 'abelha', 'dino', 'sapo', 'formatura', 'medica', 'anjo', 'unicornio', 'torcida', 'chuva', 'gatinho', 'panda',
  'cartomante', 'cristais', 'eclipse', 'oraculo', 'fenix', 'dragao', 'cogumelo', 'zodiaco', 'kitsune', 'fantasma', 'alquimista', 'mariposa'])
const ROSTO = new Set(['oculos', 'carnaval', 'pirata', 'ninja', 'gamer', 'heroina', 'panda', 'dino', 'sapo', 'chuva'])
const PESCOCO = new Set(['gravata', 'natal', 'cowboy', 'abelha', 'gatinho', 'medica', 'heroina', 'torcida', 'ninja', 'dino', 'sapo', 'chuva', 'panda', 'fantasma'])
const COSTAS = new Set(['sereia', 'fada', 'abelha', 'anjo', 'heroina', 'eclipse', 'fenix', 'dragao', 'zodiaco', 'kitsune', 'mariposa'])
/** Quais lugares estão livres para os acessórios de nível com esta roupinha. */
export const lugaresLivres = (roupa?: string) => ({ cabeca: !CABECA.has(roupa ?? ''), rosto: !ROSTO.has(roupa ?? ''), pescoco: !PESCOCO.has(roupa ?? ''), costas: !COSTAS.has(roupa ?? '') })
