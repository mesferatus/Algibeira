import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { entrar, ir, janela } from './ajuda'

const hero = (p: Page) => p.locator('.hero .big')

test('lançar um gasto muda o saldo, o mês e a categoria; desfazer volta', async ({ page }) => {
  await entrar(page)
  await expect(hero(page)).toHaveText(/1\.000,00/)
  await page.locator('.actions').getByRole('button', { name: 'Gasto' }).click()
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
  await janela(page).getByLabel('Valor').fill('8000')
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

test('envelope tira do livre sem tirar do saldo', async ({ page }) => {
  await entrar(page)
  await ir(page, 'Envelopes')
  await page.getByRole('button', { name: '+ Envelope' }).click()
  await janela(page).getByLabel('Nome').fill('Reserva')
  await janela(page).getByLabel('Já tem quanto guardado?').fill('30000')
  await janela(page).getByRole('button', { name: 'Salvar' }).click()
  await expect(hero(page)).toHaveText(/700,00/)
  await ir(page, 'Início')
  await expect(hero(page)).toHaveText(/1\.000,00/)
})

test('esconder valores cobre os números em todas as telas', async ({ page }) => {
  await entrar(page, true)
  await page.getByRole('button', { name: 'Esconder valores' }).locator('visible=true').click()
  for (const t of ['Início', 'Gastos', 'Contas', 'Orçamento', 'Envelopes', 'Investimentos', 'Compras']) {
    await ir(page, t)
    await expect(page.locator('.main')).toContainText('••••')
    expect(await page.locator('.main').innerText()).not.toMatch(/\d,\d\d\b/)
  }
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
  for (const t of ['Início', 'Gastos', 'Compras', 'Contas', 'Orçamento', 'Envelopes', 'Investimentos', 'Ajustes']) {
    await ir(page, t); await page.waitForTimeout(700)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${t} vaza para o lado`).toBeLessThanOrEqual(0)
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    expect.soft(r.violations.map(v => `${t}: ${v.id} ${v.nodes.slice(0, 3).map(n => `${n.target} ${n.any[0]?.message ?? ''}`).join(' | ')}`)).toEqual([])
  }
  expect(erros).toEqual([])
})
