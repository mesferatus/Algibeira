/**
 * Cada roupinha do Gibi traz um tema completo: fundo, cores e o Gibi já vestido.
 * O tema fica nas pastas "Roupas do Gibi", "Fantasias do Gibi" e "Místicos" do seletor de temas.
 */
export interface TemaRoupa { id: string; roupa: string; name: string; dark: boolean; c: [string, string, string]; /** das fantasias (não vem de conquista) */ fantasia?: boolean; /** pasta Místicos: os enfeites ficam em CENTRO, lib/ornatos.ts */ mistico?: boolean; /** a estrelinha que o Gibi solta neste tema */ glifo?: string }
export const TEMAS_ROUPA: TemaRoupa[] = [
  { id: 'show', roupa: 'fone', name: 'Show 🎧', dark: true, c: ['#0f0a1a', '#5a1f6b', '#ff6ad5'] },
  { id: 'praia', roupa: 'oculos', name: 'Praia 😎', dark: false, c: ['#fff8ec', '#1aa3b5', '#0a7f90'] },
  { id: 'festa', roupa: 'festa', name: 'Festa 🥳', dark: true, c: ['#140a1e', '#6b2a8f', '#ffcf3f'] },
  { id: 'escritorio', roupa: 'gravata', name: 'Escritório 👔', dark: false, c: ['#f3f5f9', '#3f66b8', '#2a4f9a'] },
  { id: 'realeza', roupa: 'coroa', name: 'Realeza 👑', dark: true, c: ['#12071c', '#4a1a6b', '#f5c542'] },
  { id: 'espaco', roupa: 'astronauta', name: 'Espaço 🚀', dark: true, c: ['#04060f', '#1a2a5a', '#ff8a3d'] },
  { id: 'primavera', roupa: 'flor', name: 'Primavera 🌼', dark: false, c: ['#fbfaee', '#c9a227', '#8a6a00'] },
  { id: 'cozinha', roupa: 'chef', name: 'Cozinha 👩‍🍳', dark: false, c: ['#fff7f0', '#d9553f', '#b8322a'] },
  { id: 'magia', roupa: 'mago', name: 'Magia 🧙', dark: true, c: ['#0d0a24', '#2e2580', '#9d8bff'] },
  { id: 'atelie', roupa: 'boina', name: 'Ateliê 🎨', dark: false, c: ['#fbf6f1', '#d9653f', '#b5401f'] },
  // fantasias (pasta própria no seletor; o desenho fica em components/GibiRoupas.tsx)
  { id: 'pirata', roupa: 'pirata', name: 'Pirata 🏴‍☠️', dark: true, c: ['#0a1018', '#1f3f5c', '#f0b84a'], fantasia: true },
  { id: 'faroeste', roupa: 'cowboy', name: 'Faroeste 🤠', dark: false, c: ['#fbf3e6', '#a8562a', '#9a4a1a'], fantasia: true },
  { id: 'misterio', roupa: 'detetive', name: 'Mistério 🕵️', dark: true, c: ['#0c100f', '#2f4038', '#d9b26a'], fantasia: true },
  { id: 'sereia', roupa: 'sereia', name: 'Sereia 🧜‍♀️', dark: true, c: ['#071619', '#17585c', '#6fe3d6'], fantasia: true },
  { id: 'fada', roupa: 'fada', name: 'Fada 🧚', dark: false, c: ['#f7f9f0', '#4a7a36', '#47702a'], fantasia: true },
  { id: 'ninja', roupa: 'ninja', name: 'Ninja 🥷', dark: true, c: ['#0b0b0f', '#4a1a20', '#ff6b66'], fantasia: true },
  { id: 'viking', roupa: 'viking', name: 'Viking 🛡️', dark: true, c: ['#0a1016', '#24405a', '#8cc4ee'], fantasia: true },
  { id: 'colmeia', roupa: 'abelha', name: 'Colmeia 🐝', dark: false, c: ['#fffaea', '#9a6708', '#8a5a00'], fantasia: true },
  { id: 'gatinho', roupa: 'gatinho', name: 'Gatinho 🐱', dark: false, c: ['#f8f5fb', '#7c5cc0', '#7550b5'], fantasia: true },
  { id: 'jurassico', roupa: 'dino', name: 'Jurássico 🦖', dark: true, c: ['#0a120b', '#26522e', '#9be070'], fantasia: true },
  { id: 'lagoa', roupa: 'sapo', name: 'Lagoa 🐸', dark: false, c: ['#f2faf1', '#2f7f48', '#2f7a3a'], fantasia: true },
  { id: 'formatura', roupa: 'formatura', name: 'Formatura 🎓', dark: true, c: ['#0b0e1a', '#2a3568', '#ffd27a'], fantasia: true },
  { id: 'clinica', roupa: 'medica', name: 'Clínica 🩺', dark: false, c: ['#f1f9fa', '#14788a', '#0f6f80'], fantasia: true },
  { id: 'arcade', roupa: 'gamer', name: 'Arcade 👾', dark: true, c: ['#0a0814', '#3a1f78', '#5cf08a'], fantasia: true },
  { id: 'anjo', roupa: 'anjo', name: 'Anjo 😇', dark: false, c: ['#f8f8fd', '#5468b8', '#4a5fb0'], fantasia: true },
  { id: 'unicornio', roupa: 'unicornio', name: 'Unicórnio 🦄', dark: false, c: ['#fdf5fb', '#ad4a9c', '#a83a90'], fantasia: true },
  { id: 'heroina', roupa: 'heroina', name: 'Heroína 🦸', dark: true, c: ['#080c1c', '#233a8f', '#ff7078'], fantasia: true },
  { id: 'brasil', roupa: 'torcida', name: 'Brasil ⚽', dark: false, c: ['#fafbe9', '#12803f', '#0f7a3d'], fantasia: true },
  { id: 'chuva', roupa: 'chuva', name: 'Chuva ☔', dark: true, c: ['#0c1219', '#2c4a66', '#ffd23f'], fantasia: true },
  { id: 'bambu', roupa: 'panda', name: 'Bambu 🐼', dark: false, c: ['#f6f8f3', '#547a32', '#4c6f2a'], fantasia: true },
  // místicos (cada um com truque próprio em lib/truques.ts)
  { id: 'taro', roupa: 'cartomante', name: 'Tarô 🃏', dark: true, c: ['#140a18', '#5c2059', '#f0a8d8'], mistico: true, glifo: '✦' },
  { id: 'cristais', roupa: 'cristais', name: 'Cristais 💎', dark: false, c: ['#f5f3fe', '#6246d4', '#5f43cf'], mistico: true, glifo: '✧' },
  { id: 'eclipse', roupa: 'eclipse', name: 'Eclipse 🌘', dark: true, c: ['#08070c', '#4a1f12', '#ff9d52'], mistico: true, glifo: '☾' },
  { id: 'oraculo', roupa: 'oraculo', name: 'Oráculo 🧿', dark: true, c: ['#050d1c', '#143f8c', '#74bcff'], mistico: true, glifo: '✦' },
  { id: 'fenix', roupa: 'fenix', name: 'Fênix 🔥', dark: true, c: ['#150705', '#8a2414', '#ffb54a'], mistico: true, glifo: '✺' },
  { id: 'dragao', roupa: 'dragao', name: 'Dragão 🐉', dark: true, c: ['#05130f', '#0f5a46', '#4fd6a4'], mistico: true, glifo: '✦' },
  { id: 'bosque', roupa: 'cogumelo', name: 'Bosque 🍄', dark: false, c: ['#f7f8ee', '#4c7638', '#a93a2c'], mistico: true, glifo: '❋' },
  { id: 'zodiaco', roupa: 'zodiaco', name: 'Zodíaco ♌', dark: true, c: ['#080b20', '#2c327f', '#f2d283'], mistico: true, glifo: '✧' },
  { id: 'kitsune', roupa: 'kitsune', name: 'Kitsune 🦊', dark: false, c: ['#fdf6ef', '#bf4318', '#b83d10'], mistico: true, glifo: '❋' },
  { id: 'fantasma', roupa: 'fantasma', name: 'Fantasminha 👻', dark: false, c: ['#f5f5fa', '#6660a0', '#5a5494'], mistico: true, glifo: '☾' },
  { id: 'alquimia', roupa: 'alquimista', name: 'Alquimia ⚗️', dark: true, c: ['#0b1009', '#3f4a14', '#cfe05a'], mistico: true, glifo: '✺' },
  { id: 'mariposa', roupa: 'mariposa', name: 'Mariposa 🌿', dark: true, c: ['#07141b', '#1c5563', '#bdeeb4'], mistico: true, glifo: '☾' },
]
const POR_ID = Object.fromEntries(TEMAS_ROUPA.map(t => [t.id, t]))
/** A roupinha que o Gibi veste neste tema (ou nada, se o tema não é de roupa). */
export const roupaDoTema = (tema: string): string | undefined => POR_ID[tema]?.roupa
export const temaMistico = (tema: string) => !!POR_ID[tema]?.mistico
export const glifoDoTema = (tema: string) => POR_ID[tema]?.glifo ?? '✦'
/** O tema que vem junto com esta roupinha. */
export const temaDaRoupa = (roupa: string) => TEMAS_ROUPA.find(t => t.roupa === roupa)
