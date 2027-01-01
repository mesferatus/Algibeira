/** Uma frase por dia, embaixo da saudação. */
const FRASES = [
  'Um passo de cada vez também chega lá.', 'Moedinha a moedinha enche a algibeira.', 'Saber para onde vai já é metade do caminho.', 'Anotar leva 5 segundos. Lembrar leva o mês inteiro.',
  'Feito é melhor que perfeito.', 'O barato que você não precisa ainda é gasto.', 'Descansar também faz parte do plano.', 'Guardar pouco é guardar.', 'Hoje já conta.',
  'Compre com calma: a vontade passa, a conta fica.', 'Você não precisa dar conta de tudo hoje.', 'Pequenos hábitos, grandes folgas.', 'Cuidar do dinheiro é cuidar de você.', 'Respira. Está tudo anotado.',
  'O melhor desconto é não precisar.', 'Um mês de cada vez.', 'Dinheiro parado num envelope dorme tranquilo.', 'Recomeçar no meio do mês também vale.', 'Orgulho das pequenas economias.', 'Seu ritmo é o ritmo certo.', 'Menos pressa, mais folga.',
]
export const fraseDoDia = (d = new Date()) => FRASES[Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 864e5) % FRASES.length]
