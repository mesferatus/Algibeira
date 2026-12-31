// Lista de temas: os mesmos do Kairotec
import { TEMAS_ROUPA } from './temasRoupa'
export interface Tema { id: string; name: string; c: string[] }
export const THEMES: Tema[] = [
  { id: 'lua', name: 'Lua 🌙', c: ['#0d0f22', '#3b3f8f', '#ffd98a'] },
  { id: 'contraste', name: 'Alto contraste', c: ['#000000', '#ffffff', '#ffe600'] },
  { id: 'cafe', name: 'Café', c: ['#0b0806', '#3d2a1c', '#f1dabf'] },
  { id: 'vinho', name: 'Vinho', c: ['#0a0708', '#5a1525', '#e2b46a'] },
  { id: 'oliva', name: 'Oliva', c: ['#080a07', '#2d3a1f', '#d8e3a5'] },
  { id: 'noite', name: 'Noite', c: ['#07080d', '#252d5e', '#b8c2ff'] },
  { id: 'creme', name: 'Creme', c: ['#f6efe6', '#fffbff', '#362417'] },
  { id: 'morango', name: 'Morango 🍓', c: ['#fff5f7', '#ff9fb5', '#f06a8a'] },
  { id: 'nuvem', name: 'Nuvem ☁️', c: ['#f2f8ff', '#8fb8ff', '#5b8def'] },
  { id: 'jardim', name: 'Jardim 🌸', c: ['#f4fbf3', '#8fd19e', '#4f9f62'] },
  { id: 'lavanda', name: 'Lavanda 💜', c: ['#f8f4ff', '#c9a7ff', '#9b6ee6'] },
  { id: 'bruxinha', name: 'Bruxinha 🔮', c: ['#120c1c', '#5b3a8f', '#b8f28a'] },
  { id: 'gotico', name: 'Gótico 🦇', c: ['#0a0809', '#5a1424', '#d4374f'] },
  { id: 'abobora', name: 'Abóbora 🎃', c: ['#140e1a', '#6b3f8f', '#ff9b42'] },
  { id: 'menta', name: 'Menta 🌿', c: ['#f1fbf8', '#7fd6bd', '#2f9e83'] },
  { id: 'oceano', name: 'Oceano 🐚', c: ['#06121c', '#1f6f8f', '#4fd1e0'] },
  { id: 'sakura', name: 'Sakura 🌸', c: ['#fdf6fa', '#f5b3d3', '#d9629e'] },
  { id: 'meianoite', name: 'Meia-noite 🌌', c: ['#070a14', '#1e2a6b', '#7aa2ff'] },
  { id: 'aurora', name: 'Aurora 🌠', c: ['#061214', '#19504a', '#7cf0c5'] },
  { id: 'grafite', name: 'Grafite', c: ['#0c0c0e', '#2c2c33', '#e8e8ea'] },
  { id: 'floresta', name: 'Floresta 🌲', c: ['#07100a', '#1f4a2a', '#8fd694'] },
  { id: 'cereja', name: 'Cereja 🍒', c: ['#12060a', '#5c1427', '#ff7a96'] },
  { id: 'ambar', name: 'Âmbar', c: ['#120c04', '#5a3a0e', '#ffb547'] },
  { id: 'galaxia', name: 'Galáxia 🪐', c: ['#0c0618', '#3e1f72', '#c79bff'] },
  { id: 'neon', name: 'Neon ⚡', c: ['#05060d', '#2a0f5a', '#00e5ff'] },
  { id: 'chocolate', name: 'Chocolate 🍫', c: ['#0d0705', '#4a2515', '#e0ad88'] },
  { id: 'petroleo', name: 'Petróleo', c: ['#04100f', '#0f4a48', '#5fd8c6'] },
  { id: 'vulcao', name: 'Vulcão 🌋', c: ['#100605', '#5a1a0c', '#ff8a55'] },
  { id: 'uva', name: 'Uva 🍇', c: ['#0e0712', '#4a1650', '#e58ade'] },
  { id: 'pessego', name: 'Pêssego 🍑', c: ['#fff5ee', '#f08a5d', '#000000'] },
  { id: 'limao', name: 'Limão 🍋', c: ['#fbfbec', '#a8c43a', '#5c7a0c'] },
  { id: 'ceu', name: 'Céu 🩵', c: ['#f0f8ff', '#5fa8f0', '#2369b8'] },
  { id: 'areia', name: 'Areia 🏖️', c: ['#f7f1e6', '#c99a5f', '#8f5a22'] },
  { id: 'algodao', name: 'Algodão-doce 🍭', c: ['#fbf4ff', '#d39af0', '#9a3fbf'] },
  { id: 'coral', name: 'Coral 🪸', c: ['#fff4f2', '#f07a6a', '#c23c32'] },
  { id: 'papel', name: 'Papel 📄', c: ['#f7f7f5', '#4a4a4a', '#2b2b2b'] },
  { id: 'matcha', name: 'Matcha 🍵', c: ['#f3f7ee', '#8fbf6a', '#4a7a2a'] },
  ...TEMAS_ROUPA.map(t => ({ id: t.id, name: t.name, c: [...t.c] })),
]
export const temaExiste = (id: string) => id === 'meu' || THEMES.some(t => t.id === id)
const CLAROS = new Set(['creme', 'morango', 'nuvem', 'jardim', 'lavanda', 'menta', 'sakura', 'pessego', 'limao', 'ceu', 'areia', 'algodao', 'coral', 'papel', 'matcha'])
/** Todos os temas claros, com os das roupas. */
export const LIGHT = [...CLAROS, ...TEMAS_ROUPA.filter(t => !t.dark).map(t => t.id)]
const DE_ROUPA = new Map(TEMAS_ROUPA.map(t => [t.id, t]))
/** já existiam em Escuros; combinam com os místicos */
const BRUXAS = new Set(['bruxinha', 'gotico', 'abobora'])
const comuns = THEMES.filter(t => !DE_ROUPA.has(t.id) && !BRUXAS.has(t.id))
/** Pastas do seletor de temas. */
export const PASTAS = [
  { id: 'escuros', nome: 'Escuros', icone: '🌙', temas: comuns.filter(t => !CLAROS.has(t.id)) },
  { id: 'claros', nome: 'Claros', icone: '☀️', temas: comuns.filter(t => CLAROS.has(t.id)) },
  { id: 'roupas', nome: 'Roupas do Gibi', icone: '👕', temas: THEMES.filter(t => DE_ROUPA.has(t.id) && !DE_ROUPA.get(t.id)!.fantasia && !DE_ROUPA.get(t.id)!.mistico) },
  { id: 'fantasias', nome: 'Fantasias do Gibi', icone: '🎭', temas: THEMES.filter(t => DE_ROUPA.get(t.id)?.fantasia) },
  { id: 'misticos', nome: 'Místicos', icone: '🔮', temas: THEMES.filter(t => DE_ROUPA.get(t.id)?.mistico || BRUXAS.has(t.id)) },
]
