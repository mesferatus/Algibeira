/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'

// lista de todos os arquivos do app para o modo offline (o service worker baixa tudo na instalação)
const precache = (): Plugin => ({
  name: 'algibeira-precache', apply: 'build',
  generateBundle(_, bundle) {
    const files = Object.keys(bundle).filter(f => !/\.map$/.test(f))
    this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify({ v: Date.now(), files }) })
  },
})

// Política de segurança de conteúdo (só na publicação; no modo dev o Vite precisa de script inline).
// Tudo vem do próprio app. As saídas permitidas são o GitHub, para quem liga a sincronização (vai cifrado), o Banco Central, para buscar o CDI e a inflação, o Open Food Facts, para o nome de um produto, e o brapi e o CoinGecko, para a cotação dos papéis que a pessoa cadastrou. O Hugging Face é de onde vem o cérebro maior do Gibi. Esses só quando a pessoa pede.
export const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'", // o leitor de código de barras é um módulo compilado que vem dentro do app
  "worker-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob:",
  "connect-src 'self' https://api.github.com https://gist.githubusercontent.com https://api.bcb.gov.br https://world.openfoodfacts.org https://brapi.dev https://api.pluggy.ai https://api.coingecko.com https://huggingface.co https://*.huggingface.co https://*.hf.co https://raw.githubusercontent.com http://localhost:* http://127.0.0.1:*",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')
const csp = (): Plugin => ({
  name: 'algibeira-csp', apply: 'build',
  transformIndexHtml: html => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
})

// https://vite.dev/config/
// Na publicação pelo GitHub Pages o app fica em /<nome-do-repo>/
export default defineConfig({
  base: process.env.PAGES_BASE ?? '/',
  test: { include: ["src/**/*.test.ts"] },
  plugins: [react(), precache(), csp()],
})
