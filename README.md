# Algibeira

Dinheiro do dia a dia num app só: abrir e saber em 5 segundos **quanto eu tenho, quanto já gastei no mês e o que preciso comprar**.

O visual e o jeito de usar são os do Kairotec, adaptados para dinheiro, casa e rotina. Quem cuida das moedas é o **Gibi**, um porta-moedas que muda de cara conforme os números (conta vencendo, orçamento estourando, tudo em dia).

## O que tem

- **Início**: saldo, patrimônio, gasto do mês comparado com o mesmo dia do mês passado, contas da semana e o que está urgente para comprar. Os cartões mudam de ordem e tamanho, e a impressorinha faz o **recibo do dia**.
- **Gibi**: conversa que entende frases como "gastei 32,50 no mercado ontem" ou "posso gastar 150?". Tudo por regras no próprio aparelho, sem IA paga; ele mostra o que vai anotar, espera o seu sim e dá para desfazer. Tem níveis, roupinhas e conquistas.
- **Calendário**: o que vence, o que entra e o que saiu em cada dia.
- **Insights**: mês a mês, dias da semana, onde mais gasta e como o mês deve fechar.
- **Rotina**: hábitos com sequência e cuidados da casa que voltam a cada tantos dias.
- **Gastos**: entradas, gastos e transferências, com contas, cartão, categorias e subcategorias. Lançar é valor + categoria.
- **Compras**: mercado (por seção, com preço e sugestões do que costuma acabar), urgentes e desejos (com a regra dos 30 dias).
- **Contas**: a pagar, a receber e assinaturas. Pagar a fatura do cartão não conta o gasto duas vezes.
- **Orçamento**: limite por categoria, com aviso em 80% e quando passa.
- **Envelopes**: dinheiro separado para um fim e a divisão de cada recebimento, na regra "primeiro as contas, depois os envelopes, o resto é livre".
- **Investimentos**: valores digitados à mão, aportes, resgates e evolução.
- Lembretes de contas e da casa (notificação do próprio aparelho), 37 temas, tema de dia e de noite, PIN, modo discreto, desfazer, backup diário, 100% sem internet.

## Privacidade

Não existe servidor. Os dados ficam no aparelho (IndexedDB, com cópia no localStorage) e a política de segurança do app bloqueia conexões da página para fora; no Android ele só baixa as versões novas. O PIN tranca a tela, mas não cifra os dados. **Nunca coloque dados reais neste repositório**: os exemplos de `src/lib/padrao.ts` são inventados.

## Atualização e valores no Android

- O app procura versão nova ao abrir, ao voltar e a cada 30 minutos, num repositório público que só guarda o app pronto. Ele confere a assinatura e o hash de cada arquivo e troca quando sai da tela. Se a versão nova não abrir em 3 tentativas, volta para a que veio no APK. Só mudanças na parte Android pedem instalar um APK.
- Publicar: baixe `web.tgz` do rascunho de release, abra numa pasta e rode `node scripts/pacote.mjs <pasta> <versão> <APK mínimo> <chave.pem> <saída>`. A chave fica fora do GitHub.
- `scripts/apk-com-valores.sh` põe um arquivo de valores dentro do APK na hora de assinar. Esse APK é pessoal e nunca é publicado; o empacotador recusa uma pasta que tenha dados.

## Rodar

```bash
npm install
npm run dev       # desenvolvimento
npm run check     # tipos, lint, testes e build
npm run e2e       # testes de tela (depois do build), no PC e no celular
```

Para usar um Chromium já instalado nos testes de tela: `CHROMIUM=/caminho npm run e2e`.

## Por dentro

- Todo valor é guardado em **centavos inteiros**; datas são `AAAA-MM-DD`.
- `src/lib/contas.ts` tem todas as contas, só com funções puras, testadas em `src/__tests__`.
- `src/index.css` é o visual do Kairotec (sem o que não é usado aqui); o que é só do Algibeira fica em `src/algibeira.css`.
- Atalhos: `N` cria, `H` esconde valores, `Ctrl+K` busca, `Ctrl+Alt+J` abre a conversa, `Alt` + número troca de tela.
