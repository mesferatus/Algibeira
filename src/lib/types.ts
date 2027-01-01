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
  /** cartão: com os dois dias, a fatura se soma sozinha. `desde` é o dia em que isso foi ligado */
  fecha?: number; vence?: number; desde?: string; limite?: number; pagaCom?: string
  /** cofrinho ligado ao banco: quanto o que está lá hoje já rendeu */
  rendendo?: number
}

export interface Categoria extends Base {
  nome: string; icone: string; cor: string; tipo: 'gasto' | 'entrada'
  /** subcategoria de outra */
  pai?: string
  /** limite por mês */
  orcamento?: number
  /** limite diferente num mês específico: { "2026-12": 90000 } */
  limites?: Record<string, number>
  /** a sobra ou o estouro passa para o mês seguinte, a partir deste mês */
  acumula?: string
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
  /** quantas cotas entraram ou saíram neste aporte ou resgate */
  cotas?: number
  /** pagou só uma parte da conta: o vencimento continua aberto pelo resto */
  parcial?: boolean
  /** juros ou multa (+), desconto (−) que já estão dentro do valor */
  extra?: number
  /** compra parcelada: esta é a i-ésima de n; as irmãs têm o mesmo grupo */
  parcela?: { i: number; n: number; grupo: string }
  obs?: string
  /** código do lançamento no banco (extrato importado), para não entrar duas vezes */
  fit?: string
  /** etiquetas livres, sem o # */
  tags?: string[]
  /** esta entrada devolve (parte de) um gasto: abate da categoria dele e não conta como renda */
  reembolsoDe?: string
  /** true: não soma em entradas nem em saídas (o dinheiro só passou por aqui); false: a pessoa mandou contar. O saldo não muda. */
  fora?: boolean
  /** resgate: quanto do valor é rendimento. É a única parte que conta como entrada. */
  rendeu?: number
  /** pagamento ou recebimento desta dívida */
  dividaId?: string
  /** dividendo ou rendimento pago por este investimento */
  proventoDe?: string
  /** foto do recibo ou PDF, guardados só neste aparelho */
  anexos?: Anexo[]
  criadoEm: string
}
export interface Anexo { id: string; nome: string; tipo: string }

export type Repete = 'semanal' | 'quinzenal' | 'mensal' | 'bimestral' | 'trimestral' | 'semestral' | 'anual' | 'unica'
/** Conta a pagar ou dinheiro a receber, com data. "Pago" é ter um lançamento com o mesmo compromissoId + ref. */
export interface Compromisso extends Base {
  nome: string; direcao: 'pagar' | 'receber'; valor: number
  /** primeiro vencimento */
  inicio: string
  fim?: string
  repete: Repete
  /** com 'mensal': cai no n-ésimo dia útil, e não no dia do início */
  diaUtil?: number
  /** se cair em fim de semana ou feriado nacional */
  ajuste?: 'antes' | 'depois'
  /** o valor muda todo mês: o app sugere a média dos últimos */
  varia?: boolean
  /** valor só daquele vencimento */
  valores?: Record<string, number>
  /** vencimentos que não valem (pulados, ou de antes de usar o app) */
  pulados?: string[]
  pausado?: boolean
  /** fatura montada pelo app a partir das compras do cartão; não fica guardada */
  auto?: boolean
  contaId?: string; categoriaId?: string
  assinatura?: boolean
  /** assinatura em teste grátis até este dia */
  teste?: string
  /** última vez que a pessoa disse que ainda usa */
  usoEm?: string
  /** quem da casa paga */
  quem?: string
  /** lembrete próprio desta conta */
  lembrar?: { antes: number; hora?: string }
  /** código do boleto, chave Pix ou link, para copiar na hora de pagar */
  chave?: string
  /** fatura que soma as compras do cartão a partir deste dia, por cima do que a pessoa disse; `antes`: as que já estavam nesse valor */
  compras?: { de: string; base: number; antes: string[] }
  /** é a fatura deste cartão: pagar vira transferência, sem contar o gasto duas vezes */
  cartaoId?: string
  /** dinheiro que está sendo separado para esta conta */
  envelopeId?: string
}

/** Dinheiro guardado para um fim. Sai do que a conta mostra, mas continua sendo da pessoa: não é gasto. */
export interface Envelope extends Base { nome: string; icone: string; cor: string; meta?: number; prazo?: string; ordem?: number; arquivado?: boolean; /** conta de onde o dinheiro saiu; vazio = a principal */ contaId?: string; /** cofrinhos do banco que são esta reserva, e o último valor visto lá */ cofres?: string[]; cofreVisto?: number }
export interface MovEnvelope extends Base { envelopeId: string; valor: number; data: string; /** nasceu junto com este lançamento */ lancId?: string; /** de onde veio ou por quê */ obs?: string }
/** Como um recebimento será dividido entre os envelopes. id = `${compromissoId}:${ref}` */
export interface Divisao extends Base { itens: { envelopeId: string; valor: number }[] }

/** Dinheiro que eu devo a alguém, ou que alguém me deve. O que já foi pago vem dos lançamentos com `dividaId`. */
export interface Divida extends Base { nome: string; quem: 'eu' | 'outro'; total: number; /** juros ao mês, em % */ juros?: number; parcela?: number; inicio: string }

export type Lista = 'urgentes' | 'mercado' | 'desejos'
export interface ItemCompra extends Base {
  lista: Lista; nome: string; criadoEm: string
  feito?: boolean
  qtd?: number; un?: string; secao?: string
  /** preço por unidade */
  preco?: number
  prazo?: string
  link?: string; prioridade?: 'alta' | 'media' | 'baixa'; envelopeId?: string
  anexos?: Anexo[]
  /** desejos: preço que a pessoa viu em cada dia */
  precos?: { data: string; valor: number }[]
  /** desejos: perguntar de novo neste dia */
  lembrarEm?: string
}
/** Item já comprado: serve para lembrar o último preço e sugerir de novo. */
export interface Compra extends Base { nome: string; data: string; preco?: number; loja?: string; secao?: string; un?: string; /** de qual lista veio (vazio = mercado) */ lista?: Lista }

export type TipoInvest = 'cdb' | 'tesouro' | 'lci' | 'acoes' | 'fii' | 'fundo' | 'cripto' | 'previdencia' | 'outro'
export interface Investimento extends Base {
  nome: string; tipo: TipoInvest; instituicao?: string; vencimento?: string
  /** pontos digitados, do mais antigo ao mais novo */
  hist: { data: string; aplicado: number; atual: number; /** estimado pelo CDI, e não digitado */ auto?: boolean }[]
  /** rende esta % do CDI: o valor de hoje é estimado a partir do último ponto digitado */
  cdi?: number
  /** segue o valor do banco ligado */
  banco?: 'renda' | 'acao'
  /** já está dentro dos cofrinhos, que são uma conta: aparece na carteira, mas não soma de novo */
  dentro?: boolean
  /** guarda o dinheiro deste envelope */
  envelopeId?: string
  /** código na bolsa (PETR4, HGLG11) ou sigla da moeda (BTC): com a quantidade, o valor anda pela cotação */
  papel?: string
  qtd?: number
}

/** Hábito do dia a dia, com os dias em que foi feito. */
export interface Habito extends Base {
  nome: string; icone: string; /** dias em que foi cumprido */ dias: string[]; arquivado?: boolean
  /** só nestes dias da semana (0 = domingo), ou tantas vezes por semana; sem nenhum dos dois é todo dia */
  semana?: number[]; vezes?: number
  /** quantidade por dia (8 copos) e quanto já foi em cada dia */
  meta?: number; unidade?: string; qtd?: Record<string, number>
  /** lembrete em horário próprio */
  hora?: string
}
/** Cuidado da casa que se repete a cada tantos dias (trocar filtro, limpar geladeira…). */
export interface Cuidado extends Base { nome: string; icone: string; cada: number; /** primeira vez, enquanto nunca foi feito */ inicio: string; feitos: string[]; /** quanto custou em cada dia, em centavos */ custos?: Record<string, number>; obs?: string; /** quem faz; com mais de uma pessoa, uma de cada vez */ pessoas?: string[] }

export type TipoFicha = 'bem' | 'documento' | 'aniversario' | 'remedio' | 'saude' | 'veiculo' | 'pet' | 'viagem' | 'estudo' | 'passos' | 'diario' | 'despensa' | 'modelo' | 'prato' | 'cardapio'
export interface Passo { id: string; nome: string; ok?: boolean; data?: string; min?: number }
export interface Evento { id: string; data: string; nome: string; valor?: number; km?: number; litros?: number; /** quando repetir (reforço, próxima revisão) */ volta?: string }
/** Registros da vida pessoal e da casa. Cada tipo usa só os campos que fazem sentido para ele. */
export interface Ficha extends Base {
  tipo: TipoFicha; nome: string; icone?: string; obs?: string; arquivado?: boolean
  /** compra, consulta, nascimento, ida ou o dia do diário */
  data?: string; hora?: string
  /** fim da garantia, vencimento, volta ou validade */
  ate?: string
  valor?: number; loja?: string; local?: string; presente?: string; resultado?: string
  /** remédio: horários, quantos por vez, quantos restam e as doses tomadas em cada dia */
  horas?: string[]; dose?: number; resta?: number; tomou?: Record<string, number>
  /** veículo: revisão a cada tantos km ou meses */
  cadaKm?: number; cadaMeses?: number
  /** viagem e estudo: os gastos com esta etiqueta contam aqui */
  tag?: string
  /** 1 (difícil) a 5 (ótimo) */
  humor?: number
  /** despensa */
  qtd?: number; un?: string; min?: number; secao?: string
  /** modelo de lista e prato: um item por linha; cardápio: qual prato */
  itens?: string[]; pratoId?: string
  passos?: Passo[]; mala?: Passo[]; eventos?: Evento[]; anexos?: Anexo[]
}

export interface Favorito { id: string; descricao: string; valor: number; categoriaId?: string; contaId?: string }
/** o que foi apagado de uma vez só, para trazer de volta em até 30 dias */
export interface Apagado { at: string; itens: { c: Colecao; x: { id: string } }[] }

export interface TemaProprio { fundo: string; texto: string; destaque: string }
export interface Desafio { tipo: 'delivery' | 'fora' | 'compras' | 'semanas52'; inicio: string; /** 52 semanas: onde guarda, quanto na primeira semana e o que já havia lá */ envelopeId?: string; passo?: number; base?: number }
export interface Settings {
  theme: string; userName: string; weekStart: 0 | 1
  onboarded?: boolean; exemplosVistos?: boolean
  sounds?: boolean; menosAnimacao?: boolean
  /** esconde os valores na tela */
  discreto?: boolean
  pinHash?: string
  /** minutos fora do app até pedir o PIN de novo (0 = na hora) */
  travaEm?: number
  /** abrir com a digital, além do PIN */
  digital?: boolean
  /** não mostrar o conteúdo na lista de apps recentes */
  esconder?: boolean
  /** tamanho da letra: 1 = normal */
  letra?: number
  contaPadrao?: string
  /** o cartão conta como gasto no dia em que a fatura é paga, e não em cada compra */
  faturaPaga?: boolean
  /** gastos de um toque */
  favoritos?: Favorito[]
  /** arredonda cada gasto e guarda a diferença num envelope */
  troco?: { envelopeId: string; para: number }
  /** última cotação digitada, por moeda */
  cambio?: Record<string, number>
  /** chave Pix da pessoa, para cobrar quem rachou um gasto */
  minhaChave?: string
  /** resumos da semana e do mês nos lembretes (ligado, a não ser que seja false) */
  resumos?: boolean
  ultimoBackup?: string; /** sincronização ou cópia na pasta ligada neste aparelho */ nuvemLigada?: boolean
  /** telas da barra de baixo do celular */
  abas?: string[]
  /** envelope da reserva e categorias que são necessidade (regra 50/30/20) */
  reservaId?: string; precisos?: string[]
  /** gastos repetidos que a pessoa disse que não são assinatura */
  naoAssina?: string[]
  /** corredores do mercado na ordem da pessoa, com os que ela criou */
  secoes?: { nome: string; icone: string }[]
  inicioFechados?: string[]
  /** cartões que abrem e fecham: os que estão abertos */
  abertas?: string[]
  /** cartões do Início: ordem, quais somem e o tamanho */
  inicioOrdem?: string[]; inicioOcultos?: string[]; inicioTamanho?: Record<string, 'p' | 'm' | 'g'>
  /** Gibi: experiência (dá nível e acessórios) e roupinha escolhida */
  /** cores do "Meu tema" */
  temaMeu?: TemaProprio
  /** prêmios já pagos, desafios em andamento e o que está em cada lugar do quarto */
  premios?: string[]; desafios?: Desafio[]; quarto?: Record<string, string>; jogoRecorde?: number
  /** código de barras → nome do produto, aprendido aqui */
  produtos?: Record<string, string>
  /** horas de trabalho por mês, e a partir de quanto o Gibi pergunta antes da compra */
  horasMes?: number; freio?: number
  gibiXp?: number; gibiRoupa?: string
  /** acessórios de nível que a pessoa tirou, e os que pôs antes da hora */
  gibiItensOff?: string[]; gibiItensOn?: string[]
  /** o que o Gibi aprendeu: jeitos de falar, fatos e um resumo das conversas (lib/aprender.ts) */
  /** nomes do banco trocados pelos da pessoa (lib/apelidos.ts); `nomesProntos`: os de fábrica já passaram pelo que existia */
  apelidos?: { de: string; nome?: string; cat?: string }[]; nomesProntos?: boolean; /** as reservas do mesmo cartão já viraram uma só */ reservaUnica?: boolean
  gibiJeitos?: { de: string; para: string }[]; gibiFatos?: string[]; gibiMemorias?: string[]; gibiMemoriaAte?: string
  /** como ele responde, e se fala em voz alta */
  gibiEstilo?: 'curto' | 'normal' | 'detalhado'; gibiPersona?: 'animada' | 'calma' | 'direta'; gibiVoz?: boolean
  /** troca o tema sozinho entre dia e noite */
  temaAuto?: { dia: string; noite: string; de: number; ate: number; /** segue o claro/escuro do aparelho */ sistema?: boolean; /** do nascer ao pôr do sol */ sol?: boolean }
  /** temas com coração, e o dia do último tema surpresa (vazio = desligado) */
  temasFav?: string[]; temaSurpresa?: string
  /** truques secretos do Gibi já vistos, pelo tema */
  gibiSegredos?: string[]
  /** leitura e conforto */
  fonteDislexia?: boolean; daltonico?: boolean; umaMao?: boolean; vibrar?: false; iconesAlegres?: boolean
  fundoTema?: boolean; densidade?: 'compacta'; cantos?: 'retos'; larguraMenu?: number
  /** avisos no aparelho: contas, casa e compras com prazo */
  avisos?: { hora: string; antes: number; /** horário do "gastou algo hoje?" */ noite?: string }
  /** horários do lembrete de atualizar o banco na Pluggy; vazio = desligado */
  lembrarBanco?: string[]
  /** guardar na despensa o que foi comprado no mercado */
  despensa?: boolean
  /** taxas ao ano, digitadas ou do Banco Central: para o CDB render sozinho e comparar */
  taxas?: { cdi?: number; ipca?: number; em?: string }
  /** quanto da carteira cada tipo deveria ter, em %, e quanto aportar por mês */
  alvos?: Partial<Record<TipoInvest, number>>; metaAporte?: number
  tourVisto?: boolean; novidadesVista?: string; insightsOcultos?: string[]
}

export interface Data {
  version: 1; updatedAt: string
  contas: Conta[]; categorias: Categoria[]; lancamentos: Lancamento[]; compromissos: Compromisso[]
  envelopes: Envelope[]; movs: MovEnvelope[]; divisoes: Divisao[]
  itens: ItemCompra[]; compras: Compra[]; investimentos: Investimento[]
  habitos: Habito[]; cuidados: Cuidado[]; dividas: Divida[]; fichas: Ficha[]
  /** só deste aparelho */
  lixeira?: Apagado[]
  settings: Settings
  /** ids apagados (para juntar aparelhos no futuro sem ressuscitar nada) */
  apagados: { id: string; at: string }[]
}
export type Colecao = 'contas' | 'categorias' | 'lancamentos' | 'compromissos' | 'envelopes' | 'movs' | 'divisoes' | 'itens' | 'compras' | 'investimentos' | 'habitos' | 'cuidados' | 'dividas' | 'fichas'
export const COLECOES: Colecao[] = ['contas', 'categorias', 'lancamentos', 'compromissos', 'envelopes', 'movs', 'divisoes', 'itens', 'compras', 'investimentos', 'habitos', 'cuidados', 'dividas', 'fichas']
