<h1 align="center">
  ☾ Algibeira ☽
</h1>

<p align="center">
  Dinheiro do dia a dia num app só: abrir e saber em 5 segundos quanto eu tenho, quanto já gastei no mês e o que preciso comprar.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-1f2a44?style=flat-square&logo=react&logoColor=white" alt="React 18"/>
  <img src="https://img.shields.io/badge/TypeScript-5.6-222244?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.6"/>
  <img src="https://img.shields.io/badge/Vite-5-252525?style=flat-square&logo=vite&logoColor=white" alt="Vite 5"/>
  <img src="https://img.shields.io/badge/Android-Capacitor-1f2a44?style=flat-square&logo=capacitor&logoColor=white" alt="Android Capacitor"/>
  <img src="https://img.shields.io/badge/Windows-Electron-252525?style=flat-square&logo=electron&logoColor=white" alt="Windows Electron"/>
</p>

---

## ✦ Sumário

- [Sobre o Projeto](#-sobre-o-projeto)
- [Módulos](#-módulos)
- [Funcionalidades](#-funcionalidades)
- [Tecnologias](#-tecnologias)
- [Como Rodar](#-como-rodar)
- [Privacidade](#-privacidade)
- [Atualização e Valores no Android](#-atualização-e-valores-no-android)
- [Decisões e Desafios](#-decisões-e-desafios)

---

## ✦ Sobre o Projeto

O visual e o jeito de usar são os do [Kairotec](https://github.com/mesferatus/kairotec), adaptados para dinheiro, casa e rotina. Quem cuida das moedas é o **Gibi**, um porta-moedas que muda de cara conforme os números: conta vencendo, orçamento estourando ou tudo em dia.

---

## ✦ Módulos

| Módulo | Entrega | Descrição |
|---|---|---|
| App | `src/` | Interface em React, regras de dinheiro e conversa com o Gibi |
| Android | `android/` | Aplicativo com Capacitor, lembretes e atualização automática |
| Windows | `pc/` | Aplicativo com Electron, ícone perto do relógio e widgets |
| Testes de tela | `e2e/` | Playwright no computador e no celular |

---

## ✦ Funcionalidades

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
- **Investimentos**: valor digitado à mão ou, para ações, FIIs e cripto, buscado pelo código do papel; aportes, resgates e evolução.
- Lembretes de contas e da casa (notificação do próprio aparelho), 37 temas, tema de dia e de noite, PIN, modo discreto, desfazer, backup diário. Tudo funciona sem internet, menos as cotações e a sincronização.

---

## ✦ Tecnologias

| Tecnologia | Uso |
|---|---|
| React 18 | Construção da interface |
| TypeScript 5.6 | Tipagem das telas e das contas |
| Vite 5 | Desenvolvimento e build |
| Framer Motion | Animações |
| Capacitor 6 | Aplicativo Android |
| Electron | Aplicativo Windows |
| WebLLM | IA opcional do Gibi, no próprio aparelho |
| Vitest | Testes das regras |
| Playwright + axe | Testes de tela e de acessibilidade |

---

## ✦ Como Rodar

```bash
npm install
npm run dev       # desenvolvimento
npm run check     # tipos, lint, testes e build
npm run e2e       # testes de tela (depois do build), no PC e no celular
```

Para usar um Chromium já instalado nos testes de tela: `CHROMIUM=/caminho npm run e2e`.

---

## ✦ Privacidade

Não existe servidor próprio. Os dados ficam no aparelho (IndexedDB, com cópia no localStorage). O que pode sair, e quando:

| Recurso | O que sai do aparelho |
|---|---|
| Cotações | Só o código do papel; quantidade e valores ficam no aparelho |
| Sincronização (opcional) | Os dados, já cifrados com a sua senha, num Gist secreto da sua conta do GitHub |
| Atualização no Android | Nada: o app só baixa a versão nova |

A política de segurança do app só libera conexões para uma lista fixa de endereços. O PIN tranca a tela, mas não cifra os dados; para isso existe o cofre com senha, que é opcional.

**Nunca coloque dados reais neste repositório.** Os exemplos de `src/lib/padrao.ts` são inventados.

---

## ✦ Atualização e Valores no Android

- O app procura versão nova ao abrir, ao voltar e a cada 30 minutos, num repositório público que só guarda o app pronto. Ele confere a assinatura e o hash de cada arquivo e troca quando sai da tela. Se a versão nova não abrir em 3 tentativas, volta para a que veio no APK. Só mudanças na parte Android pedem instalar um APK.
- Publicar: baixe `web.tgz` do rascunho de release, abra numa pasta e rode `node scripts/pacote.mjs <pasta> <versão> <APK mínimo> <chave.pem> <saída>`. A chave fica fora do GitHub.
- `scripts/apk-com-valores.sh` põe um arquivo de valores dentro do APK na hora de assinar. Esse APK é pessoal e nunca é publicado; o empacotador recusa uma pasta que tenha dados.

---

## ✦ Decisões e Desafios

- Todo valor é guardado em **centavos inteiros**; datas são `AAAA-MM-DD`.
- `src/lib/contas.ts` tem todas as contas, só com funções puras, testadas em `src/__tests__`.
- `src/index.css` é o visual do Kairotec (sem o que não é usado aqui); o que é só do Algibeira fica em `src/algibeira.css`.
- Atalhos: `N` cria, `H` esconde valores, `Ctrl+K` busca, `Ctrl+Alt+J` abre a conversa, `Alt` + número troca de tela.

---

<p align="center">
  Feito com código, café e moedas contadas.
</p>
