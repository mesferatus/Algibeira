/*
 * O truque secreto e o foguete de cada tema. No secreto o Gibi vira o símbolo do tema (lib/ornatos.ts), numa cena e com um recado só dele:
 * o desenho fica em components/GibiSegredo.tsx. Aparece ao segurar o Gibi por 2 segundos ou pedindo "truque secreto".
 * Tema novo: uma linha aqui.
 */
export type Cena = 'raios' | 'espiral' | 'chafariz' | 'constela' | 'portal' | 'desfile' | 'cortina' | 'holofote' | 'coroa' | 'eco'
export type Jeito = 'pula' | 'gira' | 'flutua' | 'treme' | 'balanca' | 'cresce' | 'quica' | 'rola'
export type Casco = 'foguete' | 'barril' | 'nuvem' | 'disco' | 'flor' | 'asas' | 'cristal' | 'caldeirao' | 'duplo'
export type Jato = 'fogo' | 'agua' | 'estrelas' | 'simbolos' | 'raios' | 'arcoiris' | 'magia' | 'folhas' | 'vento'
type Linha = [nome: string, frase: string, cena: Cena, jeito: Jeito, casco: Casco, jato: Jato]

const TEMAS: Record<string, Linha> = {
  // clássicos
  lua: ['Lua cheia', 'Psiu… a lua sou eu!', 'constela', 'flutua', 'foguete', 'estrelas'],
  cafe: ['Café falante', 'Forte, quente e sem açúcar.', 'chafariz', 'treme', 'barril', 'vento'],
  vinho: ['Brinde da casa', 'Tim-tim! Às contas em dia.', 'holofote', 'balanca', 'barril', 'magia'],
  oliva: ['Ramo da paz', 'Paz, e nenhum boleto vencendo.', 'coroa', 'balanca', 'flor', 'folhas'],
  noite: ['Coruja de plantão', 'Uuu… quem ainda está acordado?', 'holofote', 'cresce', 'asas', 'estrelas'],
  grafite: ['Pressão vira diamante', 'Brilho melhor sob pressão.', 'raios', 'gira', 'cristal', 'fogo'],
  creme: ['Biscoito da sorte', 'Sua sorte de hoje: mais biscoito.', 'eco', 'rola', 'disco', 'simbolos'],
  papel: ['Lápis mágico', 'Rascunhei um dia ótimo para você.', 'cortina', 'balanca', 'foguete', 'vento'],
  // escuros
  meianoite: ['Constelação do Gibi', 'Liga os pontos: dá um sorriso.', 'constela', 'flutua', 'foguete', 'estrelas'],
  aurora: ['Luzes do norte', 'Desliguei o céu e acendi outro.', 'cortina', 'flutua', 'nuvem', 'arcoiris'],
  galaxia: ['Planeta Gibi', 'População: eu. E você, se quiser.', 'espiral', 'gira', 'disco', 'estrelas'],
  neon: ['Sobrecarga', '220 volts de fofura!', 'raios', 'treme', 'duplo', 'raios'],
  oceano: ['Voz da concha', 'Encosta o ouvido: é o mar.', 'eco', 'balanca', 'disco', 'agua'],
  floresta: ['Pinheirinho andante', 'Plantei uma ideia. Olha o tamanho!', 'coroa', 'cresce', 'flor', 'folhas'],
  petroleo: ['Peixe fora d’água', 'Glub! Quer dizer: boas compras.', 'desfile', 'quica', 'duplo', 'agua'],
  cereja: ['Cereja do bolo', 'O que faltava no seu dia: eu.', 'holofote', 'quica', 'foguete', 'simbolos'],
  ambar: ['Moeda no âmbar', 'Aqui dentro há milhões de anos.', 'eco', 'cresce', 'cristal', 'magia'],
  vulcao: ['Erupção fofa', 'Vou… explodir… de alegria!', 'chafariz', 'treme', 'barril', 'fogo'],
  uva: ['Cacho completo', 'Uma moedinha chama a outra!', 'desfile', 'quica', 'nuvem', 'simbolos'],
  chocolate: ['Último bombom', 'Pode pegar. Eu finjo que não vi.', 'cortina', 'pula', 'caldeirao', 'simbolos'],
  // claros
  morango: ['Moranguinho real', 'Bem docinho, com semente e tudo.', 'coroa', 'pula', 'foguete', 'simbolos'],
  nuvem: ['Cabeça nas nuvens', 'Cinco minutinhos aqui em cima.', 'desfile', 'flutua', 'nuvem', 'arcoiris'],
  jardim: ['Tulipa curiosa', 'Reguei seu dia. Agora floresce!', 'coroa', 'cresce', 'flor', 'folhas'],
  lavanda: ['Sono de lavanda', 'Respira fundo… e solta devagar.', 'eco', 'balanca', 'flor', 'magia'],
  menta: ['Sopro de menta', 'Fuuu! Ficou tudo fresquinho.', 'espiral', 'gira', 'foguete', 'vento'],
  sakura: ['Última pétala', 'Dura pouco. Por isso é tão bonito.', 'espiral', 'flutua', 'flor', 'simbolos'],
  pessego: ['Pêssego gigante', 'Dizem que nasce um herói daqui.', 'raios', 'cresce', 'nuvem', 'simbolos'],
  limao: ['Azedinho', 'A vida me deu limões. Virei um.', 'chafariz', 'treme', 'disco', 'agua'],
  ceu: ['Bom dia, sol', 'Hoje quem nasce para você sou eu.', 'raios', 'gira', 'asas', 'vento'],
  areia: ['Estrela da praia', 'Pose de estrela. Do mar!', 'eco', 'gira', 'foguete', 'agua'],
  algodao: ['Nuvem de açúcar', 'Cuidado: derreto com elogio.', 'espiral', 'cresce', 'nuvem', 'arcoiris'],
  coral: ['Recife em festa', 'Todo o recife mandou um oi.', 'desfile', 'balanca', 'duplo', 'agua'],
  matcha: ['Hora do chá', 'Pausa. O mundo espera dois goles.', 'holofote', 'flutua', 'caldeirao', 'folhas'],
  // roupas do Gibi
  show: ['Bis! Bis!', 'Valeu, plateia. Amo vocês!', 'holofote', 'treme', 'duplo', 'raios'],
  praia: ['Sol de verão', 'Já passou o protetor?', 'raios', 'balanca', 'barril', 'agua'],
  festa: ['Balão fujão', 'Me segura, que eu voo!', 'chafariz', 'flutua', 'foguete', 'arcoiris'],
  escritorio: ['Gravata promovida', 'Aumento aprovado: mais um abraço.', 'cortina', 'treme', 'duplo', 'vento'],
  realeza: ['Coroação', 'Decreto real: hoje sobra troco.', 'coroa', 'cresce', 'cristal', 'estrelas'],
  espaco: ['Contagem final', 'Três, dois, um… cheguei!', 'portal', 'pula', 'foguete', 'fogo'],
  primavera: ['Bem me quer', 'Contei as pétalas: bem me quer!', 'espiral', 'gira', 'flor', 'simbolos'],
  cozinha: ['Receita da avó', 'O segredo é uma pitada de mim.', 'cortina', 'balanca', 'caldeirao', 'fogo'],
  magia: ['Varinha solta', 'Ops. Era para virar um sapo.', 'portal', 'gira', 'caldeirao', 'magia'],
  atelie: ['Obra-prima', 'Assinado: Gibi. Não encoste na tinta.', 'cortina', 'balanca', 'barril', 'arcoiris'],
  // fantasias do Gibi
  pirata: ['Tesouro achado', 'O X do mapa era você!', 'chafariz', 'balanca', 'barril', 'agua'],
  faroeste: ['Ferradura da sorte', 'Este bolso é pequeno para nós dois.', 'holofote', 'gira', 'barril', 'vento'],
  misterio: ['Caso encerrado', 'O troco estava no sofá!', 'holofote', 'cresce', 'duplo', 'magia'],
  sereia: ['Canto da sereia', 'Só aparece uma vez por maré.', 'eco', 'flutua', 'asas', 'agua'],
  fada: ['Pó de fada', 'Pensa em coisa boa e voa!', 'espiral', 'flutua', 'asas', 'magia'],
  ninja: ['Mil estrelas', 'Você não me viu. Nem agora.', 'portal', 'gira', 'duplo', 'vento'],
  viking: ['Muralha de escudos', 'Hoje vencemos a fatura!', 'desfile', 'treme', 'barril', 'raios'],
  colmeia: ['Rainha da colmeia', 'Bzz! Aqui quem manda é o mel.', 'desfile', 'flutua', 'asas', 'simbolos'],
  gatinho: ['Patinha carimbada', 'Miau. Traduzindo: gosto de você.', 'desfile', 'quica', 'nuvem', 'simbolos'],
  jurassico: ['Ovo de dino', 'Croc… croc… rawr!', 'portal', 'treme', 'caldeirao', 'fogo'],
  lagoa: ['Lótus da calma', 'Coach! Digo… respira.', 'eco', 'flutua', 'flor', 'agua'],
  formatura: ['Chapéu para o alto', 'Diploma na mão, moeda na bolsa!', 'chafariz', 'pula', 'foguete', 'estrelas'],
  clinica: ['Dose de carinho', 'Um abraço a cada oito horas.', 'eco', 'cresce', 'foguete', 'simbolos'],
  arcade: ['Fase secreta', '+1 vida. Você achou o atalho!', 'portal', 'quica', 'disco', 'raios'],
  anjo: ['Anjo da guarda', 'Estou de olho em você, viu?', 'raios', 'flutua', 'asas', 'estrelas'],
  unicornio: ['Arco-íris particular', 'Eu existo. Pode contar para todos.', 'coroa', 'pula', 'asas', 'arcoiris'],
  heroina: ['Identidade secreta', 'Shhh. Ninguém pode saber quem sou.', 'raios', 'cresce', 'duplo', 'fogo'],
  brasil: ['Gol de placa', 'GOOOOL! E foi de bicicleta!', 'chafariz', 'rola', 'disco', 'folhas'],
  chuva: ['Dança da chuva', 'Molhei o tapete. Desculpa.', 'desfile', 'gira', 'nuvem', 'agua'],
  bambu: ['Cochilo do panda', 'Comi, dormi e comi de novo.', 'cortina', 'rola', 'barril', 'folhas'],
  // místicos
  taro: ['A carta que falta', 'Tirei a sua carta: tudo dá certo.', 'espiral', 'gira', 'cristal', 'magia'],
  cristais: ['Coração de cristal', 'Vibrando na sua frequência.', 'raios', 'gira', 'cristal', 'estrelas'],
  eclipse: ['Eclipse total', 'Apaguei o sol. Já devolvo.', 'eco', 'cresce', 'disco', 'fogo'],
  oraculo: ['O olho que vê', 'Vejo… uma pausa no seu futuro.', 'constela', 'treme', 'disco', 'magia'],
  fenix: ['Última brasa', 'Cinza hoje, fogo amanhã.', 'chafariz', 'cresce', 'asas', 'fogo'],
  dragao: ['Tesouro do dragão', 'O meu tesouro? Está lendo isto.', 'portal', 'treme', 'asas', 'raios'],
  bosque: ['Roda das fadas', 'Entrou na roda, tem que dançar.', 'coroa', 'quica', 'caldeirao', 'folhas'],
  zodiaco: ['Décimo terceiro signo', 'Signo de Gibi, ascendente em você.', 'constela', 'gira', 'cristal', 'estrelas'],
  kitsune: ['Nove disfarces', 'Qual deles sou eu? Todos!', 'espiral', 'rola', 'flor', 'fogo'],
  fantasma: ['Susto carinhoso', 'Buu! Calma, sou eu.', 'portal', 'flutua', 'nuvem', 'magia'],
  alquimia: ['Pedra filosofal', 'Chumbo em ouro, troco em cofrinho.', 'constela', 'cresce', 'caldeirao', 'estrelas'],
  mariposa: ['Rumo à lua', 'Segui a luz e cheguei em você.', 'holofote', 'flutua', 'asas', 'estrelas'],
  bruxinha: ['Feitiço proibido', 'Abracadabra… xô, preguiça!', 'portal', 'gira', 'caldeirao', 'magia'],
  gotico: ['Rosa da meia-noite', 'Tenho espinhos, mas abraço.', 'cortina', 'balanca', 'cristal', 'simbolos'],
  abobora: ['Doce ou travessura', 'Travessura! Mas trouxe doce.', 'cortina', 'quica', 'caldeirao', 'fogo'],
}
/** Para o alto contraste e o tema que você monta. */
const PADRAO: Linha = ['Estrela da casa', 'Este segredo é só nosso.', 'raios', 'gira', 'foguete', 'estrelas']
export const temSegredo = (tema: string) => tema in TEMAS
export const TOTAL_SEGREDOS = Object.keys(TEMAS).length
export const segredoDoTema = (tema: string) => { const [nome, frase, cena, jeito] = TEMAS[tema] ?? PADRAO; return { nome, frase, cena, jeito } }
export const fogueteDoTema = (tema: string) => { const [, , , , casco, jato] = TEMAS[tema] ?? PADRAO; return { casco, jato } }
/** Cor da fumacinha que fica no caminho. */
export const COR_JATO: Record<Jato, string> = { fogo: '#ffb27a', agua: '#8fdcf0', estrelas: '#ffe39a', simbolos: '#ffd0e0', raios: '#fff08a', arcoiris: '#d8b8ff', magia: '#c9a7ff', folhas: '#a9dc9a', vento: '#dfe6f2' }
/** O Gibi avisa que mostrou o segredo deste tema (o app guarda em settings.gibiSegredos). */
export const EV_SEGREDO = 'algibeira:segredo'
/** "truque secreto", "me mostra seu segredo": só o pedido inteiro, para não confundir com uma tarefa. */
export const pedeSegredo = (frase: string) => /^(?:gibi )?(?:(?:me )?(?:faz|faca|mostra|conta|quero ver|qual e) )?(?:o |um |teu |seu |o seu |o teu )*(?:truque secreto|segredo(?: (?:do|deste|desse) tema)?)(?: do tema| deste tema| desse tema)?(?: gibi| por favor)*$/
  .test(frase.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[!?.,]/g, ' ').replace(/\s+/g, ' ').trim())
