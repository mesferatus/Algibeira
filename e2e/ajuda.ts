import { expect, type Page } from '@playwright/test'

/** passa pelas boas-vindas; sem exemplos, começa com R$ 1.000,00 na conta */
export async function entrar(page: Page, exemplos = false) {
  await page.goto('/')
  const ob = page.getByRole('dialog', { name: 'Boas-vindas' })
  await ob.getByLabel('Seu nome').fill('Duda')
  await ob.getByRole('button', { name: 'Continuar' }).click()
  if (exemplos) await ob.getByRole('button', { name: /Com exemplos/ }).click()
  else await ob.getByLabel('Saldo de hoje').fill('100000')
  await ob.getByRole('button', { name: 'Começar ✨' }).click()
  await expect(ob).toBeHidden()
}
const oculta = (page: Page) => page.locator('html.nav-oculta')
/** no celular a barra some ao rolar para baixo; rolar um pouco para cima traz de volta */
export async function mostrarBarra(page: Page) {
  if (!await oculta(page).count()) return
  await page.mouse.move(4, 600); await page.mouse.wheel(0, -150)
  await expect(oculta(page)).toHaveCount(0)
}
/** partes que moram dentro de outra tela */
const DENTRO: Record<string, [string, string]> = { Gastos: ['Dinheiro', 'Gastos'], Contas: ['Dinheiro', 'Contas'], Orçamento: ['Dinheiro', 'Orçamento'], Investimentos: ['Dinheiro', 'Investir'], Mês: ['Insights', 'Mês'], Futuro: ['Insights', 'Futuro'] }
export async function ir(page: Page, nome: string): Promise<void> {
  if (DENTRO[nome]) { await ir(page, DENTRO[nome][0]); await page.locator('.head').getByRole('button', { name: DENTRO[nome][1], exact: true }).click(); return }
  await mostrarBarra(page)
  const nav = page.getByRole('navigation', { name: 'Telas' }), b = nav.getByRole('button', { name: nome, exact: true })
  if (await b.isVisible()) await b.click()
  else { await page.getByRole('button', { name: /^Mais telas/ }).click(); await page.locator('.sheet').getByRole('button', { name: nome, exact: true }).click() }
  await expect(page.locator('.sheet')).toHaveCount(0)
  // no celular a saudação do Início fica na barra de cima, então lá o sinal é o cartão do saldo
  await expect(nome === 'Início' ? page.locator('.hero').getByText('Quanto eu tenho') : page.getByRole('heading', { level: 1, name: nome === 'Calendário' ? /20\d\d/ : nome })).toBeVisible()
}
export const janela = (page: Page) => page.locator('.overlay .modal').last()
