/*
 * Formato dos dados. Todo valor em dinheiro é guardado em CENTAVOS (inteiro), para a soma nunca errar.
 * Datas são "AAAA-MM-DD" e meses "AAAA-MM", sempre no horário do aparelho.
 */
interface Base { id: string; /** última edição, para juntar aparelhos no futuro */ editadoEm?: string; /** veio dos dados de exemplo */ exemplo?: boolean }

export type TipoConta = 'corrente' | 'poupanca' | 'dinheiro' | 'vale' | 'cartao'
export interface Conta extends Base {
  nome: string; tipo: TipoConta; icone: string; cor: string
  /** saldo antes do primeiro lançamento; no cartão, negativo = fatura em aberto */
  saldoInicial: number
  arquivada?: boolean
}

export interface Categoria extends Base {
  nome: string; icone: string; cor: string; tipo: 'gasto' | 'entrada'
  /** subcategoria de outra */
  pai?: string
  /** limite por mês */
  orcamento?: number
}

export interface Lancamento extends Base {
  tipo: 'gasto' | 'entrada' | 'transferencia'
  valor: number; data: string; descricao: string
  /** vazio só no resgate de investimento (o dinheiro vem da carteira) */
  contaId: string
  /** transferência: para onde foi */
  paraContaId?: string
  categoriaId?: string
  /** pagamento de um compromisso, e de qual vencimento */
  compromissoId?: string; ref?: string
  /** aporte (contaId → investimento) ou resgate (investimento → paraContaId) */
  investimentoId?: string
  criadoEm: string
}

/** Conta a pagar ou dinheiro a receber, com data. "Pago" é ter um lançamento com o mesmo compromissoId + ref. */
export interface Compromisso extends Base {
  nome: string; direcao: 'pagar' | 'receber'; valor: number
  /** primeiro vencimento */
  inicio: string
  fim?: string
  repete: 'mensal' | 'anual' | 'unica'
  contaId?: string; categoriaId?: string
  assinatura?: boolean
  /** é a fatura deste cartão: pagar vira transferência, sem contar o gasto duas vezes */
  cartaoId?: string
  /** dinheiro que está sendo separado para esta conta */
  envelopeId?: string
}

/** Dinheiro separado para um fim. Continua dentro das contas, só deixa de ser "livre". */
export interface Envelope extends Base { nome: string; icone: string; cor: string; meta?: number; prazo?: string; ordem?: number }
export interface MovEnvelope extends Base { envelopeId: string; valor: number; data: string; /** nasceu junto com este lançamento */ lancId?: string }
/** Como um recebimento será dividido entre os envelopes. id = `${compromissoId}:${ref}` */
export interface Divisao extends Base { itens: { envelopeId: string; valor: number }[] }

export type Lista = 'urgentes' | 'mercado' | 'desejos'
export interface ItemCompra extends Base {
  lista: Lista; nome: string; criadoEm: string
  feito?: boolean
  qtd?: number; un?: string; secao?: string
  /** preço por unidade */
  preco?: number
  prazo?: string
  link?: string; prioridade?: 'alta' | 'media' | 'baixa'; envelopeId?: string
}
/** Item já comprado: serve para lembrar o último preço e sugerir de novo. */
export interface Compra extends Base { nome: string; data: string; preco?: number; loja?: string; secao?: string; un?: string }

export type TipoInvest = 'cdb' | 'tesouro' | 'lci' | 'acoes' | 'fii' | 'fundo' | 'cripto' | 'previdencia' | 'outro'
export interface Investimento extends Base {
  nome: string; tipo: TipoInvest; instituicao?: string; vencimento?: string
  /** pontos digitados, do mais antigo ao mais novo */
  hist: { data: string; aplicado: number; atual: number }[]
}

/** Hábito do dia a dia, com os dias em que foi feito. */
export interface Habito extends Base { nome: string; icone: string; dias: string[]; arquivado?: boolean }
/** Cuidado da casa que se repete a cada tantos dias (trocar filtro, limpar geladeira…). */
export interface Cuidado extends Base { nome: string; icone: string; cada: number; /** primeira vez, enquanto nunca foi feito */ inicio: string; feitos: string[] }

export interface Settings {
  theme: string; userName: string; weekStart: 0 | 1
  onboarded?: boolean; exemplosVistos?: boolean
  sounds?: boolean; menosAnimacao?: boolean
  /** esconde os valores na tela */
  discreto?: boolean
  pinHash?: string
  contaPadrao?: string
  inicioFechados?: string[]
  /** cartões do Início: ordem, quais somem e o tamanho */
  inicioOrdem?: string[]; inicioOcultos?: string[]; inicioTamanho?: Record<string, 'p' | 'm' | 'g'>
  /** Gibi: experiência (dá nível e acessórios) e roupinha escolhida */
  gibiXp?: number; gibiRoupa?: string
  /** troca o tema sozinho entre dia e noite */
  temaAuto?: { dia: string; noite: string; de: number; ate: number; /** segue o claro/escuro do aparelho */ sistema?: boolean }
  fundoTema?: boolean; densidade?: 'compacta'; cantos?: 'retos'; larguraMenu?: number
  /** avisos no aparelho: contas, casa e compras com prazo */
  avisos?: { hora: string; antes: number }
  tourVisto?: boolean; novidadesVista?: string; insightsOcultos?: string[]
}

export interface Data {
  version: 1; updatedAt: string
  contas: Conta[]; categorias: Categoria[]; lancamentos: Lancamento[]; compromissos: Compromisso[]
  envelopes: Envelope[]; movs: MovEnvelope[]; divisoes: Divisao[]
  itens: ItemCompra[]; compras: Compra[]; investimentos: Investimento[]
  habitos: Habito[]; cuidados: Cuidado[]
  settings: Settings
  /** ids apagados (para juntar aparelhos no futuro sem ressuscitar nada) */
  apagados: { id: string; at: string }[]
}
export type Colecao = 'contas' | 'categorias' | 'lancamentos' | 'compromissos' | 'envelopes' | 'movs' | 'divisoes' | 'itens' | 'compras' | 'investimentos' | 'habitos' | 'cuidados'
export const COLECOES: Colecao[] = ['contas', 'categorias', 'lancamentos', 'compromissos', 'envelopes', 'movs', 'divisoes', 'itens', 'compras', 'investimentos', 'habitos', 'cuidados']
