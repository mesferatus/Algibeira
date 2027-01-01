// Põe em pc/app a versão pronta: node montar.mjs <pasta do pacote publicado>  (ou <dist> <versão>, para testar)
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'
const { lerAnuncio } = createRequire(import.meta.url)('./atualiza.cjs'), [de, versao] = process.argv.slice(2), app = join(import.meta.dirname, 'app')
rmSync(app, { recursive: true, force: true }); mkdirSync(app)
let v = versao
if (v) cpSync(de, app, { recursive: true })
else {
  const p = lerAnuncio(readFileSync(join(de, 'versao.json'), 'utf8')); if (!p) throw new Error('assinatura do pacote não confere')
  for (const a of p.arquivos) { mkdirSync(dirname(join(app, a.n)), { recursive: true }); cpSync(join(de, 'arquivos', a.h), join(app, a.n)) }
  v = p.v
}
if (!existsSync(join(app, 'index.html')) || existsSync(join(app, 'meus-dados.json'))) throw new Error('pacote incompleto ou com dados pessoais')
writeFileSync(join(app, 'versao.txt'), String(v)); console.log(`versão ${v} em pc/app`)
