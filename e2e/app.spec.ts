import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { entrar, ir, filtros, janela } from './ajuda'

const hojeBr = () => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())
const hero = (p: Page) => p.locator('.hero .big')

test('lançar um gasto muda o saldo, o mês e a categoria; desfazer volta', async ({ page, isMobile }) => {
  await entrar(page)
  await expect(hero(page)).toHaveText(/1\.000,00/)
  if (isMobile) { await page.getByRole('button', { name: 'Criar', exact: true }).click(); await page.getByRole('menuitem', { name: /Gasto/ }).click() }
  else await page.locator('.actions').getByRole('button', { name: 'Gasto' }).click()
  const j = janela(page)
  await j.getByLabel('Valor', { exact: true }).fill('4590')
  await j.getByRole('button', { name: /Mercado/ }).click() // valor + categoria já salva
  await expect(hero(page)).toHaveText(/954,10/)
  await expect(page.locator('.hero .split')).toContainText('45,90')
  await page.reload()
  await expect(hero(page)).toHaveText(/954,10/)
  await ir(page, 'Gastos')
  await expect(page.locator('.dia')).toContainText('45,90')
  await page.locator('.dia .linha-c').click()
  await janela(page).getByRole('button', { name: 'Apagar' }).click()
  await expect(page.locator('.dia')).toHaveCount(0)
  await page.getByRole('button', { name: 'Desfazer' }).click()
  await expect(page.locator('.dia')).toContainText('45,90')
})

test('conta a pagar: cadastra, paga e sai da lista', async ({ page }) => {
  await entrar(page)
  await ir(page, 'Contas')
  await page.getByRole('button', { name: '+ Conta' }).click()
  await janela(page).getByLabel('Nome').fill('Água')
  await janela(page).getByLabel('Valor', { exact: true }).fill('8000')
  await janela(page).getByRole('button', { name: 'Salvar' }).click()
  await page.getByRole('button', { name: /^Pagar Água/ }).first().click()
  await janela(page).getByRole('button', { name: 'Marcar como paga' }).click()
  await expect(page.getByText('Pagas neste mês')).toBeVisible()
  await ir(page, 'Início')
  await expect(hero(page)).toHaveText(/920,00/)
})

test('mercado: escreve, marca e termina a compra virando gasto', async ({ page }) => {
  await entrar(page)
  await ir(page, 'Compras')
  const novo = page.getByLabel('Adicionar em Mercado')
  for (const t of ['2 kg batata', 'Sabonete']) { await novo.fill(t); await novo.press('Enter') }
  await expect(page.getByText('Hortifruti')).toBeVisible()
  await expect(page.getByText('Higiene')).toBeVisible()
  await page.locator('.item', { hasText: 'batata' }).getByRole('button', { name: /batata/ }).first().click()
  await page.getByRole('button', { name: 'Terminar compra' }).click()
  await janela(page).getByLabel('Total da compra').fill('1250')
  await janela(page).getByRole('button', { name: 'Lançar gasto' }).click()
  await expect(page.locator('.item')).toHaveCount(1)
  await ir(page, 'Início')
  await expect(hero(page)).toHaveText(/987,50/)
})

test('dinheiro guardado sai da conta e volta quando é tirado', async ({ page }) => {
  await entrar(page)
  await ir(page, 'Orçamento')
  await page.getByRole('button', { name: '+ Envelope' }).click()
  await janela(page).getByLabel('Nome').fill('Reserva')
  await janela(page).getByLabel('Já tem quanto guardado?').fill('30000')
  await janela(page).getByRole('button', { name: 'Salvar' }).click()
  await expect(page.locator('.sec-t', { hasText: 'Envelopes' })).toContainText('700,00')
  await ir(page, 'Início')
  await expect(hero(page)).toHaveText(/R\$\s700,00/); await expect(page.locator('.hero')).toContainText(/Guardado\s*R\$\s300,00.*Ao todo\s*R\$\s1\.000,00/)
  // guardar mais, tirar uma parte: a conta acompanha
  await ir(page, 'Orçamento'); const env = page.locator('.env', { hasText: 'Reserva' })
  await env.getByRole('button', { name: 'Guardar' }).click(); await janela(page).getByLabel('Valor', { exact: true }).fill('10000'); await expect(janela(page)).toContainText(/fica com R\$\s600,00/); await janela(page).getByRole('button', { name: 'Guardar', exact: true }).click()
  await env.getByRole('button', { name: 'Tirar' }).click(); await janela(page).getByLabel('Valor', { exact: true }).fill('5000'); await janela(page).getByRole('button', { name: 'Tirar', exact: true }).click()
  await ir(page, 'Início'); await expect(hero(page)).toHaveText(/650,00/)
  // investimento novo com dinheiro da conta
  await ir(page, 'Investimentos'); await page.locator('.head').getByRole('button', { name: '+ Investimento' }).click(); const j = janela(page)
  await j.getByLabel('Nome', { exact: true }).fill('Cofre do banco'); await j.getByLabel('Total aplicado').fill('15000'); await j.getByRole('button', { name: 'Tirar da conta' }).click(); await j.getByRole('button', { name: 'Salvar' }).click()
  await ir(page, 'Início'); await expect(hero(page)).toHaveText(/500,00/)
})

test('esconder valores cobre os números em todas as telas', async ({ page }) => {
  await entrar(page, true)
  await page.getByRole('button', { name: 'Esconder valores' }).locator('visible=true').click()
  for (const t of ['Início', 'Gastos', 'Contas', 'Orçamento', 'Investimentos', 'Compras', 'Insights', 'Mês', 'Futuro']) {
    await ir(page, t)
    await expect(page.locator('.main')).toContainText('••••')
    expect(await page.locator('.main').innerText()).not.toMatch(/\d,\d\d\b/)
  }
})

test('conversa com o Gibi: anota, desfaz e responde', async ({ page }) => {
  await entrar(page)
  await ir(page, 'Gibi')
  const diz = async (t: string) => { const c = page.getByLabel('Mensagem para o Gibi'); await c.fill(t); await c.press('Enter') }
  await diz('gastei 32,50 no mercado ontem')
  await page.getByRole('button', { name: 'Sim, pode fazer' }).click()
  await expect(page.locator('.ai-acts.done')).toContainText('Feito')
  await ir(page, 'Início'); await expect(hero(page)).toHaveText(/967,50/)
  await ir(page, 'Gibi')
  await page.locator('.main').getByRole('button', { name: /Desfazer/ }).click()
  await ir(page, 'Início'); await expect(hero(page)).toHaveText(/1\.000,00/)
  await ir(page, 'Gibi'); await diz('posso gastar 150?')
  await expect(page.getByRole('paragraph').filter({ hasText: 'Depois disso ainda ficam' })).toContainText('850,00')
})

test('rotina: hábito marcado e cuidado da casa ficam guardados', async ({ page }) => {
  await entrar(page)
  await ir(page, 'Rotina')
  await page.getByLabel('Novo hábito').fill('Caminhar'); await page.keyboard.press('Enter')
  await page.locator('.wb-h', { hasText: 'Caminhar' }).locator('.wb-check').click()
  await page.getByLabel('Novo cuidado da casa').fill('Limpar o forno'); await page.keyboard.press('Enter')
  await expect(page.locator('.casa-l', { hasText: 'Limpar o forno' })).toBeVisible()
  await page.waitForTimeout(500); await page.reload(); await ir(page, 'Rotina')
  await expect(page.locator('.wb-h.done', { hasText: 'Caminhar' })).toBeVisible()
  await expect(page.locator('.casa-l', { hasText: 'Limpar o forno' })).toBeVisible()
})

test('recibo do dia e cartões do Início', async ({ page, isMobile }) => {
  await entrar(page, true)
  await page.getByRole('button', { name: 'Recibo do dia' }).click()
  await page.getByRole('button', { name: 'Imprimir', exact: true }).click()
  await expect(page.getByText(/recibo nº \d+/)).toBeVisible({ timeout: 12_000 })
  await page.keyboard.press('Escape')
  const foi = page.locator('.dash').getByText('Para onde foi'), escolher = async (ligar: boolean) => {
    await page.getByRole('button', { name: /Escolher cartões/ }).click()
    await page.getByLabel('Mostrar Para onde foi').setChecked(ligar); await page.keyboard.press('Escape')
  }
  // no celular o Início começa só com o essencial
  await expect(foi).toHaveCount(isMobile ? 0 : 1)
  await escolher(isMobile); await expect(foi).toHaveCount(isMobile ? 1 : 0)
})

test('celular: o + abre o leque', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'no computador o + abre direto o lançamento')
  await entrar(page)
  await page.getByRole('button', { name: 'Criar', exact: true }).click()
  await page.getByRole('menuitem', { name: /Conta/ }).click()
  await expect(janela(page).getByLabel('Nome')).toBeVisible()
})

test('celular: a barra fica fixa, nada vaza para o lado e não sobra vazio no fim das telas', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'no computador o menu é fixo')
  await entrar(page, true)
  for (const nome of ['Início', 'Calendário', 'Gastos', 'Contas', 'Orçamento', 'Investimentos', 'Compras', 'Rotina', 'Insights', 'Mês', 'Futuro', 'Ajustes']) {
    await ir(page, nome); await page.waitForTimeout(400)
    const r = await page.evaluate(async () => {
      window.scrollTo({ top: 1e6, behavior: 'instant' }); await new Promise(ok => setTimeout(ok, 150))
      const lado = Array.from(document.querySelectorAll('.main *')).filter(e => e.getBoundingClientRect().width && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('svg')).map(e => e.className).slice(0, 3)
      const barra = document.querySelector('.side')!.getBoundingClientRect(), fim = Math.max(...Array.from(document.querySelectorAll('.main .card, .main .hero, .main button, .main input')).map(e => e.getBoundingClientRect().bottom))
      return { lado, visivel: barra.top < innerHeight - 40, sobra: scrollY < 5 ? 0 : barra.top - fim }
    })
    expect(r.lado, `vaza em ${nome}`).toEqual([]); expect(r.visivel, `barra em ${nome}`).toBe(true); expect(r.sobra, `vazio no fim de ${nome}`).toBeLessThan(70)
  }
})

test('quem já usava a versão anterior abre com tudo no lugar', async ({ page }) => {
  await entrar(page, true)
  const saldo = await hero(page).innerText()
  await page.waitForTimeout(500)
  // como os dados eram gravados antes: sem rotina nem as preferências novas
  await page.evaluate(() => {
    const velho = JSON.parse(localStorage.getItem('algibeira:data')!)
    delete velho.habitos; delete velho.cuidados
    for (const k of ['tourVisto', 'novidadesVista', 'gibiXp', 'inicioOrdem', 'avisos']) delete velho.settings[k]
    sessionStorage.setItem('velho', JSON.stringify(velho))
  })
  await page.addInitScript(() => { const v = sessionStorage.getItem('velho'); if (v) { localStorage.setItem('algibeira:data', v); indexedDB.deleteDatabase('algibeira'); sessionStorage.removeItem('velho') } })
  await page.reload()
  await expect(hero(page)).toHaveText(saldo)
  await page.getByRole('button', { name: 'O que mudou' }).click()
  await expect(page.getByRole('dialog', { name: /O que há de novo/ })).toBeVisible()
  await page.keyboard.press('Escape')
  await ir(page, 'Rotina')
})

test('PIN tranca a abertura', async ({ page }) => {
  await entrar(page)
  await ir(page, 'Ajustes')
  await page.getByRole('button', { name: /Privacidade/ }).click()
  await page.getByRole('button', { name: 'Definir PIN' }).click()
  for (let i = 0; i < 2; i++) { await page.locator('.overlay input').last().fill('2468'); await page.keyboard.press('Enter'); if (!i) await expect(page.getByText('Repita o PIN')).toBeVisible() }
  await expect(page.getByRole('button', { name: 'Tirar o PIN' })).toBeVisible()
  await page.waitForTimeout(500)
  await page.reload()
  await expect(page.locator('.hero')).toHaveCount(0)
  await expect(page.locator('.lock')).toBeVisible()
  await page.keyboard.type('2468'); await page.keyboard.press('Enter')
  await expect(page.locator('.lock')).toHaveCount(0)
})

test('backup baixado volta inteiro, sem levar o PIN', async ({ page }) => {
  await entrar(page, true)
  await ir(page, 'Ajustes')
  await page.getByRole('button', { name: /Backup e dados/ }).click()
  const [arq] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Baixar backup/ }).click()])
  const txt = await readFile((await arq.path())!, 'utf8')
  expect(JSON.parse(txt).settings.pinHash).toBeUndefined()
  await page.getByRole('button', { name: 'Começar do zero' }).click()
  await page.getByRole('button', { name: 'Apagar tudo' }).click()
  await ir(page, 'Início'); await expect(hero(page)).toHaveText(/R\$\s0,00/)
  await ir(page, 'Ajustes')
  if (!await page.getByLabel('Arquivo de backup').count()) await page.getByRole('button', { name: /Backup e dados/ }).click()
  await page.getByLabel('Arquivo de backup').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(txt) })
  await page.getByRole('button', { name: 'Trocar', exact: true }).click()
  await ir(page, 'Início'); await expect(hero(page)).not.toHaveText(/R\$\s0,00/)
})

test('abre sem internet depois da primeira visita', async ({ page, context }) => {
  await entrar(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(async () => (await (await caches.open('algibeira-assets')).keys()).length)).toBeGreaterThan(15)
  await context.setOffline(true)
  await page.reload()
  await expect(hero(page)).toHaveText(/1\.000,00/)
  await ir(page, 'Investimentos')
})

test('acessibilidade e largura de todas as telas', async ({ page }) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await entrar(page, true)
  const erros: string[] = []; page.on('pageerror', e => erros.push(e.message)); page.on('console', m => m.type() === 'error' && erros.push(m.text()))
  for (const t of ['Início', 'Calendário', 'Gastos', 'Compras', 'Gibi', 'Contas', 'Orçamento', 'Investimentos', 'Insights', 'Mês', 'Futuro', 'Rotina', 'Ajustes']) {
    await ir(page, t); await page.waitForTimeout(700)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${t} vaza para o lado`).toBeLessThanOrEqual(0)
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    expect.soft(r.violations.map(v => `${t}: ${v.id} ${v.nodes.slice(0, 3).map(n => `${n.target} ${n.any[0]?.message ?? ''}`).join(' | ')}`)).toEqual([])
  }
  expect(erros).toEqual([])
})

test('fatura automática soma a parcela do mês; pagar uma parte deixa o resto', async ({ page, isMobile }) => {
  await entrar(page, true)
  await ir(page, 'Contas')
  await page.getByRole('button', { name: /ligar fatura/ }).click()
  await janela(page).getByLabel('Fecha no dia').fill('3')
  await janela(page).getByLabel('Vence no dia').fill('10')
  await janela(page).getByRole('button', { name: 'Salvar' }).click()
  await ir(page, 'Início')
  if (isMobile) { await page.getByRole('button', { name: 'Criar', exact: true }).click(); await page.getByRole('menuitem', { name: /Gasto/ }).click() }
  else await page.locator('.actions').getByRole('button', { name: 'Gasto' }).click()
  const j = janela(page)
  await j.getByLabel('Valor', { exact: true }).fill('9000')
  await j.getByRole('button', { name: /Cartão/ }).click()
  await j.getByLabel(/[Vv]ezes/).selectOption('3')
  await j.getByRole('button', { name: /Lazer/ }).click()
  await ir(page, 'Contas')
  await page.getByRole('group', { name: 'Cartões' }).getByRole('button', { name: /Cartão/ }).click()
  await expect(janela(page).getByRole('group', { name: 'Fatura' }).getByRole('button')).toHaveCount(3)
  await expect(janela(page).locator('.prev-v')).toHaveText(/30,00/)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /^Pagar Energia/ }).first().click()
  await janela(page).getByLabel('Valor', { exact: true }).fill('3500')
  await janela(page).getByRole('button', { name: 'Anotar esta parte' }).click()
  await expect(page.locator('.linha-c', { hasText: 'Energia' }).first()).toContainText('100,00')
})

test('sincronizar: outro aparelho recebe tudo com a mesma chave e senha', async ({ page, browser }) => {
  const gists: { id: string; description: string; files: Record<string, { content: string }> }[] = []
  const falso = (p: Page) => p.route('https://api.github.com/**', async r => {
    const q = r.request(), id = /gists\/(\w+)/.exec(q.url())?.[1], cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors })
    if (q.method() === 'POST') { const g = { ...q.postDataJSON(), id: `g${gists.length}` }; gists.push(g); return r.fulfill({ json: g, headers: cors }) }
    const g = gists.find(x => x.id === id); if (q.method() === 'PATCH') Object.assign(g!.files, q.postDataJSON().files)
    return r.fulfill({ json: id ? g : gists, headers: cors })
  })
  const ligar = async (p: Page) => {
    await ir(p, 'Ajustes'); await p.locator('.settings-list').getByRole('button', { name: /Celular e PC/ }).click()
    await p.getByLabel('Chave de acesso do GitHub').fill('ghp_teste'); await p.getByLabel('Senha dos seus dados').fill('senha de teste')
    await p.getByRole('button', { name: 'Ligar', exact: true }).click(); await expect(p.getByText(/Tudo igual nos aparelhos/)).toBeVisible({ timeout: 15000 })
  }
  await falso(page); await entrar(page); await ligar(page)
  expect(JSON.stringify(gists)).not.toContain('Duda')
  const outro = await browser.newPage({ baseURL: 'http://localhost:4173', serviceWorkers: 'block' }); await falso(outro)
  await outro.goto('/'); const ob = outro.getByRole('dialog', { name: 'Boas-vindas' }); await ob.getByLabel('Seu nome').fill('Duda'); await ob.getByRole('button', { name: 'Continuar' }).click(); await ob.getByRole('button', { name: 'Começar ✨' }).click(); await expect(ob).toBeHidden()
  await ligar(outro); await ir(outro, 'Início'); await expect(hero(outro)).toHaveText(/1\.000,00/)
  await outro.close()
})

test('importar extrato: confere, entra uma vez só e aparece em Gastos', async ({ page }) => {
  await entrar(page); const csv = { name: 'extrato.csv', mimeType: 'text/csv', buffer: Buffer.from(`Data;Descrição;Valor\n${hojeBr()};Padaria Sol;-12,50\n${hojeBr()};Pagamento de fatura;-300,00`) }
  for (const botao of ['Pôr 1 lançamento', 'Nada novo']) {
    await ir(page, 'Gastos'); await filtros(page); await page.getByRole('button', { name: 'Importar extrato' }).click()
    await page.getByLabel('Arquivo do extrato').setInputFiles(csv); const b = page.getByRole('button', { name: botao }); await expect(b).toBeVisible()
    if (botao === 'Nada novo') await expect(b).toBeDisabled(); else { await b.click(); await expect(page.getByRole('dialog')).toHaveCount(0); await expect(page.locator('.main').getByText('Padaria Sol')).toBeVisible() }
  }
})
test('planejar: "e se" muda o fim, dívida paga abate e hábito com dias certos', async ({ page }) => {
  await entrar(page, true); await ir(page, 'Futuro')
  await page.getByLabel('Comprar algo de').fill('10000'); await expect(page.getByText(/Ficam R\$\s100,00 a menos/)).toBeVisible()
  await ir(page, 'Contas'); await page.getByRole('button', { name: 'Dívidas' }).click(); await page.locator('.head').getByRole('button', { name: '+ Dívida' }).click()
  await page.getByLabel(/Para quem/).fill('Geladeira'); await page.getByLabel('Quanto devo ao todo').fill('50000'); await page.getByRole('button', { name: 'Salvar' }).click()
  await page.getByRole('button', { name: 'Pagar', exact: true }).click(); await page.getByLabel('Valor', { exact: true }).fill('20000'); await page.getByRole('button', { name: 'Paguei' }).click()
  await expect(page.getByText(/200,00 de R\$\s500,00/)).toBeVisible()
  await ir(page, 'Rotina'); await page.getByRole('button', { name: 'Opções' }).first().click(); await page.getByLabel('Nome', { exact: true }).fill('Alongar'); await page.getByLabel(/Quantidade por dia/).fill('2'); await page.getByRole('button', { name: 'Salvar' }).click()
  const h = page.locator('.wb-h', { hasText: 'Alongar' }).last(); await h.locator('.wb-check').click(); await expect(h).toContainText('1 de 2'); await h.locator('.wb-check').click(); await expect(h).toHaveClass(/done/)
})
test('gasto: favorito, etiqueta, separar em categorias e lixeira', async ({ page, isMobile }) => {
  await entrar(page); const novo = async () => { await ir(page, 'Início'); if (isMobile) { await page.getByRole('button', { name: 'Criar', exact: true }).click(); await page.getByRole('menuitem', { name: /Gasto/ }).click() } else await page.locator('.actions').getByRole('button', { name: 'Gasto' }).click() }, j = janela(page)
  await novo(); await j.getByLabel('Valor', { exact: true }).fill('600'); await j.getByRole('button', { name: /mudar detalhes/ }).click()
  await j.getByLabel('Descrição').fill('Cafezinho'); await j.getByLabel('Etiquetas').fill('trabalho'); await j.getByLabel(/Guardar como favorito/).check(); await j.getByRole('button', { name: 'Salvar' }).click()
  await novo(); await j.getByRole('button', { name: /Cafezinho/ }).click(); await expect(hero(page)).toHaveText(/988,00/)
  await ir(page, 'Gastos'); await filtros(page); await page.getByRole('button', { name: '#trabalho', exact: true }).click(); await expect(page.locator('.dia .linha-c')).toHaveCount(1)
  await page.locator('.dia .linha-c').click(); await j.getByRole('button', { name: /Separar/ }).click(); await j.getByLabel('Valor', { exact: true }).fill('200'); await j.getByLabel('Categoria').selectOption({ label: 'Mercado' }); await j.getByRole('button', { name: 'Separar' }).click()
  await expect(page.locator('.dia .linha-c')).toHaveCount(2)
  await page.locator('.dia .linha-c').first().click(); await j.getByRole('button', { name: 'Apagar' }).click(); await expect(page.locator('.dia .linha-c')).toHaveCount(1)
  await page.reload(); await ir(page, 'Gastos'); await filtros(page); await page.getByRole('button', { name: /Lixeira/ }).click(); await j.getByRole('button', { name: 'Trazer de volta' }).first().click(); await page.keyboard.press('Escape'); await expect(page.locator('.dia .linha-c')).toHaveCount(3)
})
test('boas-vindas com salário, cartão e contas; barra do celular do seu jeito', async ({ page, isMobile }) => {
  await page.goto('/'); const ob = page.getByRole('dialog', { name: 'Boas-vindas' })
  await ob.getByRole('button', { name: 'Continuar' }).click(); await ob.getByLabel('Saldo de hoje').fill('100000'); await ob.getByRole('button', { name: 'Pôr salário e contas' }).click()
  await ob.getByLabel('Salário').fill('300000'); await ob.getByLabel(/Nome do cartão/).fill('Azul'); await ob.getByLabel('Fecha no dia').fill('3'); await ob.getByLabel('Vence no dia').fill('10'); await ob.getByRole('button', { name: 'Continuar' }).click()
  await ob.getByLabel('Valor de Luz').fill('12000'); await ob.getByRole('button', { name: 'Começar ✨' }).click(); await expect(ob).toBeHidden()
  await ir(page, 'Contas'); await expect(page.locator('.main').getByText('Luz').first()).toBeVisible(); await page.getByRole('button', { name: 'A receber' }).click(); await expect(page.locator('.main').getByText('Salário').first()).toBeVisible()
  if (!isMobile) return
  await ir(page, 'Ajustes'); await page.getByRole('button', { name: /Você/ }).first().click(); await page.getByRole('button', { name: '4. Compras' }).click(); await page.locator('.main').getByRole('button', { name: 'Insights', exact: true }).click()
  await expect(page.getByRole('navigation', { name: 'Telas' }).getByRole('button', { name: 'Insights', exact: true })).toBeVisible()
})
test('vida: remédio, viagem com etiqueta, diário e foto guardada no aparelho', async ({ page }) => {
  await entrar(page); await ir(page, 'Rotina'); const j = janela(page), abre = (n: RegExp) => page.locator('.vida-b').filter({ hasText: n }).click()
  await page.getByRole('button', { name: 'Ótimo' }).click(); await page.getByLabel('Uma frase sobre o dia').fill('Dia tranquilo'); await page.getByLabel('Uma frase sobre o dia').press('Enter')
  await abre(/Remédios/); await page.getByRole('button', { name: '+ Remédio' }).click(); await j.getByLabel('Nome', { exact: true }).fill('Vitamina'); await j.getByLabel('Horários').fill('8h, 20:00'); await j.getByLabel('Quantos restam').fill('10'); await j.getByRole('button', { name: 'Salvar' }).click()
  await page.getByRole('button', { name: '‹ Rotina' }).click(); await page.getByRole('button', { name: 'Tomei Vitamina' }).click(); await expect(page.getByText(/próxima às 20:00 · 1\/2/)).toBeVisible()
  await abre(/Viagens/); await page.getByRole('button', { name: '+ Viagem' }).click(); await j.getByLabel('Nome', { exact: true }).fill('Praia'); await j.getByLabel('Orçamento').fill('50000'); await j.getByRole('button', { name: 'Salvar' }).click()
  await page.locator('.linha-t').filter({ hasText: 'Praia' }).click(); await j.getByRole('button', { name: '+ Carregador' }).click(); await j.getByRole('button', { name: 'Marcar Carregador' }).click()
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
  await j.getByLabel(/escolher arquivo/).setInputFiles({ name: 'passagem.png', mimeType: 'image/png', buffer: png }); await expect(j.locator('.anexo img')).toBeVisible(); await j.getByRole('button', { name: 'Salvar' }).click()
  await page.reload(); await ir(page, 'Rotina'); await expect(page.getByLabel('Uma frase sobre o dia')).toHaveValue('Dia tranquilo'); await expect(page.getByRole('button', { name: 'Ótimo' })).toHaveAttribute('aria-pressed', 'true')
  await abre(/Viagens/); await expect(page.locator('.linha-t')).toContainText('mala 1/1'); await page.locator('.linha-t').click(); await expect(j.locator('.anexo img')).toBeVisible()
})
test('mercado: modelo, despensa, cardápio e CDB que rende sozinho', async ({ page }) => {
  await entrar(page); await ir(page, 'Compras'); const j = janela(page), fecha = async () => { await page.keyboard.press('Escape'); await expect(page.locator('.overlay')).toHaveCount(0) }
  await page.getByRole('button', { name: 'Mais opções da lista' }).click(); await page.getByRole('button', { name: 'Modelos' }).click(); await j.getByRole('button', { name: 'Usar Churrasco' }).click(); await fecha(); await expect(page.locator('.list-row.item')).toHaveCount(11)
  await page.getByRole('button', { name: 'Despensa' }).click(); await j.getByLabel(/Guardar aqui/).check(); await j.getByLabel('Adicionar na despensa').fill('1 kg arroz'); await j.getByLabel('Adicionar na despensa').press('Enter'); await j.getByRole('button', { name: 'Usei arroz' }).click(); await j.getByRole('button', { name: 'Usei arroz' }).click()
  await j.getByRole('button', { name: /1 item que acabou/ }).click(); await fecha(); await expect(page.locator('.list-row.item')).toHaveCount(12)
  await page.getByRole('button', { name: 'Cardápio' }).click(); await j.getByRole('button', { name: '+ Prato' }).click(); await j.getByLabel('Prato').fill('Sopa'); await j.getByLabel(/Ingredientes/).fill('batata\ncenoura\ncebola'); await j.getByRole('button', { name: 'Salvar' }).click()
  await j.locator('.cardapio select').first().selectOption({ label: 'Sopa' }); await j.getByRole('button', { name: /Montar a lista/ }).click(); await fecha(); await expect(page.locator('.list-row.item')).toHaveCount(14)
  await ir(page, 'Investimentos'); await page.getByRole('button', { name: '+ Investimento' }).click(); await j.getByLabel('Nome').fill('CDB'); await j.getByLabel('Total aplicado').fill('100000'); await j.getByLabel(/do CDI/).fill('100')
  await j.getByLabel('Valores deste dia').fill('2026-01-05'); await j.getByRole('button', { name: 'Salvar' }).click()
  await page.getByRole('button', { name: /Contra o CDI/ }).click(); await page.getByRole('button', { name: 'Pôr o CDI de hoje' }).click(); await j.getByLabel(/CDI ao ano/).fill('12'); await j.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.locator('.linha-c').filter({ hasText: 'CDB' }).locator('.num')).not.toHaveText(/1\.000,00/); await page.getByRole('button', { name: /Imposto de Renda/ }).first().click(); await page.getByRole('button', { name: 'Ver o resumo' }).click(); await expect(j).toContainText('CDB (CDB')
})
test('compra grande espera um dia; tema próprio, lojinha, planilha e agenda', async ({ page, isMobile }) => {
  await entrar(page); const j = janela(page), fecha = async () => { await page.keyboard.press('Escape'); await expect(page.locator('.overlay')).toHaveCount(0) }
  await ir(page, 'Ajustes'); await page.getByRole('button', { name: /Antes de comprar/ }).click(); await page.getByLabel('Perguntar a partir de').fill('20000')
  await page.locator('.sec-h').filter({ hasText: 'Tema' }).first().click(); await page.locator('.meu-tema .btn').click(); await expect(page.locator('html')).toHaveAttribute('data-theme', 'meu')
  await ir(page, 'Início'); const novo = async () => { if (isMobile) { await page.getByRole('button', { name: 'Criar', exact: true }).click(); await page.getByRole('menuitem', { name: /Gasto/ }).click() } else await page.locator('.actions').getByRole('button', { name: 'Gasto' }).click() }
  await novo(); await j.getByLabel('Valor', { exact: true }).fill('35000'); await j.getByRole('button', { name: /Compras/ }).click(); await j.getByRole('button', { name: 'Esperar um dia' }).click(); await expect(page.locator('.overlay')).toHaveCount(0); await expect(hero(page)).toHaveText(/1\.000,00/)
  await novo(); await j.getByLabel('Valor', { exact: true }).fill('35000'); await j.getByRole('button', { name: /Compras/ }).click(); await j.getByRole('button', { name: 'Já comprei, anotar' }).click(); await expect(hero(page)).toHaveText(/650,00/)
  await ir(page, 'Compras'); await page.getByRole('button', { name: /Desejos/ }).first().click(); await expect(page.locator('.list-row.item')).toContainText('350,00')
  await ir(page, 'Gibi'); await page.getByRole('button', { name: /Missões da semana/ }).click(); await expect(page.locator('.missao')).toHaveCount(3); await page.getByRole('button', { name: /^Desafios/ }).click(); await page.getByRole('button', { name: /Semana sem delivery/ }).click(); await expect(page.locator('.missao')).toHaveCount(4)
  await page.getByRole('button', { name: /Quarto e lojinha/ }).click(); await page.getByRole('button', { name: /^Galáxia/ }).click(); await expect(page.locator('.quarto')).toHaveAttribute('aria-label', /Galáxia/); await page.getByRole('button', { name: /Acessórios do Gibi/ }).click(); await page.getByRole('button', { name: /^Varinha mágica/ }).click(); await expect(page.getByRole('button', { name: /^Varinha mágica/ })).toHaveAttribute('aria-pressed', 'true'); await fecha()
  await ir(page, 'Insights'); await expect(page.locator('.mapa')).toHaveCount(isMobile ? 0 : 1); if (isMobile) await page.getByRole('button', { name: 'Escolher gráficos' }).click(); await page.getByRole('button', { name: /Relatórios/ }).click()
  const [x] = await Promise.all([page.waitForEvent('download'), j.getByRole('button', { name: /Planilha/ }).click()]); expect((await readFile((await x.path())!)).subarray(0, 2).toString()).toBe('PK')
  await j.getByRole('button', { name: /Vencimentos/ }).click(); const [i] = await Promise.all([page.waitForEvent('download'), j.getByRole('button', { name: 'Criar arquivo' }).click()]); expect(await readFile((await i.path())!, 'utf8')).toContain('END:VCALENDAR')
  await j.getByRole('button', { name: /Retrospectiva/ }).click(); await j.getByRole('button', { name: 'Próximo' }).click(); await expect(j).toContainText('a mais do que entrou')
})

/** desenha um código como imagem, para o teste "fotografar" */
const codigo = async (texto: string, format: 'ITF' | 'QRCode' | 'EAN13') => {
  const { prepareZXingModule, writeBarcode } = await import('zxing-wasm/writer'); prepareZXingModule({ overrides: { wasmBinary: (await readFile('node_modules/zxing-wasm/dist/writer/zxing_writer.wasm')).buffer as ArrayBuffer } })
  const r = await writeBarcode(texto, { format, scale: 4, addQuietZones: true }); return { name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from(await r.image!.arrayBuffer()) }
}
/** um PDF de uma página só com linhas de texto */
const pdf = (ls: string[]) => {
  const txt = `BT /F1 11 Tf 40 780 Td 16 TL ${ls.map(l => `(${l}) Tj T*`).join(' ')} ET`, objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>', `<</Length ${txt.length}>>stream\n${txt}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>']
  let s = '%PDF-1.4\n'; const pos = objs.map((o, i) => { const p = s.length; s += `${i + 1} 0 obj${o}endobj\n`; return p }), x = s.length
  return `${s}xref\n0 6\n0000000000 65535 f \n${pos.map(p => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`
}
test('câmera lê boleto, nota e produto; fatura em PDF entra na conta', async ({ page, isMobile }) => {
  await entrar(page); const j = janela(page), foto = page.locator('input[aria-label="Foto do código"]')
  await ir(page, 'Contas'); const boleto = async () => page.getByRole('button', { name: 'Ler boleto' }).click()
  await boleto(); await foto.setInputFiles(await codigo('23799755200003700003381260007827139500006330', 'ITF')); await expect(j).toContainText('3.700,00'); await j.getByRole('button', { name: 'Pôr nas contas' }).click()
  await expect(j.getByLabel('Valor', { exact: true })).toHaveValue(/3\.700,00/); await page.keyboard.press('Escape'); await expect(page.locator('.overlay')).toHaveCount(0)
  await ir(page, 'Compras'); await page.getByRole('button', { name: 'Mais opções da lista' }).click(); await page.getByRole('button', { name: /Código de barras/ }).click(); await foto.setInputFiles(await codigo('7891000100103', 'EAN13')); await j.getByLabel('Que produto é este?').fill('Leite condensado'); await j.getByRole('button', { name: 'Pôr na lista' }).click()
  await expect(j.getByLabel('O que é?')).toHaveValue('Leite condensado'); await page.keyboard.press('Escape'); await expect(page.locator('.overlay')).toHaveCount(0)
  await page.getByRole('button', { name: /Código de barras/ }).click(); await foto.setInputFiles(await codigo('7891000100103', 'EAN13')); await expect(j.getByLabel('Que produto é este?')).toHaveValue('Leite condensado')
  await j.getByRole('button', { name: 'Ler outro' }).click(); await foto.setInputFiles(await codigo('https://nota.exemplo.gov.br/?p=35261211222333000181650010000001231000000129|2|1|24|65.90|AAAA|1|BBBB', 'QRCode')); await expect(j).toContainText('65,90'); await j.getByRole('button', { name: 'Anotar o gasto' }).click(); await expect(j.getByLabel('Valor', { exact: true })).toHaveValue(/65,90/); await page.keyboard.press('Escape'); await expect(page.locator('.overlay')).toHaveCount(0)
  await ir(page, 'Gastos'); await filtros(page); await page.getByRole('button', { name: /Importar/ }).first().click(); await page.locator('input[aria-label="Arquivo do extrato"]').setInputFiles({ name: 'fatura.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf(['Fatura de exemplo', '03/01/2026 PADARIA EXEMPLO 12,50', '04/01/2026 MERCADO EXEMPLO 230,10', '05/01/2026 Pagamento recebido -500,00', 'Total da fatura 242,60'])) })
  await expect(j).toContainText('PADARIA EXEMPLO'); await expect(j).toContainText('230,10'); await expect(j.locator('.imp-l')).toHaveCount(3); expect(isMobile).toBeDefined()
})

/** tudo que está guardado no aparelho, como quem abre os arquivos do navegador veria */
const guardado = (page: Page) => page.evaluate(async () => {
  const db = await new Promise<IDBDatabase>((ok, nao) => { const r = indexedDB.open('algibeira', 1); r.onsuccess = () => ok(r.result); r.onerror = () => nao(r.error) }), s = db.transaction('kv').objectStore('kv')
  const xs = await new Promise<unknown[]>(ok => { const q = s.getAll(); q.onsuccess = () => ok(q.result as unknown[]) }); db.close(); return JSON.stringify({ ...localStorage }) + JSON.stringify(xs)
})
test('dados cifrados com senha: nada em claro no aparelho, abre com a senha, e dá para voltar atrás', async ({ page }) => {
  test.setTimeout(60_000); await entrar(page); await expect.poll(() => guardado(page)).toContain('Duda')
  const dlg = page.locator('.overlay').last(), responde = async (t: string) => { await dlg.locator('input').fill(t); await page.keyboard.press('Enter') }
  await ir(page, 'Ajustes'); await page.locator('.sec-h, .aj button').filter({ hasText: 'Privacidade' }).first().click(); await page.getByRole('button', { name: 'Cifrar com senha' }).click()
  await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar backup e continuar' }).click()])
  await expect(dlg).toContainText('Escolha uma senha'); await responde('uma frase boa'); await expect(dlg).toContainText('Repita'); await responde('uma frase boa')
  await expect(page.getByRole('button', { name: 'Tirar a cifra' })).toBeVisible(); await page.waitForTimeout(500); expect(await guardado(page)).not.toContain('Duda')
  const olho = page.getByLabel('Esconder valores na tela'); await olho.check(); await page.waitForTimeout(700); await olho.uncheck(); await page.waitForTimeout(700); expect(await guardado(page)).not.toContain('Duda')
  await page.reload(); const senha = page.getByLabel('Senha dos dados'); await senha.fill('outra coisa'); await page.keyboard.press('Enter'); await expect(page.getByRole('status')).toContainText('Senha errada')
  await senha.fill('uma frase boa'); await page.keyboard.press('Enter'); await expect(page.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeVisible(); await ir(page, 'Início'); await expect(hero(page)).toHaveText(/1\.000,00/); await page.waitForTimeout(5000); expect(await guardado(page)).not.toContain('Duda')
  await ir(page, 'Ajustes'); await page.locator('.sec-h, .aj button').filter({ hasText: 'Privacidade' }).first().click(); await page.getByRole('button', { name: 'Tirar a cifra' }).click(); await responde('uma frase boa'); await expect(page.getByRole('button', { name: 'Cifrar com senha' })).toBeVisible()
  await page.reload(); await expect(page.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeVisible(); await ir(page, 'Início'); await expect(hero(page)).toHaveText(/1\.000,00/); expect(await guardado(page)).toContain('Duda')
})
test('Gibi aprende um jeito de falar, guarda um fato, lê um extrato e mostra tudo em Configurar', async ({ page }) => {
  await entrar(page); await ir(page, 'Gibi'); const campo = page.getByLabel('Mensagem para o Gibi'), diz = async (t: string) => { await campo.fill(t); await campo.press('Enter') }, conversa = page.getByRole('log', { name: 'Conversa' })
  await diz('como anda a bufunfa'); await conversa.getByRole('button', { name: 'Quanto eu tenho?' }).click(); await expect(conversa.getByText('Anotado!')).toBeVisible(); await expect(conversa.getByText(/Você tem/)).toContainText('1.000,00')
  await page.getByRole('button', { name: 'Nova conversa' }).click(); await diz('como anda a bufunfa'); await expect(conversa.getByText(/Você tem/)).toContainText('1.000,00')
  await diz('lembre que o aluguel sobe em março'); await expect(conversa.getByText(/Guardei na memória/)).toBeVisible()
  await page.getByLabel('Arquivo para o Gibi').setInputFiles({ name: 'extrato.csv', mimeType: 'text/csv', buffer: Buffer.from('Data;Descrição;Valor\n05/01/2026;Padaria;-12,50\n') })
  await conversa.getByRole('button', { name: 'Conferir e importar' }).click(); await expect(janela(page)).toContainText('Padaria'); await page.keyboard.press('Escape'); await expect(page.locator('.overlay')).toHaveCount(0)
  await page.getByRole('button', { name: 'Ajustar o Gibi' }).click(); const lembra = page.locator('.card').filter({ hasText: 'O que o Gibi lembra' })
  await expect(lembra).toContainText('aluguel sobe em março'); await expect(lembra).toContainText('bufunfa'); await expect(lembra).toContainText('você falou sobre')
  const some = lembra.getByRole('button', { name: /Esquecer: o aluguel/ }); await some.click(); await expect(some).toHaveCount(0)
})
test('calendário por semana, lista e ano; um mês do ano abre no mês', async ({ page }) => {
  await entrar(page, true); await ir(page, 'Calendário'); const troca = (n: string) => page.locator('.head').getByRole('button', { name: n, exact: true }).click()
  await troca('Semana'); await expect(page.locator('.cl-dia')).toHaveCount(7); await troca('Lista'); await expect(page.locator('.cl-it').first()).toBeVisible()
  await troca('Ano'); await expect(page.locator('.ano-mes')).toHaveCount(12); await page.locator('.ano-mes').filter({ hasText: 'Março' }).click(); await expect(page.getByRole('heading', { level: 1, name: /Março/ })).toBeVisible()
})
test('tela antiga guardada, atalho e barra do celular caem no lugar novo', async ({ page, isMobile }) => {
  await entrar(page, true); await page.evaluate(() => localStorage.setItem('algibeira:view', 'envelopes')); await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Dinheiro' })).toBeVisible(); await expect(page.locator('.sec-t', { hasText: 'Envelopes' })).toBeVisible()
  await page.evaluate(() => localStorage.setItem('algibeira:view', 'vida')); await page.reload(); await expect(page.getByRole('heading', { level: 1, name: 'Rotina' })).toBeVisible()
  if (isMobile) await expect(page.getByRole('navigation', { name: 'Telas' }).getByRole('button', { name: 'Dinheiro', exact: true })).toBeVisible()
})
test('cotação: código e quantidade trazem o valor do dia, e só o código sai', async ({ page }) => {
  const idas: string[] = []
  await page.route('https://brapi.dev/**', r => { idas.push(r.request().url()); return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { results: [{ requestedSymbol: 'PETR4', data: { symbol: 'PETR4', regularMarketPrice: 40 } }] } }) })
  await entrar(page); await ir(page, 'Investimentos'); await page.locator('.head').getByRole('button', { name: '+ Investimento' }).click(); const j = janela(page)
  await j.getByLabel('Nome', { exact: true }).fill('Petrobras'); await j.getByLabel('Tipo').selectOption({ label: 'Ações' }); await j.getByLabel('Total aplicado').fill('30000')
  await j.getByLabel(/Código na bolsa/).fill('petr'); await expect(j.getByText(/quatro letras e um número/)).toBeVisible(); await expect(j.getByRole('button', { name: 'Salvar' })).toBeDisabled()
  await j.getByLabel(/Código na bolsa/).fill('petr4'); await j.getByLabel('Quantidade').fill('10'); await j.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.locator('.hero')).toContainText(/400,00/)
  expect(idas).toEqual(['https://brapi.dev/api/v2/stocks/quote?symbols=PETR4'])
})
test('ajustes: a atualização fica à vista, responde ali mesmo e pode ser desligada', async ({ page, isMobile }) => {
  // no navegador o app não se troca sozinho; aqui o lado de fora (Android ou Windows) é de mentira
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>; w.resposta = { r: 'atual' }
    w.algibeiraPC = { procurar: async () => { w.buscas = Number(w.buscas ?? 0) + 1; return w.resposta }, aplicar: async () => { w.trocou = true; return true }, pronto() { /* nada */ }, ajustes: async () => ({ widgets: [], comWindows: false, bandeja: false }), abrir() { /* nada */ }, cor() { /* nada */ }, aoPedir: () => () => { /* nada */ } }
  })
  await entrar(page); await ir(page, 'Ajustes'); const c = page.getByRole('region', { name: /Atualização/ }), responde = (r: unknown) => page.evaluate(x => { (window as unknown as Record<string, unknown>).resposta = x }, r)
  await expect(c).toBeInViewport({ ratio: 1 }); await expect(c.getByLabel(/Atualizar sozinho/)).toBeChecked()
  await c.getByRole('button', { name: 'Procurar atualização' }).click(); await expect(c.getByRole('status')).toContainText('versão mais nova')
  await responde({ r: 'erro' }); await c.getByRole('button', { name: 'Procurar atualização' }).click(); await expect(c.getByRole('status')).toContainText('Confira a internet')
  await responde({ r: 'pronta', v: 99 }); await c.getByRole('button', { name: 'Procurar atualização' }).click(); await expect(c.getByRole('status')).toContainText('Versão 99 pronta')
  await c.getByRole('button', { name: 'Atualizar agora' }).click(); expect(await page.evaluate(() => (window as unknown as Record<string, unknown>).trocou)).toBe(true)
  await c.getByLabel(/Atualizar sozinho/).uncheck(); await page.reload(); await ir(page, 'Ajustes'); await expect(c.getByLabel(/Atualizar sozinho/)).not.toBeChecked()
  await page.waitForTimeout(5500); expect(await page.evaluate(() => (window as unknown as Record<string, unknown>).buscas)).toBeUndefined()
  if (isMobile) { const t = (await page.getByRole('heading', { level: 1 }).boundingBox())!, b = (await page.getByLabel('Buscar nos ajustes').boundingBox())!; expect(b.y - t.y - t.height).toBeGreaterThan(12); expect(b.width).toBeGreaterThan(page.viewportSize()!.width - 40) }
})
test('meus bancos: liga, confere o que chegou, lembra a categoria e dá a conta como paga', async ({ page }) => {
  const id = '11111111-1111-4111-8111-111111111111', dia = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
  const tx = (i: string, valor: number, description: string) => ({ id: i, amount: -valor, type: 'DEBIT', status: 'POSTED', date: `${dia}T00:00:00.000Z`, description, currencyCode: 'BRL' }); const velho = new Date(Date.now() - 20 * 86400000).toISOString().slice(0, 10); let liberado = false, lista = [{ ...tx('v', 50, 'Mercado Azul'), date: `${velho}T00:00:00.000Z` }, tx('a', 30, 'Pix enviado Shopee'), tx('b', 45, 'Pix enviado Shopee'), tx('c', 80, 'Conta Internet')]
  await page.route('https://api.pluggy.ai/**', r => {
    const q = r.request(), u = new URL(q.url()); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h })
    if (u.pathname === '/auth') { const ok = q.postDataJSON().clientSecret === 'segredo-certo'; return r.fulfill({ status: ok ? 200 : 401, headers: h, json: ok ? { apiKey: 'k' } : {} }) }
    return r.fulfill({ headers: h, json: u.pathname === '/accounts' ? { results: liberado ? [{ id: 'conta', type: 'BANK', name: 'Conta', balance: 640 }] : [] } : u.pathname.startsWith('/items') ? { connector: { name: 'Banco Azul' } } : { results: lista, next: null } })
  })
  await entrar(page); await ir(page, 'Contas'); await page.locator('.head').getByRole('button', { name: '+ Conta' }).click(); let j = janela(page)
  await j.getByLabel(/^(Nome|O que é)/).first().fill('Internet'); await j.getByLabel(/^Valor/).first().fill('8000'); await j.getByRole('button', { name: 'Salvar' }).click(); await expect(j).toBeHidden()
  await page.getByRole('button', { name: 'Gastos', exact: true }).first().click(); await filtros(page); await page.getByRole('button', { name: 'Importar extrato' }).click(); await page.getByRole('button', { name: 'Buscar direto do banco' }).click()
  await page.getByLabel('Client ID').fill(id); await page.getByLabel('Client Secret').fill('errado'); await page.getByLabel(/Código da conexão/).fill(id); await page.getByRole('button', { name: 'Ligar', exact: true }).click(); await expect(page.getByRole('alert')).toContainText('não aceitou')
  await page.getByLabel('Client Secret').fill('segredo-certo'); await page.getByRole('button', { name: 'Ligar', exact: true }).click(); // chaves certas, banco ainda não liberado: fica guardado e basta tentar de novo
  await expect(page.getByText(/não está liberada para o app/)).toBeVisible(); liberado = true; await page.getByRole('button', { name: 'Ver se chegou' }).click(); await expect(page.getByLabel('Banco Azul · Conta')).toBeVisible()
  // um gasto que o banco não tem, no meio do período
  await page.evaluate(dia => { const d = JSON.parse(localStorage.getItem('algibeira:data')!); d.lancamentos.push({ id: 'errado', tipo: 'gasto', valor: 77700, data: dia, descricao: 'Digitei errado', contaId: d.contas[0].id, criadoEm: 'x' }); d.updatedAt = new Date(Date.now() + 1000).toISOString(); localStorage.setItem('algibeira:data', JSON.stringify(d)); localStorage.setItem('algibeira:view', 'inicio') }, new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10)); await page.reload()
  await page.getByRole('button', { name: 'Ver', exact: true }).click(); j = janela(page)
  await expect(j.getByRole('region', { name: 'Sai do app' })).toContainText('Digitei errado'); await expect(j.getByText(/O saldo passa de/)).toContainText('640,00')
  const entra = j.getByRole('region', { name: 'Entra no app' }); await entra.getByRole('button', { name: 'Desmarcar tudo' }).click(); await expect(entra).toContainText('(0 de 4)'); await entra.getByRole('button', { name: 'Marcar tudo' }).click(); await expect(entra).toContainText('(4 de 4)')
  await expect(j.getByRole('button', { name: /Paga “Internet”/ })).toHaveAttribute('aria-pressed', 'true')
  const cat = j.getByLabel('Categoria de Pix enviado Shopee'); await cat.first().selectOption('casa'); await expect(cat.nth(1)).toHaveValue('casa'); await cat.nth(1).selectOption('beleza'); await expect(cat.first()).toHaveValue('casa')
  await j.getByLabel('O que foi: Pix enviado Shopee').first().fill('capinha'); await j.getByRole('button', { name: 'Acertar', exact: true }).click(); await expect(hero(page)).toHaveText(/640,00/); await expect(page.locator('.banco-f')).toHaveCount(0)
  await ir(page, 'Gastos'); await filtros(page); await page.getByRole('button', { name: 'Lixeira' }).click(); await expect(janela(page)).toContainText('Digitei errado'); await page.keyboard.press('Escape')
  // a mesma conta duas vezes no app: o Início avisa, mostra de onde vem o dinheiro e junta
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('algibeira:data')!), c = d.contas[0]; d.contas.push({ ...c, id: 'velha', nome: 'Conta velha', saldoInicial: 345000 }); d.updatedAt = new Date(Date.now() + 2000).toISOString(); localStorage.setItem('algibeira:data', JSON.stringify(d)); localStorage.setItem('algibeira:view', 'inicio') }); await page.reload()
  await expect(hero(page)).toHaveText(/4\.090,00/); await expect(page.locator('.hero')).toContainText('Conta velha R$'); await page.getByRole('button', { name: 'Juntar', exact: true }).click(); j = janela(page)
  await expect(j.getByRole('checkbox', { name: /Juntar “Conta velha”/ })).toBeChecked(); await expect(j.getByText(/O saldo passa de/)).toContainText(/4\.090,00 para.*640,00/); await j.getByRole('checkbox', { name: /Juntar “Conta velha”/ }).uncheck(); await expect(j.getByText(/continua com/)).toBeVisible(); await j.getByRole('checkbox', { name: /Juntar “Conta velha”/ }).check()
  await j.getByRole('button', { name: 'Acertar', exact: true }).click(); await expect(hero(page)).toHaveText(/^\D*640,00/); await expect(page.locator('.banco-f')).toHaveCount(0)
  // o banco caiu na conta dos cofrinhos: o app corrige sozinho ao abrir
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('algibeira:data')!), c = d.contas[0]; d.contas.push({ ...c, id: 'cof', nome: 'Cofrinhos', saldoInicial: 70000 }); for (const l of d.lancamentos) if (l.fit) l.contaId = 'cof'; d.updatedAt = new Date(Date.now() + 4000).toISOString(); localStorage.setItem('algibeira:data', JSON.stringify(d)); localStorage.setItem('algibeira:view', 'inicio') }); await page.reload()
  await expect(hero(page)).toHaveText(/^\D*640,00/); await page.getByRole('button', { name: 'Responder', exact: true }).click(); await page.locator('.dlg input').fill('1.250,00'); await page.locator('.dlg').getByRole('button', { name: 'OK' }).click()
  await expect(page.locator('.hero')).toContainText(/Guardado\s*R\$\s1\.250,00/); await expect(hero(page)).toHaveText(/^\D*640,00/); await expect(page.locator('.banco-f')).toHaveCount(0)
  // no dia seguinte chega mais um: a loja já vem com a última categoria, e o que entrou não volta
  lista = [...lista, tx('d', 12, 'Pix enviado Shopee')]; await page.evaluate(() => { localStorage.setItem('algibeira:view', 'ajustes') }); await page.reload(); await page.getByRole('button', { name: /Meus bancos/ }).click(); await page.getByLabel('Entrar direto, sem conferir').uncheck(); await page.getByRole('button', { name: 'Ver se chegou' }).click()
  await page.getByRole('button', { name: 'Conferir 1 novo' }).click(); await expect(janela(page).getByLabel('Categoria de Pix enviado Shopee')).toHaveValue(/casa|beleza/)
  // sem a conferência, o próximo entra direto ao abrir o app
  await page.keyboard.press('Escape'); await page.getByLabel('Entrar direto, sem conferir').check(); lista = [...lista, tx('e', 13, 'Padaria Nova')]; await page.getByRole('button', { name: 'Ver se chegou' }).click(); await expect(page.getByText(/Padaria Nova.*chegou do banco/)).toBeVisible()
  // o lembrete para atualizar na Pluggy: 12h e 20h, com horários que a pessoa muda
  await page.getByLabel('Me lembrar de atualizar o banco').check(); const hs = page.getByLabel(/^Horário \d do lembrete/); await expect(hs).toHaveCount(2); await expect(hs.first()).toHaveValue('12:00'); await hs.first().fill('08:30'); await page.getByRole('button', { name: 'Tirar o horário 20:00' }).click(); await expect(hs).toHaveCount(1); await expect(hs).toHaveValue('08:30')
  await page.context().route('https://meu.pluggy.ai/**', r => r.fulfill({ body: 'ok' })); const [pluggy] = await Promise.all([page.waitForEvent('popup'), page.getByRole('button', { name: 'Atualizar na Pluggy' }).click()]); expect(pluggy.url()).toContain('meu.pluggy.ai'); await pluggy.close()
  await ir(page, 'Gastos'); await expect(page.getByRole('button', { name: /Padaria Nova/ })).toBeVisible()
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).not.toContain('segredo-certo')
})
test('Entrou e Saiu abrem o que foi somado, e um toque tira ou põe de volta', async ({ page }) => {
  await entrar(page); const dia = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10)
  await page.evaluate(dia => { const d = JSON.parse(localStorage.getItem('algibeira:data')!), c = d.contas[0].id; d.lancamentos.push({ id: 'e1', tipo: 'entrada', valor: 90000, data: dia, descricao: 'Trabalho', contaId: c, criadoEm: 'x' }, { id: 'e2', tipo: 'entrada', valor: 200000, data: dia, descricao: 'Pix recebido Fulana', contaId: c, criadoEm: 'y' }, { id: 'g1', tipo: 'gasto', valor: 1500, data: dia, descricao: 'Padaria', contaId: c, criadoEm: 'z' }); d.updatedAt = new Date(Date.now() + 1000).toISOString(); localStorage.setItem('algibeira:data', JSON.stringify(d)) }, dia); await page.reload()
  await ir(page, 'Gastos'); const entrou = page.getByRole('button', { name: /^Ver o que entrou/ }); await expect(entrou).toContainText('2.900,00'); await entrou.click(); await expect(page.getByText('Padaria')).toHaveCount(0)
  await page.getByRole('button', { name: 'Não contar Pix recebido Fulana' }).click(); await expect(entrou).toContainText('900,00'); await expect(entrou).not.toContainText('2.900,00')
  await page.getByRole('button', { name: 'Contar Pix recebido Fulana', exact: true }).click(); await expect(entrou).toContainText('2.900,00'); await page.getByRole('button', { name: /^Ver o que saiu/ }).click(); await expect(page.getByText('Padaria')).toBeVisible()
})
test('trocar a categoria de um lugar oferece trocar os outros dali', async ({ page }) => {
  await entrar(page); const dia = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10)
  await page.evaluate(dia => { const d = JSON.parse(localStorage.getItem('algibeira:data')!), c = d.contas[0].id; for (const i of [1, 2, 3]) d.lancamentos.push({ id: `q${i}`, tipo: 'gasto', valor: 1000 + i, data: dia, descricao: 'Compra débito Quitanda 2', contaId: c, categoriaId: 'compras', criadoEm: `x${i}` }); d.updatedAt = new Date(Date.now() + 1000).toISOString(); localStorage.setItem('algibeira:data', JSON.stringify(d)) }, dia); await page.reload()
  await ir(page, 'Gastos'); await page.getByRole('button', { name: /Quitanda 2/ }).first().click(); await janela(page).getByRole('button', { name: 'Comer fora' }).click(); await janela(page).getByRole('button', { name: 'Salvar' }).click()
  await expect(page.locator('.dlg')).toContainText('mais 2 lançamentos'); await page.locator('.dlg').getByRole('button', { name: 'Pôr todos' }).click(); await expect(page.locator('.dlg')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('algibeira:data')!).lancamentos.filter((l: { id: string; categoriaId: string }) => l.id.startsWith('q') && l.categoriaId === 'comida').length)).toBe(3)
})

test('tema: favoritar, sortear, letra de conforto e truque secreto do Gibi', async ({ page }) => {
  await entrar(page); await ir(page, 'Ajustes'); await page.locator('.sec-h').filter({ hasText: 'Tema' }).first().click()
  await page.locator('summary', { hasText: 'Místicos' }).click()
  await page.getByRole('button', { name: /^Tarô.*favorito/ }).click(); await page.getByRole('button', { name: /^Fênix.*favorito/ }).last().click()
  await page.getByRole('button', { name: 'Tema surpresa' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', /^(taro|fenix)$/); await expect(page.locator('html')).toHaveAttribute('data-enfeite', '1')
  await page.locator('summary', { hasText: 'Leitura e conforto' }).click(); await page.getByLabel(/Letra para dislexia/).check()
  await expect(page.locator('html')).toHaveClass(/dislexia/)
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('algibeira:gibi', { detail: 'segredo' })))
  await expect(page.locator('.gibi-fala')).toBeVisible({ timeout: 8000 })
  await page.reload(); await expect(page.locator('html')).toHaveClass(/dislexia/)
})
